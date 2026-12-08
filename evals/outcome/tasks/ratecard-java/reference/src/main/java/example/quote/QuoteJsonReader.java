package example.quote;

/**
 * Reads amounts back from quote JSON written by {@link Quote#toJson()}. The billing job uses it to
 * reconcile invoices against archived quotes, so it must read every JSON version ever written.
 */
public final class QuoteJsonReader {
    private QuoteJsonReader() {
    }

    /** The quote total, from {@code "total":"7.49"}. */
    public static Money total(String json) {
        return Money.of(stringField(json, "total"));
    }

    /** The zone number. */
    public static int zone(String json) {
        int start = json.indexOf("\"zone\":") + 7;
        int end = json.indexOf(',', start);
        return Integer.parseInt(json.substring(start, end));
    }

    private static String stringField(String json, String name) {
        String key = "\"" + name + "\":\"";
        int start = json.lastIndexOf(key);
        if (start < 0) {
            throw new IllegalArgumentException("no " + name + " in " + json);
        }
        start += key.length();
        return json.substring(start, json.indexOf('"', start));
    }
}
