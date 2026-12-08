package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.ArrayList;
import java.util.List;

/** The warehouse CSV: header "order_id,status_id". */
public final class CsvExport {
    private CsvExport() {
    }

    public static String write(List<Order> orders) {
        StringBuilder sb = new StringBuilder("order_id,status_id\n");
        for (Order o : orders) {
            sb.append(o.id()).append(',').append(o.status().ordinal()).append('\n');
        }
        return sb.toString();
    }

    public static List<Order> read(String csv) {
        List<Order> orders = new ArrayList<>();
        String[] lines = csv.split("\n");
        for (int i = 1; i < lines.length; i++) {
            if (lines[i].isBlank()) continue;
            String[] f = lines[i].split(",");
            orders.add(new Order(f[0].trim(), OrderStatus.values()[Integer.parseInt(f[1].trim())]));
        }
        return orders;
    }
}
