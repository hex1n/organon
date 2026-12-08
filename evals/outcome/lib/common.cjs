'use strict';
// Shared helpers for the outcome eval: task loading, work trees, process runs, JUnit XML and stream parsing.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const TASKS = path.join(ROOT, 'tasks');

function listTasks() {
  return fs.readdirSync(TASKS).filter((d) => fs.existsSync(path.join(TASKS, d, 'task.json'))).sort();
}

function loadTask(id) {
  const dir = path.join(TASKS, id);
  const task = JSON.parse(fs.readFileSync(path.join(dir, 'task.json'), 'utf8'));
  task.dir = dir;
  for (const part of ['fixture', 'wip', 'hidden', 'reference']) {
    const p = path.join(dir, part);
    task[part] = fs.existsSync(p) ? p : null;
  }
  const rubric = path.join(dir, 'rubric.json');
  task.rubric = fs.existsSync(rubric) ? JSON.parse(fs.readFileSync(rubric, 'utf8')) : null;
  return task;
}

function selectTasks(arg) {
  const all = listTasks();
  if (!arg) return all;
  const want = arg.split(',').map((s) => s.trim()).filter(Boolean);
  for (const w of want) if (!all.includes(w)) throw new Error(`unknown task ${w}; known: ${all.join(', ')}`);
  return want;
}

function copyInto(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

function sh(cmd, opts = {}) {
  const r = spawnSync('sh', ['-c', cmd], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error };
}

const GIT_ENV = {
  GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.test',
  GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.test',
  GIT_AUTHOR_DATE: '2024-05-01T09:00:00Z', GIT_COMMITTER_DATE: '2024-05-01T09:00:00Z',
};

/** Fixture committed as the base; a review task's wip/ overlay is left uncommitted on top. */
function makeWorkTree(task, dest) {
  copyInto(task.fixture, dest);
  const env = { ...process.env, ...GIT_ENV };
  const r = sh('git init -q -b main && git add -A && git commit -q -m "base"', { cwd: dest, env });
  if (r.status !== 0) throw new Error(`git init failed in ${dest}: ${r.stderr}`);
  if (task.wip) copyInto(task.wip, dest);
  return sh('git rev-parse HEAD', { cwd: dest }).stdout.trim();
}

/** Parse JUnit XML (surefire, node --test, pytest) into [{name, ok}]. */
function parseJUnit(xml) {
  const cases = [];
  const re = /<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g;
  let m;
  while ((m = re.exec(xml))) {
    const attrs = m[1];
    const body = m[3] || '';
    const name = (attrs.match(/\bname="([^"]*)"/) || [])[1] || '?';
    const cls = (attrs.match(/\bclassname="([^"]*)"/) || [])[1] || '';
    const ok = !/<(failure|error|skipped)\b/.test(body);
    cases.push({ name: cls ? `${cls}.${name}` : name, ok });
  }
  return cases;
}

function collectReports(dir, spec) {
  const target = path.join(dir, spec);
  if (!fs.existsSync(target)) return [];
  const files = fs.statSync(target).isDirectory()
    ? fs.readdirSync(target).filter((f) => /^TEST-.*\.xml$/.test(f)).map((f) => path.join(target, f))
    : [target];
  return files.flatMap((f) => parseJUnit(fs.readFileSync(f, 'utf8')));
}

/** Copy `tree`, replace its tests by the hidden tests, run the grade command, return {passed, total, cases, log}. */
function runHidden(task, tree, scratch) {
  fs.rmSync(scratch, { recursive: true, force: true });
  copyInto(tree, scratch);
  fs.rmSync(path.join(scratch, '.git'), { recursive: true, force: true });
  for (const rel of task.grade.removeTests) fs.rmSync(path.join(scratch, rel), { recursive: true, force: true });
  // Build output left by the agent would carry stale test reports.
  sh('find . -name target -type d -prune -exec rm -rf {} + ; find . -name __pycache__ -type d -prune -exec rm -rf {} +', { cwd: scratch });
  fs.rmSync(path.join(scratch, task.grade.reports), { recursive: true, force: true });
  copyInto(task.hidden, scratch);
  const r = sh(task.grade.cmd, { cwd: scratch, timeout: 900_000 });
  const cases = collectReports(scratch, task.grade.reports);
  const passed = cases.filter((c) => c.ok).length;
  const total = task.hiddenCount || cases.length;
  return { passed, total, cases, log: (r.stdout + r.stderr).slice(-4000) };
}

/** Summarise a `claude -p --output-format stream-json` transcript. */
function parseStream(file) {
  const info = { cost: null, turns: null, durationS: null, isError: null, result: '', skills: [], agents: 0, bash: [], edits: [], firstText: '' };
  if (!fs.existsSync(file)) return info;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    let ev;
    try { ev = JSON.parse(line); } catch { continue; }
    if (ev.type === 'assistant') {
      for (const c of ev.message?.content || []) {
        if (c.type === 'text' && !info.firstText) info.firstText = c.text;
        if (c.type !== 'tool_use') continue;
        const inp = c.input || {};
        if (c.name === 'Skill') info.skills.push(inp.skill || inp.command || JSON.stringify(inp));
        if (c.name === 'Agent' || c.name === 'Task') info.agents += 1;
        if (c.name === 'Bash') info.bash.push(inp.command || '');
        if (c.name === 'Edit' || c.name === 'Write' || c.name === 'MultiEdit') info.edits.push(inp.file_path || '');
      }
    } else if (ev.type === 'result') {
      info.result = ev.result || '';
      info.cost = ev.total_cost_usd ?? null;
      info.turns = ev.num_turns ?? null;
      info.isError = ev.is_error ?? null;
      info.durationS = Math.round((ev.duration_ms || 0) / 1000);
    }
  }
  return info;
}

function mean(xs) {
  const v = xs.filter((x) => typeof x === 'number' && !Number.isNaN(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

function sd(xs) {
  const v = xs.filter((x) => typeof x === 'number' && !Number.isNaN(x));
  if (v.length < 2) return 0;
  const m = mean(v);
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
}

function parseArgs(argv, flags) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`unexpected argument ${a}`);
    const key = a.slice(2);
    if (flags[key] === 'bool') out[key] = true;
    else if (flags[key] === 'value') out[key] = argv[++i];
    else throw new Error(`unknown option ${a}`);
  }
  return out;
}

module.exports = {
  ROOT, TASKS, listTasks, loadTask, selectTasks, copyInto, sh, makeWorkTree, parseJUnit, collectReports,
  runHidden, parseStream, mean, sd, parseArgs,
};
