import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DIRS,
  guidePages,
  HELP,
  OFF_SCREEN,
  PLUGIN,
  pageImages,
  ROOT,
  SCREEN_CODE,
  unchangedReason,
  unfollowed,
} from './guide-follows-screens.mjs';

const pages = guidePages();
const at = (file) => `${PLUGIN}/${file}`;

describe('which code each guide page describes', () => {
  it('sorts every file in the plugin\'s code directories, once', () => {
    const files = DIRS.flatMap((dir) =>
      readdirSync(join(ROOT, PLUGIN, dir))
        .filter((name) => /\.(php|js)$/.test(name))
        .map((name) => `${dir}/${name}`),
    );
    const sorted = [...Object.keys(SCREEN_CODE), ...OFF_SCREEN];
    expect(new Set(sorted).size, 'a file is in both lists').toBe(sorted.length);
    expect(files.filter((file) => !sorted.includes(file)), 'add each to SCREEN_CODE or OFF_SCREEN').toEqual([]);
    expect(sorted.filter((file) => !existsSync(join(ROOT, PLUGIN, file))), 'files that no longer exist').toEqual([]);
  });

  it('names only pages the guide has', () => {
    const named = new Set(Object.values(SCREEN_CODE).flat());
    expect([...named].filter((name) => !(name in pages))).toEqual([]);
    expect(Object.values(SCREEN_CODE).every((names) => names.length > 0)).toBe(true);
  });
});

describe('unfollowed', () => {
  it('lists a screen\'s code whose pages didn\'t change', () => {
    expect(unfollowed([at('includes/class-settings.php')], pages)).toEqual([
      { file: at('includes/class-settings.php'), pages: ['07-settings'] },
    ]);
  });

  it('takes a change to any one of its pages', () => {
    const changed = [at('includes/class-project-screen.php'), `${HELP}/03-survey-submissions.md`];
    expect(unfollowed(changed, pages)).toEqual([]);
  });

  it('takes a new screenshot of the page as a change to it', () => {
    const image = pageImages(pages['05-synthesis'])[0];
    expect(image).toMatch(new RegExp(`^${HELP}/images/.+\\.(webp|png)$`));
    expect(unfollowed([at('includes/class-analysis.php'), image], pages)).toEqual([]);
  });

  it('doesn\'t take a change to another page', () => {
    const changed = [at('includes/class-settings.php'), `${HELP}/02-projects.md`];
    expect(unfollowed(changed, pages).map(({ file }) => file)).toEqual([at('includes/class-settings.php')]);
  });

  it('doesn\'t take a file named like a property of every object for screen code', () => {
    expect(unfollowed([at('toString'), at('constructor'), at('__proto__')], pages)).toEqual([]);
  });

  it('leaves out code no screen shows, and everything outside the plugin', () => {
    const changed = [at('includes/class-frame.php'), at('templates/firehouse.php'), 'src/pages/LandingPage.tsx', 'README.md'];
    expect(unfollowed(changed, pages)).toEqual([]);
  });
});

describe('pageImages', () => {
  it('reads each image a page shows, with or without a caption', () => {
    const markdown = '![One](images/one.webp "Caption.")\n\nText ![Two](images/two.png)\n[Not an image](images/three.webp)';
    expect(pageImages(markdown)).toEqual([`${HELP}/images/one.webp`, `${HELP}/images/two.png`]);
  });
});

describe('unchangedReason', () => {
  it('reads the line, however it is written', () => {
    expect(unchangedReason('Fixes the import.\n\nGuide unchanged: only comments changed.')).toBe('only comments changed.');
    expect(unchangedReason('**Guide unchanged:** the screen shows the same.')).toBe('the screen shows the same.');
    expect(unchangedReason('- guide UNCHANGED: a refactor, nothing moves\r\nmore')).toBe('a refactor, nothing moves');
    expect(unchangedReason('> Guide unchanged: the labels are the same')).toBe('the labels are the same');
  });

  it('wants a reason, at the start of a line', () => {
    expect(unchangedReason('Guide unchanged:')).toBeNull();
    expect(unchangedReason('Guide unchanged: n/a')).toBeNull();
    expect(unchangedReason('The guide unchanged: because it is fine')).toBeNull();
    expect(unchangedReason('')).toBeNull();
    expect(unchangedReason(undefined)).toBeNull();
  });
});
