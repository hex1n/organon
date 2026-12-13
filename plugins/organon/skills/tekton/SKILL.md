---
name: tekton
description: >
  Use for 实施 / 实现 / 修复 / 改进 / 重构 / 迁移 / 落地 work on new or existing
  code without breaking the callers, stored data, or tests it reaches, including
  short change asks (改成 / 加个 / 补一个 / 改名): new features, fields and
  modules; extraction, consolidation, or ownership moves of a rule, constant, or
  value domain (magic values, divergent copies of one rule); schema, API,
  protocol, or data migrations; adding, removing, merging, or relaxing a
  validation or guard; edits that reach more than one module or a published
  interface; landing a design document, adjudicated plan or slice set
  (按切片实施) — even when the user only says 改一下. Start here before searching the code for the change. Delivers
  the change with evidence that affected contracts hold.
---

# Tekton — Contract-Preserving Implementation

Deliver the requested behavior and structural improvement with evidence that
affected contracts hold. Add records or design comparison only when they
resolve a concrete decision or risk.

## Establish the contract

Identify the outcome, preserved contracts and evidence that would expose a plausible wrong implementation. Characterization supports preservation. A fix needs an expectation independent of the defect. Before fixing a defect, read [Closing a defect](references/EVIDENCE.md#closing-a-defect). Close it where reproduced. If exact values are unavailable, justify an invariant, comparison or replay.

For a replacement, first capture what the old entry sends and does. Use that evidence as the oracle, not a declared type. Declare new inputs and outputs as specifically as the old ones.

Before editing, show the footprint in the reply. List files to change and other entries that reach each file. Identify untouched entries, code they reach, published interfaces and shared build and run configuration. Exclude verification-only needs.

Ask the user before editing outside that footprint or choosing between conflicting user constraints. Also ask before adopting an interpretation that changes scope, observable behavior or operating responsibilities. Give the basis and consequence first. Apply user corrections to every decision of the same kind in this task.

Trace the affected entry points through decisions, state changes and effects
to their consumers. Inspect the boundaries that establish identity, order,
precision and scope. Include retained guards and fallbacks whose inputs change.
Resolve assumptions that could make the next slice wrong. Defer unrelated
investigation. When reachability alone cannot settle a deciding premise,
observe the relevant path in a focused run.

Preserve observation points whose freshness can change the next decision. Preview evidence cannot establish the effectful path. Earlier observations cannot replace required enforcement at the effect boundary.

Read [Guards](references/GUARDS.md) before adding, removing, narrowing or moving a guard. Examples include null/empty, duplicate, range or state checks, cross-store equalities and fail-closed branches. Each needs a real entry, an owner and an oracle.

Put needed scratch files in `.scratch/YYYYMMDD-task-name/` in the user's timezone. Reuse the folder on resumption and honor an explicit output path.

## Implement coherent slices

To implement a slice set, read [Slice sets](references/SLICES.md) first.

Within the footprint, give each rule one authoritative home. A home that needs
code outside it is a proposal. Keep business subjects, relationships
and required dependencies recognizable in executable structure. Trace reused
helpers through their implementations. Matching output shapes alone do not
establish those relationships.

When moving a rule leaves callers on an old entry, record it in `.scratch/YYYYMMDD-task-name/`. Include its owner, removal condition and safety evidence. Then read [Refactoring](references/REFACTORING.md) before choosing how callers move. Read it first for other code moves, merges, splits, compatibility changes or data migrations.

Hide coherent complexity behind a small interface. Direct dependencies toward the rule owner. Translate at that boundary in adapters. Follow project practice or the user's named reference.

Justify each seam, type, layer or switch by demonstrated variation, isolation or migration. Give retained state and intermediate values an owner, lifetime and purpose. Logical dependencies and observable order constrain execution, not incidental syntax.

Before writing or changing a test, a test double or a slice, read
[Tests](references/TESTS.md).

Choose a slice with an observable result and keep reachable intermediate states
valid for callers and data. Distinguish preserved behavior from intentional
semantic change. Move behavioral cases with the behavior. Retire old-internal
assertions after equivalent coverage exists at the relevant interface.

After each meaningful slice, inspect the diff and verify the smallest target covering affected contracts and consumers. Expand verification as contracts change. For builds, service starts, retries or reused results, read [Reusing evidence](references/EVIDENCE.md#reusing-evidence-and-retrying). For structural work, verify actual ownership and caller obligations as well as values. Names and comments cannot establish improvement.

After verification, start the next authorized slice. Stop only for a user decision, blocker or end of scope. Report completed, remaining and blocked work with next actions in the plan's units.

## Verify what the delivery will claim

List the requested outcome and each preserved contract as delivery claims. Include whole-application build and startup unless the user narrows scope. Verify the outcome at its final consumer. Run required gates.

For each claim, choose the cheapest check that could falsify it. Use the target in project harness notes such as `.stepwitness/harness/HARNESS.md`. Otherwise use the smallest assembly preserving the deciding conditions. Omit checks that serve no claim or gate. Report unchecked claims as unverified.

For performance work, inspect operation counts, sharing scope, invalidation and retained state on effectful and no-effect paths at relevant scale. Reuse may change cost only within its valid observation scope. Before reporting numbers, read [Measured numbers](references/MEASURES.md). Include each side's source revision (commit plus uncommitted changes) and cold or warm state alongside measurements.

Run [fault injection](references/FAULTS.md) and [independent review](references/EVIDENCE.md#independent-review) for changes to concurrency, authorization, data spanning versions, hard-to-recover effects or shared guards. Also run both when the task or repository requires either.

## Close the requested outcomes

Check the final diff against the footprint for unintended changes. Before delivering a diagram or interactive view, read [Derived views](references/DERIVED-VIEWS.md). Lead with the user-visible outcome, verification boundary and material gaps in the user's language. Add slice delivery to its [implementation record](references/SLICES.md#implementation-record-entry) and update the index status.

Distinguish user decisions from implementation assumptions for material choices and scope interpretations. A progress record proves work, not scope approval. Keep interpretations provisional when authority remains unresolved. Explain the reason, effect and specific assumption or dependency change that would warrant reconsideration. Include deciding facts in the reply and link supporting detail. Do not invent tradeoffs or reconsideration conditions for routine changes.

Judge behavior, structure and cost separately. Explain structural gains in rule ownership, caller knowledge or coordinated edit points. Name remaining migration stages and exit conditions.

Bind each claim's check, and required review with findings dispositioned, to the
final material revision. Classify failed checks as introduced, pre-existing or
environmental. A missing essential check or required review leaves the affected
acceptance open. Report what is implemented and locally verified, and continue
independent work.
