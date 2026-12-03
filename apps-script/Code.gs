/**
 * Word Drop back end. Paste into Extensions > Apps Script inside a new Google Sheet.
 * Project Settings > Script properties:
 *   CLASS_CODE         a code you give your students
 *   CSV_URL            full web address of your word list CSV
 *   ANTHROPIC_API_KEY  your API key (never put this in the website files)
 */
const MODEL = 'claude-haiku-5-5';
const DAILY_AI_LIMIT = 200;   // most NEW AI sentences per day
const DAILY_SUBMIT_LIMIT = 500;

// Edit these notes to match how you teach each text. The AI relies on them.
const TEXTS = {
  audley: "Lady Audley's Secret (1862), a sensation novel by Mary Elizabeth Braddon. Lucy, Lady Audley, is secretly Helen Talboys, a bigamist; Robert Audley investigates the disappearance of his friend George Talboys. Concerns: gender, class, respectability, madness, deception.",
  raisin: "A Raisin in the Sun (1959), a play by Lorraine Hansberry. The Younger family on Chicago's South Side (Mama, Walter Lee, Ruth, Beneatha, Travis) disagree over an insurance payment; Mama buys a house in the white neighbourhood of Clybourne Park. Concerns: dreams, race, housing segregation, dignity, family, gender.",
  drylands: "Drylands (1999), a novel by Thea Astley, set in a struggling small town in Queensland, framed by Janet Deakin, who runs the newsagency. Concerns: male violence, small-town decline, treatment of Aboriginal people, corruption, the value of reading and writing.",
  blakwork: "Blakwork (2018), a collection by Gomeroi poet Alison Whittaker mixing poetry, memoir, reportage, fiction, satire and critique. Concerns: colonialism, law, labour, loss, Aboriginal women's experience, challenging settler assumptions."
};

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const code = prop_('CLASS_CODE');
    if (String(d.code || '').trim().toLowerCase() !== code.trim().toLowerCase()) return reply_({ ok: false, error: 'That class code isn’t right.' });
    if (d.action === 'submit') return reply_(submit_(d));
    if (d.action === 'ai') return reply_(ai_(d));
    if (d.action === 'report') return reply_(report_(d));
    return reply_({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'Something went wrong. Please tell your teacher.' });
  }
}

function submit_(d) {
  const name = String(d.name || '').trim().slice(0, 40);
  const sentence = String(d.sentence || '').trim().slice(0, 600);
  if (!name || sentence.length < 15) return { ok: false, error: 'Add your name and a full sentence.' };
  if (!underLimit_('submit', DAILY_SUBMIT_LIMIT)) return { ok: false, error: 'Daily limit reached. Try again tomorrow.' };
  append_('Submissions', ['Time', 'Name', 'Word', 'Word class', 'Sentence'],
    [new Date(), safe_(name), safe_(d.word), safe_(d.wordClass), safe_(sentence)]);
  return { ok: true };
}

function ai_(d) {
  const text = TEXTS.hasOwnProperty(d.text) ? TEXTS[d.text] : null;
  const entry = findWord_(d.word, d.wordClass);
  if (!text || !entry) return { ok: false, error: 'That word isn’t on the list. Refresh the page.' };

  // Reuse an earlier sentence for the same word and text: no new AI request.
  const key = (entry.word + '|' + entry.cls + '|' + d.text).toLowerCase();
  const sheet = sheet_('AI log', ['Time', 'ID', 'Key', 'Sentence', 'Reported']);
  const old = sheet.getDataRange().getValues().slice(1).filter(r => r[2] === key);
  if (old.some(r => r[4])) return { ok: false, error: 'This sentence was reported and is waiting for your teacher to check it.' };
  if (old.length) return { ok: true, id: old[0][1], sentence: old[0][3] };

  if (!underLimit_('ai', DAILY_AI_LIMIT)) return { ok: false, error: 'The class AI limit for today is used up.' };

  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: { 'x-api-key': prop_('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      output_config: { effort: 'low' },
      system: 'You model analytical sentences for Year 12 Literature students in Australia, who may be under 18. ' +
        'Reply with exactly one analytical sentence of at most 45 words, in Australian English, with no preamble. ' +
        'Use the given word naturally, as the given word class, in its modern literary sense even if the supplied definition is dated or wrong. ' +
        'Analyse how the text creates meaning. Never invent quotations, characters or events; rely on the notes and stay general if unsure. ' +
        'Keep content suitable for school and treat sensitive themes respectfully.',
      messages: [{ role: 'user', content: 'Word: ' + entry.word + '\nWord class: ' + entry.cls + '\nDefinition: ' + entry.def + '\nText notes: ' + text }]
    })
  });
  const body = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) { console.error(res.getContentText()); return { ok: false, error: 'The AI is unavailable right now.' }; }
  const sentence = (body.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (body.stop_reason !== 'end_turn' || !sentence) return { ok: false, error: 'The AI couldn’t write that one. Try another word.' };

  const id = Utilities.getUuid();
  append_('AI log', ['Time', 'ID', 'Key', 'Sentence', 'Reported'], [new Date(), id, safe_(key), safe_(sentence), '']);
  return { ok: true, id: id, sentence: sentence };
}

function report_(d) {
  const sheet = sheet_('AI log', ['Time', 'ID', 'Key', 'Sentence', 'Reported']);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][1] === d.id) { sheet.getRange(i + 1, 5).setValue('YES'); return { ok: true }; }
  }
  return { ok: false, error: 'Couldn’t find that sentence.' };
}

function findWord_(word, cls) {
  const cache = CacheService.getScriptCache();
  let csv = cache.get('csv');
  if (!csv) {
    csv = UrlFetchApp.fetch(prop_('CSV_URL')).getContentText();
    if (csv.length < 100000) cache.put('csv', csv, 600);
  }
  const rows = Utilities.parseCsv(csv.replace(/^﻿/, ''));
  const head = rows[0].map(h => h.trim().toLowerCase());
  const w = head.indexOf('word'), k = head.indexOf('word class'), df = head.indexOf('definition');
  const norm = s => String(s || '').trim().toLowerCase();
  const matches = rows.slice(1).filter(r => norm(r[w]) === norm(word) && norm(r[k]) === norm(cls));
  const m = matches[matches.length - 1];
  return m ? { word: m[w].trim(), cls: m[k].trim(), def: m[df].trim() } : null;
}

function underLimit_(kind, max) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'Australia/Sydney', 'yyyy-MM-dd');
    const [day, n] = (props.getProperty('count_' + kind) || '|0').split('|');
    const count = day === today ? Number(n) : 0;
    if (count >= max) return false;
    props.setProperty('count_' + kind, today + '|' + (count + 1));
    return true;
  } finally { lock.releaseLock(); }
}

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(header); }
  return s;
}
function append_(name, header, row) { sheet_(name, header).appendRow(row); }
// Stops typed text being run as a spreadsheet formula.
function safe_(v) { const s = String(v || '').slice(0, 1000); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function prop_(k) {
  const v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error('Missing script property: ' + k);
  return v;
}
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
