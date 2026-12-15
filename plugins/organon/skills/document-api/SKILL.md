---
name: document-api
description: >
  Write, merge or update standalone API integration documents for developers and agents in other repositories. Cover HTTP or RPC operations, features, workflows, branch changes, batches and caller migrations. Use for 写接口文档、整理接口文档、需求接口文档、前端对接文档、后端对接文档、联调文档、对接文档、接口变更说明 or API integration documentation.
---

# Document an API

Write for a caller who has only the document and their own project.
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

Read the [caller handoff](references/caller.md) for conventions, evidence and delivery.
Read the [HTTP adapter](references/http.md) or [RPC adapter](references/rpc.md) for each active protocol.
Resolve the revision and comparison base. Respect an explicit method or interface boundary.
For a feature or diff, trace the caller's outcome through required operations, including unchanged calls outside the diff.

Classify operations as added, modified, deleted or reused. Include design requirements and caller-visible constants.
Check shared models, validators, serializers, wrappers, auth, schemas and dispatch for indirect changes.
Report missing coverage. Ask once with the inventory only for necessary decisions the user owns.

## Establish what callers can rely on

Name the approved authority and inspected snapshot separately in the document.
Distinguish guarantees from observed behavior. Show discrepancies and their consequences. Code alone does not create a promise.
Mark unsupported facts `unconfirmed`. State what can proceed, what must wait and how to resolve each gap.

Trace each field through validation and serialization. Document its source, wire type, presence, unit and constraints.
Separate omission, null and empty values. Unknown does not mean optional.
Preserve the full accepted type of echoed input. Unchecked JSON can include numbers, objects and arrays.
An empty array cannot establish its element type.

## Prepare the handoff

Map outputs to subsequent inputs. Distinguish caller identity, affected entity and request identity.
State what each result proves and which fields permit the next action.
Explain what remains uncertain and which actions must wait.
Do not infer completion from acceptance or failure from silence. Never invent retries, polling or fallback rules.

For retained or deleted operations, check [compatibility](references/compatibility.md) against old promises even when replacements exist.
Map each replacement use to switch, retain or pending. Preserve existing calls pending a decision.

Follow the accepted document format or use the [adaptive template](references/api-template.md).
Before drawing an interaction diagram in either format, check [caller-visible order and readability](references/api-views.md).
Deliver one standalone Markdown document per caller task by default. Reuse published schemas. Generate additional artifacts only on request.
Verify the handoff without chat, provider files or installed skills. Check examples, failure paths and unresolved decisions.

A request for project documentation authorizes that document within applicable rules, not publication or profile changes.
For drafts or explanations, reply in chat. For project files, use the verified location.
Summarize the authority, revision, gaps and next checks in the reply too.
