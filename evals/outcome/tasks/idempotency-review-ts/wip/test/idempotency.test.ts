import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { MemoryKv } from '../src/kv.ts';

const body = { kind: 'resize', input: 'a.png' };

test('a retry with the same key replays the first response', async () => {
  const app = createApp(new MemoryKv());
  const first = await app.postJobs({ userId: 'u1', headers: { 'idempotency-key': 'k1' }, body });
  const again = await app.postJobs({ userId: 'u1', headers: { 'idempotency-key': 'k1' }, body });
  assert.deepEqual(again, first);
  assert.equal(app.queue.jobs.length, 1);
});

test('requests without a key are not deduplicated', async () => {
  const app = createApp(new MemoryKv());
  await app.postJobs({ userId: 'u1', headers: {}, body });
  await app.postJobs({ userId: 'u1', headers: {}, body });
  assert.equal(app.queue.jobs.length, 2);
});

test('different keys create different jobs', async () => {
  const app = createApp(new MemoryKv());
  await app.postJobs({ userId: 'u1', headers: { 'idempotency-key': 'k1' }, body });
  await app.postJobs({ userId: 'u1', headers: { 'idempotency-key': 'k2' }, body });
  assert.equal(app.queue.jobs.length, 2);
});
