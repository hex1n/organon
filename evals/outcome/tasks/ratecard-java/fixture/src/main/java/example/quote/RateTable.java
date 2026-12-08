package example.quote;

import java.util.Map;

/** First-kilogram price and price per additional 0.5 kg step, per zone and service. */
public final class RateTable {
    private record Rate(Money firstKg, Money perHalfKg) {
    }

    private static final Map<String, Rate> RATES = Map.of(
            "1/STANDARD", new Rate(Money.of("6.90"), Money.of("1.10")),
            "2/STANDARD", new Rate(Money.of("8.40"), Money.of("1.35")),
            "3/STANDARD", new Rate(Money.of("10.20"), Money.of("1.60")),
            "4/STANDARD", new Rate(Money.of("13.50"), Money.of("2.05")),
            "1/EXPRESS", new Rate(Money.of("11.80"), Money.of("1.90")),
            "2/EXPRESS", new Rate(Money.of("14.30"), Money.of("2.25")),
            "3/EXPRESS", new Rate(Money.of("17.60"), Money.of("2.70")),
            "4/EXPRESS", new Rate(Money.of("22.40"), Money.of("3.35")));

    private RateTable() {
    }

    /**
     * Base price for a billable weight given in half-kilogram steps (1 = 0.5 kg, 2 = 1.0 kg, ...).
     * The first kilogram covers steps 1 and 2.
     */
    public static Money basePrice(int zone, Service service, int halfKgSteps) {
        Rate rate = RATES.get(zone + "/" + service);
        if (rate == null) {
            throw new QuoteException("no rate for zone " + zone + " " + service);
        }
        int extraSteps = Math.max(0, halfKgSteps - 2);
        return rate.firstKg().plus(rate.perHalfKg().times(extraSteps));
    }
}
