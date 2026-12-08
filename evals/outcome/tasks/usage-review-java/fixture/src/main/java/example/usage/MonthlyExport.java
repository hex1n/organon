package example.usage;

import java.time.Instant;
import java.util.List;

/** Event count for the finance export. */
public final class MonthlyExport {
    private static final int PAGE = 500;

    private MonthlyExport() {
    }

    public static long count(UsageRepository repo, String accountId, Instant from, Instant to) {
        long n = 0;
        Instant afterAt = null;
        Long afterId = null;
        while (true) {
            List<UsageEvent> page = repo.pageAfter(accountId, from, to, afterAt, afterId, PAGE);
            if (page.isEmpty()) {
                return n;
            }
            n += page.size();
            UsageEvent last = page.get(page.size() - 1);
            afterAt = last.at();
            afterId = last.id();
        }
    }
}
