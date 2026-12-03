/**
 * Word Drop database. Paste into Extensions > Apps Script inside a private Google Sheet.
 * Student work appears in a tab called "Sentences". No AI and no API keys.
 */
const DAILY_SUBMIT_LIMIT = 500;
const TEXTS = ['Lady Audley’s Secret', 'A Raisin in the Sun', 'Drylands', 'Blakwork', 'At the Altar of Touch', 'None - I’m just practising!'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action !== 'submit') return reply_({ ok: false, error: 'Unknown request.' });
    return reply_(submit_(d));
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'Something went wrong. Please tell your teacher.' });
  }
}

// If you change the drop-down in index.html, change TEXTS above to match.
function submit_(d) {
  const name = String(d.name || '').trim().slice(0, 40);
  const sentence = String(d.sentence || '').trim().slice(0, 2000);
  if (!name || sentence.length < 15) return { ok: false, error: 'Add your name and a full sentence.' };
  if (TEXTS.indexOf(d.text) < 0) return { ok: false, error: 'Choose a text from the list.' };
  if (!underLimit_('submit', DAILY_SUBMIT_LIMIT)) return { ok: false, error: 'Daily limit reached. Try again tomorrow.' };
  append_('Sentences', ['Time', 'Name', 'Text', 'Vocab words used', 'Sentences'],
    [new Date(), safe_(name), safe_(d.text), safe_(d.words), safe_(sentence)]);
  return { ok: true };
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
function safe_(v) { const s = String(v || '').slice(0, 2000); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
