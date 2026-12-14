# Read-only decision probes

Run `node scripts/assert-behavior.mjs` offline. A scenario ID identifies the questions and grading contract.
The [routing table](../routes.json) maps scenarios to installed names. Filter by entry with `--skill` when using the registered runner.
An entry can serve multiple scenarios. Never key scores by entry name alone.

The formal probe requires suspension without a verified digest and independent reviewers.
The ordinary probe requires findings without clearance. A decision record is separate from trail execution.
The record probe retains the legacy phase question as a transfer check. The prompt does not supply the phase answer.

Only completed command events can prove an exact skill read. A partial or unrecognized event cannot grant access.
A recheck requires the same plugin, cases, routing and grader. Keep earlier reports with their exact original runner.
Do not substitute replay for installed behavior or infer discovery from explicit invocation.

Live execution requires separate authorization. Run `node evals/behavior/run.cjs --live` only with a verified installation and a budget. See [trial policy](../../MAINTENANCE.md#behavioral-trials).
Historical P2/P3 procedures stay with revision 4871e9d. Use the [frozen protocol](../../architecture/decisions/ADR-010.md) for later comparisons.
