package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

final class Transitions {
    private static final Map<OrderStatus, Set<OrderStatus>> NEXT = new EnumMap<>(OrderStatus.class);

    static {
        NEXT.put(OrderStatus.NEW, EnumSet.of(OrderStatus.PAID, OrderStatus.CANCELLED));
        NEXT.put(OrderStatus.PAID, EnumSet.of(OrderStatus.PACKED, OrderStatus.CANCELLED));
        NEXT.put(OrderStatus.PACKED, EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED));
        NEXT.put(OrderStatus.SHIPPED, EnumSet.of(OrderStatus.DELIVERED));
        NEXT.put(OrderStatus.DELIVERED, EnumSet.noneOf(OrderStatus.class));
        NEXT.put(OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));
    }

    private Transitions() {
    }

    static boolean allowed(OrderStatus from, OrderStatus to) {
        return NEXT.getOrDefault(from, Set.of()).contains(to);
    }
}
