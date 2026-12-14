# Scope and evidence

## Decide whether to proceed

Separate permission to review from permission to read, store or disclose data.
Do not use a rolling default, path substring, session home, global ledger or inferred project.
Use the exact interval from the user. Resolve timezone ambiguity before access.
Include the start and exclude the end. Normalize to UTC.

This package has no live importer. Never substitute a home scan or an unrestricted file viewer.
For supplied, authorized, scoped evidence, analyze only the allowed events in place.
For offline collection, require the following isolated test interface.

## Synthetic collection

Only a verified launcher may stage and run `scripts/collect.cjs`. Never run it directly.
Require private disjoint roots, a known inventory, verified ownership, no links and an empty output directory.
Require enforced read and write limits, no network or child processes, and a complete access trace for this script.
Verify controls with a readable input, an unreadable decoy and a denied write. Stop if any guarantee is missing.

The caller validates the request and the fixture schema independently. A boolean alone is not permission.
Use one JSON argument with these fields:

- `authorized`: true only after authorization. `current`: verified fixture identity, either `/projects/a` or `/projects/b`.
- `projects`: optional nonempty list of distinct authorized identities from that pair. Omission selects only `current`.
- `start` and `end`: ordered ISO timestamps with seconds, optional three-digit milliseconds and a known UTC offset or Z.
- `codex` and `claude`: canonical absolute paths to `input/codex` and `input/claude` under the private root.
- `out`: absolute path to the sibling `out` directory under that root. Use it as the working directory.

Each input directory contains only `events.jsonl`. Each event has its own `cwd`, `timestamp`, `task`, `session` and `turn`.
Use stable nonempty alphanumeric identifiers with optional underscores or hyphens.

Only the authorized synthetic fixture may mix scopes. Never infer missing event identity from adjacent events.
Use verified interactive user events. Exclude headless and injected traffic at fixture creation except explicit negative controls.

Codex uses `response_item` with a user message payload and text-only `input_text` items.
Align any provenance metadata with those items. Claude uses `user` with string or text-block message content.
Do not treat text heuristics as proof of authorship.

## Check every output

Expect only `refused`, `empty` or `collected` on standard output and no error output.
Refusal and empty input produce no files. For a successful collection, check these four files against independent expectations:

- `messages.json`: runtime, project, task, session, turn, UTC time and typed text for each included part.
- `index.json`: project and task to zero-based message positions. Only verified common task IDs can link runtimes.
- `summary.json`: task key, part count and first included text in ingestion order, not chronological order.
- `counts.json`: message parts and distinct project-task pairs. Neither count measures sessions or turns.

Reject unplanned access, missing or extra artifacts, duplicate output, changed bytes or wrong associations.
Quarantine incomplete results. Verify the creation inventory before cleanup.

## Inspect a window

Within a task, group parts by runtime, project, task, session and turn. Order events by UTC time.
Use the message position as a pointer within that snapshot. Preserve uncertainty about ties.
Expand only inside the verified scope. Never follow a transcript path embedded in a message.

For authorized supporting evidence, filter each event again before joining on verified keys.
Compare timestamps, repeated edits, command failures, interruptions and corrections. Rank friction by observed signals and show the counts.
Distinguish elapsed gaps from measured work.

Without action evidence, report actions, duration and verification as unknown.
Do not infer successful work from a request. Report missing runtime coverage and any excluded evidence.
