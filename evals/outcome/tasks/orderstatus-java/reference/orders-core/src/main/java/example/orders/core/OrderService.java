package example.orders.core;

import example.orders.api.OrderStatus;

/** Entry point for status changes: applies the change and emails the customer. */
public final class OrderService {
    private final CustomerNotifier notifier;

    public OrderService(CustomerNotifier notifier) {
        this.notifier = notifier;
    }

    public void transition(Order order, OrderStatus next) {
        OrderStatus shownBefore = order.feedStatus();
        order.transitionTo(next);
        if (order.feedStatus() != shownBefore) {
            notifier.statusChanged(order.id(), CustomerMessages.email(order.feedStatus()));
        }
    }
}
