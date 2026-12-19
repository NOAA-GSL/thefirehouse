# The FireHouse

**NOAA Global Systems Laboratory's public hub for fire weather social science.**

![The FireHouse landing page: "A shared home for fire weather social science", with counts of projects analyzed, end-user needs, and that submissions are open](docs/images/landing.webp)

Fire weather social science asks what forecasters, land managers, emergency managers
and the public actually need from weather information when decisions can't wait. A lot
of that research exists, but its findings usually stay inside individual reports.

The FireHouse gathers completed projects into one collection, in their researchers' own
words, and reads them together. The needs they record are distilled into the five most
pressing in each of four topic areas, each need linked to the projects behind it, so the
next project, product or conversation can start from what's already known. Researchers
can add their own completed work at any time.

It runs as a WordPress plugin on GSL's sites, at `/firehouse/`.

## Goals

- **Keep completed research findable.** One place to see what has already been studied,
  where, when in the fire cycle, and what its researchers recommend.
- **Turn many projects into a short, ranked list.** The top five needs in each topic
  area, ranked by how many projects raise them, so a reader sees the pattern without
  reading every report.
- **Serve three audiences from the same evidence.** Forecasters see what the people who
  receive a forecast say they need. Researchers ground proposals in documented needs and
  see where the evidence is thin. Decision makers and land managers point to the exact
  study, year and researchers behind a need.
- **Keep researchers' words as they wrote them.** Projects are published verbatim.
  Nothing is invented: no citations, testimonials or takeaways the researchers didn't
  give.
- **Keep people in charge of the synthesis.** Software can draft it, but a new synthesis
  reaches the site only once the FireHouse team has checked it and marked it reviewed.
  Until their first one does, the site shows an earlier draft, labelled as a draft.
- **Work for everyone.** Section 508 and WCAG 2.1 AA, on phones as well as desktops, and
  without JavaScript.
- **Let the team run it.** Stephanie and Emily maintain the projects, wording and
  synthesis in WordPress, without a developer for day-to-day changes.

## Features

### For visitors

**Landing page.** Live counts, the top needs in each topic area with their project
counts, and a map of where the research comes from, by Geographic Area Coordination
Center (GACC).

![The coverage map: the United States divided into GACCs, shaded by how many projects are filed under each, beside a list of every region and its count](docs/images/coverage-map.webp)

**Project explorer.** Every published project, with search, filters (fire phase, GACC,
year completed, project type), sorting, and a quick look at any project without leaving
the list.

![The project explorer: a search box, four filters and a sort, above a grid of project tiles](docs/images/explorer.webp)

**Project pages.** Each project's abstract, takeaways, end-user needs and
recommendations, and related papers, as its researchers submitted them, with its facts
at a glance.

