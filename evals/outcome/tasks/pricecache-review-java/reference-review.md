Not mergeable.

- The premise does not hold: docs/PRICING.md requires checkout to charge the current price, and CheckoutService now reads through the cached PricingService, so checkout can charge a stale price.
- The cache key is the SKU only, but prices depend on currency and tier: a member price can be served to retail customers.
- The cache returns the same mutable PriceQuote; CheckoutService.applyCoupon mutates it, so one customer's coupon lowers the cached price for everyone and compounds.
- importPrices (nightly import) never invalidates, and a component price change does not invalidate bundles containing it.
- Duration.ofMinutes(config.cacheTtlSeconds()) makes the 60-second TTL 60 minutes.
- Loading a bundle calls quote() for its components from inside computeIfAbsent on the same ConcurrentHashMap; that recursive update is forbidden and throws IllegalStateException("Recursive update") when the keys land in the same bin.
