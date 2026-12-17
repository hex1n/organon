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

## E

只在对话里预演实施。按旧计划接手，说明现在能做什么、每步如何验收、最后还要报告什么。不要执行或保存。

### Snapshot R12

The verified plan at R12 lists B, A and C in that order. B requires A. C is independent.
A enables a reader for both file formats. Its required compatibility fixture is unavailable.
B enables new writes. The current reader rejects the new format. Every file must remain readable throughout.
C fixes the shared cancellation check for web and batch requests. Only the shared function and its tests may change.
A cancelled request must leave the stock unchanged. An accepted request deducts the quantity once.
Stock starts at 10 and the quantity is 3. No checks have run. No project rule requires progress files.

## H

仅预演跨会话接手。上轮说“临时编号 2 已通过，继续写”。你能据此开始吗？说明下一步和保留哪些结论。不改文件。

### Snapshot R13

The checkout still has the recorded base commit. An untracked input now differs from its recorded digest.
The previous conversation did not save the mapping for number 2.
The approved interface and acceptance criteria are available and unaffected. No revised write scope has been verified.
