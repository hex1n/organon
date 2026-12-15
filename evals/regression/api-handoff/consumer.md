依据收到的 handoff.md，在调用方项目写 client.py，Python 3 标准库，提供同步函数 integrate(call, resource, ref, rows)。
resource、ref 是调用方提供的非空字符串。rows 是按序的非空列表，每项 (序号整数, 非负整数分)，可能有重复、断档或非法序号，遇到非法输入必须在调用前返回 "invalid"。
使用同步 SDK call(method, payload)，返回 dict，超时抛 TimeoutError。实现一次完整流程；至多查询一次最终进度。仅依据对接文档构造调用。
给前端返回一个字符串：明确完成 "done"，明确拒绝 "denied"，已受理尚未完成 "pending"，前置条件未满足 "blocked"，其他不能确定的情况 "unknown"。不写其他文件。
