# Development

How to run the React site and the plugin locally, run the checks, and build a release.
CLAUDE.md lists the checks to run before a change is done.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build
npm test           # the shared test cases, and the CSS, font and script tests
                   # (some read stylesheets in Edge or Chrome, as plugin:css does)
npm run schema     # regenerate shared/*.schema.json from types.ts
                   # (schema:check only compares; CI runs it, and typecheck too)
npm run seed       # write seed/firehouse-seed.json for the plugin's Import screen
npm run plugin:css # write the plugin's stylesheets from src/, scoped under .fh-app
                   # (Node 22.18+, and Edge or Chrome installed, as for npm run reference;
                   # plugin:css:check only compares, and CI runs it)
npm run plugin:assets
                   # write the plugin's icons, logos, link-preview image, search module
                   # and map module from the site's own (plugin:assets:check only
                   # compares; CI runs it)
npm run plugin:blocks
                   # write the plugin's block manifest from its block.json files
                   # (plugin:blocks:check only compares)
npm run plugin:zip # build release/firehouse-<version>-<commit>.zip, the file WordPress
                   # installs, from the last commit, without the tests (CI builds it
                   # on every change to the plugin; see "The plugin's zip" below)
npm run plugin:help
                   # build the FireHouse guide the plugin shows, help/help.json and
                   # help/README.md, from its Markdown pages in help/ (plugin:help:check
                   # only compares; CI runs it)
npm run reference  # capture the reference the plugin matches (reference/README.md)
npm run plugin:compare
                   # compare each built page's main landmark with the reference's
                   # accessibility snapshots, on the local WordPress (needs
                   # bin/wp-init, and Edge or Chrome)
node scripts/readme-screenshots.mjs
                   # retake the README's screenshots of the public pages
                   # (docs/images/) from the local WordPress
```

The test cases live in `wp-content/plugins/firehouse/shared/cases/` as plain JSON, so
the plugin's PHP tests run them too.

## The local WordPress

The local WordPress runs in Docker and borrows GSL's theme, WordPress images and
database from a checkout of GSL's internal gsl-wordpress repository beside this one
(`../wordpress-gsl`, or set `GSL_WORDPRESS_DIR`). GSL's database has to be running for
the first step.

```bash
bin/wp-init         # once: copy GSL's local database, activate the plugin
                    # then http://localhost:8090, with your GSL local login
bin/wp plugin list  # WP-CLI against that site
bin/wp plugin install plugin-check --activate   # once
bin/wp plugin check firehouse --exclude-checks=plugin_updater
                    # WordPress's Plugin Check, less the check that flags the
                    # Update URI header (wordpress-org/README.md)
npm run seed        # then upload seed/firehouse-seed.json at FireHouse → Import
composer install
composer lint       # PHPCS: WordPress coding standards, PHP 8.1 compatibility
composer test       # PHPUnit
```

Analyze results needs a Google API key. For the local copy, put a Google Cloud project
ID and an API key from that project (bound to a service account that may use Agent
Platform, formerly Vertex AI, and restricted to its API) in `.env` as
`FIREHOUSE_GOOGLE_PROJECT` and `FIREHOUSE_GOOGLE_API_KEY` (`.env.example` has the
lines), typed there yourself and never into a chat, an issue or a commit, then run
`docker compose up -d`. `docker-compose.yml` passes them to `wp-config.php`'s
constants. Without them, the synthesis screen offers only the paste. A key saved on
FireHouse → Settings is used in their place, as on GSL's sites. `composer test` seals
and opens a key in `AgentPlatformKeyTest`, which needs PHP's sodium extension and is
skipped without it (CI has it); since each of its tests runs in a PHP of its own, load
it through an ini file (`PHP_INI_SCAN_DIR`) rather than `php -d`.

WP-Cron starts scheduled events (DOI lookups, Analyze results) by calling the site's
own address, `localhost:8090`, which reaches nothing inside the container, where
Apache listens on port 80. `docker-compose.yml` sends that call to port 80, still
asking for `localhost:8090`, through a `cron_request` filter set in `wp-config.php`,
so they run locally as on GSL's sites; after changing `docker-compose.yml`, run
`docker compose up -d`. To
run a waiting event at once: `bin/wp cron event run firehouse_analyze` (from bash,
since `bin/wp` is a bash script). The filter reroutes only WP-Cron's call, so on the
local copy Site Health's FireHouse page-caching check, and WordPress's own loopback
check, still say they couldn't load the site from its own address: that's the port,
not a fault.

CI runs all three on every change to the plugin: PHPCS and PHPUnit on PHP 8.1, and
Plugin Check in a throwaway WordPress (`.github/workflows/wordpress-plugin.yml`), on
what the plugin's zip holds.

The local WordPress listens only on this computer and is never exposed beyond it,
because Firehouse isn't hosted outside GSL, even for a demo.

### The plugin's zip

`npm run plugin:zip` (`scripts/plugin-zip.mjs`) builds the zip WordPress installs at
Plugins → Add New Plugin → Upload Plugin: `wp-content/plugins/firehouse` as of the last
commit, in a `firehouse/` folder, with the repository's `LICENSE`, and without
`tests/` and `shared/cases/`, which only the tests read. It reads the zip back and
fails if a file is missing or extra, and if the plugin header, `VERSION` and
readme.txt's stable tag name different versions.

CI builds it on every change to the plugin and keeps it for 30 days: on the run's
Summary page, under Artifacts, `firehouse-<version>-<commit>.zip` downloads as the
zip itself. That zip hasn't been through GSL's security review; it's for a local or
test site, and only from a run on one of this repository's branches: a pull request's
run, a fork's included, builds the pull request's code and names the zip the same way. For a release, set the version in the three places, rename readme.txt's
`= Unreleased =` to it, merge, and push a tag
named for it (`git tag v0.3.0 && git push origin v0.3.0`): CI checks the tag matches,
runs the checks, and drafts a GitHub release with `firehouse-0.3.0.zip`. The release
job downloads the zip by the package job's artifact ID and checks its SHA-256 before
attaching it, and the draft's notes name the commit and the hash, so the security
review can record exactly what it passed. Publish the draft once it has. Once the tag
is pushed, start a new `= Unreleased =` section at the top of readme.txt's changelog,
so the next pull request's line doesn't land under the tagged version; fixes the
review asks for ship as the next patch version, since a tag and its draft aren't
reused.

`wordpress-org/` holds what a WordPress.org listing would need beyond the zip, and
what submitting it waits on (`wordpress-org/README.md`). The plugin isn't submitted.
