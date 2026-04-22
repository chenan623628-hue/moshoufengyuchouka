---
name: "help"
description: "Analyzes what is done and the users query and offers advice on what to do next. Use if user says what should I do next or what do I do now or I'm stuck or I don't know what to do"
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[optional: what you just finished, e.g. 'finished design-review' or 'stuck on ADRs']"
allowed-tools: Read, Glob, Grep
model: haiku
-->

# Studio Help — What Do I Do Next?

此技能是只读的 — 它报告发现但不写入文件。

此技能准确找出您在游戏开发管道中的位置并告诉您下一步是什么。它是 **轻量级的** — 不是完整审计。对于完整的差距分析，请使用 `/project-stage-detect`。

## 执行步骤

### Step 1: 确定当前阶段
按此顺序检查：

1. **读取 `production/stage.txt`** — 如果存在且有内容，这是权威的阶段名称。
2. **如果 stage.txt 缺失**，从工件推断阶段（最先进的匹配获胜）：
   - `src/` 有 10+ 个源文件 → `production`
   - `production/stories/*.md` 存在 → `pre-production`
   - `docs/architecture/adr-*.md` 存在 → `technical-setup`
   - `design/gdd/systems-index.md` 存在 → `systems-design`
   - `design/gdd/game-concept.md` 存在 → `concept`
   - 什么都没有 → `concept`（新项目）

### Step 2: 读取会话上下文
如果存在，读取 `production/session-state/active.md`。提取：
- 最近在处理什么
- 任何进行中的任务或未解决的问题
- 当前 epic/feature/task（如果存在）

### Step 3: 检查当前阶段的步骤完成情况
对于当前阶段中的每个步骤：
- **基于工件的检查**：如果步骤有 `artifact.glob`，使用 Glob 检查匹配模式的文件是否存在
- **手动步骤**：如果步骤有 `artifact.note`（无 glob），标记为 **MANUAL** — 无法自动检测，将询问用户

### Step 4: 查找位置并识别下一步
从完成数据，确定：

1. **最后确认完成的步骤** — 最远完成的必需步骤
2. **当前阻塞项** — 第一个未完成的*必需*步骤（这是用户接下来必须做的）
3. **可选机会** — 可以在阻塞项之前或同时完成的未完成*可选*步骤
4. **即将到来的必需步骤** — 当前阻塞项之后的必需步骤（显示为"即将到来"以便用户可以提前计划）

如果用户提供了参数（例如"刚刚完成 design-review"），使用它来推进他们命名的步骤，即使工件检查不明确。

### Step 5: 检查进行中的工作
如果 `active.md` 显示活跃任务或 epic：
- 在顶部突出显示："看起来您正在处理 [X]"
- 建议继续它或确认它是否完成

### Step 6: 呈现输出
保持 **简短直接**。这是快速定位，不是报告。

```
## Where You Are: [Phase Label]

**In progress:** [from active.md, if any]

### ✓ Done
- [completed step name]
- [completed step name]

### → Next up (REQUIRED)
**[Step name]** — [description]
Command: `[/command]`

### ~ Also available (OPTIONAL)
- **[Step name]** — [description] → `/command`

### Coming up after that
- [Next required step name] (`/command`)

---
Approaching **[next phase]** gate → run `/gate-check` when ready.
```

## 协作协议
- **永远不要自动运行下一个技能。** 推荐它，让用户调用它。
- **询问关于 MANUAL 步骤** 而不是假设完成或未完成。
- **一个主要建议** — 用户离开时应该确切知道接下来要做一件事。

## 推荐下一步
- `/project-stage-detect` — 完整的差距分析，列出所有缺失的工件
- `/gate-check` — 下一阶段的正式准备情况检查
- `/start` — 从头重新定位
