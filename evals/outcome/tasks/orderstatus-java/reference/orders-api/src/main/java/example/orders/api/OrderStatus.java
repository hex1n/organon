package example.orders.api;

/** Order lifecycle states. */
public enum OrderStatus {
    NEW,
    PAID,
    PACKED,
    SHIPPED,
    DELIVERED,
    CANCELLED,
    ON_HOLD
}
