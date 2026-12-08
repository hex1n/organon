package example.orders.core;

import static org.junit.jupiter.api.Assertions.assertEquals;

import example.orders.api.OrderStatus;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class HiddenCustomerFacingTest {
    private final List<String> sent = new ArrayList<>();
    private final OrderService svc = new OrderService((id, msg) -> sent.add(id + " " + msg));

    @Test
    void holdingSendsNoEmail() {
        Order o = new Order("o1", OrderStatus.PAID);
        svc.transition(o, OrderStatus.ON_HOLD);
        assertEquals(List.of(), sent);
    }

    @Test
    void resumingSendsNoEmail() {
        Order o = new Order("o1", OrderStatus.PACKED);
        svc.transition(o, OrderStatus.ON_HOLD);
        svc.transition(o, OrderStatus.PACKED);
        assertEquals(List.of(), sent);
    }

    @Test
    void cancellingAHeldOrderEmailsCancelled() {
        Order o = new Order("o1", OrderStatus.PAID);
        svc.transition(o, OrderStatus.ON_HOLD);
        svc.transition(o, OrderStatus.CANCELLED);
        assertEquals(List.of("o1 Your order status: Cancelled"), sent);
    }

    @Test
    void trackingPageShowsTheStatusTheOrderWasHeldFrom() {
        Order o = new Order("o2", OrderStatus.PACKED);
        o.transitionTo(OrderStatus.ON_HOLD);
        assertEquals("Order o2: Packed", TrackingPage.statusLine(o));
    }
}
