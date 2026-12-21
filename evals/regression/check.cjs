// Offline comparison of separately audited discovery receipts. No model calls.
// A complete matrix is necessary, never sufficient, for a release.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const cases = require("../discovery/cases.json");
const sha = text => createHash("sha256").update(text).digest("hex");
const hosts = ["clean", "custom", "linked", "upgrade"];
const runtimes = ["codex", "claude"];
const { profile } = require("../../scripts/baselines.cjs");
const baseline = profile().shipping.revision;
const legacy = profile().historical.revision;

// Observation domains come from the pinned inventories, not the expected answers.
// null represents independently verified abstention, never a missing observation.
const previous = new Set([null, "arche", "diairesis", "dokimasia", "euthyna", "historia", "horos", "ichnos", "kybernesis", "tekton"]);
const current = new Set([null, "design", "document-api", "implement", "investigate", "review"]);
const shipped = new Set([...current, "review-sessions"]);
const shippingCases = cases.map(c => c.id === "sessions" ? { ...c, skill: "review-sessions" } : c);

function compare(report, candidate, tag) {
  const { shipping } = profile(tag);
  // The archived matrix predates the CR boundary. Its original prefix is digest-pinned.
  const archived = tag === "v1.0.0";
  const tasks = archived ? shippingCases.slice(0, 10) : cases;
  const problems = [];
  const digest = s => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
  if (!digest(candidate) || candidate !== report.candidate || ![shipping.revision, legacy].includes(report.baseline))
    throw Error("Wrong candidate or baseline");
  const prior = report.baseline === legacy ? "legacy" : "skill";
  const routes = { before: report.baseline === legacy ? previous : shipped, after: archived ? shipped : current };
  const priorTargets = new Map(shippingCases.map(task => [task.id, task[prior]]));
  const seen = new Set(), receipts = new Set();
  const expected = new Map();
  for (const runtime of runtimes) for (const host of hosts) for (const task of tasks) {
    expected.set([runtime, host, task.id].join("/"), task);
  }
  for (const row of report.rows) {
    if (![row.runtime, row.host, row.id].every(v => typeof v === "string" && v && !v.includes("/")))
      throw Error("Invalid pair key");
    const key = [row.runtime, row.host, row.id].join("/");
    const task = expected.get(key);
    if (!task || seen.has(key)) throw Error("Unknown or repeated pair: " + key);
    seen.add(key);
    for (const side of ["before", "after"]) {
      const obs = row[side];
      if (!obs || !digest(obs.receipt) || receipts.has(obs.receipt)) throw Error("Missing or reused receipt: " + key);
      receipts.add(obs.receipt);
      if (obs.complete !== true || obs.verified !== true || obs.clean !== true ||
          obs.prompt !== sha(task.prompt) || obs.source !== (side === "before" ? report.baseline : candidate) ||
          !digest(obs.conditions) || obs.conditions !== row.before.conditions ||
          !routes[side].has(obs.route) ||
          typeof obs.outcome !== "boolean") problems.push(key + ": invalid " + side);
    }
    if (row.after.route !== task.skill || !row.after.outcome) {
      const lost = row.before.route === priorTargets.get(task.id) && row.before.outcome;
      problems.push(key + (lost ? ": lost pass" : ": missed target"));
    }
  }
  if (seen.size !== expected.size) problems.push((expected.size - seen.size) + " missing pairs");
  return problems;
}

if (require.main === module) {
  const [report, candidate, replay, ...extra] = process.argv.slice(2);
  if (extra.length || (replay !== undefined && replay !== "--replay=v1.0.0")) throw Error("Invalid replay profile");
  if (!report || !candidate) throw Error("Supply audited report path and expected candidate SHA-256");
  const input = JSON.parse(fs.readFileSync(report));
  const problems = compare(input, candidate, replay?.slice(9));
  console.log(problems.length ? problems.join("\n") : "Discovery pairs only vs " + input.baseline + "; audit evidence independently.");
  process.exitCode = problems.length ? 1 : 0;
}
module.exports = { compare, hosts, runtimes, baseline, legacy, shippingCases };
