---
name: "sprint-status"
description: "Fast sprint status check. Reads the current sprint plan, scans story files for status, and produces a concise progress snapshot with burndown assessment and emerging risks."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[sprint-number or blank for current]"
allowed-tools: Read, Glob, Grep
model: haiku
-->

# Sprint Status

这是一个快速的态势感知检查，不是冲刺审查。它读取当前冲刺计划和 story 文件，扫描状态标记，并生成 30 行以内的简洁快照。

**此技能是只读的。** 它从不提议更改，从不询问写入文件，并且最多提出一个具体建议。

## 执行阶段

### 1. 查找 Sprint
- **如果提供了参数**（例如 `/sprint-status 3`），在 `production/sprints/` 中搜索匹配 `sprint-03.md`、`sprint-3.md` 或类似名称的文件。
- **如果没有提供参数**，在 `production/sprints/` 中找到最近修改的文件并将其视为当前冲刺。
- 如果 `production/sprints/` 不存在或为空，报告："未找到 sprint 文件。使用 `/sprint-plan new` 开始冲刺。"然后停止。

完整读取 sprint 文件。提取：
- 冲刺编号和目标
- 开始日期和结束日期
- 所有 story 或任务条目及其优先级（Must Have / Should Have / Nice to Have）、负责人和估算

### 2. 计算剩余天数
使用今天的日期和 sprint 文件中的冲刺结束日期，计算：
- 总冲刺天数
- 已过天数
- 剩余天数
- 时间消耗百分比

### 3. 扫描 Story 状态
**首先：检查 `production/sprint-status.yaml`。**

如果存在，直接读取它 — 它是权威的真实来源。从 `status` 字段提取每个 story 的状态。

**如果 `sprint-status.yaml` 不存在**（遗留 sprint 或首次设置），回退到 markdown 扫描：
1. 如果条目引用了 story 文件路径，检查文件是否存在。读取文件并扫描状态标记：DONE、COMPLETE、IN PROGRESS、BLOCKED、NOT STARTED（不区分大小写）。
2. 如果条目没有文件路径（sprint 计划中的内联任务），扫描 sprint 计划本身中该条目旁边的状态标记。
3. 如果未找到状态标记，分类为 NOT STARTED。
4. 如果引用了文件但不存在，分类为 MISSING 并记录。

### 4. 燃尽评估
计算：
- 任务完成（DONE 或 COMPLETE）
- 进行中任务（IN PROGRESS）
- 阻塞任务（BLOCKED）
- 未开始任务（NOT STARTED 或 MISSING）
- 完成百分比

通过比较完成百分比与时间消耗百分比评估燃尽：
- **On Track**：完成百分比在时间消耗百分比的 10 个点以内或超前
- **At Risk**：完成百分比落后时间消耗百分比 10-25 个点
- **Behind**：完成百分比落后时间消耗百分比超过 25 个点

### 5. 输出
保持总输出在 30 行以内。使用此格式：

```markdown
## Sprint [N] Status — [Today's Date]
**Sprint Goal**: [from sprint plan]
**Days Remaining**: [N] of [total] ([% time consumed])

### Progress: [complete/total] tasks ([%])

| Story / Task         | Priority   | Status      | Owner   | Blocker        |
|----------------------|------------|-------------|---------|----------------|
| [title]              | Must Have  | DONE        | [owner] |                |

### Burndown: [On Track / At Risk / Behind]

### Must-Haves at Risk
[List any Must Have stories that are BLOCKED or NOT STARTED with less than 40% of sprint time remaining. If none, write "None."]

### Emerging Risks
[Any risks visible from the story scan: missing files, cascading blockers, stories with no owner. If none, write "None identified."]

### Recommendation
[One concrete action, or "Sprint is on track — no action needed."]
```

### 6. 快速升级规则
在输出之前应用这些规则，如果触发则将标志放在输出顶部：

**关键标志** — 如果 Must Have stories 是 BLOCKED 或 NOT STARTED 且剩余冲刺时间少于 40%：
```
SPRINT AT RISK: [N] Must Have stories are not complete with [X]% of sprint time remaining. Recommend replanning with `/sprint-plan update`.
```

**完成标志** — 如果所有 Must Have stories 都是 DONE：
```
All Must Haves complete. Team can pull from Should Have backlog.
```

## 协作协议
此技能是只读的。它报告磁盘上文件中观察到的事实。

- 它不更新 sprint 计划
- 它不更改 story 状态
- 它不提议范围削减（那是 `/sprint-plan update`）
- 它每次运行最多提出一个建议

## 推荐下一步
- 对于特定 story 的更多详细信息，用户可以直接阅读 story 文件或运行 `/story-readiness [path]`
- 对于冲刺重新规划，使用 `/sprint-plan update`
- 对于冲刺结束回顾，使用 `/milestone-review`
