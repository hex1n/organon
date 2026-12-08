package example.pricing;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Properties;

public record PricingConfig(long cacheTtlSeconds) {
    public static PricingConfig load() {
        Properties p = new Properties();
        try (InputStream in = PricingConfig.class.getResourceAsStream("/pricing.properties")) {
            p.load(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return new PricingConfig(Long.parseLong(p.getProperty("pricing.cache.ttl-seconds")));
    }
}
