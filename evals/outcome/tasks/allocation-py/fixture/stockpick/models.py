from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date


@dataclass
class Lot:
    """A stock lot. `pack_size` is the number of units per pack. Lots imported from the
    legacy WMS (see `legacy.lot_from_wms`) carry `pack_size=0` for loose stock, which
    means the same as 1."""

    id: str
    sku: str
    qty: int
    expires: date
    pack_size: int = 1
    reserved: int = 0


@dataclass
class Line:
    """An order line. Lines built from the order export (see `forecast.py`) may carry
    None for `min_shelf_days` and `priority` when the export leaves them out."""

    id: str
    sku: str
    qty: int
    min_shelf_days: int = 0
    splittable: bool = True
    priority: int = 0


@dataclass
class Allocation:
    line_id: str
    picks: list[tuple[str, int]] = field(default_factory=list)
    short: int = 0
