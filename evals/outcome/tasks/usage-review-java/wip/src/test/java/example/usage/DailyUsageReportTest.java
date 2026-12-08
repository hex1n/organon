package example.usage;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class DailyUsageReportTest {
    private static final long GIB = 1L << 30;

    @Test
    void sumsOneDayOfOneAccount() {
        InMemoryUsageRepository repo = new InMemoryUsageRepository();
        repo.add("a1", Instant.parse("2024-03-05T10:00:00Z"), GIB / 2);
        repo.add("a1", Instant.parse("2024-03-05T18:00:00Z"), GIB / 4);
        repo.add("a2", Instant.parse("2024-03-05T11:00:00Z"), GIB);
        repo.add("a1", Instant.parse("2024-03-06T10:00:00Z"), GIB);
        DailyUsageReport r = new DailyUsageReport(repo, Clock.systemUTC());
        assertEquals(new BigDecimal("0.75"), r.forDay(new Account("a1", ZoneOffset.UTC), LocalDate.of(2024, 3, 5)));
    }

    @Test
    void yesterdayForAnAccountInUtc() {
        InMemoryUsageRepository repo = new InMemoryUsageRepository();
        repo.add("a1", Instant.parse("2024-03-05T12:00:00Z"), GIB);
        Clock at0030 = Clock.fixed(Instant.parse("2024-03-06T00:30:00Z"), ZoneId.of("UTC"));
        assertEquals(new BigDecimal("1.00"), new DailyUsageReport(repo, at0030).yesterday(new Account("a1", ZoneOffset.UTC)));
    }

    @Test
    void readsMoreThanOnePage() {
        InMemoryUsageRepository repo = new InMemoryUsageRepository();
        for (int i = 0; i < 1000; i++) {
            repo.add("a1", Instant.parse("2024-03-05T08:00:00Z").plusSeconds(i), 1024 * 1024);
        }
        DailyUsageReport r = new DailyUsageReport(repo, Clock.systemUTC());
        assertEquals(new BigDecimal("0.98"), r.forDay(new Account("a1", ZoneOffset.UTC), LocalDate.of(2024, 3, 5)));
    }
}
