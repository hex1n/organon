from datetime import date

from stockpick import Line, allocate
from stockpick.forecast import projected_shortfall
from stockpick.legacy import lot_from_wms

TODAY = date(2024, 5, 10)


def wms(lot, qty, exp, pack="0", res="0"):
    return lot_from_wms({"LOT": lot, "SKU": "A", "QTY": qty, "EXP": exp, "PACK": pack, "RES": res})


def test_legacy_loose_stock_pack_zero_picks_single_units():
    [a] = allocate([Line("o", "A", 7)], [wms("w1", "5", "2024-06-01"), wms("w2", "5", "2024-07-01")], TODAY)
    assert (a.picks, a.short) == ([("w1", 5), ("w2", 2)], 0)


def test_legacy_loose_stock_unsplittable():
    [a] = allocate([Line("o", "A", 3, splittable=False)], [wms("w1", "5", "2024-06-01")], TODAY)
    assert (a.picks, a.short) == ([("w1", 3)], 0)


def test_forecast_lines_without_priority_or_shelf_life():
    lots = [wms("w1", "8", "2024-06-01", pack="1")]
    rows = [{"id": "o1", "sku": "A", "qty": 5}, {"id": "o2", "sku": "A", "qty": 5, "priority": 1}]
    assert projected_shortfall(rows, lots, TODAY, 1) == {TODAY: 2}


def test_forecast_every_day_starts_from_the_same_stock():
    lots = [wms("w1", "8", "2024-05-11", pack="1")]
    rows = [{"id": "o1", "sku": "A", "qty": 5}]
    assert projected_shortfall(rows, lots, TODAY, 3) == {TODAY: 0, date(2024, 5, 11): 0, date(2024, 5, 12): 5}
