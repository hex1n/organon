# Plan requirements

## Plan Synthesis

Before you use a transferred plan, verify the [handoff](handoff.md).
If the request ends at a plan, stop there.

State the plan's scope and evidence:

- What changes, including likely files/modules when known
- How the business operations map to responsibilities, flow and state lifetime, preserving input/result dependencies through physical execution choices
- Effort estimates only when requested or decision-relevant, tied to identifiable work and explicit assumptions
- Code examples only when the mechanism is non-obvious

Name the cheapest check that could overturn the choice or reshape the mechanism.
Prototype only if cheaper checks cannot falsify it.
State the reversal condition before prototyping.

Hand off the decisive scenario, observed result, decision and receipt.
Separate confirmed choices and user corrections from open choices.
For each material obligation, identify its condition, source revision, owner, required effects and forbidden effects.
Distinguish approved requirements from current behavior. Flag conflicts and gaps that could change the plan.

Link each obligation to a check that distinguishes a plausible error from valid alternatives.
Include interactions with retained rules. Identify what remains unverified.
Check required relationships, not incidental names or syntax.
Identify dependencies, transition order and recovery steps.

For a bounded choice, summarize changed responsibilities, dependencies, transition and acceptance.
Include relevant verification, migration and recovery costs in estimates.
Separate optional work from required scope.

If the old data cannot support a safe rollback, identify the missing recovery evidence.
Do not assume that an old copy contains later writes.

Lead with the recommendation, acceptance evidence and next check.
Put analysis after that content. State each piece of reasoning once.

## Artifact Location

For saved Markdown artifacts, select the first applicable location:

1. The path that the user supplies.
2. The existing workspace documentation area for that artifact type, not the skill name.
3. A new workspace directory: `docs/plans/` for plans, `docs/decisions/` for decision memos or `docs/adr/` for formal ADRs.
4. The environment's designated user-facing output directory.
5. The OS temporary directory. Return the full path and explain why no workspace location was available.

Write to ADRs, issues, memory or canonical project documents only on request or at a supplied path.

Use `YYYY-MM-DD-topic.md` for new plans by default.
Update the same file for the same topic and date.
If multiple artifacts must coexist, add `-2` or use `-HHmm` for time-sensitive snapshots.
Do not date canonical files such as `CONTEXT.md`, ADRs or project profiles.

## Plan File Output

When you save a plan, write or update the artifact first.
Start with the decision, acceptance evidence and next check. Put supporting analysis after them.

For a handoff, link the sources for confirmed constraints and the evidence needed to resume.
Use paths or URLs the recipient can resolve.

For a command-based check, verify the full command against the target revision's documentation or code.

- If verified, include all required arguments, prerequisites and inputs the recipient must supply.
- Otherwise, name the source to inspect next. Do not supply a run command.

After you save the plan, give only the summary, path and unresolved risks in chat.
