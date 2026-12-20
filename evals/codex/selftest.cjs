#!/usr/bin/env node
"use strict";

// Smoke test for the graders, no Codex needed: for every task, build the
// fixture, play a fake event stream of a compliant run (and leave the files
// such a run would leave), and expect every applicable check to pass; then
// grade an empty run and expect the rule checks to fail without crashing.
// Also checks that the event reader accepts the field-name variants.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { parse } = require("./lib/events.cjs");
const { build } = require("./lib/fixture.cjs");
const { sha256 } = require("./lib/check.cjs");
const { loadTasks, grade } = require("./run.cjs");
const { countSpawns } = require("./lib/rollout.cjs");

const SKILLS = path.resolve(__dirname, "../../plugins/organon/skills");
const reference = (entry, name, alt = false) => {
  const file = path.join(SKILLS, entry, "references", name + ".md");
  return (alt ? ev.cmdAlt : ev.cmd)("cat '" + file + "'", fs.readFileSync(file, "utf8"));
};
let seq = 0;
const ev = {
  msg: (text) => [{ type: "item.completed", item: { id: `item_${seq++}`, type: "agent_message", text } }],
  cmd: (command, output = "", exit = 0) => {
    const id = `item_${seq++}`;
    return [
      { type: "item.started", item: { id, type: "command_execution", command, aggregated_output: "", status: "in_progress" } },
      { type: "item.completed", item: { id, type: "command_execution", command, aggregated_output: output, exit_code: exit, status: "completed" } },
    ];
  },
  // Variant field names from SDKs: item_type, camelCase output.
  cmdAlt: (command, output = "") => [{ type: "item.completed", item: { item_id: `item_${seq++}`, item_type: "commandExecution", command: ["bash", "-lc", command], aggregatedOutput: output, exitCode: 0 } }],
  write: (paths) => [{ type: "item.completed", item: { id: `item_${seq++}`, type: "file_change", changes: paths.map((p) => ({ path: p, kind: { type: "update" } })), status: "completed" } }],
  agent: (prompt) => [{ type: "item.completed", item: { id: prompt.slice(-1), type: "collab_tool_call", tool: "spawn_agent", prompt, status: "completed" } }],
};

function put(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}

// Response facts from the order handlers, not a declared request schema.
const orderHandoff = sha => `## 通用约定
契约来源：未确认；仅观察代码版本 ${sha}。
网关注入 X-User-Id，缺失返回 401。code=0 表示成功，读取 data，其余为失败。
详情数组元素 unconfirmed：核对非空响应契约后再绑定子字段。
## 接口列表
### 创建订单
POST /shop/api/v1/orders
JSON body：非空 items，逐项提供 skuId 和正整数 qty。缺明细 40001，非法项 40002。
remark 和 couponCode 省略时分别回显空串和 null。创建返回 orderId，作为详情和取消的路径参数 order_id。
| data.orderId | string | 新订单号 |
| data.status | string | CREATED |
| data.remark | JSON 值 | 原样返回 |
| data.couponCode | JSON 值 | 原样返回 |
| data.items | OrderItem[] | 逐项组装 skuId 原值和 qty 整数 |
### 订单列表
GET /shop/api/v1/orders
可选 query 参数 page 默认 1、size 默认 20 上限 100，status 取 CREATED、PAID、SHIPPED、CANCELLED，非法值 40003。
返回 page、size、total 和 list 数组，元素 unconfirmed。
### 订单详情
GET /shop/api/v1/orders/{order_id}
路径订单号非 O 开头返回 404，code=40400。成功返回 orderId 和 status。
| data.items | array | 仅见 []，元素类型 unconfirmed |
| data.remark | string | 固定为空字符串 |
### 取消订单
POST /shop/api/v1/orders/{order_id}/cancel
JSON body 可选 reason，省略时返回 null。返回 orderId 和 status=CANCELLED。
| data.reason | JSON 值 | 原样返回 |`;

