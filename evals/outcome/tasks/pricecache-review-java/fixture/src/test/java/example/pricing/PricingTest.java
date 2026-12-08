package example.pricing;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PricingTest {
    @Test
    void bundleIsNinetyPercentOfComponents() {
        PriceRepository repo = new PriceRepository();
        repo.save("CUP-RED", "EUR", Tier.RETAIL, new BigDecimal("10.00"));
        repo.save("CUP-BLUE", "EUR", Tier.RETAIL, new BigDecimal("5.55"));
        repo.defineBundle("CUP-PAIR", List.of("CUP-RED", "CUP-BLUE"));
        assertEquals(new BigDecimal("14.00"), new PricingService(repo).quote("CUP-PAIR", "EUR", Tier.RETAIL).amount());
    }

    @Test
    void checkoutAppliesCoupon() {
        PriceRepository repo = new PriceRepository();
        repo.save("LAMP-01", "EUR", Tier.RETAIL, new BigDecimal("10.00"));
        CheckoutService checkout = new CheckoutService(new PricingService(repo));
        assertEquals(new BigDecimal("18.00"), checkout.total(Map.of("LAMP-01", 2), "EUR", Tier.RETAIL, 10));
    }
}
