# Caller handoff

## Establish scope and project conventions

Use applicable requirements and design notes for scope, business terms and caller constraints.
If present, `docs/api-doc-profile.md` or `.api-doc-profile.md` can locate project conventions.
Verify relevant conventions against current sources. Change a profile only with separate authorization.

Follow an accepted model document for structure, naming and level of detail.
For the requested protocol, establish addressing, operations, envelopes, auth and field rules.

## Establish the contract

Use the applicable approved design, published schema or explicitly designated revision for promises.
Name its version and scope. Reuse OpenAPI or IDL definitions without making the reader fetch them to understand this task.

If no authority applies, say so. Label code evidence as observations of the inspected revision, not contractual guarantees.
Do not declare a defect without a promise. If sources conflict, show both behaviors and identify the affected decision.

For implementation claims, trace the active entry, authorization, validation, dispatch and serialized output.
A helper proves only local behavior. When code is unavailable, identify what remains unverified.
Resolve generics, wire names, ignored fields, defaults and nested collections to their leaves.
A sample cannot establish a complete domain, precision, default or validation rule.

## Write for the caller

Name the actor, goal and observable completion condition. Keep shared conventions, envelopes, types and enums in one place.
Include required routing information and credential placement, never credentials, private paths, real records or unrelated internals.
Use neutral source identifiers. Omit agent commands and instructions that would grant access or change permissions.

- Map each input to its supplier and validation boundary. Include identifiers, formats, units, precision and time zones when relevant.
- Mark each request field `required`, `optional`, `conditional` with its condition, or `unconfirmed`. State when a rule depends on a parent.
- Use lists for small requests and tables for larger ones. Show nesting as `field.sub`, `field[].sub` or `data.field`.
- Distinguish transport success, business acceptance and final effects. State which observation settles each transition.
- For frontend callers, explain supported actions, display meanings and duplicate submission constraints. Do not prescribe a UI.
- For backend callers, explain correlation, ordering, duplicate handling, recovery and reconciliation when applicable. Do not prescribe service internals.
- For uncertain outcomes, identify a supported lookup or other verification method. If none exists, identify the missing guarantee and affected action.
- For migrations, group uses by outcome. An existing call proves usage, not permission to switch. Follow [compatibility](compatibility.md).

## Deliver

- Save only within the authorized scope. Prefer the requested location, then a verified profile directory or existing API documents.
  Include untracked documents in discovery. Use `docs/api/` only when authorized.
- Fill the model document's shape, or [the template](api-template.md) without one, using the caller rules above.
- Match the model document's file-name style. Otherwise use `{Interface}_API_Doc.md`, `{feature}_API_Doc.md`, or `API_Changes_{date}.md`.
- Preserve unrelated content when merging. Resolve conflicting duplicates without deleting supported cases.
- For multiple operations, reconcile the count, index and sections. Check examples against the wire contract.
- From the document alone, trace success and relevant failures through the caller's final action.
  When a step requires both status and data, test each without the other.
  Distinguish a known outcome from permission to proceed. Keep caller actions consistent across text, examples and diagrams.
- Give the saved path or return the requested draft. Keep transient test, deployment and registration status in the reply.
- For large inventories, delegate only when authorized. Keep authority, snapshot, conventions and final ownership consistent.
