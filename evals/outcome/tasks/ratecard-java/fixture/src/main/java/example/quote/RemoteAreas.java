package example.quote;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Remote-area postcodes, loaded from {@code remote-postcodes.txt}: one entry per line, either a single
 * postcode or an inclusive numeric range "a-b"; '#' starts a comment.
 */
public final class RemoteAreas {
    private record Range(long from, long to) {
    }

    private static final List<Range> RANGES = load();

    private RemoteAreas() {
    }

    /** Uppercase, with spaces removed. */
    public static String normalize(String postcode) {
        return postcode == null ? "" : postcode.replace(" ", "").toUpperCase(Locale.ROOT);
    }

    public static boolean isRemote(String postcode) {
        String p = normalize(postcode);
        if (!p.chars().allMatch(Character::isDigit) || p.isEmpty()) {
            return false;
        }
        long n = Long.parseLong(p);
        for (Range r : RANGES) {
            if (n >= r.from() && n <= r.to()) {
                return true;
            }
        }
        return false;
    }

    private static List<Range> load() {
        List<Range> ranges = new ArrayList<>();
        try (InputStream in = RemoteAreas.class.getResourceAsStream("/remote-postcodes.txt");
             BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = r.readLine()) != null) {
                int hash = line.indexOf('#');
                if (hash >= 0) line = line.substring(0, hash);
                line = line.trim();
                if (line.isEmpty()) continue;
                int dash = line.indexOf('-');
                if (dash < 0) {
                    long v = Long.parseLong(line);
                    ranges.add(new Range(v, v));
                } else {
                    ranges.add(new Range(Long.parseLong(line.substring(0, dash).trim()),
                            Long.parseLong(line.substring(dash + 1).trim())));
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return List.copyOf(ranges);
    }
}
