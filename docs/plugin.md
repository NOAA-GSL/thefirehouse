# The WordPress plugin

How the plugin's code is laid out, class by class. To run it locally, test it and
release it, see [development.md](development.md); the plan and its decisions are in
[`WORDPRESS-PLAN.md`](../WORDPRESS-PLAN.md).

The site is moving into GSL's WordPress as a plugin; `WORDPRESS-PLAN.md` has the plan.
The plugin sits at `wp-content/plugins/firehouse/`, the path it has in a WordPress
install, the way GSL's own repository (NOAA-GSL/gsl-wordpress) keeps its theme.
`firehouse.php` loads two folders: `includes/`, which works with WordPress's hooks,
posts, options and screens, and `domain/`, plain PHP that adds no hooks and reads
nothing from the database. Each class's docblock has the detail; this is the map.

`includes/`:

- `Frame` puts every Firehouse request in `templates/frame.php`: the project archive, a
  project, a topic, a page in the `firehouse` tree (a draft's preview included), and a
  missing address under `/firehouse/`. It decides from the query WordPress ran, not
  the request's own variables, and leaves embeds to WordPress's embed template.
  - **The template** is the theme's own `get_header()` and `get_footer()` around
    `div.fh-app`, outside the theme's content wrappers. The wrapper holds the
    Firehouse bar (the `firehouse/subnav` block) and the page's one `main`, which the
    skip link leads to. A theme that fires `wp_body_open` gets the skip link before
    its header (first on the page, or right after WordPress's toolbar for someone
    signed in), in a `div.fh-app.fh-app--skip` of its own
    (`Frame::skip_link_first()`); without the hook it sits at the top of the wrapper.
    The main landmark holds the page's content, then the
    disclaimer that ends every Firehouse page: the site's wording, approved by
    Stephanie and Emily on 3 November (NOAA's clearance is still open; see
    [launch-checklist.md](launch-checklist.md)), kept in `Frame::disclaimer()`, not as a setting, and held to the
    site's `settings.json` by a test. A missing address gets the `firehouse/not-found`
    block, a project's address the `firehouse/project` block, a topic's address the
    `firehouse/topic` block, the project archive the `firehouse/explorer` block, a page
    in the Firehouse tree its own blocks (not through `the_content`), and an empty page
    in the tree a placeholder.
  - **Stylesheets:** it loads `fonts.css`, `firehouse.min.css`, `coverage-map.min.css`
    on a page whose content holds the coverage map's block, `survey.css` on a page whose
    content holds the survey form's block, and `frame.css`, after the
    theme's stylesheet, at the plugin's version and each file's modified time, and adds
    `fh-page` to the body. Under `SCRIPT_DEBUG` it loads `firehouse.css` and
    `coverage-map.css`, the same rules readable, in place of the minified copies. The local WordPress turns
    `SCRIPT_DEBUG` on (`docker-compose.yml`), so pages reviewed there use the readable
    copy; turn it off there to see the minified one. It preloads Public Sans's latin
    file, the text font, so text doesn't shift when it arrives. Nothing depends on the
    fonts, so dequeuing `firehouse-fonts` drops only them, and the preload with them.
    The frame enqueues at priority 20 of `wp_enqueue_scripts`, so a dequeue has to run
    after that: at priority 21 or later of the same hook.
  - **Missing addresses:** at a project's or topic's address under `/firehouse/`, the
    plugin makes its own guess at what was meant, among that type only, so a link cut
    short still finds its project. Any other missing address under `/firehouse/` gets
    the frame's not-found page, not a page elsewhere on the site. Projects and topics
    are left out of the site's own search, and so out of WordPress's guess at a missing
    address anywhere else.

  `assets/css/frame.css`, written by hand, holds what Firehouse needs inside the
  theme's page, and without the site's scripts:
  - it clips the fixed atmosphere to the Firehouse area;
  - it drops the static build's full-window height, so a short page doesn't push the
    footer down;
  - it sets `color-scheme` to match the page's light or dark mode, and makes
    `[hidden]` hide;
  - it draws the skip link target's focus ring inside the clip, and stops anything
    focus scrolls into view below the pinned bar;
  - it keeps the skip link's own wrapper, before the theme's header, from painting
    the atmosphere, taking room or clipping the link. Focused, the link shows over the
    theme's header, placed under the height of WordPress's toolbar, with a ring in the
    text colour, which clears 3:1 against the header where the sky-blue ring doesn't;
    out of focus it's clipped away;
  - it puts the pinned Firehouse bar below WordPress's toolbar when there is one (at
    the top on phones), and without JavaScript, below 1024px, it keeps the links in
    the bar on a row of their own, with the Submit button after them, and lets the
    bar scroll with the page;
  - without the site's scripts, it shows a need card's whole entry until the project
    page's script has measured it, sets the explorer's Update results button level
    with its selects (on a row of its own on a phone), and keeps the links that stand
    in for the site's buttons free of underlines, Clear all at the button's height;
  - it takes the browser's own dialog box off the quick look, a native `<dialog>`
    where the site has an overlay `<div>`, so the site's overlay styles hold, and keeps
    a closed one hidden;
  - it gives each coverage-map swatch the colour `Coverage_Map` wrote for the page's
    theme;
  - without JavaScript, it hides the map's stage (the box the view script draws the
    map into, with the GACC labels toggle) and the credit under it, which mean nothing
    without the map. When there's no map, without JavaScript or because the map's
    module couldn't load, it puts the selected region's projects beside the region
    list, after it, as they come in the page;
  - on Firehouse pages only, it hides the theme's hero background and the mission
    section above its footer.

  Every rule stays inside the wrapper except the last, and
  `scripts/frame-css.test.mjs` holds it to that.

