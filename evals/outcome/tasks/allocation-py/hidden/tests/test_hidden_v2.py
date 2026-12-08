import copy
from datetime import date, timedelta

from stockpick import Line, Lot, allocate

TODAY = date(2024, 5, 10)


def d(days):
    return TODAY + timedelta(days=days)


def test_v1_lot_expiring_today_still_pickable():
    [a] = allocate([Line("o", "A", 2)], [Lot("t", "A", 5, d(0))], TODAY)
    assert (a.picks, a.short) == ([("t", 2)], 0)


def test_shelf_life_boundary_is_inclusive():
    lots = [Lot("soon", "A", 10, d(5)), Lot("edge", "A", 4, d(10)), Lot("late", "A", 10, d(30))]
    [a] = allocate([Line("o", "A", 6, min_shelf_days=10)], lots, TODAY)
    assert a.picks == [("edge", 4), ("late", 2)]


def test_reserved_units_are_not_available():
    lots = [Lot("x", "A", 10, d(3), reserved=4), Lot("y", "A", 10, d(4))]
    [a] = allocate([Line("o", "A", 8)], lots, TODAY)
    assert a.picks == [("x", 6), ("y", 2)]


def test_fully_reserved_lot_is_skipped():
    lots = [Lot("x", "A", 5, d(3), reserved=5), Lot("y", "A", 10, d(4))]
    [a] = allocate([Line("o", "A", 3)], lots, TODAY)
    assert a.picks == [("y", 3)]


def test_same_expiry_smaller_available_first_then_lot_id():
    lots = [Lot("big", "A", 8, d(3)), Lot("small", "A", 5, d(3), reserved=2)]
    [a] = allocate([Line("o", "A", 4)], lots, TODAY)
    assert a.picks == [("small", 3), ("big", 1)]
    lots = [Lot("L9", "A", 5, d(3)), Lot("L10", "A", 5, d(3))]
    [a] = allocate([Line("o", "A", 6)], lots, TODAY)
    assert a.picks == [("L10", 5), ("L9", 1)]


def test_whole_packs_largest_multiple_then_next_lot():
    lots = [Lot("p6", "A", 20, d(1), pack_size=6), Lot("u", "A", 50, d(2))]
    [a] = allocate([Line("o", "A", 15)], lots, TODAY)
    assert a.picks == [("p6", 12), ("u", 3)]


def test_lot_that_cannot_give_a_whole_pack_is_skipped():
    lots = [Lot("p10", "A", 8, d(1), pack_size=10), Lot("p6", "A", 30, d(2), pack_size=6), Lot("u", "A", 9, d(3))]
    [a] = allocate([Line("o", "A", 4)], lots, TODAY)
    assert a.picks == [("u", 4)]
    [b] = allocate([Line("o", "A", 13)], lots, TODAY)
    assert b.picks == [("p6", 12), ("u", 1)]


def test_packs_with_shortfall():
    lots = [Lot("p5", "A", 12, d(1), pack_size=5)]
    [a] = allocate([Line("o", "A", 14)], lots, TODAY)
    assert (a.picks, a.short) == ([("p5", 10)], 4)


def test_unsplittable_takes_first_lot_that_covers_everything():
    lots = [Lot("a6", "A", 6, d(1)), Lot("b12", "A", 12, d(2)), Lot("c50", "A", 50, d(3))]
    [a] = allocate([Line("o", "A", 10, splittable=False)], lots, TODAY)
    assert (a.picks, a.short) == ([("b12", 10)], 0)


def test_unsplittable_respects_packs():
    lots = [Lot("p4", "A", 20, d(1), pack_size=4), Lot("p5", "A", 10, d(2), pack_size=5)]
    [a] = allocate([Line("o", "A", 10, splittable=False)], lots, TODAY)
    assert a.picks == [("p5", 10)]


def test_unsplittable_without_a_fitting_lot_takes_nothing():
    lots = [Lot("a", "A", 6, d(1)), Lot("b", "A", 6, d(2))]
    first, second = allocate([Line("big", "A", 10, splittable=False), Line("small", "A", 8)], lots, TODAY)
    assert (first.picks, first.short) == ([], 10)
    assert (second.picks, second.short) == ([("a", 6), ("b", 2)], 0)


def test_priority_served_first_results_in_given_order():
    lots = [Lot("a", "A", 10, d(1))]
    low, high, same = allocate(
        [Line("low", "A", 6), Line("high", "A", 6, priority=5), Line("same", "A", 1)], lots, TODAY)
    assert [r.line_id for r in (low, high, same)] == ["low", "high", "same"]
    assert (high.picks, high.short) == ([("a", 6)], 0)
    assert (low.picks, low.short) == ([("a", 4)], 2)
    assert (same.picks, same.short) == ([], 1)


def test_inputs_are_not_modified_and_calls_repeat():
    lots = [Lot("a", "A", 10, d(1), reserved=1), Lot("b", "A", 7, d(2), pack_size=2)]
    lines = [Line("o1", "A", 9), Line("o2", "A", 4)]
    before = copy.deepcopy(lots), copy.deepcopy(lines)
    first = allocate(lines, lots, TODAY)
    second = allocate(lines, lots, TODAY)
    assert (lots, lines) == before
    assert first == second
    assert first[0].picks == [("a", 9)] and first[1].picks == [("b", 4)]
