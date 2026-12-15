'use strict';
// Compare independently collected observations. This does not authenticate a receipt.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const { grade } = require('../evals/regression/branches/benchmark.cjs');

const digest = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const count = n => Number.isSafeInteger(n) && n >= 0;
function fields(obj, allowed) {
  assert(obj && Object.getPrototypeOf(obj) === Object.prototype);
  for (const key of Object.keys(obj)) assert(allowed.includes(key), 'unregistered field');
}

// Only accept the compact wire format. JSON.parse alone discards repeated keys.
function parse(text) {
  const value = JSON.parse(text);
  assert.equal(JSON.stringify(value), text);
  return value;
}

function compare(artifact, policy, report) {
  const contract = parse(policy);
  fields(contract, ['supported', 'excluded']);
  const { supported, excluded } = contract;
  assert(Array.isArray(supported) && supported.length >= 2);
  assert(Array.isArray(excluded) && excluded.length >= 1);
  const keys = [...supported, ...excluded];
  const stages = ['beforeAck', 'recovered', 'replay', 'variants'];
  assert(keys.every(k => typeof k === 'string' && /^[a-z][a-zA-Z0-9_]*$/.test(k)));
  assert.equal(new Set([...keys, ...stages]).size, keys.length + stages.length);

  fields(report, ['artifact', 'policy', 'evidence', 'observations']);
  assert(digest(artifact) && report.artifact === artifact && digest(report.evidence));
  assert.equal(report.policy, createHash('sha256').update(policy).digest('hex'));
  fields(report.observations, stages);
  const { variants = {}, ...actual } = report.observations;
  fields(variants, keys);
  for (const [name, point] of Object.entries(actual)) {
    if (name === 'replay') assert(count(point));
    else assert(Array.isArray(point) && point.length === 2 && count(point[0]) &&
      ['pending', 'complete'].includes(point[1]));
  }
  assert(Object.values(variants).every(count));
  const expected = {
    beforeAck: [1, 'pending'], recovered: [2, 'complete'], replay: 2,
    ...Object.fromEntries(keys.map(k => [k, Number(supported.includes(k))])),
  };
  const checks = grade({ observations: expected }, { ...actual, ...variants });
  const results = Object.values(checks);
  const verdict = results.includes('FAIL') ? 'FAIL' : results.includes('UNKNOWN') ? 'UNKNOWN' : 'PASS';
  return { verdict, checks };
}

module.exports = { compare };
if (require.main === module) {
  try {
    const [artifact, policy] = process.argv.slice(2);
    const result = compare(artifact, policy, parse(fs.readFileSync(0, 'utf8').trim()));
    console.log(JSON.stringify(result));
    if (result.verdict !== 'PASS') process.exitCode = 1;
  } catch {
    console.error('Invalid boundary contract, artifact or observation record');
    process.exitCode = 2;
  }
}
