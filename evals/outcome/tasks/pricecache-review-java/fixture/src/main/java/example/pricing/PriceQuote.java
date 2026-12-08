package example.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** A price for one SKU, currency and tier. Checkout applies coupons to it before charging. */
public final class PriceQuote {
    private final String sku;
    private final String currency;
    private final Tier tier;
    private BigDecimal amount;

    public PriceQuote(String sku, String currency, Tier tier, BigDecimal amount) {
        this.sku = sku;
        this.currency = currency;
        this.tier = tier;
        this.amount = amount.setScale(2, RoundingMode.HALF_UP);
    }

    public String sku() {
        return sku;
    }

    public String currency() {
        return currency;
    }

    public Tier tier() {
        return tier;
    }

    public BigDecimal amount() {
        return amount;
    }

    /** Reduces this quote by {@code percent} percent, rounded HALF_UP to cents. */
    public void applyCoupon(int percent) {
        BigDecimal factor = BigDecimal.valueOf(100 - percent).movePointLeft(2);
        amount = amount.multiply(factor).setScale(2, RoundingMode.HALF_UP);
    }
}
