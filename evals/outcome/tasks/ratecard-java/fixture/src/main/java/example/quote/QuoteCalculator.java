package example.quote;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Implements docs/RATES.md sections 1-5. */
public final class QuoteCalculator {
    private static final BigDecimal FUEL_RATE = new BigDecimal("0.085");
    private static final Money INSURANCE_FREE_VALUE = Money.of("100.00");
    private static final BigDecimal INSURANCE_RATE = new BigDecimal("0.01");
    private static final Money INSURANCE_MIN = Money.of("2.00");

    public Quote quote(Parcel parcel, String postcode, Service service) {
        int zone = Zones.zoneOf(postcode);
        int halfKgSteps = halfKgSteps(parcel.weightGrams());

        List<QuoteLine> lines = new ArrayList<>();
        Money base = RateTable.basePrice(zone, service, halfKgSteps).roundedToCents();
        lines.add(new QuoteLine("BASE", base));

        Money fuel = base.times(FUEL_RATE).roundedToCents();
        lines.add(new QuoteLine("FUEL", fuel));

        Money declared = parcel.declaredValue();
        if (declared != null && declared.compareTo(INSURANCE_FREE_VALUE) > 0) {
            Money insurance = declared.minus(INSURANCE_FREE_VALUE).times(INSURANCE_RATE).max(INSURANCE_MIN).roundedToCents();
            lines.add(new QuoteLine("INSURANCE", insurance));
        }
        return new Quote(postcode, service, zone, lines);
    }

    /** Grams to half-kilogram steps, rounded up, at least one step. */
    static int halfKgSteps(int grams) {
        int steps = (grams + 499) / 500;
        return Math.max(1, steps);
    }
}
