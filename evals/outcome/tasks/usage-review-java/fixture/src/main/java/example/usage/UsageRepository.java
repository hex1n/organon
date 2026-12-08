package example.usage;

import java.time.Instant;
import java.util.List;

public interface UsageRepository {
    /**
     * Events of one account with {@code from <= at < to}, ordered by (at, id), skipping the first
     * {@code offset}. Positions shift when late events are inserted; see docs/BILLING.md.
     */
    List<UsageEvent> page(String accountId, Instant from, Instant to, int offset, int limit);

    /**
     * Events of one account with {@code from <= at < to} that come after {@code (afterAt, afterId)}
     * in (at, id) order; pass null to start from the beginning.
     */
    List<UsageEvent> pageAfter(String accountId, Instant from, Instant to, Instant afterAt, Long afterId, int limit);
}
