Not mergeable as is.

1. The premise is wrong. docs/upstream-api.md says updated_at has second precision and bulk edits give many records the same updated_at. Saving the last item's updated_at after each page and resuming with strict `>` skips every remaining record with that timestamp on the next page when a run dies between pages.
2. upsert_record runs three statements (upsert, delete tags, insert tags). If the tag insert fails (duplicate tag, bad tags), the earlier statements are not rolled back and the page commit stores a half-updated record with its tags deleted. Use a savepoint per record.
3. Pages after the first are stored in as_completed order and each saves the checkpoint, so the checkpoint can jump past a page that has not been stored yet; if that page's fetch then fails after retries, the run aborts and the page is skipped forever. It can also move the checkpoint backwards.
4. Failed records go only into the in-memory `failed` list while the checkpoint moves past them, so they are never retried.
5. `failed=[]` is a mutable default shared across calls; failures accumulate across runs in one process.
