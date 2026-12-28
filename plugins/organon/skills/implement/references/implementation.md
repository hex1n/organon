# Implementation contract

## Establish the contract

Characterization supports preservation. Close defects where reproduced. If exact values are unavailable, justify an invariant, comparison or replay.

[Scope](../SKILL.md#establish-scope) follows the authorized outcome and explicit limits. A file estimate can change as dependencies emerge.
Ask about unresolved choices that change promised behavior or operating responsibilities.
Apply corrections to every affected decision in this task.

Check identity, order, precision and scope before information is lost.
Exercise retained guards and fallbacks with the new inputs.
Use a focused observation to separate competing explanations.

Put needed scratch files in `.scratch/YYYYMMDD-task-name/` in the user's timezone. Reuse the folder on resumption and honor an explicit output path.

## Implement incrementally

For a supplied plan, verify its baseline, dependencies, write scope and acceptance checks against the current revision.
Follow verified dependencies, not numbering alone. Update progress files only when the user or project requires it.

Keep business subjects and relationships visible in executable structure. Give each rule one owner.
Check reused helpers' behavior and effects. Matching output shapes alone cannot establish equivalence.
Direct dependencies toward the owner. Keep translation in adapters and hide complexity behind a small interface.

Follow project practice or the user's named reference. Write code that reads clearly in one pass:

- Extract code when it takes effort to understand and a business name explains it. Treat compound conditions the same way. Size alone is no reason.
- Before you add a literal that carries meaning, such as a key, status, type, limit or unit, search the repository for its value and meaning.
  Use the constant or enum that owns it. Add one beside its rule only when none exists.
- Prefer the shortest form that keeps the rule visible. Remove pass-through methods, repeated branches and variables that add no meaning.

Justify new types, layers and switches by actual variation, isolation or migration needs.
Give retained state and intermediate values an owner, lifetime and purpose.
Preserve logical dependencies and observable order.

Choose an observable change. Keep intermediate states valid for callers and data. Distinguish deliberate changes from preserved behavior.
Move cases with their behavior. Retire internal assertions only after equivalent coverage exists at the relevant interface.

After each coherent change, clean its diff before you continue. Check added literals, compound conditions, repeated code and new abstractions. Then verify the affected contracts. For builds, service starts, retries or reused results, read [Reusing evidence](evidence.md#reusing-evidence-and-retrying). For structural work, verify actual ownership and caller obligations as well as values. Names and comments cannot establish improvement.

## Verify what the delivery will claim

For each requested or preserved obligation, verify required and forbidden effects under its applicable conditions.
Include application build and startup when required or necessary to establish an affected claim.

Use the project harness when specified. Otherwise choose the smallest assembly preserving the deciding conditions.

Before performance work or reporting numbers, read [Measured numbers](measures.md).

## Close the requested outcomes

Check the final diff against the authorized scope.
For multi-step or cross-component work, compare the cumulative change from the task baseline with the latest confirmed requirements.
Check what still justifies each material addition, including earlier changes and deployment artifacts.
Within scope, resolve duplicate duties and obsolete assumptions. Report remaining tradeoffs.

Before delivering a diagram or interactive view, read [Derived views](derived-views.md). Lead with the user-visible outcome, verification boundary and material gaps in the user's language.

Distinguish user decisions from implementation assumptions for material choices and scope interpretations. A progress record proves work, not scope approval. Keep interpretations provisional when authority remains unresolved. Explain the reason, effect and specific assumption or dependency change that would warrant reconsideration. Include deciding facts in the reply and link supporting detail. Do not invent tradeoffs or reconsideration conditions for routine changes.

Bind each claim's check and each review finding's disposition to the final revision.
Classify failed checks as introduced, pre-existing or environmental.
A missing essential check or required review leaves the affected acceptance open.
Report failed dependencies and continue independent work.

## Decision trail

For a requested trail, follow the [trail contract](trail.md).
