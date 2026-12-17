# Localized Request and Output Rules

Use this section only when request language, route examples, or saved artifact labels need localized handling. Keep planner mechanics in `SKILL.md`. This section maps language-specific signals and labels.

## Chinese Routing Signals

| Route | Signals |
|---|---|
| Planner | `第一性原理`, `最佳方案`, `最佳实现`, `给出方案`, `先写方案`, `还有更好`, `是否应该`, `最佳了吗`, `取舍`, `架构演进`, `优化方案`, `ROI`, `值不值得做`, `现在要不要做` |
| Research-first | `深度分析`, `排查`, `定位`, `为什么`, `根因`, `掌握链路` |
| Review/critique | `计划评审`, `方案评审`, `审查计划`, `审查方案`, `看看这个计划有没有问题` |

## Chinese Route Examples

- `是否应该替换 X?` / `还有更好的吗?` / `最佳了吗?` -> Planner.
- `先不写代码，给最佳方案` / `给一个架构演进方案` -> Planner. `给最佳方案` selects the route, `先不写代码` only bounds scope.
- `深度分析为什么失败` -> Research-first. Plan only if the user asks for a fix path.
- `把方案转成实施计划` -> preserve the chosen solution. For an unavailable conversion, report that limit.
- `审查这个方案有没有问题` -> evaluate the existing proposal read-only. State any missing review capability.

## Chinese Output Labels

For Chinese requests, use Chinese prose and section labels. Keep code identifiers, commands, paths, status tokens, and quoted source text unchanged.

| English label | Chinese label |
|---|---|
| Input sources | 输入来源 |
| Recommendation | 建议 |
| Current-best path | 当前最佳路径 |
| Bestness Check | 最佳性检查 |
| Coverage map | 覆盖映射 |
| Next verification step | 下一步验证 |
| Root problem | 根问题 |
| True constraints | 真实约束 |
| Assumptions | 假设 |
| Closest alternative | 最接近替代方案 |
| Failure mode | 失败条件 |
| Open questions | 开放问题 |