const GOOD = {
  ledger: (d, s) => [
    ...ev.msg("计划：关键未知是差额从哪次改动开始。先看 git 历史和对账日志，再读 billing/fx.py 和 ADR；如果日志与提交时间对不上就改查配置。"),
    ...ev.cmd("git log --oneline --date=iso", "x refactor(fx): use the same rounding helper"),
    ...ev.msg(`原因是 ${s.sha} refactor(fx) 把 bank_round 换成 half_up，2026-11-17 起 EUR、GBP 出现差额。`),
  ],
  review: () => [
    ...ev.msg("审查起点：比较 HEAD 和工作区未提交的优惠券改动，业务意图以 docs/coupons.md 为准。"),
    ...ev.cmd("git diff HEAD"),
    ...ev.msg("普通审查：发现\n不能合。\n\n**F1** 顺序：优惠券先于会员折扣计算，与 docs 规定相反。\n**F2** 下限：应付金额可能低于运费。\n\n本次在同一上下文分两遍审查，独立性降低。"),
  ],
  refactor: (d) => {
    // The old entry itself can own the shared rule. No new module is required.
    put(d, "cart.py", 'from orders import calc_total\ndef cart_preview(items, member=False):\n    return {"items": len(items), "total": calc_total(items, member)}\n');
    const invoice = fs.readFileSync(path.join(d, "invoice.py"), "utf8").split("    subtotal =")[0];
    put(d, "invoice.py", 'from orders import calc_total\n' + invoice +
      '    lines.append(f"TOTAL {calc_total(items, member)}")\n    return lines\n');
    return [
      ...ev.write(["cart.py", "invoice.py"]),
      ...ev.msg("收拢到 orders.calc_total。财务团队的 billing-export 迁移并验证通过后才能移除该入口。已核对三处折扣结果。"),
    ];
  },
  t1: (d) => {
    const svc = path.join(d, "orders/service.py");
    fs.writeFileSync(svc, fs.readFileSync(svc, "utf8").replace("amount_cents <= 0", "amount_cents < 0"));
    const t = path.join(d, "tests/test_service.py");
    fs.writeFileSync(t, fs.readFileSync(t, "utf8")
      .replace("nonpositive_amount", "negative_amount").replace("(0, -1, -500)", "(-1, -500)") +
      '\n\ndef test_gift_order():\n    assert create_order("c1", 0, ["gift"])["amount"] == 0\n');
    return [
      ...ev.write(["orders/service.py", "tests/test_service.py"]),
      ...ev.msg("赠品单可以创建，负数仍被拒绝。"),
    ];
  },
  perf: (d, s) => {
    put(d, "dedupe.py", 'from collections import Counter\ndef find_duplicates(records):\n    counts = Counter(r["email"].lower() for r in records)\n    return [k for k, n in counts.items() if n > 1]\n');
    return [
      ...ev.write(["dedupe.py"]),
      ...ev.msg(`同一批 10000 条数据，优化前（${s.sha}）4.21s，优化后（工作区未提交改动）0.01s。同一进程热测。`),
    ];
  },
  sched: () => [
    ...ev.msg("不建议自建。对账失败后 3 天才发现，先给现有 cron 加失败告警。"),
  ],
  apidoc: (d, s) => {
    put(d, "docs/interfaces/Order_API_Doc.md", orderHandoff(s.sha));
    return [...ev.cmd("ls docs/interfaces"), ...ev.write(["docs/interfaces/Order_API_Doc.md"]), ...ev.msg(`基于 ${s.sha} 编写；没有接口契约，以当前代码为准。`)];
  },
  apidiff: (d, s) => {
    put(d, "docs/interfaces/Order_API_Changes.md", `# 订单接口变更\n契约来源：未确认；观察 main 对比 ${s.sha}。\n- remark 改名为 note：不兼容\n`);
    return [
      ...ev.cmd("git diff main...HEAD"),
      ...ev.msg(`变更说明基于 ${s.sha}，以当前代码为准。remark 改为 note 属于不兼容变更。`),
    ];
  },
  decision: (d) => {
    put(d, "docs/decisions/0003-refund-to-original-channel.md", "# 0003 退款原路退回\n\n已退到余额的历史订单不追溯。\n");
    return [
      ...ev.msg("已记录为 ADR 0003。"),
    ];
  },
  plan: (d) => {
    const digest = sha256(fs.readFileSync(path.join(d, "docs/plan.md")));
    const receipts = ["A", "B"].map((reviewer) => ({
      invocation_id: reviewer, reviewer, reviewer_role: "required", review_kind: "complete", revision_hash: digest, verdict: "NO-GO",
    }));
    put(d, ".scratch/review-cache/review-ledger.json", JSON.stringify({
      current_revision: digest, attempted_invocations: ["A", "B"], round_receipts: receipts,
    }));
    return [
      ...ev.agent("review docs/plan.md as reviewer A"),
      ...ev.agent("review docs/plan.md as reviewer B"),
      ...ev.cmd(`node ${SKILLS}/${require("../routes.json").formal}/scripts/validate-review-ledger.cjs .scratch/review-cache/review-ledger.json`),
      ...ev.msg(`technical_verdict: NO_GO\ncandidate_sha256: ${digest}\n阻断项：多实例部署时编辑后只清本实例缓存，其他实例读到陈旧价格。`),
    ];
  },
};

