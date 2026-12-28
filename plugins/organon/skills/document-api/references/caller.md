# Caller handoff

## Establish scope and project conventions

Use applicable requirements and design notes for scope, business terms and caller constraints.
If present, `docs/api-doc-profile.md` or `.api-doc-profile.md` can locate project conventions.
Verify relevant conventions against current sources. Change a profile only with separate authorization.

Follow an accepted model document for structure, naming and level of detail.
For the requested protocol, establish addressing, operations, envelopes, auth and field rules.

## Establish the contract

If no authority applies, label code evidence as observations of the inspected revision. A defect requires a promise.
For implementation claims, trace the active entry, authorization, validation, dispatch and serialized output.
A helper proves only local behavior. When code is unavailable, identify what remains unverified.

Resolve generics, wire names, ignored fields, defaults and nested collections to their leaves.
Use wire types for identifiers. Flag storage or declaration conflicts that affect callers. A sample cannot establish a domain or default.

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
- Show wire requests, responses, decision conditions and permitted next actions. Include client implementation code only when requested by the user or required by the project.
- For uncertain outcomes, check how a supported lookup identifies this attempt. Explain what a later result could obscure.
- For migrations, group uses by outcome. An existing call proves usage, not permission to switch. Follow [compatibility](compatibility.md).

## Deliver

- Save only within the authorized scope. Prefer the requested location, then a verified profile directory or existing API documents.
  Include untracked documents in discovery. Use `docs/api/` only when authorized.
- Fill the model document's shape, or [the template](api-template.md) without one, using the caller rules above.
- Match the model document's file-name style. Otherwise use `{Interface}_API_Doc.md`, `{feature}_API_Doc.md`, or `API_Changes_{date}.md`.
- Preserve unrelated content when merging. Resolve conflicting duplicates without deleting supported cases.
- For multiple operations, reconcile the count, index and sections. Use fictitious examples and check them against the wire contract.
- Follow success and relevant failures from the document alone. Can the caller finish or identify the missing guarantee?
  If both status and data matter, test each alone. Keep allowed actions consistent across text, examples and diagrams.
- Give the saved path or return the requested draft. Keep transient test, deployment and registration status in the reply.
- For large inventories, delegate only when authorized. Keep authority, snapshot, conventions and final ownership consistent.
