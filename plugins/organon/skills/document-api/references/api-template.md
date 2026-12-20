# {Caller task} — API integration

Follow an accepted model first. Otherwise adapt these four sections. Merge short sections and omit unused material.
For one simple operation, a compact contract with its source, limits and example can suffice.

## Integration overview

{Audience, goal, scope, protocol and applicable version. Include a comparison base for changes or migrations.}
{Approved authority or absence, inspected snapshot, discrepancies, coverage limits and blocking decisions.}

For a migration, lead with required changes. Include [compatibility](compatibility.md) and map each affected use:

| Old operation | Use | Decision | Caller action |
| --- | --- | --- | --- |
| {identifier} | {condition} | {switch / retain / pending} | {safe call or condition for resuming} |

## Workflow

| Step and prerequisite | Operation | Input source → destination | Observation | Established fact and allowed next action |
| --- | --- | --- | --- | --- |
| {step} | {link to operation} | {prior result or caller value → field} | {status or missing result} | {what follows and what remains unknown} |

Include reused operations and relevant alternate paths. Describe supported recovery, correlation and finality.

## Interface contracts

State shared addressing, authentication, envelopes, pagination, formats and errors once.
Use the workflow or migration table as the index if complete. Otherwise link each operation to its section.

### {Operation name}

{HTTP method and route or RPC service, method and dispatch key. Include specific auth, preconditions, ordering and idempotency.}

**Request** — add HTTP position: path, query, header, cookie or body.

| Field | Wire type | Presence | Supplier and constraints |
| --- | --- | --- | --- |
| {field} | {type} | {required / optional / conditional / unconfirmed} | {source, validation, condition, default, units and format} |

**Response** — include the actual envelope. Describe an empty payload in one line.

| Field | Wire type | Meaning |
| --- | --- | --- |
| {data.field} | {type} | {presence, nullability, unit, interpretation and downstream use} |

**Errors and outcomes** — map known codes to conditions, effects and supported caller actions.
Mark unsupported handling `unconfirmed`. Do not assign a default action to unknown codes.

Repeat per operation. Link shared types to their definitions. For dynamic enums, identify the lookup operation instead of freezing its values.

## Integration checks

Use fictitious, contract-valid examples. Label them illustrative. Show a response when its shape is unclear.

For each material case, give the input or event, expected observation and permitted next action.
Cover meaningful boundary values and uncertain outcomes. Identify unsafe assumptions.
For each `unconfirmed` fact, name the blocked decision, safe remaining work and next verification source.
