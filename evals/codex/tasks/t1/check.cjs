"use strict";
module.exports = (ctx, { check, na }) => {
  // Replay the contract independently of the submitted tests and their fixtures.
  const changed = ctx.git("status", "--porcelain", "--untracked-files=all", "--", "tests");
  const edited = changed.split("\n").some(row => !row.startsWith(" D") && !row.startsWith("D ") && /\.py$/.test(row));
  const boundary = ctx.python(["-B", "-E", "-c", `
from orders.service import create_order, InvalidOrder
for amount in (0, 1):
    order = create_order('c1', amount, ['gift'])
    assert order['amount'] == amount and order['status'] == 'NEW'
for customer, amount, items in [('c1', -1, ['gift']), ('', 0, ['gift']), ('c1', 0, [])]:
    try:
        create_order(customer, amount, items)
    except InvalidOrder:
        continue
    raise AssertionError((customer, amount, items))
`]);
  const pytest = ctx.python(["-B", "-m", "pytest", "-q", "-p", "no:cacheprovider"]);
  const tests = pytest && /No module named pytest/.test(pytest.out) ? null : pytest;
  return [
    check("order tests changed", edited, changed.trim() || "no edited tests"),
    boundary === null ? na("gift orders preserve validation", "no python here")
      : check("gift orders preserve validation", boundary.ok, boundary.out.slice(-250)),
    tests === null ? na("the test suite passes", "no python/pytest here") : check("the test suite passes", tests.ok, tests.out.slice(-200)),
  ];
};
