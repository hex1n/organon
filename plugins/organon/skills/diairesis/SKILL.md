---
name: diairesis
description: >
  Cut a settled design into persisted implementation slices: an index and one
  file per slice with a stable ID, dependencies, write scope, base branch,
  verification and an empty implementation record, in implementation order.
  Use for 切成实施切片 / 拆成任务切片 / 拆成实施切片 /
  slice the plan into tasks.
---

# Diairesis — Implementation Slices

Start from a settled design. If choices remain open, settle them before you cut slices.
Another session or runtime must be able to implement each slice without this conversation.
Order slices by dependency. Give each an independent check and an empty record for the implementer.
Implementation is separate work.

## Write the slice set

Write to the task folder `.scratch/YYYYMMDD-<topic>/`: an index `slices.md`
and one file per slice under `slices/`, named `NN-<short-name>.md`. A project
convention or a path the user names takes precedence. Use the
[templates](REFERENCE.md#templates).

Cut along the work's own joints:

- Deliver observable behavior through every necessary layer. Each slice must fit one fresh context and justify its own review.
  Include small edits with the behavior they serve. Most designs need only a few slices.
- Prefactoring the change needs comes first, as its own slice. A wide
  mechanical change (a rename, a retyped shared symbol) is one slice of its own.
- Assign each shared contract (interface, DTO, schema, configuration key or build descriptor) to the earliest slice that needs it.
  Later consumers depend on that single owner.
- Keep IDs stable. Give new and split slices fresh IDs. Mark removed IDs as removed.

For each slice, specify:

- Decision IDs instead of repeated rules, dependencies, repository and base branch
- Files to change and what stays untouched
- Interfaces consumed and produced, behavior to preserve or change
- Verification scenarios, exact commands and expected results
- An empty implementation record at the end

In the index, list dependencies and write scope in implementation order.
State hard constraints such as deployment order. Link shared conventions.
Map every design decision to a slice or named non-goal.

Before writing the files, show the breakdown (ID, goal, dependencies, write
scope, order) and adjust granularity and edges with the user. When
the scope of a slice changes later, revise the slice and note the revision in
its record.