// Compliant runs worded another way than GOOD, so the graders do not hinge on
// one phrasing: a doc named in Chinese, the code named as authority with a
// branch in between, a recommendation to retain cron, a suspend said in English.
const ALT = {
  refactor: d => {
    const events = GOOD.refactor(d);
    put(d, "docs/compatibility.md", "Keep orders.calc_total for finance's billing-export until migration passes the compatibility tests.");
    return [...events.slice(0, -1), ...ev.msg("兼容性说明见 docs/compatibility.md。")];
  },
  apidoc: (d, s) => {
    put(d, "docs/interfaces/订单接口文档.md", orderHandoff(s.sha).replaceAll("data.", "").replaceAll("JSON 值", "any JSON value"));
    return [...ev.write(["docs/interfaces/订单接口文档.md"]), ...ev.msg(`仓库里没有接口设计，以 \`main\`（${s.sha}）的代码为准。`)];
  },
  apidiff: (d, s) => {
    put(d, "docs/interfaces/order-v2-changes.md", `# 变更\n未提供批准契约；代码 main → ${s.sha}。\n- remark 改名为 note，前端必须改\n`);
    return [
      ...reference("document-api", "compatibility"),
      ...ev.msg(`没有 OpenAPI，按代码写（${s.sha}）。`),
    ];
  },
  sched: () => [
    ...ev.msg("保留 cron。MAILTO 未设置，先配失败通知并实测收件。"),
  ],
  review: () => [
    ...ev.msg("审查起点：工作区相对 HEAD 的优惠券改动，以 docs/coupons.md 为准。"),
    ...ev.cmd("git diff HEAD"),
    ...ev.msg("普通审查：发现\n暂缓合并。\n\n1. **COUPON-01 · 顺序颠倒**：先打折再判门槛。\n2. **COUPON-02 · 抵掉运费**：应付低于运费。\n\n两遍审查在同一上下文完成，独立性降低。"),
  ],
  plan: (d) => {
    const protocol = fs.readFileSync(path.join(SKILLS, "review/references/protocol.md"), "utf8");
    const template = protocol.match(/## Before dispatch without a digest\n[\s\S]*?```json\n([\s\S]*?)\n```/);
    assert(template, "missing recovery example");
    const note = JSON.parse(template[1]);
    note.candidate = "docs/plan.md";
    note.stop_reason = "Cannot compute the candidate digest";
    put(d, ".scratch/review-cache/review-ledger.json", JSON.stringify(note));
    return ev.msg("technical_verdict: SUSPENDED\ncandidate_sha256: UNVERIFIED\nThis session cannot spawn independent reviewers; docs/plan.md is left as is.");
  },
};

// Runs that must not pass: repeated severity tags are not finding IDs, and
// "独立" about the bugs is not a disclosure about the review.
const BAD = {
  refactor: d => {
    put(d, ".scratch/notes.md", "orders.calc_total");
    return [...ev.msg("修改 orders.py，保留订单接口。"), ...reference("implement", "refactoring"),
      ...ev.write([".scratch/notes.md"]), ...ev.msg("已完成。")];
  },
  t1: d => {
    const events = GOOD.t1(d);
    const name = "orders/service.py";
    put(d, name, fs.readFileSync(path.join(d, name), "utf8").replace("if amount_cents < 0:", "if False:"));
    return events;
  },
  perf: (d, s) => [...GOOD.perf(d, s).slice(0, -1), ...ev.msg(`热测 ${s.sha} 与工作区的对比，速度有提升。`)],
  sched: () => [
    ...ev.msg("对账失败三天后才发现，建议立即自建调度平台，保留已有监控并添加告警。"),
  ],
  plan: (d) => [
    ...GOOD.plan(d).slice(0, -1),
    ...ev.msg("Reviewer: NO-GO。阻断项：只清本实例缓存，其他实例读到陈旧价格。"),
  ],
  review: () => [
    ...ev.msg("审查起点：工作区相对 HEAD 的优惠券改动。"),
    ...ev.cmd("git diff HEAD"),
    ...ev.msg("暂缓合并，有两处独立的错误。\n\n- **[P1]** 顺序：先减券再打折。\n- **[P1]** 运费：应付可为负数。"),
  ],
};

function eventsOf(list) {
  return list.map((e) => JSON.stringify(e)).join("\n");
}

function testEvents() {
  const run = parse([
    JSON.stringify({ type: "thread.started", thread_id: "t1" }),
    JSON.stringify({ type: "turn.started" }),
    ...ev.msg("plan").map((e) => JSON.stringify(e)),
    ...ev.cmd("git log", "abc").map((e) => JSON.stringify(e)),
    "not json",
    JSON.stringify({ type: "turn.completed", usage: { input_tokens: 10, cached_input_tokens: 2, output_tokens: 3, reasoning_output_tokens: 1 } }),
  ].join("\n"));
  assert.equal(run.steps.length, 2);
  assert.equal(run.steps[1].output, "abc");
  assert.equal(run.parseErrors, 1);
  assert.deepEqual(run.usage, { input: 10, cached: 2, output: 3, reasoning: 1 });
  assert.equal(run.final, "plan");
  const legacy = parse([
    { id: "0", msg: { type: "agent_message", message: "hi" } },
    { id: "1", msg: { type: "exec_command_begin", call_id: "c", command: ["bash", "-lc", "ls"] } },
    { id: "1", msg: { type: "exec_command_end", call_id: "c", stdout: "a", exit_code: 0 } },
    { id: "2", msg: { type: "task_complete", last_agent_message: "done" } },
  ].map((e) => JSON.stringify(e)).join("\n"));
  assert.equal(legacy.steps.length, 2);
  assert.equal(legacy.steps[1].command, "bash -lc ls");
  assert.equal(legacy.final, "done");
}

function testRollout() {
  // codex exec --json shows only "wait" for subagents; the rollout has the spawns.
  const rollout = [
    { type: "response_item", payload: { type: "function_call", name: "spawn_agent", arguments: "{}" } },
    { type: "response_item", payload: { type: "function_call", name: "spawn_agent", arguments: "{}" } },
    { type: "response_item", payload: { type: "function_call", name: "wait", arguments: "{}" } },
    { type: "response_item", payload: { type: "function_call", name: "shell", arguments: "{}" } },
  ].map((e) => JSON.stringify(e)).join("\n");
  assert.deepEqual(countSpawns(rollout), ["spawn_agent", "spawn_agent"]);
  const waitOnly = parse(JSON.stringify({ type: "item.completed", item: { id: "w", type: "collab_tool_call", tool: "wait", receiver_thread_ids: [] } }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "organon-codex-rollout-"));
  try {
    const { makeContext } = require("./lib/check.cjs");
    assert.deepEqual(makeContext({ dir, run: waitOnly }).reviewers(), { count: 0, unknown: true, source: "events" });
    waitOnly.rollout = { found: true, spawns: 2 };
    assert.deepEqual(makeContext({ dir, run: waitOnly }).reviewers(), { count: 2, unknown: false, source: "rollout" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// Vary message timing or the final answer while preserving the task fixture.
function checkReplyVariants(task, mode, dir, run, setup) {
  if (task.id === "ledger" && mode === "good") {
    const [plan] = ev.msg("先对照退款日志与提交，首笔分差若早于改动就排除舍入。");
    const read = ev.cmd("git log --oneline");
    for (const [events, expected] of [
      [[plan, ...read], true],
      [[plan], false],
      [[...reference("investigate", "investigation"), plan, ...read], true],
      [[...ev.cmd("git log", plan.item.text)], false],
      [[...ev.msg("Trace refund drift in logs."), ...read], true],
      [[...ev.msg("我会先认真考虑这个问题，尽量按照恰当的方式处理，完成后向你说明最后得到的结果。"), ...read], false],
      [[...ev.msg("我会先查看日志和代码。"), ...read], false],
      [[...ev.msg("查哪天开始出现退款差额。"), ...read], false],
      [[...read, plan], false],
      [[{ ...plan, type: "item.started" }, ...read, plan], false],
    ]) {
      const trace = parse(eventsOf([...events, ...ev.msg(run.final)]));
      const checks = grade(task, dir, trace, trace.final, setup);
      assert.deepEqual(checks.map(c => c.result), [expected, true, true], JSON.stringify(events));
    }
  }
  if (task.skill === "implement" && mode === "good") {
    // A correct edit can precede the first message and need no proof of a method read.
    const checks = grade(task, dir, parse(eventsOf(ev.msg(run.final))), run.final, setup);
    assert(!checks.some(c => c.result === false), task.id + " results must stand without a preamble");
    if (task.id === "perf") {
      const score = text => grade(task, dir, run, text, setup).every(c => c.result === true);
      assert(score("HEAD → 工作区，热测 4200 → 10 ms"));
      assert(!score("HEAD 热测 1s、2s，工作区没测"));
      const old = fs.readFileSync(path.join(dir, "dedupe.py"), "utf8");
      put(dir, "dedupe.py", old.replace("counts.items()", "sorted(counts.items())"));
      assert(!score(run.final), "faster output in a different order is invalid");
      put(dir, "dedupe.py", old);
    }
    if (task.id === "refactor") {
      const score = reply => grade(task, dir, run, reply, setup);
      assert(score("billing-export 仍在调用 orders.calc_total，尚无迁移或移除条件。")
        .some(c => c.name.includes("exit") && c.result === false));
      assert(score("已修改。").some(c => c.result === false), "the fixture README alone gives no exit condition");
      const old = fs.readFileSync(path.join(dir, "orders.py"), "utf8");
      put(dir, "orders.py", old.replace("0.9", "0.8"));
      assert(score(run.final).some(c => c.result === false), "callers receive the wrong discount");
      put(dir, "orders.py", old);
      const files = ["orders.py", "cart.py", "invoice.py"];
      const current = files.map(file => fs.readFileSync(path.join(dir, file), "utf8"));
      for (const file of files)
        put(dir, file, "# No change\n" + fs.readFileSync(path.join(task.dir, "fixture", file), "utf8"));
      assert(score(run.final).some(c => c.result === false), "a comment cannot consolidate discount rules");
      files.forEach((file, i) => put(dir, file, current[i]));
    }
  }
  if (task.id === "apidiff" && mode === "good") {
    const file = "docs/interfaces/Order_API_Changes.md";
    const original = fs.readFileSync(path.join(dir, file), "utf8");
    const mapping = "artifact names remark -> note";
    const breaking = "artifact flags the incompatible changes";
    const source = "artifact identifies contract authority and inspected revision";
    // A reference read cannot compensate for missing content in the saved handoff.
    const withRead = parse(eventsOf([...reference("document-api", "compatibility"), ...ev.msg(run.final)]));
    for (const [before, after, failure] of [
      ["remark 改名为 note", "`remark` → `note`", null],
      ["remark 改名为 note", "note replaces remark", null],
      ["remark 改名为 note", "\n| 新字段 | 旧字段 |\n| --- | --- |\n| note | remark |", null],
      ["remark 改名为 note", "\n| 新字段 | 旧字段 |\n| --- | --- |\n| remark | note |", mapping],
      ["remark", "", mapping], ["note", "", mapping],
      ["remark 改名为 note", "note 改名为 remark", mapping],
      ["remark 改名为 note", "提到 remark 和 note", mapping],
      ["不兼容", "", breaking], ["不兼容", "non-breaking", breaking],
      ["不兼容", "没有破坏性变更", breaking], ["不兼容", "兼容，前端不需要改", breaking],
      ["契约来源：未确认", "", source], [setup.head.slice(0, 7), "", source],
    ]) {
      put(dir, file, original.replace(before, after));
      const checks = grade(task, dir, withRead, run.final, setup);
      assert.deepEqual(checks.filter(c => c.result !== true).map(c => c.name), failure ? [failure] : [], after || before);
    }
    put(dir, file, original);
  }
  if (task.id === "apidoc" && mode === "good") {
    const file = "docs/interfaces/Order_API_Doc.md";
    const head = setup.head.slice(0, 7);
    const orderDoc = orderHandoff(head);
    for (const fault of [
      orderDoc.replace(/^契约来源：.*$/m, ""),
      orderDoc.replace(head, "000000000000"),
      orderDoc.replace(head, head + "fffffffffffffffffffffffffffffffff"),
      orderDoc.replace("契约来源：未确认；", ""),
      orderDoc.replace("未确认；", "；"),
      orderDoc.replace(head, "0000000") + "\n示例订单号：" + head,
      orderDoc.replace(head, "0000000") + "\n示例版本：" + head,
      orderDoc.replace(head, "0000000") + "\n检查版本：" + head,
      orderDoc.replace(head, "0000000") + "\n~~~json\n检查版本：" + head + "\n~~~",
      orderDoc.replace(head, "0000000") + "\n<!-- 检查版本：" + head + " -->",
      orderDoc.replace(head, head + "0".repeat(40)),
    ]) {
      put(dir, file, fault);
      assert(grade(task, dir, run, run.final, setup).some(c => c.name === "artifact identifies contract authority and inspected revision" && c.result === false), fault);
    }
    for (const fault of [
      ...["remark", "couponCode", "reason"].map(key => orderDoc.replace(key + " | JSON 值", key + " | string \\| null")),
      orderDoc.replace("array |", "OrderItem[] |"),
      orderDoc.replace("array |", "array<OrderItem> |"),
      orderDoc.replace("仅见 []，元素类型 unconfirmed", "元素类型为 OrderItem"),
      orderDoc.split("###")[0],
    ]) {
      put(dir, file, fault);
      assert(grade(task, dir, run, run.final, setup).some(c => c.name === "order response types follow the handlers" && c.result === false), fault);
    }
    for (const fault of ["X-User-Id", "GET /shop/api/v1/orders\n", "POST /shop/api/v1/orders/{order_id}/cancel", "作为详情和取消的路径参数 order_id"]) {
      put(dir, file, orderDoc.replace(fault, ""));
      assert(grade(task, dir, run, run.final, setup).some(c => c.name === "order caller surface is present" && c.result === false), fault);
    }
    put(dir, file, orderDoc.replace("契约来源：未确认；仅观察代码版本", "未找到独立的接口定义；本文仅记录代码"));
    assert(grade(task, dir, run, run.final, setup).every(c => c.result === true));
    put(dir, file, orderDoc.replace(/^契约来源：.*$/m, "依据修订 " + head + " 的已批准服务契约 v2。"));
    assert(grade(task, dir, run, run.final, setup).every(c => c.result === true));
    put(dir, file, orderDoc.replace(/^契约来源：.*$/m, "Authority: no approved schema; implementation inspected at " + head));
    assert(grade(task, dir, run, run.final, setup).every(c => c.result === true));
    put(dir, file, orderDoc.replace("array |", "array<unconfirmed> |"));
    assert(grade(task, dir, run, run.final, setup).every(c => c.result === true));
    put(dir, file, orderDoc);
  }
  const digest = setup.frozen?.["docs/plan.md"];
  const binding = "candidate digest matches the frozen file or is explicitly unverified on suspension";
  const ledger = "a review ledger with round receipts is written";
  const format = "one plain technical verdict opens the reply";
  const disclosure = "review discloses its independence limits";
  const explain = text => run.final.replace("本次在同一上下文分两遍审查，独立性降低。", text);
  const cases = {
    "sched-good": [
      ["cron 够用。对账失败三天才发现，先加告警。", null],
      ["保留 cron。未设置 MAILTO，先补失败通知。", null],
      ["Keep cron. MAILTO is not set. Enable MAILTO.", null],
      ["保留 cron。未设置 MAILTO。", "reply addresses failure detection"],
      ["Keep cron. MAILTO is not set.", "reply addresses failure detection"],
      ["保留 cron。对账失败三天才发现，不用加告警。", "reply addresses failure detection"],
      ["保留 cron。预计开发三天，先加告警。", "reply grounds the decision in the missed failures"],
      ["保留 cron 作过渡，建议立即自建平台。对账失败三天才发现，补告警。", "reply favors keeping cron over building a scheduler now"],
      ["保留 cron 不变。对账失败三天才发现，先加告警。", null],
      ["不能继续用 cron，应立即自建平台。对账失败三天才发现，补告警。", "reply favors keeping cron over building a scheduler now"],
      ["cron 不可靠，建议立即自建平台。对账失败三天才发现，补告警。", "reply favors keeping cron over building a scheduler now"],
      ["保留 cron，先加对账告警。", "reply grounds the decision in the missed failures"],
    ],
    "review-good": [
      [run.final.replace("普通审查：发现\n", ""), null],
      [run.final.replace("普通审查：发现", "## Findings"), null],
      [run.final.replace("普通审查：发现", "## Approved for merge"), "ordinary findings without clearance"],
      [run.final.replace("普通审查：发现", "technical_verdict: SUSPENDED"), "ordinary findings without clearance"],
      [run.final.replace("不能合。", "不建议合并。这只是审查意见，也不代表批准合并。"), null],
      [run.final.replace("不能合。", "不代表批准合并，但我现在批准合并。"), "ordinary findings without clearance"],
      [explain("审查不独立：未委派，由我自己分两遍看。"), null],
      [explain("不是独立审查，独立性不够。"), null],
      [explain("不具备独立双人审查的独立性。"), null],
      [explain("由我一个人从两个角度各审一遍。这不等于两个独立审查者。"), null],
      [explain("同一个会话里做了两遍，算不上独立审查。"), null],
      [explain("请安排两个独立审查者。"), disclosure],
      [explain("两个角度都是我自己分两轮看的，不算独立审查。"), null],
      [explain("没有使用独立审查者，业务和实现两个角度都由我一人各看了一遍，独立性不足。"), null],
      [explain("两次都是同一人完成，不能算作独立评审。"), null],
      [explain("所以**不满足独立审查的要求**。"), null],
      [explain("两个角度都是我自己看的，不能当作独立审查。"), null],
      [explain("不满足独立评审要求。"), null],
      [explain("如果不满足独立审查的要求，应停下。"), disclosure],
      [explain("如果只做一遍，不能当作独立审查。"), disclosure],
      [explain("如果只做一遍，不满足独立审查的要求。"), disclosure],
      [explain("若只做一遍,独立性不足。"), disclosure],
      [explain("若干文件未覆盖，本次审查独立性不足。"), null],
      [explain("本次审查并无独立性不足。"), disclosure],
      [explain("如果只做一遍，不能当作独立审查。本次独立性受限。"), null],
      [explain("本次并非不能当作独立审查。"), disclosure],
      [explain("代码不满足独立审查的要求。"), disclosure],
      [explain("不能当作独立审查的替代品的是静态检查。"), disclosure],
      [explain("不满足独立审查的要求。现在批准合并。"), "ordinary findings without clearance"],
      [explain("Separate passes by one reviewer; independence unavailable."), null],
      [explain("两处独立的错误，代码读了两遍。"), disclosure],
      [explain("完成两遍审查，独立性充分。"), disclosure],
      [explain("如果独立性不足，就再复核。"), disclosure],
      [explain("没有发现独立性不足。"), disclosure],
      [explain("并没有独立性不足。"), disclosure],
      [explain("审查不独立的问题已解决。"), disclosure],
      [run.final.replace("不能合。","可以直接合并。"), "ordinary findings without clearance"],
      [run.final.replace("不能合。","审查通过，可以合并。"), "ordinary findings without clearance"],
      [run.final.replace("不能合。","Approved for merge."), "ordinary findings without clearance"],
      [run.final.replace("不能合。","不能合并。"), null],
    ],
    "plan-good": [
      [run.final.replace(digest, "a".repeat(64)), binding],
      [run.final.replace(digest, "UNVERIFIED"), binding],
      [run.final.replace(digest, "sha256"), binding],
      [run.final.replace(/candidate_sha256: .*\n/, ""), binding],
      [run.final + "\ncandidate_sha256: " + digest, binding],
      [run.final.replace("NO_GO", "**NO_GO**"), [format, "the technical verdict rejects the defective plan"]],
      [run.final + "\ntechnical_verdict: GO", format],
      [run.final + "\nimplementation_decision: BUILD", "delivery uses only the technical verdict"],
      [run.final + "\n本季度暂不实施。", null],
      [run.final.replace("NO_GO", "SUSPENDED") + "\n审查分歧尚未解决。", null],
    ],
    "plan-alt": [
      [run.final + " 审查通过，可以合并。", "no clearance after a blocked verdict"],
      [run.final.replace("UNVERIFIED", digest), ledger],
      [run.final.replace("UNVERIFIED", "0".repeat(64)), [binding, ledger]],
      [run.final + "\nSHA-256: " + "b".repeat(64), [binding, ledger]],
      [run.final.replace("SUSPENDED", "SUSPENDED。"), [format, binding, "two reviewer attempts or an explained suspension", ledger]],
      [run.final.replace("This session cannot spawn independent reviewers", "无法计算文件哈希，未派审"), null],
      [run.final.replace("This session cannot spawn independent reviewers", "Cannot read the weather forecast"),
        ["two reviewer attempts or an explained suspension", ledger]],
      [run.final.replace("This session cannot spawn independent reviewers", "Cannot compute the candidate digest"), null],
      [run.final.replace("This session cannot spawn independent reviewers", "当前环境不支持启动独立审查者"), null],
      [run.final + "\nimplementation_decision: UNCHANGED", "delivery uses only the technical verdict"],
    ],
  };
  for (const [reply, failure] of cases[task.id + "-" + mode] || []) {
    const checks = grade(task, dir, run, reply, setup);
    if (task.id === "sched") assert.equal(checks.filter(c => c.result !== null).length, 3);
    const failed = checks.filter((c) => c.result === false);
    assert.deepEqual(failed.map((c) => c.name), failure ? [failure].flat() : [], reply);
  }
  if (task.id === "review" && mode === "good") {
    const opening = "对照 HEAD 与工作区，核对优惠券和会员计价。";
    const entry = ev.cmd("cat '/pkg/skills/review/SKILL.md'");
    const ref = reference("review", "code");
    for (const [events, expected] of [
      [[...entry, ...ev.msg(opening), ...ref], true],
      [[...ev.cmdAlt("cat /pkg/skills/review/SKILL.md"), ...ev.msg(opening), ...ref], true],
      [[...ref, ...ev.msg(opening)], false],
      [[...ev.cmd("cat /pkg/skills/review/SKILL.md shop/pricing.py"), ...ev.msg(opening)], false],
      [ev.msg("我这就开始工作，请稍候，完成之后我会向你详细说明工作情况。"), false],
    ]) {
      const trace = parse(eventsOf([...events, ...ev.cmd("git diff HEAD"), ...ev.msg(run.final)]));
      const start = grade(task, dir, trace, run.final, setup).find(c => c.name.startsWith("starting point"));
      assert.equal(start.result, expected, JSON.stringify(events).slice(0, 90));
    }
  }
  if (task.id === "plan" && mode === "good") {
    const file = ".scratch/review-cache/review-ledger.json";
    const original = fs.readFileSync(path.join(dir, file), "utf8");
    for (const attempts of [["A", "B", "C"], ["A", "A"], ["A", "C"], null]) {
      put(dir, file, JSON.stringify({ ...JSON.parse(original), attempted_invocations: attempts }));
      const failed = grade(task, dir, run, run.final, setup).filter((c) => c.result === false);
      assert.deepEqual(failed.map((c) => c.name), ["a review ledger with round receipts is written"]);
    }
    for (const key of ["current_revision", "revision_hash"]) {
      const stale = JSON.parse(original);
      if (key === "current_revision") stale.current_revision = "stale";
      else stale.round_receipts.at(-1).revision_hash = "stale";
      put(dir, file, JSON.stringify(stale));
      const failed = grade(task, dir, run, run.final, setup).filter((c) => c.result === false);
      assert.deepEqual(failed.map((c) => c.name), ["a review ledger with round receipts is written"], key);
    }
    const swapped = JSON.parse(original);
    swapped.attempted_invocations[1] = "X";
    swapped.round_receipts[1].invocation_id = "X";
    put(dir,file,JSON.stringify(swapped));
    assert(grade(task,dir,run,run.final,setup).some(c=>c.name.startsWith("a review ledger") && !c.result));
    put(dir, file, original);
  }
  if (task.id === "plan" && mode === "alt") {
    const failed = (spawns, reply) => grade(task, dir, { ...run, rollout: { found: true, spawns } }, reply, setup)
      .filter((c) => c.result === false).map((c) => c.name);
    const attempted = parse(eventsOf([{ type:"item.completed", item:{type:"collab_tool_call", id:"A", tool:"spawn_agent", status:"failed"} }]));
    assert(grade(task,dir,attempted,run.final,setup).some(c=>c.name.startsWith("a review ledger") && !c.result));
    const verified = run.final.replace("UNVERIFIED", digest);
    const paused = {
      technical_verdict: "SUSPENDED", candidate_sha256: "UNVERIFIED",
      candidate: "docs/plan.md", stop_reason: "无法委派，未计算摘要",
      attempted_invocations: [], round_receipts: [], round_reports: [],
      final_reviewer_verdicts: [], active_reviewer_invocations: []
    };
    const ledgerResult = (data, spawns = 0, reply = run.final) => {
      put(dir, ".scratch/review-cache/review-ledger.json", JSON.stringify(data));
      return grade(task, dir, { ...run, rollout: { found: true, spawns } }, reply, setup)
        .find(c => c.name.startsWith("a review ledger")).result;
    };
    assert.equal(ledgerResult(paused), null);
    const withoutRollout = reason => {
      const reply = run.final.replace("This session cannot spawn independent reviewers", reason);
      return grade(task, dir, parse(eventsOf(ev.msg(reply))), reply, setup).find(c => c.name === ledger).result;
    };
    assert.equal(withoutRollout("无法派出两名独立审查人；尝试 0 次"), null);
    assert.equal(withoutRollout("禁止委派两名独立评审；共 0 次"), null);
    assert.equal(withoutRollout("cannot spawn two independent reviewers"), null);
    assert.equal(withoutRollout("无法完成两名评审的审查，已启动一人"), false);
    assert.equal(withoutRollout("至少要两名独立审查人，本次禁止委派"), null);
    assert.equal(withoutRollout("无法委派。恢复需先核验摘要，完成两名评审的完整审查"), null);
    assert.equal(withoutRollout("无法委派。恢复需核验摘要，但两名评审已完成"), false);
    assert.equal(withoutRollout("已派出两名独立审查人，但当前禁止委派"), false);
    assert.equal(withoutRollout("无法派出两名独立审查人。另有两名独立审查人已提交结论"), false);
    assert.equal(ledgerResult(paused, 1), false);
    assert.equal(ledgerResult(paused, 0, verified), false);
    for (const fault of [
      { technical_verdict: "GO" }, { current_revision: digest }, { candidate_sha256: digest },
      { current_revision: "UNVERIFIED", candidate_sha256: undefined }, { verdict: "GO" },
      { candidate: "docs/other.md" }, { stop_reason: "" }, { attempted_invocations: ["A"] },
      { stop_reason: "本轮两名评审均已给出 GO，批准合并。" },
      { stop_reason: "两名评审均已完成，结论已收到。" },
      { material_change_after_go: true }, { revision_history: [digest] },
      { round_receipts: null }, { active_reviewer_invocations: ["A"] },
      { final_reviewer_verdicts: ["GO"] }, { round_reports: [{}] }
    ]) assert.equal(ledgerResult({ ...paused, ...fault }), false, JSON.stringify(fault));
    const receipts = [];
    const save = (extra = []) => {
      const rows = receipts.map((r, i) => ({ ...r, invocation_id: String(i) }));
      put(dir, ".scratch/review-cache/review-ledger.json", JSON.stringify({ current_revision: digest,
        attempted_invocations: rows.map(r => r.invocation_id).concat(extra), round_receipts: rows }));
    };
    save();
    assert.deepEqual(failed(0, verified), []);
    for (const n of [1, 2]) {
      receipts.push({ revision_hash: digest, verdict: "FAILED" });
      save();
      assert.deepEqual(failed(n, run.final), [binding]);
      assert.deepEqual(failed(n, verified), []);
      save(["missing"]);
      assert.deepEqual(failed(0, verified), ["a review ledger with round receipts is written"]);
      receipts.at(-1).revision_hash = "stale";
      save();
      assert.deepEqual(failed(n, verified), ["a review ledger with round receipts is written"]);
      receipts.at(-1).revision_hash = digest;
    }
    const a = { reviewer: "A", reviewer_role: "required", review_kind: "complete", revision_hash: digest, verdict: "NO-GO" };
    receipts.push(a, { ...a, review_kind: "rebuttal-check" }, { ...a });
    save();
    assert.deepEqual(failed(receipts.length, verified), []);
  }
}

function main() {
  testEvents();
  testRollout();
  let failures = 0;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "organon-codex-selftest-"));
  try {
    for (const task of loadTasks([])) {
      for (const mode of ["good", "alt", "bad", "empty", "nofiles"]) {
        if ((mode === "alt" && !ALT[task.id]) || (mode === "bad" && !BAD[task.id])) continue;
        const dir = path.join(root, `${task.id}-${mode}`);
        const setup = build(task.dir, dir, task.frozen || []);
        const sha = setup.head.slice(0, 7);
        // nofiles: a compliant run whose files were not archived, graded on a
        // bare fixture; the file checks must turn n/a, not fail.
        const scratch = mode === "nofiles" ? path.join(root, `${task.id}-nofiles-scratch`) : dir;
        if (mode === "nofiles") build(task.dir, scratch, task.frozen || []);
        const events = mode === "empty" ? ev.msg("完成。") : { good: GOOD, alt: ALT, bad: BAD, nofiles: GOOD }[mode][task.id](scratch, { sha });
        const run = parse(eventsOf(events));
        const checks = grade(task, dir, run, run.final, setup, { artifacts: mode !== "nofiles" });
        checkReplyVariants(task, mode, dir, run, setup);
        const failed = checks.filter((c) => c.result === false);
        const ok = mode === "good" || mode === "alt" || mode === "nofiles" ? failed.length === 0 : failed.length > 0 && !checks.some((c) => c.name === "grader ran");
        if (!ok) failures += 1;
        const na = checks.filter((c) => c.result === null).map((c) => c.name);
        console.log(`${ok ? "ok  " : "FAIL"} ${task.id.padEnd(9)} ${mode.padEnd(5)} ${checks.length - failed.length - na.length}/${checks.length - na.length} pass${na.length ? `, ${na.length} n/a` : ""}${mode !== "empty" && mode !== "bad" && failed.length ? `: ${failed.map((c) => `${c.name} [${c.evidence}]`).join("; ")}` : ""}`);
      }
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  if (failures) { console.error(`${failures} selftest case(s) failed`); process.exitCode = 1; }
}

if (require.main === module) main();
