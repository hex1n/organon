from __future__ import annotations

from datetime import date, timedelta

from .allocate import allocate
from .models import Line, Lot


def lines_from_export(rows: list[dict]) -> list[Line]:
    """Order lines from the order export. Optional columns are passed through as given."""
    return [
        Line(
            id=r["id"],
            sku=r["sku"],
            qty=int(r["qty"]),
            min_shelf_days=r.get("min_shelf_days"),
            priority=r.get("priority"),
        )
        for r in rows
    ]


def projected_shortfall(rows: list[dict], lots: list[Lot], start: date, days: int) -> dict[date, int]:
    """Short units per day if today's open orders were picked on each of the next `days` days.

    Every day starts from the same stock, so the same lot objects are passed to every call.
    """
    lines = lines_from_export(rows)
    out = {}
    for n in range(days):
        day = start + timedelta(days=n)
        out[day] = sum(a.short for a in allocate(lines, lots, day))
    return out
