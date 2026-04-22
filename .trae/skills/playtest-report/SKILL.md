---
name: playtest-report
description: "Generates a structured playtest report template or analyzes existing playtest notes into a structured format."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[new|analyze path-to-notes] [--review full|lean|solo]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write
-->

## 核心流程

### Phase 1: 解析参数

确定审查模式 (一次性，存储为本次运行的所有门生成)：
1. 如果传递了 `--review [full|lean|solo]` → 使用该值
2. 否则读取 `production/review-mode.txt` → 使用该值
3. 否则 → 默认为 `lean`

确定模式：

- `new` → 生成空白游戏测试报告模板
- `analyze [path]` → 读取原始笔记并用结构化发现填充模板

### Phase 2A: 新模板模式

生成此模板并输出给用户：

```markdown
# Playtest Report

## Session Info
- **Date**: [Date]
- **Build**: [Version/Commit]
- **Duration**: [Time played]
- **Tester**: [Name/ID]
- **Platform**: [PC/Console/Mobile]
- **Input Method**: [KB+M / Gamepad / Touch]
- **Session Type**: [First time / Returning / Targeted test]

## Test Focus
[What specific features or flows were being tested]

## First Impressions (First 5 minutes)
- **Understood the goal?** [Yes/No/Partially]
- **Understood the controls?** [Yes/No/Partially]
- **Emotional response**: [Engaged/Confused/Bored/Frustrated/Excited]
- **Notes**: [Observations]

## Gameplay Flow
### What worked well
- [Observation 1]

### Pain points
- [Issue 1 -- Severity: High/Medium/Low]

### Confusion points
- [Where the player was confused and why]

### Moments of delight
- [What surprised or pleased the player]

## Bugs Encountered
| # | Description | Severity | Reproducible |
|---|-------------|----------|-------------|

## Feature-Specific Feedback
### [Feature 1]
- **Understood purpose?** [Yes/No]
- **Found engaging?** [Yes/No]
- **Suggestions**: [Tester suggestions]

## Quantitative Data (if available)
- **Deaths**: [Count and locations]
- **Time per area**: [Breakdown]
- **Items used**: [What and when]
- **Features discovered vs missed**: [List]

## Overall Assessment
- **Would play again?** [Yes/No/Maybe]
- **Difficulty**: [Too Easy / Just Right / Too Hard]
- **Pacing**: [Too Slow / Good / Too Fast]
- **Session length preference**: [Shorter / Good / Longer]

## Top 3 Priorities from this session
1. [Most important finding]
2. [Second priority]
3. [Third priority]
```

### Phase 2B: 分析模式

在提供的路径读取原始笔记。与现有设计文档交叉引用。用结构化发现填充上述模板。标记任何与设计意图冲突的游戏测试观察结果。

### Phase 3: 行动路由

将所有发现分类到四个桶中：

- **Design changes needed** — 趣味性问题、玩家困惑、损坏的机制、与 GDD 预期体验冲突的观察结果
- **Balance adjustments** — 数值感觉不对、难度过于突兀或过于平缓
- **Bug reports** — 可重现的清晰实现缺陷
- **Polish items** — 不阻塞进度，但在后期是摩擦或手感问题

呈现分类列表，然后路由：

- **Design changes:** "Run `/propagate-design-change [path]` on the affected design document to find downstream impacts before making changes."
- **Balance adjustments:** "Run `/balance-check [system]` to verify the full balance picture before tuning values."
- **Bugs:** "Use `/bug-report` to formally track these."
- **Polish items:** "Add to the polish backlog in `production/` when the team reaches that phase."

### Phase 4: 保存报告

询问："May I write this playtest report to `production/qa/playtests/playtest-[date]-[tester].md`?"

如果是，写入文件，必要时创建目录。

## 下一步

- 首先处理最高优先级的发现类别。
- 解决设计变更后：重新运行 `/design-review` 检查更新后的 GDD。
- 修复错误后：重新运行 `/bug-triage` 更新优先级。
