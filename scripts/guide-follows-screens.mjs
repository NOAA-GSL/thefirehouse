#!/usr/bin/env node
/**
 * The guide follows the screens (CLAUDE.md): a pull request that changes the code behind
 * a FireHouse screen changes that screen's page of the FireHouse guide too, or says why
 * it doesn't need to.
 *
 *   node scripts/guide-follows-screens.mjs          compare HEAD with origin/main
 *   node scripts/guide-follows-screens.mjs <base>   compare HEAD with <base>
 *
 * It lists the files changed since HEAD's merge base with <base>, and, for each file
 * SCREEN_CODE names, the guide pages that describe what it does. A page counts as
 * changed when its Markdown or an image it shows changed, and a file is followed when
 * one of its pages changed. If any file isn't, it names the file and its pages and
 * fails, unless the pull request's description (PR_BODY, which CI sets) has a line
 * starting "Guide unchanged:" that says why. It can't tell whether the guide's words
 * are right, only that someone looked.
 *
 * Every file in the plugin's includes/, survey/, domain/ and assets/js/ is in
 * SCREEN_CODE or in OFF_SCREEN, and the tests hold it so: a new file is sorted in the
 * pull request that adds it.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PLUGIN = 'wp-content/plugins/firehouse';
export const HELP = `${PLUGIN}/help`;

/** The plugin's directories whose code is sorted below. */
export const DIRS = ['includes', 'survey', 'domain', 'assets/js'];

/** Code an editor or administrator sees or uses, and the guide pages that describe it. */
export const SCREEN_CODE = {
  'assets/js/block-editor.js': ['06-landing-and-about-pages', '10-people-and-portraits'],
  'domain/class-notebook-source.php': ['05-synthesis'],
  'domain/class-synthesis.php': ['05-synthesis'],
  'includes/class-agent-platform-key.php': ['07-settings', '08-installing-and-updating'],
  'includes/class-agent-platform.php': ['05-synthesis', '07-settings'],
  'includes/class-allowed-blocks.php': ['06-landing-and-about-pages'],
  'includes/class-analysis.php': ['05-synthesis'],
  'includes/class-blocks.php': ['06-landing-and-about-pages', '10-people-and-portraits'],
  'includes/class-capabilities.php': ['01-getting-started', '10-people-and-portraits'],
  'includes/class-edit-screen.php': ['02-projects', '04-topics'],
  'includes/class-help.php': ['01-getting-started'],
  'includes/class-import-screen.php': ['09-importing'],
  'includes/class-importer.php': ['09-importing'],
  'includes/class-installer.php': ['08-installing-and-updating'],
  'includes/class-page-words.php': ['06-landing-and-about-pages'],
  'includes/class-post-types.php': ['01-getting-started', '02-projects', '04-topics'],
  'includes/class-project-rules.php': ['02-projects', '03-survey-submissions'],
  'includes/class-project-screen.php': ['02-projects', '03-survey-submissions'],
  'includes/class-seed-bundle.php': ['09-importing'],
  'includes/class-settings.php': ['07-settings'],
  'includes/class-site-health.php': ['08-installing-and-updating'],
  'includes/class-synthesis-screen.php': ['05-synthesis'],
  'includes/class-topic-screen.php': ['04-topics'],
  'survey/class-doi-lookup.php': ['03-survey-submissions'],
  'survey/class-questions.php': ['07-settings'],
  'survey/class-submission.php': ['03-survey-submissions'],
  'survey/class-survey.php': ['03-survey-submissions', '07-settings'],
};

/**
 * Code no FireHouse screen shows: the public pages, the survey form visitors fill in,
 * and what sits under them. A change here that does reach a screen still changes the
 * guide (CLAUDE.md); this check just doesn't ask.
 */
