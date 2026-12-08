# Rates

All amounts are in the shipment currency. `Money` keeps exact decimals; amounts
are rounded only where this document says so.

## 1. Billable weight

The billable weight is rounded **up** to the next 0.5 kg. A parcel always bills
at least 0.5 kg. Exact multiples of 0.5 kg are not rounded further.

## 2. Base price

The base price comes from `RateTable`: a first-kilogram price plus a price per
additional 0.5 kg step, both per zone and service. The zone comes from the first
digit of the destination postcode (see `Zones`).

## 3. Insurance

When the declared value is above 100.00, insurance costs 1% of the part above
100.00, with a minimum charge of 2.00. Insurance is never subject to the fuel
surcharge.

## 4. Fuel surcharge

The fuel surcharge is 8.5% of the sum of the base price and every surcharge
line, excluding insurance.

## 5. Rounding and lines

Every quote line is rounded HALF_UP to cents when it is created. A line computed
from other lines (the fuel surcharge) uses their rounded amounts. The total is
the sum of the lines as shown. Lines appear in this order: BASE, then the
surcharges in the order of section 6, then FUEL, then INSURANCE.

## 6. Planned: dimensional weight and surcharges

Not implemented yet. When implemented, these rules apply:

### 6.1 Dimensional weight

Volumetric weight in kg is length × width × height (cm) divided by 5000 for
EXPRESS and by 6000 for STANDARD. The weight used in section 1 is the larger of
the actual weight and the volumetric weight; the 0.5 kg rounding is applied
after taking the larger one.

### 6.2 Oversize

A parcel is oversize when its longest side is above 120 cm or when its girth is
above 300 cm. Girth is the longest side plus twice each of the other two sides;
dimensions may be given in any order. An oversize parcel gets an OVERSIZE line
of 25.00. A parcel whose longest side is above 175 cm cannot be quoted:
`quote` throws `QuoteException`.

### 6.3 Remote area

When the destination postcode is in the remote-area list (`RemoteAreas`), the
quote gets a REMOTE line of 15% of the base price, at least 4.00.

### 6.4 Quote JSON

The quote JSON gains a `billableWeightKg` field: the billable weight as a string
with one decimal, for example `"2.5"`. It goes after every existing field.
Existing fields keep their names, order and formats.
