package example.orders.core;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import example.orders.api.OrderStatus;
import java.util.List;
import org.junit.jupiter.api.Test;

class OrderLifecycleTest {
    @Test
    void happyPath() {
        Order o = new Order("o1", OrderStatus.NEW);
        o.transitionTo(OrderStatus.PAID);
        o.transitionTo(OrderStatus.PACKED);
        o.transitionTo(OrderStatus.SHIPPED);
        o.transitionTo(OrderStatus.DELIVERED);
        assertEquals(OrderStatus.DELIVERED, o.status());
    }

    @Test
    void cannotSkipPacking() {
        Order o = new Order("o1", OrderStatus.PAID);
        assertThrows(IllegalStateException.class, () -> o.transitionTo(OrderStatus.SHIPPED));
    }

    @Test
    void batcherTakesPackedOrders() {
        List<Order> orders = List.of(new Order("a", OrderStatus.PAID), new Order("b", OrderStatus.PACKED),
                new Order("c", OrderStatus.SHIPPED));
        assertEquals(List.of("b"), ShippingBatcher.shippable(orders).stream().map(Order::id).toList());
    }

    @Test
    void dashboardBuckets() {
        List<Order> orders = List.of(new Order("a", OrderStatus.NEW), new Order("b", OrderStatus.PACKED),
                new Order("c", OrderStatus.SHIPPED), new Order("d", OrderStatus.CANCELLED));
        assertEquals("{open=2, shipped=1, delivered=0, cancelled=1}", Dashboard.summary(orders).toString());
    }

    @Test
    void csvRoundTrip() {
        List<Order> orders = List.of(new Order("a", OrderStatus.PAID), new Order("b", OrderStatus.DELIVERED));
        List<Order> back = CsvExport.read(CsvExport.write(orders));
        assertEquals(OrderStatus.DELIVERED, back.get(1).status());
    }
}
