# Measured numbers

Read before reporting a measured number.

Match the measurement to the claim. Reuse the repository protocol when it establishes the properties below. For a requested rough estimate, one run can suffice. Check correct output, errors and completed work. Label it single-run and identify variation and unknown limiters. It cannot rank alternatives.

- **Comparable work.** Report source revision, dependency versions, build mode and configuration alongside each result. Include workload, data, concurrency and cold or warm state. Control differences outside the claim. Before/after comparisons normally have different revisions. Use production-relevant settings. If an as-shipped comparison retains defaults, attribute results to those configurations, not implementation alone.
- **Correct work completed.** Check outputs, errors, and actual completed work
  on both sides. Confirm the timed region consumes lazy results and awaits
  completion. Count skipped, cached, rejected, and timed-out work separately
  where they change the claim. Faster failure or omitted required work is not
  an optimization of the same operation.
- **Timing and variation.** Profile separately from reported timing. For comparisons, choose repetitions within budget and interleave alternatives to reduce warm-up and drift bias. Report unit, run count, median and spread. A noisy or insufficient sample leaves the ranking inconclusive.
- **Limiter and bounds.** Observe the limiting resource or path, including the load generator. An unknown limiter leaves causality open. Check resource limits and the changed work's share. State assumptions.

  Suppose an independent part took fraction p (0 <= p < 1) of original time. Keep workload and remaining work fixed. Removing that part saves at most fraction p of original time. Throughput reaches at most 1 / (1 - p) times original throughput. For apparent violations, check timing scope, caching, work counts and other changes.
- **Claim boundary.** Keep a microbenchmark result local until a representative
  user-facing workload establishes its end-to-end effect. Report a sound local
  result when that larger path is unavailable, naming the unverified impact.

Lead with the supported verdict: faster, slower, no measurable difference, or
inconclusive. Keep observed differences separate from causal explanations.
Missing correctness, completion, or comparable conditions prevents an
optimization verdict. Report the observations and the unresolved condition.
