package example.orders.core;

/** The customer's order tracking page. */
public final class TrackingPage {
    private TrackingPage() {
    }

    public static String statusLine(Order o) {
        return "Order " + o.id() + ": " + CustomerMessages.label(o.feedStatus());
    }
}
