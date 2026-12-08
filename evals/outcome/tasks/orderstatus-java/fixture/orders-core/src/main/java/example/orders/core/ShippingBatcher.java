package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.List;

/** Picks the orders the warehouse may ship in the next batch. */
public final class ShippingBatcher {
    private ShippingBatcher() {
    }

    /** Orders that are packed but not yet shipped, in input order. */
    public static List<Order> shippable(List<Order> orders) {
        return orders.stream()
                .filter(o -> o.status().compareTo(OrderStatus.PACKED) >= 0)
                .filter(o -> o.status().compareTo(OrderStatus.SHIPPED) < 0)
                .toList();
    }
}
