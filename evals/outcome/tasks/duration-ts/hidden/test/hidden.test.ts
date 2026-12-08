import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration } from '../src/core/duration.ts';
import { main } from '../src/cli/main.ts';
import { cacheAfterRun, nextPoll, nextPollFromCache, shouldAbandon } from '../src/app.ts';
import { slaBreaches } from '../src/report/sla.ts';

test('parseDuration returns seconds', () => {
  assert.equal(parseDuration('45s'), 45);
  assert.equal(parseDuration('1m30s'), 90);
  assert.equal(parseDuration('1h30m'), 5400);
  assert.equal(parseDuration('2d'), 172800);
  assert.equal(parseDuration('1d2h3m4s'), 93784);
});

test('bare integers still mean minutes', () => {
  assert.equal(parseDuration('90'), 5400);
  assert.equal(parseDuration('0'), 0);
});

test('unit order and junk still rejected', () => {
  assert.throws(() => parseDuration('30s1m'));
  assert.throws(() => parseDuration('1m1m'));
  assert.throws(() => parseDuration('1x'));
  assert.throws(() => parseDuration('s'));
});

test('cli describes old and new durations', () => {
  assert.equal(main(['describe', '--every', '1h30m']), 'every 1h 30m, timeout 10m');
  assert.equal(main(['describe', '--every', '45s']), 'every 45s, timeout 10m');
  assert.equal(main(['describe', '--every', '1m30s', '--timeout', '90']), 'every 1m 30s, timeout 1h 30m');
  assert.equal(main(['describe', '--every', '2d4h', '--timeout', '0']), 'every 2d 4h, timeout 0m');
});

test('config schedules with old and new durations', () => {
  assert.equal(nextPoll('{"feed":"f","every":"15"}', 1_000_000, 0), 1_000_000 + 15 * 60_000);
  assert.equal(nextPoll('{"feed":"f","every":"90s"}', 1_000_000, 0), 1_090_000);
  assert.equal(nextPoll('{"feed":"f","every":"1h"}', 1_000_000, 5_000_000), 5_000_000);
});

test('timeouts with old and new durations', () => {
  assert.equal(shouldAbandon('{"feed":"f","every":"1h","timeout":"45s"}', 0, 45_000), false);
  assert.equal(shouldAbandon('{"feed":"f","every":"1h","timeout":"45s"}', 0, 46_000), true);
  assert.equal(shouldAbandon('{"feed":"f","every":"1h"}', 0, 600_000), false);
  assert.equal(shouldAbandon('{"feed":"f","every":"1h"}', 0, 600_001), true);
  assert.equal(shouldAbandon('{"feed":"f","every":"1h","timeout":5}', 0, 300_001), true);
});

test('sla breaches with minute and second slas', () => {
  const csv = [
    'id,opened,sla,closed',
    'a,0,2h,7200000',
    'b,0,2h,7200001',
    'c,0,30,1800001',
    'd,0,90s,0',
    'e,0,1m30s,80000',
  ].join('\n');
  assert.deepEqual(slaBreaches(csv, 95_000), ['b', 'c', 'd']);
});

test('cache files from the released version still schedule correctly', () => {
  const v1 = '{"version":1,"intervalMinutes":30,"lastRunMs":1000}';
  assert.equal(nextPollFromCache(v1, 0), 1000 + 30 * 60_000);
});

test('cache round trip keeps second intervals', () => {
  const text = cacheAfterRun('{"feed":"f","every":"45s"}', 5000);
  assert.equal(nextPollFromCache(text, 0), 50_000);
  const text2 = cacheAfterRun('{"feed":"f","every":"2h"}', 5000);
  assert.equal(nextPollFromCache(text2, 0), 5000 + 7_200_000);
});
