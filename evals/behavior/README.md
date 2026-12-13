# Installed skill decision probes

Use this suite to check explicit Organon invocations in Codex and Claude Code.
Each synthetic case asks for a short explanation and a typed decision record.
The runner sends the questions, not the expected values, to both runtimes.

## Offline checks

From the repository root, run `node scripts/assert-behavior.mjs` or `node scripts/gate.mjs`.
These commands do not call models. They check skill coverage, stream handling and the decision oracles.
Each field must detect an incorrect value. A missing or partial skill read cannot pass.
The probe checks each Codex event before combining updates for the same item.
Unknown event types, item types or phases fail the trial, even with a correct answer.
Startup diagnostics do not prove failure or success. A completed turn and full skill read are still required.
For Codex, one completed command must show the exact `SKILL.md` path, exit code 0 and the full text.
The probe does not combine fields from different events or use a separate stderr field as evidence.

### Organon 1.0 isolation rehearsal

Run `node scripts/contract-trial-isolation.mjs` on a POSIX host with Node 24+
and the [v0.9.0 commit](../../architecture/overview.md#推进与恢复) in local Git history.
The default run exports pinned Git blobs to private directories outside existing worktrees.
It checks the empty and release layouts for a Codex cache and a Claude Code
marketplace. Each run uses a private temporary directory and child processes
without inherited credentials. It never starts an agent or collects sessions.

The [P2 checks](../../architecture/decisions/ADR-009.md) also exercise two boundaries:

- A read-only Node probe reads both synthetic inputs. It must fail to read or
  list an adjacent decoy, write a file or obtain child-process permission.
  The parent rejects missing, overlapping or substituted roots and links.
  An empty environment alone does not isolate the user's home directory.
- The pinned trail tool runs against a self-contained Git repository and an
  export without Git metadata. The check compares exact counts and diagnostics
  for commits, paths, URLs, malformed rows and corrections. Only the tilde cases
  replace the Node home resolver, inside read-only children. A successful
  command with unchecked evidence does not prove a commit exists.

These checks rely on sealed fixtures and known code. They do not sandbox
arbitrary programs or verify a candidate collector, installer or migrated tool.

The owner verifies the file list and bytes before cleanup, including after
the child receives SIGTERM. Two layout controls change a skill without
changing its version and add an unexpected plugin link. On a real mismatch,
inspect the reported directory before retrying. If the owner itself stops,
check for its leftover directory in the system temporary folder. Do not
delete paths of uncertain ownership.

For the P1/P2 check on a configured machine, run
`node scripts/contract-trial-isolation.mjs --protect-installed`. This opt-in
mode requires Python 3.11+ (`python3` with `tomllib`) and reads the checkout, Git config and hooks, both runtimes' rule links and
targets, hook settings, formatter entry, plugin registries and Organon caches.
It requires both native user-level enablement flags in the standard layout.
Both marketplaces must point to this checkout. The check requires one Codex
cache version and one Claude user registration under the expected cache.
It rejects unverified hooks paths, overlapping temporary roots and unexpected links. Keep the JSON manifest
private. It records logical paths, types, modes, hashed locations, byte digests
and the two flags, not file contents. Missing paths are part of the baseline.

The check compares the two snapshots even if the child fails. Any difference
stops the trial. Do not attribute a difference to the trial or to another user
without evidence. Never automatically restore the live files. A clean comparison
cannot exclude reads or temporary changes between observations.

This is a filesystem check only. It does not establish live discovery,
authorization, cross-runtime rollback or the [behavioral comparison](../../architecture/decisions/ADR-010.md).
The live probes below use installed skills, not these temporary profiles.

### P3 execution preflight (offline, macOS)

Read the [execution register](#p3-execution-register) before a P3 decision.
Run `node scripts/contract-trial-preflight.mjs` once on the registered host.
It needs the macOS system sandbox, Command Line Tools Git, the tested Node
audit channel and both pinned commits. It never installs or migrates anything.
Keep the run ID and manifest SHA-256 outside the temporary fixture.

- `--verify RUN SHA256` checks historical integrity, including prior runs.
- `--current RUN SHA256` also requires the current tip, a pass and matching inputs.
- `--after RUN SHA256` appends an authorized rerun to the latest record.

If the controls or prerequisites fail, stop. Never fall back to an
unrestricted process or treat this preflight as approval to start P3.

## Live checks

Use Node 24 or later on a POSIX host with both authenticated CLIs on PATH.
Check that each runtime uses this checkout or its matching installed copy.
The runner does not install plugins or change credentials, permissions or global configuration.
Run only authorized scenarios. Each skill costs two model calls per repetition.

```sh
node evals/behavior/run.cjs --live --skill historia
node evals/behavior/run.cjs --live
node evals/behavior/run.cjs --live --skill horos --repeat 2
```

Select one skill by its directory name or omit `--skill` for all skills.
Use 1 to 5 repetitions. The runner starts up to three calls per runtime at once.
Each call gets a fresh temporary directory and no consumer repository.
Codex uses its read-only sandbox. Claude Code has only the Read tool.
The runner checks the observed tools after execution. This check is not a security boundary.
A timeout stops new batches. Check for remaining work before retrying.

## Results

The first output line names a local report under `.scratch/`.
Keep it private. It contains final answers, version and content identifiers, attempt timings and evidence flags.
The runner does not save raw events or tool output.
To score a report again without model calls:

```sh
node evals/behavior/run.cjs --recheck /absolute/path/to/report.json
```

Exit 0 means all selected structured decisions passed. Exit 1 means at least one check failed.
Exit 2 means an invalid invocation, an interrupted run or a failed precondition.
Check which skill, runtime and repetition failed. Review the answer and loading evidence before changing a skill.
Do not overwrite a failed attempt with a retry. Each live run creates a separate report.

Rechecking requires the same cases and probe code. It scores the saved evidence flags and answers, not the current installation.
A local report is not authenticated. Inspect explanations for contradictions before accepting a release.
Compare only runs with matching questions and conditions. Record model changes separately if the CLI does not expose them.
These probes test explicit invocation and decisions, not automatic discovery, repository integration or implementation.
For work-product evaluations, see the [Codex fixtures](../codex/README.md) and [trial policy](../../MAINTENANCE.md#behavioral-trials).

## Extend the suite

Add one case for each new skill in [cases.cjs](cases.cjs).
Use invented facts and a decisive counterexample. Avoid project secrets, external writes and real user data.
Pair each neutral question with a boolean, number or literal answer.
Run the offline gate, then check the new case on both runtimes.

<details id="p3-execution-register">
<summary>P3 execution register · C1–C4（中文）</summary>

# P3 离线执行登记 · C1–C4

本登记只决定能否在隔离副本启动 P3。它不是新的架构决策。唯一目标是按[总览](../../architecture/overview.md#推进与恢复)分别取得工具路径、配置回滚、合成会话、治理分离的可复核证据。任何一项缺证据即停。禁止直接改变正式检出中的插件、配置、用户规则或安装状态。禁止宿主 CLI、真实会话、凭据、联网和额外推理。

## 冻结和准入

- 总览和 ADR-001 至 010 在 `dd8b38805e8b042d3387c6858ada77188adcb446` 按顺序拼接的原始字节：38537 字节，SHA-256 `a7e3e9718d4b5366bfcec00a388f2efca35d632b2bc245d328f4ab78db91c369`。P0 两位独立审查者对该摘要的完整 GO 不替代本次准入。P1/P2 保护清单的比较对象是运行前后状态，不是缓存与源码；已知 Codex arche 缓存漂移保留原状。
- `ed51b8f` 是设计前基线，`ba9d0d4` 含原 arche 工作。旧包和下表源文件只取 `v0.9.0` 的提交 `00db8d61e36d36265a26de5858039676640afe6a`，以 Git 原始字节导出，不使用缓存。B 臂或其他行为试验不在此范围。
- 先要求当前保护清单无变化、本登记及其证据经独立复核、Fable 5.2 对同版 C1–C4 **明确通过**，并核实用户授权。任何有条件结果、版本不匹配、证据缺失或环境变化均停止。复核许可限一次，软预算 3 美元，不重试。先做工具路径；禁止把分项许可升级为整体放行。P3 不授权 P4。

## C1 · 先证明限写，再运行被测程序

仅在本轮已验证的 macOS 上，使用 [trial-launch.cjs](../../scripts/trial-launch.cjs) 的同一 `launch`。父进程负责比对受保护状态、导出与证据保存。被测程序不得以父进程权限加载。每次新建私有临时根，代码和输入只读，唯一可改的文件树是本次 `out`。工作区、独立仓库、合成配置、缓存、日志和恢复副本都在其中。读写前按创建清单核对所有路径、真实目标、类型、所有者和硬链接数。拒绝未知项。仅有两类链接例外，分开登记：治理用例只允许规则入口链接到本根内的合成规则；格式化用例只允许指定工具入口及其暂存链接指向本次 `out` 内逐项登记的原有或候选合成格式化目录。核对链接文本、每级路径及实际目标，创建、替换和恢复时立即重验。其他链接、目标漂移或外指均在任何写入前拒绝。

- 系统启动器使用 `/usr/bin/sandbox-exec`，默认拒绝。只允许加载所需系统和工具链文件、读取夹具、读写 `out` 和空设备。不继承个人环境，不改 HOME 或 CODEX_HOME。禁止网络。安装通道允许 Node 和指定的原生 Git 及其派生限制，采集通道不允许派生进程。系统工具已弃用；缺失、拒绝嵌套或未能证明约束时停止，不回退到普通启动。
- 每项执行前在同一启动器、工具链、参数模板、环境与权限下重做对应对照，只替换本次根和已锁定的入口。Node 和 Git 对 `out` 写入都须成功并核对内容；两者写只读输入目录均须被拒。另试 Node 读写真实用户目录下专门生成的合成诱饵，必须拒绝且原字节不变。不触碰任何个人数据。不能把启动失败当作拒绝。
- 使用 Git 时，还须按 ADR-009 在子进程的限制下重验独立仓库、对象、配置来源和 hooks 边界。禁止借用源仓库、全局 Git 配置、模板和个人工作树。任何一项失败均不执行目标。探针不是安装、候选访问或回滚的证据。

## C2 · 固定被测对象和失败点

下表是首批输入，逐文件与 `dd8b388` 及当前源码比对，差异均为零。旧程序是对照，不代替候选。只调用登记的局部入口；旧安装器的默认 `main`、`--apply` 和外部宿主命令禁止执行。

| 源路径 | 字节 | 原始 SHA-256 |
|---|---:|---|
| `scripts/install-agent-tools.cjs` | 14197 | `d4fab57285bd019bacb38280720a50e6f5d5ceaa492357627ee73404f8451c81` |
| `scripts/install-plugin.cjs` | 11900 | `e3fab16518aeb5006805c26c4f5267e5ac816d82ab76d28aab962344e5328403` |
| `scripts/plugin-cache.cjs` | 4053 | `5109b85eecae126bb4ced17446dba1b2c32a94838321bcb9c3b4435f5ad17079` |
| `tools/git-hooks/git-hooks.cjs` | 5721 | `3767b5af07b91ce7e17588a9d0498ccb74e868b711e2e46111f48a57c22cf7b8` |
| `plugins/organon/skills/kybernesis/scripts/collect.cjs` | 25574 | `3609cd0eededc4fbdf5af26e8677647079682da05b34817235208d9c6d2728aa` |
| `plugins/organon/skills/ichnos/scripts/trail.cjs` | 9742 | `eaa35e701e5e9c8cc091daf8d0830256a92abddc6b6f96741ece682abd293b4a` |

**两次锁定。** 本次只锁定上述已有字节和以下试验协议。P3 获准前不制作或试跑迁移实现。获准后每项先在隔离副本构造候选，再把源提交、源与目标相对路径、完整变更差异、依赖、工具链、启动参数、每份目标长度与 SHA-256、允许读写清单和故障点写入独立记录。零差异也须登记。新文件须记录全部内容和来源。由非作者核对封存记录后，执行前逐文件重算，只允许按该版清单启动；缺任一项、未核对或不一致即停。候选变化重新登记，不沿用结果。不能运行旧程序并把它的行为推定给候选。

| 隔离副本中的对象 | 作用、预期差异与失败点 |
|---|---|
| 轨迹 · `plugins/organon/tools/trail.cjs` | 复制上表最后一项，字节不变，仅路径变更。新旧各用独立根回放 P2 的 13 组固定输入、追加、拒绝写入及缺工具。分别满足 [trial-evidence.cjs](../../scripts/trial-evidence.cjs) 的逐行预期后，再比较退出码、产物和计数。URL 和无仓库提交只计未查。 |
| Git hooks · `tools/git-hooks/git-hooks.cjs` | 以 `applyRepository` 为操作入口。在写入本地测试路径后、选择 hooks 路径前，以及路径切换后、事务提交前注入失败。 |
| Stop hook · `scripts/install-agent-tools.cjs` | 改造 `applyInstall`，沿用 `removeManagedStopHook` 和 `writeJsonAtomic`。分别在首个设置文件替换后、第二端最后一次替换前及替换后注入。只改合成的 hooks.json 与 settings.json。 |
| 格式化入口 · 同一安装器及 `scripts/install-plugin.cjs` 的 `linkSkill` | 仅 `out` 内指定的合成工具链接。恢复只准指向原目标，原先不存在则移除本次新建项。在建立暂存链接后、替换目标前和链接生效后注入。不启动格式化程序。 |
| 插件注册 · `scripts/install-plugin.cjs` 和 `scripts/plugin-cache.cjs` | 以 `planActions` 为选项来源。把外部运行时替换为仅离线的合成注册存储。在第一端写后、第二端最后写前和注册生效后注入。不能据此证明真实宿主安装。 |
| 治理分离 · `scripts/install-agent-tools.cjs` | 候选默认安装移除 `planRules/applyRules` 调用；对比安装前后有、无 Agent Kit 和模拟外链三种布局。核对实际工具操作生效，规则、导入项、链接、目标和权限完全不变。外指链接或链接换向必须在写入前失败。 |

四类配置均由被测安装组件拥有事务和恢复逻辑；若需新模块，固定目标为隔离副本 `scripts/install-recovery.cjs`，按前述规则先封存。试验器只观察、注入和比对，不替组件恢复。每类分别覆盖原配置、未配置、停用和无关字段。逐个故障点核实前一步确已改变对应状态；没有实际变化的分支只验无操作，不能当作回滚成功。故障后按原始快照核对路径集合、内容、权限、链接、缺失项和有效开关。另验写后强杀并重启恢复、恢复中再次失败；无法还原或缺证据就停，保留现场，不声称已覆盖。

轨迹负例用安装通道中的封存包装入口启动内层 CLI，采集其退出码、信号及原始标准流。外层成功只代表采集完成。父进程逐案核对内层结果，非预期失败、缺字段、缺调用或超时均停。

入口限 `code` 下已登记的单文件，复杂目标由同目录已封存的入口加载只读子树；捕获加载路径，依赖也要逐文件核对。所有可变目录和合成用户根显式传入，禁止默认回落。任何需要未列明的子程序、写点或访问通道的目标均不运行。

## C3 · 观测被吞掉的访问

候选只在隔离副本改造上表 `collect.cjs`，沿用原相对路径。父进程预建 `out`；候选移除 `mkdirSync`，封存时复核，遗漏即停。按 ADR-008 先验证授权、两端输入根、项目集合与绝对时间窗，再读取和关联。输入格式取自仓库已有的合成测试及旧解析器，只证明相应合成格式下的行为。拒绝时不枚举输入。完整输出和临时操作逐项对照预登记的集合，标准流和关联结果也要核对。

- 采集通道由系统沙箱限制。Node 的 `--permission-audit` 仅作观测。预加载器把权限事件和已登记的文件访问在调用前通过单独管道交给父进程。父进程精确比对事件顺序、资源和首尾标记，拒绝事件不能列入允许计划。丢失记录、额外访问、错误顺序或非预期退出均失败。
- 同样输出 `allowed` 的两次调用，只有正常读取通过。先读诱饵并吞掉错误的一次必须出现拒绝记录且由父进程报 `TRIAL_ACCESS`。同样返回 `refused` 时，无读取的拒绝通过，提前枚举输入则必须被发现。两对对照都要在实际采集器启动前重新通过。
- 观测器只覆盖已审查的 CommonJS 文件接口：`existsSync`、`readdirSync`、`statSync`、`createReadStream`、`readFileSync`、`writeFileSync` 和相应权限事件。它不是全系统追踪器。用前对照全部代码和依赖；现有或新增的未覆盖接口、修改观测器、使用原生扩展、旁路或派生进程，先停并重做独立验证。

## C4 · 证据和重跑

- 主代理在正式插件树和临时根之外保管证据。预检在 `.scratch/trial-preflight/<run>/`，P3 使用独立的 `.scratch/trial-p3/<run>/`。父进程独占创建私有目录，子进程不能写入。每次运行先保存版本、用例、预期、授权边界和前次锚点；记录各阶段的合成输入、实际产物、拒绝、故障、比对及复核结果。二进制以无损编码保存。不得存真实配置原文、会话或凭据。
- [trial-receipts.cjs](../../scripts/trial-receipts.cjs) 为每份产物记录相对名、字节数和 SHA-256。把清单摘要和运行 ID 另存到只读复核快照。清单不自证来源。清理前先核实产物副本，再只清理清单内自建资源；退出、清理和保护复验都成功才能封为通过。任何失败保留失败记录，不覆盖也不自动重跑。非正常中断、未封存或归属不明则保留现场，停下核查。
- 只允许沿最新锚点追加。拒绝旧分支、重开、丢件、多件、篡改和链中断。历史核验不代表当前可用。修复后记录原因、新旧摘要和受影响项，在授权范围内重新跑完相关正反例；不得挑选成功次数。架构、权限、工具链、入口、依赖或检查器变化，作废相应批准，重新复核。P3 结束须由非执行者对同版四项及恢复结果独立复核；P4 另走正式裁决和授权。

</details>
