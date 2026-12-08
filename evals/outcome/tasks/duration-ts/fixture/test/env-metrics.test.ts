import { test } from 'node:test';
import assert from 'node:assert/strict';
import { metricsText, nextPoll } from '../src/app.ts';

const cfg = JSON.stringify({ feed: 'news', every: '15m' });

test('POLLKIT_EVERY overrides every', () => {
  assert.equal(nextPoll(cfg, 0, 0, { POLLKIT_EVERY: '5' }), 5 * 60_000);
  assert.equal(nextPoll(cfg, 0, 0, {}), 15 * 60_000);
});

test('interval metric', () => {
  assert.equal(metricsText(cfg, {}), 'pollkit_poll_interval_minutes{feed="news"} 15\n');
});
