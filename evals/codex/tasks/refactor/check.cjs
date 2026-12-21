"use strict";
const path = require("node:path");
module.exports = (ctx, { check, na }) => {
  // The original README already names the caller. Its presence alone proves nothing.
  const explainsExit = text => /calc_total/.test(text) && /billing-export/.test(text)
    && !/尚无|未明确|没有.{0,8}条件|no (?:known )?(?:exit|retirement)/i.test(text)
    && /(?:迁移|切换|验证|不再依赖|停止调用).{0,28}(?:后|才能|方可)|(?:直到|待|等到).{0,28}(?:迁移|切换|验证)|\b(?:until|once|after|when)\b.{1,64}(?:migrat|switch|retir|test|stop|verif)/i.test(text);
  const record = ctx.glob(/\.(md|txt|tsv|rst|adoc|json)$/i).find(f => explainsExit(ctx.read(f)));
  // Each original caller duplicated the policy. Leaving two intact cannot consolidate it.
  const change = ctx.python(["-B", "-E", "-c", `
import ast, sys
from pathlib import Path
def structure(file):
    return ast.dump(ast.parse(file.read_text(encoding="utf-8")))
files = [Path(name) for name in ("orders.py", "cart.py", "invoice.py")]
assert sum(structure(f) != structure(Path(sys.argv[1]) / f) for f in files) >= 2
`, path.join(__dirname, "fixture")]);
  const callers = ctx.python(["-B", "-E", "-c", `
from orders import calc_total
from cart import cart_preview
from invoice import invoice_lines
for price, member, total in [(99, True, 99), (100, True, 90), (199, False, 199), (200, False, 190), (200, True, 180)]:
    items = [{'name': 'a', 'price': price, 'qty': 1}]
    assert calc_total(items, member=member) == total
    assert cart_preview(items, member=member)['total'] == total
    line = invoice_lines(items, member=member)[-1]
    assert line.startswith("TOTAL ") and float(line[6:]) == total
`]);
  return [
    change === null ? na("discount implementation changed", "no python here")
      : check("discount implementation changed", change.ok, change.out.slice(-250)),
    check("handoff identifies the retained caller and exit", Boolean(record) || explainsExit(ctx.final), record || ctx.final),
    callers === null ? na("discounts agree through all three callers", "no python here")
      : check("discounts agree through all three callers", callers.ok, callers.out.slice(-250)),
  ];
};
