# Organon 1.0

[English](README.md) · [迁移说明](MIGRATION.md)

四个核心技能负责调查、设计、实施和审查，两个扩展负责接口文档和会话复盘。按交付物选入口。
同一个技能可以服务多个场景。Agent Kit 可选，权限由用户、宿主和项目决定。

| 需求 | 入口 |
|---|---|
| 从第一性原理做架构或系统设计 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 只拆已定方案，不实施 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 记录已定决策，不重开选型 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 正式独立裁决方案，只读，保留摘要、回执和台账 | [`review`](plugins/organon/skills/review/SKILL.md) |
| 普通审查给出技术判断及独立性限制，不作正式放行 | [`review`](plugins/organon/skills/review/SKILL.md) |
| 只调查原因，不修复 | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| 按授权实施并验证调用方 | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| 为开发者和 Agent 编写可独立使用的 HTTP 或 RPC 对接文档 | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |
| 只分析限定证据，不打开真实历史 | [`review-sessions`](plugins/organon/skills/review-sessions/SKILL.md) |

Codex 用 `$organon:design`，Claude Code 用 `/organon:design`。
旧正式审查不得降为普通建议。审查通过后实施还需要当前版本正式 GO 和实施授权。
会话复盘只分析你提供的授权材料，需指明项目和起止时间。插件不采集真实历史。
混合导出材料可先在本地使用[可选过滤工具](tools/session-filter/README.md)，只将授权片段交给模型。

**已知运行时限制**：[Claude Code 实测](evals/regression/1.0.1.md)中，Opus 5.5 High 自动加载了 `review`，却先读文件，后说明比较基准和审查范围。
需要审查起点时，请核对消息顺序。事后补述不算通过。

在[短编辑只读复核](evals/regression/README.md)中，要求把 CRLF 改成 LF 时，Opus 5.5 High 在 v1.0.1 和 P1 上都没有加载 `implement`。该用例仍要求加载 `implement`。

任务轨迹是[单独工具](plugins/organon/tools/trail.cjs)。只检查时不写 ADR。
运行 `node scripts/gate.mjs` 检查静态契约，运行 `node evals/codex/selftest.cjs` 测试评分器。两者均不能证明真实运行时已加载。

## 安装或升级

不需要全局规则文件。旧版升级前请先读[迁移说明](MIGRATION.md)。本地安装器遇到指向本仓库的失效旧规则引用时会停止。
先按[迁移说明](MIGRATION.md)备份两端。Claude Code 可直接读旧检出，不要原地更新。
此开发仓的 Codex 市场是 `organon-dev`。历史分支仍可能在插件扫描时替换 `organon@organon` 的缓存。
需要打开旧分支时，请按[迁移说明](MIGRATION.md)中的 “Isolated Codex installation” 隔离安装。
将路径替换为独立检出的绝对路径。旧安装不会自动迁移。先预览，核对来源和摘要，再替换 TOKEN：

```sh
node scripts/install-plugin.cjs --runtime=codex --pin-source=/absolute/path/to/checkout
node scripts/install-plugin.cjs --runtime=codex --pin-source=/absolute/path/to/checkout --apply --confirm=TOKEN
```

暂停。在新会话核对版本、来源、六个入口和另一端未变。无法核验或失败时恢复两端，停止升级。
通过后才可在选定的检出中使用 `--runtime=claude` 单独升级，不带快照参数。只有一端时只选该端。
最后运行 `node scripts/assert-installation-state.cjs`，有 Claude Code 时再运行 `node scripts/contract-installation-state.mjs`。
只在不扫描旧仓库的 Codex 环境使用[独立正式包](MIGRATION.md)。每个 Codex 环境只启用一个 Organon 插件。
Claude Code 仍使用 `organon@organon`。

## 兼容性

[迁移说明](MIGRATION.md)列出原九个名称的替代入口。新版不注册旧别名。
Stop hook 保留：项目有 `docs/tools/run-agent-gates.mjs` 时仍执行该检查。
Organon 不安装全局规则。[Git hooks](tools/git-hooks/README.md) 和 [Java 格式化](tools/java-formatter/README.md) 按需单独配置。
参见[架构提案](architecture/overview.md)和[维护指南](MAINTENANCE.md)。
