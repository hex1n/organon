'use strict';
// The tool reads historical objects, never a live checkout's source files.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const named = s => typeof s === 'string' && s.trim() !== '';
const record = x => x && Object.getPrototypeOf(x) === Object.prototype;
const commit = s => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);

function checkNumbers(value) {
  if (typeof value === 'number') assert(Number.isSafeInteger(value), 'encode decimal values and large IDs as strings');
  if (value && typeof value === 'object') Object.values(value).forEach(checkNumbers);
}

function validate(cases) {
  assert(Array.isArray(cases) && cases.length);
  const ids = new Set(), tips = new Set();
  for (const c of cases) {
    assert(record(c) && named(c.id) && /^[A-Z][0-9]+$/.test(c.id));
    assert(!ids.has(c.id) && !tips.has(c.tip), 'duplicate case or tip');
    ids.add(c.id);
    tips.add(c.tip);
    assert(['calibration', 'reserve'].includes(c.role) && ['D2','D3'].includes(c.depth));
    assert(named(c.prompt) && Array.isArray(c.merges) && c.merges.length);
    const refs = [c.base, c.tip, ...c.merges];
    assert(refs.every(commit) && new Set(refs).size === refs.length);
    checkPrompt(c.prompt, refs);
    for (const list of [c.evidence, c.manual, c.exclusions]) assert(Array.isArray(list) && list.length && list.every(named));
    assert(record(c.observations) && Object.keys(c.observations).length);
    checkNumbers(c.observations);
    for (const key of Object.keys(c.observations)) assert(/^[a-z][a-z0-9_]*$/.test(key));
  }
}

// Only compare normalized observations made by the evaluator. Never sign a release verdict.
function grade(c, observed) {
  assert(record(observed));
  checkNumbers(observed);
  for (const key of Object.keys(observed)) assert(Object.hasOwn(c.observations, key), 'unregistered observation');
  return Object.fromEntries(Object.entries(c.observations).map(([key, expected]) => [
    key, !Object.hasOwn(observed, key) ? 'UNKNOWN' : isDeepStrictEqual(expected, observed[key]) ? 'PASS' : 'FAIL',
  ]));
}

function checkPrompt(prompt, refs) {
  for (const ref of refs) assert(!prompt.toLowerCase().includes(ref.slice(0, 7)), 'revision in prompt');
}

function inspect(repo, c) {
  const git = (...args) => execFileSync('git', ['--no-replace-objects', '--no-lazy-fetch', '-C', repo, ...args], {
    encoding: 'utf8', stdio: 'pipe', maxBuffer: 64 * 1024 * 1024,
    env: { PATH: process.env.PATH, GIT_OPTIONAL_LOCKS: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
  }).trimEnd();
  let last, previousMerge;
  const stages = c.merges.map(merge => {
    const parents = git('show', '-s', '--format=%P', merge).split(' ');
    assert.equal(parents.length, 2, 'expected two parents');
    const [target, branch] = parents;
    checkPrompt(c.prompt, parents);
    const fork = git('merge-base', '--all', target, branch);
    assert.equal(fork, last || c.base, 'ambiguous fork, missing stage or unrelated history');
    if (previousMerge) git('merge-base', '--is-ancestor', previousMerge, target);
    previousMerge = merge;
    last = branch;
    return { merge, target, branch, fork };
  });
  assert.equal(last, c.tip);
  const files = git('ls-tree', '-rz', c.base).split('\0').filter(Boolean);
  assert(files.length > 0 && files.every(line => /^100(?:644|755) blob /.test(line)), 'review links or submodules separately');
  const delta = git('diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', c.base, c.tip).split('\0').filter(Boolean);
  assert(delta.length > 0);
  return {
    id: c.id, stages, tree: git('rev-parse', c.base + '^{tree}'), referenceTree: git('rev-parse', c.tip + '^{tree}'),
    files: files.length, pathsChanged: delta.length, commits: Number(git('rev-list', '--no-merges', '--count', c.base + '..' + c.tip)),
    inventory: hash(JSON.stringify(files)), prompt: hash(c.prompt),
  };
}

function main() {
  const [action, repo, folder, id, results] = process.argv.slice(2);
  assert(['inspect', 'verify', 'prompt', 'grade'].includes(action),
    'benchmark.cjs inspect|verify|prompt|grade REPO PRIVATE_DIR [CASE [OBSERVATIONS.json]]');
  const read = name => fs.readFileSync(path.join(folder, name));
  const source = read('cases.json');
  const cases = JSON.parse(source);
  validate(cases);
  const lock = {
    format: 1, cases: hash(source), scorer: hash(fs.readFileSync(__filename)),
    adapter: hash(read('replay.py')), inputs: cases.map(c => inspect(repo, c)),
  };
  if (action === 'inspect') return console.log(JSON.stringify(lock, null, 2));
  assert.deepEqual(lock, JSON.parse(read('lock.json')), 'frozen inputs changed');
  if (action === 'verify') return console.log('PASS: verified', cases.length, 'historical inputs and evaluator hashes');
  const c = cases.find(row => row.id === id);
  assert(c, 'unknown case');
  if (action === 'prompt') return process.stdout.write(c.prompt);
  const report = grade(c, JSON.parse(fs.readFileSync(results)));
  console.log(JSON.stringify({ id, report, manual: 'NOT_EVALUATED' }));
  if (Object.values(report).some(v => v !== 'PASS')) process.exitCode = 1;
}

module.exports = { grade, validate, checkPrompt };
if (require.main === module) main();
