import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { MemoryKv } from '../src/kv.ts';
import { JobQueue } from '../src/queue.ts';

test('queues a valid job', async () => {
  const app = createApp(new MemoryKv());
  const res = await app.postJobs({ userId: 'u1', headers: {}, body: { kind: 'resize', input: 'a.png' } });
  assert.equal(res.status, 202);
  assert.equal(app.queue.jobs.length, 1);
});

test('rejects an invalid body', async () => {
  const app = createApp(new MemoryKv());
  const res = await app.postJobs({ userId: 'u1', headers: {}, body: { kind: 'resize' } });
  assert.equal(res.status, 400);
});

test('503 when the queue is full', async () => {
  const app = createApp(new MemoryKv(), new JobQueue(0));
  const res = await app.postJobs({ userId: 'u1', headers: {}, body: { kind: 'resize', input: 'a.png' } });
  assert.equal(res.status, 503);
});
