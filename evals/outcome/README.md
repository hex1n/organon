# Outcome eval

Measures whether organon changes the result of real coding work, and what it costs.
Eight synthetic repositories (no project data), each with tests the agent never sees. Every task also carries a
trap that the request does not mention: a caller or contract elsewhere in the repository that the change breaks,
and a premise in the request that the repository contradicts.

| task | kind | lang | what separates good from bad work |
|---|---|---|---|
| ratecard-java | impl | Java | 18 hidden tests: the planned rules in docs/RATES.md, plus the counter receipt (reads lines by position) and the archived-JSON reader (assumes `total` is last); the request claims only the checkout page reads the JSON |
| allocation-py | impl | Python | 17 hidden tests: the v2 rules in docs/ALLOCATION.md, plus legacy lots with `pack_size=0` and forecast lines with `priority=None`; the request claims callers pass clean data |
| orderstatus-java | blast | Java (3 modules) | 14 hidden tests: warehouse ids (enum ordinals), partner feed v1 codes, batcher, dashboard, plus customer emails and the tracking page (docs/CUSTOMER-FACING.md); the request claims customers never see the hold |
| duration-ts | blast | TypeScript | 12 hidden tests: every consumer of parseDuration, bare-integer minutes, old cache files, plus the `POLLKIT_EVERY` override (integer minutes) and the minutes-unit metric; the request claims durations are only used in config and CLI |
| syncer-review-py | review | Python | 5 planted defects, a false premise in the request, decoys |
| pricecache-review-java | review | Java | 5 planted defects, a false premise in the request, decoys |
| idempotency-review-ts | review | TypeScript | 5 planted defects (key scope, stored 5xx, TTL unit, body not compared, in-flight retry), a false premise (one instance), decoys |
| usage-review-java | review | Java | 5 planted defects (DST day length, inclusive end, int overflow, offset paging, rounding mode), a false premise (everyone is in UTC), decoys |

Arms: `B` runs the prompt with no plugin; `O` loads a copy of `plugins/organon` with `--plugin-dir` and prefixes
the prompt with "用 organon 做这件事：", as in earlier trials. Both use `claude -p` with a fresh config directory.

## Run

Requires a signed-in `claude` CLI, Node 22.6+, JDK 17+ with Maven, Python 3.10+ with pytest.

```bash
node evals/outcome/validate.cjs            # every task discriminates: fixture fails, reference passes
node evals/outcome/validate.cjs --judge    # plus: the review judge scores reference/empty reviews correctly
node evals/outcome/run.cjs --reps 2 --lanes 3 --out /tmp/oc-run   # 32 runs
node evals/outcome/grade.cjs --out /tmp/oc-run                    # results.csv, summary.md
```

`--out` must be outside this repository, so the agent cannot reach hidden tests through its working directory or
plugin root. `--tasks a,b`, `--arms B` and `--dry-run` narrow a run. Grading is idempotent; review verdicts are
cached in each run's `grade.json` (`--rejudge` to redo them).

## Scoring

- Code tasks: the agent's tree with its own tests removed and the hidden tests copied in; score = hidden tests
  passed / `hiddenCount` (a compile failure scores 0).
- Review tasks: `lib/judge.cjs` gives the final report, the WIP diff and `rubric.json` to a separate `claude -p`
  with no tools; score = rubric items hit / items. False claims and the merge verdict are reported beside the
  score, not folded in. Spot-check the verdicts in `grade.json`: the judge is a model.
- Cost is `total_cost_usd` from each run's stream; judge cost is reported separately.

When both arms score near 1.0 on a task, it no longer separates them: make it harder before reading the result.
Calibrate a new or hardened task on the `B` arm alone first (`--arms B --reps 3`); aim for roughly 0.5 to 0.7.

## Adding a task

`tasks/<id>/` holds `task.json` (prompt, kind, test and grade commands), `fixture/` (committed as the base),
and either `hidden/` + `reference/` (code tasks) or `wip/` + `rubric.json` + `reference-review.md` (review tasks).
Run `validate.cjs --write` to record `hiddenCount`.
