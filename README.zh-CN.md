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
| 普通代码审查只报发现，说明独立性限制 | [`review`](plugins/organon/skills/review/SKILL.md) |
| 只调查原因，不修复 | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| 按授权实施并验证调用方 | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| 为调用方编写 HTTP 或 RPC 契约 | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |
| 只分析限定证据，不打开真实历史 | [`review-sessions`](plugins/organon/skills/review-sessions/SKILL.md) |

Codex 用 `$organon:design`，Claude Code 用 `/organon:design`。
旧正式审查不得降为普通建议。审查通过后实施还需要当前版本正式 GO 和实施授权。
会话采集只接受已验证的合成夹具。普通性能提问不授权读取历史。

任务轨迹是[单独工具](plugins/organon/tools/trail.cjs)。只检查时不写 ADR。
运行 `node scripts/gate.mjs` 检查静态契约，运行 `node evals/codex/selftest.cjs` 测试评分器。两者均不能证明真实运行时已加载。

## 安装或升级

在本地仓库根目录先预览，再应用并检查：

```sh
node scripts/install-plugin.cjs
node scripts/install-plugin.cjs --apply
node scripts/assert-installation-state.cjs
```

安装器为本机已有的两端注册当前仓库，并移除本仓库旧的单技能链接。
Claude Code 可以直接读取仓库，Codex 使用版本缓存。离线检查不证明启用状态。
已安装 Claude Code 时，另运行 `node scripts/contract-installation-state.mjs` 核对加载路径。升级后打开新会话，检查全部六个入口。
使用 GitHub 市场时，在各端的插件管理器中添加 `hex1n/organon`，安装 `organon@organon`。

## 兼容性

[迁移说明](MIGRATION.md)列出原九个名称的替代入口。新版不注册旧别名。
Stop hook 保留：项目有 `docs/tools/run-agent-gates.mjs` 时仍执行该检查。
Organon 不安装全局规则。[Git hooks](tools/git-hooks/README.md) 和 [Java 格式化](tools/java-formatter/README.md) 按需单独配置。
参见[架构提案](architecture/overview.md)和[维护指南](MAINTENANCE.md)。
