package example.orders.core;

import example.orders.api.StatusCodes;
import java.util.List;

/** Partner status feed v1: one "orderId|code" line per order. */
public final class PartnerFeed {
    private PartnerFeed() {
    }

    public static String render(List<Order> orders) {
        StringBuilder sb = new StringBuilder();
        for (Order o : orders) {
            sb.append(o.id()).append('|').append(StatusCodes.toCode(o.feedStatus())).append('\n');
        }
        return sb.toString();
    }
}
