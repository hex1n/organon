# Fault injection

## Dispatch and recovery

Check only affected failure modes. A read-only lookup alone does not require write recovery tests.

- For dispatch, distinguish proven non-dispatch from a lost reply through the same entry. After a failure before sending, verify recovery with the original key. After sending, reconcile before retrying unless replay is guaranteed safe. An exception or a negative lookup alone cannot exclude a late effect.
- For competing paths, pause the first call before confirmation and exercise the other. Check ownership, call counts, stored state and downstream effects while pending and after recovery or replay. If no row exists, check independent evidence of in-flight work.
- For reply handling, compare missing, unknown or conflicting replies with valid progress that leaves the same stored state. Verify the caller can tell them apart.
- For partial writes or consumer failure after success, check retained obligations, rollback and forbidden effects at the affected stores. Verify recovery if storage limits or expiry can change the outcome.

## Selecting a fault

Ask whether the checks would detect a plausible wrong implementation of an
affected property. Select faults from the behavior and its dependencies,
including relocated logic and retained guards, rather than changed lines alone.

Use an available native mutation tool when its operators fit the risk. A small manual mutation suffices when it answers the question without extra tooling. For recovery, retries and concurrency, inject the relevant dependency failure or controlled interleaving instead of forcing a source edit. Place the fault where correct and faulty implementations leave different observable state. To test rollback, change business state before failure. After an idempotent rerun or other no-op, omitted rollback leaves identical state and escapes detection.

Reuse the successful build/test invocation, toolchain and resolved dependencies. Select tests that observe the affected property. If runs still take minutes, batch faults into as few runs as isolation permits. Preserve distinct compile-time and runtime settings. A runtime shortcut cannot prove the compiler resolves the same dependencies. Change only the fault and source/output locations required for isolation.

Establish a passing unmutated control under the experiment's relevant settings.
Reuse a still-applicable receipt. A changed build/test entry needs its own control.

Introduce each fault in an isolated copy or harness. Confirm the executed code includes it, observe its consequence and undo only the experimental change. Preserve concurrent edits. Keep experiments out of shared installations, live data and live services. Confirm the actual implementation passes afterward. An isolated batch can share this final run while source, inputs and environment remain applicable.

Compare each test's passing baseline with its fault result and the affected
property's assertion. Classify by cause. An exit code alone is insufficient.
A scripted batch records this for every fault.

- **Detected:** the intended check fails for the affected property.
- **Missed:** the fault is reachable and behaviorally meaningful, but the checks
  pass. Strengthen the observation or case and investigate the uncovered risk.
- **Not exercised:** the faulted path was not reached. Coverage remains open.
- **Equivalent or irrelevant:** explain why the fault cannot violate this
  contract under supported inputs. Do not count it as detected.
- **Invalid or inconclusive:** compilation, an unrelated exception, the harness or a test double prevents observation. This includes unprepared input the fault now reaches. Correct the experiment or report the limitation. Do not count it as detection.

Investigate meaningful survivors rather than optimizing a score. A result applies only to the exact test and implementation that ran. After editing, renaming or retargeting a test, rerun the fault against the final test before citing it. For a required record, reuse evidence of the property, decisive check, result and remaining gap.
