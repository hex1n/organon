package example.pricing;

import java.math.BigDecimal;
import java.util.List;

/** Price changes from the admin screen and from the nightly import. */
public class PriceAdmin {
    public record PriceRow(String sku, String currency, Tier tier, BigDecimal amount) {
    }

    private final PriceRepository repository;
    private final PriceCache cache;

    public PriceAdmin(PriceRepository repository, PriceCache cache) {
        this.repository = repository;
        this.cache = cache;
    }

    public void updatePrice(String sku, String currency, Tier tier, BigDecimal amount) {
        repository.save(sku, currency, tier, amount);
        cache.invalidate(sku);
    }

    public void importPrices(List<PriceRow> rows) {
        for (PriceRow r : rows) {
            repository.save(r.sku(), r.currency(), r.tier(), r.amount());
        }
    }
}
