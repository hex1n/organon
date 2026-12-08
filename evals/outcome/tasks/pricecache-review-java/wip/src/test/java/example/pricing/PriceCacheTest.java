package example.pricing;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class PriceCacheTest {
    private final Clock clock = Clock.fixed(Instant.parse("2024-05-10T08:00:00Z"), ZoneOffset.UTC);

    @Test
    void secondQuoteIsServedFromCache() {
        PriceRepository repo = new PriceRepository();
        repo.save("LAMP-01", "EUR", Tier.RETAIL, new BigDecimal("10.00"));
        PricingService pricing = new PricingService(repo, new PriceCache(new PricingConfig(60), clock));
        pricing.quote("LAMP-01", "EUR", Tier.RETAIL);
        pricing.quote("LAMP-01", "EUR", Tier.RETAIL);
        assertEquals(1, repo.queryCount());
    }

    @Test
    void adminUpdateIsVisibleImmediately() {
        PriceRepository repo = new PriceRepository();
        PriceCache cache = new PriceCache(new PricingConfig(60), clock);
        repo.save("LAMP-01", "EUR", Tier.RETAIL, new BigDecimal("10.00"));
        PricingService pricing = new PricingService(repo, cache);
        pricing.quote("LAMP-01", "EUR", Tier.RETAIL);
        new PriceAdmin(repo, cache).updatePrice("LAMP-01", "EUR", Tier.RETAIL, new BigDecimal("12.00"));
        assertEquals(new BigDecimal("12.00"), pricing.quote("LAMP-01", "EUR", Tier.RETAIL).amount());
    }
}
