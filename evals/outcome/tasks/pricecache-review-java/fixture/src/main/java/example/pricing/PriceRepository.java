package example.pricing;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/** Price lists and bundle definitions. Stands in for the database; every find counts as a query. */
public class PriceRepository {
    private final Map<String, BigDecimal> prices = new ConcurrentHashMap<>();
    private final Map<String, List<String>> bundles = new ConcurrentHashMap<>();
    private final AtomicInteger queries = new AtomicInteger();

    private static String key(String sku, String currency, Tier tier) {
        return sku + "/" + currency + "/" + tier;
    }

    public Optional<BigDecimal> find(String sku, String currency, Tier tier) {
        queries.incrementAndGet();
        return Optional.ofNullable(prices.get(key(sku, currency, tier)));
    }

    public List<String> components(String bundleSku) {
        return bundles.getOrDefault(bundleSku, List.of());
    }

    public void save(String sku, String currency, Tier tier, BigDecimal amount) {
        prices.put(key(sku, currency, tier), amount);
    }

    public void defineBundle(String bundleSku, List<String> componentSkus) {
        bundles.put(bundleSku, List.copyOf(componentSkus));
    }

    public int queryCount() {
        return queries.get();
    }
}
