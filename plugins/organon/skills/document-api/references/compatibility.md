# Documenting changes

For changes, migrations or compatibility questions, identify the old and new versions.
Use the supported old contract even if a replacement exists. Identify gaps when the baseline is unknown.

## Marking changes

Lead with breaking changes and required caller actions. Separate optional capabilities.
Classify affected operations as added, modified, deleted or reused.
Check shared models, validators, serializers, wrappers, auth, schemas and dispatch for indirect changes.
An added or reused label alone cannot establish compatibility.

Show the old and new wire contracts for changed fields, including types, presence and constraints.
Keep deleted fields visible with their former meaning. State how callers should migrate.
Use a short summary or comparison table as appropriate.

## Compatibility

Assess each changed or deleted interface against the supported old contract.
Use published schemas, declarations, documented guarantees or other authoritative evidence.
One newly rejected input that the old contract permits proves a break even without a caller inventory.
If only the old implementation shows acceptance, describe the observed change and the required caller action.
Use `not-assessed` for that change until evidence establishes the old obligation.
Report known consumer impact and inventory gaps separately.

For each reachable rollout or rollback pairing, compare inputs, promised outputs and effects.
Trace changed values through decoding and binding before relying on an adapter.
Include published signatures and generated clients. Unused guarantees still apply.

A successful write can silently drop a renamed field.
Recommend a transition only when each reachable version accepts the request and preserves its meaning.
Sending both names depends on how each version handles extra fields.
If no safe route is established, leave the affected write pending and name the missing evidence.

Use these prompts to investigate, not to assign automatic verdicts:

| Change | What must be established |
| --- | --- |
| Request field added | Old requests remain valid; any required value has a compatible default or negotiated version |
| Request field removed | Old payloads are still accepted and dropping the value preserves promised semantics |
| Response field added | Supported consumers tolerate unknown fields and the payload still satisfies the schema |
| Response field removed or made nullable | Published presence/nullability guarantees remain satisfied; if a guarantee is removed, report breaking |
| Type, enum, or validation changed | Old valid inputs remain accepted and new outputs remain within consumers' supported domain |
| Route or operation replaced | The old entry remains supported, or report breaking and name its replacement |

Give each affected interface one verdict:

1. If an old-contract violation is proven, use `breaking`.
2. If all affected contract obligations are established as preserved, use `compatible`.
3. Otherwise, use `not-assessed`. Name the undecidable obligation and missing evidence.

For an interface with multiple changes, any `breaking` change makes the interface
`breaking`. If none is breaking but any remains unknown, use `not-assessed`.
Describe the breaking interaction and migration, not just the changed declaration.