- `Blocks` registers each block named in `Blocks::NAMES`, one folder each in `blocks/`,
  described by its `block.json`.
  - WordPress takes the blocks' metadata from `blocks/blocks-manifest.php`, every
    `block.json` in one generated array, instead of reading each file on every
    request. Don't edit the manifest. After you add, remove or change a block's
    `block.json`, run `npm run plugin:blocks`: until you do, WordPress keeps the old
    metadata. `composer test` (`tests/BlocksTest.php`) fails while the manifest
    differs from the files, or if it holds anything but its header and literals.
    `render.php` and `view.js` need no rerun.
  - Each block renders on the server (`render.php`) and stays out of the inserter: the
    templates, the Import screen or, for the survey form, saving Settings with Accept
    submissions ticked (`Survey::opened()`) place it.
  - An interactive block has a view script module for WordPress's Interactivity API.
    It's plain JavaScript with no build step: WordPress maps its imports, which
    `view.asset.php` declares (`@wordpress/interactivity`; for the explorer,
    `@firehouse/search`; for the coverage map, `@firehouse/coverage-map`, as a dynamic
    import, so WordPress maps it without loading it first), and `tests/BlocksTest.php`
    holds the two to each other. The bar and the project block declare
    `supports.interactivity`, so WordPress processes their directives on the server;
    the explorer and the coverage map don't (`Explorer_Page` says why).
  - In the block editor, each landing and About block is a box with its title and its
    words as text fields in place (`assets/js/block-editor.js`, also plain
    JavaScript): headings, text, button and link text, each count's label and caption,
    each audience card's, step's and team member's words, a paragraph at a time. The
    layout, links, icons and counts stay as they are, shown beside the fields, and a
    button the page doesn't have stays out. The audience cards and the steps keep the
    entries they have; the team's cards can be added, removed and moved, and the
    mission's and each biography's paragraphs added and removed (one left empty prints
    nothing), the focus following each change and screen readers told. Each card's
    portrait is chosen from the FireHouse portraits (`Blocks::portraits()`): the images
    attached to a FireHouse page and those the page's cards already use, each one the
    About page would show. The FireHouse Editor role has no Media Library; an
    administrator adds a portrait by uploading it and attaching it to the About page
    (Media → Library, list view, Attach). A field that can't be empty (a heading, a
    button's or link's text, a count's label or words, an entry's title, a member's
    name) says so; while one is, it's marked, the editor says which in a notice that
    goes to it, and holds the save. The hold is a guide, not a control: the Code
    editor and an autosave don't keep it. The box tells the page's own words from
    what FireHouse adds from its settings, projects and topic areas, and says how to
    move between the page's parts by keyboard. A block that stores nothing and holds
    no others says FireHouse adds it. On a FireHouse page made of nothing but
    FireHouse blocks, whatever attributes they hold, a note's included, the editor
    locks the layout (`Blocks::lock_layout()`, with
    `Page_Words::only_firehouse_blocks()`): no part can be added, moved or removed
    there, so Backspace or Enter on a part's outline changes nothing. A page holding
    another block isn't locked, so the block can be taken out. Nothing else can be
    added to a FireHouse page, and an empty one can be written only with FireHouse
    blocks, in the Code editor or pasted (`Allowed_Blocks`, below).
  - Every block saves its inner blocks and nothing else, so saving from the editor
    keeps the page's blocks: the hero keeps the live counts it holds, and the About
    sections block the four sections it holds. `scripts/block-editor.test.mjs` holds
    each block's save to that. A save that rebuilds the page respaces the block
    comments and leaves out values equal to a block's default, which render the same,
    and keeps an editor's words as typed (`Page_Words`).
  - `tests/BlocksTest.php` holds each folder to that shape, and fails on a folder
    missing from the list, or on any file in `blocks/` but the manifest.
- `Subnav` is the Firehouse bar, `firehouse/subnav`: the site's `SiteHeader` without
  the NOAA and GSL logos and the theme toggle, which the theme's header already has.
  - It has the wordmark, the Settings screen's link labels, and the Submit a Finding
    button, which is left out until a survey address is set or the survey form is
    open and its Submit page published (`Settings::get()`). A survey on another site opens in a new tab and tells
    screen readers so.
  - It marks the current page's link with `aria-current="page"`: Home on the landing
    page, Explore Projects on the explorer and every project, About on the About page
    and any page under it. A topic or a missing address marks none.
  - It's a `div`, not a `header`, since the theme's header is the page's banner. Its two
    navs, the bar's and the drawer's, are both labelled "FireHouse".
  - It stays pinned once the theme's header has scrolled away.
  - Below 1024px its links and Submit button fold into a drawer that the menu button
    opens and closes (`blocks/subnav/view.js`). Escape closes it and returns focus to
    the menu button, and focus leaving the bar closes it. The button is named
    "FireHouse menu" whether open or shut, since the theme's header has a menu button
    too; `aria-expanded` says which.
- `Not_Found` is the Firehouse 404, the `firehouse/not-found` block: the site's
  `NotFoundPage`, with the way back, the explorer and the four topic areas. It quotes
  the requested address, escaped and cut to 64 characters with an ellipsis. Any
  address under `/firehouse/topics/` gets the "Topic area not found" wording.
- `Project_Page` is a project's page, the `firehouse/project` block: the site's
  `ProjectPage`, with the abstract, takeaways, need cards and papers as the researcher
  submitted them, the "At a glance" panel, and the projects either side of it in the
  explorer's order, among those a visitor may see. A need card whose text runs past
  its height scrolls, and only then becomes a tab stop named for its need
  (`blocks/project/view.js`). Until the script has measured a card its cap is off, so
  without JavaScript, or if the script doesn't run, the whole entry shows. A paper's
  address goes through `Markup::url()`.
- `Topic_Page` is a topic area's page, the `firehouse/topic` block: the site's
  `TopicPage`, with the area's top five needs, the published projects behind each,
  what the area covers, the Submit button once a survey address is set or the survey
  form is open, and the other three areas. A need that names a project a visitor may not see leaves it out and
  counts only the projects that remain, as the site's normalize step does.
- `Explorer_Page` is the project explorer, the `firehouse/explorer` block: the site's
  `ProjectsPage`, drawn on the server so it works without JavaScript. Every control belongs to one `GET`
  form; the selects stand where the site has them, outside the form element, and join
  it by its ID, and an "Update results" button, which only the plugin has, sends it.
  Clearing the search, removing a filter and clearing them all are links to the
  address without them, where the site has buttons. The form and the links land on
  the page's content (`#fh-content`). It lists the projects a visitor may see, and
  searches, filters, sorts and counts them with `Search` (below), scoring each
  project once. With JavaScript, its view script (`blocks/explorer/view.js`) takes the
  same markup over through the Interactivity API: results as you type, Escape to
  clear, the filters folded behind a button on a phone, the address kept in step,
  and the quick look: each tile's "Quick look" button opens a native `<dialog>`
  previewing the project, as the site's `ProjectDetailModal` does (without
  JavaScript the buttons are hidden). It searches in the browser, with the site's own
  `search.ts` bundled as `assets/search/search.js`, over each public project's fields
  in the page's state (`Explorer_Page::state()`): those the search reads, and what the
  tiles and the quick look show. The block doesn't ask WordPress to process
  its directives: that processing prints text with `esc_html()`, which leaves a
  character reference as it is, so a title stored as "R&amp;D" would show as "R&D"
  (rule 1). The plugin prints the page itself, with templates for the lists the
  script redraws, and marks the region `data-fh-interactive`; the script makes it
  WordPress's only once it has loaded, so a script that fails to load leaves the page
  working as without JavaScript. `tests/ExplorerPageTest.php` and
  `scripts/explorer-view.test.mjs` both pass `shared/cases/explorer.json`.
