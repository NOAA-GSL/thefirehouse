# The React site

The React + TypeScript + Vite site in `src/`, the first FireHouse, built against the
Firehouse design system and the July 2026 creative brief. It isn't hosted. The plugin's
stylesheets and assets are generated from it, and its pages are the reference the plugin
is checked against ([plugin.md](plugin.md)).

## What's here

The React site's pages. The plugin serves the same pages under `/firehouse/`, and the
survey form at `/firehouse/submit/` once it's open.

| Route              | Status                                                                        |
| ------------------ | ----------------------------------------------------------------------------- |
| `/`                | **Landing page** — logo and hero with live stats, then the four topic areas' top-5 needs with project counts, "where these needs come from", the GACC coverage map and the submit CTA band. |
| `/about`           | **About page** — what the hub is, the three audiences it serves, how a completed project becomes a published need, the two people who maintain it with the team's mailbox, and a closing call to action. All copy lives in `about.json`; the biographies are rendered verbatim. |
| `/projects`        | **Project explorer** — brief §5.2. Search, fire-phase / GACC / year / project-type filters, sort, detail modal. |
| `/topics/:topicKey` | **Topic area page** — the area's top five needs, each with its project count and links to the projects it draws on, plus a "what this area covers" callout. One per `TopicKey`. Projects are not filed under topics: needs are synthesized across the whole collection, so the attribution is per *need*. |
| `*`                | **Custom 404** — echoes the requested address, and offers the explorer plus all four topic areas rather than dead-ending. Also rendered by `/topics/:topicKey` for a key that isn't one of the four, with wording tailored to that case. |

