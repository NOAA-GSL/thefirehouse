# Before this goes public

What's still open before FireHouse goes up on gsl.noaa.gov. Finished items come off
the list; git history and `WORDPRESS-PLAN.md` keep what was done and when.

### Waiting on Stephanie and Emily, or on clearance

Record who confirmed what text, and when, for each.

- [ ] **The synthesis.** The draft in `topicSummaries.json`, which the seed bundle
      imports, was made from four of the eight projects and counts some needs more
      than once per project (`src/content/synthesis.test.ts` pins the four), so every
      page that shows it labels it a draft. Stephanie and Emily's 27 October rerun,
      transcribed word for word in `notebooklm/reviewed-synthesis-2026-10-27.json`
      and checked against the projects by the Research Synthesist, replaces it: they
      mark it reviewed on FireHouse → Synthesis. In this repository, the same needs,
      with each topic's `updatedAt`, `sourceCount`, `model` and `reviewedBy` added,
      replace the draft in `topicSummaries.json` before the seed bundle for
      gsl.noaa.gov is built, since an import publishes the landing page.
- [ ] **Wording still open,** the same in the React site and the plugin. Wording from
      `landing.json` and `about.json` also lives in each imported site's landing and
      About pages: change it there too, in the block editor.
    - "with how often each one came up" (`landing.json`), the last of the three "how
      often" lines. Emily changed the other two on 11 November; one of them, "ranked
      by prevalence across projects", is in both `LandingPage.tsx` and the plugin's
      `includes/class-landing-page.php`, and no test keeps them the same.
    - The "Super Intelligence (SI)" wording Executive Order 14434 requires, as Eric
      chose it on 16 November: "Drafted with Super Intelligence (SI) across …" on the
      synthesis note, and the lines in "Where these needs come from", on the topic
      pages and on the project pages.
    - Whether the synthesis needs its own line saying whose it is.
    - The explorer's "Update results" button, which only the plugin has (the Science
      Communicator suggests keeping it, or "Apply filters"), and its search hint
      without JavaScript, "Searches titles, authors, abstracts, and findings." (it
      offers "Press Enter to search." to follow it).
    - The pills in the quick look and on the explorer's tiles, which a screen reader
      hears as a run of words ("Before During Published"): hidden "Fire phases:" and
      "Status:" labels would need wording.
    - The coverage map's hint, "Select a GACC on the map or in the list to see the
      research filed there.", and its "Not on the map" heading, which speak of a map a
      visitor without JavaScript doesn't get.
    - The need cards' names for screen readers: "Need and recommendation — scrollable"
      for a recommendation alone, and the same name for every card without a lead.
    - The topic areas' `covers` lists in `topics.json`.
    - The page titles ("{page} — The FireHouse"; the landing page's "The FireHouse —
      Fire Weather Social Science Hub"; the explorer's "Explore Projects"), and the
      description, preview text and image alt text in `index.html`, repeated in the
      plugin's `includes/class-head.php`.
- [ ] **The survey form's wording** (`survey/class-questions.php` and the rest of
      `survey/`). Its SI notice still names "Google Gemini within a secure NOAA Gemini /
      NotebookLM workspace"; it is to be reworded to name the approved service (plan
      open question 7). A question's wording and help can be changed on FireHouse →
      Settings.
- [ ] **Clearance before gsl.noaa.gov** for what speaks for NOAA: the FireHouse pages
      and the About page, the first time they go public; the reviewed synthesis, with
      its SI disclosure; the survey form's wording; and the disclaimer that ends every
      page (wording approved by Stephanie and Emily on 3 November). The disclaimer is in
      code, `Frame::disclaimer()`, held to `disclaimer` in `settings.json` by a test, so a
      cleared change comes as a pull request.
- [ ] **The hero image.** The React site and the plugin show a gradient where the
      design has a photograph (`src/assets/imagery/README.md`); Stephanie and Emily
      choose the gradient or a photograph (Eric, 20 November).
- [ ] **Photos and biographies.** Record that Stephanie and Emily agree to theirs
      appearing on gsl.noaa.gov (`src/assets/people/README.md`); that they supplied the
      photos isn't a recorded agreement.
- [ ] **Open the survey form only once it's cleared:** the privacy review, the written
      Paperwork Reduction Act answer (plan open questions 12 and 14), and GSL's security
      review of the release that carries it. Then tick Accept submissions on FireHouse →
      Settings, which makes the Submit page.

### On each site

