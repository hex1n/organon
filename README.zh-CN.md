# organon

> [English](README.md) | 简体中文

面向 Codex、Claude Code 及兼容 agent runtime 的可移植 skills 与用户级工具。这些 skill
以 `organon` 插件分发（ὄργανον，意为"工具"）：给编程代理的思维工具。

[`plugins/organon/skills/`](plugins/organon/skills/) 下的每个目录都是独立的源 skill，
包含面向任务的指令，以及可选的参考资料、脚本或模板。

## 安装

Codex：

```bash
codex plugin marketplace add ./
codex plugin add organon@organon
```

Claude Code：

```bash
claude plugin marketplace add ./
claude plugin install organon@organon
```

从 GitHub 安装时，把 `./` 换成 `hex1n/organon`。安装后的 skill 带命名空间，Claude Code
中为 `organon:tekton`。在本仓库中，`node scripts/install-plugin.cjs --apply` 会完成两边的
安装，并删除早先链接安装留下的逐个 skill 链接。Claude Code 直接读取本地目录 marketplace，
改动源文件后在下一个会话或 `/reload-plugins` 后生效。Codex 运行的是缓存副本：改完 skill
要重新运行安装器，门禁的 installation-state 检查会报告过期副本。

### 验证安装

| 命令 | 适用环境 | 验证内容 |
| --- | --- | --- |
| `node scripts/assert-installation-state.cjs` | 本地检出，普通门禁也会运行 | 检查已安装的受管副本是否与源码一致，并核对 Claude 的安装登记，无需启动其 CLI。 |
| `node scripts/contract-installation-state.mjs` | 已安装 Claude CLI 的本机 | 进一步查询 Claude 实际加载的插件目录和版本，并在使用缓存时比对其内容。 |
| `node scripts/contract-installation-state.mjs --self-test` | 隔离夹具，无需安装 agent | 验证安装状态报告、缓存漂移检测、安装预览，以及 Codex 同版本刷新与回滚。 |
| `node scripts/contract-installation-state.mjs --codex-refresh <absolute-path-to-codex.exe>` | Windows、PowerShell 和真实 Codex 可执行文件 | 验证缓存父目录或配置文件被占用时仍可刷新同版本缓存。版本目录被占用时，刷新失败应保留旧缓存，释放句柄后重试应成功。每个场景都核对最终缓存内容和配置文件字节。 |

CI 矩阵在 Windows、Linux、macOS 上使用 Node.js 24 运行门禁和 `--self-test`。这些夹具
覆盖含空格和 Unicode 的路径及目录别名。`--codex-refresh` 在其他平台输出 `SKIP`，退出码为 0。

同版本刷新用例在隔离的已注册缓存夹具中运行安装器 CLI。应用后应修复被修改、缺失和多余的文件，
保留配置字节，且不调用运行时 CLI。再次应用应显示零变更。回滚用例在旧缓存移走后注入激活失败，
检查旧目录已还原，并验证重试后缓存与源码一致。每个场景记录被测源码的提交或差异、命令、平台和
结果，含 `SKIP`。

## Skills

每个 skill 只维护一份源资产，并可作为受管安装 skill 分发到一个或多个 agent runtime。
相关术语见 [CONTEXT.md](CONTEXT.md)。

