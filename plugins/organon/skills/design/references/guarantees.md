# Check a guarantee

## Deadline

Identify the start, final observer, required outcome and allowed failures.
An acknowledgment and a completed effect have different deadlines.
If any boundary changes, recompute the budget.

Express the slowest allowed path with units and a source for each term.
Use the number of operations that actually trigger, including retries.
Add sequential delays and include the slowest required branch at each join.
Include queues, cancellation, recovery and visibility when applicable.
Count each interval once. Allow overlap only when dependencies and concurrent load permit it.

Check capacity, batches and enforcement under load. A feasible schedule that misses the deadline disproves the guarantee.
An upper bound above the target alone does not establish a failure.

Evaluate each proposed set of bounds as a contract.
State which allocations suffice, whether the current one already works and how much margin remains.
Then distinguish the guarantee from its implementation.
Do not infer a mechanism, cancellation or failure path from a number.
If you propose a timer, distinguish a timely error from successful completion.

When a guarantee becomes an observation, withdraw only the proof that depended on it.
Check whether the remaining evidence already proves success or failure.
If it does, explain why the contrary case is impossible.
Otherwise, give two compatible cases, one within the deadline and one outside it.
Use numbers when possible. Neither hypothetical case is an observed fact.

An unknown upper bound does not imply unlimited delay.

For percentiles, measure the whole path under the specified load.
Check [bounds and inversion](reasoning.md#bounds) again for each proposed remedy.

## Recovery

Model a stop after each durable transition and before any signal or error record.
Run fault experiments only in an authorized isolated environment.
Name the durable evidence, recovery owner and discovery trigger, including earlier pending work and retryable failures.
After a lost acknowledgment, test non-delivery, a completed effect and an earlier request still in flight.
The same pending state can fit all three. A negative lookup or local lock cannot exclude a later effect.

Identify what prevents competing calls until confirmation.
Check whether the caller can distinguish missing, unknown or conflicting replies from legitimate progress with identical stored state.
Compensation can restore state without proving that an effect occurred only once.

For automatic and manual replay, require one of these conditions:

- The receiver applies the effect and records a stable business key atomically. Deduplication covers the entire recovery period.
- Authoritative evidence excludes both any previous effect and any future effect from all earlier attempts.

Otherwise, suspend replay. Assign reconciliation and escalation to an owner.
Check completion separately from duplicate prevention.
Even with a stable key, recovery must continue, delivery must eventually succeed and the receiver must finish the operation.
Test a permanently unavailable receiver. Keep these conditions explicit in the final promise.
