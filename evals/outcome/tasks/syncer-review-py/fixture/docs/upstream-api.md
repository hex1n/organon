# Upstream catalog API (summary of the provider's documentation)

`GET /records?updated_after=<ts>&page=<n>&page_size=<k>`

- Returns records with `updated_at > updated_after`, ordered by `updated_at`
  ascending, then by `id`.
- `updated_at` is an ISO-8601 UTC timestamp with **second** precision
  (`2024-05-10T08:00:00Z`). Bulk edits on the provider side routinely give
  hundreds of records the same `updated_at`.
- Pages are numbered from 1. The response is
  `{"items": [...], "page": n, "has_more": bool}`.
- The provider may return HTTP 503 under load; clients should retry with
  backoff.
- Each record: `id` (string), `updated_at`, `title`, `price_cents`, `tags`
  (list of strings).
