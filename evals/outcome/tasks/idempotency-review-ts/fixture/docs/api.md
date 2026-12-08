# Job API

## POST /jobs

Body: `{"kind": string, "input": string}`. Responses:

- `202 {"jobId": "..."}`: the job is queued.
- `400 {"error": "..."}`: the body is invalid. Retrying the same body fails again.
- `503 {"error": "queue full"}`: temporary; retry later.

### Idempotency-Key

Clients that retry (for example after a timeout) send an `Idempotency-Key`
header. The service guarantees:

1. A key belongs to the user who sent it. Different users may use the same key
   independently.
2. A retry with the same key and the same body within 24 hours gets the
   original response and never creates a second job, including when the retry
   arrives while the first request is still being processed.
3. The same key with a different body gets `422 {"error": "key reused"}`.
4. Only final outcomes are remembered: a 5xx response is not stored, so a retry
   after a `503` is processed again.
