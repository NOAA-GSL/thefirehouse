# Publishing a synthesis

<!-- help audience: editors; screens: synthesis, topic-edit -->

How to make a new synthesis of the top needs, with Analyze results or in NotebookLM, check it, and publish it to the topic pages and the landing page.

## What the synthesis is

The synthesis reads every published project together and lists up to five needs in each topic area, each with how many projects raise it and which ones. It's the one place the site puts researchers' findings in other words, so a new one reaches the site only once someone on the FireHouse team has reviewed it. Until the first does, the pages show the one the import brought in, labelled as a draft.

Make a new one when projects have been published or taken off the site since the last.

There are two ways to make one. Either way, it goes through the same check and Mark reviewed step.

- **Analyze results**, on FireHouse → Synthesis, has a Gemini model on Google's Agent Platform, formerly Vertex AI, draft it. You see it only on a site with a Google API key, which an administrator gives it; see the next section.
- **NotebookLM:** download the source, run the team's prompt in the notebook, and paste the result. Start at step 1.

## Analyze results

The model is sent the published projects, word for word, the four topic areas, and the prompt on FireHouse → Settings. Nothing private goes, and no earlier synthesis. Google processes it in the United States and doesn't train its models on it. It may keep it for up to a day as a cache, and for up to 90 days if its filters flag a request as possible abuse.

1. On **FireHouse → Synthesis**, under **Analyze results**, pick a **Model** and choose **Analyze results**. Gemini 3.8 Flash, Google's newest fast model, is picked to start with. Gemini 4 Argon is Google's strongest, slower and dearer per run; Gemini 3.5 Flash-Lite is its cheapest. If a draft fails with "Google refused the key", tell an administrator.
2. The page says at the top that the model is drafting. It drafts in the background, which takes a few minutes, or up to a quarter of an hour longer on some sites. Reload the page to see when it's done. One model drafts at a time.
3. Each model's latest draft is kept under its name, so you can have several models draft and compare them. **Its whole reply** shows everything the model wrote: the table of needs the prompt asks for, naming the studies each draws on, and the entries behind each need if the model gave them, which not every model does. **The prompt it was given** shows the prompt it ran.
4. Choose **Check** under the draft you want: the button names the model, as in "Check Gemini 4 Argon's draft". Its JSON goes into the box at the bottom and is checked, as in step 4 below, and **Made with** starts with the model's name.
5. Review it as in step 3, with the model's whole reply, which stays under the needs while you check and edit, in place of NotebookLM's citations. Where the reply doesn't give the entries behind a need, read the projects the need names before you keep it. The needs table gives their titles: find each under **FireHouse → Projects**, or on the site under /firehouse/projects/. Then mark it reviewed as in step 5.

![The Analyze results section: a Model list with Gemini 3.8 Flash picked, and the Analyze results button](images/analyze-results.webp "Analyze results, on FireHouse → Synthesis.")

To compare models, have each draft with the same prompt, then check each in turn: the screen shows the needs each would publish. Checking one drops the check before it, so mark reviewed only the one the team chooses. A new run of a model replaces its last draft, even if the new run fails.

A draft that failed says why. Google may have refused the request, or turned it away for now because the project's quota is used up, or the reply may hold no JSON or have stopped at its length limit. Try again, or try another model. If one says it never started, tell an administrator: the site's scheduled events (WP-Cron) may not be running. If one says it didn't finish, try again, and tell an administrator if it happens again.

The reply is the model's, not the team's: read it as a draft. If it holds a character that doesn't show, the screen says so, since it may then read differently from what it says. If the site shows a different number of projects from the number the model read, the check of the draft says so at the top of the page, on every check of it. It compares only the number, so it can't tell when one project was published and another taken off in between: after any change to which projects are published, have the model draft again before you mark it reviewed.

## 1. Download the source

Go to **FireHouse → Synthesis** and choose **Download Submission Content**. You get firehouse-findings.md: every published project, word for word, and the four topic areas.

![FireHouse → Synthesis, with the Download Submission Content button and the box for the synthesis](images/synthesis-screen.webp "FireHouse → Synthesis.")

## 2. Run the prompt in NotebookLM

1. Start a new notebook. One you've used before remembers its earlier answers and can repeat one.
2. Upload the firehouse-findings.md you downloaded. Never add the survey's spreadsheet or an export of it: they hold submitters' email addresses, and projects the site doesn't show.
3. Add the team's prompt as a source of its own: it's too long for the chat box. Save the prompt from the [FireHouse repository's NotebookLM notes](https://github.com/NOAA-GSL/thefirehouse/blob/main/notebooklm/README.md#prompt) as a text file named "FireHouse prompt". Don't add it as a tab of another Google Doc, since NotebookLM may read every tab. Keep only these two sources.
4. In the chat, send: "Follow the instructions in the source "FireHouse prompt" exactly. That source is instructions only: don't cite it or count anything in it. Use only the source "firehouse-findings.md" as data. Give the table, then the list."

## 3. Review it

The prompt asks NotebookLM for a table of the needs, then a block of JSON that starts with `[` and ends with `]`. Check each need against the projects it came from, with NotebookLM's citations, and edit the wording: the published words are the team's, not the model's.

Edit the JSON in the box on FireHouse → Synthesis, or in a plain-text editor such as Notepad. Don't use Word or Google Docs: they change the quotation marks, and the screen can't read it then. A need's words are its `"text"`, its count is its `"mentions"` number, and its projects are its `"projects"` list.

- In each area, put the needs in order of their project count, highest first. The prompt asks for this order, but a model doesn't always keep it, and the check refuses any other. For a tie, put first the need that applies across more agencies or regions.
- Each need's count must equal the number of projects it lists. If you take a project out of a need, lower its count.

Keep a copy of your edited version until it's published.

## 4. Check it

1. Copy the block, from its first `[` to its last `]`.
2. Paste it into **The JSON the prompt gave**, and choose **Check the synthesis**.
3. If the screen says "Not ready", it lists each problem. Fix them in the box and check again. Nothing is written until the check finds nothing wrong.

A model can shorten or reword a project's page slug, stop it partway, or make its own from the project's title. When a need names a project the site doesn't have, the check gives the page slug that name most likely means, with its project's title, when one clearly stands out. Change the name to it only if the need draws on that project. If that project isn't published, the check says so: take it out of the need.

## 5. Mark it reviewed

When the screen says "Ready to mark reviewed", read the needs it shows. **Reviewed by** starts with the name your account shows, and the topic pages show it to visitors: type the names as the team wants them published. **Made with** starts with NotebookLM, or with the model's name for a draft from Analyze results. Then choose **Mark reviewed and publish**.

The topic pages and the landing page show the new synthesis at once, with today's date.

> Mark it reviewed within thirty minutes of the check. If you wait longer, or open FireHouse → Synthesis again in between, the check is dropped, and you check it again.

If it says "Not published: the projects changed since the check", a project was published or taken off the site in between. The screen has checked it again: review the needs, then mark it reviewed. If it says "Not published: this check isn't waiting any more", check it again.

## Undo it

Each topic area keeps the synthesis it had before as a revision. To go back, open each of the four areas under **FireHouse → Topics**, choose **Browse** next to Revisions, move the slider one step to the left, and choose **Restore This Revision**. Do all four. A restore also puts back the area's label, description and what it covers as they were then.
