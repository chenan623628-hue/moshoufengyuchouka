---
name: "create-architecture"
description: "Guided, section-by-section authoring of the master architecture document for the game. Reads all GDDs, the systems index, existing ADRs, and the engine reference library to produce a complete architecture blueprint before any code is written."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[focus-area: full | layers | data-flow | api-boundaries | adr-audit] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Bash, AskUserQuestion, Task
agent: technical-director
-->

# 创建主架构文档

引导式、逐节编写游戏的主架构文档。在编写任何代码之前，读取所有 GDD、系统索引、现有 ADR 和引擎参考库以生成完整的架构蓝图。

## 与 `/architecture-decision` 的区别
- **ADR**: 记录单个点决策
- **此技能**: 创建为 ADR 提供上下文的整体系统蓝图

## 参数模式
- **无参数 / `full`**: 完整引导式演练 — 所有章节，从头到尾
- **`layers`**: 仅关注系统层图
- **`data-flow`**: 仅关注模块间数据流
- **`api-boundaries`**: 仅关注 API 边界定义
- **`adr-audit`**: 仅审计现有 ADR 的引擎兼容性差距

## 执行阶段

### Phase 0: 加载所有上下文
按此顺序加载完整项目上下文：

#### 0a. 引擎上下文（关键）
完整读取引擎参考库：
1. `docs/engine-reference/[engine]/VERSION.md` — 引擎名称、版本、LLM 截止、风险等级
2. `docs/engine-reference/[engine]/breaking-changes.md` — 所有高/中风险变更
3. `docs/engine-reference/[engine]/deprecated-apis.md` — 应避免的 API
4. `docs/engine-reference/[engine]/current-best-practices.md` — 截止后最佳实践
5. `docs/engine-reference/[engine]/modules/` 中的所有文件 — 各领域的当前 API 模式

如果未配置引擎，停止并提示：
> "未配置引擎。先运行 `/setup-engine`。不知道目标引擎和版本就无法编写架构。"

#### 0b. 设计上下文 + 技术需求提取
读取所有已批准的设计文档并从中提取技术需求：
- `design/gdd/game-concept.md` — 游戏支柱、类型、核心循环
- `design/gdd/systems-index.md` — 所有系统、依赖关系、优先级层级
- `.claude/docs/technical-preferences.md` — 命名约定、性能预算
- `design/gdd/` 中的每个 GDD — 提取：
  - 游戏规则暗示的数据结构
  - 陈述或暗示的性能约束
  - 系统需要的引擎能力
  - 跨系统通信模式
  - 必须持久化的状态
  - 线程或时序需求

构建**技术需求基线** — 从所有 GDD 中提取的完整需求列表，编号为 `TR-[gdd-slug]-[NNN]`。

#### 0c. 现有架构决策
读取 `docs/architecture/` 中的所有文件以了解已做出的决策。

#### 0d. 生成知识差距清单
在继续之前，向用户显示结构化摘要：
- 引擎：[名称 + 版本]
- LLM 训练覆盖范围：大约到 [版本]
- 截止后版本：[列表]
- 高风险领域：[关键变更]
- 中风险领域：[关键变更]
- 接触高/中风险领域的 GDD 系统：[列表]

询问："此清单识别出 [N] 个处于高风险引擎领域的系统。我是否可以继续构建架构，并在整个过程中标记这些警告？"

### Phase 1: 系统层映射
将 `systems-index.md` 中的每个系统映射到架构层：

```
┌─────────────────────────────────────────────┐
│  PRESENTATION LAYER                         │  ← UI, HUD, menus, VFX, audio
├─────────────────────────────────────────────┤
│  FEATURE LAYER                              │  ← gameplay systems, AI, quests
├─────────────────────────────────────────────┤
│  CORE LAYER                                 │  ← physics, input, combat, movement
├─────────────────────────────────────────────┤
│  FOUNDATION LAYER                           │  ← engine integration, save/load,
│                                             │    scene management, event bus
├─────────────────────────────────────────────┤
│  PLATFORM LAYER                             │  ← OS, hardware, engine API surface
└─────────────────────────────────────────────┘
```

