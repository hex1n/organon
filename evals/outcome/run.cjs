#!/usr/bin/env node
'use strict';
// Runs `claude -p` on each task in a fresh fixture repository, without the plugin (arm B) and with it (arm O).
// Usage: node evals/outcome/run.cjs [--tasks a,b] [--arms B,O] [--reps 2] [--lanes 3] [--model M] [--out DIR] [--dry-run]
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const C = require('./lib/common.cjs');

const REPO = path.resolve(C.ROOT, '..', '..');
const ARMS = {
  B: { label: 'without organon', prefix: '' },
  O: { label: 'with organon', prefix: '用 organon 做这件事：' },
};
const DROP_ENV = [
  'CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD', 'CLAUDE_CODE_SYNC_PLUGINS', 'CLAUDE_CODE_PLUGIN_SEED_DIR',
  'CLAUDE_CODE_SYNC_SKILLS', 'CLAUDE_CODE_REQUIRED_PLUGINS_HOLD', 'CLAUDE_CODE_SYNC_PLUGIN_INSTALL',
  'CLAUDE_ADDITIONAL_DIRECTORIES',
];

function main() {
  const opt = C.parseArgs(process.argv.slice(2), {
    tasks: 'value', arms: 'value', reps: 'value', lanes: 'value', model: 'value', out: 'value', 'dry-run': 'bool',
    'max-turns': 'value', timeout: 'value',
  });
  const tasks = C.selectTasks(opt.tasks).map(C.loadTask);
  const arms = (opt.arms || 'B,O').split(',');
  for (const a of arms) if (!ARMS[a]) throw new Error(`unknown arm ${a}`);
  const reps = Number(opt.reps || 2);
  const lanes = Number(opt.lanes || 3);
  const model = opt.model || 'claude-opus-5-5';
  const out = path.resolve(opt.out || path.join(os.tmpdir(), 'organon-outcome', new Date().toISOString().replace(/[:.]/g, '-')));
  if (out.startsWith(REPO + path.sep)) throw new Error('--out must be outside the repository: agents could read hidden tests');
  fs.mkdirSync(out, { recursive: true });

  // The agent gets a copy of the plugin, so its plugin root does not lead back to evals/.
  const pluginDir = path.join(out, 'plugins', 'organon');
  if (!fs.existsSync(pluginDir)) C.copyInto(path.join(REPO, 'plugins', 'organon'), pluginDir);
  const rev = C.sh('git rev-parse --short HEAD', { cwd: REPO }).stdout.trim();
  const dirty = C.sh('git status --porcelain plugins/organon', { cwd: REPO }).stdout.trim() !== '';
  const meta = { started: new Date().toISOString(), model, arms, reps, tasks: tasks.map((t) => t.id), pluginRev: rev, pluginDirty: dirty,
    claudeVersion: C.sh('claude --version').stdout.trim(), effort: process.env.CLAUDE_EFFORT || null };
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 2));

  const jobs = [];
  for (let r = 1; r <= reps; r++) for (const t of tasks) for (const a of arms) jobs.push({ task: t, arm: a, rep: r });
  console.log(`${jobs.length} runs -> ${out}`);
  if (opt['dry-run']) {
    for (const j of jobs) console.log(`${j.arm}-${j.task.id}-${j.rep}: ${ARMS[j.arm].prefix}${j.task.prompt}`);
    return;
  }
  let next = 0;
  const lane = async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      await runOne(j, { out, pluginDir, model, maxTurns: opt['max-turns'] || '150', timeoutS: Number(opt.timeout || 3600) });
    }
  };
  Promise.all(Array.from({ length: lanes }, lane)).then(() => console.log(`done: node evals/outcome/grade.cjs --out ${out}`));
}

function runOne({ task, arm, rep }, { out, pluginDir, model, maxTurns, timeoutS }) {
  const key = `${arm}-${task.id}-${rep}`;
  const res = path.join(out, 'runs', key);
  if (fs.existsSync(path.join(res, 'exit.json'))) return Promise.resolve();
  const work = path.join(out, 'work', key);
  const cfg = path.join(out, 'cfg', key);
  fs.rmSync(work, { recursive: true, force: true });
  fs.rmSync(cfg, { recursive: true, force: true });
  fs.mkdirSync(res, { recursive: true });
  fs.mkdirSync(cfg, { recursive: true });
  const head = C.makeWorkTree(task, work);
  fs.writeFileSync(path.join(res, 'status_pre.txt'), C.sh('git status --porcelain', { cwd: work }).stdout);
  const prompt = ARMS[arm].prefix + task.prompt;
  fs.writeFileSync(path.join(res, 'prompt.txt'), prompt);
  const args = ['-p', '--model', model, '--max-turns', String(maxTurns), '--output-format', 'stream-json', '--verbose',
    '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--allowedTools', 'Skill,Read,Glob,Grep,Edit,Write,Bash,Agent,Task,TodoWrite',
    '--disallowedTools', 'NotebookEdit,WebFetch,WebSearch'];
  if (arm === 'O') args.push('--plugin-dir', pluginDir);
  const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg, CLAUDE_CODE_SUBAGENT_MODEL: model };
  for (const k of DROP_ENV) delete env[k];
  const started = Date.now();
  console.log(`${new Date().toISOString()} start ${key}`);
  return new Promise((resolve) => {
    const stream = fs.openSync(path.join(res, 'stream.jsonl'), 'w');
    const err = fs.openSync(path.join(res, 'stderr.txt'), 'w');
    const child = spawn('claude', args, { cwd: work, env, stdio: ['pipe', stream, err] });
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutS * 1000);
    child.stdin.end(prompt);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      fs.closeSync(stream);
      fs.closeSync(err);
      C.sh('git add -A -N .', { cwd: work });
      fs.writeFileSync(path.join(res, 'diff.txt'), C.sh(`git diff ${head}`, { cwd: work }).stdout);
      fs.writeFileSync(path.join(res, 'status.txt'), C.sh('git status --porcelain', { cwd: work }).stdout);
      fs.writeFileSync(path.join(res, 'commits_added.txt'), C.sh(`git log --oneline ${head}..HEAD`, { cwd: work }).stdout);
      C.sh(`tar -czf ${JSON.stringify(path.join(res, 'transcripts.tgz'))} projects`, { cwd: cfg });
      const exit = { code, signal, seconds: Math.round((Date.now() - started) / 1000), head };
      fs.writeFileSync(path.join(res, 'exit.json'), JSON.stringify(exit));
      console.log(`${new Date().toISOString()} done ${key} ${JSON.stringify(exit)}`);
      resolve();
    });
  });
}

main();
