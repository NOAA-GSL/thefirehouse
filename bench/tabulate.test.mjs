import { describe, expect, it } from 'vitest';
import { csv, markdown, needsOf, readRun, signature, slugOf, summarize } from './tabulate.mjs';

const passed = (needs) => ({
  label: 'approved',
  model: 'gemini-3.8-flash',
  prompt: { sha256: 'a' },
  state: 'done',
  json: '[]',
  check: { problems: [], needs },
});

const run1 = passed({
  observe: [{ text: 'Push alerts', mentions: 2, projects: ['ngfs', 'fire-detection'] }],
  forecast: [{ text: 'Fuel moisture in RFWs', mentions: 1, projects: ['insight'] }],
});
const run2 = passed({
  observe: [{ text: 'Automated push alerts', mentions: 2, projects: ['fire-detection', 'ngfs'] }],
  warning: [{ text: 'PDS headers', mentions: 1, projects: ['impact'] }],
});
// Fails the check, so its needs are read from the model's own JSON.
const run3 = {
  ...passed({}),
  json: JSON.stringify([{ topic: 'observe', topNeeds: [{ text: 'Alerts', mentions: 3, projects: ['ngfs', 'fire-detection'] }] }]),
  check: { problems: ['A need says 3 projects but names 2.'], needs: {} },
};
const failed = { label: 'approved', model: 'gemini-3.8-flash', prompt: { sha256: 'a' }, state: 'failed', problem: 'The model stopped partway (SAFETY).' };

describe('readRun', () => {
  it('reads the JSON between notices WP-CLI printed around it', () => {
    const text = `Deprecated: something on line 3\n${JSON.stringify(run1, null, 4)}\nNotice: after\n`;
    expect(readRun(text).label).toBe('approved');
  });
  it('refuses a file with no run', () => {
    expect(() => readRun('Error: no key')).toThrow();
  });
});

describe('needsOf', () => {
  it('takes the checked needs when the draft passes', () => {
    expect(needsOf(run1).map((n) => n.topic)).toEqual(['observe', 'forecast']);
  });
  it("falls back to the model's JSON when the check found problems", () => {
    expect(needsOf(run3)).toEqual([{ topic: 'observe', text: 'Alerts', mentions: 3, projects: ['ngfs', 'fire-detection'] }]);
  });
  it('gives nothing for unreadable JSON', () => {
    expect(needsOf({ state: 'done', json: '{', check: { problems: ['x'], needs: {} } })).toEqual([]);
  });
});

describe('slugOf', () => {
  const names = { ngfs: 'ngfs', 'fire-detection': 'fire-detection', R_12ab: 'fire-detection' };
  it('takes a response ID to its slug, trimmed as the check trims it', () => {
    expect(slugOf(' R_12ab ', names)).toBe('fire-detection');
  });
  it('takes a path to its last part', () => {
    expect(slugOf('/projects/ngfs/', names)).toBe('ngfs');
  });
  it('leaves a name it does not know as written, trimmed', () => {
    expect(slugOf(' Fire Weather ', names)).toBe('Fire Weather');
    expect(slugOf('ngfs ')).toBe('ngfs');
  });
});

describe('a draft that failed the check', () => {
  const pass = passed({ observe: [{ text: 'Alerts', mentions: 2, projects: ['fire-detection', 'ngfs'] }] });
  const fail = {
    ...passed({}),
    names: { ngfs: 'ngfs', 'fire-detection': 'fire-detection', R_12ab: 'fire-detection' },
    json: JSON.stringify([{ topic: 'observe', topNeeds: [{ text: 'Alerts', mentions: 3, projects: ['/projects/ngfs', 'R_12ab '] }] }]),
    check: { problems: ['A need says 3 projects but names 2.'], needs: {} },
  };
  it('names its projects by slug, so it matches the drafts that passed', () => {
    const [group] = summarize([pass, pass, fail]);
    expect([group.everyRun, group.oneRun, group.overlap]).toEqual([1, 0, 1]);
  });
  it('is read by the slugs other drafts name when its run has no names', () => {
    const old = { ...fail, names: undefined, json: JSON.stringify([{ topic: 'observe', topNeeds: [{ text: 'Alerts', mentions: 2, projects: ['/projects/ngfs', 'fire-detection '] }] }]) };
    const [group] = summarize([pass, pass, old]);
    expect([group.everyRun, group.oneRun, group.overlap]).toEqual([1, 0, 1]);
  });
  it('is noted under the table', () => {
    expect(markdown(summarize([pass, fail]))).toContain('1 of 2 drafts failed the check');
  });
});