对于每个 GDD 系统，询问：
- 它属于哪一层？
- 它的模块边界是什么？
- 它专属拥有什么？（数据、状态、行为）

在继续下一节之前，向用户展示提议的层分配并请求批准。

### Phase 2: 模块所有权映射
对于 Phase 1 中定义的每个模块，定义所有权：
- **Owns**: 此模块全权负责的数据和状态
- **Exposes**: 其他模块可以读取或调用的内容
- **Consumes**: 它从其他模块读取的内容
- **Engine APIs used**: 此模块直接调用的特定引擎类/节点/信号

按层格式化为表格，然后作为 ASCII 依赖图。

### Phase 3: 数据流
定义关键游戏场景中数据如何在模块间移动。至少覆盖：
1. **帧更新路径**: Input → Core systems → State → Rendering
2. **事件/信号路径**: 系统如何在不紧密耦合的情况下通信
3. **保存/加载路径**: 什么状态被序列化，哪个模块拥有序列化
4. **初始化顺序**: 哪些模块必须在其他模块之前启动

在何处有用的地方使用 ASCII 序列图。

### Phase 4: API 边界
定义模块之间的公共契约。对于每个边界：
- 模块向系统其余部分公开的接口是什么？
- 入口点是什么（函数/信号/属性）？
- 调用者必须遵守什么不变量？
- 模块必须向调用者保证什么？

### Phase 5: ADR 审计 + 可追溯性检查
对照 Phases 1-4 中构建的架构和技术需求基线审查所有现有 ADR。

#### ADR 质量检查
对于每个 ADR：
- [ ] 是否有引擎兼容性部分？
- [ ] 是否记录了引擎版本？
- [ ] 是否标记了截止后 API？
- [ ] 是否有"GDD Requirements Addressed"部分？
- [ ] 是否与会话中做出的层/所有权决策冲突？
- [ ] 对于固定引擎版本仍然有效吗？

#### 可追溯性覆盖率检查
将技术需求基线中的每个需求映射到现有 ADR。对于每个需求，检查任何 ADR 的"GDD Requirements Addressed"部分或决策文本是否覆盖它。

计算：X 个覆盖，Y 个差距。每个差距成为**必需的新 ADR**。

### Phase 6: 缺失 ADR 列表
根据完整架构，生成应该存在但尚不存在的 ADR 完整列表。按优先级分组：

**编码开始前必须有（基础层和核心层决策）：**
- [例如"场景管理和场景加载策略"]
- [例如"事件总线 vs 直接信号架构"]

**构建相关系统之前应该有：**
- [例如"库存序列化格式"]

**可以推迟到实现：**
- [例如"水的特定着色器技术"]

### Phase 7: 写入主架构文档
所有部分批准后，写入 `docs/architecture/architecture.md`。

文档结构：
```markdown
# [Game Name] — Master Architecture

## Document Status
- Version: [N]
- Last Updated: [date]
- Engine: [name + version]
- GDDs Covered: [list]
- ADRs Referenced: [list]

## Engine Knowledge Gap Summary
[来自 Phase 0d 清单的摘要]

## System Layer Map
[来自 Phase 1]

## Module Ownership
[来自 Phase 2]

## Data Flow
[来自 Phase 3]

## API Boundaries
[来自 Phase 4]

## ADR Audit
[来自 Phase 5]

## Required ADRs
[来自 Phase 6]

## Architecture Principles
[3-5 个关键原则]

## Open Questions
[推迟的决策]
```

### Phase 8: 交接
写入文档后，提供清晰的交接：
1. **接下来运行这些 ADR**（来自 Phase 6，按优先级）：列出前 3 个
2. **门禁检查**："当所有必需的 ADR 也写入后，运行 `/gate-check pre-production`。"

## 推荐下一步
- 为 Phase 6 中列出的每个必需 ADR 运行 `/architecture-decision [title]` — 先基础层 ADR
- 一旦写入必需的 ADR，运行 `/create-control-manifest` 以生成层规则清单
- 当所有必需的 ADR 写入且架构已签署后，运行 `/gate-check pre-production`
