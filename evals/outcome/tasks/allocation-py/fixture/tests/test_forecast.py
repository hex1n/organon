from datetime import date

from stockpick.forecast import projected_shortfall
from stockpick.legacy import lot_from_wms


def test_one_day_forecast_from_exports():
    lots = [lot_from_wms({"LOT": "w1", "SKU": "A", "QTY": "8", "EXP": "2024-06-01", "PACK": "1"})]
    rows = [{"id": "o1", "sku": "A", "qty": 5}, {"id": "o2", "sku": "A", "qty": 5}]
    assert projected_shortfall(rows, lots, date(2024, 5, 10), 1) == {date(2024, 5, 10): 2}
