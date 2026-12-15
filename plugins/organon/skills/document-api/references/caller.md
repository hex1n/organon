# Caller handoff

## Establish scope and project conventions

Resolve the requested interfaces, feature or comparison snapshot. Read applicable
requirements and design notes for scope, business terms and caller constraints.

Use `docs/api-doc-profile.md` or root `.api-doc-profile.md` as a discovery index. Recheck relevant conventions against current sources. Report stale or missing conventions. Change a profile only with separate authorization.

Record protocol, base endpoint, operation identifier, RPC request envelope, response wrapper, auth and required-field rule. Include module layout, ID convention, output directory and model document. Mark unresolved caller facts `unconfirmed`.

Look for a **model document** that callers already accepted. The user or profile can identify it. Match its section order, naming, file-name style and level of detail.

## Establish the contract

Use the applicable approved design, published schema or explicitly designated revision for promises.
Name its version and scope. Reuse OpenAPI or IDL definitions without making the reader fetch them to understand this task.

If no authority applies, say so. Label code evidence as observations of the inspected revision, not contractual guarantees.
Do not declare a defect without a promise. If sources conflict, show both behaviors and identify the affected decision.

Trace the active entry, authorization, validation, dispatch and serialized output. A helper proves only local behavior.
Resolve generics, wire names, ignored fields, defaults and nested collections to their leaves.
For an open detail, report what the implementation permits and identify the observation's limits.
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

- For an authorized file delivery, follow the user's scope first. Use a verified profile directory within that scope. For other authorized locations, use a filesystem glob to find where the project's existing API documents live and write beside them. Use `docs/api/` only if authorized. Do not use `git ls-files` for discovery because it misses untracked docs.
- Fill the model document's shape, or [the template](api-template.md) without one, using the caller rules above.
- Match the model document's file-name style. Otherwise use `{Interface}_API_Doc.md`, `{feature}_API_Doc.md`, or `API_Changes_{date}.md`.
- Preserve unrelated content when merging. Resolve conflicting duplicates without deleting supported cases.
- Include the operation count. Reconcile the inventory, index, headings and anchors. Verify examples against the actual wire contract.
- From the document alone, trace success and relevant failures through the caller's final action.
  When a step requires both status and data, test each without the other.
  Distinguish a known outcome from permission to proceed. Keep caller actions consistent across text, examples and diagrams.
- Give the saved path or return the requested draft. Keep transient test, deployment and registration status in the reply.
- For large inventories, delegate only when authorized. Keep authority, snapshot, conventions and final ownership consistent.
