import { test } from 'node:test';
import assert from 'node:assert/strict';
import { main } from '../src/cli/main.ts';

test('describe', () => {
  assert.equal(main(['describe', '--every', '1h30m']), 'every 1h 30m, timeout 10m');
});
