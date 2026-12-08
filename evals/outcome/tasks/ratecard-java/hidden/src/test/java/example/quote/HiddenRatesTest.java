package example.quote;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

class HiddenRatesTest {
    private final QuoteCalculator calc = new QuoteCalculator();

    private static String lines(Quote q) {
        return q.lines().stream().map(l -> l.code() + "=" + l.amount()).collect(Collectors.joining(" "));
    }

    private Quote q(int grams, int l, int w, int h, String declared, String postcode, Service s) {
        return calc.quote(new Parcel(grams, l, w, h, declared == null ? null : Money.of(declared)), postcode, s);
    }

    @Test
    void existingJsonFieldsUnchangedAndBillableWeightAppended() {
        assertEquals("{\"postcode\":\"1010\",\"service\":\"STANDARD\",\"zone\":1,\"lines\":["
                + "{\"code\":\"BASE\",\"amount\":\"6.90\"},{\"code\":\"FUEL\",\"amount\":\"0.59\"}],\"total\":\"7.49\","
                + "\"billableWeightKg\":\"1.0\"}",
                q(800, 20, 15, 10, null, "10 10", Service.STANDARD).toJson());
    }

    @Test
    void expressUsesDivisor5000() {
        Quote r = q(2000, 40, 30, 30, null, "1010", Service.EXPRESS);
        assertEquals("BASE=36.50 FUEL=3.10", lines(r));
        assertEquals("39.60", r.total().toString());
    }

    @Test
    void standardUsesDivisor6000AndExactHalfKiloIsNotRoundedFurther() {
        Quote r = q(2000, 40, 30, 30, null, "1010", Service.STANDARD);
        assertEquals("BASE=17.90 FUEL=1.52", lines(r));
        assertEquals("19.42", r.total().toString());
        assertEquals(true, r.toJson().endsWith(",\"billableWeightKg\":\"6.0\"}"));
    }

    @Test
    void volumetricAboveActualRoundsUpAfterMax() {
        Quote r = q(500, 10, 25, 26, null, "4000", Service.EXPRESS);
        assertEquals("BASE=16.55 FUEL=1.41", lines(r));
        assertEquals(true, r.toJson().endsWith(",\"billableWeightKg\":\"1.5\"}"));
    }

    @Test
    void longestSideAbove120IsOversizeAndFuelIncludesIt() {
        Quote r = q(3000, 121, 20, 10, null, "2000", Service.STANDARD);
        assertEquals("BASE=14.60 OVERSIZE=25.00 FUEL=3.37", lines(r));
        assertEquals("42.97", r.total().toString());
    }

    @Test
    void girthUsesLongestSideWhateverTheArgumentOrder() {
        Quote over = q(20000, 50, 100, 51, null, "6000", Service.STANDARD);
        assertEquals("BASE=143.00 OVERSIZE=25.00 FUEL=14.28", lines(over));
        Quote notOver = q(5000, 40, 100, 55, null, "1010", Service.STANDARD);
        assertEquals("BASE=86.10 FUEL=7.32", lines(notOver));
    }

    @Test
    void limitsAreExclusive() {
        Quote r = q(1000, 120, 45, 45, null, "1010", Service.STANDARD);
        assertEquals("BASE=93.80 FUEL=7.97", lines(r));
    }

    @Test
    void longestSideAbove175CannotBeQuoted() {
        assertThrows(QuoteException.class, () -> q(1000, 10, 176, 10, null, "1010", Service.EXPRESS));
        Quote r = q(1000, 175, 10, 10, null, "1010", Service.EXPRESS);
        assertEquals("BASE=21.30 OVERSIZE=25.00 FUEL=3.94", lines(r));
        assertEquals("50.24", r.total().toString());
    }

    @Test
    void remoteMinimum() {
        Quote r = q(1000, 10, 10, 10, null, "9750", Service.STANDARD);
        assertEquals("BASE=13.50 REMOTE=4.00 FUEL=1.49", lines(r));
        assertEquals("18.99", r.total().toString());
    }

    @Test
    void remotePercentageOfBase() {
        Quote r = q(10000, 30, 30, 30, null, "7950", Service.EXPRESS);
        assertEquals("BASE=66.20 REMOTE=9.93 FUEL=6.47", lines(r));
        Quote s = q(10500, 10, 10, 10, null, "9701", Service.STANDARD);
        assertEquals("BASE=52.45 REMOTE=7.87 FUEL=5.13", lines(s));
        assertEquals("65.45", s.total().toString());
    }

    @Test
    void insuranceStaysOutOfFuelWithRemote() {
        Quote r = q(500, 10, 10, 10, "300.00", "7150", Service.STANDARD);
        assertEquals("BASE=10.20 REMOTE=4.00 FUEL=1.21 INSURANCE=2.00", lines(r));
        assertEquals("17.41", r.total().toString());
    }

    @Test
    void oversizeThenRemoteThenFuel() {
        Quote r = q(2000, 130, 20, 20, null, "79 10", Service.EXPRESS);
        assertEquals("BASE=68.90 OVERSIZE=25.00 REMOTE=10.34 FUEL=8.86", lines(r));
        assertEquals("{\"postcode\":\"7910\",\"service\":\"EXPRESS\",\"zone\":3,\"lines\":["
                + "{\"code\":\"BASE\",\"amount\":\"68.90\"},{\"code\":\"OVERSIZE\",\"amount\":\"25.00\"},"
                + "{\"code\":\"REMOTE\",\"amount\":\"10.34\"},{\"code\":\"FUEL\",\"amount\":\"8.86\"}],"
                + "\"total\":\"113.10\",\"billableWeightKg\":\"10.5\"}", r.toJson());
    }

    @Test
    void nonRemotePostcodeOutsideRanges() {
        Quote r = q(1000, 10, 10, 10, null, "7151", Service.STANDARD);
        assertEquals("BASE=10.20 FUEL=0.87", lines(r));
    }
}