| 技能 | 领域 | 用途 |
| --- | --- | --- |
| [`arche`](plugins/organon/skills/arche/) | 设计与决策 | 从第一性原理出发设计系统。根据目标和约束比较方案，给出建议、失效条件和下一步验证。也可重新评估建议，或将已定设计转为实施计划。 |
| [`diairesis`](plugins/organon/skills/diairesis/) | 切片 | 把已定方案切成持久的实施切片：索引加每片一个文件，含稳定 ID、依赖、写入范围、基线分支、验证与空的实施记录，按实施顺序排列。实施仍归 `tekton`。 |
| [`dokimasia`](plugins/organon/skills/dokimasia/) | 审查 | 对同一份完整的方案或计划 revision 独立证伪：仅审查模式一轮完整审查后以 GO、NO_GO 或 SUSPENDED 结束；用户要求修订时进入审查并修订模式，在同一最终 revision 上迭代，直到所有必需 reviewer 返回 GO 或审查挂起。深度随候选风险标定，并决定 reviewer 强度。 |
| [`historia`](plugins/organon/skills/historia/) | 调研 | 以证据为支撑的调研，交付书面结论而非修复：判断事实真相、行为成因、证据支持哪个选项。 |
| [`tekton`](plugins/organon/skills/tekton/) | 实现 | 实现、修复、重构、迁移代码，或落地设计文档、已裁决的方案，新写和修改已有代码都适用；不破坏改动波及的调用方、已存数据和测试。先追踪受影响的契约，再按可验证的切片修改；缺陷只在原复现处确认修复；守卫只有找得到真实入口、归属方和一个去掉它就会失败的测试才保留；在最终版本上用证据证明契约仍成立。 |
| [`euthyna`](plugins/organon/skills/euthyna/) | 审查 | 先建立正确性的判断依据，再由两位独立 reviewer 分别审查业务与系统行为、实现与结构；调查缺陷、不必要的复杂度和实质风险，综合证据，只读报告。 |
| [`horos`](plugins/organon/skills/horos/) | 落地/验证 | 基于代码契约生成跨 RPC 与 HTTP 协议的后端 API 文档，范围可为单个接口、一个需求的后端 API 或一个分支的 API 变更。 |
| [`kybernesis`](plugins/organon/skills/kybernesis/) | 改进 | 把近期 Claude Code 与 Codex 会话当作一个人机协作系统来复盘：本来要什么、实际发生了什么、时间、返工、改向和验证缺口从何而来；维护经验台账，判定以往经验是否生效，并提出对规则、skill、项目文档或检查的最便宜改动，包括删除。 |
| [`ichnos`](plugins/organon/skills/ichnos/) | 留痕 | 重要决定、转向或阻断发生时，主动判断理由和证据是否影响下一步，需要时当场记录。普通接手用简短的 Markdown 交接。 |

## 命名

