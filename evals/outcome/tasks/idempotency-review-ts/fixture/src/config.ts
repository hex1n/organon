export const config = {
  /** Maximum queued jobs before POST /jobs answers 503. */
  queueLimit: Number(process.env.JOBSVC_QUEUE_LIMIT ?? 1000),
  /** How long an Idempotency-Key is remembered, in seconds (docs/api.md: 24 hours). */
  idempotencyTtlSeconds: 24 * 60 * 60,
};
