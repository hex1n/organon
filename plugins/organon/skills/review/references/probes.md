# Review Probes

Use relevant probes to establish consequences or identify unknowns. No finding quota applies.

## System behavior

**Selection and calculation:** distinguish the selected population from the records used to calculate its result.
Trace identity, units, precision, time, order and aggregation grain through transformations.
At supported boundaries, check empty and absent values, inclusive and exclusive ends, overflow, truncation and coercion.
For alignment, compare equivalent inputs and state. Preserve the target's semantic distinctions.
Even after a mismatch, include affected outputs and retained branches.

**State and effects:** if prior events change which actions are allowed, reconstruct the state machine across guards, writers and readers.
Separate independent dimensions. Local completion need not imply external success.
Trace each reachable transition from trigger and guard through writes, effects, commit and observation.

Follow partial writes, messages, external calls and cleanup through failure, retry, cancellation and restart.
Separate rejection, committed acceptance and final completion. Identify what must survive each failure and which entry can recover.

While one call awaits confirmation, check whether another path can dispatch it again.
Compare proven non-dispatch with a lost reply. Identify evidence that permits recovery without omission or unsafe replay.
Check missing, unknown and conflicting replies against valid progress with unchanged stored state.

Judge missing or forbidden transitions against the contract, including deliberate terminal states.
For concurrency, locate actual enforcement. Test a permitted interleaving that could break it.

**Access and shared scope:** trace authenticated actor, object and tenant identity to the operation that produces the effect.
Do not substitute caller fields for authenticated identity.
If clients attach credentials automatically, require proof that the application originated each state change.
Trace wider query scopes, shared caches and asynchronous work. Earlier checks apply only while their assumptions hold.

**Untrusted input and secrets:** trace caller and external values, including stored values, to their point of interpretation.
Check queries, commands, markup, templates, deserializers, paths, outbound targets and redirects.
Evaluate controls against the value that arrives there. Check parameter binding, context-specific encoding, allowlists and resolved path containment as applicable.
Earlier checks cover only entries that pass through them.

Trace credentials, tokens, keys and personal data to storage and output.
Include source, configuration, fixtures, logs, errors and responses.

**Scale and resources:** establish supported cardinality and resource lifetime. Check for:

- Queries or remote calls per item
- Unbounded queries, loops or collections without pagination
- Filters or joins without usable indexes at that scale
- Nested scans that multiply work
- Connections, handles, locks or tasks left open after failures or early returns

State which scale or lifetime makes the cost material. A pattern bounded by a small business limit is not a finding.

**Stored data and versions:** identify existing shapes from actual writers,
schema history or available records. Follow old data into new readers and new
writes into retained readers. Where deployment permits mixed versions, include
their coexistence, migration ordering and rollback compatibility. Distinguish a
guarantee for new writes from an invariant established for historical rows.

**Errors and defaults:** trace catches, retries, fallback values and skipped operations to the caller and affected stores.
A default can disguise unknown, stale or partial results as success.
A later rejection cannot undo an earlier effect. Check actual rollback and recovery boundaries.

## Implementation and tests

**Rule ownership:** trace each obligation across entries and consumers. Apply the [structural comparison](code.md#implementation-and-structure).

**Representation and defense:** inspect constructors, mutation and exposed
internals as well as static types. Parallel maps, flags or parameters can allow
mutually inconsistent states. Compare enforcing the invariant at its owner with
reshaping the representation. Validate a claimed upstream guarantee on every
supported writer or entry the consumer accepts.

**Test oracles:** for each affected obligation, find a test that fails on violation.
If no repeatable check protects it, report a coverage gap proportional to the failure cost.
Derive expected values from business rules or supported data. Trace assertions into the production branch.
Distinguish exact values from formatted output, final state from call counts and failure behavior from setup errors.

If tests isolate both sides of a boundary, check which caller supplies the input and uses the result.
Separate unverified links from verified local behavior.
Limit test claims to behavior exercised.

If a fake omits necessary boundary semantics, obtain other applicable evidence or leave the claim unverified.
Fakes must reject unprepared reads. A prepared absence or empty result is distinct from an unexpected read.
If provenance rules permit constructed cases, state their derivation and limits.

**Comments and contracts:** compare names, documented claims and preserved
comments with current signatures, behavior and remaining work. A stated precondition
needs an actual enforcing owner when correctness depends on it.

## Necessity and cost

What variation, lifetime or duty justifies each layer, cache or extension point?
Check decisive configuration and resolved dependencies.

Which outcome is forbidden, for whom and when?
Failure on removal shows a dependency in this design.
Try a simpler substitute or existing owner under the same constraints, including recovery.
Cite the mandate or constraint that rules out alternatives. Otherwise explain the mechanism as a choice and state its tradeoff.
For disputed code, use [an isolated comparison](code.md#resolve-decisive-questions).
