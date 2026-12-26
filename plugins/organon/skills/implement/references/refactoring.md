# Refactoring

Use this branch for structural improvement with preserved behavior. It extends
the implementation loop in [Implement](../SKILL.md). For compatibility or data
migration alone, start at [Choose the transition](#choose-the-transition) and
apply the migration and removal guidance to the requested outcome.

## Define the targets

Establish three things before restructuring:

- **Structural target:** specify an observable before-to-after change. Examples include one rule owner, fewer caller obligations, no dependency cycle or fewer coordinated edits. Make “cleaner code” concrete.
- **Preserved behavior:** results, errors, effects, ordering, performance,
  operations, and compatibility that must continue to hold.
- **Removal target:** the obsolete path and temporary structures that should
  disappear, including any external condition that delays their removal.

Characterize preserved behavior through the current interface. The contract in
Implement governs intended changes. Each artifact serves a target or its transition.

## Separate movement from meaning

Separate mechanical movement from semantic changes when that simplifies verification. Check state meaning, errors, order, effects, compatibility and caller obligations. Otherwise state and verify both obligations together. A new decision owner needs structural evidence even with unchanged behavior. Moved lines alone do not make a change mechanical.

## Choose the transition

Select the simplest shape supported by actual callers, release boundaries,
stored data, effects, and recovery needs:

| Shape | Use when | Exit |
| --- | --- | --- |
| Direct replacement | All affected callers can move atomically | Old path removed; behavior verified at the target interface |
| Parallel change | Callers adopt an interface at different times | Callers migrated; compatibility surface removed |
| Branch by abstraction | An internal replacement must evolve behind a stable interface | Old adapter removed; temporary seam collapsed or justified by continuing variation |
| Strangler | A routed or deployable capability moves by operation or cohort | Intended traffic migrated; old route retired |
| Expand, migrate, contract | Stored or serialized representations span releases | Readers and writers converge; data verified; old representation retired |

For each meaningful stage, establish:

- which callers, versions, and data can coexist
- which path owns each decision and effect
- what observation demonstrates success
- how to recover if it fails, given the state it may already have written.

Verify behavior, structural obligations and recovery before advancing the stage.

Introduce compatibility before a stage relies on it. Check reachable mixed
states, including older readers and writers that may still be active. Expand
before migrating data. Contract only after the remaining consumers and recovery
requirements permit it.

Shadow or differential execution is useful only when duplicate effects are
suppressed or isolated. Keep one authoritative result and effect path while
comparing observable behavior.

For retained entry points, identify dependent callers, accountable owner, exit condition and evidence of compatibility. Reuse current project records or explain these in the handoff. Follow any required migration record format. Defer removal while ownership or safe retirement remains unclear.

## Migrate and recover

After each migration step, check for duplicated rules and new consumers of the old
path. Stop advancing the affected migration on an unexplained mismatch. Resolve
it as a defect, an intended change, or a missing authority decision before moving
more consumers. Continue work independent of that mismatch.

Code rollback works only while code, data and emitted effects remain compatible.
Otherwise establish a tested forward repair, restore or compensation path for
the actual state. Prepare and test recovery in the authorized environment. Deployment, destructive data changes and live recovery require authorization.

## Verify the targets and remove obsolete paths

Check final code for intended decision owners and dependency direction, reduced caller obligations and complexity hidden by the interface. A facade that retains all caller knowledge misses that target. Verify preserved results, errors and effects through the target interface.

Use searches and appropriate runtime or consumer evidence to establish safe
retirement. Unresolved external exits retain their compatibility surface.
Remove obsolete implementations, expired adapters and flags, generated artifacts
and tests tied solely to retired internals. Preserve behavioral cases at the
target interface and rerun affected checks after removal.

Judge behavior, structure and cost separately. Explain structural gains in rule ownership, caller knowledge or coordinated edit points. Name remaining migration stages and exit conditions.
