---
name: quick-design
description: "Lightweight design spec for small changes — tuning adjustments, minor mechanics, balance tweaks."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[brief description of the change]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit
-->

## 核心流程

### 1. 分类变更

首先，读取参数并确定此变更属于哪个类别：

- **Tuning** — 在现有系统中更改数字或平衡值，无行为更改 (最小路径)。示例："increase jump height from 5 to 6 units", "reduce enemy patrol speed by 10%"。
- **Tweak** — 对现有系统的小行为更改，不引入新状态、分支或系统。示例："make dash invincible on frame 1", "allow combo to cancel into roll"。
- **Addition** — 向现有系统添加一个小机制，可能引入 1-2 个新状态或交互。示例："add a parry window to the block mechanic", "add a charge variant to the basic attack"。
- **New Small System** — 一个独立功能，小到没有现有 GDD 且实施工作在大约一周以内。示例："achievement popup system", "simple day/night visual cycle"。

如果变更不适合这些类别 — 它引入了一个具有显著跨系统依赖的新系统、需要超过一周的实施、或从根本上改变现有系统的核心规则 — 停止并重定向到 `/design-system`。

向用户呈现分类并在继续之前确认它是正确的。如果没有参数，要求用户描述变更。

### 2. 上下文扫描

在起草任何内容之前，读取相关上下文：

- 搜索 `design/gdd/` 查找与此变更最相关的 GDD。读取此变更会影响的部分。
- 检查 `design/gdd/systems-index.md` 是否存在。如果存在，读取它以了解此系统在依赖图中的位置以及它属于哪个层级。如果不存在，记录 "No systems index found — skipping dependency tier check." 并继续。
- 检查 `design/quick-specs/` 查找以前接触过此系统的任何快速规格 — 避免与它们矛盾。
- 如果这是 Tuning 变更，还检查 `assets/data/` 查找保存相关值的数据文件。

报告发现的内容："Found GDD at [path]. Relevant section: [section name]. No conflicting quick specs found." (或记录发现的任何冲突。)

### 3. 起草快速设计规格

使用适合变更类别的规格格式。

#### 对于 Tuning 变更

生成单个表：

```markdown
# Quick Design Spec: [Title]

**Type**: Tuning
**System**: [System name]
**GDD Reference**: `design/gdd/[filename].md` — Tuning Knobs section
**Date**: [today]

## Change

| Parameter | Old Value | New Value | Rationale |
|-----------|-----------|-----------|-----------|
| [param]   | [old]     | [new]     | [why]     |

## Tuning Knob Mapping

Maps to GDD Tuning Knob: [knob name and its documented range].
New value is [within / at the edge of / outside] the documented range.
[If outside: explain why the range should be extended.]

## Acceptance Criteria

- [ ] [Parameter] reads [new value] from `assets/data/[file]`
- [ ] Behavior difference is observable in [specific context]
- [ ] No regression in [related behavior]
```

#### 对于 Tweak 和 Addition 变更

```markdown
# Quick Design Spec: [Title]

**Type**: [Tweak / Addition]
**System**: [System name]
**GDD Reference**: `design/gdd/[filename].md`
**Date**: [today]

## Change Summary

[1-2 sentences describing what changes and why.]

## Motivation

[Why is this change needed? What player experience problem does it solve?
Reference the relevant MDA aesthetic or player feedback if applicable.]

## Design Delta

Current GDD says (quoting `design/gdd/[filename].md`, [section]):

> [exact quote of the relevant rule or description]

This spec changes that to:

[New rule or description, written with the same precision as a GDD Detailed
Rules section. A programmer should be able to implement from this text alone.]

## New Rules / Values

[Full unambiguous statement of the replacement content. If this introduces
new states, list them. If it introduces new parameters, define their ranges.]

## Affected Systems

| System | Impact | Action Required |
|--------|--------|-----------------|
| [system] | [how it is affected] | [update GDD / update data file / no action] |

## Acceptance Criteria

- [ ] [Specific, testable criterion 1]
- [ ] [Specific, testable criterion 2]
- [ ] [Specific, testable criterion 3]
- [ ] No regression: [the original behavior this must not break]

## GDD Update Required?

[Yes / No]
[If yes: which file, which section, and what the update should say.]
```

#### 对于 New Small System 变更

使用修剪的 GDD 结构。仅包含直接必要的部分 — 除非系统特别需要，否则跳过 Player Fantasy、完整 Formulas 和 Edge Cases。

```markdown
# Quick Design Spec: [Title]

**Type**: New Small System
**Scope**: [1-2 sentence description of what this system does and doesn't do]
**Date**: [today]
**Estimated Implementation**: [hours]

## Overview

[One paragraph a new team member could understand. What does this system do,
when does it activate, and what does it produce?]

## Core Rules

[Unambiguous rules for the system. Use numbered lists for sequential behavior
and bullet lists for conditions. Be precise enough that a programmer can
implement without asking questions.]

## Tuning Knobs

| Knob | Default | Range | Category | Rationale |
|------|---------|-------|----------|-----------|
| [name] | [value] | [min–max] | [feel/curve/gate] | [why this default] |

All values must live in `assets/data/[appropriate-file].json`, not hardcoded.

## Acceptance Criteria

- [ ] [Functional criterion: does the right thing]
- [ ] [Functional criterion: handles the edge case]
- [ ] [Experiential criterion: feels right — what a playtest validates]
- [ ] [Regression criterion: does not break adjacent system]

## Systems Index

This system is not currently in `design/gdd/systems-index.md`.
[If it should be added: suggest which layer and priority tier.]
[If it is too small to track: state "This system is below systems-index
tracking threshold — quick spec is sufficient."]
```

### 4. 批准和归档

向用户完整呈现草稿。然后询问：

"May I write this Quick Design Spec to
`design/quick-specs/[kebab-case-title]-[YYYY-MM-DD].md`?"

在文件名中使用今天的日期。标题应该是变更的 kebab-case 描述 (如 `jump-height-tuning-2026-03-10`、`parry-window-addition-2026-03-10`)。

如果是，创建 `design/quick-specs/` 目录 (如果不存在)，然后写入文件。

如果需要 GDD 更新 (在规格中标记)，写入快速规格后单独询问：

"This spec modifies rules in [System Name]. May I update
`design/gdd/[filename].md` — specifically the [section name] section?"

在询问之前显示将更改的确切文本 (旧 vs 新)。没有明确批准不要进行 GDD 编辑。

### 5. 交接

写入文件后，输出：

```
Quick Design Spec written to: design/quick-specs/[filename].md
Type: [Tuning / Tweak / Addition / New Small System]
System: [system name]
GDD update: [Required — pending approval / Applied / Not required]

Next step: This spec is ready for `/story-readiness` validation before
implementation. Reference this spec in the story's GDD Reference field.
```

**Verdict**：**COMPLETE** — 快速设计规格已写入并准备好实施。

## 下一步

- 运行 `/story-readiness [story-path]` 在实施开始之前验证 story — 在 story 的 GDD Reference 字段中引用此规格
- 运行 `/dev-story [story-path]` 在 story 通过准备就绪检查后实施
- 如果变更超出预期，运行 `/design-system [system-name]` 改为编写完整的 GDD
