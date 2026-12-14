# Slice sets

Read this for slice sets with an index and one file per slice. Each slice specifies dependencies, write scope, base branch and verification, then ends with an implementation record.

## Run the slices

Implement one slice at a time in index order, in the user's checkout on the indexed development branch. Start only after all dependencies land. Treat each slice as a separate implementation with its scope, base and verification as the contract. Its write scope defines the footprint. Implement an undersized slice alongside the one it serves and note this in both records.

After verification passes, append delivery to the slice record, update index status and start the next ready slice. Record failures or blockers, continue independent slices and report remaining work. Run the full gate after all slices land. Leave changes uncommitted for user review and commit. Do not push.

## Implementation record entry

Append one entry per landing under the slice's `## Implementation record`. The contract above it stays as written.

```
### <date time> — <status: landed / blocked / revised>
- Changes: <files changed, uncommitted on <branch> @ <base commit>>
- Verification: <command> → <result>, at <revision>
- Deviations: <what differs from the slice, and whether the user or the implementer decided it>
- Behavior differences from the old path: <each difference and its approval source>
- Unverified: <claims not checked, and why>
```
