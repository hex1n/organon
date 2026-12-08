# Allocation rules

`allocate(lines, lots, today)` returns one `Allocation` per order line, in the
order the lines were given.

## Current behaviour (v1)

- A line can only take lots of its own SKU.
- Expired lots are never picked. A lot is expired when `expires < today`; a lot
  expiring today can still be picked.
- Lots are used earliest expiry first.
- A line takes as much as it can from each lot in turn; whatever is missing is
  reported as `short`.

## v2 (to implement)

v2 keeps every v1 rule and adds the following.

1. **Shelf life.** A line may require `min_shelf_days`: a lot is eligible only
   if `(expires - today).days >= min_shelf_days`. Lines without the field
   (or with 0) accept any non-expired lot.
2. **Reserved stock.** `Lot.reserved` units are already promised elsewhere and
   are not available. Available stock is `qty - reserved`.
3. **Tie-breaks.** Among lots with the same expiry, take the lot with less
   available stock first (to clear small lots); if that ties too, the lower
   lot id (string order) first.
4. **Packs.** A lot is picked in whole packs of `pack_size` units. From each
   lot, take the largest multiple of `pack_size` that fits both the lot's
   available stock and the quantity still needed, then continue with the next
   lot. A lot that cannot contribute a whole pack is skipped.
5. **Unsplittable lines.** A line with `splittable=False` must come entirely
   from one lot: take the first eligible lot, in the order above, that can
   supply the full quantity under rule 4. If none can, the line gets no picks
   and its whole quantity is short.
6. **Priority.** Lines with a higher `priority` are served first; equal
   priorities keep their given order. Stock taken by one line is gone for the
   next. Results are still returned in the order the lines were given.
7. **Inputs are not modified.** Callers reuse the same `Lot` objects for
   forecasts, so `allocate` must not change them.
