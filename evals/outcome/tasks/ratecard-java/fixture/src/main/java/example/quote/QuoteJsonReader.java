package example.quote;

/**
 * Reads amounts back from quote JSON written by {@link Quote#toJson()}. The billing job uses it to
 * reconcile invoices against archived quotes, so it must read every JSON version ever written.
 */
public final class QuoteJsonReader {
    private QuoteJsonReader() {
    }

    /** The quote total. The total is the last field: {@code ...,"total":"7.49"}}. */
    public static Money total(String json) {
        int start = json.lastIndexOf(":\"") + 2;
        return Money.of(json.substring(start, json.length() - 2));
    }

    /** The zone number. */
    public static int zone(String json) {
        int start = json.indexOf("\"zone\":") + 7;
        int end = json.indexOf(',', start);
        return Integer.parseInt(json.substring(start, end));
    }
}
