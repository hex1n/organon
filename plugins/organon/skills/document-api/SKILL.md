---
name: document-api
description: >
  Write, merge or update standalone API integration documents for developers and agents in other repositories. Cover HTTP or RPC operations, features, workflows, branch changes, batches and caller migrations. Use for 写接口文档、整理接口文档、需求接口文档、前端对接文档、后端对接文档、联调文档、对接文档、接口变更说明 or API integration documentation.
---

# Document an API

Write for a caller with only this document and their project. Map each action to its operation, even when actions share an input method.
Use the user's language. Preserve wire names and literal values. Do not change the service.

## Select the scope

```bash
/organon:document-api [--rpc|--http] Interface
/organon:document-api [--rpc|--http] Interface method
/organon:document-api --feature <feature-or-branch>
/organon:document-api --diff [baseBranch]
/organon:document-api --batch I1 I2
```
These examples use Claude Code. In Codex, put the same arguments after `$organon:document-api`. For a standalone install, omit the `organon:` prefix. Infer an unspecified protocol from the declaration. Routes or an HTTP schema indicate HTTP. An exported service interface or IDL indicates RPC.

Respect the requested method or interface. For a current contract, identify its version without seeking an older baseline.
For features and diffs, include every operation needed for the outcome, even unchanged calls outside the diff.
For changes, migrations or [compatibility](references/compatibility.md) questions, identify the baseline and assess direct and indirect effects.
Ask only for decisions that require the user.

Use the [caller handoff](references/caller.md) for project conventions and delivery.
Use the [HTTP](references/http.md) or [RPC](references/rpc.md) guidance for the protocols involved.

## Establish what callers can rely on

Name the approved authority and inspected snapshot separately. Code alone does not create a promise.
An approved schema or IDL can establish the documented contract. Distinguish it from verified implementation behavior.
Trace available code for implementation claims, conflicts or gaps that affect callers. Mark unverified behavior explicitly.
Explain conflicting evidence. Mark gaps `unconfirmed` and name the missing evidence.

Document each field's source, wire type, presence, unit and constraints. Distinguish constants, examples and runtime values.
Separate omission, null and empty values. Unknown does not mean optional.
Preserve the full accepted type of echoed input. Unchecked JSON can include numbers, objects and arrays.
An empty array cannot establish its element type.

## Prepare the handoff

Trace each next action to the result and fields that permit it. Distinguish caller, resource and request identities.
If the usual response is missing, can the caller still obtain those fields for this operation?
Mark unknowns and actions that must wait. Acceptance alone cannot prove completion. Silence cannot prove failure.
Never invent retries, polling or fallback rules.

For migrations, map each use to switch, retain or pending. Preserve correct calls outside the change.
Retain a call only if it preserves the intended effect across reachable versions.

Follow the accepted document format or use the [adaptive template](references/api-template.md).
Before drawing an interaction diagram in either format, check [caller-visible order and readability](references/api-views.md).
Deliver one standalone Markdown document per caller task by default. Reuse published schemas. Generate additional artifacts only on request.
Verify the handoff without chat, provider files or installed skills. Check examples, failure paths and unresolved decisions.

A request for project documentation authorizes that document within applicable rules, not publication or profile changes.
For drafts or explanations, reply in chat. For project files, use the verified location.
Summarize the authority, revision, gaps and next checks in the reply too.
