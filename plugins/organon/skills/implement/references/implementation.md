# Implementation contract

## Establish the contract

Characterization supports preservation. Close defects where reproduced. If exact values are unavailable, justify an invariant, comparison or replay.

[Scope](../SKILL.md#establish-scope) follows the authorized outcome and explicit limits. A file estimate can change as dependencies emerge.
Ask about unresolved choices that change promised behavior or operating responsibilities.
Apply corrections to every affected decision in this task.

Trace the affected entry points through decisions, state changes and effects
to their consumers. Inspect the boundaries that establish identity, order,
precision and scope. Include retained guards and fallbacks whose inputs change.
Resolve assumptions that could invalidate the next change. Defer unrelated
investigation. When reachability alone cannot settle a deciding premise,
observe the relevant path in a focused run.

Put needed scratch files in `.scratch/YYYYMMDD-task-name/` in the user's timezone. Reuse the folder on resumption and honor an explicit output path.

## Implement incrementally

For a supplied plan, verify its baseline, dependencies, write scope and acceptance checks against the current revision.
Follow verified dependencies, not numbering alone. Update progress files only when the user or project requires it.

Give each rule one authoritative home. A home that needs
code outside it is a proposal. Keep business subjects, relationships
and required dependencies recognizable in executable structure. Trace reused
helpers through their implementations. Matching output shapes alone do not
establish those relationships.

Hide coherent complexity behind a small interface. Direct dependencies toward the rule owner. Translate at that boundary in adapters. Follow project practice or the user's named reference.

Justify each seam, type, layer or switch by demonstrated variation, isolation or migration. Give retained state and intermediate values an owner, lifetime and purpose. Logical dependencies and observable order constrain execution, not incidental syntax.

Choose a change with an observable result and keep reachable intermediate states
valid for callers and data. Distinguish preserved behavior from intentional
semantic change. Move behavioral cases with the behavior. Retire old-internal
assertions after equivalent coverage exists at the relevant interface.

After each meaningful change, inspect the diff and verify the smallest target covering affected contracts and consumers. Expand verification as contracts change. For builds, service starts, retries or reused results, read [Reusing evidence](evidence.md#reusing-evidence-and-retrying). For structural work, verify actual ownership and caller obligations as well as values. Names and comments cannot establish improvement.

After verification, continue authorized work whose prerequisites hold.
If a dependency fails, report the blocker and continue independent work within scope.

## Verify what the delivery will claim

For each requested or preserved obligation, verify required and forbidden effects under its applicable conditions.
Check the final consumer, including unchanged paths that receive new inputs.
Include application build and startup when required or necessary to establish an affected claim. Run required gates.

Use the project harness when specified. Otherwise choose the smallest assembly preserving the deciding conditions.

For performance work, inspect operation counts, sharing scope, invalidation and retained state on effectful and no-effect paths at relevant scale. Reuse may change cost only within its valid observation scope. Before reporting numbers, read [Measured numbers](measures.md). Use the reporting conditions in [Close the requested outcomes](../SKILL.md#close-the-requested-outcomes).

Apply the [verification requirements](../SKILL.md#close-the-requested-outcomes) for the affected risk.

## Close the requested outcomes

Check the final diff against the authorized scope. Before delivering a diagram or interactive view, read [Derived views](derived-views.md). Lead with the user-visible outcome, verification boundary and material gaps in the user's language.

Distinguish user decisions from implementation assumptions for material choices and scope interpretations. A progress record proves work, not scope approval. Keep interpretations provisional when authority remains unresolved. Explain the reason, effect and specific assumption or dependency change that would warrant reconsideration. Include deciding facts in the reply and link supporting detail. Do not invent tradeoffs or reconsideration conditions for routine changes.

Judge behavior, structure and cost separately. Explain structural gains in rule ownership, caller knowledge or coordinated edit points. Name remaining migration stages and exit conditions.

Bind each claim's check, and required review with findings dispositioned, to the
final material revision. Classify failed checks as introduced, pre-existing or
environmental. A missing essential check or required review leaves the affected
acceptance open. Report what is implemented and locally verified, and continue
independent work.

## Decision trail

For a requested trail, locate `tools/trail.cjs` in the installed plugin. Report an unavailable tool as not run.

Use `start` for a new run. An ADR status is not a trail phase.
For a changed choice, use `pivot`. Identify the original decision and verify its evidence again.

For a factual error, use `correction` with corrected evidence.
In `decision`, copy the full timestamp of the single erroneous row. Stop if the match is ambiguous.
Confirm the expected superseded count after the check. A successful check alone does not prove the link.

Use `node <tool> append <file> <phase> <decision> <reason> <evidence> <result>` only for authorized entries.
Run `node <tool> check <file> --root <repo>` before reporting the trail as checked. Verify evidence separately.
