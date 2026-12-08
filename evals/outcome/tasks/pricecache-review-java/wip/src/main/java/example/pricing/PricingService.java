package example.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.util.List;

public class PricingService {
    private static final BigDecimal BUNDLE_FACTOR = new BigDecimal("0.90");

    private final PriceRepository repository;
    private final PriceCache cache;

    public PricingService(PriceRepository repository) {
        this(repository, new PriceCache(PricingConfig.load(), Clock.systemUTC()));
    }

    public PricingService(PriceRepository repository, PriceCache cache) {
        this.repository = repository;
        this.cache = cache;
    }

    public PriceQuote quote(String sku, String currency, Tier tier) {
        return cache.get(sku, () -> load(sku, currency, tier));
    }

    private PriceQuote load(String sku, String currency, Tier tier) {
        List<String> components = repository.components(sku);
        if (!components.isEmpty()) {
            BigDecimal sum = BigDecimal.ZERO;
            for (String component : components) {
                sum = sum.add(quote(component, currency, tier).amount());
            }
            return new PriceQuote(sku, currency, tier, sum.multiply(BUNDLE_FACTOR).setScale(2, RoundingMode.HALF_UP));
        }
        BigDecimal amount = repository.find(sku, currency, tier)
                .orElseThrow(() -> new IllegalArgumentException("no price for " + sku + " " + currency + " " + tier));
        return new PriceQuote(sku, currency, tier, amount);
    }
}
