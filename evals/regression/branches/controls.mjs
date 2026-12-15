// No source checkout, model or network required.
import assert from 'node:assert/strict';
import { grade, validate, checkPrompt } from './benchmark.cjs';

const sample = {
  id: 'A1', role: 'calibration', depth: 'D3', prompt: 'Integrate the fulfillment workflow.',
  merges: ['1'.repeat(40)], base: '2'.repeat(40), tip: '3'.repeat(40),
  evidence: ['approved example: dispatch contract'], exclusions: ['external outages'],
  observations: { delivered: [1, 2], twice: false }, manual: ['check delivery after restart'],
};
validate([sample]);
assert.throws(() => checkPrompt('See ' + 'A'.repeat(40), ['a'.repeat(40)]));
for (const mutation of [
  {prompt: sample.tip}, {prompt: 'example ' + sample.base.slice(0, 9)}, {role: 'test'},
  {base: sample.tip}, {merges: []}, {manual: []}, {observations: {}}, {evidence: []},
]) assert.throws(() => validate([{...sample, ...mutation}]));
assert.throws(() => validate([sample, sample]));
const test = actual => grade(sample, actual);
assert.deepEqual(test({twice:false, delivered:[1,2]}), {delivered:'PASS', twice:'PASS'});
assert.equal(test({delivered:[2,1]}).delivered, 'FAIL');
assert.equal(test({delivered:[1,2]}).twice, 'UNKNOWN');
assert.equal(test({twice:0}).twice, 'FAIL');
assert.throws(() => test({unregistered:true}));
assert.throws(() => test({delivered:[Number.MAX_SAFE_INTEGER + 1]}));
assert.throws(() => validate([{...sample, observations:{value: Number.MAX_SAFE_INTEGER + 1}}]));
console.log('PASS: manifest, leakage, valid alternative, incorrect order, type and missing evidence');
