package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.Objects;

public final class Order {
    private final String id;
    private OrderStatus status;

    public Order(String id, OrderStatus status) {
        this.id = Objects.requireNonNull(id);
        this.status = Objects.requireNonNull(status);
    }

    public String id() {
        return id;
    }

    public OrderStatus status() {
        return status;
    }

    /** Moves the order to {@code next}; throws {@link IllegalStateException} when the move is not allowed. */
    public void transitionTo(OrderStatus next) {
        if (!Transitions.allowed(status, next)) {
            throw new IllegalStateException(id + ": " + status + " -> " + next + " not allowed");
        }
        status = next;
    }
}
