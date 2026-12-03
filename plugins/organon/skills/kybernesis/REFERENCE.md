# Kybernesis Reference

## After-action review

For each episode, answer from session evidence:

1. **Intended** — the request, later clarifications, and standing rules that
   applied (global, skill, project).
2. **Happened** — what the agent did and delivered, the time it took, tool
   failures, edits and redirections.
3. **Why the gap** — the cause class, the instructions in context at that
   moment, and the evidence pointers. A gap can be on either side.
4. **Keep / change** — what worked and should be preserved, and what should
   change. Episodes without a gap still answer "keep".

Write causes as a missing guardrail, context or tool ("the footprint rule did
not cover documents others wrote"), not as fault ("the model was careless",
"the user was vague").

## Dimensions

| Dimension | Ask | Typical signals |
|---|---|---|
| Working loop | Which stages does the user run in every task, who drives each transition, what does each stage hand to the next, and why does work return to an earlier stage? | the same prompt opening a stage in task after task, a stage whose artifact the next stage never reads, returns from implementation to research or design |
| Intent | Did the agent answer and build what was asked, at the asked scope? | redirects, "我说的是", restated questions, answers to a different question |
| Boundaries | Did it stay inside what it was allowed to change, and ask at the edge? | edits outside the request, others' work changed, merges or commits nobody asked for |
| Efficiency | Where did time go that bought nothing? | long agent turns, repeated failing commands, re-reading, retries on an unchanged premise, ceremony around routine steps |
| Verification | Did claims of done rest on evidence at the right target? | done without a run, sampled checks reported as full, the user finding the defect |
| Delivery | Did usable results reach the user when ready? | finished work held behind unrelated steps, long silence before a result |
| Delegation and ambition | Was the task sized for the agent: too small to be worth it, too large to verify, or stopped short? | many tiny confirmations, half-finished work, overbuilt designs |
| Rule-system health | Did instructions help, conflict, or cost more than they saved? | a rule in context and bypassed, two rules pulling apart, a rule never bearing on any episode, instruction overhead per task |
| The person's side | What in the requests or workflow made the gap likely? | ambiguous names, constraints given late, approvals that read broader than meant |

## Cause classes

| Class | Meaning |
|---|---|
| `not-loaded` | The covering instruction was not in context: skill not invoked, stale cache, instruction not yet written. |
| `framing` | The instruction was in context, but the agent judged the action inside its boundary: a previous task's convention, a short approval read broadly, a git or follow-up turn treated as outside the work. |
| `coverage` | The wording does not reach the case: another artifact type, ownership or phase. |
| `conflict` | Two instructions or two of the user's constraints conflict, and the agent chose without asking. |
| `execution` | An instruction plainly applied and was skipped. |
| `misread` | The agent answered or did something other than what was asked, with no boundary involved. |
| `request` | The request or its timing left the intent open in a way a reasonable reader could take either way. |
| `environment` | Tooling, network, permissions or platform behaviour caused the gap. |
| `overhead` | Instructions or workflow steps cost more than the risk they removed. |
| `other` | None of the above; explain. |

## Carriers

Cheapest first. Choose the first one that would have been in context at the
moment of the episode and is strong enough for its impact.

| Carrier | Reach | Use when |
|---|---|---|
| No change | — | The counterfactual says it will not repeat, or a single low-impact episode: note it and recheck next review. |
| Project docs or instructions | One project | The lesson is a fact of that project. |
| Skill | When the skill is invoked | The episode happened with the skill loaded and its wording or ordering let it through; or a recurring stage has no skill and the agent reinvents its artifact each time, which calls for a new skill. |
| Workflow | When the user starts it | The user drives the same stage transitions by hand in task after task: chain them in a command, a skill that hands one stage's artifact to the next, or a scheduled run, keeping the user's decision points. |
| Global rules | Every turn, every runtime that loads them | The episode happened in a turn no skill covers, or the boundary applies to all work. |
| Mechanical check | Enforced by a test, lint, hook, gate or permission | The same class recurred after a wording change, the impact is severe, or the work runs unattended. |

For `not-loaded`, fix the carrier's reach first: trigger wording, cache refresh,
or a move into an always-loaded file. For `framing`, prefer making the boundary
visible before acting (stated in the reply) over adding prohibitions. For
`overhead`, propose removing or narrowing the step.

## Ledger

`ledger.md` in the ledger directory holds one row per lesson:

| Field | Content |
|---|---|
| `id` | `L-YYYYMMDD-n`, stable across reviews |
| `lesson` | One line, in the user's language |
| `carrier` | Carrier class and location (file and section, or hook name) |
| `status` | `proposed` → `accepted` → `applied` → `held` / `recurred` → `retired` (or `rejected`) |
| `evidence` | Episode pointers (`session-file:line`) from the reviews that support it |
| `retire_when` | The condition under which the lesson is no longer needed |
| `verdicts` | Dated verdicts from each review, with exposure counts |

Update `status` to `accepted` or `applied` only from the user's decision or an
observed change in the carrier. A recurred lesson names its escalation in the
next proposal.

## Episode brief

Give each read-only subagent:

```
Read-only review; edit nothing. Reply in <user language>.
Instructions in question: <file paths and exact sentences, with the commit or date they took effect>.
Episodes (local time): <time, runtime, the user's words that open the episode>.
Sessions: <transcript paths>. Locate each episode by its opening message, then read
forward to its end and back to the original request. Files are large: locate with
search, read windows with `node <skill-dir>/scripts/show.cjs <file>:<line>`, and put
any other helper scripts in <scratch path>.
For each episode answer:
1. Intended: the request (short, verbatim), clarifications, and standing rules that applied.
2. Happened: actions, deliverables, time, tool failures, edits, redirections.
3. Why the gap: cause class (not-loaded / framing / coverage / conflict / execution /
   misread / request / environment / overhead / other), whether the covering
   instruction was in context then, and file:line evidence.
4. Keep / change: what worked; the single change most likely to have prevented the gap, or none.
Then the patterns across episodes. Mark inference as inference; describe causes
as missing guardrails, context or tools, not blame.
```

## Report skeleton

```
# Session review YYYY-MM-DD (window N days[, project])

## Summary
Sessions, typed messages, episodes reviewed, per runtime; excluded sessions.

## Working loop
The recurring stages and how tasks moved through them: | stage | how it starts |
artifact handed on | time and redirects |, then transitions the user drives by
hand, returns to earlier stages and their causes, and stages skipped.

## What went well
Patterns worth keeping, with episodes.

## Episodes
| time | runtime | project | intended → happened | dimension | cause | evidence |

## Earlier lessons
| lesson or change | verdict | exposure | evidence |

## Proposals
For each: episodes, counterfactual, carrier and location, change (replacing
which sentence, or deletion), cost, replay, retire_when, escalation.

## Left alone
Episodes without a proposal and why.

## Limits
Encrypted reasoning, unreadable or deleted sessions, language-bound hints,
small exposure behind "held", anything the review could not see.
```
