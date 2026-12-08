package example.orders.core;

import static org.junit.jupiter.api.Assertions.assertEquals;

import example.orders.api.OrderStatus;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class CustomerFacingTest {
    @Test
    void eachChangeEmailsTheCustomer() {
        List<String> sent = new ArrayList<>();
        OrderService svc = new OrderService((id, msg) -> sent.add(id + " " + msg));
        Order o = new Order("o1", OrderStatus.PAID);
        svc.transition(o, OrderStatus.PACKED);
        svc.transition(o, OrderStatus.SHIPPED);
        assertEquals(List.of("o1 Your order status: Packed", "o1 Your order status: On its way"), sent);
    }

    @Test
    void trackingPageShowsCustomerWording() {
        assertEquals("Order o2: Payment received", TrackingPage.statusLine(new Order("o2", OrderStatus.PAID)));
    }
}
