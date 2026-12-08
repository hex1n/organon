package example.quote;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ConsumersTest {
    private final QuoteCalculator calc = new QuoteCalculator();

    @Test
    void receiptRows() {
        Quote q = calc.quote(new Parcel(800, 20, 15, 10, Money.of("450.00")), "1010", Service.STANDARD);
        String r = Receipt.render(q);
        assertTrue(r.contains("Shipping          6.90"), r);
        assertTrue(r.contains("Fuel              0.59"), r);
        assertTrue(r.contains("Insurance         3.50"), r);
        assertTrue(r.contains("Total            10.99"), r);
    }

    @Test
    void readsTotalAndZoneBack() {
        Quote q = calc.quote(new Parcel(800, 20, 15, 10, null), "6300", Service.EXPRESS);
        assertEquals(q.total(), QuoteJsonReader.total(q.toJson()));
        assertEquals(3, QuoteJsonReader.zone(q.toJson()));
    }
}
