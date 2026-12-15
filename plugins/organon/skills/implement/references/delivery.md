# Slice sets

Read this for slice sets with an index and one file per slice. Each slice specifies dependencies, write scope, base branch and verification, then ends with an implementation record.

## Run the slices

Implement slices in index order in the user's checkout on the indexed development branch.
Start only after all dependencies land. Keep each slice within its write scope.
Implement an undersized slice alongside the one it serves and note this in both records.

Verify each slice's base and checks against the governing revision. Match each applicable obligation to its check.
If a check is missing, add it within scope or record the gap. Do not expand the write scope.

After verification passes, append delivery to the slice record, update index status and start the next ready slice. Record failures or blockers, continue independent slices and report remaining work. Run the full gate after all slices land. Leave changes uncommitted for user review and commit. Do not push.

## Implementation record entry

Append one entry per landing under the slice's `## Implementation record`. The contract above it stays as written.

```
### <date time> — <status: landed / blocked / revised>
- Changes: <files changed, uncommitted on <branch> @ <base commit>>
- Verification: <obligation or reference> — <command> → <observed result>, at <revision>
- Deviations: <what differs from the slice, and whether the user or the implementer decided it>
- Behavior differences from the old path: <each difference and its approval source>
- Unverified: <claims not checked, and why>
```
