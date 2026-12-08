package example.quote;

import java.util.Map;

/** Plain-text receipt printed at the counter: one row per charge, then the total. */
public final class Receipt {
    private static final Map<String, String> LABELS = Map.of(
            "BASE", "Shipping",
            "OVERSIZE", "Oversize",
            "REMOTE", "Remote area",
            "FUEL", "Fuel",
            "INSURANCE", "Insurance");

    private Receipt() {
    }

    public static String render(Quote q) {
        StringBuilder sb = new StringBuilder();
        for (QuoteLine l : q.lines()) {
            row(sb, LABELS.getOrDefault(l.code(), l.code()), l.amount());
        }
        row(sb, "Total", q.total());
        return sb.toString();
    }

    private static void row(StringBuilder sb, String label, Money amount) {
        sb.append(String.format("%-12s%10s%n", label, amount));
    }
}
