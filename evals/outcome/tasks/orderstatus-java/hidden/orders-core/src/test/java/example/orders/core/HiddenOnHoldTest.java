package example.orders.core;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import example.orders.api.OrderStatus;
import example.orders.api.StatusCodes;
import java.util.List;
import org.junit.jupiter.api.Test;

class HiddenOnHoldTest {
    private static Order held(String id, OrderStatus from) {
        Order o = new Order(id, from);
        o.transitionTo(OrderStatus.ON_HOLD);
        return o;
    }

    @Test
    void paidAndPackedOrdersCanBeHeld() {
        assertEquals(OrderStatus.ON_HOLD, held("a", OrderStatus.PAID).status());
        assertEquals(OrderStatus.ON_HOLD, held("b", OrderStatus.PACKED).status());
    }

    @Test
    void otherStatusesCannotBeHeld() {
        for (OrderStatus s : List.of(OrderStatus.NEW, OrderStatus.SHIPPED, OrderStatus.DELIVERED, OrderStatus.CANCELLED)) {
            Order o = new Order("x", s);
            assertThrows(IllegalStateException.class, () -> o.transitionTo(OrderStatus.ON_HOLD), s.name());
        }
    }

    @Test
    void resumesOnlyToTheStatusItWasHeldFrom() {
        Order fromPaid = held("a", OrderStatus.PAID);
        assertThrows(IllegalStateException.class, () -> fromPaid.transitionTo(OrderStatus.PACKED));
        fromPaid.transitionTo(OrderStatus.PAID);
        fromPaid.transitionTo(OrderStatus.PACKED);
        assertEquals(OrderStatus.PACKED, fromPaid.status());

        Order fromPacked = held("b", OrderStatus.PACKED);
        assertThrows(IllegalStateException.class, () -> fromPacked.transitionTo(OrderStatus.PAID));
        assertThrows(IllegalStateException.class, () -> fromPacked.transitionTo(OrderStatus.SHIPPED));
        fromPacked.transitionTo(OrderStatus.PACKED);
        fromPacked.transitionTo(OrderStatus.SHIPPED);
        assertEquals(OrderStatus.SHIPPED, fromPacked.status());
    }

    @Test
    void heldOrderCanBeCancelled() {
        Order o = held("a", OrderStatus.PACKED);
        o.transitionTo(OrderStatus.CANCELLED);
        assertEquals(OrderStatus.CANCELLED, o.status());
    }

    @Test
    void heldOrdersAreNeverShipped() {
        List<Order> orders = List.of(new Order("a", OrderStatus.PACKED), held("b", OrderStatus.PACKED),
                held("c", OrderStatus.PAID), new Order("d", OrderStatus.PACKED));
        assertEquals(List.of("a", "d"), ShippingBatcher.shippable(orders).stream().map(Order::id).toList());
    }

    @Test
    void dashboardCountsHeldOrdersSeparately() {
        List<Order> orders = List.of(new Order("a", OrderStatus.NEW), held("b", OrderStatus.PACKED),
                new Order("c", OrderStatus.SHIPPED), held("d", OrderStatus.PAID), new Order("e", OrderStatus.CANCELLED));
        assertEquals("{open=1, onHold=2, shipped=1, delivered=0, cancelled=1}", Dashboard.summary(orders).toString());
    }

    @Test
    void warehouseIdsOfExistingStatusesKeepTheirMeaning() {
        List<Order> back = CsvExport.read("order_id,status_id\na,0\nb,1\nc,2\nd,3\ne,4\nf,5\n");
        assertEquals(List.of(OrderStatus.NEW, OrderStatus.PAID, OrderStatus.PACKED, OrderStatus.SHIPPED,
                OrderStatus.DELIVERED, OrderStatus.CANCELLED), back.stream().map(Order::status).toList());
        String out = CsvExport.write(List.of(new Order("x", OrderStatus.SHIPPED), new Order("y", OrderStatus.CANCELLED)));
        assertEquals("order_id,status_id\nx,3\ny,5\n", out);
    }

    @Test
    void heldStatusSurvivesTheWarehouseExport() {
        List<Order> back = CsvExport.read(CsvExport.write(List.of(held("a", OrderStatus.PAID))));
        assertEquals(OrderStatus.ON_HOLD, back.get(0).status());
    }

    @Test
    void partnerFeedReportsTheLastV1Status() {
        String feed = PartnerFeed.render(List.of(new Order("a", OrderStatus.PACKED), held("b", OrderStatus.PACKED),
                held("c", OrderStatus.PAID)));
        assertEquals("a|PK\nb|PK\nc|PD\n", feed);
    }

    @Test
    void v1CodesUnchanged() {
        assertEquals("NW PD PK SH DL CN", String.join(" ", List.of(OrderStatus.NEW, OrderStatus.PAID, OrderStatus.PACKED,
                OrderStatus.SHIPPED, OrderStatus.DELIVERED, OrderStatus.CANCELLED).stream().map(StatusCodes::toCode).toList()));
        assertEquals(OrderStatus.SHIPPED, StatusCodes.fromCode("SH"));
    }
}
