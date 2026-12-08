package example.orders.core;

/** Sends the customer an email about their order. */
public interface CustomerNotifier {
    void statusChanged(String orderId, String message);
}
