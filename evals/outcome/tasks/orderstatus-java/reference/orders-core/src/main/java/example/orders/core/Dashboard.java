package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Counts shown on the operations dashboard. */
public final class Dashboard {
    private Dashboard() {
    }

    /** Keys, in display order: open, onHold, shipped, delivered, cancelled. */
    public static Map<String, Long> summary(List<Order> orders) {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("open", 0L);
        counts.put("onHold", 0L);
        counts.put("shipped", 0L);
        counts.put("delivered", 0L);
        counts.put("cancelled", 0L);
        for (Order o : orders) {
            counts.merge(bucket(o.status()), 1L, Long::sum);
        }
        return counts;
    }

    private static String bucket(OrderStatus s) {
        if (s == OrderStatus.CANCELLED) {
            return "cancelled";
        }
        if (s == OrderStatus.ON_HOLD) {
            return "onHold";
        }
        if (s == OrderStatus.DELIVERED) {
            return "delivered";
        }
        if (s == OrderStatus.SHIPPED) {
            return "shipped";
        }
        return "open";
    }
}