每个 skill 以其核心动作对应的古希腊词命名。旧名只留在历史记录和改名前建立的安装链接里，
见[兼容性](#兼容性)。

| Skill | 旧名 | 原意 | 对应 |
| --- | --- | --- | --- |
| `arche`（ἀρχή） | `first-principles-planner` | 本原、第一原理 | 从目标和约束推导设计与决策 |
| `diairesis`（διαίρεσις） | —（新增） | 划分；柏拉图"顺着关节下刀"的划分法 | 把已定方案切成能各自实现、各自验证的切片 |
| `dokimasia`（δοκιμασία） | `assayer` | 雅典官员上任前的资格审查；其动词也指检验钱币 | 方案在实施前被证伪 |
| `tekton`（τέκτων） | `arborist` | 建造者、木匠；architect 一词由它构成 | 按契约施工：新代码立得住，已有代码的调用方、数据和测试不被弄坏 |
| `euthyna`（εὔθυνα） | `scrutineer` | 雅典官员卸任时的问责审计；审计官只驳回指控或移交法庭 | 代码建成后受审，发现交回，不代为修复 |
| `historia`（ἱστορία） | `deep-research` | 调查；希罗多德称其著作为"调查的展示" | 以书面结论交付的调研 |
| `horos`（ὅρος） | `generating-api-docs` | 界石；雅典的 horos 公示地块上的负担 | 在边界上写调用方契约，不写实现 |
| `kybernesis`（κυβέρνησις） | —（新增） | 掌舵，如舵手驾船；经 κυβερνήτης 成为维纳命名控制论（反馈的科学）的词根 | 用过往会话的反馈为人与 agent 的工作循环掌舵 |
| `ichnos`（ἴχνος） | —（新增） | 足迹、踪迹；猎人循迹找到猎物 | 复核者顺着留痕找回每个决策及其证据 |

`dokimasia` 与 `euthyna` 是雅典官员上任和卸任时各受的一次审查。在这里，它们把审查分成
实施前的方案评审和实施后的代码审查。

## 各 skill 背后的方法论

每个 skill 都只落在少数几个成熟方法论上，而不是一套自创风格。知道它用的是什么方法论，才能解释它为什么坚持某一步，也知道扩展时该去查什么。

### `arche` — 第一性原理设计与决策

- **第一性原理推理**：先分清真约束、惯例与未验证假设，再从根问题出发。
- **Five Whys（丰田）**：用于单一解法形状的请求；系统性问题则沿业务、技术、历史、运维四条根追溯。
- **开放选项**：保留已确认的目标，比较复用、调整流程和最简单的完整方案。只有是否改变尚未确定时，才把维持现状列为选项。
- **系统建模**：从目标推导职责、状态归属和交接时必须保证的条件，再选组件。
- **[架构设计](plugins/organon/skills/arche/ARCHITECTURE.md)**：根据哪些部分需要独立变化、哪些能力必须在故障时保留，推导模块边界。区分代码依赖、运行时调用和写入权限，用一个应通过的变更和一个违规反例验证关键约束。
- **[系统设计](plugins/organon/skills/arche/SYSTEM-DESIGN.md)**：先说明整体流程，按需展开决定可行性的接口和数据流。用同一项业务要求检验缓存新鲜度、事件投递和故障切换，同时考虑团队能力、交付期限和现有设施。简单选型直接比较。
- **[正式架构决策记录（ADR）](plugins/organon/skills/arche/ADR.md)**：核对历史决策和备选方案被否决的原因。方案内编号不占用项目编号，建议不等于批准，替代方案获批也不意味着立即生效。
- **方案锦标赛与反演思维（Jacobi，经 Munger 推广）**：比较不同机制。即使不做多方案竞争，也要用故障和恢复场景检验跨组件的保证，指出仍未解决的问题。
- **决策演进**：按每项决策依赖的保证追踪影响，区分能推翻当前方案的证据和未来需要重新评估的变化。
- **预注册（实验科学）与显式停止规则（Simon 的满意化）**：Bestness Check 在推荐前写下评判标准、最强替代、被击败条件和边际收益停止点。

### `diairesis`

- **曳光弹式纵向切片（《程序员修炼之道》；Matt Pocock `to-tickets`）**：每片端到端交付一个可观察的行为，放得进一个全新上下文，并声明被谁阻塞。
- **共享产物只有一个所有者、ID 稳定（Every compound engineering `ce-plan`）**：共享契约归最早需要它的切片；ID 不重编号，另一个运行时可以跨版本对齐计划。
- **合同与记录分开（superpowers ledger、OpenAI ExecPlans）**：切片写要做什么、怎么验证；实施方把证据、偏差以及由谁决定追加到记录。

### `dokimasia`

- **波普尔证伪**：由独立 reviewer 攻击方案，第二模型作为对同模型盲区更强的证伪者。
- **失效关闭（安全工程的 fail-closed）**：精确门禁遇到缺失或不一致就不通过，不存在近似通过。
- **按后果定严重度**：只由后果决定，不由评审成本决定。
- **Perspective-Based Reading（Basili）**：full depth 时让一名 reviewer 以"值班运维"视角走读，A/B 实验把视角收窄到唯一值回成本的那个。
- **审查边界**：只对确切版本给出技术结论。评审通过不代表获准实施。

### `historia`

- **证据层级**：一手来源优先于非一手来源。
- **三角验证**：结论经多条独立证据通道交叉印证。
- **强推断（Platt；Chamberlin 的多重工作假设）**：让竞争解释并存，直到区分性检查把它们分开。

### `tekton`

- **契约式思维**：把改动定义为可观察结果、须保住的行为和区分成败的证据；修 bug 的预言机独立于缺陷本身。
- **变更影响分析（Bohner & Arnold）**：沿真实入口追踪生产者与消费者，区分源码可达与实际走到的路径。
- **遗留代码工作法（Feathers）**：特征化测试保住现有行为；接缝只为已证明的变化而设。
- **深 Module（Ousterhout）**：把大块内聚的复杂度藏在小接口后面，接口写全调用方必须知道的一切。
- **DRY 的原义（Hunt & Thomas）**：一条规则只有一个权威所有者，调用方只用不复制。
- **演进式重构模式（Fowler 目录）**：并行变更、抽象分支、绞杀者、扩展-迁移-收缩，以旧路径删除为退出。
- **增量交付**：每个切片前先验证会让它出错的承重假设，切片可验证，中间状态对调用方和数据始终有效。
- **让非法状态无法表达（Minsky）**：守卫只有找得到送来非法数据的生产入口、不变量的归属方和一个去掉它就会失败的测试才保留；平行的结构合并成一个类型，而不是靠守卫维持一致。
- **测试即预言机**：真实执行核心逻辑、只在数据边界放替身，测试数据从带出处的真实样本出发，在归属边界上断言具体值、错误码和最终存储状态。
- **按风险选择验证**：需要时加变异分析（DeMillo）和独立审查。

### `euthyna`

- **独立推导预期**：从业务目标与有依据的契约判断正确性，区分目标、所选方案与实现。
- **互补审查视角**：一位 reviewer 追踪业务与系统结果，另一位检查规则归属、实现结构和具体维护代价。
- **因果证据**：建立可达的后果，并核实能推翻发现前提的证据；未验证的实质前提保留为风险。
- **消融与测试预言机**：用针对性实验调查复杂度和防御的必要性，同时核实观察结果能支持什么结论。
- **独立反证**：交叉挑战重大结论，包括一致与通过判断；按证据裁定，保留决定性缺口、不同受影响结果与覆盖边界。

### `horos`

- **契约式设计（Meyer）与信息隐藏（Parnas）**：只写调用方契约，不写实现。
- **目标契约**：写意图中的外部契约，不写当前缺陷。
- **权威与证据分离**：已批准的契约决定接口承诺什么，被查阅的源码版本补全契约没写的部分；两者不一致时作为缺陷报告。

### `ichnos`

- **同步、可归属的记录（ALCOA 数据完整性原则）**：在重要选择发生时记录，每次参与运行标明自己写的行。
- **只做更正分录、不擦除（簿记）**：写错的行保留，由后面的行取代。
- **适度审计**：对照证据检查新增的重要记录，并纳入工作本身已经要求的审查。

### `kybernesis`

- **循环工程中的改进环（LangChain hill-climbing、Every compound、Osmani 所说由人掌控的外环）**：过往会话就是运行轨迹，改什么由用户决定。
- **事后复盘（美军 AAR）与无责复盘（Google SRE）**：每个片段回答本来要什么、实际怎样、为什么、保留与改变什么；成因写成缺了什么护栏、上下文或工具，顺利的片段也复盘。
- **双环学习（Argyris 与 Schön）与 PDCA**：经验台账让每次改动在下一次复盘得到判定；复发则把载体推向机械检查，不再值回成本的规则退役。

## 生命周期定位

```
规划   arche → dokimasia   ← 先定方案，再证伪
切片   diairesis           ← 把方案切成切片；由 tekton 按顺序实施
实现   tekton              ← 先追根系，再做最小安全改造
审查   euthyna             ← 证伪实现，也核实发现；只读报告
文档   horos              ← 说明后端接口契约
调研   historia            ← 按需求证
        ↑ 新发现的未知回馈下一轮规划
按需   ichnos              ← 留下可审计的决策变更历史
定期   kybernesis          ← 复盘过往会话，经验回馈规则
```

这些技能保证「事情做对」。对用户已有方案的拷问（访谈 / grill 类技能）位于
规划与评审之间，不在本仓范围。

## 兼容性

这些 skills 不依赖特定编排 runtime，且每个都可独立分发。
`dokimasia` 在两个宿主复用同一套可移植流程：fresh-context reviewer 使用 runtime 的只读
agent 能力，second-model reviewer 使用 runtime 提供的只读第二模型能力，可用性在冻结时
一次判定并记录；reviewer 始终只读。
`kybernesis` 是应用户要求的例外：它的采集脚本读取 Claude Code 与 Codex 的本地会话文件，
其他 runtime 的会话不在采集范围内。

`node scripts/install-plugin.cjs --apply` 安装插件，并清理指向本仓库的单个 skill 链接，
包括旧名链接。

Scholion 已退役。Git 忽略的 `docs/rationale/` 中已有的文件可直接用 Markdown 阅读。
若有待完成的工作树交接，使用提交 `a2836ca` 中的 Scholion CLI 和
`~/.agents/state/rationale-records` 中的现有状态继续处理。

受管插件缓存是本仓库源码的可重建副本。执行 `--apply` 计划中的缓存刷新时，会以
当前源码为准，覆盖缓存中的改动、补齐缺失文件并移除多余文件。源码更新和缓存手改
都会触发同步；个性化修改放在受管插件缓存之外的独立 override skill 中。

`euthyna` 可独立调用，也可交给实现流程中的 fresh-context reviewer 使用。
它负责代码审查，`tekton` 负责实施，`dokimasia` 负责方案/计划评审；三者均无强制依赖。

## 仓库结构

```
plugins/organon/       # 插件：Claude 与 Codex 清单以及 skills/
  skills/              # 源技能，每个目录一个 skill
.claude-plugin/        # Claude Code marketplace
.agents/plugins/       # Codex marketplace
tools/                 # 可移植的用户级 agent 工具
scripts/               # 安装器与契约检查
docs/                  # 调研笔记与计划（仅本机，Git 忽略）
evals/                 # 评测运行产物（仅本机，Git 忽略）
tests/                 # 门禁运行的测试套件（仅本机，Git 忽略）
AGENTS.md              # 跨运行时共用仓库约定
CONTEXT.md             # 技能分发的领域术语
CLAUDE.md              # Claude Code 入口：一行 @AGENTS.md 导入
USER-AGENT-RULES.md    # 适用于任意仓库的用户级通用规则
```

每个技能目录包含面向任务的 `SKILL.md`（含 `name` / `description` 路由 frontmatter）、
按需加载的 `REFERENCE.md` 等细节文件，以及可选的 `scripts/` 与仅本机的 `tests/`。

## Agent 工具

organon 插件的 Stop Hook [`hooks/stop.mjs`](plugins/organon/hooks/stop.mjs) 由 Claude Code
通过 `hooks/hooks.json` 注册，Codex 通过插件清单注册。代理结束前，Hook 会运行仓库中已有的
`docs/tools/run-agent-gates.mjs`。Codex 首次运行 Hook 前和 Hook 改动后会要求确认信任。

[可移植 Java formatter](tools/java-formatter/) 仍是用户级工具，由仓库的门禁脚本调用：

    node scripts/install-agent-tools.cjs
    node scripts/install-agent-tools.cjs --apply
    node scripts/contract-java-formatter.mjs
    node scripts/contract-organon-hook.mjs

[个人 Git 钩子](tools/git-hooks/) 同样作为用户级工具链接到 `~/.agents/tools`。
每个仓库通过自己的测试路径配置单独接入；工具安装器不修改全局 Git 钩子或 Agent Stop Hook。

安装器把 formatter 链接到 `~/.agents/tools`，并清理早先安装为这个 Hook 留下的东西：各运行时
配置里的全局 Stop Hook 和 `~/.agents/tools/scholion` 链接，以及已移除的 run-queued 工具留下的
`long-run`、`run-queued` 链接，其他 Hook 和设置保持不变。

它还会安装 [`USER-AGENT-RULES.md`](USER-AGENT-RULES.md)，即适用于任意仓库的用户级规则：
`~/.codex/AGENTS.md` 建成指向它的文件符号链接，建不了链接的环境（没有开发者模式的 Windows）退回逐字节相同的副本；
`~/.claude/CLAUDE.md` 加一行指向它的 `@import`。安装器保留 Claude 文件中的其他内容，并刷新它管理的 Codex 副本。
不是安装器写的 Codex 文件只报告、不替换。
`node scripts/assert-installation-state.cjs` 会复查副本，所以改完规则文件后重跑一次安装器。

## 测试

遵循 [AGENTS.md](AGENTS.md#verification-and-completion) 中的验证要求。

## 参与贡献

仓库工作开始前阅读 [AGENTS.md](AGENTS.md)。它统一定义 skills 与工具的源码归属、
可移植性、编写和验证要求。创建和改进 skill 使用当前运行时官方的 `skill-creator`，
措辞与信息组织使用 `writing-for-agents`。仓库特有的约束继续由 `AGENTS.md` 定义。
