---
name: team-ui
description: "协调 UI 团队完成完整的 UX 管道：从 UX 规格编写到视觉设计、实现、审查和优化。与 /ux-design、/ux-review 和工作室 UX 模板集成。"
---

## UI 团队协调工作流

**参数格式**: `[UI feature description]`

**支持的工具**: Read, Glob, Grep, Write

---

## 说明

调用时协调 UI 团队完成结构化管道。

---

## 阶段 1: 团队组成

- **UX 设计师** — 用户流程、线框图、可访问性、输入处理
- **UI 程序员** — UI 框架、屏幕、小部件、数据绑定、实现
- **美术总监** — 视觉风格、布局优化、与美术圣经的一致性
- **引擎 UI 专家** — 验证 UI 实现模式是否符合引擎特定的最佳实践
- **可访问性专家** — 在阶段 4 审计可访问性合规性

此管道使用的模板：
- `ux-spec.md` — 标准屏幕/流程 UX 规格
- `hud-design.md` — HUD 特定的 UX 规格
- `interaction-pattern-library.md` — 可重用的交互模式
- `accessibility-requirements.md` — 承诺的可访问性等级和要求

---

## 阶段 2: 管道

### 阶段 1a: 上下文收集

在设计任何内容之前，阅读并综合：
- `design/gdd/game-concept.md` — 平台目标和目标受众
- `design/player-journey.md` — 玩家到达此屏幕时的状态和上下文
- 与此功能相关的所有 GDD UI 要求部分
- `design/ux/interaction-patterns.md` — 要重用的现有模式（而非重新发明）
- `design/accessibility-requirements.md` — 承诺的可访问性等级（例如 Basic、Enhanced、Full）

如果 `design/ux/interaction-patterns.md` 不存在，立即展示差距：
> "interaction-patterns.md 不存在 — 没有要重用的现有模式。"

在 UX 设计师的简短摘要中总结上下文：玩家在做什么、他们需要什么、适用什么约束以及哪些现有模式相关。

### 阶段 1b: UX 规格编写

调用 `/ux-design [feature name]` 技能或直接委托给 UX 设计师，按照 `ux-spec.md` 模板生成 `design/ux/[feature-name].md`。

如果设计 HUD，请使用 `hud-design.md` 模板而非 `ux-spec.md`。

> **特殊情况说明：**
> - 具体来说，对于 HUD 设计，使用 `argument: hud` 调用 `/ux-design`（例如 `/ux-design hud`）。
> - 对于交互模式库，在项目开始时运行一次 `/ux-design patterns`，并在后续阶段引入新模式时更新它。

输出：`design/ux/[feature-name].md`，所有必需的规格章节已填写。

### 阶段 1c: UX 审查

规格完成后，调用 `/ux-review design/ux/[feature-name].md`。

**关口**: 在裁决为 APPROVED 之前不要继续到阶段 2。如果裁决为 NEEDS REVISION，UX 设计师必须解决标记的问题并重新运行审查。用户可以明确接受 NEEDS REVISION 风险并继续，但这必须是有意识的决策。

### 阶段 2: 视觉设计

**美术总监**:
- 审查完整的 UX 规格（流程、线框图、交互模式、可访问性注释）— 而不仅仅是线框图图像
- 从美术圣经应用视觉处理：颜色、排版、间距、动画风格
- 检查视觉设计是否保留可访问性合规性：验证颜色对比度，并确认颜色永远不是状态的唯一指示器（形状、文本或图标必须强化它）
- 指定美术管道所需的所有资产要求：指定大小的图标、背景纹理、字体、装饰元素 — 带有精确的尺寸和格式要求
- 确保与现有实现的 UI 屏幕一致
- 输出：带有样式笔记和资产清单的视觉设计规格

### 阶段 3: 实现

在实现开始之前，让**引擎 UI 专家**（来自 `.claude/docs/technical-preferences.md` 引擎专家 → UI 专家）审查 UX 规格和视觉设计规格以获取引擎特定的实现指导：
- 此屏幕应使用哪种引擎 UI 框架？（例如 Unity 中的 UI Toolkit vs UGUI，Godot 中的 Control 节点 vs CanvasLayer，Unreal 中的 UMG vs CommonUI）
- 提议的布局或交互模式有任何引擎特定的陷阱吗？
- 引擎推荐的小部件/节点结构？
- 输出：引擎 UI 实现笔记，在 UI 程序员开始之前移交给他们

如果未配置引擎，跳过此步骤。

**UI 程序员**:
- 按照 UX 规格和视觉设计规格实现 UI
- **使用 `design/ux/interaction-patterns.md` 中的模式** — 不要重新发明已经指定的模式。如果某个模式几乎合适但需要修改，记录偏差并标记它以供 UX 设计师审查。
- **UI 永远不会拥有或修改游戏状态** — 仅显示；为所有玩家操作发射事件
- 所有文本通过本地化系统 — 没有硬编码的玩家面向字符串
- 同时支持两种输入方法（键盘/鼠标和游戏手柄）
- 按照 `design/accessibility-requirements.md` 中承诺的等级实现可访问性功能
- 连接到游戏状态的数据绑定
- **如果在实现期间创建了任何新的交互模式**（即模式库中还没有的东西），在标记实现完成之前将其添加到 `design/ux/interaction-patterns.md`
- 输出：实现的 UI 功能

### 阶段 4: 审查（并行）

并行委托：
- **UX 设计师**: 验证实现与线框图和交互规格匹配。测试仅键盘和仅游戏手柄导航。检查可访问性功能是否正常工作。
- **美术总监**: 验证与美术圣经的视觉一致性。在最小和最大支持分辨率下检查。
- **可访问性专家**: 对照 `design/accessibility-requirements.md` 中记录的承诺可访问性等级验证合规性。将任何违规标记为阻止项。

所有三个审查流必须在继续到阶段 5 之前报告。

### 阶段 5: 优化

- 解决所有审查反馈
- 验证动画是可跳过的并尊重玩家的运动减少偏好
- 确认 UI 声音通过音频事件系统触发（没有直接的音频调用）
- 在所有支持的分辨率和宽高比下测试
- **验证 `design/ux/interaction-patterns.md` 是最新的** — 如果在此功能的实现期间引入了任何新模式，确认它们已添加到库中
- **确认所有 HUD 元素都尊重 `design/ux/hud.md` 中定义的视觉预算**（元素计数、屏幕区域分配、最大不透明度值）

---

## 快速参考 — 何时使用哪个技能

- `/ux-design` — 从零开始为屏幕、流程或 HUD 编写新的 UX 规格
- `/ux-review` — 在实现之前验证完成的 UX 规格
- `/team-ui [feature]` — 从概念到优化的完整管道（内部调用 `/ux-design` 和 `/ux-review`）
- `/quick-design` — 不需要完整新 UX 规格的小型 UI 更改

---

## 结论

**COMPLETE** — UI 功能通过完整管道交付（UX 规格 → 视觉 → 实现 → 审查 → 优化）。

**BLOCKED** — 管道暂停；在停止前展示阻止项及其阶段。

---

## 下一步

- 如果尚未批准，在最终规格上运行 `/ux-review`
- 在关闭故事之前，在 UI 实现上运行 `/code-review`
- 如果需要视觉或音频优化传递，运行 `/team-polish`
