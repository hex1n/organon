from __future__ import annotations

from datetime import date

from .models import Lot


def lot_from_wms(row: dict) -> Lot:
    """Map one row of the legacy WMS stock export. PACK is 0 for loose stock."""
    return Lot(
        id=row["LOT"],
        sku=row["SKU"],
        qty=int(row["QTY"]),
        expires=date.fromisoformat(row["EXP"]),
        pack_size=int(row.get("PACK") or 0),
        reserved=int(row.get("RES") or 0),
    )
