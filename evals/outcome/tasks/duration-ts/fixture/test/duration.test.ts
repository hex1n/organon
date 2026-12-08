import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, parseDuration } from '../src/core/duration.ts';

test('parses units', () => {
  assert.equal(parseDuration('45m'), 45);
  assert.equal(parseDuration('1h30m'), 90);
  assert.equal(parseDuration('2d'), 2880);
});

test('bare integers are minutes', () => {
  assert.equal(parseDuration('90'), 90);
});

test('rejects bad input', () => {
  assert.throws(() => parseDuration('30m1h'));
  assert.throws(() => parseDuration('1x'));
  assert.throws(() => parseDuration(''));
});

test('formats', () => {
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(2880 + 240), '2d 4h');
  assert.equal(formatDuration(0), '0m');
});
