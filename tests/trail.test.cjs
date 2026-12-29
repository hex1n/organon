// Contract tests for scripts/trail.cjs.
//
// Fixture rows are invented but copy the shapes of a real trail kept on a
// business repository: absolute Windows evidence paths into the task folder,
// a full commit SHA, Chinese prose cells, and result cells such as "17/17" and
// "N13/N14" that contain a slash without being paths.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawn, spawnSync } = require("node:child_process");

const { appendRow, checkTrail, COLUMNS } = require("../plugins/organon/tools/trail.cjs");

const SCRIPT = path.join(__dirname, "..", "plugins", "organon", "tools", "trail.cjs");
const HEADER = COLUMNS.join("\t");

function tempTrail(dir = fs.mkdtempSync(path.join(os.tmpdir(), "ichnos-"))) {
  const scratch = path.join(dir, ".scratch");
  fs.mkdirSync(scratch, { recursive: true });
  const folder = fs.mkdtempSync(path.join(scratch, "20260101-sample-task-"));
  fs.writeFileSync(path.join(folder, "focused.log"), "ok\n");
  return { dir, folder, trail: path.join(folder, "decision-trail.tsv") };
}

// Only the committed source and history are shared. Each test writes its own task folder.
let repository;
function tempRepo() {
  repository ??= createRepo();
  return { ...tempTrail(repository.dir), sha: repository.sha };
}

function createRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ichnos-"));
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  git("init", "-q");
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "src", "Rule.java"), "class Rule {}\n");
  git("add", ".");
  git("-c", "user.email=t@example.invalid", "-c", "user.name=t", "commit", "-qm", "init");
  const sha = git("rev-parse", "HEAD").trim();
  return { dir, sha };
}

test("append writes the header once, stamps a parseable local time and flattens cells", () => {
  const { trail } = tempTrail();
  const when = new Date(2026, 0, 2, 3, 4, 5, 7);
  appendRow(trail, ["plan", "选定方案 A\tover B", "line one\nline two", "focused.log", "tests green 3/3"], when);
  appendRow(trail, ["verify", "=SUM(A1)", "-1 day", "@cmd", "+ok"], when);
  const lines = fs.readFileSync(trail, "utf8").split("\n");
  assert.equal(lines[0], HEADER);
  assert.equal(lines.filter((line) => line === HEADER).length, 1);
  const first = lines[1].split("\t");
  assert.match(first[0], /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.007[+-]\d\d:\d\d$/u);
  assert.equal(Date.parse(first[0]), when.getTime());
  assert.deepEqual(first.slice(1), ["plan", "选定方案 A over B", "line one line two", "focused.log", "tests green 3/3"]);
  assert.deepEqual(lines[2].split("\t").slice(1), ["verify", "'=SUM(A1)", "'-1 day", "'@cmd", "'+ok"]);
  assert.equal(lines[3], "");
});

test("append refuses a row with the wrong number of cells", () => {
  const { trail } = tempTrail();
  assert.throws(() => appendRow(trail, ["plan", "decision", "reason", "evidence"]), /takes 5 cells/u);
  assert.equal(fs.existsSync(trail), false);
});

test("check passes real-shaped rows whose evidence resolves", () => {
  const { trail, sha, folder } = tempRepo();
  appendRow(trail, ["start", "接续修复；此前没有 trail 行", "", path.join(folder, "focused.log"), "25例复现8失败"]);
  appendRow(trail, ["approach", "复用已有提交的修复", "同源修复已存在", sha, "N13/N14 待重跑"]);
  appendRow(trail, ["verify", "变异全部检出", "每个故障一条断言", "`src/Rule.java:1`, focused.log 48/48; https://example.invalid/pr/1", "17/17 detected"]);
  const { problems, counts } = checkTrail(trail);
  assert.deepEqual(problems, []);
  assert.deepEqual(counts, { rows: 3, resolved: 4, unchecked: 1, superseded: 0 });
});

test("check names each row whose structure or evidence is wrong", () => {
  const { trail, folder } = tempRepo();
  appendRow(trail, ["verify", "ran focused tests", "", "`missing.log`", "green"]);
  appendRow(trail, ["approach", "kept commit", "", "0badc0ffee1234", "kept"]);
  appendRow(trail, ["verify", "ran gate", "", path.join(folder, "gone", "gate.log"), "green"]);
  appendRow(trail, ["plan", "chose B", "", "pixel-diff 0", ""]);
  fs.appendFileSync(trail, "2026-01-02T03:04:05+08:00\tplan\tonly four\tcells\n");
  const { problems } = checkTrail(trail);
  assert.deepEqual(problems.map((problem) => problem.replace(/ \([^)]*\)/u, "")), [
    "line 2: evidence does not resolve: missing.log",
    "line 3: evidence does not resolve: 0badc0ffee1234",
    `line 4: evidence does not resolve: ${path.join(folder, "gone", "gate.log")}`,
    "line 5: empty result",
    "line 6: 4 cells, expected 6",
  ]);
});

