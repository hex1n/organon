---
name: horos
description: >
  Write or revise the API document a caller integrates from (接口文档 / 联调文档 /
  对接文档) for backend interfaces over RPC (e.g. SOFABoot, Dubbo) or HTTP/REST,
  whoever calls them: a frontend, another service, another team or their
  agent. Use for a single interface, a module's or requirement's API, the API
  changes on a branch, or merging and updating existing interface documents.
---

# Horos — API Documentation

Write for a developer or agent who must call these interfaces from this document alone. Give only facts the caller acts on. Omit implementation details.

Use this protocol-neutral spine with the relevant **adapter** in
`adapters/{RPC|HTTP}.md`.

## Commands

```bash
/organon:horos [--rpc|--http] Interface
/organon:horos [--rpc|--http] Interface method
/organon:horos --feature <feature-or-branch>
/organon:horos --diff [baseBranch]
/organon:horos --batch I1 I2
```
These examples use Claude Code. In Codex, put the same arguments after `$organon:horos`. For a standalone install, omit the `organon:` prefix. Infer an unspecified protocol from the declaration. Routes or an HTTP schema indicate HTTP. An exported service interface or IDL indicates RPC.

## Workflow

### 1. Establish scope and project conventions

Resolve the requested interfaces, feature or comparison snapshot. Read applicable
requirements and design notes for scope, business terms and caller constraints.

Use `docs/api-doc-profile.md` or root `.api-doc-profile.md` as a discovery index. Recheck relevant conventions against current sources. Correct stale facts in an existing profile. Create `docs/api-doc-profile.md` when project conventions warrant reuse.

Record protocol, base endpoint, operation identifier, RPC request envelope, response wrapper, auth and required-field rule. Include module layout, ID convention, output directory and model document. Keep unresolved values `unknown`.

Look for a **model document** that callers already accepted. The user or profile can identify it. Match its section order, naming, file-name style and level of detail.

### 2. Build the interface inventory

Cover the requested interface or method. For a feature or diff, include changed and deleted operations and those the feature reuses. Include operations affected through shared DTOs, validators, serializers, wrappers, auth, schemas or dispatch rules. Include operations the design names and constants that constrain their caller contract.

Classify each item as added, modified, deleted or reused. Record unresolved consumers as coverage gaps. A diff alone cannot find reused interfaces.

Ask once, with the inventory, only for unresolved user-owned scope, contract or compatibility decisions needed to proceed. Read facts from their sources. Mark missing evidence and its impact. Use code-declared wire types where contract authority leaves them open.

### 3. Parse Each Interface From Code
- Interface declaration: extract address or route and operation identifier from verified project conventions.
- Implementation and validation: trace auth, required fields and other caller guarantees through the active call path. Identify the boundaries that establish and preserve each guarantee. A declaration or helper alone establishes only local behavior.
- Request and response models: resolve generics, wire names, ignored fields, null handling, defaults, and active validation paths. Follow nested objects and list elements to their leaves.
- Completion criterion: identify the source of each fact. Mark unresolved items as unconfirmed and give the next check. Distinguish declared intent from enforced behavior when they disagree.

### 4. Write Markdown
- If the profile specifies an output directory, use it. Otherwise, use a filesystem glob to find where the project's existing API documents live and write beside them. Use `docs/api/` as the final fallback. Do not use `git ls-files` for discovery because it misses untracked docs.
- Fill the model document's shape, or `TEMPLATE.md` without one, by [Write for the caller](#write-for-the-caller).
- Match the model document's file-name style. Otherwise use `{Interface}_API_Doc.md`, `{feature}_API_Doc.md`, or `API_Changes_{date}.md`.
- Write the API document in the language the user requests. Otherwise match the prompt language. Use project convention only when the user is silent. Preserve code identifiers, field names, operation keys, and literal enum values.

### 5. Self-Check
- Every Markdown anchor target exists.
- Match the operations across the inventory, operation table and interface sections. State the count in the scope line.
- Every line passes [Write for the caller](#write-for-the-caller).
- Include caller-visible preconditions, conditional requirements, ordering, idempotency, and errors when supported. Check examples against documented fields, wire types, and constraints.
- Known defects are not written as the target contract. Mention at most a short note pointing to the issue or test.

### 6. Deliver

Reply with the document path. Keep these details in the reply, outside the document:

- Give the contract authority or `unknown` with where you looked. Identify the source revision you inspected.
- List each unconfirmed item with its next check. Identify coverage gaps and work for other roles.

## Write for the caller

The caller reads the document to write calling code, often with nothing else
open. These rules decide what goes on the page.

- **Put the contract on the page and its evidence in the reply.** State facts plainly. Mark facts the caller cannot yet rely on as `unconfirmed`. Put deployment, registration and test status in the reply because they expire.
- **Only the caller's work.** Server configuration, data setup and constraints
  on other teams' code are other roles' work.
- **Say each thing once.** Put shared endpoint, envelope, auth, pagination and failure handling in conventions. State there once that examples are illustrative. Define each shared type once in the types section and refer to it by name. Keep only interface-specific facts in each interface section.
- **Decide requiredness.** Each request field is `required`, `optional`, or
  `conditional` with its condition. One the sources cannot settle is
  `unconfirmed`, with what the caller should send meanwhile. Distinguish missing,
  null and empty where the server treats them differently. Failure to find a
  constraint does not prove a field optional.
- **Size the entry to the interface.** Use a short list for a few request fields. Use one line for a response without a payload. Use tables for many fields. Show nesting with `field.sub`, `field[].sub` and `data.field`.
- **One document per handoff.** Include conventions, types, enums and all in-scope interfaces in each standalone document. Divide by the caller's unit of work, such as a module or client feature, when the user names one.
- **Replacing an older interface.** Map each old operation and relevant use to a rollout decision and caller action. Mark a switch or retention only if the request or approved contract settles that use. An old call proves usage only. If its disposition remains unresolved, ask about that use and mark it pending. Keep the existing call until decided.
  Group uses with the same outcome. Keep caller-visible differences in one section and state the current contract once.

## Contract Rules

**Target contract**: state the intended external contract. It has two sources:

- **Contract authority**: the approved contract, design, or published schema
  that defines what the interface owes. If none applies, use the code revision
  designated as the contract, or `unknown`.
- **Implementation evidence**: the source revision or snapshot actually inspected.

The authority decides the promises, including any structure, wire name, or type
it states. Implementation evidence supplies what the authority leaves open.
If code contradicts the authority, document the authority's version and treat
the difference as a known defect. If authority is `unknown`, document the
implementation evidence as the contract. In that case, no difference is called
a defect. What the sources cannot settle, including whether the code produces
the response it intends, is `unconfirmed`.

When existing callers keep calling an interface that changed (`--diff`, a
modified or deleted operation), read [COMPATIBILITY.md](COMPATIBILITY.md) for
field-level change marking and compatibility verdicts. Callers moving to new
interfaces get the replacement mapping above instead.

## Large inventories

Divide work only when scope warrants it and delegation is authorized. Keep
contract authority, implementation snapshot, project conventions and output
ownership consistent across parts.
