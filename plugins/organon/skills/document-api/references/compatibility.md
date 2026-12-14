# Documenting changes

For a document describing changes to an interface its callers keep calling.

## Marking changes

Add a line to the header: `Comparison baseline: branch {branch} compared with
{base}`.

- Start with the most disruptive breaking change. Give the required caller action for each break. Then list optional capabilities. Use the rest of the document as a reference.
- Add Type (added / modified / deleted / reused) and Compatibility columns to the operation table. Classify by affected behavior, including shared dependencies. Added or reused labels do not establish compatibility.
- Add a one-line change summary for added or modified interfaces, such as
  `request +fieldA, fieldB required Y->N; response +fieldC`.
- For modified interfaces, add Change (added / modified / deleted / unchanged) and Compatibility columns to field tables. Give a verdict only for changed rows. Use `-` for unchanged rows.
- For modified fields, write `old->new` in the note, such as `required Y->N`, `Long->String`, or `enum +ENUM_VALUE`.
- Deleted fields stay visible. Read their old type and description from `git show {base}:file`, mark them deleted, and note the former contract.
- A fully added interface can mark the section as added without marking every field.

## Compatibility

Give each changed or deleted interface exactly one verdict against the supported old contract: `compatible`, `breaking`, or `not-assessed`. Establish that contract from its published schema, declarations, documented guarantees, or other authoritative evidence. One valid old case that fails under the new contract proves a break, even without a caller inventory. Record known consumer impact and missing inventory separately. Unknown impact does not erase a proven contract violation.

Check supported old callers against the new server. Check the reverse direction when rollout or mixed versions require it. Compare accepted inputs, promised outputs, and observable effects in the actual wire format. Include source/library compatibility when callers use published signatures or generated clients. Known consumer checks can reveal more breaks. Lack of observed usage does not retire a published guarantee.

Use these prompts to investigate, not to assign automatic verdicts:

| Change | What must be established |
| --- | --- |
| Request field added | Old requests remain valid; any required value has a compatible default or negotiated version |
| Request field removed | Old payloads are still accepted and dropping the value preserves promised semantics |
| Response field added | Supported consumers tolerate unknown fields and the payload still satisfies the schema |
| Response field removed or made nullable | Published presence/nullability guarantees remain satisfied; if a guarantee is removed, report breaking |
| Type, enum, or validation changed | Old valid inputs remain accepted and new outputs remain within consumers' supported domain |
| Route or operation replaced | The old entry remains supported, or report breaking and name its replacement |

Assign each compatibility verdict in this order:

1. If an old-contract violation is proven, use `breaking`.
2. If all affected contract obligations are established as preserved, use `compatible`.
3. Otherwise, use `not-assessed`. Name the undecidable obligation and missing evidence.

For an interface with multiple changes, any `breaking` change makes the interface
`breaking`. If none is breaking but any remains unknown, use `not-assessed`.
Describe the breaking interaction and migration, not just the changed declaration.
