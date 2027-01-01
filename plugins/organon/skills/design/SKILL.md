---
name: design
description: >
  Resolve open choices from first principles, including architecture and system design. Use for 第一性原理, 最佳方案, 选型, 选哪个, 哪个更好, 该设多少, 要不要做, 架构设计, 系统设计 or A 还是 B. Record settled decisions or prepare implementation plans for 记一下这个决定, 留痕, 写 ADR or 实施计划.
---

# Design

Identify the deliverable and the baseline in force. Preserve what was decided, within its scope and conditions.
Give independent designers the original goal, constraints, requested revision and any assigned mechanism family.
Assign critique or revision of existing work only if requested.
Respect order, dependencies and authority for each part. A recommendation grants no execution authority.
A file request authorizes only that file under project rules. Keep other drafts in chat unless saving is authorized.

For a transfer, verify the [handoff](references/handoff.md) before any write.
Use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md` for a requested handoff file.

Explain a choice when asked. A question grants no edit permission. Act on explicit changes within scope.
On revision, separate the problem raised from the remedy suggested. A prior draft alone cannot settle a choice.
When requirements or premises change, update only dependent choices. Explain why and preserve the rest in the requested form.

- For a requested task trail, use [the trail tool](references/record-only.md#task-trail).
- To document a settled choice, [record the decision](references/record-only.md).
- To prepare an [implementation plan](references/plan.md#plan-synthesis), preserve the agreed design.

Reserve option analysis and system design for open choices.

## Map impact before designing a change

For open designs that change an existing system, complete this phase before you draft options.
For shared data or work across components, read [System Model](references/reasoning.md#system-model) before assigning responsibilities.

1. **Inventory resources.** Trace the requested operation from discovery through execution.
   List the resources that determine its observable results. Include read-only lookups, membership filters and identifier mappings.
2. **Locate access points.** Search authorized repositories by the underlying table, view, key, topic or interface before filtering by feature.
   Separate writers from readers. A writer or query definition alone does not establish who consumes the result.
3. **Trace consumers separately.** Start a new search from each reader symbol across modules.
   For mapped queries, search for both the access interface and its methods. Other methods can expose the same data.
   Follow callers to each business entry point. Inspect the caller that chooses the data source and read both branches.
   What condition selects this reader? What replaces it otherwise? Where does the result affect observable behavior?
4. **Report the impact map.** Before proposing options, report the search scope and resources in a progress update when available.
   For each shared resource, list writers separately. Give each distinct consumer path its own line.
   Cite the entry point, source selection condition, read method and observable result.
   If updates are unavailable, include the map in the requested deliverable.

Reconcile the map with the inventory. Mark missing paths and unsupported consumer names as unverified.
For each gap, state the decisive check and keep affected choices conditional.

## Derive from first principles

Use the user's language and requested depth and format. For ambiguous Chinese requests, check [language examples](references/localization.md).
Verify mechanical changes locally. For one feature, check the caller, success and refusal.
For a local choice with known effects, give the recommendation and decisive reason.

Expand only questions that could change the decision or its acceptance checks.

### Independent alternative

For complex designs, could a simpler option avoid a costly commitment such as new storage, coordination, migration or recovery work?
If so and delegation is permitted, the lead launches one read-only subagent before drafting options.
Use a [fresh context](references/reasoning.md#independent-context). Pass the task, binding decisions, limits, allowed evidence and acceptance criteria. Withhold the lead's preferences and drafts.
Ask it to work alone and propose the lowest total cost design, covering success, recovery, operator effort, evidence and gaps.
Develop the lead's proposal independently in parallel. Verify the returned evidence and explain what changed the choice.
Handle routine choices directly. If the independent check is needed but unavailable, compare locally and disclose the limitation.

### Choose the design

1. **Establish the gap.** What must change for whom, what must stay true, and who recovers on failure?
   Trace a reachable case to the first unmet requirement. For new work, start from a required outcome.
   Honor binding decisions and contracts. Check which inherited limits still apply.
   Distinguish assumptions from requirements. Keep uncertain choices conditional and give the deciding check.
2. **Build a baseline first.** Use only existing capabilities, essential new logic and feasible operating procedures. Consider removal or no change.
   Trace success, failure and recovery end to end. Who acts on what evidence, at what cost? Flag unconfirmed duties.
   Compare the strongest alternatives on the same cases. Show why the simpler one works or a reachable case that defeats it.
3. **Justify additions.** Which unmet obligation or demonstrated cost warrants each addition?
   Try removing it. Can the owner reconstruct the needed fact in time? Can removing the cause avoid extra coordination or recovery?
   Compare migration and upkeep under equal obligations. Keep only justified parts of each proposal. Label extra guarantees.
   Update the impact map for new dependencies. Keep unaffected consumers as regression cases.
   For disputed constraints, coupled choices, independent proposals, formal frameworks or decision costs, use [comparison rules](references/choice.md).
4. **Challenge the choice.** Check missing or repeated effects, including [failure and recovery](#connect-structure-and-operation).
   Compare a concrete case per consumer before and after. For source switches, vary only the selection condition and give both sources and results.
   Run the smallest check that could disprove the deciding premise. Revise all affected choices and the summary if it fails.
   Stop expanding once the simplest viable option meets all obligations at acceptable total cost.
5. **Explain the decision.** Give the deciding evidence, scope and guarantees at each stage.
   Include each shared reader path, its regression case and what preserves its behavior.
   For comparisons, include the closest alternative, main failure mode and next check.

## Connect structure and operation

For high-risk effects, also specify independent checks of invariants, failure and safe recovery.

Distinguish the actor from each party whose rights or obligations change.
Compare their duties after success, failure and replay. Trace the evidence the next owner needs before reusing a mechanism.
If evidence conflicts, expose the choice.

For external effects, separate permission to start a call from permission to record its result.
Check competing calls, lost replies and invalid responses that look like progress. Apply the [recovery checks](references/guarantees.md#recovery).
If evidence cannot distinguish the histories, name the missing guarantee and the reconciliation owner.

For architecture, test ownership, dependency direction and [change isolation](references/architecture.md#structural-decisions).
For system design, trace an operation through [interfaces, storage, capacity, trust and recovery](references/system-design.md#design-questions).
For both, use the same operation and failure. Resolve gaps or narrow the promised result.

For deadlines, uncertain outcomes or retries, apply the [guarantee checks](references/guarantees.md).
For a decision set, preserve [decision IDs and dependencies](references/reasoning.md#decision-synthesis).

For an open choice followed by a requested ADR, use the [record format](references/decision.md).
For consequential choices, state the risks and what would reverse the decision.
