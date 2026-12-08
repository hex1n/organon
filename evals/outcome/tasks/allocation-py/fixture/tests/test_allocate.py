from datetime import date

from stockpick import Line, Lot, allocate

TODAY = date(2024, 5, 10)


def test_earliest_expiry_first():
    lots = [Lot("L2", "A", 10, date(2024, 7, 1)), Lot("L1", "A", 10, date(2024, 6, 1))]
    [a] = allocate([Line("o1", "A", 15)], lots, TODAY)
    assert a.picks == [("L1", 10), ("L2", 5)]
    assert a.short == 0


def test_expired_lots_skipped_and_short_reported():
    lots = [Lot("old", "A", 10, date(2024, 5, 9)), Lot("ok", "A", 3, date(2024, 5, 10))]
    [a] = allocate([Line("o1", "A", 5)], lots, TODAY)
    assert a.picks == [("ok", 3)]
    assert a.short == 2


def test_other_skus_ignored():
    lots = [Lot("b", "B", 10, date(2024, 6, 1))]
    [a] = allocate([Line("o1", "A", 1)], lots, TODAY)
    assert a.picks == []
    assert a.short == 1
