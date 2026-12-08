package example.orders.app;

import example.orders.core.CsvExport;
import example.orders.core.Dashboard;
import example.orders.core.Order;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/** Usage: summary &lt;orders.csv&gt; */
public final class Main {
    public static void main(String[] args) throws IOException {
        if (args.length != 2 || !args[0].equals("summary")) {
            System.err.println("usage: summary <orders.csv>");
            System.exit(2);
        }
        List<Order> orders = CsvExport.read(Files.readString(Path.of(args[1])));
        for (Map.Entry<String, Long> e : Dashboard.summary(orders).entrySet()) {
            System.out.println(e.getKey() + ": " + e.getValue());
        }
    }
}
