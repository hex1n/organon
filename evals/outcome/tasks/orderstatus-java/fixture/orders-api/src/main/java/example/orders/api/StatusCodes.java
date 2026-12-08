package example.orders.api;

/** Two-letter status codes of partner feed v1. */
public final class StatusCodes {
    private StatusCodes() {
    }

    public static String toCode(OrderStatus status) {
        switch (status) {
            case NEW:
                return "NW";
            case PAID:
                return "PD";
            case PACKED:
                return "PK";
            case SHIPPED:
                return "SH";
            case DELIVERED:
                return "DL";
            case CANCELLED:
                return "CN";
            default:
                throw new IllegalArgumentException("no v1 code for " + status);
        }
    }

    public static OrderStatus fromCode(String code) {
        for (OrderStatus s : OrderStatus.values()) {
            try {
                if (toCode(s).equals(code)) {
                    return s;
                }
            } catch (IllegalArgumentException ignored) {
                // statuses without a v1 code are never parsed from the feed
            }
        }
        throw new IllegalArgumentException("unknown code " + code);
    }
}
