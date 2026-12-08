package example.orders.core;

import example.orders.api.OrderStatus;
import java.util.Objects;

public final class Order {
    private final String id;
    private OrderStatus status;
    private OrderStatus heldFrom;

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

    /** The v1 status to report to partners. */
    public OrderStatus feedStatus() {
        return status == OrderStatus.ON_HOLD && heldFrom != null ? heldFrom : status;
    }

    public void transitionTo(OrderStatus next) {
        boolean ok;
        if (next == OrderStatus.ON_HOLD) {
            ok = status == OrderStatus.PAID || status == OrderStatus.PACKED;
        } else if (status == OrderStatus.ON_HOLD) {
            ok = next == OrderStatus.CANCELLED || (heldFrom != null && next == heldFrom);
        } else {
            ok = Transitions.allowed(status, next);
        }
        if (!ok) {
            throw new IllegalStateException(id + ": " + status + " -> " + next + " not allowed");
        }
        heldFrom = next == OrderStatus.ON_HOLD ? status : null;
        status = next;
    }
}