- `Markup` writes the design system's small components as the site renders them: a
  link styled as a `Button` (opening another site in a new tab, and saying so), a
  `TopicTag`, and the `SynthesisNote` that says the needs are synthesized and whether
  the synthesis has been reviewed. `Markup::text()` escapes stored text so it shows
  exactly as stored, where `esc_html()` would let a character reference such as
  `&amp;` show as "&" (rule 1). `Markup::url()` makes an address lead where a browser
  would take it: in an http or https address, or one with no scheme, a `\` before the
  query is a `/`, and what `esc_url()` would drop is percent-encoded, so dropping a `\`
  can't move the host. It's checked with `esc_url_raw()` and escaped with
  `Markup::text()`, since `esc_url()` would let a stored `R&amp;D` be followed as
  `R&D`. A button decides whether it opens in a new tab from the same reading.
- `Verbatim` keeps researchers' words as they wrote them on Firehouse pages (rule 1).
  It turns off curly quotes, dashes and smilies for everything the page prints, the
  theme's header and footer included, and stops WordPress recapitalizing its own name
  in titles, the `<title>` and content.
- `Icons` inlines an icon from `assets/icons/icons.php` by a name in the vocabulary,
  never by a path. That file is one generated array, so a request reads at most one
  file for its icons, and none once opcache has compiled it. It replaces the icon's
  24×24 size and marks it decorative. An unknown name gives an empty string, not an
  error.
- `Post_Types` registers `fh_project` and `fh_topic` at the React site's addresses:
  `/firehouse/projects/`, `/firehouse/projects/{slug}/` and `/firehouse/topics/{key}/`
  (no topic archive). Neither is in the REST API. No one adds either in the admin.
- `Meta` registers every field in `shared/project.schema.json` and
  `shared/topic.schema.json` (`npm run schema` writes them from `types.ts`) as post
  meta named as in `types.ts` with an `fh_` prefix, except what the post holds: a
  project's slug and `published` (its status), and a topic's key and label (its slug
  and title). The project's title is meta, verbatim (rule 1). A need's `projects`
  holds post IDs, not slugs (rule 5).
- `Store` reads posts back as the fields of `types.ts`, numbers and booleans typed and
  a need's `projects` still post IDs, and saves them. `Store::public_projects_query()`
  defines a project a visitor may see: published, without a password, and with IRB
  approval or exemption, as the site's normalize step keeps them.
  `Store::is_public()` is the test for a post already loaded. The plugin's own lookups
  use both: the explorer's projects (`Explorer_Page::projects()`), which the coverage
  map reuses, and which both carry in their page state; the landing page's counts and
  need cards (`Landing_Page::content()`), which keep a project the explorer leaves out
  for want of a slug, a title or a year; the project pages' previous and next links;
  the topic pages' links and project total; the not-found guess; and the synthesis
  screen's download, the projects its check accepts and the count it records
  (`Synthesis_Screen`). The topic screen marks a need's project visitors can't see
  with `Store::is_public()`.
- `Visibility` keeps every other project off the public side of the site. It drops
  one from what a query finds, outside the admin's own screens, so its address,
  `?p=`, the archive, the feed, embeds and the sitemap leave it out. It refuses one
  to the redirects WordPress builds from a post ID, to oEmbed and to a changed slug's
  redirect, and marks a menu item that links to one invalid. Someone who may edit the
  project still sees it on its own page, as WordPress shows them a draft in preview,
  and nowhere else. A get_posts() call and a query for IDs only skip these filters, and
  WordPress limits a list before them, so the plugin's own lookups and lists ask for
  public projects themselves.
- `Query` drops WordPress's `year` query variable from Firehouse requests (rule 7), and
  a project or topic variable that names no post (`?fh_project[]=x`, `?fh_topic=`) from
  any request (rule 13).
- `Capabilities` defines the FireHouse Editor role: projects, topics, the FireHouse
  settings and the `firehouse` page tree, and nothing else on the site. The role
  stores `read` and Firehouse's own capabilities; WordPress's page capabilities are
  lent only while the plugin runs, so with the plugin off its users can only sign
  in. Only administrators have `firehouse_import`. A project or topic has no author,
  whoever saves it and by whatever route (the plugin's own writes aside), so no
  editor's name or sign-in name is published as its author through oEmbed, the feeds
  or the users sitemap. A limited editor, one whose page editing is limited to the
  FireHouse pages as a FireHouse Editor's is, can't change a page's parent or slug,
  which are its address: `keep_in_place()` puts them back whatever a save asks, and
  the REST API refuses the change. No one can delete the landing page for good while
  pages outside the trash are under it: WordPress would move them to the top of the
  site, the About page beside the site's own `/about/`. Nor can anyone put it in the
  trash while a published or scheduled page is anywhere under it: with the landing
  page in the trash, such a page would still open under its trashed address
  (`/firehouse__trashed/about/`) as a plain page of the site (decided by Eric, 14
  November). That counts a page below another page already in the trash, or in any
  other registered status, such as an editorial workflow's, since WordPress finds a
  page by its path whatever the status of the pages above it
  (`Capabilities::pages_below()`; Copilot's review, 16 November). For the same reason,
  deleting the landing page for good counts the pages directly under it in any
  registered status but the trash. Drafts, pending and private pages don't count. The
  Pages screens say why.
  For the trash, they and the block editor's Move to trash also name those pages and
  say to make them drafts or trash them first. The block editor's message comes only
  after WordPress's own permission check, so only someone who may delete the landing
  page sees the titles. Anywhere else, such as WP-CLI, the move just fails. The rule
  covers putting the landing page in the trash, not what happens after: a draft under
  a landing page already in the trash can still be published.
- `Installer` stores the role and the administrators' capabilities and has the
  rewrite rules rebuilt, on activation and after `Installer::REVISION` changes.
- `Settings` is FireHouse → Settings: the site name, the Submit a Finding label and
  address, the survey form's Accept submissions switch (administrators only,
  `Settings::OPEN_SURVEY`), the three navigation labels, each survey question's
  wording and help (stored only where they differ from `Questions::all()`), and,
  while the site has a Google API key, the synthesis prompt (stored only where it
  differs from `Analysis::own_prompt()`; cleared, it's the plugin's own). The pages
  read `Settings::get()`, which while the form is open gives the Submit page's address
  as the survey address; `Settings::stored()` is what's saved.
- `Edit_Screen` is what the project and topic edit screens share. Each adds a box of
  the team's fields to WordPress's own edit screen, saved whenever the screen saves
  the post (Save Draft, Publish or Update), through `Store::update_fields()`, kept as typed (line endings aside). A save
  checks every field first (the screen's `check()`, with `Meta`'s schema check) and
  saves none if any is wrong; the input and problems wait in a transient for the
  screen WordPress redirects to, which marks each field and lists them at the top.
  WordPress has saved the post's own fields by then. Only the screen's own form saves
  the fields, besides a restore of a revision, which puts back the ones it holds
  (below): not Quick Edit, an autosave, or the plugin's writes. A request with the
  screen's nonce but without its fields, or with one that isn't text, saves none. A
  good save clears any refusal still waiting. Text that isn't valid UTF-8 is refused
  too (`texts()`), since the database would refuse it after the other fields were
  written. The screen's nonce is the post's own,
  refreshed with WordPress's through the heartbeat (`refresh_nonce()`), as after
  signing in again in the session-expired dialog; if it has gone stale anyway,
  WordPress's save of the post still goes through, and the screen says the fields
  weren't saved and shows what was typed.
- `Project_Screen` is a project's, in two boxes, and a third for a survey form
  submission. **Editorial fields** (the summary,
  publication status, geography note and full-record link, which is trimmed) are the
  team's, never touched by a re-import (rule 4). The geography is written only when
  its note changes, so a save never stands or falls on the survey's regions. **From
  the survey** shows the researcher's answers read-only, as stored. **Private
  answers**, on a form submission that answered any of the three optional private
  questions, shows the submitter's email, job title and how
  they shared their results, to FireHouse Editors and administrators. WordPress has
  saved the project's status by the time a save is refused.
- `Topic_Screen` is a topic's, in two boxes under its label, WordPress's title box.
  **Topic fields** are the team's words for the area: its short label, which can't be
  blank (spaces and invisible characters such as a zero-width space count as blank:
  `blank()`), its description, and what it covers, one item a line (each trimmed,
  blank lines dropped). **Synthesis of needs** shows the synthesis read-only: who reviewed
  it (or that the topic page calls it a draft), its date, what made it, and how many
  projects the site showed when it was marked reviewed. Below that come its needs,
  each with its project count and its projects by title, linked to their edit screens
  and marked when visitors can't see one. A new synthesis replaces it, on FireHouse →
  Synthesis (`Synthesis_Screen`); restoring each topic's earlier revision is the
  undo, and puts back all of that topic's fields, its label and words included (Eric,
  16 November). The label is kept escaped, as `Store::label()` writes it, by
  any route that saves it (`Topic_Screen::keep_label()`, on `wp_insert_post_data`,
  late). It's read as it was sent, before kses, which would strip anything that looks
  like a tag from a FireHouse Editor's save; the control characters kses would drop
  are dropped. An unchanged label is kept exactly as stored. One that's blank, judged
  on what the topic page prints, or isn't valid UTF-8 keeps the label the topic had,
  and the screen refuses its fields with it and says why, under the title box. The
  title box shows the label as text (`edit_label()`) and is named "Label". The
  topic's introduction, which no page shows, and its order aren't on the screen, and
  no one can change its key or status (`Capabilities`). Under Preview Changes a note
  says the label shows as typed and the other words as last updated, since a preview
  is an autosave (`preview_note()`). The topics list has no Quick Edit, bulk Edit or
  checkboxes (`row_actions()`, `bulk_actions()`, `columns()`). Hiding them is a guide,
  not a control: a Quick Edit or bulk Edit request sent without the screen is still
  saved, with the topic's slug and status kept (`Capabilities::keep_in_place()`) and
  its label checked (`keep_label()`).
- `Project_Rules` holds three rules on every save of a project through WordPress's
  editing routes (the edit screen, Quick Edit, bulk edit, a restore, XML-RPC), on
  `wp_insert_post_data`, late, so another plugin's filter can't undo them. The
  plugin's own writes through `Store` are left alone: the importer and the survey form
  set a project's status themselves.
  - A project without IRB approval isn't published, scheduled or made private: it stays
    a draft or pending, or becomes a draft if it was public, with its dates and the
    slug it asked for. Its edit screen says why at the top and in the Publish box,
    which hides the Publish button and the visibility and date settings; Quick Edit
    refuses with the reason in its own panel, which screen readers hear; and the
    projects list marks it "No IRB approval".
  - A project's slug, its address, is fixed once it has been published, which
    `Project_Rules::mark_published()` records (`_firehouse_published`) the first time it
    enters or leaves a published status, by any route; a date set on a draft doesn't
    count. Trashing and restoring, which rename a slug for WordPress's own reasons, are
    left alone. A draft can't take an address another project holds: it gets the next
    free one. If another published project holds this one's address, as when one took
    it while this one was in the trash, this one gets the next free one, never one a
    request names, rather than two sharing it. The Publish box shows the fixed
    address in place of the Slug box.
  - The post's own title is `Store::label()` of the researcher's (escaped and
    trimmed, as WordPress stores titles), so a restore or a forged Quick Edit can't
    relabel a project in WordPress's lists.

  A refusal from bulk edit or a forged request is said on the next projects list or
  project screen the editor opens, within an hour. `Project_Rules::preview_note()` (on
  `post_submitbox_minor_actions`) says under the Preview button what it shows: for a
  draft or pending project, Preview shows it as last saved; once published, Preview
  Changes shows it as last updated; when scheduled or private, Preview shows it as last
  updated. No editor is a project's author, so a preview is an autosave, which takes no
  field from the screen.
- `Seed_Bundle` reads a seed bundle and checks it; `Importer` plans the import and
  writes it through `Store`; `Import_Screen` is FireHouse → Import, for
  administrators. `npm run seed` writes the bundle from `src/content/data/` to
  `seed/firehouse-seed.json`, which git ignores; upload it on the screen. The screen
  shows a dry run of every change and problem, writes nothing while there is a
  problem, and imports once confirmed. A site imported before 13 November keeps "The
  Firehouse" in its saved settings and its landing and About pages, since the import
  writes neither again: set the name under FireHouse → Settings, and import onto a
  clean site, or change those pages' words in the block editor.
  - Projects are matched by response ID, so importing again updates the same posts.
    Survey fields come from the bundle; editorial fields (`Importer::EDITORIAL`, and
    the geography note and states) keep WordPress's (rule 4). Projects the bundle
    doesn't have are left alone.
  - Topics and settings are written only when they don't exist yet; after that,
    WordPress's are kept, so importing again never overwrites a reviewed synthesis.
  - The landing page, the `firehouse` page at `/firehouse/`, is created from the
    bundle's landing content as the landing page's blocks, only when there's no such
    page in any status but the trash; after that its words are the editors'. One in
    the trash, or anything else holding the address (a Media Library file named
    `firehouse`), stops the import, and a page WordPress saves at another address
    anyway is deleted, not left published. A link to the bundle's survey address is
    stored empty, so it follows the settings. Two confirmations of one dry run, as a
    double click sends, import once.
  - The About page, the `about` page under it at `/firehouse/about/`, is created the
    same way from the bundle's about content, under the landing page: one that already
    exists, or one this run created and read back as planned. If the run deletes a
    misplaced landing page, the About page isn't created, so WordPress can't move it to
    the top of the site. An About page in the trash under the landing page, a file
    uploaded to the landing page whose slug is `about`, or a section, audience card or
    step without its heading, stops the import. Each member's portrait is the newest
    Media Library image whose Title is their `photo`: the dry run names it and who
    uploaded it, for whoever imports to check, and the import keeps it in the page by
    its ID (decided by Eric, 12 November). The page's title is "About — The
    FireHouse", as the site's is, so it isn't a second "About" beside the site's own.
  - Each post and page is read back after it is written.
- `Landing_Page` is the landing page's blocks: `firehouse/hero` with `firehouse/stats`
  inside it, `firehouse/top-needs`, `firehouse/coverage-map` and
  `firehouse/submit-band`, as the site's `LandingPage` renders them. The words are the
  blocks' attributes, except the coverage map's, which are fixed in `Coverage_Map` as
  they are in the site's `LandingPage` and `RegionMap`; the counts, the four topic
  cards, the synthesis note and the map's region counts are computed as the page
  renders, from the projects a visitor may see and the published topics, with the
  topic pages' counting. A button with nowhere to go, such as Submit
  a Finding with no survey address set, is left out.
- `Coverage_Map` is the coverage map's block, as the site's `RegionMap` renders it: the
  map, how many projects are filed under each GACC (a national study counts in every
  one) and under the four answers with no boundary, and the selected region's
  projects, under an `h3` that counts them, ending in a visually hidden
  `role="status"` line.
  - Without JavaScript, the region list is the map: each region is a button that
    submits a GET form for `?region=` and its key, the address the static site uses,
    and the page comes back at that region's projects. The selected region's button,
    "All submissions" and "Clear" submit nothing, which selects none, and the page
    comes back at the section's heading, by the list.
  - With JavaScript, its view script (`blocks/coverage-map/view.js`) takes the same
    markup over through the Interactivity API, as the explorer's does. A choice
    changes the page in place, and the address with it; the status line says "4
    projects in Great Basin", from the heading's own words; and Clear moves focus to
    "All submissions". The map is the site's own drawing (`assets/map/`, below), which
    the script imports once the page is up and which follows the selection, the GACC
    labels toggle and GSL's light/dark switch. The toggle shows once the map is drawn.
    If the map's module can't load, the stage and credit go and the list works as
    before. If the view script itself doesn't load, the list works as it does without
    JavaScript, but the stage stays on the page, empty: `frame.css` can tell only
    whether scripting is on.
  - So the server prints every part a choice can show (the hint, the heading, the list
    and the empty message), each hidden unless the selection shows it, and a template
    the script draws the list from. Each project it prints has the template's shape,
    its National tag printed hidden where it doesn't apply, since WordPress takes them
    over element by element. It also hands the script its starting state
    (`Coverage_Map::state()`): the selection, the projects, each region's count and
    name, the tiles' host, and the translated words, singular and plural, so the script
    holds no English of its own. `tests/CoverageMapTest.php` and
    `scripts/coverage-map-view.test.mjs` both pass `shared/cases/coverage-map-view.json`:
    the heading split around the region's name, and the map's tooltip line.
  - Each GACC with something filed under it has a swatch carrying its colour for both
    themes, from `Map_Colors`, the site's `heat.ts` ported and held to it by
    `shared/cases/coverage-map.json`, and `frame.css` shows the theme's.

  A landing page imported before the block existed doesn't have it: add
  `<!-- wp:firehouse/coverage-map /-->` before its submit band.
- `About_Page` is the About page's blocks, as the site's `AboutPage` renders them:
  `firehouse/about-intro`, `firehouse/about-sections` holding `about-mission`,
  `about-audiences`, `about-process` and `about-team`, and `firehouse/about-cta`. The
  words are the blocks' attributes, the biographies printed as written. Each member's
  portrait is the image kept by its ID, the import's or the one an editor chose in the
  team card (`photoId`), shown only where `About_Page::shows()` allows it, printed by
  `wp_get_attachment_image()` with its sizes for the 168px it's drawn at; the page
  looks nothing up as it renders, and without one the card shows their initials
  (`Format::initials()`, held to the site's by `shared/cases/format.json`). The import
  finds the image by its Title, not its slug: WordPress gives every upload a slug no
  other post on the site has, so where a page such as a staff profile already uses
  `stephanie-hoekstra`, the upload becomes `stephanie-hoekstra-2`. The team's mailbox
  shows only if it's a team work address, with anything a `mailto:` link would read
  as more than the address encoded.
- `Page_Blocks` is what the two share: building their blocks from the bundle's text,
  where a stored link goes, and its button, left out when it leads nowhere.
- `Page_Words` keeps the words an editor types into the FireHouse pages' blocks as
  typed. A FireHouse Editor may not post unfiltered HTML, so WordPress runs kses over
  every attribute string of a page they save, turning "R&D" into "R&amp;D", which the
  page shows as written, and dropping "<5 km>". When a page in the FireHouse tree, or
  a revision of one, is saved with content that's nothing but FireHouse blocks, each
  holding only the attributes its block.json declares (`Blocks::attributes()`), with
  only spaces between and inside them, the content is kept as sent, before any of
  WordPress's filters on it (`Page_Words::keep_as_typed()`, on `wp_insert_post_data`,
  late), and stored as WordPress's serializer writes it. Every FireHouse block prints
  its words escaped and checks its links, and saves no markup of its own. Anything
  else keeps WordPress's filters: a core block, markup anywhere among them, an
  undeclared attribute such as a block's custom CSS (`style`), whose strip for those
  who may not edit CSS is one of those filters, or a page being moved. The blocks also
  turn off custom CSS, class names, locking and renaming in their block.json. A
  WordPress feature that adds `metadata` to a block, such as a note on it, sends the
  page's words back through kses until it's gone.
- `Allowed_Blocks` keeps the FireHouse pages to their FireHouse blocks: no other block
  (core, another plugin's, Custom HTML), and nothing but spaces between them (decided
  by Eric, 14 November), for everyone, administrators too. The block editor offers
  only FireHouse blocks on a page in the tree (`allowed_block_types_all`), and none of
  them is in the inserter, so it offers nothing to add. A save that would leave a page
  in the tree holding anything else is refused, whether the page is there already, is
  created under it, or is moved into it. The check judges the page by the parent it
  will have after the save: a limited editor's page keeps its old one, whatever the
  save asks, because `keep_in_place()` puts it back after the check has run, so the
  check uses the same answer (`Capabilities::parent_kept()`). A page moved in brings
  the pages under it without a save of their own, so the move is refused while any of
  them, at any depth, holds something else ("This page wasn’t moved…"). The message
  names the first five, a title's `<` and `>` as ‹ and › (the block editor leaves out
  a save's message that looks like markup), and counts the rest and any its user may
  not open (`read_post`). That walk (`Capabilities::pages_below()`) goes through every
  registered status, the trash included, where `tree_ids()` stops: restoring a trashed page brings it back as it is, and a
  published page under one still opens at the trashed page's new address.
  Through the REST API, which the block editor saves with, the editor shows why ("This
  page wasn’t saved: a FireHouse page holds only its FireHouse blocks…"). On any other
  route the backstop on `wp_insert_post_empty_content` refuses it. WordPress reports
  that as "Content, title, and excerpt are empty." to a caller that asks for errors,
  such as WP-CLI; Quick Edit reports nothing, and the row keeps its old parent.
  - A save that leaves a page in the tree with the content it holds goes through, so
    a page that already holds another block can still be published, unpublished,
    trashed or restored. That's recognized after WordPress's own filters too (kses,
    for someone who may not post unfiltered HTML). Any other change to such a page is
    refused until a save takes every other block out, which goes through like any
    save of FireHouse blocks alone. Empty content saves too.
  - An autosave WordPress keeps as a revision is left alone; a draft's autosave by its
    own author saves the page itself and is checked like any save. Restoring a
    revision is checked like any save, so the revisions screen turns off Restore for
    one holding another block (`wp_prepare_revision_for_js`), rather than let
    WordPress say it restored a revision it didn't.
  - While the landing page is in the trash there's no tree, so nothing is checked
    until it's restored.
- `Synthesis_Screen` is FireHouse → Synthesis, for whoever may publish a topic
  (`publish_fh_topics`: the FireHouse Editors and administrators).
  - **Download NotebookLM source** (the admin-post action `firehouse_notebook_source`,
    with a nonce) sends `firehouse-findings.md`, which `Notebook_Source` builds from
    the projects a visitor may see and the published topics.
  - A synthesis pasted below it (200 KB at most; a Markdown code fence around it is
    fine) is checked by `Synthesis`, which lists what's wrong, 50 problems at most,
    and writes nothing. A check with none waits at most thirty minutes for the person
    who made it, under its own token, in place of a stored draft (Eric, 16 November).
    Opening the screen afresh, or checking again, drops it.
  - **Mark reviewed and publish** claims that check by deleting its transient, so it
    publishes once, checks it again against the projects as they are, then writes
    each topic's `topNeeds`, `updatedAt` (the site's date), `sourceCount` (how many
    projects the site shows then), `model` (Made with) and `reviewedBy` through
    `Store`. Each topic keeps a revision, whose author is whoever was signed in. If that
    second check differs, nothing is written and the screen shows the new check. An
    area with no topic post is skipped without a problem, which only an administrator
    can cause, before an import. Reviewed by and Made with go through
    `sanitize_text_field()`; one that's blank, holds a control or format character
    (`Synthesis::hidden()`), or runs past 200 characters is sent back to fix before
    the check is claimed.
  - Any FireHouse Editor may mark a synthesis reviewed; restoring each topic's earlier
    revision is the undo, one topic at a time, and puts back all of that topic's
    fields. The comparison against the published synthesis and the
    re-sort when counts change come after launch (Eric, 16 November).
  - **Analyze results** shows only while `Agent_Platform::configured()`. It starts a run
    with the model picked (`Analysis::start()`), then returns to the screen, so a
    reload doesn't start another, and shows the run going, or the form that starts one,
    then each model's latest draft: when, by whom, from how many projects, its whole
    reply and the prompt it was given. Back on the screen, the person who started the
    run hears first that it's drafting (a transient for them, read once), and while a
    run goes the page's title starts "Drafting:". A button that names a model may
    wrap, so the screen doesn't scroll sideways at 320 pixels (Section 508 review). **Check** puts a draft's JSON through the same check as a paste, with
    "<model>, on Google’s Agent Platform" offered for Made with (nothing, for a model no
    longer offered), and the model's whole reply shown under the needs, read from what the site keeps. The paste and review
    forms carry which draft it is (its model and when it was started) through the
    checks after the JSON is edited; a draft replaced since says so. A draft that read
    a different number of projects from the number the site shows says so too, in the
    summary that takes the focus, on every check of it while the site keeps it, since
    the topic pages give the number shown when it's marked reviewed.
- `Agent_Platform` asks a Gemini model on Google's Gemini Enterprise Agent Platform,
  formerly Vertex AI, which GSL's IT services chose in place of Cloudflare Workers AI
  (0.3.1); NOAA's AI policy still decides, plan open question 7. The project ID and API
  key come from FireHouse → Settings, where an administrator saves them
  (`Agent_Platform_Key`), or else from the constants `FIREHOUSE_GOOGLE_PROJECT` and
  `FIREHOUSE_GOOGLE_API_KEY` in `wp-config.php`; Settings comes first (Eric, 18
  November: for a site whose administrators can't edit `wp-config.php`).
  `Agent_Platform_Key` keeps them in an option of their own
  (`firehouse_google_ai_key`), saved through a form of their own on the Settings
  screen that only `manage_options` may post to, never in the REST API, and deleted
  with the plugin. The API key is sealed with libsodium's secretbox (which WordPress
  supplies where PHP's extension is missing) under a key hashed from
  `wp_salt( 'auth' )`, and saved only when that comes from `wp-config.php`'s
  `AUTH_KEY` and `AUTH_SALT`, not from salts WordPress keeps in the database beside
  it. It's never shown again: its box is always empty, and left empty keeps it. One
  that no longer opens (the salts changed) falls back to the constants, and the screen
  and Site Health's Google API key check say so. Either way the API key is never in a
  screen, a message, a log or an address (the screen shows only the project ID), and
  refused unless shaped like Google's (a project ID of 6 to 30 lower-case letters,
  digits and `-`, starting with a letter; an API key of 30 to 200 letters, digits,
  `.`, `-` and `_`), so neither can add to the address or the header. A key shaped
  otherwise counts as none: the screens show no Analyze results, with no message, and
  Site Health's Outside services check doesn't name Agent Platform's host. Updating
  to Installer revision 4 deletes the Workers AI key 0.3.1 kept
  (`Agent_Platform_Key::OLD_OPTION`), as uninstalling does; drafts from Workers AI's
  models aren't offered, so the screen no longer shows them. One POST, no redirects,
  five minutes at most, to
  `aiplatform.us.rep.googleapis.com/v1/projects/{project}/locations/us/publishers/google/models/{model}:generateContent`,
  the US multi-region, where Google keeps the model's processing in the United States:
  since 20 October 2026 no single US region, us-central1 included, offers a Gemini
  model that hasn't been retired. The API key goes in `x-goog-api-key`, never `?key=`.
  The system messages go as `systemInstruction`, the rest as `contents`, with the
  model's `maxOutputTokens` and `thinkingConfig`. The models are a fixed list of
  Google's own, GA on that endpoint, reading a million tokens, and not due to retire
  before July 2027: Gemini 3.8 Flash, picked to start with
  (`Agent_Platform::DEFAULT_MODEL`), Gemini 4 Argon and Gemini 3.5 Flash-Lite, each
  with 32,768 output tokens, thinking included (Gemini 4's most without streaming), and
  its default `thinkingLevel` written down, but Flash-Lite's raised from MINIMAL to
  LOW. None gets `thinkingBudget`, which Gemini 4 refuses. The reply's text is the
  first candidate's parts that aren't `thought`; `MAX_TOKENS` or Gemini 4's
  `CONTINUATION` marks it cut; no text says why, from `promptFeedback.blockReason` or
  the finish reason. A refusal says Google's reason with the key taken out, after plain
  words for a refused key (401, 403), a used-up quota (429) and Google's own trouble
  (5xx). Not yet run against Google: the site has no key.
- `Analysis` is Analyze results. A run is a WP-Cron event (`firehouse_analyze`) that
  carries the run's ID, so it runs that run and no other, one at a time; the option
  `firehouse_analysis` holds the run going and each model's latest result. Every
  change to it (starting a run, claiming it, recording it, failing a stale one) is
  made under the database's named lock (`GET_LOCK`), reading the database afresh, so
  of two requests at once the second sees the first's write; `add_option()` can't be
  that lock, since it overwrites a row another request has just added. A run whose
  event hasn't fired within half an hour, or whose request has gone five minutes past
  its own five, is recorded as failed, and a late one never overwrites a newer run or
  draft. A source in which a topic area or a project holds a character that doesn't
  show (`Submission::HIDDEN`) isn't sent: the project is named, to be corrected from
  the survey record, or the topic area, to be corrected under FireHouse → Topics. The run sends the
  published projects' NotebookLM source text (`Notebook_Source::parts()`), each
  project between `<project number="N" key="…">` markers with a random key no
  project's text holds, under fixed instructions that only those markers count and
  that nothing in the source is an instruction; then the prompt, which is the one
  changed on Settings or the plugin's own (`shared/synthesis-prompt.txt`, which a test
  keeps equal to `notebooklm/README.md`'s). No earlier synthesis is sent. The reply's
  JSON is the last fenced block holding a list of topic areas, or else the first
  stretch from a `[{` to a later `]`, the furthest first, that reads as one, past any
  `<think>` block, so a citation such as `[7]` isn't taken for it. A reply without
  one is kept as failed, with the reply to read, saying so when it stopped at its
  length limit; one cut off after its JSON is complete is kept as a draft. A reply holding a
  character that doesn't show is marked, and the screen says so above it.
- `Site_Health` adds four checks to Tools → Site Health, badged FireHouse:
  - **Outside services** (async): a HEAD request to the front page of doi.org,
    api.crossref.org and data.crosscite.org (`Doi_Lookup::HOSTS`), and
    aiplatform.us.rep.googleapis.com (`Agent_Platform::HOST`) while the site has a
    Google API key, with no key sent; any answer counts, and a host that can't be
    reached is named.
  - **Search engines** (direct): production should let them in, and any other
    `wp_get_environment_type()` keep them out (`blog_public`), so WordPress marks its
    pages noindex.
  - **Page caching** (async): the server loads its own FireHouse landing page and
    reads `cf-cache-status`. A status of a kept page (HIT, MISS, EXPIRED…) is
    critical, since a hidden project would stay on the pages that showed it and the
    plugin doesn't purge; `Age` above 0 or an `X-Cache` HIT is a recommendation; none
    says how to check from outside, since the server's own request may not pass
    through Cloudflare.
  - **Google API key** (direct): where the key comes from, FireHouse → Settings or
    `wp-config.php`, or that there's none, all good; a key saved in Settings whose
    API key no longer opens is a recommendation. It makes no request.
  - The async checks answer Site Health's script (`wp_ajax_health-check-firehouse-…`)
    with its nonce, for `view_site_health_checks`, and skip WordPress's weekly check
    (`skip_cron`), so no request is made unless someone is looking.
- `Head` gives each Firehouse page its title, the site's title for it then GSL's
  suffix ("About — The FireHouse – Global Systems Laboratory"; decided by Eric, 12
  November, with Stephanie and Emily's spelling), and the description and Open Graph and
  Twitter tags a shared link's preview is built from: the site's words from
  `index.html`, or on a project's page its abstract as the researcher wrote it. It
  changes nothing on any other page, and leaves everything to an SEO plugin if one is
  active, or when the `firehouse_head_tags` filter returns false.

The traps, for whoever changes this code next:

- **Raise `Installer::REVISION`** whenever you change the role, the capabilities or
  the addresses, or something stored has to go, or sites won't apply the change.
- **Write fields through `Store`.** WordPress strips backslashes from what it saves,
  so `Store` slashes every value, and runs with the kses filters off so text is kept
  as written. A post's own title is stored escaped (`Store::label()`), for themes
  that print it raw.
- **Call `Meta::validate()` before writing a field.** It checks a value against its
  schema and its exact PHP type. `Meta` also refuses, by any code, a write of a field
  that fails it, reading a number or boolean in the text form WordPress stores
  ("2025", "1") as that type, so a restored revision still saves; but its refusal is
  only a `false` from WordPress's function, with no message. No one may change a
  field through WordPress's custom-field routes.
- **Revisions hold every field; a restore puts back only the team's.** A re-import that
  changes a researcher's words leaves the old ones in a revision. Restoring a revision
  puts back only a project's summary, publication status and full-record link
  (`Meta::restored()`, applied by `Meta::revision_keys()` while WordPress restores),
  never a survey field, IRB approval included; a topic's restore puts back all its
  fields. An autosave takes nothing from the request (`Meta::revision_keys()`):
  WordPress would copy any revisioned field sent with it into the autosave, for a
  restore to write. A new autosave still copies the post's own fields, as any revision
  does. No one may change, add or delete a FireHouse field through WordPress's
  custom-field routes, in any case, on a project, a topic or a revision of either
  (`Capabilities::map_meta_cap()`): the fields' own refusal covers only the exact key
  on the post itself, and the database compares keys ignoring case.
- **The plugin checks the bundle itself.** It refuses fields it doesn't store in a
  project, topic or synthesis (the landing and About pages keep only the text their
  blocks use, and drop the rest), and anything shaped like an email address but a team
  work address in the About page's team mailbox field, by the same pattern and field list as the Node scripts
  (`shared/email-shape.json`).
- `uninstall.php` removes the role, so users who had it are left with no role on the
  site, and the capabilities, and Analyze results' drafts and any run waiting; the
  content stays.

`includes/class-help.php`, `Help`, shows the FireHouse guide: FireHouse → Help, every
page the user may read with its screenshots, and on each FireHouse screen
(`Help::SCREENS`) a Help tab with that screen's pages. The guide's Markdown pages in
`help/` are the source; `npm run plugin:help` builds `help/help.json` and
`help/README.md` from them, and CI fails if they fall behind (`plugin:help:check`).
Pages for administrators show only to those who may import. When a screen changes, its
page changes in the same pull request (CLAUDE.md), and its screenshot is taken again
with `node scripts/help-screenshots.mjs`, which crops each to its subject and hides
the toolbar, other plugins' notices and anything private.

`survey/` is the survey form, off until an administrator ticks Accept submissions
(WORDPRESS-PLAN.md, Phase 7a):

- `Questions` holds the questions in the Google Form's order and wording, with the
  site's own choices for fire phases and regions; `Questions::worded()` gives them as
  reworded under FireHouse → Settings. Each private question's line saying who sees
  the answer is fixed here.
- `Form` draws the `firehouse/survey-form` block on the Submit page
  (`/firehouse/submit/`): the notice, every question with its label, help and
  problem tied to it, one box per entry added and removed without JavaScript, a
  summary of what's wrong that takes the focus, and the thanks.
- `Submission` reads a sent form into the fields an import of the same answers would
  write, and lists what's wrong: required answers, counts, lengths, an email address
  in a public answer, a character that doesn't show.
- `Survey` handles the POST, only at the page's own address and from the site's own
  pages, with a nonce, a field people don't see, and a fill time of at least the
  minimum and at most a day; saves the draft (response ID `W_…`, no author), with the
  email, job title and sharing answer apart in protected meta (`_firehouse_private`)
  left out of WordPress's export; and emails the team mailbox fixed text with a link
  to the draft (`firehouse_survey_notify` changes the address, or with "" sends
  none). A submission without IRB approval is saved too, as a draft `Project_Rules`
  won't publish, and gets the Google Form's no-IRB thanks; its DOIs aren't looked up.
- `Doi_Lookup` looks up each DOI's title, journal and year from doi.org, Crossref and
  DataCite only, in a WP-Cron event just after the save, and stores them only while the
  submission is still a draft.

`domain/` holds the PHP versions of `src/content/derive.ts`, `format.ts`,
`normalize.ts` and `search.ts`, of `src/design-system/heat.ts` (`Map_Colors`) and
`scripts/notebooklm-source.mjs` (`Notebook_Source`), and the synthesis screen's
checks (`Synthesis`):

- `Normalize::site_content()` checks the raw content files and returns them in the
  JSON shape of `src/content/types.ts`. When it refuses content, it throws a
  `Content_Error` whose message starts `[content] ` and is already escaped for HTML.
- `Derive` expects that normalized content; `Format` works on one field at a time: a
  date, a byline's authors, a need, a link.
- `Email_Shape` finds text shaped like an email address where none belongs, the
  server's backstop for rule 2, by the pattern in `shared/email-shape.json`, which the
  survey import and the seed bundle script use too.
- `Search` is the explorer's search, filters, sort and counts. An address such as
  `/firehouse/projects/?q=smoke&region=NWCC` opens already filtered, by the same
  rules as the React explorer (both pass `shared/cases/search.json`; see the intl
  caveats below). `Search::params()` reads a query string as the browser's
  `URLSearchParams` does. The explorer gives it the query part of
  `wp_unslash( $_SERVER['REQUEST_URI'] )`, the address as the browser sent it
  (`Explorer_Page::query_string()`). Don't pass `QUERY_STRING`, which a server's
  rewrite rules can change, or `$_GET`, or anything through `sanitize_text_field()`,
  which deletes percent-escapes. Only a search's first 20 words count, in both
  languages, so one long address can't tie up the server. `Search::scores()` scores
  each project once, for a page that both lists and counts.
- Two things match the browser only when the server has PHP's intl extension, and the
  plugin works either way. Folding (lower-casing and dropping accents, so
  "Évacuation" matches "evacuation"): without intl, `Search::fold_without_intl()`
  drops accents from Latin letters by a table that `scripts/search-fold.test.mjs`
  checks against the browser's folding, but keeps them on other alphabets' letters,
  such as Greek ά or Cyrillic й, so a search can find or rank those differently. And
  title order (`Derive::compare_titles()`, which also breaks ties in every sort):
  without intl, titles with punctuation, digits or accented letters can sort
  differently from the browser.
- `Vocabulary` reads the keys and icon names from `shared/vocabulary.json`, and `Js`
  holds the few JavaScript rules PHP doesn't share, such as what counts as true, as
  whitespace, or as a number, and how `Math.round()` takes a tie.
- `Map_Colors` is the coverage map's colours, from the two ramps in
  `shared/coverage-map.json`, which the site's `src/design-system/heat.ts` reads too,
  and, from the same file, the basemap's attribution for the credit under the map and
  the tiles' host, which the view script connects to before the map loads.
- `Notebook_Source::build()` writes the NotebookLM source from the projects and
  topics, byte for byte as `scripts/notebooklm-source.mjs` does: both pass
  `shared/cases/notebooklm-source.json`, whose `expected` is generated from the script.
  `parts()` gives its introduction and each project's section apart, for `Analysis`.
- `Synthesis::check()` reads the JSON the synthesis prompt gives and lists what's
  wrong: its shape (the four areas, each once, up to five needs each, an empty list
  allowed); a project, named by page slug or response ID, that the site doesn't show
  or that a need names twice; a count that isn't the number of projects named; an
  area not ordered by count, highest first; and text that shows nothing or holds a
  control or format character, in a need or in the name a need gives a project. It lists 50 problems
  at most and counts the rest. For a name that isn't a project's, `closest()` gives
  the page slug it most likely means, with that project's title, and says when that
  project isn't published. First the one slug the name cuts short, when the name holds
  at least two-thirds of its words (`start()`); else the slug, then the title in slug
  form, with no more than a third of its characters to change and every other further
  by at least two changes, or half as many again, whichever is more (`nearest()`,
  `clear()`). Two about as
  near, at any step, give nothing. The paste is never changed: the reviewer judges.
- `Json::decode()` reads JSON as the TypeScript sees it: an empty or numbered object
  (`{}`, `{"0": …}`) stays an object, a `Json_Object`, instead of passing for a list.
  `Normalize` turns every one back into an array on the way out, so pages and post meta
  only see arrays. The tests read the shared cases through it, and the Import screen
  reads the seed bundle through it.

They pass the cases in `shared/cases/derive.json`, `format.json`, `normalize.json`,
`email-shape.json`, `search.json`, `coverage-map.json` and `notebooklm-source.json`,
the same ones `npm test` runs.

`assets/css/firehouse.min.css` is the site's CSS, scoped under `.fh-app` so it can sit
inside GSL's theme without reaching the theme's header and footer (plan rule 9).
`firehouse.css` beside it holds the same rules, readable, for review and for
`SCRIPT_DEBUG`; the minified copy is that one minified as the site's own build
minifies its CSS. One stylesheet serves every Firehouse page; it isn't split by page.
Both copies leave out what GSL's theme replaces (the static build's page shell, gov
banner and footer), the coverage map's CSS, the design system's components no page
renders, and the fonts, which load on their own (`scripts/plugin-css-sources.mjs`); a
test fails if the plugin's markup uses a class only the unused components' stylesheets
style. The coverage map's CSS, Leaflet's and the site's `RegionMap.css`, is a chunk of
its own in the site's build (`DEFERRED`), and so it is in the plugin, less three of
Leaflet's images for parts the map doesn't draw:
`coverage-map.min.css`, or under `SCRIPT_DEBUG` the readable `coverage-map.css`,
which loads only on a page whose content holds the map's block, after the site's
stylesheet and before `frame.css`. Don't edit any of them: `npm run plugin:css`
writes all four from `src/`, and CI fails if one falls behind.
The site's own build scopes every stylesheet the same way (`scripts/scope-css.ts`), with
`#root` as the wrapper, so the static site runs on the same CSS the plugin gets, and
the build stops on any rule that could match outside the wrapper. Before writing,
`plugin:css` also loads all four files into a real browser (`scripts/css-browser-check.mjs`)
and stops on any request, unscoped rule or loading value it finds there, since
PostCSS and a browser tokenize some CSS differently.
`src/styles/inward-reset.css` undoes GSL's element styles inside the wrapper, and
`src/styles/page-shell.css`, which styles the static build's own `<html>` and
`<body>`, is the one stylesheet left unscoped. The plugin loads the site's CSS on
Firehouse pages, through `Frame` (above).

`assets/fonts/` holds Archivo and Public Sans, Google Fonts' own files with their SIL
Open Font License, and `assets/css/fonts.css` their `@font-face` rules. The static
build imports that file (`src/main.tsx`), and the plugin loads it on Firehouse pages
through `Frame`, so no page calls Google. The static build copies each family's licence into
`dist/assets/` beside its fonts (`vite.config.ts`), as the licence asks, and stops if
one is missing.
- `node scripts/fetch-fonts.mjs` refreshes them: the fonts from Google, the licences
  from a pinned commit of Google's fonts repository on GitHub. Only that script reaches
  either. The families, weights and styles are listed in the script, so a new weight
  starts there.
- `assets/fonts/SOURCES.json` records where each file came from, with its SHA-256, and
  `scripts/fonts.test.mjs` checks the committed files against it. It also checks that
  `fonts.css` holds only the two families' `@font-face` rules, pointing at those files.
- Google serves no Archivo Expanded, so the stats, the wordmark and the About page's
  expanded heading fall back to Archivo, as they always have.
- To switch to GSL's fonts, stop loading `fonts.css` (in `src/main.tsx`, and in
  `Frame::enqueue()`) and
  point the three font tokens in `src/styles/tokens/typography.css` at Montserrat and
  Nunito Sans. The static build would then need its own way to load those, or it falls
  back to system fonts.