export const OFF_SCREEN = [
  'domain/class-content-error.php',
  'domain/class-derive.php',
  'domain/class-email-shape.php',
  'domain/class-format.php',
  'domain/class-js.php',
  'domain/class-json-object.php',
  'domain/class-json.php',
  'domain/class-map-colors.php',
  'domain/class-normalize.php',
  'domain/class-search.php',
  'domain/class-vocabulary.php',
  'includes/class-about-page.php',
  'includes/class-coverage-map.php',
  'includes/class-explorer-page.php',
  'includes/class-frame.php',
  'includes/class-head.php',
  'includes/class-icons.php',
  'includes/class-landing-page.php',
  'includes/class-markup.php',
  'includes/class-meta.php',
  'includes/class-not-found.php',
  'includes/class-page-blocks.php',
  'includes/class-project-page.php',
  'includes/class-query.php',
  'includes/class-store.php',
  'includes/class-subnav.php',
  'includes/class-topic-page.php',
  'includes/class-verbatim.php',
  'includes/class-visibility.php',
  'survey/class-form.php',
];

/** The guide's pages, by name (01-getting-started), each with its Markdown. */
export function guidePages(root = ROOT) {
  const pages = {};
  for (const file of readdirSync(join(root, HELP))) {
    if (/^\d\d-.+\.md$/.test(file)) pages[file.slice(0, -3)] = readFileSync(join(root, HELP, file), 'utf8');
  }
  return pages;
}

/** The images a page shows, as paths from the repository's root. */
export function pageImages(markdown) {
  return [...markdown.matchAll(/!\[[^\]]*\]\(images\/([^)\s]+)/g)].map((found) => `${HELP}/images/${found[1]}`);
}

/**
 * The changed files whose guide pages didn't change, each with those pages' names.
 * changed: paths from the repository's root; pages: guidePages().
 */
export function unfollowed(changed, pages) {
  const touched = new Set(changed);
  const pageChanged = (name) =>
    touched.has(`${HELP}/${name}.md`) || pageImages(pages[name] ?? '').some((image) => touched.has(image));
  return changed
    .filter((file) => file.startsWith(`${PLUGIN}/`))
    .map((file) => file.slice(PLUGIN.length + 1))
    .map((path) => ({ file: `${PLUGIN}/${path}`, pages: Object.hasOwn(SCREEN_CODE, path) ? SCREEN_CODE[path] : undefined }))
    .filter(({ pages: names }) => names && !names.some(pageChanged));
}

/**
 * Why the guide doesn't need a change, from a line of a pull request's description that
 * starts "Guide unchanged:", in any case, bold or as a list item; null without one, or
 * when the line gives fewer than ten characters of reason.
 */
export function unchangedReason(body) {
  for (const line of (body ?? '').split(/\r?\n/)) {
    const plain = line.replace(/[*_`]/g, '').trim().replace(/^[->]\s*/, '');
    const found = plain.match(/^guide unchanged:\s*(.*)$/i);
    if (found && found[1].trim().length >= 10) return found[1].trim();
  }
  return null;
}

/** Separated by NUL, so git doesn't quote a path it would otherwise escape. */
function changedFiles(base) {
  const diff = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...HEAD`, '--'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return diff.split('\0').filter(Boolean);
}

function main(args) {
  if (args.length > 1 || args[0]?.startsWith('-')) {
    console.error('Usage: node scripts/guide-follows-screens.mjs [base]   (base defaults to origin/main)');
    return 2;
  }
  const missed = unfollowed(changedFiles(args[0] ?? 'origin/main'), guidePages());
  if (missed.length === 0) {
    console.log('The guide follows the screens: every changed screen has a changed page.');
    return 0;
  }
  const list = missed.map(({ file, pages }) => `  ${file}\n    ${pages.map((name) => `help/${name}.md`).join(', ')}`);
  // The reason isn't echoed: the log would act on commands written into it, and the
  // pull request shows it anyway.
  if (unchangedReason(process.env.PR_BODY)) {
    console.log(`The description says why the guide is unchanged, for these files:\n${list.join('\n')}`);
    return 0;
  }
  console.error(
    [
      'The guide follows the screens (CLAUDE.md). These files changed, but no page of the guide that describes them did:',
      '',
      ...list,
      '',
      'If what an editor or administrator sees or does changed, update those pages (then npm run plugin:help).',
      "If it didn't, add a line to the pull request's description that says why, starting",
      '',
      '  Guide unchanged:',
    ].join('\n'),
  );
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
