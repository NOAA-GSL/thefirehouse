import { describe, expect, it } from 'vitest';
import { csv, markdown, needsOf, readRun, signature, summarize } from './tabulate.mjs';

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
  it('quotes CSV cells', () => {
    expect(csv(summarize([passed({ observe: [{ text: 'say "hi"', mentions: 1, projects: ['x'] }] })]))).toContain('"say ""hi"""');
  });
});
