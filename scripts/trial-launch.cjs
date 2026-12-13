// macOS offline trials only. Never retry without the OS policy. The Node
// audit channel is telemetry, not the enforcement mechanism.
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const git = "/Library/Developer/CommandLineTools/usr/bin/git";
const sandbox = "/usr/bin/sandbox-exec";
const sha = data => createHash("sha256").update(data).digest("hex");

function policy(collector) {
  return `(version 1)
(deny default)
(allow process-exec (literal (param "NODE"))${collector ? "" : ' (literal (param "GIT"))'})
${collector ? "" : "(allow process-fork)"}
(allow sysctl-read)
(allow signal (target self))
(allow file-read* file-map-executable
  (subpath "/System") (subpath "/usr") (subpath "/opt/homebrew/Cellar")
  (subpath "/opt/homebrew/opt") (subpath "/Library/Developer/CommandLineTools/usr")
  (literal "/opt/homebrew/etc/openssl@3/openssl.cnf")
  (literal "/") (literal "/dev/random") (literal "/dev/urandom"))
(allow file-read* file-write* (literal "/dev/null"))
(allow file-read-metadata (literal "/private") (literal "/private/tmp") (literal (param "ROOT")))
(allow file-read* (subpath (param "CODE")) (subpath (param "INPUT")))
(allow file-read* file-write* (subpath (param "OUTPUT")))`;
}

const observer = `
  const fs = require("node:fs");
  const dc = require("node:diagnostics_channel");
  const send = record => fs.writeSync(3, JSON.stringify(record) + "\\n");
  for (const scope of ["fs", "child", "worker", "addon", "ffi"]) {
    dc.channel("node:permission-model:" + scope).subscribe(({permission, resource}) =>
      send([permission, resource]));
  }
  // Record attempts before the pinned collector's fs calls. Scope this
  // instrumentation to its known CommonJS surface; it is not an OS tracer.
  const path = require("node:path");
  for (const key of ["existsSync", "readdirSync", "statSync", "createReadStream", "readFileSync", "writeFileSync"]) {
    const call = fs[key];
    fs[key] = function (file, ...rest) {
      if (typeof file !== "string") send(["unsupported", key]);
      else if (path.resolve(file) !== process.argv[1]) send([key, path.resolve(file)]);
      return call.call(this, file, ...rest);
    };
  }
  send(["start"]);
  process.on("exit", () => send(["end"]));
`;

function launch(root, mode, entry, digest, args, expectedAccess = []) {
  assert.equal(process.platform, "darwin");
  assert(["installer", "collector"].includes(mode));
  const collector = mode === "collector";
  assert(/^\/private\/tmp\/organon-preflight-[A-Za-z0-9]{6}$/u.test(root));
  const code = path.join(root, "code");
  const input = path.join(root, "input");
  const out = path.join(root, "out");
  for (const dir of [root, code, input, out]) {
    const s = fs.lstatSync(dir);
    assert(s.isDirectory() && s.uid === process.getuid() && !(s.mode & 0o077));
    assert.equal(fs.realpathSync(dir), dir);
  }
  const file = path.join(code, entry);
  assert(path.basename(entry) === entry && entry.endsWith(".cjs"));
  for (const [name, expected] of [[file, digest], [path.join(code, "observe.cjs"), sha(observer)]]) {
    const st = fs.lstatSync(name);
    assert(st.isFile() && st.nlink === 1);
    assert.equal(sha(fs.readFileSync(name)), expected);
  }
  const flags = collector ? ["--permission-audit", "--allow-fs-read=" + code, "--allow-fs-read=" + input,
    "--allow-fs-write=" + out, "--require", path.join(code, "observe.cjs")] : [];
  const env = { LC_ALL: "C", PATH: path.dirname(git), GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null", GIT_CEILING_DIRECTORIES: root, GIT_NO_REPLACE_OBJECTS: "1" };
  const result = spawnSync(sandbox, [
    "-D", "ROOT=" + root, "-D", "NODE=" + process.execPath, "-D", "GIT=" + git, "-D", "CODE=" + code,
    "-D", "INPUT=" + input, "-D", "OUTPUT=" + out, "-p", policy(collector),
    process.execPath, ...flags, file, ...args,
  ], { cwd: out, env, stdio: ["ignore", "pipe", "pipe", "pipe"], encoding: "utf8", timeout: 15000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.signal || result.stderr);
  assert.equal(result.stderr, "");
  const trace = result.output[3].split("\n").filter(Boolean).map(line => JSON.parse(line));
  if (collector) {
    assert.deepEqual(trace.shift(), ["start"]);
    assert.deepEqual(trace.pop(), ["end"]);
  } else assert.equal(trace.length, 0);
  if (!isDeepStrictEqual(trace, expectedAccess)) {
    const error = new Error("Unexpected access during session trial");
    error.code = "TRIAL_ACCESS";
    error.trace = trace;
    error.stdout = result.stdout;
    throw error;
  }
  return { stdout: result.stdout, trace };
}

module.exports = { launch, observer, sha, policy, git, sandbox };
