package example.usage;

import java.time.Instant;

/** One write by an account. {@code id} grows with insertion order, not with {@code at}. */
public record UsageEvent(long id, String accountId, Instant at, long bytes) {
}
