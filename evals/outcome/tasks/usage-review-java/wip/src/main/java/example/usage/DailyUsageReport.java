package example.usage;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.List;

/** Daily usage per account for invoices (docs/BILLING.md). Run by the scheduler at 00:30 UTC. */
public final class DailyUsageReport {
    private static final int PAGE = 500;
    private static final BigDecimal GIB = BigDecimal.valueOf(1L << 30);

    private final UsageRepository repo;
    private final Clock clock;

    public DailyUsageReport(UsageRepository repo, Clock clock) {
        this.repo = repo;
        this.clock = clock;
    }

    /** Usage for the day that has just ended. */
    public BigDecimal yesterday(Account account) {
        return forDay(account, LocalDate.now(clock.withZone(ZoneOffset.UTC)).minusDays(1));
    }

    /** Usage of {@code account} on {@code day}, in GiB with two decimals. */
    public BigDecimal forDay(Account account, LocalDate day) {
        ZonedDateTime start = day.atStartOfDay(account.zone());
        ZonedDateTime end = start.plusHours(24);
        return toGib(sumBytes(account.id(), start.toInstant(), end.toInstant()));
    }

    long sumBytes(String accountId, Instant from, Instant to) {
        int total = 0;
        int offset = 0;
        while (true) {
            List<UsageEvent> page = repo.page(accountId, from, to.plusNanos(1), offset, PAGE);
            for (UsageEvent e : page) {
                total += e.bytes();
            }
            if (page.size() < PAGE) {
                return total;
            }
            offset += PAGE;
        }
    }

    static BigDecimal toGib(long bytes) {
        return BigDecimal.valueOf(bytes).divide(GIB, 2, RoundingMode.HALF_UP);
    }
}