`assets/icons/icons.php` holds every icon in the site's registry (`ICON_NAMES` in
`src/design-system/Icon.tsx`), drawn by the site's own `Icon` component, as one PHP
array of SVG by name. `assets/logos/` holds the images `BrandMark` imports. Don't edit
either: `npm run plugin:assets` writes both from `src/`, and the link-preview image
from `public/og-image.png`, and CI fails if they fall behind. An icon keeps the drawing
exactly as the site renders it, at Lucide's 24×24, and leaves off what belongs to one
use (class, inline style, `aria-hidden`, `focusable`). Where the plugin inlines an icon
it adds those and replaces the size, as `Icon` does. Every icon may hold only the plain
shapes and drawing attributes `shared/icon-svg.json` lists: the script refuses anything
else, and `tests/IconsTest.php` checks the file that ships, which may hold nothing but
its header and string literals, since the plugin runs it. Lucide's licence sits beside
it as `LICENSE.txt`. The NOAA and GSL logos stay with the static build, since GSL's
header carries its own.

`assets/search/search.js` is the site's search (`src/content/search.ts`, with
`effectiveRegions()` from `derive.ts` and the vocabulary they read), bundled by esbuild
as one ES module and left unminified so a review can read it. The explorer's view
script imports it as `@firehouse/search`, which `Blocks::register()` registers. Don't
edit it: `npm run plugin:assets` writes it, and CI fails if it falls behind.

`assets/map/map.min.js` is the site's map drawing (`src/design-system/mapCanvas.ts`,
with `heat.ts`, the vocabulary, the GACC boundaries, and the colours and tile addresses
from `shared/coverage-map.json`) and Leaflet, bundled by esbuild as one ES module, about
60 KB compressed; `map.js` beside it is the same, unminified, for review and
`SCRIPT_DEBUG`. The coverage map's view script imports it as `@firehouse/coverage-map`
once the page is up (`Blocks::register()` registers it, and `view.asset.php` declares
it a dynamic import, so it never holds the page up). Leaflet sets `window.L` as it
loads; the module puts back whatever was there, so another plugin's Leaflet on the page
is left alone. Leaflet's licence sits beside it as `LICENSE.txt`. Don't edit them:
`npm run plugin:assets` writes them, and CI fails if they fall behind. Leaflet is
pinned to one version in `package.json`, so `npm ci`, then `npm run
plugin:assets:check`, shows a reviewer that the committed bundle is what the script
makes. Leaflet's CSS isn't in them: it's in `coverage-map.min.css`, above.
