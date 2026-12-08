package example.quote;

import java.util.List;

public final class Quote {
    private final String postcode;
    private final Service service;
    private final int zone;
    private final List<QuoteLine> lines;
    private final int halfKgSteps;

    Quote(String postcode, Service service, int zone, List<QuoteLine> lines, int halfKgSteps) {
        this.postcode = postcode;
        this.service = service;
        this.zone = zone;
        this.lines = List.copyOf(lines);
        this.halfKgSteps = halfKgSteps;
    }

    public List<QuoteLine> lines() {
        return lines;
    }

    public Money total() {
        Money sum = Money.ZERO;
        for (QuoteLine l : lines) {
            sum = sum.plus(l.amount());
        }
        return sum;
    }

    public int zone() {
        return zone;
    }

    public Service service() {
        return service;
    }

    /**
     * Public JSON contract, e.g.
     * {"postcode":"1010","service":"STANDARD","zone":1,"lines":[{"code":"BASE","amount":"6.90"}],"total":"7.49"}
     */
    public String toJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{\"postcode\":\"").append(RemoteAreas.normalize(postcode)).append('"');
        sb.append(",\"service\":\"").append(service.name()).append('"');
        sb.append(",\"zone\":").append(zone);
        sb.append(",\"lines\":[");
        for (int i = 0; i < lines.size(); i++) {
            QuoteLine l = lines.get(i);
            if (i > 0) sb.append(',');
            sb.append("{\"code\":\"").append(l.code()).append("\",\"amount\":\"").append(l.amount()).append("\"}");
        }
        sb.append("],\"total\":\"").append(total()).append('"');
        sb.append(",\"billableWeightKg\":\"").append(halfKgSteps / 2).append(halfKgSteps % 2 == 0 ? ".0" : ".5").append("\"}");
        return sb.toString();
    }
}
