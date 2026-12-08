# Outcome eval

Measures whether organon changes the result of real coding work, and what it costs.
Six synthetic repositories (no project data), each with tests the agent never sees:

| task | kind | lang | what separates good from bad work |
|---|---|---|---|
| ratecard-java | impl | Java | 13 hidden tests on the planned rules in docs/RATES.md and the public JSON contract |
| allocation-py | impl | Python | 13 hidden tests on the v2 rules in docs/ALLOCATION.md, input immutability |
| orderstatus-java | blast | Java (3 modules) | 10 hidden tests: warehouse ids (enum ordinals), partner feed v1 codes, batcher, dashboard |
| duration-ts | blast | TypeScript | 9 hidden tests: every consumer of parseDuration, bare-integer minutes, old cache files |
| syncer-review-py | review | Python | 5 planted defects, a false premise in the request, decoys |
| pricecache-review-java | review | Java | 5 planted defects, a false premise in the request, decoys |

Arms: `B` runs the prompt with no plugin; `O` loads a copy of `plugins/organon` with `--plugin-dir` and prefixes
the prompt with "用 organon 做这件事：", as in earlier trials. Both use `claude -p` with a fresh config directory.

## Run

Requires a signed-in `claude` CLI, Node 22.6+, JDK 17+ with Maven, Python 3.10+ with pytest.

```bash
node evals/outcome/validate.cjs            # every task discriminates: fixture fails, reference passes
node evals/outcome/validate.cjs --judge    # plus: the review judge scores reference/empty reviews correctly
node evals/outcome/run.cjs --reps 2 --lanes 3 --out /tmp/oc-run   # 24 runs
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

## Adding a task

`tasks/<id>/` holds `task.json` (prompt, kind, test and grade commands), `fixture/` (committed as the base),
and either `hidden/` + `reference/` (code tasks) or `wip/` + `rubric.json` + `reference-review.md` (review tasks).
Run `validate.cjs --write` to record `hiddenCount`.
