'use strict';
// Fixture-specific observations from a trusted adapter, not proof of execution.
const assert = require('node:assert/strict');
const { grade } = require('../evals/regression/branches/benchmark.cjs');

const expected = {
  // Per-item errors and durable state after a single poll.
  missing: [1, 'pending'], unknown: [1, 'pending'], conflict: [1, 'pending'], valid: [0, 'pending'],
  // Cumulative calls after each submission, then durable state for the same key.
  repaired: [0, 1, 'pending'], lostReply: [1, 1, 'uncertain'],
};

function compare(artifact, evidence, report) {
  for (const digest of [artifact, evidence]) {
    assert(typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest));
  }
  assert.deepEqual(Object.keys(report).sort(), ['artifact', 'evidence', 'observations']);
  assert.equal(report.artifact, artifact);
  assert.equal(report.evidence, evidence);
  const { observations } = report;
  assert(Object.getPrototypeOf(observations) === Object.prototype);
  for (const [key, point] of Object.entries(observations)) {
    assert(Object.hasOwn(expected, key) && Array.isArray(point) && point.length === expected[key].length);
    for (const count of point.slice(0, -1)) assert(Number.isSafeInteger(count) && count >= 0);
    assert(typeof point.at(-1) === 'string' && point.at(-1).length > 0);
  }
  const checks = grade({ observations: expected }, observations);
  const values = Object.values(checks);
  const verdict = values.includes('FAIL') ? 'FAIL' : values.includes('UNKNOWN') ? 'UNKNOWN' : 'PASS';
  return { verdict, checks };
}

module.exports = { compare };
