# Caller handoff

## Establish scope and project conventions

Resolve the requested interfaces, feature or comparison snapshot. Read applicable
requirements and design notes for scope, business terms and caller constraints.

Use `docs/api-doc-profile.md` or root `.api-doc-profile.md` as a discovery index. Recheck relevant conventions against current sources. Report stale or missing conventions. Change a profile only with separate authorization.

Record protocol, base endpoint, operation identifier, RPC request envelope, response wrapper, auth and required-field rule. Include module layout, ID convention, output directory and model document. Keep unresolved values `unknown`.

Look for a **model document** that callers already accepted. The user or profile can identify it. Match its section order, naming, file-name style and level of detail.

## Parse Each Interface From Code
- Interface declaration: extract address or route and operation identifier from verified project conventions.
- Implementation and validation: trace auth, required fields and other caller guarantees through the active call path. Identify the boundaries that establish and preserve each guarantee. A declaration or helper alone establishes only local behavior.
- Request and response models: resolve generics, wire names, ignored fields, null handling, defaults, and active validation paths. Follow nested objects and list elements to their leaves.
- Completion criterion: identify the source of each fact. Mark unresolved items as unconfirmed and give the next check. Distinguish declared intent from enforced behavior when they disagree.

## Write Markdown
- For an authorized file delivery, follow the user's scope first. Use a verified profile directory within that scope. For other authorized locations, use a filesystem glob to find where the project's existing API documents live and write beside them. Use `docs/api/` only if authorized. Do not use `git ls-files` for discovery because it misses untracked docs.
- Fill the model document's shape, or [the template](api-template.md) without one, by [Write for the caller](#write-for-the-caller).
- Match the model document's file-name style. Otherwise use `{Interface}_API_Doc.md`, `{feature}_API_Doc.md`, or `API_Changes_{date}.md`.
- Write the API document in the language the user requests. Otherwise match the prompt language. Use project convention only when the user is silent. Preserve code identifiers, field names, operation keys, and literal enum values.

## Self-Check
- Every Markdown anchor target exists.
- Match the operations across the inventory, operation table and interface sections. State the count in the scope line.
- Every line passes [Write for the caller](#write-for-the-caller).
- Include caller-visible preconditions, conditional requirements, ordering, idempotency, and errors when supported. Check examples against documented fields, wire types, and constraints.
- Known defects are not written as the target contract. Mention at most a short note pointing to the issue or test.

## Deliver

Give the saved path or return the document in chat. Keep these details in the reply, outside the document:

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
  `unconfirmed`, with a verified interim action or a warning to wait. Distinguish missing,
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
modified or deleted operation), read [compatibility.md](compatibility.md) for
field-level change marking and compatibility verdicts. For replacements, also map caller actions. Check deleted operations against the old contract.

## Large inventories

Divide work only when scope warrants it and delegation is authorized. Keep
contract authority, implementation snapshot, project conventions and output
ownership consistent across parts.
