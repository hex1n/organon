package example.orders.core;

/** Internal JSON used between our own services. */
public final class OrderJson {
    private OrderJson() {
    }

    public static String write(Order o) {
        return "{\"id\":\"" + o.id() + "\",\"status\":\"" + o.status().name() + "\"}";
    }
}
