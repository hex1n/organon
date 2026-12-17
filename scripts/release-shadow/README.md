# Release shadow — not a release gate

[Proposed contract](../../architecture/release-acceptance-v2.md). No dispatch, installation, promotion or registry changes.
The CLI reads two **commits**, not the worktree. First freeze every intended input, including new files.
Use a full local commit ID. The default assumes no approved capability baseline.

```sh
node scripts/release-shadow/plan.cjs 98e5b01ef336243c7ca469e8e39b91653eedd6c7
node scripts/release-shadow/controls.mjs
```

The example has the tree of 0fb14ed. Record the actual release revision separately.
The CLI prints paths, modes, content IDs, policy reasons and a pin. Success means the inventory was generated.
The catalog tuples are owner, minimum consequence, obligation, required observation and counterexample.
G0 always protects eight sentinels, offline identity and isolation. G1 adds affected obligations.
G2 expands the inventory; it does not select a fixed number of trials. R is never scheduled.

Only a trusted caller can use the advisory JS APIs. It must independently establish a baseline, review semantic
changes and supply escalations (including drift and newly observed defects) and outstanding obligations.
Pass each open defect as {id,capability}; IDs must be unique even when capabilities coincide.
The default CLI inventory does not import private debt IDs. It is not a complete execution plan.
A file path cannot establish risk, source authorization or completeness. No CLI option waives the first baseline.
The approval record and plan pin must live outside the evaluated report. Use the union with existing requirements.

- `scope.cjs`: `reuse` checks one original byte buffer, twelve frozen execution dimensions and three identities.
  Bind the raw receipt on both sides and hash the split label (development, held-out or regression).
  It proposes a recheck, rescore, new run, or independent equivalence analysis. It never awards credit.
- `compare.cjs`: `paired` compares audited first attempts per task, runtime and arm under a separate pin.
  Each row here is a single observation. Keep independent tasks and baselines distinct. No raw logs in Git.
  `compare` preserves the existing preflight result as a floor and separately lists missing obligations.
  Supply the independently held SHA-256 of the scope snapshot and task spec as expected.scope and expected.trial.
  Hash compact JSON bytes without a newline. Pass {snapshot,spec,rows} separately. Bind spec.scope to expected.scope.
  Each snapshot obligation needs a matching task ID, capability and catalog level. Bind distinct conditions to
  each task/runtime, and repository digests to the four business families. Keep the original policy plan separate.
  These checks cannot verify who approved the pins or prove completeness of the frozen task set.
  Invalid trial inputs suspend the shadow calculation without masking an existing veto.
  `reviewRecord` preserves a legacy complete rejection, not a new approval.
  Simulation does not authenticate receipts or establish semantic coverage. Even SHADOW_ONLY cannot promote.

Run controls manually. The existing gate, plugin, reviewer protocol and CI do not import these files.
Keep archived inputs with the corresponding original validator. Never count an archived verdict as a fresh test.