The landing page is a faithful implementation of `Firehouse Landing Page.dc.html`
from the Claude Design project. Every deviation is listed under
[Deliberate deviations](#deliberate-deviations-from-the-design) below.

## Layout

```
src/
  design-system/    The Firehouse design system, ported to React. Pages import
                    only from here — never raw token values.
  styles/tokens/    colors / typography / spacing / glass, ported byte-faithfully.
  styles/           global.css, a11y-overrides.css, inward-reset.css, page-shell.css
  content/          CMS-agnostic content layer (see below)
  pages/            Landing, Projects, Project, Topic, About and NotFound pages
  components/       Layout, ThemeProvider, SynthesisNote, Disclaimer
  assets/           logos (the FireHouse marks, NOAA and GSL's for the static build,
                    and the brand originals in logos/source/), the team's portraits
                    (people/), and a place for a hero photograph (imagery/, only its
                    README so far)

public/             Copied as-is to the build's base path (the site root, or /firehouse/):
                    icons, the link-preview card, robots.txt, and the two host-level
                    SPA fallbacks (see Hosting)

wp-content/plugins/firehouse/
                    The WordPress plugin that will replace this app (see
                    plugin.md). So far: firehouse.php, which
                    loads the content logic in PHP (domain/) and what hooks
                    into WordPress (includes/), the admin screens among them
                    (Settings, Import, the project and topic edit screens,
                    Synthesis and Help); survey/, the survey form and what
                    happens to a submission; templates/frame.php, the frame
                    every Firehouse page sits in; blocks/, the server-rendered
                    blocks the templates and pages place (the Firehouse bar,
                    the not-found page, the project pages, the topic pages,
                    the landing page, the About page, the explorer, the
                    coverage map and the survey form); help/, the FireHouse
                    guide, as Markdown pages and the help.json built from
                    them; the shared vocabularies and test cases; and the PHP
                    tests.
                    assets/css/firehouse.min.css, coverage-map.min.css and their
                    readable copies are generated from src/, and
                    assets/css/frame.css and survey.css are written by hand;
                    assets/fonts/ and assets/css/fonts.css hold the fonts;
                    assets/js/block-editor.js, which shows the blocks and their
                    words' fields in the block editor, is written by hand;
                    assets/icons/, assets/logos/, assets/preview/, assets/search/
                    and assets/map/ are generated from src/, public/ and the site's
                    npm packages by npm run plugin:assets;
                    blocks/blocks-manifest.php is generated from the blocks'
                    block.json files.
```

### The design system

Eleven components from
`_ds/the-firehouse-design-system-a05f43c6-bfb5-47a4-b052-1f16fdeac42a/_ds_bundle.js`
were ported to typed React: `Button`, `Icon`, `TopicTag`, `StatCounter`,
`ProjectTile`, `ProjectDetailModal`, `TextField`, `TextArea`, `GovBanner`,
`SiteHeader`, `SiteFooter`, plus the `TOPICS` map.

Three deliberate changes to how they're built, none to how they look:

- **Inline styles → CSS files.** The source used React state for hover and inline
  style objects throughout. Those became real `:hover` / `:focus-visible` rules and
  media queries — which is what makes the responsive and keyboard behaviour below
  possible at all. Token values are unchanged.
- **Lucide from CDN → `lucide-react`.** The source `Icon` injected `<i data-lucide>`
  and called a global from `unpkg.com`. Icons are now real React elements: no
  third-party script (which some agencies restrict outright), no layout shift, and
  an unknown icon name is a compile error rather than an empty box.
- **`Button` is polymorphic.** Renders `<button>`, a router `<Link>`, or an `<a>`.
  "Submit a Finding" goes off-site to the Google Form and has to be a real link.

Every stylesheet is scoped under `.fh-app` at build time (see [plugin.md](plugin.md)), so selectors are written as usual. After changing one, run `npm run plugin:css`
to update the plugin's copies, or CI fails.

### The content layer

Everything renderable comes from `src/content`, behind one interface:

```ts
interface ContentAdapter {
  load(): Promise<SiteContent>;
}
```

Three adapters ship: `local` (bundled JSON, the default), `sanity` (one GROQ query
over the HTTP API), and `strapi` (v5 REST). Selected by `VITE_CMS` — see
`.env.example`. Neither CMS adapter pulls in an SDK. WordPress took the CMS's place, so
neither has run against a live backend.

`src/content/types.ts` is the contract every adapter meets. `normalize.ts` runs on
all of them: it rejects unknown topic keys and duplicate slugs loudly, and resolves
the "empty `href` inherits `settings.submitFormUrl`" convention so the submission survey
address lives in exactly one field even though several controls point at it.

**Live stats are computed, not stored.** `landing.json` never contains the published-project count.
Each stat declares a `source` (`publishedProjectCount` / `needCount` / `topicCount` /
`static`) and `derive.ts` counts live content. Editors control the wording; they can't put the
count out of step with what's published. Publishing another project moves the
counter on its own — brief §5.1.

Structural things stay in code on purpose: the four topic keys (`observe`,
`forecast`, `warning`, `governance`) are a `TopicKey` union, because adding a fifth
topic is a schema and pipeline change, not a CMS edit. Their display names *are*
editable.

## Deliberate deviations from the design

Everything below is an addition or correction, with the reason. Nothing was dropped
but the Google Fonts `@import` in `tokens/typography.css`: the same fonts are
self-hosted instead (see [plugin.md](plugin.md)), so no page calls a third-party CDN.
They leave out the two italic faces the `@import` asked for, since nothing on the
site is set in italic.

**Required by the brief (§9.2), absent from the design:**

- **Mobile navigation.** The source header is one flex row that overflows below
  ~900px. Added a disclosure drawer under 1024px; the identity lockup and theme
  toggle stay visible. The site has to work on a phone at AMS.
- **Responsive footer.** The 4-column grid was fixed; it now collapses to 2 and 1.
- **Real dialog semantics on `ProjectDetailModal`** — `aria-modal`, focus moved in
  and restored, Escape to close, focus loop. The source was a presentational panel.
- **Focus management on route change.** Client-side routing swaps the DOM without
  moving focus. `RouteFocusManager` moves it to `<main>` — but only on an actual
  navigation, never on the initial page load. A cold load already starts focus at the
  top of the document, and pulling it into `<main>` there would leave the skip link,
  the gov banner toggle and the entire header *behind* the focus position: the first
  Tab would land inside the content and the skip link could never be reached at all.
- **Skip link**, `aria-current` on the active nav item, `<label htmlFor>` +
  `aria-describedby` + `aria-invalid` wiring on the form fields, `prefers-reduced-motion`.

**Two AA contrast failures corrected** — see `src/styles/a11y-overrides.css` for
measurements. Both are design system bugs and should be fixed upstream; the
overrides are isolated so a re-sync doesn't lose them.

1. `--color-text-tertiary` (`--slate-500`) was **4.07:1** on the page background,
   carrying 12px caption text. Darkened to `#616A7A` (5.13:1).
2. In dark mode, white on `--ember-400` was **2.84:1** — that's the label on the
   primary "Submit a Finding" CTA. The label flips to navy-950 (6.71:1); the ember
   fill is untouched.

**Judgment calls, easy to reverse:**

- **"Last reviewed <date>" on each topic card.** Not in the design. The card copy
  promises the area "updates automatically", and a reader has no way to tell how
  fresh it is. It only renders when a summary has `updatedAt` — delete that field
  in `topicSummaries.json` and the line disappears.
- **"About" back in the nav.** It was in the design pointing at nothing, so it was
  cut; the page now exists (`/about`) and the link is restored in `settings.json`,
  alongside one in the footer's "Explore" group.
- **Project explorer built.** The landing page's secondary CTA points at it and the
  design system ships `ProjectTile` / `ProjectDetailModal` for exactly this screen,
  so shipping the landing page alone would have left a dead button.
- **Topic area pages built** (`/topics/:topicKey`), and the landing cards now link
  to them. The design left the four cards inert; they read as the entry point to an
  area but went nowhere. Each page carries the area's top five needs, each linked to
  the projects it draws on, and a "what this area covers" callout the card has no
  room for.
  The route key is the `TopicKey` itself, not a CMS slug — the keys are structural,
  so a published URL can't be broken by renaming a topic in the CMS.
- **Two new topic fields**, `intro` (paragraphs) and `covers` (a "what this area
  covers" list), in `topics.json` and `types.ts`. Both optional: a topic without
  them still renders. `intro` is kept in the data but no longer shown. Arrays of plain strings rather than rich text,
  so nothing has to render editor-supplied HTML.
- **A disclaimer ends every page** (`disclaimer` in `settings.json` and `types.ts`), just
  above the footer: researchers outside NOAA can submit, so the site says whose views
  the findings are. The field is new and optional; delete it and the line disappears.

## Hosting

The static build isn't hosted anywhere. The bridge that would have put it on GSL's
test site for the WPO meeting, and on gsl.noaa.gov for AMS, is dropped (Eric, 20
November): the WordPress plugin is the first FireHouse on GSL's sites, and the static
build is kept as the reference it's compared against (see "The AMS bridge" in
`WORDPRESS-PLAN.md`). What follows is how it builds for a sub-path, should a copy be
needed. It needs no server. `VITE_BASE_PATH` sets the
sub-path: Vite's `base` and the router's `basename` are wired to it, and the icon
links in `index.html` use `%BASE_URL%` so they resolve there too.

```bash
# The copy on GSL's test site: its own address, and kept out of search results
VITE_BASE_PATH=/firehouse/ VITE_SITE_URL=https://<test site> VITE_NOINDEX=1 npm run build

# The public site
VITE_BASE_PATH=/firehouse/ VITE_SITE_URL=https://gsl.noaa.gov npm run build
```

Set these in the shell, as above: `vite.config.ts` reads them from the environment,
and Vite doesn't give it `.env` files. Leave `VITE_NOINDEX` unset for the public build.
It takes `1`, `true` or `yes` for on and `0`, `false` or `no` for off, and stops the
build on anything else. The build prints the tags it added.

In Git Bash on Windows, start each with `MSYS_NO_PATHCONV=1`. Otherwise Git Bash
rewrites `/firehouse/` into a Windows path, and every asset link in the build breaks.

**Client routing needs the host to serve the app shell for unknown paths.** `/projects`
and `/topics/observe` have no file behind them, so without this a direct hit, a refresh,
or a link shared off a conference slide returns 404. Three options ship, so whichever
host GSL lands on is already covered:

| File | Host |
| ---- | ---- |
| `public/.htaccess` | Apache. Needs `AllowOverride FileInfo`; also sets cache headers. Uncomment `RewriteBase` for a sub-path. |
| `public/_redirects` | Netlify / Cloudflare Pages. Rewrites with a **200**, so the status code stays correct. |
| `dist/404.html` | Bucket-style hosts with no rewrite lever at all — S3, GitHub Pages, Azure Static Web Apps. Emitted at build time by the `firehouse-spa-fallback` plugin in `vite.config.ts` as a byte copy of `index.html`. Returns a 404 status, so prefer one of the above where possible. |

nginx has no drop-in file; ask for `try_files $uri $uri/ /index.html;` in the location
block.

### Link previews

`index.html` carries the Open Graph and Twitter tags that don't depend on the domain.
`og:image` has to be an absolute URL, so the `firehouse-site-meta` plugin injects it at
build time from **`VITE_SITE_URL`**, and leaves it out when that isn't set: a shared
link still previews with its title and description, whereas a guessed domain would
point at a URL that may never exist. With it set (see the build commands above), the
card at `public/og-image.png` appears in Slack, email and social unfurls.

There is no `canonical` link or `og:url`. Every route gets the same `index.html`, and
nothing rewrites the head at runtime, so either would tell search engines and link
previews that every project and topic page is the home page.

The card (1200×630, the FireHouse wordmark on white) and the icons (`favicon.ico`,
`favicon-32.png`, `icon-192/512.png`, `apple-touch-icon.png`) are generated from the
brand files in `src/assets/logos/source/`. Icons use the isolated house-and-flame mark
on a white tile, so its slate outline still reads on a dark browser tab. The UI copies
in `src/assets/logos/` include `-on-dark` variants with the slate recoloured light for
the dark header and hero. The four FireHouse files there are WebP at the size of the
PNGs they replaced (the wordmark 752×240, the mark 94×96, enough for a 3× screen),
lossy at quality 90 with lossless transparency (Pillow: `quality=90,
alpha_quality=100, method=6`), about half the size of those PNGs and the same to the
eye; a 256-colour PNG was smaller but banded the flame's gradients. The lossless PNGs
are in git history, for instance `git show
69f2dbb:src/assets/logos/firehouse-wordmark-on-dark.png`; start from those, not the
WebPs, for a new size. Keep the four names: `BrandMark` imports all four, the
plugin's PHP names three of them (the light wordmark ships with the plugin but
nothing there prints it), and `tests/LogosTest.php` fails if a logo the PHP names
isn't in the plugin's `assets/logos/`. There is no vector source yet — if one arrives, regenerate from it, then run `npm run plugin:assets` so the
plugin's copies follow.
