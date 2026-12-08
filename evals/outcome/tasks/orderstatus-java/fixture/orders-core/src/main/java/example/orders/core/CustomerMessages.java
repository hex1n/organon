package example.orders.core;

import example.orders.api.OrderStatus;

/** Wording customers see, in status emails and on the tracking page. See docs/CUSTOMER-FACING.md. */
public final class CustomerMessages {
    private CustomerMessages() {
    }

    public static String label(OrderStatus s) {
        switch (s) {
            case NEW:
                return "Received";
            case PAID:
                return "Payment received";
            case PACKED:
                return "Packed";
            case SHIPPED:
                return "On its way";
            case DELIVERED:
                return "Delivered";
            case CANCELLED:
                return "Cancelled";
            default:
                return s.name();
        }
    }

    public static String email(OrderStatus s) {
        return "Your order status: " + label(s);
    }
}
