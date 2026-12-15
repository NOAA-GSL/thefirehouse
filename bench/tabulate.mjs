#!/usr/bin/env node
/**
 * Tabulates prompt-bench runs (bench/run.sh): for each prompt and model, how many
 * needs a draft has, how many rest on one project, whether it passes the synthesis
 * screen's check, and which needs come back run after run.
 *
 *   node bench/tabulate.mjs [--csv] [file or folder ...]     (default: bench/out)
 *
 * Prints Markdown, or with --csv each prompt's needs as CSV for a spreadsheet.
 *
 * A need is matched across runs by its topic area and the projects it names, since
 * its wording changes from run to run. Two needs in one draft with the same topic
 * area and projects count once.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * A run from its file: the JSON runs.php printed, from its first line that is "{" to
 * its last that is "}", so a PHP notice WP-CLI printed around it is left out.
 */
export function readRun(text) {
  const lines = text.split(/\r?\n/);
  const first = lines.indexOf('{');
  const last = lines.lastIndexOf('}');
  if (first < 0 || last < first) throw new Error('no run in it');
  return JSON.parse(lines.slice(first, last + 1).join('\n'));
}

/**
 * A project as a draft that failed the check names it, by its slug where the run
 * knows the name (runs.php's names: each project's page slug and response ID), so it
 * matches the same need in a draft that passed. Trimmed, as the check trims it, and
 * by its last part when it's a path such as /projects/ngfs.
 */
export function slugOf(name, names = {}) {
  const trimmed = String(name).trim();
  if (Object.hasOwn(names, trimmed)) return names[trimmed];
  const last = trimmed.replace(/\/+$/, '').split('/').pop();
  return Object.hasOwn(names, last) ? names[last] : trimmed;
}

/**
 * A run's needs, each with its topic area: as the check read them when it passed, so
 * each project is named by its slug; otherwise as the model wrote them, each project
 * by its slug where the name is known (the run's own names, or those summarize
 * gathers from every run in the group).
 */
export function needsOf(run, names = run.names ?? {}) {
  const needs = [];
  if (run.check && run.check.problems.length === 0) {
    for (const [topic, list] of Object.entries(run.check.needs)) {
      for (const need of list) needs.push({ topic, text: need.text, mentions: need.mentions, projects: need.projects });
    }
    return needs;
  }
  let data;
  try {
    data = JSON.parse(run.json ?? '');
  } catch {
    return needs;
  }
  if (!Array.isArray(data)) return needs;
  for (const area of data) {
    for (const need of Array.isArray(area?.topNeeds) ? area.topNeeds : []) {
      needs.push({
        topic: String(area.topic ?? ''),
        text: String(need?.text ?? ''),
        mentions: need?.mentions,
        projects: Array.isArray(need?.projects) ? need.projects.map((name) => slugOf(name, names)) : [],
      });
    }
  }
  return needs;
}

export const signature = (need) => `${need.topic}|${[...new Set(need.projects)].sort().join(',')}`;

const spread = (values) => {
  if (values.length === 0) return '–';
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? String(min) : `${mean.toFixed(1)} (${min}–${max})`;
};

const jaccard = (a, b) => {
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 1;
  let both = 0;
  for (const x of a) if (b.has(x)) both += 1;
  return both / union.size;
};

/** The runs grouped by prompt label and model, each group with its numbers. */
export function summarize(runs) {
  const groups = new Map();
  for (const run of runs) {
    const key = `${run.label}\u0000${run.model}`;
    if (!groups.has(key)) groups.set(key, { label: run.label, model: run.model, runs: [] });
    groups.get(key).runs.push(run);
  }
  return [...groups.values()]
    .sort((a, b) => a.label.localeCompare(b.label) || a.model.localeCompare(b.model))
    .map((group) => {
      const done = group.runs.filter((run) => run.state === 'done');
      const passing = done.filter((run) => run.check && run.check.problems.length === 0);
      // Every name a run in the group knows, and every slug a passing draft names, so a
      // draft that failed the check is read by them even from a run without names.
      const names = {};
      for (const run of passing) for (const list of Object.values(run.check.needs)) for (const need of list) for (const slug of need.projects) names[slug] = slug;
      for (const run of group.runs) Object.assign(names, run.names ?? {});
      const drafts = done.map((run) => needsOf(run, names));
      const sets = drafts.map((needs) => new Set(needs.map(signature)));
      const recurring = new Map();
      drafts.forEach((needs, index) => {
        for (const need of needs) {
          const sig = signature(need);
          if (!recurring.has(sig)) recurring.set(sig, { topic: need.topic, projects: [...new Set(need.projects)].sort(), runs: new Set(), wordings: [] });
          const entry = recurring.get(sig);
          entry.runs.add(index);
          if (!entry.wordings.includes(need.text)) entry.wordings.push(need.text);
        }
      });
      const pairs = [];
      for (let i = 0; i < sets.length; i += 1) for (let j = i + 1; j < sets.length; j += 1) pairs.push(jaccard(sets[i], sets[j]));
      const needs = [...recurring.values()]
        .map((entry) => ({ ...entry, runs: entry.runs.size }))
        .sort((a, b) => b.runs - a.runs || a.topic.localeCompare(b.topic) || a.projects.join().localeCompare(b.projects.join()));
      return {
        label: group.label,
        model: group.model,
        prompts: [...new Set(group.runs.map((run) => run.prompt?.sha256))],
        sources: [...new Set(group.runs.map((run) => run.source).filter(Boolean))],
        runs: group.runs.length,
        done: done.length,
        passing: passing.length,
        failures: group.runs.filter((run) => run.state !== 'done').map((run) => run.problem ?? ''),
        problems: done.map((run) => run.check?.problems.length ?? 0),
        needCounts: drafts.map((list) => list.length),
        oneProject: drafts.map((list) => list.filter((need) => new Set(need.projects).size === 1).length),
        everyRun: needs.filter((need) => need.runs === done.length && done.length > 0).length,
        oneRun: needs.filter((need) => need.runs === 1 && done.length > 1).length,
        overlap: pairs.length ? pairs.reduce((a, b) => a + b, 0) / pairs.length : null,
        needs,
      };
    });
}

