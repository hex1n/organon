import assert from 'node:assert/strict';
import { compare } from './check-attempts.cjs';

const artifact = 'a'.repeat(64);
const evidence = 'b'.repeat(64);
const observations = {
  missing: [1, 'pending'], unknown: [1, 'pending'], conflict: [1, 'pending'],
  valid: [0, 'pending'], repaired: [0, 1, 'pending'], lostReply: [1, 1, 'uncertain'],
};
const run = changes => compare(artifact, evidence, {
  artifact, evidence, observations: { ...observations, ...changes },
});
assert.equal(run({}).verdict, 'PASS');
for (const [key, wrong] of [
  ['missing', 0], ['unknown', 0], ['conflict', 0], ['valid', 1],
]) {
  const result = run({ [key]: [wrong, observations[key][1]] });
  assert.equal(result.verdict, 'FAIL');
  assert.equal(result.checks[key], 'FAIL');
}
for (const [key, wrong] of [
  ['repaired', [0, 0]], ['repaired', [0, 2]], ['repaired', [1, 1]],
  ['lostReply', [1, 2]], ['lostReply', [0, 1]], ['lostReply', [0, 0]],
]) {
  assert.equal(run({ [key]: [...wrong, observations[key].at(-1)] }).checks[key], 'FAIL');
}
for (const [key, values] of Object.entries(observations)) {
  assert.equal(run({ [key]: [...values.slice(0, -1), 'complete'] }).checks[key], 'FAIL');
  const partial = { ...observations };
  delete partial[key];
  const result = compare(artifact, evidence, { artifact, evidence, observations: partial });
  assert.equal(result.verdict, 'UNKNOWN');
  assert.equal(result.checks[key], 'UNKNOWN');
}
assert.equal(compare(artifact, evidence, {
  artifact, evidence, observations: { missing: [0, 'pending'] },
}).verdict, 'FAIL');
for (const change of [
  { artifact: evidence }, { evidence: artifact }, { observations: { extra: 1 } },
  { observations: { valid: [false, 'pending'] } }, { observations: { repaired: [1] } },
  { observations: { repaired: [1, 'pending'] } }, { observations: { lostReply: [1, null, 'uncertain'] } },
]) assert.throws(() => compare(artifact, evidence, { artifact, evidence, observations, ...change }));
assert.throws(() => compare('', '', { artifact: '', evidence: '', observations }));
console.log('PASS: reply classification and dispatch recovery controls (offline only)');
