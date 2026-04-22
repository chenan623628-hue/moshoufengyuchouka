---
name: "ux-design"
description: "Guided, section-by-section UX spec authoring for a screen, flow, or HUD. Reads game concept, player journey, and relevant GDDs to provide context-aware design guidance."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[screen/flow name] or 'hud' or 'patterns'"
allowed-tools: Read, Glob, Grep, Write, Edit, AskUserQuestion, Task
agent: ux-designer
-->

# UX Design

引导式、逐节 UX 规范编写，用于屏幕、流程或 HUD。读取游戏概念、玩家旅程和相关 GDD 以提供上下文感知的设计指导。

## 执行阶段

### 1. 解析参数和确定模式

| 参数 | 模式 | 输出文件 |
|------|------|-------------|
| `hud` | HUD 设计 | `design/ux/hud.md` |
| `patterns` | 交互模式库 | `design/ux/interaction-patterns.md` |
| 任何其他值（例如 `main-menu`、`inventory`） | 屏幕或流程的 UX 规范 | `design/ux/[argument].md` |
| 无参数 | 询问用户 | （见下文） |

**如果没有提供参数**，不要失败 — 而是询问。使用 `AskUserQuestion`：
- "我们今天在设计什么？"
  - 选项："特定屏幕或流程（我会命名）"、"游戏 HUD"、"交互模式库"、"我不确定 — 帮我弄清楚"

### 2. 收集上下文（读取阶段）
在询问用户任何内容之前阅读所有相关上下文。

**必需读取：**
- **游戏概念**：读取 `design/gdd/game-concept.md` — 如果缺失，警告：
  > "未找到游戏概念。先运行 `/brainstorm` 来建立游戏的基础，然后再设计 UX。"
  > 如果用户要求，无论如何继续。

**可选读取（如果存在则读取）：**
- **玩家旅程**：`design/player-journey.md` — 此屏幕出现在哪些旅程阶段？
- **GDD UI 需求**：Glob `design/gdd/*.md` 并 Grep 查找 `UI Requirements` 部分
- **现有 UX 规范**：Glob `design/ux/*.md` 并注意哪些屏幕已经有规范
- **交互模式库**：`design/ux/interaction-patterns.md`（如果存在）
- **美术圣经**：`design/art/art-bible.md`（如果找到）
- **可访问性需求**：`design/accessibility-requirements.md`（如果找到）
- **输入方法**：`.claude/docs/technical-preferences.md` 的 `## Input & Platform` 部分

### 3. 创建文件框架
用户确认后，**立即**创建带有空节标题的输出文件。这确保增量写入有目标，工作在中断后幸存。

询问："我可以在 `design/ux/[filename].md` 创建框架文件吗？"

### 4. 逐节编写
按顺序浏览每个部分。对于**每个部分**，遵循此循环：

```
Context  ->  Questions  ->  Options  ->  Decision  ->  Draft  ->  Approval  ->  Write
```

1. **Context**：说明此部分需要包含什么，并从阶段 2 收集的上下文中提出任何相关约束。
2. **Questions**：询问起草此部分需要什么。使用 `AskUserQuestion` 进行受限选择，使用对话文本进行开放式探索。
3. **Options**：在存在设计选择的地方，呈现 2-4 种方法以及利弊。
4. **Decision**：用户选择一种方法或提供自定义方向。
5. **Draft**：在对话中编写节内容以供审查。
6. **Approval**："这捕捉到了吗？我写入文件之前有任何更改吗？"
7. **Write**：使用 `Edit` 将 `[To be designed]` 占位符替换为已批准的内容。

编写每个部分后，更新 `production/session-state/active.md`。

### 5. 交叉引用检查
在将规范标记为准备好审查之前，运行这些检查：

1. **GDD 需求覆盖**：每个引用此屏幕的 GDD UI 需求是否在此规范中有对应的元素？
2. **模式库对齐**：此规范中使用的所有交互模式是否按名称引用？
3. **导航一致性**：此规范中的入口/出口点是否与任何相关规范中的导航映射匹配？
4. **可访问性覆盖**：规范是否解决了 `design/accessibility-requirements.md` 中承诺的可访问性层级？
5. **空状态**：每个依赖数据的元素是否定义了空状态？

### 6. 交接
所有节都获得批准并写入后：

在呈现选项之前，明确说明：

> "此规范应该在进入实现管道之前用 `/ux-review` 验证。
> Pre-Production 门禁要求所有关键屏幕规范都有审查结论。"

然后使用 `AskUserQuestion`：
- "现在运行 `/ux-review [filename]`，还是先做其他事情？"
  - 选项：
    - "现在运行 `/ux-review` — 验证此规范"
    - "先设计另一个屏幕，然后一起审查所有规范"
    - "使用此规范中的新模式更新交互模式库"
    - "到此为止"

## 协作协议
此技能在每一步都遵循协作设计原则：

1. **Question -> Options -> Decision -> Draft -> Approval** 用于每个部分
2. **`AskUserQuestion`** 在每个决策点
3. **"我可以写入 [filepath] 吗？"** 在框架之前和每个部分写入之前
4. **增量写入**：每个部分在批准后立即写入文件
5. **会话状态更新**：每次部分写入后

**美学尊重**：当布局或视觉选择归结为个人品味时，呈现选项并询问。不要因为"标准"而选择布局 — 始终确认。

**冲突暴露**：当 GDD 需求和可用屏幕空间冲突时，暴露冲突并呈现解决选项。永远不要默默地放弃需求。

## 推荐下一步
- 运行 `/ux-review [filename]` 以在进入实现管道之前验证此规范
- 运行 `/ux-design [next-screen]` 继续设计剩余的屏幕或流程
- 一旦所有关键屏幕都有已批准的 UX 规范，运行 `/gate-check pre-production`
