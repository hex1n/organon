---
name: implement
description: >
  Implement a requested change, fix, refactor, migration or agreed plan. Use for 修复, 落地, 实现, 重构, 迁移 or 按切片实施. Preserve caller and data contracts, check the observed effect and report any remaining acceptance gaps.
---

# Implement

Identify the authorized change, the contracts to preserve and an observation that would disprove success.
For a conditional fix, establish and report the defect first.
If implementation depends on approval, require a verified formal GO for the exact current candidate and still-valid implementation authority.
If the result is missing, stale, unverifiable or not GO, do not start the dependent change.
For work from another session, verify the [handoff](references/handoff.md) before any write.

## Establish scope

Inspect the callers, data, configuration and pending changes.
Before editing, disclose the affected files, their consumers and the boundaries that remain unchanged.
Resolve scope conflicts before crossing them. Preserve unrelated work.
For a replacement, capture actual behavior through the old entry.
For a defect, use an independent expectation and [reproduce it](references/evidence.md#closing-a-defect) at the original boundary.

## Deliver an observable change

Follow the [implementation contract](references/implementation.md) for each slice.
Trace identity, ordering, precision and authority through the last consumer.

Compare old and new decisions at the final consumer with identical inputs:

- Replay old requests without new fields. Check ownership conflicts.
- Trace each party's state through dispatch. If a record is absent, check independent evidence of unfinished work.
- Test each direction, replay and conflict with the caller's state definitions.
- Check consumer failures after core success. Verify recovery from partial writes, storage limits, lost acknowledgments and expired state.

Preserve every verified outcome. If a check cannot run, cite the decisive code and leave acceptance open.

Preserve checks whose timing matters. A preview does not establish what happens at the write.
Use the applicable method before the change:

- For a guard, identify the [real input, owner and oracle](references/guards.md).
- For migration or restructuring, verify [ownership, compatibility and recovery](references/refactoring.md).
- For tests or doubles, check [the oracle](references/tests.md) against a known defect and a valid alternative.
- For indexed plans, retain [verified IDs, dependencies and implementation records](references/delivery.md).

## Close the requested outcomes

Run mandatory gates on the final change, including its tests.
If a gate fails, fix the cause within scope. Recheck the full affected contract.
For performance claims, use [matched measurements](references/measures.md) before and after the change.
For concurrency, test competing orders and repeated requests.
For authorization, check the actor and resource, the refusal and the absence of unintended data changes.

For concurrency, authorization, multiple data versions, shared guards or irreversible effects, require both checks below:

- [Inject a relevant failure](references/faults.md) and observe the result at the affected boundary.
- Obtain [independent verification](references/evidence.md#independent-review) of the final material revision.

If either is unavailable, keep acceptance open. Self-review cannot replace independence.
Report delivered changes, evidence, remaining gaps and next actions separately.
