# Installed skill decision probes

Use this suite to check explicit Organon invocations in Codex and Claude Code.
Each synthetic case asks for a short explanation and a typed decision record.
The runner sends the questions, not the expected values, to both runtimes.

## Offline checks

From the repository root, run `node scripts/assert-behavior.mjs` or `node scripts/gate.mjs`.
These commands do not call models. They check skill coverage, stream handling and the decision oracles.
Each field must detect an incorrect value. A missing or partial skill read cannot pass.
The probe checks each Codex event before combining updates for the same item.
Unknown event types, item types or phases fail the trial, even with a correct answer.
Startup diagnostics do not prove failure or success. A completed turn and full skill read are still required.
For Codex, one completed command must show the exact `SKILL.md` path, exit code 0 and the full text.
The probe does not combine fields from different events or use a separate stderr field as evidence.

### Organon 1.0 isolation rehearsal

Run `node scripts/contract-trial-isolation.mjs` on a POSIX host with Node 24+
and the [v0.9.0 commit](../../architecture/overview.md#推进与恢复) in local Git history.
The default run exports pinned Git blobs to private directories outside existing worktrees.
It checks the empty and release layouts for a Codex cache and a Claude Code
marketplace. Each run uses a private temporary directory and child processes
without inherited credentials. It never starts an agent or collects sessions.

The [P2 checks](../../architecture/decisions/ADR-009.md) also exercise two boundaries:

- A read-only Node probe reads both synthetic inputs. It must fail to read or
  list an adjacent decoy, write a file or obtain child-process permission.
  The parent rejects missing, overlapping or substituted roots and links.
  An empty environment alone does not isolate the user's home directory.
- The pinned trail tool runs against a self-contained Git repository and an
  export without Git metadata. The check compares exact counts and diagnostics
  for commits, paths, URLs, malformed rows and corrections. Only the tilde cases
  replace the Node home resolver, inside read-only children. A successful
  command with unchecked evidence does not prove a commit exists.

These checks rely on sealed fixtures and known code. They do not sandbox
arbitrary programs or verify a candidate collector, installer or migrated tool.

The owner verifies the file list and bytes before cleanup, including after
the child receives SIGTERM. Two layout controls change a skill without
changing its version and add an unexpected plugin link. On a real mismatch,
inspect the reported directory before retrying. If the owner itself stops,
check for its leftover directory in the system temporary folder. Do not
delete paths of uncertain ownership.

For the P1/P2 check on a configured machine, run
`node scripts/contract-trial-isolation.mjs --protect-installed`. This opt-in
mode requires Python 3.11+ (`python3` with `tomllib`) and reads the checkout, Git config and hooks, both runtimes' rule links and
targets, hook settings, formatter entry, plugin registries and Organon caches.
It requires both native user-level enablement flags in the standard layout.
Both marketplaces must point to this checkout. The check requires one Codex
cache version and one Claude user registration under the expected cache.
It rejects unverified hooks paths, overlapping temporary roots and unexpected links. Keep the JSON manifest
private. It records logical paths, types, modes, hashed locations, byte digests
and the two flags, not file contents. Missing paths are part of the baseline.

The check compares the two snapshots even if the child fails. Any difference
stops the trial. Do not attribute a difference to the trial or to another user
without evidence. Never automatically restore the live files. A clean comparison
cannot exclude reads or temporary changes between observations.

This is a filesystem check only. It does not establish live discovery,
authorization, cross-runtime rollback or the [behavioral comparison](../../architecture/decisions/ADR-010.md).
The live probes below use installed skills, not these temporary profiles.

## Live checks

Use Node 24 or later on a POSIX host with both authenticated CLIs on PATH.
Check that each runtime uses this checkout or its matching installed copy.
The runner does not install plugins or change credentials, permissions or global configuration.
Run only authorized scenarios. Each skill costs two model calls per repetition.

```sh
node evals/behavior/run.cjs --live --skill historia
node evals/behavior/run.cjs --live
node evals/behavior/run.cjs --live --skill horos --repeat 2
```

Select one skill by its directory name or omit `--skill` for all skills.
Use 1 to 5 repetitions. The runner starts up to three calls per runtime at once.
Each call gets a fresh temporary directory and no consumer repository.
Codex uses its read-only sandbox. Claude Code has only the Read tool.
The runner checks the observed tools after execution. This check is not a security boundary.
A timeout stops new batches. Check for remaining work before retrying.

## Results

The first output line names a local report under `.scratch/`.
Keep it private. It contains final answers, version and content identifiers, attempt timings and evidence flags.
The runner does not save raw events or tool output.
To score a report again without model calls:

```sh
node evals/behavior/run.cjs --recheck /absolute/path/to/report.json
```

Exit 0 means all selected structured decisions passed. Exit 1 means at least one check failed.
Exit 2 means an invalid invocation, an interrupted run or a failed precondition.
Check which skill, runtime and repetition failed. Review the answer and loading evidence before changing a skill.
Do not overwrite a failed attempt with a retry. Each live run creates a separate report.

Rechecking requires the same cases and probe code. It scores the saved evidence flags and answers, not the current installation.
A local report is not authenticated. Inspect explanations for contradictions before accepting a release.
Compare only runs with matching questions and conditions. Record model changes separately if the CLI does not expose them.
These probes test explicit invocation and decisions, not automatic discovery, repository integration or implementation.
For work-product evaluations, see the [Codex fixtures](../codex/README.md) and [trial policy](../../MAINTENANCE.md#behavioral-trials).

## Extend the suite

Add one case for each new skill in [cases.cjs](cases.cjs).
Use invented facts and a decisive counterexample. Avoid project secrets, external writes and real user data.
Pair each neutral question with a boolean, number or literal answer.
Run the offline gate, then check the new case on both runtimes.
