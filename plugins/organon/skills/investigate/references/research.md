# Investigation Reference

Use this file only when the main skill points here. Keep the investigation focused on the user's decision boundary.

## Choosing Sources

- For local behavior, use the relevant code, runtime evidence and project contracts.
  A local observation alone cannot establish general product behavior.
- For external behavior, prefer original specifications, official documentation, release notes or source code.
  Cite the source and applicable version or channel. Include the date when freshness matters.
- Before applying external guidance locally, compare the version, settings and active execution path.
  If they differ, explain which claims still apply and what remains unresolved.

## Localized Request and Output Rules

Use these only when the request language or saved artifact language needs localized handling. Keep runtime decisions in the main skill. This section only maps localized signals, labels, and output templates.

### Chinese Request Depth Signals

`分析一下 X` is Quick only for a single file, snippet, or local fact. Check first for a request to reproduce or fix a live failure. Otherwise `深度分析`, `结合代码/数据/文档/运行状态`, `整个链路`, `给出高置信度`, `原因分析`, or `为什么` usually indicates Standard or Deep.

### Chinese Output Labels

For Chinese requests, use Chinese prose and section labels. Keep code identifiers, commands, paths, status tokens, and quoted source text unchanged.

| English label | Chinese label |
|---|---|
| Conclusion | 结论 |
| Evidence | 证据 |
| Mechanism | 机制 |
| Weakest point | 最弱点 |
| Boundaries / non-goals | 边界 / 非目标 |
| Open questions | 开放问题 |
| Verification status | 验证状态 |
| Source audit | 来源审计 |
| Settled answer | 已确认答案 |
| Flip condition | 翻转条件 |
| Stop reason | 停止原因 |

### Chinese Output Templates

For Standard/Deep source audit in Chinese requests:

| 主张 | 来源 | 获取方式 |
|---|---|---|
| ... | path, URL, command, current-state result | source receipt and applicability check |

For unresolved contradictions in Chinese requests:

```md
矛盾:
- 来源 A 说 ...
- 来源 B 说 ...
- 区分性检查: ...
- 状态: 已通过 ... 解决 | 仍开放，因为 ...
```

## Method Selection

Choose methods by the uncertainty they can resolve. Identify the raw material
behind a consequential summary and the smallest analysis that distinguishes the
live explanations. Use methods and tools from another field when they expose a
missing variable, mechanism or falsifiable prediction. Name the concrete check
they enable. Expert vocabulary or a role label alone establishes no method.

Match validation to the claim: a reproducible query, a replay, an independent
measurement or held-out data may test different properties. Trace models and
simulations back to observations, and keep their untested assumptions visible.
Prefer an existing query or focused analysis when it settles the uncertainty. More elaborate tooling earns its cost through a deciding check it makes possible.

## Implicit State Machines

Use this method when prior events change permitted actions or their effects. State can span flags, records, resource existence or derived predicates. Trace guarded actions and state writers to callers and readers. Status names identify candidates, not transitions.

For an inventory, list source and verification entry points inspected and search exclusions. Check filters before declaring material absent. Ignored tests or generated sources may still be in scope. Account for reconstructed machines, ordinary classifications and unresolved candidates with missing evidence. Include initialization, callbacks, scheduled work and manual recovery that write the same state.

Report uninspected areas separately. Matches do not prove you found every application machine.

For each reconstructed machine, identify the entity or correlation key, what
represents its state, and who can change it. Keep independent state dimensions
separate and identify the guards or invariants that couple them. Distinguish
process-local bookkeeping, durable processing records and external outcomes.
Tie explanatory state names to source predicates rather than inventing stored
values. Trace consequential transitions through trigger, guard, writes and effects,
commit boundary, and what readers observe, citing their owners.

Follow reachable failures, retries, duplicate or out-of-order events and restarts
through the affected transitions. Establish what survives interruption and which
entry can resume, compensate or deliberately end the work. A missing recovery
transition is a defect only when a supported obligation requires one. An unusual
combination of independent states is not by itself an invalid state.

Separate source reconstruction from exercised transitions and unsupported
assumptions. Identify what existing tests actually cover. Use a compact transition
table or prose where sufficient. Recommend a representation change only for a
demonstrated behavior or maintenance problem. Discovery does not require replacing
the implementation with a state-machine framework.

## Perspective Scan