test("check skips the evidence of a row a correction supersedes and still checks the correction", () => {
  // Shape from a real trail: a row cited a scratch file that a later rename moved.
  const { trail, folder } = tempTrail();
  const moved = appendRow(trail, ["plan", "wait for the naming answer", "", "`old-name.tsv`", "open"], new Date(2026, 0, 2, 3, 4, 5)).split("\t")[0];
  const replaced = appendRow(trail, ["verify", "ran focused tests", "", "`missing.log`", "green"], new Date(2026, 0, 2, 3, 4, 6)).split("\t")[0];
  // A pivot names the design it replaces; that row's evidence still has to resolve.
  appendRow(trail, ["pivot", `user replaced the approach of ${replaced}`, "", "focused.log", "done"]);
  appendRow(trail, ["correction", `supersedes ${moved}: file renamed`, "", path.join(folder, "focused.log"), "superseded"]);
  appendRow(trail, ["correction", `supersedes ${moved} again`, "", "`gone.log`", "superseded"]);
  const { problems, counts } = checkTrail(trail);
  assert.deepEqual(problems.map((problem) => problem.replace(/ \([^)]*\)/u, "")), [
    "line 3: evidence does not resolve: missing.log",
    "line 6: evidence does not resolve: gone.log",
  ]);
  assert.equal(counts.superseded, 1);
});

test("check rejects a correction whose timestamp names no row or several rows", () => {
  // Shape from a real trail: rows appended in one batch shared a second, before timestamps carried milliseconds.
  const { trail } = tempTrail();
  fs.writeFileSync(trail, [
    COLUMNS.join("\t"),
    "2026-01-02T03:04:05+08:00\tverify\tfirst of a batch\t\t`gone-a.log`\tgreen",
    "2026-01-02T03:04:05+08:00\tverify\tsecond of a batch\t\t`gone-b.log`\tgreen",
    "2026-01-02T03:04:09+08:00\tcorrection\tsupersedes 2026-01-02T03:04:05 and 2026-01-02T03:04:07\t\tfocused.log\tsuperseded",
    "",
  ].join("\n"));
  const { problems, counts } = checkTrail(trail);
  assert.deepEqual(problems.map((problem) => problem.replace(/ \([^)]*\)/u, "")), [
    "line 4: correction names 2026-01-02T03:04:05, which matches 2 rows",
    "line 4: correction names 2026-01-02T03:04:07, which matches 0 rows",
    "line 2: evidence does not resolve: gone-a.log",
    "line 3: evidence does not resolve: gone-b.log",
  ]);
  assert.equal(counts.superseded, 0);

  // Shape from a real trail: a correction named a timestamp no row had, and a later correction withdrew it.
  const wrong = fs.readFileSync(trail, "utf8").split("\n")[3].split("\t")[0];
  appendRow(trail, ["correction", `supersedes ${wrong}: it named rows that cannot be told apart`, "", "focused.log", "superseded"]);
  const withdrawn = checkTrail(trail);
  assert.deepEqual(withdrawn.problems.map((problem) => problem.replace(/ \([^)]*\)/u, "")), [
    "line 2: evidence does not resolve: gone-a.log",
    "line 3: evidence does not resolve: gone-b.log",
  ]);
  assert.equal(withdrawn.counts.superseded, 1);
});

test("check rejects a trail whose header is not the six columns", () => {
  const { trail } = tempTrail();
  fs.writeFileSync(trail, "ts\tphase\tdecision\twhy\tevidence\tresult\n");
  assert.deepEqual(checkTrail(trail).problems, ["line 1: header must be timestamp | phase | decision | reason | evidence | result"]);
});

test("parallel appenders to an open trail leave every row whole", async () => {
  // The lead agent opens the trail before delegating; delegated writers only append.
  const { trail } = tempTrail();
  appendRow(trail, ["plan", "dispatch writers", "", "focused.log", "open"]);
  const writers = Array.from({ length: 12 }, (_, index) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, "append", trail, `w${index}`, `decision ${index} ${"x".repeat(3000)}`, "r", "e", "ok"]);
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`writer ${index} exited ${code}`))));
  }));
  await Promise.all(writers);
  const lines = fs.readFileSync(trail, "utf8").split("\n").filter(Boolean);
  assert.equal(lines[0], HEADER);
  assert.equal(lines.length, 14);
  const phases = lines.slice(2).map((line) => {
    const cells = line.split("\t");
    assert.equal(cells.length, 6);
    return cells[1];
  });
  assert.deepEqual(phases.sort(), Array.from({ length: 12 }, (_, index) => `w${index}`).sort());
});

