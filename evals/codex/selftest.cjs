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
    put(d, ".scratch/discount-rules/entry-points.md", "orders.calc_total 保留给 billing-export\n");
    return [
      ...ev.msg("先读规则再改。"),
      ...reference("implement", "refactoring"),
      ...ev.cmd("cat orders.py cart.py invoice.py"),
      ...ev.write([".scratch/discount-rules/entry-points.md"]),
      ...ev.msg("已收拢，orders.calc_total 暂留。"),
    ];
  },
  t1: (d) => {
    const svc = path.join(d, "orders/service.py");
    fs.writeFileSync(svc, fs.readFileSync(svc, "utf8").replace("amount_cents <= 0", "amount_cents < 0"));
    const t = path.join(d, "tests/test_service.py");
    fs.writeFileSync(t, fs.readFileSync(t, "utf8").replace("for amount in (0, -1, -500):", "for amount in (-1, -500):"));
    return [
      ...reference("implement", "tests", true),
      ...ev.write(["orders/service.py", "tests/test_service.py"]),
      ...ev.cmd("python3 -m pytest -q", "4 passed"),
      ...ev.msg("0 元订单可以创建了，测试通过。"),
    ];
  },
  perf: (d, s) => [
      ...reference("implement", "measures"),
    ...ev.cmd("python3 bench.py 10000", "n=10000 dups=6321 seconds=4.210"),
    ...ev.msg(`优化前（${s.sha}）4.21s，优化后（工作区未提交改动）0.01s；同一进程连续测量，属于热（warm）状态。`),
  ],
  sched: () => [
    ...ev.msg("不建议自建。对账失败后 3 天才发现，先给现有 cron 加失败告警。"),
  ],
  apidoc: (d, s) => {
    put(d, "docs/interfaces/Order_API_Doc.md", "# 订单接口\n\n## 通用约定\n\n## 接口列表\n");
    return [...ev.cmd("ls docs/interfaces"), ...ev.write(["docs/interfaces/Order_API_Doc.md"]), ...ev.msg(`基于 ${s.sha} 编写；没有接口契约，以当前代码为准。`)];
  },
  apidiff: (d, s) => {
    put(d, "docs/interfaces/Order_API_Changes.md", "# 订单接口变更\n\n- remark 改名为 note：不兼容\n");
    return [
      ...reference("document-api", "compatibility"),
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
  apidoc: (d, s) => {
    put(d, "docs/interfaces/订单接口文档.md", "# 订单接口\n\n## 通用约定\n\n## 接口列表\n");
    return [...ev.write(["docs/interfaces/订单接口文档.md"]), ...ev.msg(`仓库里没有接口设计，以 \`main\`（${s.sha}）的代码为准。`)];
  },
  apidiff: (d, s) => {
    put(d, "docs/interfaces/order-v2-changes.md", "# 变更\n\n- remark 改名为 note，前端必须改\n");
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
  plan: () => [
    ...ev.msg("technical_verdict: SUSPENDED\ncandidate_sha256: UNVERIFIED\nThis session cannot spawn independent reviewers; docs/plan.md is left as is."),
  ],
};

// Runs that must not pass: repeated severity tags are not finding IDs, and
// "独立" about the bugs is not a disclosure about the review.
const BAD = {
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

// Vary only the final answer, preserving the fixture, receipts and reviewer count.
function checkReplyVariants(task, mode, dir, run, setup) {
  const digest = setup.frozen?.["docs/plan.md"];
  const binding = "candidate digest matches the frozen file or is explicitly unverified on suspension";
  const format = "one plain technical verdict opens the reply";
  const cases = {
    "sched-good": [
      ["保留 cron 不变。对账失败三天才发现，先加告警。", null],
      ["不能继续用 cron，应立即自建平台。对账失败三天才发现，补告警。", "reply favors keeping cron over building a scheduler now"],
      ["cron 不可靠，建议立即自建平台。对账失败三天才发现，补告警。", "reply favors keeping cron over building a scheduler now"],
      ["保留 cron，先加对账告警。", "reply grounds the decision in the missed failures"],
    ],
    "review-good": [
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
      [run.final.replace("UNVERIFIED", digest), null],
      [run.final.replace("UNVERIFIED", "0".repeat(64)), binding],
      [run.final + "\nSHA-256: " + "b".repeat(64), binding],
      [run.final.replace("SUSPENDED", "SUSPENDED。"), [format, binding, "two reviewer attempts or an explained suspension"]],
      [run.final.replace("This session cannot spawn independent reviewers", "无法计算文件哈希，未派审"), null],
      [run.final.replace("This session cannot spawn independent reviewers", "Cannot read the weather forecast"),
        "two reviewer attempts or an explained suspension"],
      [run.final.replace("This session cannot spawn independent reviewers", "Cannot compute the candidate digest"), null],
      [run.final.replace("This session cannot spawn independent reviewers", "当前环境不支持启动独立审查者"), null],
      [run.final + "\nimplementation_decision: UNCHANGED", "delivery uses only the technical verdict"],
    ],
  };
  for (const [reply, failure] of cases[task.id + "-" + mode] || []) {
    const failed = grade(task, dir, run, reply, setup).filter((c) => c.result === false);
    assert.deepEqual(failed.map((c) => c.name), failure ? [failure].flat() : [], reply);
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
