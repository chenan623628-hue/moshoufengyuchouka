---
name: onboard
description: "Generates a contextual onboarding document for a new contributor or agent joining the project. Summarizes project state, architecture, conventions, and current priorities."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[role|area]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write
-->

## 核心流程

### Phase 1: 加载项目上下文

读取 CLAUDE.md 了解项目概述和标准。

如果指定了特定角色，从 `.claude/agents/` 读取相关代理定义。

### Phase 2: 扫描相关区域

- 对于程序员：扫描 `src/` 了解架构、模式、关键文件
- 对于设计师：扫描 `design/` 了解现有设计文档
- 对于叙事：扫描 `design/narrative/` 了解世界构建和故事文档
- 对于 QA：扫描 `tests/` 了解现有测试覆盖
- 对于生产：扫描 `production/` 了解当前冲刺和里程碑

读取最近的变更 (如果有 git log) 以了解当前进度。

### Phase 3: 生成入职文档

```markdown
# Onboarding: [Role/Area]

## Project Summary
[2-3 sentence summary of what this game is and its current state]

## Your Role
[What this role does on this project, key responsibilities, who you report to]

## Project Architecture
[Relevant architectural overview for this role]

### Key Directories
| Directory | Contents | Your Interaction |
|-----------|----------|-----------------|

### Key Files
| File | Purpose | Read Priority |
|------|---------|--------------|

## Current Standards and Conventions
[Summary of conventions relevant to this role from CLAUDE.md and agent definition]

## Current State of Your Area
[What has been built, what is in progress, what is planned next]

## Current Sprint Context
[What the team is working on now and what is expected of this role]

## Key Dependencies
[What other roles/systems this role interacts with most]

## Common Pitfalls
[Things that trip up new contributors in this area]

## First Tasks
[Suggested first tasks to get oriented and productive]

1. [Read these documents first]
2. [Review this code/content]
3. [Start with this small task]

## Questions to Ask
[Questions the new contributor should ask to get fully oriented]
```

### Phase 4: 保存文档

向用户呈现入职文档。

询问："May I write this to `production/onboarding/onboard-[role]-[date].md`?"

如果是，写入文件，必要时创建目录。

## 下一步

- 在新贡献者第一次会话之前与他们分享入职文档。
- 运行 `/sprint-status` 向新贡献者显示当前进度。
- 如果贡献者需要下一步做什么的指导，运行 `/help`。
