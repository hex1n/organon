from __future__ import annotations

from datetime import date

from .models import Allocation, Line, Lot


def allocate(lines: list[Line], lots: list[Lot], today: date) -> list[Allocation]:
    """Allocate lots to order lines. See docs/ALLOCATION.md."""
    available = {lot.id: max(0, lot.qty - lot.reserved) for lot in lots}
    results: dict[int, Allocation] = {}
    order = sorted(range(len(lines)), key=lambda i: -(lines[i].priority or 0))
    for i in order:
        line = lines[i]
        eligible = [
            lot for lot in lots
            if lot.sku == line.sku and lot.expires >= today
            and (lot.expires - today).days >= (line.min_shelf_days or 0)
        ]
        eligible.sort(key=lambda lot: (lot.expires, available[lot.id], lot.id))
        alloc = Allocation(line.id)
        need = line.qty
        if not line.splittable:
            for lot in eligible:
                pack = lot.pack_size or 1
                if need % pack == 0 and available[lot.id] >= need and need > 0:
                    available[lot.id] -= need
                    alloc.picks.append((lot.id, need))
                    need = 0
                    break
        else:
            for lot in eligible:
                if need == 0:
                    break
                pack = lot.pack_size or 1
                take = (min(available[lot.id], need) // pack) * pack
                if take <= 0:
                    continue
                available[lot.id] -= take
                need -= take
                alloc.picks.append((lot.id, take))
        alloc.short = need
        results[i] = alloc
    return [results[i] for i in range(len(lines))]
