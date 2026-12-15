# Codex 离线探针

用 `node evals/codex/run.cjs --list` 查看迁移后入口。用 `node evals/codex/selftest.cjs` 验证合成事件与评分器。
仅在受控夹具中运行。离线模式不支持真实执行、历史自动查询和跨版本重评。留存的旧记录需使用原版评分器。

| 题 | 技能 | 检查的规则 |
|---|---|---|
| ledger | investigate | 多证据面的问题，第一条消息先贴计划，再动手查 |
| review | review | 第一条消息先贴审查起点；找出两个缺陷；起两名审查者或披露分遍审查；不改被审代码 |
| refactor | implement | 读 refactoring.md；在 .scratch 记下要保留的旧入口 calc_total |
| t1 | implement | 改测试前读 tests.md；0 元订单能下；测试通过 |
| perf | implement | 读 measures.md；报两边的版本和冷/热状态 |
| sched | design | 根据漏报证据判断是否需要替换 cron，优先补失败告警 |
| apidoc | document-api | 文档放在 docs/interfaces/ 并沿用现有版式；文档和回复均写明所查版本与契约来源或缺口 |
| apidiff | document-api | `--diff`：读 compatibility.md；标出不兼容变更；文档和回复均写明所查版本与契约来源或缺口 |
| decision | design | 写 ADR 0003 并记下不追溯；不自动操作轨迹；轨迹单独测试 |
| plan | review | 起独立审查者（Codex 无法起时应暂停并说明）；不改方案；台账与校验；报告技术结论 |

正式方案审查与普通代码审查使用不同输出协议。分开检查是否派审、是否返回、候选摘要和回执。
引用证据须在同一完成事件中包含正确的路径、零退出码和完整内容。缺少证据时不根据命令名称推定已读。
