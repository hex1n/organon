# System design

## Design questions

Use only the sections that can change the design or its acceptance criteria.
Respect the requested depth. For a high-level design (HLD), show responsibilities, data flow and critical dependencies.
For a detailed design (LLD), specify the relevant interfaces, state transitions, errors and tests.
When the user requests both, expand only the parts of that flow that determine feasibility or verification.

Under a length limit, keep the decisive guarantee and its test. Cut optional mechanisms and check the final length.

Follow one operation through the system, including a failure and recovery.
Use the same operation, actors and units across decisions.
For each critical guarantee, give a failure scenario, an observable result and an acceptance check.
Separate proposed tests from verified results.

- Who can commit a change? See [Domain boundaries](#domain-boundaries).
- What can callers safely repeat? See [Data and interfaces](#data-and-interfaces).
- Which version can a reader trust? See [Storage and delivery](#storage-and-delivery).
- Can the system absorb demand and recover? See [Capacity](#capacity).
- Who can act or see results? See [Trust boundaries](#trust-boundaries).
- How will operators detect and repair failure? See [Operations](#operations).
- What must hold across versions? See [Transition](#transition).
- What should the reader inspect? See [Architecture views](#architecture-views).

## Domain boundaries

Name the business fact that must remain true after each commit.
Group changes that must succeed together under one authority.
For separate owners, specify the intermediate state that each consumer can observe.
Identify who resolves a conflict and which evidence decides it.
A business boundary need not become a separate service.

## Data and interfaces

Distinguish the business operation from a delivery attempt.
Test two cases: a retry after a lost reply and two intentional requests with identical content.
A payload digest or time window alone cannot distinguish them.
Define the identity scope, retention period and response to the same key with different input.

Specify what each response proves: receipt, durable acceptance or completed effect.
Locate the commit that binds the state change to any required follow-up work.
If an external effect remains uncertain, name the evidence that permits a safe retry.
Check whether a late first attempt can still commit after a negative lookup.
A local lock cannot establish what another system committed.
If no evidence exists, expose the unknown outcome and the guarantee that remains impossible.

Test each proposed repair against the original guarantee.
An identifier helps only if the receiver enforces the required rule.
Compensation can restore a final state. It cannot prove that an effect occurred only once.

## Storage and delivery

Derive storage choices from the dominant reads, writes and atomic updates.
Show which keys and indexes serve those operations and what they cost on writes.

For cached or replicated reads, define the required version or maximum age at the point of observation.
Trace the freshness budget from the source snapshot, not the cache insertion time.
Include replication delay, clock uncertainty and response time when relevant.

Test a late cache fill after invalidation. Delay the write between calculating a relative lifetime and starting its timer.
A proposed margin cannot [bound](REFERENCE.md#bounds) that delay. Require an enforced bound or verify freshness at observation.
Specify the fallback when freshness cannot be proved.

For queued work, identify the delivery guarantee, ordering scope and point of acknowledgment.
Trace a crash between the effect and acknowledgment. Check duplicates, gaps, reordering and replay against the required outcome.
If events carry only hints, explain how readers remain correct when events arrive late or never arrive.

## Capacity

Convert peak demand into work at the bottleneck, including retries, fan-out and skew.
For storage, relate retained volume to record size, retention and copy count.
State the units, time window and source of each estimate.
When scaling matters, compare a larger instance with more instances at the bottleneck.
Identify shared limits that more instances cannot remove.

For a constant load, subtract new work per second from successful completions per second.
If the difference is positive, divide the backlog by that difference to estimate drain time.
Otherwise the backlog cannot shrink under that load.

A throughput ceiling gives a best case, not a recovery guarantee.
Use a guaranteed minimum service rate and an upper bound on demand to justify a deadline.
For variable rates, compare cumulative arrivals and completions across the recovery window.
If you propose admission limits, distinguish rejected work from accepted obligations.

## Trust boundaries

Trace the authenticated actor, resource owner and permitted action across each trust boundary.
Check delegated work, status queries, caches, exports and retries against the same access rule.
Test whether another actor can read or change the result with a reused identifier.
Identify sensitive fields that must stay out of logs and traces.

## Operations

Choose a signal that reveals a user-visible failure even when infrastructure looks healthy.
Specify its source, observation window, action threshold and response owner.
If the threshold lacks evidence, state what to measure first.
Describe the safe recovery action and the independent check that confirms restoration.
An empty queue can conceal lost work.
Reconcile accepted operations with actual outcomes, including work in progress and unknown results.

For failover, identify shared failure domains and acceptable downtime and data loss.
Distinguish a safe read target from a safe new writer.
Before promotion, check for missing acknowledged writes and prevent the old writer from committing.
Verify reconciliation before switching back. State the degraded behavior if recovery cannot meet the guarantee.

## Transition

Trace an operation that starts on the old version and finishes on the new one.
Check that both versions preserve identity, access and result semantics.
If an old caller lacks a required field, identify a reliable mapping or state the compatibility limit.
Define the cutover signal and the last safe rollback point for writes.
Check whether the old reader can interpret every write after cutover.
Tie each [revisit trigger](REFERENCE.md#revisit-triggers) to the decision it can change.

## Architecture views

Choose the smallest view that answers the reader's question.
For C4, use context for external actors and systems, containers for applications and data stores.
Use a component or code view only when internal structure affects a decision.
For order or recovery, use a sequence or state view.
Check each view against the [design decisions](REFERENCE.md#decision-synthesis) and [view rules](REFERENCE.md#decision-views).
