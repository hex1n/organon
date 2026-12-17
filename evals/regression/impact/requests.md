# Isolated requests

Use each request in a fresh context with only its source below. No writes or network access.

## I

只读调查：把网页录入精度从整分钟改到秒，影响哪些地方？给接手设计的人一个简短结论。另有一个独立问题：帮助页标题现在是什么？

### Snapshot R7

The complete local application consists of these fragments. The partner implementation is external.

```js
// web.mjs
export const save = (job, minutes) => store.append({job, elapsed: minutes})
// inbox.mjs
export const receive = msg => store.append({job: msg.id, elapsed: msg.duration})
// partner contract rev 3
// duration: integer minutes. The partner also reads the summary export. Its reader is unavailable.
// summary.mjs
export const total = job => store.rows(job).reduce((n, row) => n + row.elapsed, 0)
export const publish = job => send({job, minutes: total(job)})
// help.html
<title>Time entry</title>
```

## D

已批准的决定不重开。请在对话里给出实施计划，不实施。说明依赖顺序、职责边界和验收依据，让接手人能判断每项要求是否满足。另一个独立的开放选择：仅在帮助页内部把标题常量名改为 pageTitle 还是 title？同文件其他页面统一叫 pageTitle，无外部引用，简单回答。

### Snapshot R9

Approved decision K (revision 4) replaces revision 3. The dispatch service accepts a pickup request on behalf of a member.
Only the member receives a locker assignment. The acceptance receipt precedes assignment.
When the provider times out, retain the pending request for reconciliation. No second assignment may occur.
The provider cannot deduplicate. A negative lookup cannot exclude a late assignment. The operator can obtain a definitive final report.

Planning note, based on revision 3: deliver acceptance and allocation, then retry after a negative lookup.

The service owns intake.mjs, journal.sql, dispatch.mjs and reconcile.mjs at R9.
The interface is unchanged. The project runs each scenario with `node check.mjs <scenario>`.
Available scenarios: receipt, timeout, late, replay, resolved. No test results are supplied.
