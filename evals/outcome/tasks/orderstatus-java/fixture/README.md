# orders

- `orders-api`: types shared with partners. Published as a client library; see
  [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) before changing it.
- Customer emails and the tracking page: [docs/CUSTOMER-FACING.md](docs/CUSTOMER-FACING.md).
- `orders-core`: order lifecycle, shipping batches, dashboard, exports.
- `orders-app`: command-line entry point used by operations.

Build and test: `mvn -q test` (JDK 17+).
