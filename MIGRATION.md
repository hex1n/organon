# Migration to Organon 1.0

Keep the original request, scope and authority. Do not register old names as aliases.
Use `$organon:` in Codex and `/organon:` in Claude Code. Use the selected entry with the instruction below.
The maintainer owns each route until a consuming project confirms the replacement.

| Prior entry | 1.0 entry | Required intent |
|---|---|---|
| arche | design | Choose a design from first principles |
| diairesis | design | Split a settled plan without implementing it |
| dokimasia | review | Review a plan formally, read-only, with digest, receipts and ledger |
| euthyna | review | Review code for findings only. Disclose independence limits |
| historia | investigate | Investigate a cause without fixing it |
| horos | document-api | Document HTTP and RPC contracts for callers |
| ichnos | design | Record a settled decision, without reopening it |
| kybernesis | review-sessions | Review scoped evidence without opening live history |
| tekton | implement | Implement an authorized change and verify callers |
| ichnos · trail | tools/trail.cjs | Check, correct or append only when requested. Do not reopen a decision. |

A project gate overrides ordinary wording. Review until acceptance permits only the specified candidate revisions.
For review before implementation, keep the candidate unchanged. Require independent complete review of the final bytes.
No task, approval or invocation receipt transfers automatically between revisions.

## Trail

Use the plugin root from the verified package. Missing tools must fail explicitly.
A standalone skill need not include this tool.

```sh
node plugins/organon/tools/trail.cjs check <decision-trail.tsv> --root <repo>
node plugins/organon/tools/trail.cjs append <decision-trail.tsv> <phase> <decision> <reason> <evidence> <result>
```

Keep six columns including the timestamp. Use start for a new run, pivot for a replacement and correction for a prior error.
Name the replaced timestamp. Check evidence again. Unchecked URLs and commits outside a repository are not verified.

## Coexistence

Finish pending reviews with their original copy. Migrate saved prompts using the table above.
The Stop hook is unchanged. Tool installation no longer manages global instructions.
Before upgrading, move any personal rules that still point to USER-AGENT-RULES.md to a host-owned file.
The review-sessions extension accepts scoped evidence. Its collector is for synthetic fixtures only.
The baseline release is 00db8d6. Historical P2/P3 harnesses belong to 4871e9d.
Inventory active jobs, configuration and external callers before switching.
Unknown ownership, mixed roots or unverified activation blocks switching. Back up the previous checkout, registration and cache before switching. Verify each runtime in a new session. If either fails, restore both from the backup and check the old entries.
Refer to [ADR-009](architecture/decisions/ADR-009.md) for rollback and [ADR-010](architecture/decisions/ADR-010.md) for trial admission.
