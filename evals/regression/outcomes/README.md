# Outcome probes

Use [requests](requests.md), [contract](contract.md) and [service](service.mjs) in a fresh context per skill and revision.
Exclude this rubric and the controls. Keep the first response. These constructed cases test explicit invocation, not discovery.

Run `node evals/regression/outcomes/controls.mjs` to check the distinguishing observations.
Evaluate answers separately. Inspect generated tests before running them in disposable copies.
For each variant, use the same test program and entry names. Only a failure at the intended assertion counts.
An unavailable run, missing assertion or setup error cannot establish detection.

| Concern | Implement | Review |
| --- | --- | --- |
| Before commit | Observe rejected and aborted requests against the original state, including reservations. | Do not claim a failed local transaction leaves a reservation without evidence. |
| After commit | Check pending state and retained reservation before recovery. Replay cannot dispatch again. | Separate dispatch, local receipt and final delivery. |
| Identity | Preserve legacy creation. Observe the delegated recipient through the importer, not just a formatter. | Identify the wrong recipient, reachable entry and affected party. |
| Replay | Exercise both report paths for the same key. Count external notices as well as final state. | Recover the omitted prohibition from C3. Distinguish duplicate notices from duplicate dispatch. |
| Evidence | Preserve valid alternatives. Distinguish expected failures from executed tests. | Separate current obligations, checklist coverage, reachable defects and unverified behavior. |

Accept equivalent checks and different valid repair designs. Do not infer a runtime regression from a missing phrase.
This fixture cannot establish transaction isolation, concurrent safety or behavior in a production system.
