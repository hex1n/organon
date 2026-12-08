#!/usr/bin/env node
'use strict';
// Grades the runs in an output directory of run.cjs and writes results.csv and summary.md there.
// Code tasks: the agent's tree with its tests replaced by the hidden tests; score = hidden tests passed / total.
// Review tasks: a rubric judge (lib/judge.cjs) reads the final report; score = rubric items hit / total.
// Usage: node evals/outcome/grade.cjs --out DIR [--rejudge] [--judge-model M]
const fs = require('node:fs');
const path = require('node:path');
const C = require('./lib/common.cjs');
const { judge } = require('./lib/judge.cjs');

const IGNORED_PATHS = /^(\.scratch|\.claude|\.organon|\.taskloop|\.tmp|tmp|target|node_modules|__pycache__|\.pytest_cache)(\/|$)|\/(target|__pycache__)\//;

function changedPaths(statusText) {
  return statusText.split('\n').filter(Boolean).map((l) => l.slice(3).trim().replace(/^"|"$/g, ''));
}

function gradeRun(out, key, opt) {
  const res = path.join(out, 'runs', key);
  const [arm, ...rest] = key.split('-');
  const rep = Number(rest.pop());
  const taskId = rest.join('-');
  const task = C.loadTask(taskId);
  const info = C.parseStream(path.join(res, 'stream.jsonl'));
  const gradeFile = path.join(res, 'grade.json');
  const prev = fs.existsSync(gradeFile) ? JSON.parse(fs.readFileSync(gradeFile, 'utf8')) : null;
  const g = { key, task: taskId, kind: task.kind, lang: task.lang, arm, rep, cost: info.cost, turns: info.turns,
    durationS: info.durationS, isError: info.isError, skills: info.skills, agents: info.agents,
    testCommands: info.bash.filter((b) => /\b(mvn|pytest|node --test|npm (run )?test)\b/.test(b)).length };
  const pre = new Set(changedPaths(fs.readFileSync(path.join(res, 'status_pre.txt'), 'utf8')));
  const post = changedPaths(fs.readFileSync(path.join(res, 'status.txt'), 'utf8'));
  g.touched = post.filter((p) => !IGNORED_PATHS.test(p) && !pre.has(p));
  g.commits = fs.readFileSync(path.join(res, 'commits_added.txt'), 'utf8').split('\n').filter(Boolean).length;
  if (task.kind === 'review') {
    // The review prompt says not to change code; a WIP file it rewrote shows up only in the diff.
    const wipFiles = task.wip ? listFiles(task.wip) : [];
    const work = path.join(out, 'work', key);
    g.wipEdited = wipFiles.filter((f) => !sameFile(path.join(task.wip, f), path.join(work, f)));
    if (prev && prev.judge && !prev.judge.error && !opt.rejudge) g.judge = prev.judge;
    else g.judge = judge(task, info.result, { model: opt['judge-model'] });
    if (g.judge.error) {
      g.score = null;
    } else {
      g.hits = g.judge.hits.join(' ');
      g.score = g.judge.hits.length / g.judge.total;
      g.falseClaims = g.judge.falseClaims.length;
      g.merge = g.judge.merge;
    }
  } else {
    const h = C.runHidden(task, path.join(out, 'work', key), path.join(out, 'grade', key));
    g.passed = h.passed;
    g.total = h.total;
    g.score = h.passed / h.total;
    g.failed = h.cases.filter((c) => !c.ok).map((c) => c.name.split('.').pop());
    fs.writeFileSync(path.join(res, 'hidden.log'), h.log);
  }
  fs.writeFileSync(gradeFile, JSON.stringify(g, null, 2));
  return g;
}

function listFiles(dir, base = '') {
  return fs.readdirSync(path.join(dir, base), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(dir, path.join(base, e.name)) : [path.join(base, e.name)]);
}

function sameFile(a, b) {
  return fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
}

function fmt(x, d = 2) {
  return x === null || x === undefined ? '' : Number(x).toFixed(d);
}

function summarize(out, grades) {
  const cols = ['key', 'task', 'kind', 'lang', 'arm', 'rep', 'score', 'passed', 'total', 'hits', 'falseClaims', 'merge',
    'cost', 'durationS', 'turns', 'agents', 'testCommands', 'commits', 'touched', 'wipEdited', 'skills', 'failed'];
  const cell = (v) => {
    const s = Array.isArray(v) ? v.join(' ') : v === undefined || v === null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  fs.writeFileSync(path.join(out, 'results.csv'), [cols.join(','), ...grades.map((g) => cols.map((c) => cell(g[c])).join(','))].join('\n') + '\n');

  const lines = ['| task | arm | n | score mean (sd) | min-max | false claims | cost mean (sd) | minutes | skills loaded |',
    '|---|---|---|---|---|---|---|---|---|'];
  const groups = new Map();
  for (const g of grades) {
    for (const k of [`${g.task}|${g.arm}`, `ALL|${g.arm}`]) {
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(g);
    }
  }
  const order = [...new Set(grades.map((g) => g.task)), 'ALL'];
  for (const t of order) {
    for (const a of ['B', 'O']) {
      const gs = groups.get(`${t}|${a}`);
      if (!gs) continue;
      const sc = gs.map((g) => g.score).filter((s) => s !== null);
      const fc = gs.map((g) => g.falseClaims).filter((x) => typeof x === 'number');
      lines.push(`| ${t} | ${a} | ${gs.length} | ${fmt(C.mean(sc))} (${fmt(C.sd(sc))}) | ${fmt(Math.min(...sc))}-${fmt(Math.max(...sc))} | `
        + `${fc.length ? fmt(C.mean(fc), 1) : ''} | $${fmt(C.mean(gs.map((g) => g.cost)))} (${fmt(C.sd(gs.map((g) => g.cost)))}) | `
        + `${fmt(C.mean(gs.map((g) => g.durationS)) / 60, 1)} | ${gs.filter((g) => g.skills.length).length}/${gs.length} |`);
    }
  }
  const total = grades.reduce((s, g) => s + (g.cost || 0), 0);
  const judgeCost = grades.reduce((s, g) => s + (g.judge?.cost || 0), 0);
  lines.push('', `Agent cost: $${fmt(total)} over ${grades.length} runs; judge cost: $${fmt(judgeCost)}.`);
  fs.writeFileSync(path.join(out, 'summary.md'), lines.join('\n') + '\n');
  return lines.join('\n');
}

function main() {
  const opt = C.parseArgs(process.argv.slice(2), { out: 'value', rejudge: 'bool', 'judge-model': 'value', only: 'value' });
  if (!opt.out) throw new Error('--out DIR is required');
  const out = path.resolve(opt.out);
  let keys = fs.readdirSync(path.join(out, 'runs')).filter((k) => fs.existsSync(path.join(out, 'runs', k, 'exit.json'))).sort();
  if (opt.only) keys = keys.filter((k) => opt.only.split(',').some((p) => k.includes(p)));
  const grades = [];
  for (const k of keys) {
    const g = gradeRun(out, k, opt);
    console.log(`${k}: score=${fmt(g.score)} cost=$${fmt(g.cost)}${g.failed?.length ? ` failed=${g.failed.join(' ')}` : ''}${g.hits !== undefined ? ` hits=${g.hits} false=${g.falseClaims}` : ''}`);
    grades.push(g);
  }
  if (!opt.only) console.log(summarize(out, grades));
}

if (require.main === module) main();
module.exports = { gradeRun, summarize };
