---
name: ichnos
description: >
  Record a decision when the user picks between options, overrides a plan or
  reviewed design, or gives background that changes a conclusion, and when
  the work itself forces a pivot or hits a blocker: what later work must
  honor as an ADR in project docs, the rest in the task's trail. Also use for
  explicit decision-trail requests (留痕 / 决策记录 / 记一下这个决定).
---

# Ichnos — Decision Trail

Record each decision, pivot or blocker in the same turn before the next edit.
Also start or extend the trail on request. Use native logs for routine work.
For cross-session work, write `handoff.md` in the task folder.
Include the current decision, evidence links, open checks and next action.

## Task folder

Keep the trail and evidence under `.scratch/YYYYMMDD-task-name/` at the task repository root. Use the user's timezone.
Use the folder the user named or another workflow opened for this task. Reuse it on resumption. It holds:

- `decision-trail.tsv`, the trail
- Evidence for the rows: saved command output, logs, results and replay scripts
- `decision-trail-review.md` for reviewer flags, if reviewed
- `handoff.md`, when work continues in another session.

Leave the folder unstaged. Commit the trail only when the user wants it in history.

## Rows

| Column | Content |
| --- | --- |
| `timestamp` | ISO 8601 with offset; the helper stamps it. |
| `phase` | The stage or workstream: `plan`, `slice-2`, `review`, `verify`. Reserved: `start` marks run boundaries; `pivot` and `correction` are below. |
| `decision` | What was chosen or done, in one line, in the words you would use with a teammate. |
| `reason` | Why, in plain words. |
| `evidence` | Pointers that resolve: a path relative to the task folder or repository root, or absolute for a file outside both; `file:line`, a commit, a URL. Wrap a path that contains spaces, or a bare file name, in backticks; an unwrapped bare name is checked only when it exists. |
| `result` | The outcome or state: `focused 48/48 green`, `reverted`, `17/17 mutants detected`, `open`, `blocked: <what>`. |

Record decisions that materially change the contract, approach, authorization
or acceptance:

- a consequential choice and why it won. When relevant, include the cost of
  switching each way, what would reopen the choice, or why a limit was accepted.
- a material pivot or revert with the evidence or user decision that caused it
- a blocker or finding that changes the next action or leaves acceptance open
- a completed workstream's decisive verification and remaining gaps.

Group related commands and checks.

Append through the helper. It timestamps rows and keeps each cell on one line.
It rejects unresolved evidence and writes complete rows to prevent interleaved output from parallel writers:

```
node <skill-dir>/scripts/trail.cjs append <decision-trail.tsv> <phase> <decision> <reason> <evidence> <result>
```

Pin mutable evidence to the revision, snapshot or run used. Reuse a receipt
or save the decisive command and output.

Only append to the trail.

- For a revert or replacement design, add a `pivot` row. Name the replaced row. Its evidence still needs verification.
- If the revert removed that evidence, add a `correction` pointing to the commit that retains it.
- For incorrect rows or relocated evidence, use `correction`. Name the original timestamp in the decision.
  The `check` command then skips evidence for that original row.
- Backfill earlier material decisions only with visible evidence. Mark the result `backfilled`.

## Durable project decisions

Record settled business rules, requirement boundaries and design choices that future work must honor. Include the rationale in project docs.
Reuse a requirement or design document that explains the decision.
Otherwise, if repository edits are in scope, write a short ADR with context, decision, rationale and consequences.
Include confirmed edge cases and deliberate exclusions.

Follow the project convention or use `docs/adr/` for the first ADR. Link the record from the trail.
Keep temporary constraints and open choices that affect the task in the trail.

## Runs

A run is one agent conversation, including later turns and compaction.

- Before your first entry in a trail with rows from another run, append a `start` row.
  In its decision, give the timestamp range of rows from other runs.
  In its evidence, identify this run by session ID or agent name.
- Before appending in a later turn, read the last rows. Rows from another run
  since your last row call for a new `start` row. A routine follow-up that adds
  no material decision needs neither a `start` row nor another audit.

## Close the task

When this run added or corrected material rows:

1. **Audit** those rows against what actually happened.
   - Run `node <skill-dir>/scripts/trail.cjs check <decision-trail.tsv>`. It verifies the six columns.
     It checks every evidence path and commit except those in rows superseded by a `correction`.
   - Open the evidence behind each verification claim and confirm it shows what
     the row says.
   - Add missing consequential choices, pivots and gaps.

   Consult this run's transcript only when the receipts leave a material claim
   or decision unresolved. Disclose an unavailable source if it limits acceptance.
2. **Review** when the user or governing workflow requires it. Include the trail in that review. Reuse its findings.
   The trail adds no review stage. Delegation, repeated deliveries or a changed approach alone require no extra reviewer.
   Use a different model only on user request.
3. **Deliver** the result, checks and material limits once. Link the trail when
   it helps the reader. Use a separate `Attention` section only when required
   by the governing workflow or useful for a material unresolved flag.
