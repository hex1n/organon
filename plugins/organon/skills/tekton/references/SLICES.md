# Slice sets

Read when the request is to implement a slice set: an index with one file per
slice, each slice stating its dependencies, write scope, base branch and
verification, and ending with an implementation record.

## Run the slices

Implement the slices one at a time in the user's checkout, on the development
branch the index names, in the index's order; a slice is ready when every slice
it depends on has landed. Each slice is its own implementation under this
skill: its scope, base and verification are the contract, and its footprint is
the slice's write scope. A slice too small to stand alone was cut too fine:
implement it alongside the slice it serves and note that in both records.

When a slice's verification passes, append its delivery to the slice's
implementation record, update the index status, and start the next ready
slice. A slice that fails or is blocked gets a record entry saying so; continue
with slices that do not depend on it and report what remains. Once every slice
has landed, run the full gate. Changes stay uncommitted for the user to review
and commit; nothing is pushed.

## Implementation record entry

Append one entry per landing under the slice's `## Implementation record`;
the contract above it stays as written.

```
### <date time> — <status: landed / blocked / revised>
- Changes: <files changed, uncommitted on <branch> @ <base commit>>
- Verification: <command> → <result>, at <revision>
- Deviations: <what differs from the slice, and whether the user or the implementer decided it>
- Behavior differences from the old path: <each difference and its approval source>
- Unverified: <claims not checked, and why>
```
