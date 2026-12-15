# Split a settled design

Start from a settled design. If a choice remains open, isolate the affected slice and identify the missing decision.
Another session or runtime must be able to implement each slice without this conversation.
Order slices by dependency. Give each an independent check and an empty record for the implementer.
Implementation is separate work.

## Write the slice set

When authorized to save, write to the task folder `.scratch/YYYYMMDD-<topic>/`: an index `slices.md`
and one file per slice under `slices/`, named `NN-<short-name>.md`. A project
convention or a path the user names takes precedence. Use the
[templates](templates.md#templates).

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
Map every decision to a slice or explicit non-goal.

Within each decision, trace each applicable obligation to its responsible slice and observable check.
Check forbidden effects separately. A decision ID alone cannot show coverage.
If the source is unavailable, flag the gap for the affected slice.

Before writing the files, show the breakdown (ID, goal, dependencies, write
scope, order) and adjust granularity and edges with the user. When
the scope of a slice changes later, revise the slice and note the revision in
its record.