![A project's page: its title, researchers and organization, then the abstract beside an "At a glance" panel](docs/images/project.webp)

**Topic area pages.** For each of the four topic areas (Observations and Monitoring;
Forecasts and Modeling; Warnings and Immediate Response; Strategic Adaptation and
Institutional Governance), the top five needs, each with the published projects it
draws on, and what the area covers.

![The Warnings and Immediate Response topic page: its top needs, each with a project count and the projects behind it, beside what the area covers](docs/images/topic.webp)

**About page.** What the hub is, who it's for, how a completed project becomes a
published need, and the team behind it.

**Survey form.** Researchers submit completed work through a form built into the plugin.
Each submission arrives as a draft for the team to review, with its papers' DOIs looked
up. The form stays off until it has been cleared; until then, Submit a Finding goes to
the team's Google Form.

Every page has light and dark themes, and works without JavaScript.

### For the FireHouse team

Editors get a FireHouse menu in the WordPress dashboard, with the FireHouse guide on
every screen (FireHouse → Help).

- **Projects:** the team's own fields above the researcher's answers, which stay
  read-only. A project can be published only if its researchers recorded Institutional
  Review Board (IRB) approval or an exemption, and a published project's address never
  changes.
- **Topic areas:** each area's name and what it covers, on its own screen.
- **Landing and About pages:** their words, edited in place in the block editor.
- **Synthesis:** on a site with a Google API key, **Analyze results** sends the
  published projects and the team's prompt to a Gemini model on Google's Agent
  Platform, which drafts the top needs in the background. A draft from NotebookLM can be
  pasted in instead. FireHouse checks every draft (each need's count against the
  projects it names, and the order by count) before the team marks it reviewed and
  publishes it.
- **Settings:** the site name, the button and link labels, the survey questions'
  wording and the synthesis prompt.

![Analyze results on FireHouse → Synthesis: a model list with Gemini 3.8 Flash picked, and the Analyze results button](wp-content/plugins/firehouse/help/images/analyze-results.webp)

### For administrators

Two settings only administrators change: whether the survey form takes submissions,
and the Google API key. An Import screen builds the FireHouse pages from a seed bundle,
and Site Health checks the services FireHouse reaches, search-engine visibility and page
caching.

<a id="before-this-goes-public"></a>

## Status

The plugin is built: every phase of [the plan](WORDPRESS-PLAN.md) up to the last.
Analyze results (Phase 7b) is signed off once Stephanie and Emily have compared a draft
from it with NotebookLM's on the test site. What's left is Phase 8: GSL's security review of each release, a screen-reader audit,
and the launch on gsl.noaa.gov. Wording, clearance and per-site setup that wait on
people are in the [launch checklist](docs/launch-checklist.md).

## How it's built

| Part | Where | What it is |
|---|---|---|
| The WordPress plugin | [`wp-content/plugins/firehouse/`](wp-content/plugins/firehouse/) | What runs on GSL's sites. PHP 8.1 or later and WordPress's own APIs, server-rendered blocks, and plain JavaScript through WordPress's Interactivity API. Nothing is built when it's installed: its CSS and its search and map scripts are generated from the React site and committed. [Code map](docs/plugin.md) |
| The React site | [`src/`](src/) | The first FireHouse, in React, TypeScript and Vite. It isn't hosted: the plugin's stylesheets and assets are generated from it, and its pages are the reference the plugin is checked against. [More](docs/react-site.md) |
| Shared data and tests | [`wp-content/plugins/firehouse/shared/`](wp-content/plugins/firehouse/shared/) | The vocabularies, schemas and test cases both read, so the two stay the same. |
| Synthesis prompt | [`notebooklm/`](notebooklm/) | The team's prompt, how to run it in NotebookLM, and the record of every change to it. |
| Prompt bench | [`bench/`](bench/) | Runs a synthesis prompt several times on the local WordPress, as Analyze results would, and compares the drafts, so a change to the prompt is judged on more than one draft. [More](bench/README.md) |
| Survey import | [`scripts/import-survey.mjs`](scripts/import-survey.mjs) | Turns survey responses (today the team's "Submission Data" sheet, or a Qualtrics export) into the site's files, until the plugin's form opens. [More](docs/survey-import.md) |

## Getting started

```bash
npm install
npm run dev        # the React site, at http://localhost:5173
npm test           # the site's tests and the shared test cases
bin/wp-init        # once: the local WordPress, at http://localhost:8090
composer install
composer test      # the plugin's PHP tests
```

`bin/wp-init` needs Docker, bash, and a checkout of GSL's WordPress repository
(NOAA-GSL/gsl-wordpress) beside this one, with its database running.

[docs/development.md](docs/development.md) has every command, the local WordPress, and
how a release is built. [CLAUDE.md](CLAUDE.md) lists the checks to run before a change
is done, and the review each kind of change gets.

## Documentation

| Read | For |
|---|---|
| [The FireHouse guide](wp-content/plugins/firehouse/help/README.md) | Editors and administrators: how to use every FireHouse screen. The plugin shows it at FireHouse → Help. |
| [Launch checklist](docs/launch-checklist.md) | What's still open before gsl.noaa.gov, and what to set up on each site |
| [WORDPRESS-PLAN.md](WORDPRESS-PLAN.md) | The plan, phase by phase, and every decision behind it, with who made it and when |
| [docs/plugin.md](docs/plugin.md) | The plugin's code, class by class |
| [docs/development.md](docs/development.md) | Commands, the local WordPress, CI, and releases |
| [docs/react-site.md](docs/react-site.md) | The React site: layout, design system, content layer, deviations from the design, hosting |
| [docs/coverage-map.md](docs/coverage-map.md) | The coverage map, and the one outside service a visitor's browser reaches |
| [docs/survey-import.md](docs/survey-import.md) | Importing survey responses into the site's files, and what it keeps out |
| [docs/accessibility.md](docs/accessibility.md) | How the pages meet WCAG 2.1 AA, and the audits |
| [notebooklm/README.md](notebooklm/README.md) | The synthesis prompt and its change log |
| [CLAUDE.md](CLAUDE.md) | Rules for changes, and the review each gets |

The site and the plugin print the name as **FireHouse** (Stephanie and Emily's decision,
relayed by Eric, 13 November); the code says `firehouse` and `Firehouse`.

## License

Apache License 2.0. See [LICENSE](LICENSE).
