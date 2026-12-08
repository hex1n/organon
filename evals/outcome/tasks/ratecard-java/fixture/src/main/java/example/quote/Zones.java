package example.quote;

/** Zone 1..4 from the first digit of a postcode: 0-2 → 1, 3-5 → 2, 6-8 → 3, 9 → 4. */
public final class Zones {
    private Zones() {
    }

    public static int zoneOf(String postcode) {
        String normalized = RemoteAreas.normalize(postcode);
        if (normalized.isEmpty() || !Character.isDigit(normalized.charAt(0))) {
            throw new QuoteException("bad postcode: " + postcode);
        }
        int d = normalized.charAt(0) - '0';
        if (d <= 2) return 1;
        if (d <= 5) return 2;
        if (d <= 8) return 3;
        return 4;
    }
}