- [ ] **Upload the team's portraits before importing,** once their agreement above is
      recorded: `stephanie-hoekstra.webp` and `emily-wells.webp` from
      [`src/assets/people/`](../src/assets/people/), not renamed, under Media → Add New
      Media File. Not the originals: a phone photo can carry where it was taken, which
      these have had removed. The import finds each by its Title, which WordPress sets
      to the file name, so leave the Title as it is. The dry run names the image it
      found for each person, the newest with that Title: check it's the right one
      before confirming. If it isn't, change that image's Title, or upload the right
      file again so it's the newest. Afterwards check that each photo on
      `/firehouse/about/` sits under the right name. A portrait added later goes in
      through the About page (the guide's "People and portraits").
- [ ] **Set the Cloudflare rate-limit rule** on POSTs to `/firehouse/submit/` before the
      form opens. It limits repeat submissions, since the plugin keeps nothing about
      visitors (Eric, 16 November), and the plugin takes a submission at that exact
      address only. Each saved submission costs a draft, one email to the team mailbox
      and up to ten seconds of DOI lookups. Adding or removing an entry's box is a POST
      to the same address, and one researcher can send 20 or more in a sitting, so the
      limit has to allow that.
- [ ] **Check the survey form's background work** before the form opens: WP-Cron runs
      (WordPress's own, or a system cron if `DISABLE_WP_CRON` is set); the server reaches
      doi.org, api.crossref.org and data.crosscite.org; the site's mail reaches
      gsl.firehouse@noaa.gov; and the site's address doesn't come from the request's
      Host header, since the email's links use it. On a test or local site, the
      `firehouse_survey_notify` filter set to "" in a must-use plugin stops test
      submissions being emailed. Tools → Site Health's FireHouse checks cover the hosts,
      the search-engine setting (set `WP_ENVIRONMENT_TYPE` to `staging` on the test site)
      and page caching.
- [ ] **Give a site Analyze results' key only once the service is approved for it**
      (plan open question 7); until then its synthesis screen offers only the paste.
      Before the key, the survey form's notice is reworded to name the service (above).
    - **The key:** the guide's "Installing and updating the plugin" says what to ask
      GSL's IT services for and how to save it. Or, where someone can edit it,
      `wp-config.php` sets `FIREHOUSE_GOOGLE_PROJECT` and `FIREHOUSE_GOOGLE_API_KEY`; a
      key saved in Settings comes first (Eric, 18 November). A key there in the wrong
      shape counts as none, with no message, where Settings would say so. Never put it
      in the repository or a chat. GSL's key worked on the US multi-region endpoint on
      a local copy on 9 December (Gemini 3.8 Flash, eight projects, about two minutes).
    - **For GSL's security review:** Google's default organization policy blocks
      binding an API key to a service account
      (`iam.managed.disableServiceAccountApiKeyCreation`), so the project has to allow
      it; Google advises Application Default Credentials over API keys in production,
      and the plugin can only send a key. Any plugin on the site can see the key in
      WordPress's HTTP hooks, and any code there can open the sealed copy, so the
      service account's narrow role, in a project that holds nothing else, is what
      limits the harm.
    - **The server:** reaches aiplatform.us.rep.googleapis.com, and runs WP-Cron often
      enough that a run starts within half an hour (a system cron every quarter of an
      hour does). A run waits up to five minutes for the model inside that scheduled
      request, so whatever limits the request's time through `wp-cron.php` (PHP-FPM's
      `request_terminate_timeout`, or the web server's timeout) must allow that; a
      system cron running `wp cron event run --due-now` has no such limit.
    - **The Google Cloud project:** the Agent Platform API on, the screen's models
      available to it on the US multi-region, and a budget alert, with a cap if it can
      have one, since an editor can start run after run.
    - **The old key:** 0.3.1's Cloudflare Workers AI token isn't used any more. Delete
      it in Cloudflare's dashboard, and take `FIREHOUSE_WORKERS_AI_ACCOUNT` and
      `FIREHOUSE_WORKERS_AI_TOKEN` out of any `wp-config.php` or `.env` that set them.
- [ ] **Check that deleting a transient reports whether it deleted one,** with the site's
      object cache. Mark reviewed relies on it to publish a check once
      (`Synthesis_Screen::publish()`):
      `wp eval 'set_transient( "fh_check", 1, 60 ); var_dump( delete_transient( "fh_check" ), delete_transient( "fh_check" ) );'`
      must print `bool(true) bool(false)`. If the second is true too, two clicks at once
      could both publish: hold the release.

### Before launch

- [ ] **GSL's theme fires `wp_body_open()`,** so FireHouse's skip link comes before the
      theme's header. The plugin's side is in (0.3.3); until the theme has the hook, the
      link sits at the top of the FireHouse area. Ticked once the theme change is in.
- [ ] **A screen-reader audit** of the public pages and the admin screens, and a check of
      the federal requirements the brief flags as unconfirmed (USWDS conventions, privacy
      notice, .gov branding).

## What's left

The plugin's remaining work is Phase 8 of `WORDPRESS-PLAN.md`: GSL's security review
of each release, the screen-reader audit, and the launch itself (close the Google Form,
run the import script one last time, build the seed bundle, install on gsl.noaa.gov and
import it, point Submit a Finding at the Submit page, and confirm link previews there).
The list above holds what waits on people. The React site gets no new features. It
isn't hosted: the plugin's stylesheets and assets are generated from it, and it's the
reference the plugin is checked against, until Phase 8 decides where those sources live
and retires the rest.
