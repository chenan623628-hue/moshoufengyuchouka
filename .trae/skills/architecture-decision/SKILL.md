---
name: "architecture-decision"
description: "Creates an Architecture Decision Record (ADR) documenting a significant technical decision, its context, alternatives considered, and consequences. Every major technical choice should have an ADR."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[title] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Task, AskUserQuestion
-->

# 架构决策记录

创建架构决策记录（ADR），记录重大技术决策、其上下文、考虑的替代方案和后果。每个主要技术选择都应该有一个 ADR。

## 支持模式
- **正常模式**: `/architecture-decision [title]` — 创建新 ADR
- **改造模式**: `/architecture-decision retrofit [path]` — 完善现有 ADR 的缺失部分
- **无参数**: 询问标题后再继续

## 执行阶段

### Phase 0: 解析参数
1. 解析审查模式：`--review [full|lean|solo]`，否则读取 `production/review-mode.txt`，默认 `lean`
2. 检测改造模式：如果参数以 `retrofit` 开头，进入改造模式

**改造模式操作：**
1. 读取现有 ADR 文件
2. 识别缺失的部分：
   - `## Status` — 阻塞性缺失
   - `## ADR Dependencies` — 高优先级缺失
   - `## Engine Compatibility` — 高优先级缺失
   - `## GDD Requirements Addressed` — 中优先级缺失
3. 向用户展示缺失部分列表
4. 获取批准后添加缺失部分（不修改现有内容）

### Phase 1: 加载引擎上下文
在执行其他操作之前，先建立引擎环境：

1. 读取 `docs/engine-reference/[engine]/VERSION.md` 获取：
   - 引擎名称和版本
   - LLM 知识截止日期
   - 截止后版本风险等级

2. 从标题或用户描述中识别架构决策的**领域**
   - 常见领域：Physics、Rendering、UI、Audio、Navigation、Animation、Networking、Core、Input

3. 读取对应的模块参考文档：
   - `docs/engine-reference/[engine]/modules/[domain].md`

4. 显示知识差距警告（如果风险等级为 MEDIUM 或 HIGH）

### Phase 2: 收集上下文
1. 扫描 `docs/architecture/` 查找现有 ADR 以确定下一个编号
2. 读取相关代码、现有 ADR 和相关 GDD
3. 读取 `docs/registry/architecture.yaml` 检查现有架构立场

**架构注册表检查：**
在协作设计开始之前，向用户展示相关的锁定约束：
- 状态所有权
- 接口契约
- 禁止模式

如果提议的决策与任何已注册的立场冲突，立即暴露冲突并要求解决。

### Phase 3: 协作引导决策
在询问之前，先从已收集的上下文中推断最佳猜测：
- **问题**: 从标题 + GDD 上下文推断需要做出什么决策
- **替代方案**: 从引擎参考 + GDD 需求中提出 2-3 个具体选项
- **依赖**: 扫描现有 ADR 查找上游依赖
- **GDD 关联**: 提取标题直接关联的 GDD 系统

使用 `AskUserQuestion` 呈现假设：
- [A] 继续 — 使用这些假设起草
- [B] 更改替代方案列表
- [C] 调整 GDD 关联
- [D] 添加性能预算约束
- [E] 其他需要先更改的内容

### Phase 4: 生成 ADR
生成符合以下格式的 ADR：

```markdown
# ADR-[NNNN]: [Title]

## Status
[Proposed | Accepted | Deprecated | Superseded by ADR-XXXX]

## Date
[决策日期]

## Engine Compatibility
| Field | Value |
|-------|-------|
| **Engine** | [e.g. Godot 4.6] |
| **Domain** | [Physics / Rendering / UI / ...] |
| **Knowledge Risk** | [LOW / MEDIUM / HIGH] |
| **References Consulted** | [引擎参考文档列表] |
| **Post-Cutoff APIs Used** | [截止后版本的 API] |
| **Verification Required** | [需要验证的行为] |

## ADR Dependencies
| Field | Value |
|-------|-------|
| **Depends On** | [依赖的 ADR] |
| **Enables** | [此 ADR 解锁的决策] |
| **Blocks** | [此 ADR 阻塞的内容] |
| **Ordering Note** | [任何排序约束] |

## Context
### Problem Statement
[我们正在解决什么问题？]
### Constraints
[技术、时间线、资源约束]
### Requirements
[必须支持的需求]

## Decision
[具体的技术决策，足够详细以便实现]

### Architecture Diagram
[ASCII 图或系统架构描述]

### Key Interfaces
[创建的 API 契约或接口定义]

## Alternatives Considered
### Alternative 1: [Name]
- **Description**: [工作方式]
- **Pros**: [优点]
- **Cons**: [缺点]
- **Rejection Reason**: [为什么不选择]

## Consequences
### Positive
[好的结果]
### Negative
[权衡和接受的成本]
### Risks
[可能出错的地方 + 缓解措施]

## GDD Requirements Addressed
| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| [system] | [需求] | [此决策如何满足它] |

## Performance Implications
- **CPU**: [预期影响]
- **Memory**: [预期影响]

## Migration Plan
[如果更改现有代码，如何迁移]

## Validation Criteria
[我们如何知道这个决策是正确的？]
```

### Phase 5: 写入批准
使用 `AskUserQuestion`：
- "ADR 草稿已完成。我可以写入吗？"
  - [A] 写入 `docs/architecture/adr-[NNNN]-[slug].md`
  - [B] 还不行 — 我需要进一步审查

### Phase 6: 更新架构注册表
扫描已写入的 ADR 查找应注册的新架构立场：
- 它声称拥有的状态
- 它定义的接口契约（信号签名、方法 API）
- 它声称的性能预算
- 它明确做出的 API 选择
- 它禁止的模式

向用户展示候选列表并请求批准更新注册表。

### Phase 7: 交接
写入 ADR 后，使用 `AskUserQuestion` 提供下一步选项：
- [1] 写入 [下一个优先级 ADR]
- [N] 开始编写 GDD（如果所有先决条件 ADR 都已写入）
- [N+1] 在此会话中停止

> **重要提示**：要验证 ADR 与 GDD 的覆盖率，请在**新会话**中运行 `/architecture-review`。**永远不要在同一会话中同时运行 `/architecture-decision` 和 `/architecture-review`** — 审查代理必须独立于编写上下文才能给出无偏见的评估。
