package example.usage;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class RepositoryTest {
    @Test
    void exportCountsEveryEventInTheWindow() {
        InMemoryUsageRepository repo = new InMemoryUsageRepository();
        Instant t = Instant.parse("2024-03-01T00:00:00Z");
        for (int i = 0; i < 1200; i++) {
            repo.add("a1", t.plusSeconds(i), 10);
        }
        repo.add("a2", t, 10);
        assertEquals(1200, MonthlyExport.count(repo, "a1", t, t.plusSeconds(86400)));
    }
}
