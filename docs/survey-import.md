# Survey import

`scripts/import-survey.mjs` turns the survey responses into
`src/content/data/projects.json`. Today they come from Stephanie and Emily's
"Submission Data" sheet, their checked copy of the Qualtrics responses, downloaded as
`.xlsx`. A Qualtrics `.xlsx` or `.csv` export works too.

```bash
node scripts/import-survey.mjs ~/Downloads/"Submission Data.xlsx" --dry
```

Download it outside this repository and delete it afterwards: it holds submitters'
emails, the repository is public, and `.gitignore` ignores spreadsheets only as a
backstop.

`--dry` parses and reports without writing — use it first. The script is the seam
where survey data becomes site content, and it is plain dependency-free Node so it
can be read by whoever takes it over. It retires when the plugin launches: the
plugin's own survey form replaces it, and there is no live sync with Qualtrics or the
Google Form (WORDPRESS-PLAN.md).

Two rules it enforces that the UI cannot:

- **Q10 (how results were communicated) never enters the JSON.** It is internal-use
  only, and a field that is merely not rendered still ships in the bundle. Nor do Q2
  (email) and Q3 (job title).
- **Rows whose IRB answer isn't "Yes" or "Project did not require IRB review" are
  reported, not silently dropped**: a "No", a blank, or wording the script doesn't
  know. A silent drop looks exactly like a parsing bug. "Project did not require IRB review"
  is published like "Yes". `normalize.ts` filters ineligible records again at runtime
  as a backstop.

A record whose `survey-editorial.json` entry doesn't set `"published": true` stages
as unpublished, so the site doesn't show it until Stephanie or Emily publish it. It is still in `projects.json`,
though, and so in this public repository and the site's JavaScript once it's committed
and built: staging hides a record, it doesn't keep it private.

`QUESTION_MAP` at the top of the script maps each field to its question id (`Q5`).
A column is found by the id its header starts with, so both Qualtrics' bare ids and
the team's sheet's "Q5. Project Title" work. Two columns that claim the id of a
question the script reads stop the import, except that a header that is exactly the
id beats one like "Q14 - Topics". A
missing title, IRB or completion-year column stops it too, rather than writing an
empty file. Only the links box (`Q17`) may hold several entries in one cell, split
before each link or DOI; takeaways and needs have to come one per column.

The sheet has no ResponseId column, so each row is matched to its record by title
(see `keyFor`): first to a `title` in `survey-editorial.json`, then to a title already
in `projects.json`. A row matching neither is skipped and listed under Excluded. To
add a row, or after a title changes in the sheet, give its ResponseId a `title` in
`survey-editorial.json`, as WoFS-Smoke has. Two rows that land on one record stop the
import. The report says which record each row was matched to, and lists any record
in `projects.json` the import would drop.

The script stops before writing if any field holds something shaped like an email
address, naming only the record and field, and its report masks addresses. It
repairs text Qualtrics double-encoded (`NGFSâ€™s`) and lists every cell it changed.
It reads only the workbook's first sheet, and besides `projects.json` it rewrites
`notebooklm/firehouse-findings.md`. It imports TypeScript directly, so it needs Node
22.18 or later.
