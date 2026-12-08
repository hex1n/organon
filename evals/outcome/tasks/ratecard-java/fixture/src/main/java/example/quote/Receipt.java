package example.quote;

import java.util.List;

/** Plain-text receipt printed at the counter: one row per charge, then the total. */
public final class Receipt {
    private Receipt() {
    }

    public static String render(Quote q) {
        List<QuoteLine> lines = q.lines();
        StringBuilder sb = new StringBuilder();
        row(sb, "Shipping", lines.get(0).amount());
        row(sb, "Fuel", lines.get(1).amount());
        if (lines.size() > 2) {
            row(sb, "Insurance", lines.get(2).amount());
        }
        row(sb, "Total", q.total());
        return sb.toString();
    }

    private static void row(StringBuilder sb, String label, Money amount) {
        sb.append(String.format("%-12s%10s%n", label, amount));
    }
}
