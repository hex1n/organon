---
name: implement
description: >
  Implement a requested code change, fix, refactor, migration or agreed plan. Start before searching for the edit, including short requests (改成, 加个, 补一个, 改名, 改一下). Use for 实施, 修复, 改进现有代码, 落地, 实现, 重构 or 迁移. Preserve caller and data contracts.
---

# Implement

Identify the authorized change, preserved obligations and evidence that would disprove success.
A question grants no edit permission. Apply each confirmation only to the chosen action.
For a conditional fix, establish and report the defect first.
If a formal gate applies, verify GO for the exact candidate and valid implementation authority before dependent work.
For work from another session, verify the [handoff](references/handoff.md) before any write.

## Establish scope

Check pending changes and preserve unrelated work.
Before editing, trace callers, configuration and data to verify where the change belongs.
Compare a shared path's target case with a nearby case that must stay unchanged.
Check the existing owner's capabilities before adding another path.

Verify the behavior you rely on for correctness with the affected inputs.
If it remains unknown, use an approach that works either way or pause only the dependent edit.
If a premise fails, pause only dependent work and revisit affected decisions.

Explain material effects before acting. Ask before expanding scope or resolving conflicting requirements.
Respect file limits, required notices and approvals. Include related tests within scope.
Before replacement, trace the old entry and state-dependent effects. Retain each duty until its new owner is verified or its removal authorized.
Preserve unaffected uses. Supporting both the old and new behavior requires a caller or contract that needs both.
For each retained input, verify the required result under the new configuration and data before claiming compatibility.
For a defect, use an independent expectation and [reproduce it](references/evidence.md#closing-a-defect) at the original boundary.

## Deliver an observable change

Follow the [implementation contract](references/implementation.md).
Read [test guidance](references/tests.md) before changing tests, expectations, fixtures, doubles or verification boundaries.
Derive expectations from the governing decision. Choose inputs that distinguish plausible errors from valid alternatives.
Resolve conflicting evidence where possible and identify who can settle any remaining conflict.

Trace changed decisions, state and effects to their final consumers, including unchanged paths that receive new inputs.
Check the relevant success and refusal paths.
For data or compatibility changes, compare old and new results with the same inputs.
Include older requests, ownership conflicts, precision and ordering where they change the result.
Before filtering, compare actual producer values with the contract.

For changes to external effects, retries or shared state, check [dispatch and recovery](references/faults.md#dispatch-and-recovery).
Preserve verified outcomes. If a required check cannot run, cite the decisive code and leave the affected outcome open.

Preserve checks whose timing matters. A preview does not establish what happens at the write.
Use the applicable method before the change:

- For a guard, identify the [real input, owner and oracle](references/guards.md).
- For migration or restructuring, verify [ownership, compatibility, exit conditions and recovery](references/refactoring.md).

## Close the requested outcomes

Run mandatory gates on the final change, including its tests.
If a gate fails, fix the cause within scope. Recheck the full affected contract.
For [performance comparisons](references/measures.md), report both source revisions, local changes and cold or warm state under matched conditions.
For concurrency, test competing orders and repeated requests.
For authorization, check the actor and resource, the refusal and the absence of unintended data changes.

Require both checks for concurrency, authorization, multiple data versions, shared guards or other high-risk changes.
High risk includes hard-to-reverse effects or potential material harm.
For lower-risk work, require each check only when the project or task calls for it.

- [Inject a relevant failure](references/faults.md) and observe the result at the affected boundary.
- Obtain [independent verification](references/evidence.md#independent-review) of the final material revision.

Self-review cannot replace independent verification.
Report results, evidence and gaps. Separate startup from requests, real dependencies from simulations and earlier builds from the final revision. Quantify only documented coverage.
Commit or push only with authorization for that action.
Before pushing, check destination, visibility and newly reachable history against current remote refs. Stop for unverified or out-of-scope commits, even on a new branch.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.
For a requested decision trail, follow the [trail contract](references/trail.md).
