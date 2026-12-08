from __future__ import annotations

from datetime import date

from .models import Allocation, Line, Lot


def allocate(lines: list[Line], lots: list[Lot], today: date) -> list[Allocation]:
    """Allocate lots to order lines. See docs/ALLOCATION.md."""
    usable = sorted((lot for lot in lots if lot.expires >= today), key=lambda lot: lot.expires)
    results = []
    for line in lines:
        need = line.qty
        alloc = Allocation(line.id)
        for lot in usable:
            if need == 0:
                break
            if lot.sku != line.sku or lot.qty == 0:
                continue
            take = min(lot.qty, need)
            lot.qty -= take
            need -= take
            alloc.picks.append((lot.id, take))
        alloc.short = need
        results.append(alloc)
    return results
