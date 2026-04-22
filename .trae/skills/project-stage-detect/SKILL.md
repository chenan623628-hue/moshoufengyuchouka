---
name: project-stage-detect
description: "Automatically analyze project state, detect stage, identify gaps, and recommend next steps based on existing artifacts."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[optional: role filter like 'programmer' or 'designer']"
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash, Write
-->

## 核心流程

### 1. 扫描关键目录

分析项目结构和内容：

**设计文档** (`design/`)：
- 计数 `design/gdd/*.md` 中的 GDD 文件
- 检查 game-concept.md、game-pillars.md、systems-index.md
- 如果 systems-index.md 存在，计数总系统 vs 已设计系统
- 分析完整性 (Overview、Detailed Design、Edge Cases 等)
- 计数 `design/narrative/` 中的叙事文档
- 计数 `design/levels/` 中的关卡设计

**源代码** (`src/`)：
- 计数源文件 (与语言无关)
- 识别主要系统 (5+ 个文件的目录)
- 检查 core/、gameplay/、ai/、networking/、ui/ 目录
- 估计代码行数 (粗略规模)

**生产工件** (`production/`)：
- 检查活跃的冲刺计划
- 查找里程碑定义
- 查找路线图文档

**原型** (`prototypes/`)：
- 计数原型目录
- 检查 READMEs (已记录 vs 未记录)
- 评估原型是已存档还是活跃

**架构文档** (`docs/architecture/`)：
- 计数 ADRs (架构决策记录)
- 检查概述/索引文档

**测试** (`tests/`)：
- 计数测试文件
- 估计测试覆盖率 (粗略启发式)

### 2. 分类项目阶段

基于扫描的工件确定阶段。首先检查 `production/stage.txt` — 如果存在，使用其值 (来自 `/gate-check` 的显式覆盖)。否则，使用这些启发式方法自动检测 (从最先进向后检查)：

| Stage | Indicators |
|-------|-----------|
| **Concept** | 无游戏概念文档，头脑风暴阶段 |
| **Systems Design** | 游戏概念存在，系统索引缺失或不完整 |
| **Technical Setup** | 系统索引存在，引擎未配置 |
| **Pre-Production** | 引擎已配置，`src/` 有 <10 个源文件 |
| **Production** | `src/` 有 10+ 个源文件，活跃开发中 |
| **Polish** | 仅显式 (由 `/gate-check` Production → Polish gate 设置) |
| **Release** | 仅显式 (由 `/gate-check` Polish → Release gate 设置) |

### 3. 协作间隙识别

**不要** 只列出缺失的文件。相反，**提出澄清问题**：

- "I see combat code (`src/gameplay/combat/`) but no `design/gdd/combat-system.md`. Was this prototyped first, or should we reverse-document?"
- "You have 15 ADRs but no architecture overview. Should I create one to help new contributors?"
- "No sprint plans in `production/`. Are you tracking work elsewhere (Jira, Trello, etc.)?"
- "I found a game concept but no systems index. Have you decomposed the concept into individual systems yet, or should we run `/map-systems`?"
- "Prototypes directory has 3 projects with no READMEs. Were these experiments, or do they need documentation?"

### 4. 生成阶段报告

**报告结构**：
```markdown
# Project Stage Analysis

**Date**: [date]
**Stage**: [Concept/Systems Design/Technical Setup/Pre-Production/Production/Polish/Release]
**Stage Confidence**: [PASS — clearly detected / CONCERNS — ambiguous signals / FAIL — critical gaps block progress]

## Completeness Overview
- Design: [X%] ([N] docs, [gaps])
- Code: [X%] ([N] files, [systems])
- Architecture: [X%] ([N] ADRs, [gaps])
- Production: [X%] ([status])
- Tests: [X%] ([coverage estimate])

## Gaps Identified
1. [Gap description + clarifying question]
2. [Gap description + clarifying question]

## Recommended Next Steps
[Priority-ordered list based on stage and role]
```

### 5. 角色过滤推荐 (可选)

如果用户提供了角色参数 (如 `/project-stage-detect programmer`)：

**Programmer**：
- 专注于架构文档、测试覆盖、缺失的 ADRs
- 代码到文档的间隙

**Designer**：
- 专注于 GDD 完整性、缺失的设计部分
- 原型文档

**Producer**：
- 专注于冲刺计划、里程碑跟踪、路线图
- 跨团队协调文档

**General** (无角色)：
- 所有间隙的整体视图
- 跨域的最高优先级项目

### 6. 写入前请求批准

**协作协议**：
```
I've analyzed your project. Here's what I found:

[Show summary]

Gaps identified:
1. [Gap 1 + question]
2. [Gap 2 + question]

Recommended next steps:
- [Priority 1]
- [Priority 2]
- [Priority 3]

May I write the full stage analysis to production/project-stage-report.md?
```

在创建文件之前等待用户批准。

## 下一步

- **概念存在但无系统索引？** → `/map-systems` 分解为系统
- **缺少设计文档？** → `/reverse-document design src/[system]`
- **缺少架构文档？** → `/architecture-decision` 或 `/reverse-document architecture`
- **原型需要文档？** → `/reverse-document concept prototypes/[name]`
- **无冲刺计划？** → `/sprint-plan`
- **接近里程碑？** → `/milestone-review`
