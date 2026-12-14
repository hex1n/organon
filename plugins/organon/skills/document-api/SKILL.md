---
name: document-api
description: >
  Write, merge or update caller-facing API integration documents (接口文档、联调文档、对接文档) for HTTP or RPC. Cover a method, service, feature, branch diff, batch or caller migration.
---

# Document an API

Give callers the contract they need to integrate. Do not change the service.
Use the user's language. Preserve wire names and literal values.

## Select the scope

```bash
/organon:document-api [--rpc|--http] Interface
/organon:document-api [--rpc|--http] Interface method
/organon:document-api --feature <feature-or-branch>
/organon:document-api --diff [baseBranch]
/organon:document-api --batch I1 I2
```
These examples use Claude Code. In Codex, put the same arguments after `$organon:document-api`. For a standalone install, omit the `organon:` prefix. Infer an unspecified protocol from the declaration. Routes or an HTTP schema indicate HTTP. An exported service interface or IDL indicates RPC.

Resolve the requested revision and comparison base. Identify the approved contract authority and the implementation snapshot separately.
Read the [caller handoff](references/caller.md) for project conventions, authority, output and delivery checks.
Read the [HTTP adapter](references/http.md) or [RPC adapter](references/rpc.md) for each active protocol.

Cover the requested interface or method. For a feature or diff, include changed and deleted operations and those the feature reuses. Include operations affected through shared DTOs, validators, serializers, wrappers, auth, schemas or dispatch rules. Include operations the design names and constants that constrain their caller contract.

Classify each item as added, modified, deleted or reused. Record unresolved consumers as coverage gaps. A diff alone cannot find reused interfaces.

Ask once, with the inventory, only for unresolved user-owned scope, contract or compatibility decisions needed to proceed. Read facts from their sources. Mark missing evidence and its impact. Use code-declared wire types where contract authority leaves them open.

## Prepare the handoff

Trace validation, auth, dispatch, wire types, nested fields and defaults on the active path.
Distinguish absent, null and empty values. State each condition. Unknown does not mean optional.
Mark unsupported facts `unconfirmed`. Separate a promised contract from an observed discrepancy.
Without authority, describe the observed revision. Do not infer a contract defect.

For callers that keep an operation, apply [compatibility checks](references/compatibility.md).
For replacements, map each use to switch, retain or pending. Keep unresolved uses on the old call.
Check deletion against old promises even if a replacement exists.

Merge into the accepted structure. Preserve unrelated content and remove conflicting duplicates.
Use the [template](references/api-template.md) if there is no accepted model.
Check the operation count, anchors, errors, ordering, idempotency and examples against the inventory and wire contract.

Return the document in chat unless file delivery is authorized. Do not update a project profile without separate authorization.
Report the authority, inspected revision, evidence gaps and next checks outside the contract.
