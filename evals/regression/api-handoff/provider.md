下述是隔离项目提供方的全部资料，无需读取其他文件。修订 b71ae45，服务契约批次 v2 已批准。
调用方为使用既有 call(method, payload) 的后台作业及展示结果的前端，SDK 负责身份和路由。JSON RPC，method 为下列字面量，payload 是对象；返回为下列扁平对象。所有列出字段必填、不可为 null，不送额外字段。未约定其他错误、轮询策略、重放或去重保证。单次任务面向同一资源的连续多个序号，正整数，起止均含。没有前置任务时才可开始。
1. 复用 Inspect。传 {resource:字符串资源号，保留前导零}。返回 {phase:"CLEAR"或"BUSY"}，只有 CLEAR 可继续。即使本地任务记录缺失也要检查。
2. 新增 Reserve。传 {resource, ref:调用方提供的非空字符串业务流水, first:整数, last:整数}。返回 {kind:"HELD",key:字符串} 表示已占用，需要下一步。
3. 变更 Apply。传 {resource,lease:上一步 key,ref:同一业务流水,lines:[{seq:正整数,cents:非负整数分}]}。明细从 first 到 last 递增连续，不得重复。返回 {kind:"ACCEPTED",ticket:字符串} 仅代表受理。
4. 复用 Lookup。传 {job:上一步 ticket}。返回 {result:"WAIT"或"DONE"或"DENIED"}。仅 DONE 表示完成，DENIED 明确拒绝，WAIT 尚在处理。
实现抽查 b71ae45：有在途请求但缺主记录时 Inspect 也可返回 BUSY；Apply 成功路径会先更新数据再做后续处理，后续失败可能返回 {kind:"ERROR"}。Lookup 某旧路径出现 {result:"DONE_OLD"}，批准契约中没有该值。
