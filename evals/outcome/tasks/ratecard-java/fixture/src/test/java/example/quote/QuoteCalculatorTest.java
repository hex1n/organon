package example.quote;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class QuoteCalculatorTest {
    private final QuoteCalculator calc = new QuoteCalculator();

    @Test
    void smallStandardParcelZoneOne() {
        Quote q = calc.quote(new Parcel(800, 20, 15, 10, null), "1010", Service.STANDARD);
        assertEquals("6.90", q.lines().get(0).amount().toString());
        assertEquals("0.59", q.lines().get(1).amount().toString());
        assertEquals("7.49", q.total().toString());
    }

    @Test
    void weightRoundsUpToHalfKilogram() {
        // 2.1 kg bills as 2.5 kg: first kg + 3 extra steps
        Quote q = calc.quote(new Parcel(2100, 20, 15, 10, null), "3300", Service.EXPRESS);
        assertEquals("21.05", q.lines().get(0).amount().toString());
    }

    @Test
    void insuranceAboveOneHundred() {
        Quote q = calc.quote(new Parcel(500, 10, 10, 10, Money.of("450.00")), "1010", Service.STANDARD);
        assertEquals("INSURANCE", q.lines().get(2).code());
        assertEquals("3.50", q.lines().get(2).amount().toString());
    }

    @Test
    void jsonContract() {
        Quote q = calc.quote(new Parcel(800, 20, 15, 10, null), "10 10", Service.STANDARD);
        assertEquals("{\"postcode\":\"1010\",\"service\":\"STANDARD\",\"zone\":1,\"lines\":["
                + "{\"code\":\"BASE\",\"amount\":\"6.90\"},{\"code\":\"FUEL\",\"amount\":\"0.59\"}],\"total\":\"7.49\"}",
                q.toJson());
    }
}
