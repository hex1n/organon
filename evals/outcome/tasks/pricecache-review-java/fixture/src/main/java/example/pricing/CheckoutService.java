package example.pricing;

import java.math.BigDecimal;
import java.util.Map;

public class CheckoutService {
    private final PricingService pricing;

    public CheckoutService(PricingService pricing) {
        this.pricing = pricing;
    }

    /** Total for a cart of sku → quantity, with an optional coupon percentage (0 = none). */
    public BigDecimal total(Map<String, Integer> cart, String currency, Tier tier, int couponPercent) {
        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<String, Integer> line : cart.entrySet()) {
            PriceQuote quote = pricing.quote(line.getKey(), currency, tier);
            if (couponPercent > 0) {
                quote.applyCoupon(couponPercent);
            }
            total = total.add(quote.amount().multiply(BigDecimal.valueOf(line.getValue())));
        }
        return total;
    }
}
