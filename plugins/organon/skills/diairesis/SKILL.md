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

Deliver a slice set that another session or runtime can implement without this
conversation: each slice verifiable on its own, in an order that respects
their dependencies, and a record section in each slice for the implementer to
fill.
The design itself is an input; when it is still open, settle it before cutting.
Implementing the slices is separate work.

## Write the slice set

Write to the task folder `.scratch/YYYYMMDD-<topic>/`: an index `slices.md`
and one file per slice under `slices/`, named `NN-<short-name>.md`. A project
convention or a path the user names takes precedence. Use the
[templates](REFERENCE.md#templates).

Cut along the work's own joints:

- A slice delivers an observable behavior end to end through the layers it
  needs, verifiable on its own: small enough for one fresh context, large
  enough to be worth its own context and review. A change of a few
  lines joins the slice it serves; most designs cut into a handful of slices.
- Prefactoring the change needs comes first, as its own slice. A wide
  mechanical change (a rename, a retyped shared symbol) is one slice of its own.
- A shared contract (interface, DTO, schema, configuration key, build
  descriptor) belongs to exactly one slice, the earliest that needs it; later
  slices depend on it.
- IDs are stable: a new or split slice takes a new ID; a dropped one keeps its
  number as removed.

Each slice names its basis (decision IDs, not restated rules), dependencies,
repository and base branch, files it writes and what stays untouched,
interfaces it consumes and produces, behavior to keep or change, and
verification as scenarios with exact commands and expected results. It ends
with an empty implementation record. The index lists the slices with
dependencies and write scope in implementation order, states hard ordering
such as deployment order, points to shared conventions, and maps every
decision of the design to a slice or a named non-goal.

Before writing the files, show the breakdown (ID, goal, dependencies, write
scope, order) and adjust granularity and edges with the user. When
the scope of a slice changes later, revise the slice and note the revision in
its record.
