---
name: "design-system"
description: "Guided, section-by-section GDD authoring for a single game system. Gathers context from existing docs, walks through each required section collaboratively, cross-references dependencies, and writes incrementally to file."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "<system-name> [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Edit, Task, AskUserQuestion, TodoWrite
-->

# 系统设计文档编写

为单个游戏系统提供引导式、逐节 GDD 编写。从现有文档收集上下文，协作完成每个必需章节，交叉引用依赖关系，并增量写入文件。

## 执行阶段

### Phase 1: 解析参数与验证
系统名称是必需的。如果缺失：
1. 检查 `design/gdd/systems-index.md` 是否存在
2. 如果存在：读取它，找到优先级最高且状态为"Not Started"的系统

**检测改造模式：**
如果参数以 `retrofit` 开头或是现有 `.md` 文件路径：
1. 读取现有 GDD 文件
2. 识别哪些必需章节已存在
3. 识别哪些章节包含占位文本
4. 向用户展示后再继续

### Phase 2: 收集上下文（读取阶段）
在询问用户任何问题之前，先读取所有相关上下文。

**必需读取：**
- **游戏概念**: `design/gdd/game-concept.md`
- **系统索引**: `design/gdd/systems-index.md`
- **目标系统**: 在索引中找到系统
- **实体注册表**: `design/registry/entities.yaml`（如存在）
- **反思日志**: `docs/consistency-failures.md`（如存在）

**依赖读取：**
从系统索引中识别：
- **上游依赖**: 此系统依赖的系统
- **下游依赖**: 依赖此系统的系统

### Phase 3: 创建文件骨架
用户确认后，立即创建带有空章节标题的 GDD 文件。

**模板结构：**
```markdown
# [System Name]

> **Status**: In Design
> **Author**: [user + agents]
> **Last Updated**: [today's date]
> **Implements Pillar**: [from context]

## Overview
[To be designed]

## Player Fantasy
[To be designed]

## Detailed Design
### Core Rules
[To be designed]
### States and Transitions
[To be designed]
### Interactions with Other Systems
[To be designed]

## Formulas
[To be designed]

## Edge Cases
[To be designed]

## Dependencies
[To be designed]

## Tuning Knobs
[To be designed]

## Visual/Audio Requirements
[To be designed]

## UI Requirements
[To be designed]

## Acceptance Criteria
[To be designed]

## Open Questions
[To be designed]
```

### Phase 4: 逐节设计
按顺序遍历每个章节。对于**每个章节**，遵循此循环：

```
Context -> Questions -> Options -> Decision -> Draft -> Approval -> Write
```

#### 章节 A: 概述
**目标**: 陌生人能读懂的一段描述。

**要问的问题：**
- 一句话说这个系统是什么？
- 玩家如何与它交互？（主动/被动/自动）
- 为什么这个系统存在——没有它游戏会失去什么？

#### 章节 B: 玩家幻想
**目标**: 情感目标——玩家应该**感受到**什么。

**要问的问题：**
- 它服务于什么情感或权力幻想？
- 哪些参考游戏完美传达了这种感觉？是什么创造了它？
- 这是"你喜欢与之互动的系统"还是"你不会注意到的基础设施"？

#### 章节 C: 详细设计
**目标**: 程序员可以实现而无需提问的明确规范。

**分为小节：**
1. **核心规则**: 基本机制。对顺序过程使用编号规则，对属性使用项目符号
2. **状态与转换**: 如果系统有状态，映射每个状态和每个有效转换。使用表格
3. **与其他系统的交互**: 对于每个依赖，指定什么数据流入、什么流出、谁拥有接口

#### 章节 D: 公式
**目标**: 每个数学公式，带有定义的变量、指定的范围和注意的边界情况。

**格式：**
```
The [formula_name] formula is defined as:

`[formula_name] = [expression]`

**Variables:**
| Variable | Symbol | Type | Range | Description |
|----------|--------|------|-------|-------------|
| [name] | [sym] | float/int | [min–max] | [what it represents] |

**Output Range:** [min] to [max] under normal play; [behaviour at extremes]
**Example:** [worked example with real numbers]
```

#### 章节 E: 边界情况
**目标**: 明确处理不寻常情况，使它们不会成为 bug。

**格式：**
- **If [条件]**: [确切结果]. [如非显而易见则说明理由]

**要问的问题：**
- 零时发生什么？最大值时？超出范围的值？
- 当两个规则同时适用时发生什么？
- 如果玩家发现意外交互会发生什么？

#### 章节 F: 依赖
**目标**: 映射每个系统连接及其方向和性质。

**要问的问题：**
- 有没有我遗漏的依赖？
- 对于每个依赖，具体的数据接口是什么？
- 哪些依赖是硬的（系统没有它就无法工作）vs 软的（它增强但没有它也能工作）？

#### 章节 G: 调节旋钮
**目标**: 每个设计者可调整的值，带有安全范围和极端行为。

**要问的问题：**
- 设计者应该能够在不更改代码的情况下调整什么值？
- 对于每个旋钮，如果设置太高会什么会坏掉？太低？
- 哪些旋钮相互影响？（改变 A 使 B 无关）

#### 章节 H: 验收标准
**目标**: 证明系统按设计工作的可测试条件。

**格式（Given-When-Then）：**
- **GIVEN** [初始状态], **WHEN** [动作或触发器], **THEN** [可衡量结果]

**要问的问题：**
- 证明这有效的最小测试集是什么？
- 这个系统获得什么性能预算？（帧时间、内存）
- QA 测试人员首先会检查什么？

## 协作协议
1. **Question -> Options -> Decision -> Draft -> Approval** for every section
2. **Ask before writing**: 在写入文件前始终确认
3. **Incremental writing**: 每个章节批准后立即写入文件
4. **Cross-referencing**: 每个章节检查现有 GDD 是否有冲突
5. **Never**: 自动生成完整 GDD 并将其作为既成事实呈现
