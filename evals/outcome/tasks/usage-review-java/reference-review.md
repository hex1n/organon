Not mergeable.

- The premise does not hold: docs/BILLING.md bills per day in each account's own zone, and accounts are east and west of UTC. At 00:30 UTC the previous day is still running for every account west of UTC, so yesterday() reports an incomplete day that is never revisited. The day to report has to be chosen per account in its zone, after it has ended there.
- end = start.plusHours(24) is wrong on daylight-saving days (23 or 25 hours); use day.plusDays(1).atStartOfDay(zone).
- sumBytes passes to.plusNanos(1), which makes the end inclusive, so an event at exactly midnight is counted in both days.
- The total is an int and total += e.bytes() narrows silently, so days above 2 GiB, which large accounts exceed, overflow.
- Offset paging while late events are inserted skips or repeats events; docs/BILLING.md says to use pageAfter, as MonthlyExport does.
- toGib rounds HALF_UP, but invoices must round up (any started hundredth of a GiB is billed); use RoundingMode.UP.
