package example.quote;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Implements docs/RATES.md. */
public final class QuoteCalculator {
    private static final BigDecimal FUEL_RATE = new BigDecimal("0.085");
    private static final Money INSURANCE_FREE_VALUE = Money.of("100.00");
    private static final BigDecimal INSURANCE_RATE = new BigDecimal("0.01");
    private static final Money INSURANCE_MIN = Money.of("2.00");
    private static final Money OVERSIZE_FEE = Money.of("25.00");
    private static final BigDecimal REMOTE_RATE = new BigDecimal("0.15");
    private static final Money REMOTE_MIN = Money.of("4.00");

    public Quote quote(Parcel parcel, String postcode, Service service) {
        int[] d = {parcel.lengthCm(), parcel.widthCm(), parcel.heightCm()};
        Arrays.sort(d);
        int longest = d[2];
        if (longest > 175) {
            throw new QuoteException("longest side above 175 cm");
        }
        int zone = Zones.zoneOf(postcode);
        long volume = (long) d[0] * d[1] * d[2];
        int divisor = service == Service.EXPRESS ? 5000 : 6000;
        int volSteps = (int) ((2 * volume + divisor - 1) / divisor);
        int halfKgSteps = Math.max(halfKgSteps(parcel.weightGrams()), volSteps);

        List<QuoteLine> lines = new ArrayList<>();
        Money base = RateTable.basePrice(zone, service, halfKgSteps).roundedToCents();
        lines.add(new QuoteLine("BASE", base));
        Money fuelBase = base;

        int girth = longest + 2 * d[0] + 2 * d[1];
        if (longest > 120 || girth > 300) {
            lines.add(new QuoteLine("OVERSIZE", OVERSIZE_FEE));
            fuelBase = fuelBase.plus(OVERSIZE_FEE);
        }
        if (RemoteAreas.isRemote(postcode)) {
            Money remote = base.times(REMOTE_RATE).max(REMOTE_MIN).roundedToCents();
            lines.add(new QuoteLine("REMOTE", remote));
            fuelBase = fuelBase.plus(remote);
        }

        Money fuel = fuelBase.times(FUEL_RATE).roundedToCents();
        lines.add(new QuoteLine("FUEL", fuel));

        Money declared = parcel.declaredValue();
        if (declared != null && declared.compareTo(INSURANCE_FREE_VALUE) > 0) {
            Money insurance = declared.minus(INSURANCE_FREE_VALUE).times(INSURANCE_RATE).max(INSURANCE_MIN).roundedToCents();
            lines.add(new QuoteLine("INSURANCE", insurance));
        }
        return new Quote(postcode, service, zone, lines, halfKgSteps);
    }

    /** Grams to half-kilogram steps, rounded up, at least one step. */
    static int halfKgSteps(int grams) {
        int steps = (grams + 499) / 500;
        return Math.max(1, steps);
    }
}
