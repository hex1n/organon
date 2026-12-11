# Review Probes

Read the sections the operation or change reaches. These questions support the
two perspectives in [SKILL.md](../SKILL.md); use their answers to establish a
consequence or an explicit unknown. They are neither a finding quota nor a
mandatory checklist for every review.

## System behavior

**Selection and calculation:** distinguish the population selected from the
records used to calculate its result. Trace identity, units, precision, time,
ordering and aggregation grain through transformations. At the edges supported
inputs reach, check empty and absent values, inclusive versus exclusive range
ends, and conversions that overflow, truncate or coerce. For alignment work,
compare equivalent inputs/state and preserve the target's semantic distinctions;
include affected outputs and retained branches, even after the first mismatch.

**State and effects:** where prior events change permitted actions, reconstruct
the implicit state machine across its guards, writers and readers. Keep independent
dimensions separate: local processing completion need not mean external success.
Trace reachable transitions from their trigger and guard through writes, effects,
commit and observation. Follow partial writes, messages, external calls and cleanup
through failure, retry, cancellation and restart; establish what survives, which
repetitions can duplicate effects, and which entry can recover it. Judge missing or
forbidden transitions against the owning
contract, including deliberate terminal states. In concurrent paths, find the
actual enforcement point and test an allowed interleaving that could break it.

**Access and shared scope:** carry actor, object and tenant identity to the
effectful operation, taking identity from what the system authenticated rather
than from a field the caller supplies. Where a client attaches credentials
automatically, a state-changing request also needs proof that the application
originated it. Trace widened query scopes, shared caches and asynchronous work;
an earlier check protects the effect only while its assumptions remain valid.

**Untrusted input and secrets:** follow each value a caller or external system
controls, including one stored earlier, to where it is interpreted: a query or
command string, markup or template output, a deserializer, a file path, an
outbound request target or redirect. Judge the control at that sink (parameter
binding, encoding for the output context, an allowlist, a resolved path confined
to its root) against the value as it arrives there; a check at an earlier layer
covers only the entries that pass through it. In the other direction, follow
credentials, tokens, keys and personal data to where the change stores or emits
them: source, configuration, fixtures, logs, error messages and responses.

**Scale and resources:** establish the supported cardinality and resource
lifetime, then check what grows with them: a query or remote call issued per
item of a loop; a query, loop or in-memory collection without a bound or page; a
filter or join the store cannot serve from an index at that size; nested scans
whose work multiplies; connections, handles, locks or tasks left unreleased on
failure and early-return paths. State the cardinality or lifetime that makes the
cost material; a pattern the business rule keeps small is not a finding.

**Stored data and versions:** identify existing shapes from actual writers,
schema history or available records. Follow old data into new readers and new
writes into retained readers. Where deployment permits mixed versions, include
their coexistence, migration ordering and rollback compatibility. Distinguish a
guarantee for new writes from an invariant established for historical rows.

**Errors and defaults:** trace catches, retries, fallback values and skipped
operations to the caller and affected stores. A default may turn an unknown,
stale or partial result into apparent success. A later rejection cannot undo an
earlier effect; inspect the actual rollback and recovery boundary.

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

**Test oracles:** for each obligation the change adds or alters, locate the
test that fails when it is broken; report an obligation no rerunnable check
guards as a coverage gap, weighed by the cost of that failure. Derive expected
values from business rules or supported data, then trace assertions into the
real production branch. Distinguish exact values
from formatted output, final state from call counts, and failure behavior from
setup errors. Limit test conclusions to the decisive behavior actually exercised.
If a fake omits boundary semantics the claim needs, resolve that gap with other
applicable evidence or leave the claim unverified. Fakes must reject unprepared
reads. Where provenance rules permit constructed cases, name their derivation and
limits.

**Ablation and mutation:** state the disputed necessity or plausible mistake
before changing the validation copy. Preserve required observations and vary the
deciding mechanism. A second guard producing the same rejection can hide an
untested first guard; deletion passing tests can reveal either redundancy or a
missing oracle.

**Comments and contracts:** compare names, documented claims and preserved
comments with current signatures, behavior and remaining work. A stated precondition
needs an actual enforcing owner when correctness depends on it.
