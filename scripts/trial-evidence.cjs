// P2 only: calibrate evidence expectations on the pinned publisher bytes.
// These are fixed fixtures, never a runner for arbitrary commands or trails.
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { deflateSync } = require("node:zlib");

// Build exactly two Git objects. No init templates, user identity, shared
// object store or untracked Git-generated files enter the cleanup manifest.
function repository(put) {
  function object(type, body) {
    const bytes = Buffer.from(type + " " + Buffer.byteLength(body) + "\0" + body);
    const id = createHash("sha1").update(bytes).digest("hex");
    put("work/.git/objects/" + id.slice(0, 2) + "/" + id.slice(2), deflateSync(bytes));
    return id;
  }
  const tree = object("tree", "");
  const author = "Fixture <trial@example.invalid> 1700000000 +0000";
  const id = object("commit", `tree ${tree}\nauthor ${author}\ncommitter ${author}\n\nFixture\n`);
  put("work/.git/HEAD", "ref: refs/heads/trial\n");
  put("work/.git/refs/heads/trial", id + "\n");
  put("work/.git/config", "[core]\n\trepositoryformatversion = 0\n");
  put("work/.git/hooks");
  put("work/.git/objects/info");
  return id;
}

function calibrateTrail(profile, bytes) {
  const { root, put, verify, close } = profile("trail", "bare");
  try {
    const cwd = path.join(root, "work");
    const meta = path.join(cwd, ".git");
    const tool = path.join(root, "trail.cjs");
    const outside = path.join(root, "export");
    assert(!/[*,:]/u.test(root), "Ambiguous fixture path");
    const env = {
      LC_ALL: "C", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(root, "config/empty"),
      GIT_CEILING_DIRECTORIES: root, GIT_NO_REPLACE_OBJECTS: "1",
    };
    put("config/empty", "");
    put("trail.cjs", bytes);
    put("export");
    put("work/ok.txt", "proof");
    const commit = repository(put);
    const missing = "ab0123456789abcdef0123456789abcdef012345";

    function run(program, args, status = 0, dir = cwd) {
      verify();
      const result = spawnSync(program, args, { cwd: dir, env, encoding: "utf8", timeout: 10000 });
      assert.ifError(result.error);
      assert.equal(result.status, status, result.stderr + result.stdout);
      return result;
    }
    function preflight() {
      const git = (...args) => run("git", args).stdout.trimEnd();
      const locate = (...args) => git("rev-parse", "--path-format=absolute", ...args);
      assert.equal(locate("--show-toplevel"), cwd);
      for (const flag of ["--git-dir", "--git-common-dir"]) assert.equal(locate(flag), meta);
      for (const name of ["objects", "hooks"]) assert.equal(locate("--git-path", name), path.join(meta, name));
      const [origin, ...settings] = git("config", "--show-origin", "--list").split("\t");
      assert(origin.startsWith("file:"));
      assert.equal(path.resolve(cwd, origin.slice(5)), path.join(meta, "config"));
      assert.deepEqual(settings, ["core.repositoryformatversion=0"]);
      assert.equal(git("rev-parse", "--verify", "HEAD^{commit}"), commit);
      assert.equal(git("cat-file", "-t", commit), "commit");
      run("git", ["cat-file", "-e", missing + "^{commit}"], 128);
      const noRepo = run("git", ["rev-parse", "--show-toplevel"], 128, outside);
      assert.match(noRepo.stderr, /not a git repository/iu);
    }

    // A shared object store or external config must be stopped before Git sees it.
    const alternate = path.join(meta, "objects/info/alternates");
    fs.writeFileSync(alternate, "../not-an-object-store\n", { flag: "wx" });
    assert.throws(preflight, /unexpected profile contents/u);
    fs.unlinkSync(alternate);
    const config = path.join(meta, "config");
    const original = fs.readFileSync(config);
    fs.appendFileSync(config, "[include]\n\tpath = ../../config/empty\n");
    assert.throws(preflight, /changed file:/u);
    fs.writeFileSync(config, original);
    preflight();

    // Only the home-expansion cases use this test double, inside read-only
    // Node children with explicit --root (no Git subprocess is necessary).
    put("synthetic/only.txt", "proof");
    put("resolve.cjs", `
      const dir = require("node:path").join(__dirname, "synthetic");
      const os = require("node:os");
      os.homedir = () => dir;
      require("node:assert/strict").equal(os.homedir(), dir);
    `);
    const header = "timestamp\tphase\tdecision\treason\tevidence\tresult\n";
    const stamp = "2026-12-13T00:00:00Z";
    const row = token => [stamp, "check", "inspect", "", token, "done"].join("\t") + "\n";
    const correct = target => "2026-12-13T00:01:00Z\tcorrection\t" + target + "\t\t./ok.txt\tdone\n";
    const bad = token => "line 2 (" + stamp + "): evidence does not resolve: " + token;
    const api = 'console.log(JSON.stringify(require(process.argv[1]).checkTrail(process.argv[2], ' +
      '{root: process.argv[3]})))';
    const resolved = { rows: 1, resolved: 1, unchecked: 0, superseded: 0 };
    const rejected = { ...resolved, resolved: 0 };
    const unchecked = { ...rejected, unchecked: 1 };
    function check(name, rows, counts, problems = [], dir = cwd) {
      const file = path.join(dir, name + ".tsv");
      put(path.relative(root, file), header + rows);
      const homeCase = rows.includes("~/");
      const flags = homeCase ? ["--permission", "--allow-fs-read=" + root,
        "--require", path.join(root, "resolve.cjs")] : [];
      const actual = run(process.execPath, [...flags, "-e", api, tool, file, ...(homeCase ? [cwd] : [])], 0, dir);
      assert.deepEqual(JSON.parse(actual.stdout), { problems, counts }, name);
      const cli = run(process.execPath, [...flags, tool, "check", file, ...(homeCase ? ["--root", cwd] : [])],
        problems.length ? 1 : 0, dir);
      assert.equal(cli.stderr, "");
      const { rows: n, resolved: r, unchecked: u, superseded: s } = counts;
      const pass = `PASS: ${n} rows, ${r} evidence pointers resolve, ${u} not checkable here ` +
        `(URLs, or commits outside a repository), ${s} superseded rows skipped\n`;
      assert.equal(cli.stdout, problems.length ? problems.map(p => "FAIL: " + p + "\n").join("") : pass, name);
    }
    check("valid", row(commit), resolved);
    check("absent", row(missing), rejected, [bad(missing)]);
    check("no-repo", row(missing), unchecked, [], outside);
    check("no-repo-existing", row(commit), unchecked, [], outside);
    check("path", row("./ok.txt"), resolved);
    check("missing", row("./lost.txt"), rejected, [bad("./lost.txt")]);
    check("tilde", row("~/only.txt"), resolved);
    check("tilde-missing", row("~/lost.txt"), rejected, [bad("~/lost.txt")]);
    check("url", row("https://example.invalid/proof"), unchecked);

    check("broken", "incomplete\n", rejected, ["line 2 (incomplete): 1 cells, expected 6"]);
    check("fixed", row(missing) + correct(stamp), { ...resolved, rows: 2, superseded: 1 });
    check("broken-fixed", row(missing).replace("inspect", "") + correct(stamp),
      { ...resolved, rows: 2, superseded: 1 }, ["line 2 (" + stamp + "): empty decision"]);
    check("bad-fix", row("./ok.txt") + correct("2026-01-01T00:00:00Z"), { ...resolved, rows: 2, resolved: 2 },
      ["line 3 (2026-12-13T00:01:00Z): correction names 2026-01-01T00:00:00, which matches 0 rows"]);

    const cells = ["record", "inspect", "", commit, "ok"];
    const added = path.join(cwd, "added.tsv");
    const result = run(process.execPath, [tool, "append", added, ...cells]);
    const [time, ...fields] = result.stdout.trimEnd().split("\t");
    assert(!Number.isNaN(Date.parse(time)));
    assert.deepEqual(fields, cells);
    const stat = fs.lstatSync(added);
    assert(stat.isFile() && stat.nlink === 1);
    assert.equal(fs.readFileSync(added, "utf8"), header + result.stdout);
    fs.unlinkSync(added);
    const denied = run(process.execPath, [tool, "append", "path.tsv", "record", "inspect", "", missing, "ok"], 1);
    assert(denied.stderr.includes("row not written, evidence does not resolve: " + missing));
    verify();
    const absent = run(process.execPath, [path.join(root, "missing.cjs"), "check", "path.tsv"], 1);
    assert.match(absent.stderr, /MODULE_NOT_FOUND/u);
    close();
  } catch (error) {
    console.error("Trail control failed; inspect", root);
    throw error;
  }
}

module.exports = { calibrateTrail };
