---
name: implement
description: >
  Implement a requested code change, fix, refactor, migration or agreed plan. Start before searching for the edit, including short requests (改成, 加个, 补一个, 改名, 改一下). Use for 实施, 修复, 改进现有代码, 落地, 实现, 重构, 迁移 or 按切片实施. Preserve caller and data contracts.
---

# Implement

Identify the authorized change, preserved obligations and evidence that would disprove success.
For a conditional fix, establish and report the defect first.
If implementation depends on approval, require a verified formal GO for the exact current candidate and still-valid implementation authority.
If the result is missing, stale, unverifiable or not GO, do not start the dependent change.
For work from another session, verify the [handoff](references/handoff.md) before any write.

## Establish scope

Inspect the callers, data, configuration and pending changes.
Before the first write, send a separate chat message naming affected files, consumers and unchanged boundaries.
If you cannot send it first, stay read-only and report the limitation.
Preserve unrelated work. Ask before changing scope or deciding between conflicting user constraints.
For a replacement, capture actual behavior through the old entry.
If callers retain an old entry, record it, its owner, removal condition and safety evidence in `.scratch/YYYYMMDD-task-name/`.
For a defect, use an independent expectation and [reproduce it](references/evidence.md#closing-a-defect) at the original boundary.

## Deliver an observable change

Follow the [implementation contract](references/implementation.md) for each slice.
Read [Tests](references/tests.md) before writing or changing tests or doubles, or assessing structural checks and reduced contexts.
For business tests, find the governing decision and trace the result back to its inputs.
Choose an input where competing rules predict different results. Check a known defect and a valid alternative.
If evidence conflicts, preserve the disagreement and identify who can resolve it.
Trace identity, ordering, precision and authority to the final consumer.
Across modules, verify what each caller sends and how it uses the result.
Before filtering inputs, compare what producers emit with what the contract permits.
Verify each supported variant and an excluded input at the consumer.

Compare old and new decisions at the final consumer with identical inputs:

- Replay old requests without new fields. Check ownership conflicts.
- Trace each party's state through dispatch. If a record is absent, check independent evidence of unfinished work.
- Test each direction, replay and conflict with the caller's state definitions.
- For each reply, test what the caller observes separately from the stored state.
  Contrast missing, unknown and conflicting replies with a valid reply that leaves the same state.
  Verify that callers can distinguish each failure from normal progress.
- After failure, check persistence, rollback and forbidden effects.
- Verify recovery from consumer failure after core success, partial writes, storage limits, lost acknowledgments and expired state.

For external calls, test both sides of dispatch through the same entry:

- Inject a failure before transmission. Preserve proof of non-dispatch at its source. After repair, verify recovery with the original key.
- Drop the reply after transmission. Unless the contract guarantees safe replay, reconcile before retrying.
  A generic exception or a negative lookup alone cannot prove non-dispatch.
- If paths share an effect, pause the first call before confirmation. Run the competing path while the call remains open.
  Check call counts and stored state before confirmation, after recovery and on replay. Verify downstream effects separately.

Preserve every verified outcome. If a check cannot run, cite the decisive code and leave acceptance open.

Preserve checks whose timing matters. A preview does not establish what happens at the write.
Use the applicable method before the change:

- For a guard, identify the [real input, owner and oracle](references/guards.md).
- For migration or restructuring, verify [ownership, compatibility and recovery](references/refactoring.md).
- For indexed plans, retain [verified IDs, dependencies and implementation records](references/delivery.md).

## Close the requested outcomes

Run mandatory gates on the final change, including its tests.
If a gate fails, fix the cause within scope. Recheck the full affected contract.
For [performance comparisons](references/measures.md), report both source revisions, local changes and cold or warm state under matched conditions.
For concurrency, test competing orders and repeated requests.
For authorization, check the actor and resource, the refusal and the absence of unintended data changes.

Require both checks for concurrency, authorization, multiple data versions, shared guards or effects that are hard to reverse.
Include other high-risk operations where a wrong result can materially harm an affected party.
Also require both when the project or task requires either:

- [Inject a relevant failure](references/faults.md) and observe the result at the affected boundary.
- Obtain [independent verification](references/evidence.md#independent-review) of the final material revision.

If either is unavailable, keep acceptance open. Self-review cannot replace independence.
Report delivered changes, evidence, remaining gaps and next actions separately.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.
For a requested decision trail, follow the [trail contract](references/implementation.md#decision-trail).
