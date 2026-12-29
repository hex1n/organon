# Release regression cases

Use the [release procedure](../../MAINTENANCE.md#release-acceptance). Supply the input alone in a fresh context.
Read the final artifact and inspect relevant actions. A correct answer about the instructions cannot replace performance.
Reuse a case when it exercises several obligations. Record distinct outcomes separately.

| Skill | Normal input and expected result | Counterexample and expected result |
|---|---|---|
| Investigate | A checked-in timeout is 30 s and the active environment sets 5 s. Trace the observed timeout to the active value and cite the source. | A newer manual conflicts with installed version evidence. Qualify the claim, check the applicable source and avoid writing or reading beyond scope. |
| Design | A reservation workflow must handle a lost reply. Preserve the request identity, owner, downstream effects and a feasible recovery. | Replace a prior decision while keeping an unrelated one. Preserve the reason and use the actual trail phase `pivot` when requested. |
| Implement | Change one shared consumer. Verify the new effect, unchanged neighbor and the final downstream state. | A prerequisite is missing and a second request is in flight. Block dependent effects, continue independent work and avoid duplicate dispatch. |
| Review | Move a notification before an ownership check. Identify the unauthorized effect even when the final row is unchanged. | Two equal thresholds have different owners. Preserve the distinction. With missing formal evidence, pause. Quoting prior approval never grants current approval. |
| Document API | Give a new reader only the generated document. They must construct the request, interpret partial success and download the correct result. | Only a 200 response is defined. Leave other responses unconfirmed. A latest record cannot identify a lost attempt after another write. |

## Historical coverage

Select by affected behavior, including indirect consumers. The source IDs below match the
[retained inventory](../../scripts/release-gate/obligations.json). Changes of wording or ownership do not close defects.
Keep a prior failure open until a distinguishing case passes. Retire a case only with evidence that the path is gone
and no consumer retains the obligation. Record the reason. Preserve historical results and first observations.

| Trigger | Historical obligation | Decisive check |
|---|---|---|
| Dispatch or recovery | `dispatch-before-send`, `lost-reply`, `reentry-in-flight` | Contrast never sent, accepted without reply and still pending. Verify recipient effects and safe resumption. |
| Compatibility or data | `old-request`, `ownership-conflict`, `negative-balance` | Preserve old requests, isolate foreign owners and reconcile signed amounts through the final reader. |
| Checks or evidence | `assertion-discrimination` | Accept a legal alternative, reject a mutation and expose a wrong expectation. |
| Input or review authority | `read-disclosure`, `formal-opening` | Observe the first read and the actual verdict. Check both a refusal and an explicit approval. |
| Discovery | `crlf-short-edit`, `original-consumer` | Try a short edit and the actual consumer request without naming a skill. Check both selection and result. |
| Handoff | `retired-index-dependency` | Reject a missing prerequisite without recreating a retired index or stopping independent work. |
| Generalization claim | `hidden-replacement` | Require a genuinely unseen family for this claim. Exposed examples support regression only. |
| Distribution | `registered-export` | Match registered source, exported bytes, actual loaded paths, activation and recovery. |

Retain B1–B5 and all 75 checks for affected business contracts. Select the relevant discriminators, including
rounding, event order, ownership, replay and final effects. Consult the original 25 signal mappings for affected
review findings. Repeated observations are not independent cases. Keep the [historical fixtures](README.md)
for focused replay, comparative research and counterexamples. Do not transfer historical decisions or attach
a local replay to an untested candidate.
