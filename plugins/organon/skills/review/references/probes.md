# Review Probes

Read the sections relevant to the operation or change. These questions support both perspectives in [code checks](code.md).
Use answers to establish consequences or explicit unknowns. They do not set a finding quota or mandatory checklist.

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
Check whether replay through another entry can repeat an external effect despite an unchanged final record.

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

**Rule ownership:** follow the same rule across entry points and consumers.
Determine whether similar code represents one obligation or independent rules
that happen to agree. Check where a future supported rule change would require
coordinated edits, caller knowledge or contradictory updates. An extraction earns
its cost when it hides coherent complexity or gives a rule one authoritative home.

**Representation and defense:** inspect constructors, mutation and exposed
internals as well as static types. Parallel maps, flags or parameters can allow
mutually inconsistent states. Compare enforcing the invariant at its owner with
reshaping the representation. Validate a claimed upstream guarantee on every
supported writer or entry the consumer accepts.

**Abstraction and cost:** identify the variation, lifecycle or caller obligation
that each layer, cache, intermediate state and extension point serves. Compare
removing it under the same requirements, including costs transferred to callers
and operators. Check resolved dependencies and effective configuration when
their semantics decide the behavior.

**Test oracles:** for each affected obligation, find a test that fails on violation.
If no repeatable check protects it, report a coverage gap proportional to the failure cost.
Derive expected values from business rules or supported data. Trace assertions into the production branch.
Distinguish exact values from formatted output, final state from call counts and failure behavior from setup errors.

If tests isolate both sides of a boundary, check which caller supplies the input and uses the result.
Separate unverified links from verified local behavior.
Limit test claims to behavior exercised.

If a fake omits necessary boundary semantics, obtain other applicable evidence or leave the claim unverified.
Fakes must reject unprepared reads. If provenance rules permit constructed cases, state their derivation and limits.

**Ablation and mutation:** before changing the validation copy, state the disputed necessity or plausible mistake.
Preserve required observations. Vary the deciding mechanism.
A second guard can mask an untested first guard with the same rejection.
Passing tests after deletion can indicate redundancy or a missing oracle.

**Comments and contracts:** compare names, documented claims and preserved
comments with current signatures, behavior and remaining work. A stated precondition
needs an actual enforcing owner when correctness depends on it.
