# Word Drop setup guide

## 1. Preview
Double-click `index.html`, then choose your CSV when asked. The word and definition buttons work straight away. Submitting and AI need steps 2 to 4.

## 2. Put the site online (GitHub Pages, free for public repositories)
1. Create a GitHub account and a new public repository.
2. Upload `index.html`, `config.js` and `Lit vocab list.csv`.
3. Settings > Pages > Deploy from a branch > `main` > Save. Your web address appears there.

Anyone can view a public site and its word list, so keep student information and API keys out of these files.

## 3. Create the database
1. Make a new Google Sheet (keep it private), then Extensions > Apps Script.
2. Replace the contents with `apps-script/Code.gs` and save.
3. Project Settings > Script properties. Add:
   - `CLASS_CODE`: any code you choose
   - `CSV_URL`: your published CSV address, e.g. `https://YOURNAME.github.io/REPO/Lit%20vocab%20list.csv`
   - `ANTHROPIC_API_KEY`: from step 4
4. Deploy > New deployment > Web app. Execute as **Me**; Who has access **Anyone**. Authorise it.
5. Copy the `/exec` address into `scriptUrl` in `config.js`, and upload `config.js` again.

A school Google account may block "Anyone" access. Ask your IT team if so.

Student sentences appear in a **Submissions** tab. AI sentences appear in **AI log**.

## 4. Turn on the AI buttons
1. Create an API account at https://platform.claude.com, add a small amount of credit, set a spending limit and create a key. This is billed separately from a Claude chat subscription.
2. Paste the key into the script property. Never put it in the website files.

## Updating the word list
Edit your spreadsheet, export as CSV (UTF-8) with the same file name, and upload it over the old one. Keep the headings `Word`, `Word class`, `Definition`. Extra columns are ignored. Students see changes after refreshing (GitHub can take a few minutes; the AI side up to 10 more).

If you change a definition and want a new AI sentence, delete that word's rows in **AI log**.

**Option: edit in Google Sheets instead.** Put the list in a separate sheet, File > Share > Publish to web > that tab > CSV, and use the link for both `csvUrl` and `CSV_URL`. Never publish the sheet that holds student work.

## Changing the code later
After editing `Code.gs`: Deploy > Manage deployments > edit > New version.

## Before students use it
- **Get school approval.** Students may be under 18 and you are collecting names and work. Check your school's AI and privacy rules.
- **Anthropic's rules for services used by minors** require safeguards, compliance with child safety and privacy law (stated publicly, e.g. on the site), and telling users they are talking to AI. The site includes the AI notice, a report button, a class code and daily limits. You still need to add your school's privacy statement and monitor the logs. See https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors
- **Reported sentences:** a reported one is hidden. Delete its row to allow a new one, or clear the "Reported" cell to restore it.
- **Check the text notes** at the top of `Code.gs`.
- The class code is a light barrier, not a login. Change it if it spreads.
