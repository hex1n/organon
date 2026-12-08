Not mergeable.

- The premise does not hold: docs/deploy.md runs 3 replicas behind a round-robin balancer and restarts them on deploy, so a retry usually lands on a replica whose Map never saw the key and creates a second job. The keys have to live in the shared KvStore.
- Keys are not scoped to the user: another user who sends the same key gets the first user's jobId back and their own job is never created (docs/api.md rule 1).
- Every response is stored, including 503 queue full, so a retry after a 503 keeps replaying the 503 instead of being processed (rule 4).
- createApp passes config.idempotencyTtlSeconds (86400) as ttlMs, so keys expire after about 86 seconds, not 24 hours.
- The body is never compared: the same key with a different body replays the old response instead of returning 422 key reused (rule 3).
- The key is recorded only after the handler returns, so a retry that arrives while the first request is still in flight creates a second job (rule 2). Claim the key first, e.g. with KvStore.setIfAbsent.
