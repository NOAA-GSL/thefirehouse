# Prompt bench

Tools for testing changes to the synthesis prompt before Stephanie and Emily sign off
on them. This folder holds the first piece, the repeat runs.

One draft can't show whether a prompt change helped: the same model, prompt and
projects can give quite different drafts from one run to the next. So each prompt is
run several times on the same published projects, and what holds steady is compared
instead.

## What's here

- `run.sh` runs a prompt several times on the local WordPress. Each run is the request
  Analyze results sends, made by the plugin's own code (`runs.php`), so a run here is
  one the synthesis screen could have made with that prompt saved on FireHouse →
  Settings. Each run's reply and the synthesis screen's check on it are saved in
  `bench/out/`.
- `tabulate.mjs` compares the runs: for each prompt and model, how many drafts pass
  the check, how many needs a draft has, how many rest on one project, and which needs
  come back draft after draft.

Not here yet: the made-up practice projects with planted needs, and scoring against
them. Those wait until Stephanie and Emily have read the list of goals.

## Running it

Needs the local WordPress running (`bin/wp-init`, then `docker compose up -d`) with the
published projects, and a Google API key, on FireHouse → Settings or in `.env`
(`docs/development.md`, "Analyze results needs a Google API key"). The bench starts
only a one-off WP-CLI container, so the running site is left as it is. Each run takes
a few minutes and is billed to that key's project. From bash, at the repository's
root:

```sh
# The approved prompt (the plugin's copy of notebooklm/README.md's), 5 runs on Flash.
bench/run.sh approved gemini-3.8-flash 5 approved

# A candidate: save it as a file in bench/prompts/ first.
bench/run.sh bench/prompts/candidate.txt gemini-3.8-flash 5 candidate

# The table, as Markdown; --csv gives each prompt's needs for a spreadsheet.
node bench/tabulate.mjs
node bench/tabulate.mjs --csv > bench/out/needs.csv
```

Each run checks that the site would accept the prompt as FireHouse → Settings does
(UTF-8, no character that doesn't show, at most 20,000 characters). A run that gives
no draft is saved with the reason, such as Google's error or a reply with no JSON in
it, and listed under the table. Each run also records a fingerprint of the projects
it read, and the table says when runs under one label read different ones.

## What stays off GitHub

`bench/prompts/` and `bench/out/` are ignored by git. A candidate prompt is the team's
until Stephanie and Emily sign off on each changed line, and drafts are working copies,
not findings. Only projects a visitor may see are sent, as Analyze results sends them;
no survey download is read.

## Reading the table

| Column | What it counts |
|---|---|
| Pass the check | Drafts the synthesis screen's check would accept: shape, real published projects, each count equal to the projects named, highest count first |
| Needs per draft | Needs in a draft: the average, then the fewest and most |
| One-project needs | Needs that rest on a single project |
| Needs in every draft | Needs, by topic area and projects named, that every draft has |
| Needs in one draft only | Needs that only one draft has |
| Overlap between drafts | Of the needs in either of two drafts, the share in both, averaged over every pair |

A need is matched across drafts by its topic area and the projects it names, since its
wording changes from run to run. That match is rough: two needs on the same projects
count as one. The per-prompt lists under the table show each match's first wording.

A draft that fails the check still counts in the needs columns. Its projects are read
as the model named them, by page slug or response ID, and matched to slugs where the
name is known, so its needs line up with the same needs in drafts that passed. The
table says how many drafts failed.
