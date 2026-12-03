# Word Drop setup guide

## 1. Preview
Double-click `index.html`, then choose your CSV when asked. Everything works except submitting.

## 2. Create the database
1. Make a new Google Sheet (keep it private), then Extensions > Apps Script.
2. Replace the contents with `apps-script/Code.gs` and save.
3. Deploy > New deployment > Web app. Execute as **Me**; Who has access **Anyone**. Authorise it.
4. Copy the `/exec` address into `scriptUrl` in `config.js`.

A school Google account may block "Anyone" access. Ask your IT team if so. Student work appears in a **Sentences** tab.

If you set up the earlier version: paste in the new `Code.gs`, then Deploy > Manage deployments > edit > New version. You can delete the old script properties (including any API key) and cancel that key.

## 3. Put the site online (GitHub Pages, free for public repositories)
1. Create a GitHub account and a new public repository.
2. Upload `index.html`, `config.js` and `Lit vocab list.csv`.
3. Settings > Pages > Deploy from a branch > `main` > Save. Your web address appears there.

Anyone can view a public site and its word list, so keep student information out of these files.

## Updating the word list
Export your spreadsheet as CSV (UTF-8) with the same file name and upload it over the old one. Keep the headings `Word`, `Word class`, `Definition`. Students see changes after refreshing (GitHub can take a few minutes). Words already on a student's list keep their old definition until removed.

## Editing the footer
Open `index.html` and search for `FOOTER`. Type between the `<p>` and `</p>` tags.

## Before students use it
- Check your school's privacy rules, since you are collecting names and work.
- There is no password: anyone with the web address can submit. A daily limit of 500 guards against spam.
- A student's vocab list stays while the tab is open (including after a refresh) and clears when it is closed.
