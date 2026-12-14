# Implementation slices

Before you use a transferred plan, verify the [handoff](handoff.md).
Preserve the agreed design. If a premise fails, report its effect and isolate the blocked part.
Keep the result in chat unless persistence is authorized.

For an implementation plan, use [plan requirements](plan.md). Identify responsibilities, dependencies, transition order, recovery and acceptance evidence.
If the request ends at a plan, stop there.

## Only for requested slices

For slices, apply the [slice contract](slices.md) and use the [templates](templates.md).
Cover every decision with a slice or an explicit non-goal.

Give each slice a stable ID, evidence basis, repository and exact baseline, dependencies, write scope and preserved interfaces.
Specify executable checks, expected outcomes and an empty implementation record.
Include paths and content digests for uncommitted inputs. Without Git, use a reproducible content inventory.

Present the order and boundaries before saving.
Unsaved IDs apply only in the current conversation. Splitting a plan does not authorize implementation.
