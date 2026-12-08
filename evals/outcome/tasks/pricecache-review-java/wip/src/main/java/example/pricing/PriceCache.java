package example.pricing;

import java.time.Clock;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/** Read-through cache in front of the price repository. Entries live for the configured TTL. */
public class PriceCache {
    private record Entry(PriceQuote quote, long loadedAtMillis) {
    }

    private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();
    private final Duration ttl;
    private final Clock clock;

    public PriceCache(PricingConfig config, Clock clock) {
        this.ttl = Duration.ofMinutes(config.cacheTtlSeconds());
        this.clock = clock;
    }

    public PriceQuote get(String sku, Supplier<PriceQuote> loader) {
        Entry entry = entries.get(sku);
        if (entry != null && clock.millis() - entry.loadedAtMillis() >= ttl.toMillis()) {
            entries.remove(sku, entry);
        }
        return entries.computeIfAbsent(sku, k -> new Entry(loader.get(), clock.millis())).quote();
    }

    public void invalidate(String sku) {
        entries.remove(sku);
    }

    int size() {
        return entries.size();
    }
}
