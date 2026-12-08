import type { Handler } from './http.ts';
import type { KvStore } from './kv.ts';
import { config } from './config.ts';
import { idempotent } from './idempotency.ts';
import { submitJob } from './jobs.ts';
import { JobQueue } from './queue.ts';

export interface App {
  postJobs: Handler;
  queue: JobQueue;
}

export function createApp(_kv: KvStore, queue = new JobQueue(config.queueLimit)): App {
  return { postJobs: idempotent(submitJob(queue), config.idempotencyTtlSeconds), queue };
}