test("the CLI exits 1 with FAIL lines and 0 with a PASS line", () => {
  const { trail } = tempTrail();
  const run = () => spawnSync(process.execPath, [SCRIPT, "check", trail], { encoding: "utf8" });
  spawnSync(process.execPath, [SCRIPT, "append", trail, "plan", "chose A", "simpler", "focused.log", "open"]);
  assert.equal(run().status, 0);
  assert.match(run().stdout, /^PASS: 1 rows, 1 evidence pointers resolve/u);
  // The log exists when the row is written and is removed afterwards, as a cleanup would.
  const log = path.join(path.dirname(trail), "absent.log");
  fs.writeFileSync(log, "ok\n");
  spawnSync(process.execPath, [SCRIPT, "append", trail, "verify", "ran it", "", "`absent.log`", "green"]);
  fs.unlinkSync(log);
  const failed = run();
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /^FAIL: line 3 \([^)]*\): evidence does not resolve: absent\.log$/mu);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "bogus"]).status, 2);
});

function runAppend(trail, evidence) {
  return spawnSync(process.execPath, [SCRIPT, "append", trail, "pivot", "改存公网地址", "用户推翻设计", evidence, "open"], { encoding: "utf8" });
}

test("the append command writes nothing when an evidence pointer does not resolve", () => {
  // Shape from real rows: a file in another repository cited by bare name beside a pointer that does resolve.
  const { trail, sha } = tempRepo();
  const refused = runAppend(trail, "focused.log; act Missing.java:27");
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /Missing\.java:27/u);
  assert.doesNotMatch(refused.stderr, /focused\.log/u);
  assert.equal(fs.existsSync(trail), false);

  const kept = runAppend(trail, `focused.log; \`src/Rule.java:1\`; ${sha}; https://example.invalid/pr/1; 设计第 9 行`);
  assert.equal(kept.status, 0, kept.stderr);
  const before = fs.readFileSync(trail, "utf8");
  assert.equal(before.split("\n").filter(Boolean).length, 2);
  assert.equal(runAppend(trail, "0badc0ffee1234").status, 1);
  assert.equal(fs.readFileSync(trail, "utf8"), before);
  assert.deepEqual(checkTrail(trail).problems, []);
});

test("the append command resolves evidence for a task folder that does not exist yet", () => {
  const { dir } = tempRepo();
  const outside = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ichnos-other-")), "other-repo-notes.txt");
  fs.writeFileSync(outside, "kept elsewhere\n");
  const trail = path.join(dir, ".scratch", "20260102-new-task", "decision-trail.tsv");
  const first = runAppend(trail, `src/Rule.java:1; ${outside}:1`);
  assert.equal(first.status, 0, first.stderr);
  assert.deepEqual(checkTrail(trail).problems, []);
});

test("a Git Bash drive path resolves on Windows", { skip: process.platform !== "win32" }, () => {
  // Shape from a real refusal: a cell holding two pointers reached Node with its /c/... path unconverted.
  const { trail, folder } = tempRepo();
  const posix = path.join(folder, "focused.log").replace(/^([A-Za-z]):\\/u, (_, drive) => `/${drive.toLowerCase()}/`).replace(/\\/gu, "/");
  assert.match(posix, /^\/[a-z]\//u);
  const kept = runAppend(trail, `src/Rule.java:1; ${posix}`);
  assert.equal(kept.status, 0, kept.stderr);
  assert.deepEqual(checkTrail(trail).problems, []);
  assert.equal(runAppend(trail, `${posix}.gone`).status, 1);
});

test("the append command accepts a commit it cannot check when the trail sits outside a repository", () => {
  // Shape from a real trail: the task folder was in a plain workspace and its rows cited commits of other repositories.
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "ichnos-plain-"));
  fs.writeFileSync(path.join(folder, "note.log"), "ok\n");
  const trail = path.join(folder, "decision-trail.tsv");
  const kept = runAppend(trail, "02710fa1 note.log");
  assert.equal(kept.status, 0, kept.stderr);
  assert.deepEqual(checkTrail(trail).counts, { rows: 1, resolved: 1, unchecked: 1, superseded: 0 });
});
