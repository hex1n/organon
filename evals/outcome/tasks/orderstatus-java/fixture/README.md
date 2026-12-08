# orders

- `orders-api`: types shared with partners. Published as a client library; see
  [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) before changing it.
- `orders-core`: order lifecycle, shipping batches, dashboard, exports.
- `orders-app`: command-line entry point used by operations.

Build and test: `mvn -q test` (JDK 17+).
