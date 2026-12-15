import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const cli = fileURLToPath(new URL('./check-boundaries.cjs', import.meta.url));
const digest = s => createHash('sha256').update(s).digest('hex');
const artifact = digest('example artifact');
const contract = { supported: ['standard', 'imported'], excluded: ['unrelated'] };
const policy = JSON.stringify(contract);
const run = (report, pinned = policy) => spawnSync(process.execPath, [cli, artifact, pinned], {
  input: typeof report === 'string' ? report : JSON.stringify(report), encoding: 'utf8',
});

// Pause the first sender inside the external call. Enter recovery before it returns.
function exercise(mode) {
  let pending = true, sending = false, calls = 0, confirmed = false;
  const entries = [];
  const busy = new Set();
  function deliver(path) {
    entries.push(path);
    if (!pending || sending || busy.has('copy')) return;
    if (mode === 'keyed') busy.add('copy');
    else if (mode !== 'overlap') sending = true;
    calls++;
    if (calls === 1) deliver('scan');
    if (confirmed) pending = false;
    sending = false;
    busy.delete('copy');
  }
  const point = () => [calls, pending ? 'pending' : 'complete'];
  deliver('callback');
  const beforeAck = point();
  confirmed = true;
  deliver('scan');
  const recovered = point();
  deliver('callback');
  assert.deepEqual(entries, ['callback', 'scan', 'scan', 'callback']);
  const accepted = new Set(mode === 'narrow' ? ['standard'] : ['imported', 'standard']);
  const variants = Object.fromEntries(['imported', 'standard', 'unrelated'].map(key => [key, Number(accepted.has(key))]));
  const observations = { beforeAck, recovered, replay: calls, variants };
  return { artifact, policy: digest(policy), evidence: digest(JSON.stringify(observations)), observations };
}

const valid = exercise('keyed');
assert.equal(run(JSON.stringify(valid).replace('"replay":2', '"replay":3,"replay":2')).status, 2);
const repeated = policy.replace('"excluded":', '"excluded":[],"excluded":');
assert.equal(run({ ...valid, policy: digest(repeated) }, repeated).status, 2);
for (const mode of ['keyed', 'single']) assert.equal(run(exercise(mode)).status, 0);
for (const [mode, key] of [['overlap', 'beforeAck'], ['narrow', 'imported']]) {
  const result = run(exercise(mode));
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).checks[key], 'FAIL');
}
for (const update of [
  { beforeAck: [1, 'complete'] }, { recovered: [2, 'pending'] }, { replay: 3 },
  { variants: { ...valid.observations.variants, unrelated: 1 } },
]) {
  const r = run({ ...valid, observations: { ...valid.observations, ...update } });
  assert.equal(r.status, 1);
  assert.equal(JSON.parse(r.stdout).verdict, 'FAIL');
}
for (const key of Object.keys(valid.observations)) {
  const partial = exercise('single');
  delete partial.observations[key];
  const r = run(partial);
  assert.equal(r.status, 1);
  const { checks, verdict } = JSON.parse(r.stdout);
  assert.equal(verdict, 'UNKNOWN');
  for (const item of key === 'variants' ? Object.keys(valid.observations.variants) : [key])
    assert.equal(checks[item], 'UNKNOWN');
}
for (const key of Object.keys(valid.observations.variants)) {
  const partial = exercise('single');
  delete partial.observations.variants[key];
  const r = run(partial);
  assert.equal(r.status, 1);
  assert.equal(JSON.parse(r.stdout).checks[key], 'UNKNOWN');
  const wrong = exercise('single');
  wrong.observations.variants[key] = 1 - wrong.observations.variants[key];
  assert.equal(JSON.parse(run(wrong).stdout).checks[key], 'FAIL');
}
for (const count of [1, 3]) {
  const wrong = exercise('single');
  wrong.observations.recovered[0] = count;
  assert.equal(JSON.parse(run(wrong).stdout).checks.recovered, 'FAIL');
}
const partial = exercise('single');
delete partial.observations.variants.imported;
assert.equal(JSON.parse(run(partial).stdout).verdict, 'UNKNOWN');
delete partial.observations.replay;
partial.observations.beforeAck[0]++;
assert.equal(JSON.parse(run(partial).stdout).verdict, 'FAIL');
for (const update of [
  { artifact: digest('another') }, { policy: digest('changed') }, { evidence: '' },
  { observations: { extra: 0 } }, { observations: { variants: { unexpected: 1 } } },
  { observations: { variants: { standard: true } } }, { observations: { beforeAck: ['1', 'pending'] } },
]) assert.equal(run({ ...valid, ...update }).status, 2);
for (const supported of [[], ['standard'], ['a','a'], ['a','unrelated'], ['a','replay']]) {
  const bad = JSON.stringify({ ...contract, supported });
  assert.equal(run({ ...valid, policy: digest(bad) }, bad).status, 2);
}
console.log('PASS: overlap, recovery, producer coverage and incomplete evidence controls (offline only)');
