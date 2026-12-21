# Plan requirements

## Plan Synthesis

Before you use a transferred plan, verify the [handoff](handoff.md).
If the request ends at a plan, stop there.

State the plan's scope and evidence:

- What changes, including likely files/modules when known
- How the business operations map to responsibilities, flow and state lifetime, preserving input/result dependencies through physical execution choices
- Costs of verification, migration and recovery when material. Estimate effort only on request or when it affects the decision.
- Code examples only when the mechanism is non-obvious

Name the cheapest check that could reverse the choice or reshape the mechanism.
Prototype only if cheaper checks cannot disprove it. State the reversal condition first.

Hand off the decisive scenario, observed result, decision and receipt.
Separate confirmed choices and user corrections from open choices.
For each material obligation, identify its condition, source revision, owner, required effects and forbidden effects.
Distinguish approved requirements from current behavior. Flag conflicts and gaps that could change the plan.

Map each obligation to a check that distinguishes a plausible error from valid alternatives.
Check required relationships and retained rules together. Ignore incidental names and syntax.
Name gaps, dependencies, transition order and recovery steps.

Identify which local checks, integration or rollout steps each missing prerequisite blocks. Continue independent work.

Separate optional work and open decisions from the plan for settled changes.

Before recommending rollback, check data integrity, version compatibility and recovery of writes since cutover.
An old copy cannot establish recovery of later writes. Identify missing recovery evidence.

Lead with the recommendation, acceptance evidence and next check. State shared reasons once.

## Artifact Location

For saved Markdown artifacts, select the first applicable location:

1. The path that the user supplies.
2. The existing workspace documentation area for that artifact type, not the skill name.
3. A new workspace directory: `docs/plans/` for plans, `docs/decisions/` for decision memos or `docs/adr/` for formal ADRs.
4. The environment's designated user-facing output directory.
5. The OS temporary directory. Return the full path and explain why no workspace location was available.

Write to ADRs, issues, memory or canonical project documents only on request or at a supplied path.

Use `YYYY-MM-DD-topic.md` for new plans by default.
Update an existing file only after verifying its topic, date and write scope.
If multiple artifacts must coexist, add `-2` or use `-HHmm` for time-sensitive snapshots.
Do not date canonical files such as `CONTEXT.md`, ADRs or project profiles.

## Plan File Output

When you save a plan, write or update the artifact first.

For a handoff, link the sources for confirmed constraints and the evidence needed to resume.
Use paths or URLs the recipient can resolve.

For a command-based check, verify the full command against the target revision's documentation or code.

- If verified, include all required arguments, prerequisites and inputs the recipient must supply.
- Otherwise, name the source to inspect next. Do not supply a run command.

After saving, report the path, summary and unresolved risks. Respect additional requested or required disclosures.