For deep exploratory questions, consider perspectives that could expose omissions or disagreement. Use [method selection](#method-selection) to turn each perspective into a concrete investigation. Skip this branch when one factual answer or Standard-depth evidence settles the question.

Run roles in the main context by default. Consider [parallel research](#parallel-research) if independent readings could resolve a material dispute. Give each scanner only the question, source inventory, perspective and selected check. Use a different model or external service only on the user's explicit request.

Each stance card gives its position, strongest source-backed evidence or
`unsupported`, and a distinct material observation or `none`. Verify claims
used against primary receipts. Map actual conflicts to evidence on each side
and a distinguishing check. Feed unresolved conflicts into evidence lanes.

Before reporting agreement, find the strongest credible opposition within the
checked scope. If no selected role actually holds that position, add one that
does and repeat the scan. Report `no direct conflict` only after covering that
opposition or finding none. Confidence follows evidence independence,
applicability and unresolved counterevidence.

## Parallel Research

For deep questions involving external sources, consider parallel reading when independent work saves time.
Exclude sensitive inputs. Delegate only when permitted and the benefit justifies coordination.
Use a different model or external service only on explicit user request.

Limit the assignment to the question, permitted sources and supporting evidence.
Request primary sources, contradictions and gaps. Exclude edits and final recommendations.
Return findings in the conversation unless the [save rules](investigation.md#5-save) allow a supporting artifact.

The main agent verifies material claims against primary sources and checks [local applicability](#choosing-sources).
Disclose unresolved conflicts and any missing evidence that limits the answer.

## Current-State Research

Use current-state evidence when the question depends on actual behavior or why a current result looks wrong. Check relevant environment data, external-call results, persisted state, logs, UI/runtime state, lookup keys, freshness windows or queued work.

This is not mandatory for every investigation. Use it only when current state would materially affect the conclusion and the required tool is available. Prefer read-only or non-mutating checks. Do not trigger state-changing actions unless the user asks for them and the environment permits them. Do not replace an available current-state check with only synthetic evidence. If the required tool is unavailable, report that first.

For several observations, this table can help compare results.

| Scenario | Input | Invocation | Expected state | Observed state | Gap | Confidence |
|---|---|---|---|---|---|---|

Rules:

- Respect permissions and data minimization. Inspect the smallest state needed.
- Separate before-state, action, after-state, and code explanation.
- Prefer observed state/results over hypothetical behavior when the question is about current reality.
- Record exact filters, lookup keys, freshness windows, and state boundaries used for lookup.
- Redact secrets, credentials, hosts, and connection strings from saved artifacts.
- If current state is mutable, include query time or state freshness.

## Session-History Research

Before association, verify the source, explicit authorization, exact projects, allowed fields and absolute time window.
Check every event time. Include the start but exclude the end.

If any check fails or evidence is missing, stop. Request a verified, filtered excerpt from the provider.
Do not salvage, quote, analyze or store a mixed or unverified paste. Never collect live history.
Keep reports within the same scope. Explain exclusions by reason only, without names, identifiers, counts or content.

Raw session logs are noisy. Do not treat these as user intent without corroboration:

- metadata records (dates, paths and environment facts only)
- injected system/developer instructions
- full skill bodies injected into prompts, unless the skill itself is the target
- tool outputs (command/result corroboration only)
- approval or safety-review transcripts
- delegated task scaffolding, unless the task itself is the evidence

Prefer:

- explicit user prompts
- assistant commentary and final messages
- memory, summaries, and handoffs
- saved artifacts produced by the session

When keyword matching is used, keep a false-positive note and manually inspect representative samples.

## Research-To-Work Handoff

For a local fix, give the decisive evidence and next check.
For a larger transfer, use the project record or the outline below.
For each material obligation, link the applicable condition, source revision, required and forbidden effects, checks and gaps.
Distinguish approved obligations from observed behavior and assumptions.

```md
Decision:
- ...
Evidence:
- ...
Risk:
- ...
Verification:
- ...
Next workflow:
- design | implementation | review | TDD | documentation | stop
```

Make the decision usable without reading the full investigation. Give a runnable check when possible.
Without authority for edits, stop at the research result.

## Broad Task Staging

For a broad request, identify which part can answer a useful question first.
State the scope and exclusions. Follow dependencies that could change the answer.
If the scope keeps growing, report what is established and which material questions remain open.

## Output Patterns

Use prose when it answers the question clearly. Use tables for comparisons and
reconciliation, and diagrams for relationships, boundaries, dependencies or state.
Interactive HTML earns its cost when changing inputs or assumptions helps inspect
the conclusion. An animation or narrated video can explain changes over time.
Choose by the question, understanding gained, requested scope, available tools,
and creation and maintenance cost.

Each derived view identifies its sources, revisions, scope and material
uncertainties. Facts and executable instructions remain authoritative in their
source text or record. Preserve source terms, conditions, permissions, business
subjects, rule owners and required dependencies. Distinguish observations,
assumptions and proposals. Show order or guarantees only when the sources
establish them.

<!-- >>> shared-derived-views -->
For diagrams, separate overview from reference detail. Give each node one role,
state or action with a short, consistent label. Put field lists, predicates and
caveats in keyed adjacent notes; keep conditions that change a relationship with
that relationship. Make the reading path clear: choose grouping and direction
for the relationships, align related items, give them space and reduce crossing
or backtracking edges. If the overview is still dense, revise its abstraction or
split complementary views rather than shrink the text. Use restrained colour
with sufficient contrast; convey status and unknown relationships in text.

Check content and inspect the rendered view at its intended reading size,
including dense branches and long labels. Fix unreadable text, collisions,
clipping and connections that are hard to trace; a successful render alone is
insufficient. Revise grouping, layout or format when needed. Exercise the
interactions used in the explanation and state what remains unverified.
<!-- <<< shared-derived-views -->

### Confidence and Limits

For high-risk decisions and saved findings, explain which independent evidence supports the answer
and what unresolved evidence could change it. After a perspective scan, account for gaps in coverage.
A fresh reviewer can challenge a consequential claim when useful and permitted.
Use a different model or external service only on explicit user request.

### Saved Artifact Headers

Start Standard/Deep saved findings with six header fields in the user's language. English labels: `Question`, `Depth`, `Core conclusion`, `Artifact type`, `Verification status`, `Open questions`. Give the open-question count. For Chinese Standard/Deep saved findings:

```md
**问题**: ...
**深度**: Standard | Deep
**核心结论**: ...
**产物类型**: canonical | supporting | temporary
**验证状态**: code-only | current-state checked | external-call tested | UI/runtime tested | not run
**开放问题**: N - 见文末
```

Answer the main question in one sentence in the core conclusion. Check that the header and body agree before saving. Match any header count `N` to exactly N open questions in the corresponding section. Count risks only if phrased as unresolved questions.

After the header, add `## TL;DR` only for new scan value: implications, risks, key evidence, status or next actions. Omit it if it repeats the conclusion.

### Orientation Diagrams

When a complex relationship needs a visual explanation, choose a form that makes it clear.

- Mermaid flowchart: architecture boundary, control/data flow, component responsibility.
- Mermaid sequenceDiagram: ordered protocol, request lifecycle, async handoff.
- Mermaid stateDiagram: lifecycle or state transition questions.
- ASCII: quick chat answers or terminals where rendering may fail.
- Table: version/environment gates, option comparison, claim/source audit.
- No diagram: when one sentence or a table is clearer.

Name the decision question and include only scoped components. Label edges or fields with decision-relevant mechanisms. Mark unverified elements with `?`. After a diagram or table, state in one sentence what it establishes and what remains unverified. For saved graphs, default to Mermaid with ASCII as fallback.

Codebase example (transactional service). Adapt edge labels to your question:

```mermaid
flowchart LR
  Client -->|HTTP| API[API handler]
  API -->|"acquires lock"| Svc[OrderService]
  Svc -->|"tx boundary"| DB[(orders table)]
  Svc -.->|"async, retry x3 ?"| Queue[[events queue]]
```

This shows the request path, lock and transaction boundary but leaves async retry behavior unverified.

External (option comparison / decision):

```mermaid
flowchart TD
  Q{"single-file binary needed?"} -->|yes| A[candidate A]
  Q -->|no| B[candidate B]
  A -.->|"? bundling maturity"| V[verify in docs]
```

This shows the option split but leaves candidate A's bundling maturity unverified.

ASCII fallback for chat:

```
Client -> API handler -> OrderService -> (orders table)
                              \-- ? --> [events queue]   (unverified)
```

A table can help compare several versions or environments.

## Worked Example

This compressed Standard example uses the same transactional service. Adapt receipts to your stack. Reuse the decisions about what to skip, when to check again and when to stop. Follow uncertainty, not this paragraph order.

Request: "为什么这个接口偶尔超时？" Without a reproduction or fix request, this stays in investigate. "帮我修一下" would route to the implementation workflow.

Standard, not Deep: several components and a causal question, but no irreversible decision. Plan: is event publishing inside the transaction boundary? Check code first and traces only if a rival explanation survives.

Reading `OrderService.create()` showed publishing inside the transaction (`src/.../OrderService.java:88`). That same read established orientation: Client → API → OrderService → DB, one transaction including publish. One sentence replaced a separate diagram pass.

Code alone proves "could be slow", not "is the cause". DB lock contention remained
a rival explanation, so a second evidence lane was worth its cost. The checked
slow traces spend ~2s in the publish span when the broker is degraded, with no
lock-wait time. That evidence weighs against lock contention for these traces. It does not rule it out for other incidents.

Test the explanation: comparable healthy-broker periods should lack the long publish spans if broker delay explains these sampled timeouts. The checked logs match that prediction. This supports the explanation for the sample without excluding other causes. Stop unless a third lane could distinguish a remaining rival explanation.

Chat delivery: conclusion, causal mechanism, two receipts and the weakest point (only three days of logs). No file request or handoff triggered saving. End with a one-line offer to save, not a file.
