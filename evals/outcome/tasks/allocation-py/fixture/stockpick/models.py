from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date


@dataclass
class Lot:
    id: str
    sku: str
    qty: int
    expires: date
    pack_size: int = 1
    reserved: int = 0


@dataclass
class Line:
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
