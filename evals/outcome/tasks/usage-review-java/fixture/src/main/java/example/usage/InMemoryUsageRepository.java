package example.usage;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Test and local implementation of {@link UsageRepository}. */
public final class InMemoryUsageRepository implements UsageRepository {
    private static final Comparator<UsageEvent> ORDER =
            Comparator.comparing(UsageEvent::at).thenComparingLong(UsageEvent::id);

    private final List<UsageEvent> events = new ArrayList<>();
    private long nextId = 1;

    public UsageEvent add(String accountId, Instant at, long bytes) {
        UsageEvent e = new UsageEvent(nextId++, accountId, at, bytes);
        events.add(e);
        return e;
    }

    private List<UsageEvent> window(String accountId, Instant from, Instant to) {
        return events.stream()
                .filter(e -> e.accountId().equals(accountId))
                .filter(e -> !e.at().isBefore(from) && e.at().isBefore(to))
                .sorted(ORDER)
                .toList();
    }

    @Override
    public List<UsageEvent> page(String accountId, Instant from, Instant to, int offset, int limit) {
        List<UsageEvent> all = window(accountId, from, to);
        return all.subList(Math.min(offset, all.size()), Math.min(offset + limit, all.size()));
    }

    @Override
    public List<UsageEvent> pageAfter(String accountId, Instant from, Instant to, Instant afterAt, Long afterId, int limit) {
        return window(accountId, from, to).stream()
                .filter(e -> afterAt == null || ORDER.compare(e, new UsageEvent(afterId, accountId, afterAt, 0)) > 0)
                .limit(limit)
                .toList();
    }
}
