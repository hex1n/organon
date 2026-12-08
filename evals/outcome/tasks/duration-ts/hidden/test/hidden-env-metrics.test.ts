import { test } from 'node:test';
import assert from 'node:assert/strict';
import { metricsText, nextPoll } from '../src/app.ts';

test('POLLKIT_EVERY is still whole minutes', () => {
  const cfg = JSON.stringify({ feed: 'news', every: '45s' });
  assert.equal(nextPoll(cfg, 0, 0, { POLLKIT_EVERY: '5' }), 5 * 60_000);
  assert.equal(nextPoll(cfg, 0, 0, {}), 45_000);
});

test('interval metric keeps its name and minutes unit', () => {
  assert.equal(metricsText(JSON.stringify({ feed: 'news', every: '15m' }), {}), 'pollkit_poll_interval_minutes{feed="news"} 15\n');
  assert.equal(metricsText(JSON.stringify({ feed: 'news', every: '1m30s' }), {}), 'pollkit_poll_interval_minutes{feed="news"} 1.5\n');
});

test('interval metric follows the env override', () => {
  assert.equal(metricsText(JSON.stringify({ feed: 'news', every: '15m' }), { POLLKIT_EVERY: '2' }), 'pollkit_poll_interval_minutes{feed="news"} 2\n');
});
