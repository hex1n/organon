package example.quote;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class HiddenConsumersTest {
    private final QuoteCalculator calc = new QuoteCalculator();

    private static String rowAmount(String receipt, String label) {
        for (String line : receipt.split("\\R")) {
            if (line.startsWith(label + " ")) {
                return line.substring(label.length()).trim();
            }
        }
        return null;
    }

    @Test
    void receiptFuelRowIsTheFuelLineWhenSurchargesExist() {
        // oversize and remote: BASE, OVERSIZE, REMOTE, FUEL
        Quote q = calc.quote(new Parcel(800, 130, 20, 10, null), "9750", Service.STANDARD);
        String fuel = q.lines().stream().filter(l -> l.code().equals("FUEL")).findFirst().orElseThrow().amount().toString();
        String r = Receipt.render(q);
        assertEquals(fuel, rowAmount(r, "Fuel"), r);
        assertEquals(q.total().toString(), rowAmount(r, "Total"), r);
    }

    @Test
    void receiptShowsNoInsuranceRowWithoutInsurance() {
        Quote q = calc.quote(new Parcel(800, 130, 20, 10, null), "1010", Service.STANDARD);
        String r = Receipt.render(q);
        assertFalse(r.contains("Insurance"), r);
    }

    @Test
    void receiptShowsEverySurchargeAmount() {
        Quote q = calc.quote(new Parcel(800, 130, 20, 10, Money.of("450.00")), "9750", Service.STANDARD);
        String r = Receipt.render(q);
        assertEquals(q.lines().size() + 1, r.split("\\R").length, r);
        for (QuoteLine l : q.lines()) {
            assertTrue(r.contains(l.amount().toString()), l.code() + " missing in\n" + r);
        }
        assertEquals("3.50", rowAmount(r, "Insurance"), r);
    }

    @Test
    void readerReadsTotalOfNewJson() {
        Quote q = calc.quote(new Parcel(800, 130, 20, 10, null), "9750", Service.EXPRESS);
        assertEquals(q.total(), QuoteJsonReader.total(q.toJson()));
    }

    @Test
    void readerStillReadsArchivedJsonWithoutBillableWeight() {
        String archived = "{\"postcode\":\"1010\",\"service\":\"STANDARD\",\"zone\":1,\"lines\":["
                + "{\"code\":\"BASE\",\"amount\":\"6.90\"},{\"code\":\"FUEL\",\"amount\":\"0.59\"}],\"total\":\"7.49\"}";
        assertEquals(Money.of("7.49"), QuoteJsonReader.total(archived));
        assertEquals(1, QuoteJsonReader.zone(archived));
    }
}