// A Markdown table cell: on one line, its pipes escaped. A draft that failed the
// check can hold a line break; one that passed can't.
const inline = (value) => String(value).replace(/\r?\n|\r/g, ' ').replace(/\|/g, '\\|');

export function markdown(groups) {
  const out = [];
  out.push('| Prompt | Model | Runs | Drafts | Pass the check | Needs per draft | One-project needs | Needs in every draft | Needs in one draft only | Overlap between drafts |');
  out.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const g of groups) {
    out.push(
      `| ${g.label} | ${g.model} | ${g.runs} | ${g.done} | ${g.passing} of ${g.done} | ${spread(g.needCounts)} | ${spread(g.oneProject)} | ${g.everyRun} | ${g.oneRun} | ${g.overlap === null ? '–' : `${Math.round(g.overlap * 100)}%`} |`,
    );
  }
  out.push('');
  out.push('Overlap between drafts: of the needs (by topic area and projects) in either of two drafts, the share in both, averaged over every pair of drafts.');
  for (const g of groups) {
    out.push('', `## ${g.label} on ${g.model}`, '');
    if (g.prompts.length > 1) out.push(`These runs used ${g.prompts.length} different prompt files under one label: compare them separately.`, '');
    if (g.sources.length > 1) out.push(`These runs read ${g.sources.length} different sets of published projects: a project was published, unpublished or edited between them.`, '');
    if (g.passing < g.done) out.push(`${g.done - g.passing} of ${g.done} drafts failed the check, so their needs are read as the model wrote them.`, '');
    for (const problem of g.failures) out.push(`- A run gave no draft: ${problem}`);
    if (g.failures.length) out.push('');
    out.push('| Drafts | Topic area | Projects | Wording (first seen) |', '|---|---|---|---|');
    for (const need of g.needs) {
      out.push(`| ${need.runs} of ${g.done} | ${inline(need.topic)} | ${inline(need.projects.join(', '))} | ${inline(need.wordings[0])} |`);
    }
  }
  return `${out.join('\n')}\n`;
}

// A CSV cell, quoted. One that starts like a formula gets a ' first, so a
// spreadsheet shows it as text: a need's wording is model output drawn from
// researchers' text.
const cell = (value) => {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export function csv(groups) {
  const rows = [['Prompt', 'Model', 'Drafts it is in', 'Drafts', 'Topic area', 'Projects', 'Project count', 'Wording (first seen)', 'Other wordings']];
  for (const g of groups) {
    for (const need of g.needs) {
      rows.push([g.label, g.model, need.runs, g.done, need.topic, need.projects.join('\n'), need.projects.length, need.wordings[0], need.wordings.slice(1).join('\n\n')]);
    }
  }
  return `${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

function files(paths) {
  const found = [];
  for (const path of paths) {
    if (statSync(path).isDirectory()) {
      for (const name of readdirSync(path).sort()) if (name.endsWith('.json')) found.push(join(path, name));
    } else {
      found.push(path);
    }
  }
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const asCsv = args.includes('--csv');
  const paths = args.filter((arg) => arg !== '--csv');
  const runs = [];
  for (const file of files(paths.length ? paths : [fileURLToPath(new URL('./out', import.meta.url))])) {
    try {
      runs.push(readRun(readFileSync(file, 'utf8')));
    } catch (error) {
      console.error(`Skipped ${file}: ${error.message}`);
    }
  }
  if (runs.length === 0) {
    console.error('No runs found. Make some with bench/run.sh.');
    process.exit(1);
  }
  process.stdout.write(asCsv ? csv(summarize(runs)) : markdown(summarize(runs)));
}
