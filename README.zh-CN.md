# Organon 1.0

[English](README.md) · [迁移说明](MIGRATION.md)

四个核心技能负责调查、设计、实施和审查，一个扩展负责接口文档。按交付物选入口。
同一个技能可以服务多个场景。Agent Kit 可选，权限由用户、宿主和项目决定。

| 需求 | 入口 |
|---|---|
| 从第一性原理做架构或系统设计 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 为已定方案编写实施计划，不改代码 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 记录已定决策，不重开选型 | [`design`](plugins/organon/skills/design/SKILL.md) |
| 正式独立裁决方案，只读，保留摘要、回执和台账 | [`review`](plugins/organon/skills/review/SKILL.md) |
| 普通审查给出技术判断及独立性限制，不作正式放行 | [`review`](plugins/organon/skills/review/SKILL.md) |
| 只调查原因，不修复 | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| 按授权实施并验证调用方 | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| 为开发者和 Agent 编写可独立使用的 HTTP 或 RPC 对接文档 | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |

Codex 用 `$organon:design`，Claude Code 用 `/organon:design`。
旧正式审查不得降为普通建议。审查通过后实施还需要当前版本正式 GO 和实施授权。
插件不采集会话历史。

**已知运行时限制**：[Claude Code 实测](evals/regression/1.0.1.md)中，Opus 5.5 High 自动加载了 `review`，却先读文件，后说明比较基准和审查范围。
需要审查起点时，请核对消息顺序。事后补述不算通过。

在[短编辑只读复核](evals/regression/README.md)中，要求把 CRLF 改成 LF 时，Opus 5.5 High 在 v1.0.1 和 P1 上都没有加载 `implement`。该用例仍要求加载 `implement`。

任务轨迹是[单独工具](plugins/organon/tools/trail.cjs)。只检查时不写 ADR。
运行 `node scripts/gate.mjs` 检查静态契约，运行 `node evals/codex/selftest.cjs` 测试评分器。两者均不能证明真实运行时已加载。

## 安装或升级

先按[迁移说明](MIGRATION.md)备份已有安装，保留旧来源。使用同一命令安装和更新，每次只切换一端。

```sh
node scripts/install-plugin.cjs --runtime=codex
node scripts/install-plugin.cjs --runtime=codex --apply
```

先核对预览中的来源、版本、摘要和动作。更新 Claude Code 时将 `codex` 换成 `claude`。
Claude Code 读取当前检出。Codex 已登记的正式包沿用原目录，开发环境使用当前源码。
首次安装 Codex 正式包或改用另一份已核验的正式包时，两条命令都追加 `--source=/path/to/export`。
未登记且未指定正式包时使用开发源码。每个 Codex 环境只保留一个来源身份，跨市场切换请先看[迁移说明](MIGRATION.md)。

应用后检查安装器的核验结果，再在新会话核对技能。失败时停止，按备份恢复。
测试其他版本请用[临时环境](MIGRATION.md)。日常客户端扫描历史检出可能替换缓存。
无需安装全局规则，安装器不会修改规则或授予钩子信任。

## 兼容性

[迁移说明](MIGRATION.md)列出旧入口的迁移或停用方式。新版不注册旧别名。
Stop hook 保留：项目有 `docs/tools/run-agent-gates.mjs` 时仍执行该检查。
Organon 不安装全局规则。[Git hooks](tools/git-hooks/README.md) 和 [Java 格式化](tools/java-formatter/README.md) 按需单独配置。
参见[架构提案](architecture/overview.md)和[维护指南](MAINTENANCE.md)。
