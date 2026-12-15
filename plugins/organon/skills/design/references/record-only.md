# Record a decision

For a handoff, verify [the source and authority](handoff.md) before writing.

Use the [ADR format](decision.md) for the requested decision.
Preserve the chosen mechanism and the evidence for it. Do not reopen settled choices to fill missing rationale.
Distinguish a proposal, approval and effective adoption.
Keep plan IDs separate from the project register. Follow project numbering only when authorized to persist the record.

Prefer the existing authoritative document. Keep a draft in chat unless saving is authorized.
A temporary pivot, blocker or handoff does not by itself warrant an ADR.
For a supplied proposal, retain Proposed status unless approval is verified.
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