describe('signature', () => {
  it('ignores the order and repeats of projects', () => {
    expect(signature({ topic: 'observe', projects: ['b', 'a', 'b'] })).toBe('observe|a,b');
  });
});

describe('summarize', () => {
  const [group] = summarize([run1, run2, run3, failed]);
  it('counts runs, drafts and passes', () => {
    expect([group.runs, group.done, group.passing]).toEqual([4, 3, 2]);
    expect(group.failures).toEqual(['The model stopped partway (SAFETY).']);
  });
  it('counts needs and one-project needs per draft', () => {
    expect(group.needCounts).toEqual([2, 2, 1]);
    expect(group.oneProject).toEqual([1, 1, 0]);
  });
  it('matches a need across drafts by topic area and projects', () => {
    expect(group.needs[0]).toMatchObject({ topic: 'observe', projects: ['fire-detection', 'ngfs'], runs: 3 });
    expect(group.needs[0].wordings).toEqual(['Push alerts', 'Automated push alerts', 'Alerts']);
    expect(group.everyRun).toBe(1);
    expect(group.oneRun).toBe(2);
  });
  it('averages the overlap between pairs of drafts', () => {
    // run1/run2: 1 shared of 3; run1/run3: 1 of 2; run2/run3: 1 of 2.
    expect(group.overlap).toBeCloseTo((1 / 3 + 1 / 2 + 1 / 2) / 3);
  });
  it('keeps prompts and models apart', () => {
    const groups = summarize([run1, { ...run2, label: 'emily' }, { ...run1, model: 'gemini-4-argon' }]);
    expect(groups.map((g) => `${g.label}/${g.model}`)).toEqual(['approved/gemini-3.8-flash', 'approved/gemini-4-argon', 'emily/gemini-3.8-flash']);
  });
});

describe('output', () => {
  const groups = summarize([run1, run2]);
  it('prints a Markdown row per prompt and model', () => {
    expect(markdown(groups)).toContain('| approved | gemini-3.8-flash | 2 | 2 | 2 of 2 | 2 | 1 | 1 | 2 | 33% |');
  });
  it('escapes a pipe in a wording', () => {
    expect(markdown(summarize([passed({ observe: [{ text: 'a | b', mentions: 1, projects: ['x'] }] })]))).toContain('a \\| b');
  });
  it('keeps a wording with a line break on one row', () => {
    const fail = { ...passed({}), json: JSON.stringify([{ topic: 'observe', topNeeds: [{ text: 'a\nb', mentions: 1, projects: ['x'] }] }]), check: { problems: ['x'], needs: {} } };
    expect(markdown(summarize([fail]))).toContain('| a b |');
  });
  it('notes runs that read different projects', () => {
    expect(markdown(summarize([{ ...run1, source: 's1' }, { ...run2, source: 's2' }]))).toContain('read 2 different sets of published projects');
    expect(markdown(summarize([{ ...run1, source: 's1' }, { ...run2, source: 's1' }]))).not.toContain('different sets');
  });
  it('keeps a CSV cell that starts like a formula as text', () => {
    expect(csv(summarize([passed({ observe: [{ text: '=HYPERLINK("x")', mentions: 1, projects: ['x'] }] })]))).toContain('"\'=HYPERLINK(""x"")"');
  });
  it('quotes CSV cells', () => {
    expect(csv(summarize([passed({ observe: [{ text: 'say "hi"', mentions: 1, projects: ['x'] }] })]))).toContain('"say ""hi"""');
  });
});
