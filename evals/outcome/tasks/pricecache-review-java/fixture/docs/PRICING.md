# Pricing rules

- A price depends on the SKU, the currency and the customer tier. Members and
  wholesale customers have their own price lists.
- A bundle SKU costs 90% of the sum of its components' prices in the same
  currency and tier, rounded HALF_UP to cents.
- Coupons are percentage discounts applied at checkout to one customer's cart.
- **Freshness.** Product listing pages may show a price up to 60 seconds old
  (`pricing.cache.ttl-seconds`). Checkout must charge the price in effect at
  the moment of checkout: a price change, whether made in the admin screen or
  by the nightly import, is effective immediately for checkout.
