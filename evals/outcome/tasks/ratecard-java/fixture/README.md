# parcel-quote

Quote engine for parcel delivery prices. `QuoteCalculator.quote(...)` returns a
`Quote` whose JSON form is consumed by the checkout page and by partner
integrations, so its existing fields are a public contract.

Pricing rules live in [docs/RATES.md](docs/RATES.md); the code follows that
document, and the document wins when they disagree.

Build and test: `mvn -q test` (JDK 17+).
