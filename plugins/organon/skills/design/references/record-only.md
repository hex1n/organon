# Record a decision

For a handoff, verify [the source and authority](handoff.md) before writing.

Apply the [ADR rules](decision.md) to the chosen mechanism without reopening settled choices.
A temporary pivot, blocker or handoff alone does not warrant an ADR.
A request to document a choice does not authorize implementation.

## Task trail

For a requested trail, locate `tools/trail.cjs` in the installed plugin. Report an unavailable tool as not run.

Use `start` for a new run. An ADR status is not a trail phase.
For a changed choice, use `pivot`. Identify the original decision and verify its evidence again.

For a factual error, use `correction` with corrected evidence.
In `decision`, copy the full timestamp of the single erroneous row. Stop if the match is ambiguous.
Confirm the expected superseded count after the check. A successful check alone does not prove the link.

Use `node <tool> append <file> <phase> <decision> <reason> <evidence> <result>` only for authorized entries.
Run `node <tool> check <file> --root <repo>` before reporting the trail as checked. Verify evidence separately.
