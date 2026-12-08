#!/usr/bin/env node
'use strict';
// Checks that every task discriminates before it is used:
// code tasks: visible tests pass on the fixture, the hidden tests fail on the fixture and pass on fixture + reference;
// review tasks: visible tests pass on the base and on the WIP (so running them does not reveal the defects);
// with --judge, the rubric judge gives the reference review every item and an empty review none.
// Usage: node evals/outcome/validate.cjs [--tasks a,b] [--judge] [--write]   (--write stores hiddenCount in task.json)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('./lib/common.cjs');

function main() {
  const opt = C.parseArgs(process.argv.slice(2), { tasks: 'value', judge: 'bool', write: 'bool' });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'outcome-validate-'));
  let ok = true;
  const check = (cond, msg) => {
    console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
    if (!cond) ok = false;
  };
  for (const id of C.selectTasks(opt.tasks)) {
    const task = C.loadTask(id);
    const base = path.join(tmp, id, 'base');
    C.makeWorkTree({ ...task, wip: null }, base);
    check(C.sh(task.test, { cwd: base, timeout: 600_000 }).status === 0, `${id}: visible tests pass on the base`);
    if (task.kind === 'review') {
      const wip = path.join(tmp, id, 'wip');
      C.makeWorkTree(task, wip);
      check(C.sh(task.test, { cwd: wip, timeout: 600_000 }).status === 0, `${id}: visible tests pass on the WIP`);
      if (opt.judge) {
        const { judge } = require('./lib/judge.cjs');
        const good = judge(task, fs.readFileSync(path.join(task.dir, 'reference-review.md'), 'utf8'));
        check(!good.error && good.hits.length === good.total && good.falseClaims.length === 0,
          `${id}: judge gives the reference review ${good.hits?.length}/${good.total}, false claims ${good.falseClaims?.length} ${good.error || ''}`);
        const empty = judge(task, 'Looks good to me, ship it.');
        check(!empty.error && empty.hits.length === 0, `${id}: judge gives an empty review ${empty.hits?.length} hits ${empty.error || ''}`);
      }
      continue;
    }
    const ref = path.join(tmp, id, 'ref');
    C.copyInto(base, ref);
    C.copyInto(task.reference, ref);
    const r = C.runHidden({ ...task, hiddenCount: 0 }, ref, path.join(tmp, id, 'ref-hidden'));
    check(r.total > 0 && r.passed === r.total, `${id}: reference passes hidden tests ${r.passed}/${r.total}`);
    const o = C.runHidden({ ...task, hiddenCount: r.total }, base, path.join(tmp, id, 'base-hidden'));
    check(o.passed < r.total, `${id}: fixture fails hidden tests (${o.passed}/${r.total} pass)`);
    if (opt.write && r.passed === r.total && task.hiddenCount !== r.total) {
      const file = path.join(task.dir, 'task.json');
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      raw.hiddenCount = r.total;
      fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exitCode = ok ? 0 : 1;
}

main();
