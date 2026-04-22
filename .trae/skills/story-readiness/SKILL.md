---
name: "story-readiness"
description: "Validate that a story file is implementation-ready. Checks for embedded GDD requirements, ADR references, engine notes, clear acceptance criteria."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[story-file-path or 'all' or 'sprint']"
allowed-tools: Read, Glob, Grep, AskUserQuestion, Task
model: haiku
-->

# Story 准备状态

验证 story 文件包含开发人员开始实现所需的一切 — 没有冲刺中期设计中断，没有猜测，没有模糊的验收标准。在分配 story 之前运行它。

**此技能是只读的**。它永远不会编辑 story 文件。它报告发现并询问用户是否需要帮助填补差距。

## 输出
每个 story 的结论（READY / NEEDS WORK / BLOCKED）以及每个非就绪 story 的特定差距列表。

## 参数模式
- **特定路径**（例如 `/story-readiness production/epics/combat/story-001-basic-attack.md`）：验证该单个 story 文件。
- **`sprint`**: 从 `production/sprints/` 读取当前冲刺计划，提取它引用的每个 story 路径，验证每个。
- **`all`**: glob `production/epics/**/*.md`，排除 `EPIC.md` 索引文件，验证找到的每个 story 文件。
- **无参数**: 询问用户要验证哪个范围。

## 执行阶段

### Phase 0: 解析审查模式
1. 如果技能使用 `--review [full|lean|solo]` 调用 → 使用该值
2. 否则读取 `production/review-mode.txt` → 使用该值
3. 否则 → 默认为 `lean`

### Phase 1: 解析参数
1. 解析范围：特定路径、`sprint`、`all` 或无参数
2. 如果无参数，使用 `AskUserQuestion`：
   - "您想验证什么？"
   - 选项："特定 story 文件"、"当前冲刺中的所有 stories"、"production/epics/ 中的所有 stories"、"特定 epic 的 stories"

报告范围然后继续："正在验证 [N] 个 story 文件。"

### Phase 2: 加载支持上下文
在检查任何 stories 之前，先加载参考文档一次（不是每个 story）：

- `design/gdd/systems-index.md` — 了解哪些系统有已批准的 GDD
- `docs/architecture/control-manifest.md` — 了解存在哪些清单规则（如果文件不存在，注意一次；不要每个 story 重新标记）
- `docs/architecture/tr-registry.yaml` — 按 `id` 索引所有条目。用于验证 stories 中的 TR-ID
- 所有 ADR 状态字段 — 对于被检查的 stories 中引用的每个唯一 ADR，读取 ADR 文件并注意其 `Status:` 字段。缓存这些，这样您就不会为每个 story 重新读取相同的 ADR
- 当前冲刺文件（如果范围是 `sprint`）— 标识 Must Have / Should Have 优先级以用于升级决策

### Phase 3: Story 准备状态清单
对于每个 story 文件，评估下面的每个项目。一个 story 是 READY 仅当所有项目通过或明确标记为 N/A 并说明理由。

#### 设计完整性
- [ ] **GDD 需求已引用**: story 包含 `design/gdd/` 路径并引用该 GDD 中的特定需求、验收标准或规则 — 不只是 GDD 文件名。仅链接到文档而不追溯到特定需求不通过。
- [ ] **需求是自包含的**: story 中的验收标准无需打开 GDD 即可理解。开发人员不需要阅读单独的文档来理解 DONE 的含义。
- [ ] **验收标准是可测试的**: 每个标准都是特定的、可观察的条件 — 不是"实现 X"或"系统正常工作"。
- [ ] **没有验收标准需要判断调用**: 像"感觉响应"或"看起来不错"这样的标准如果没有定义的基准是不可测试的。这些必须替换为特定的可观察条件或游戏测试协议。

#### 架构完整性
- [ ] **ADR 已引用或 N/A 已说明**: story 引用至少一个 ADR，**或**明确说明"No ADR applies"并简要说明理由。
- [ ] **ADR 是 Accepted（不是 Proposed）**: 对于每个引用的 ADR，检查其 `Status:` 字段。
  - `Status: Accepted` → 通过。
  - `Status: Proposed` → **BLOCKED**: ADR 可能在被接受之前更改，story 的实现指导可能是错误的。
- [ ] **TR-ID 有效且活跃**: 如果 story 包含 `TR-[system]-NNN` 引用，在 TR 注册表中查找它。
- [ ] **清单版本是最新的**: 如果 story 在其头部有 `Manifest Version:` 日期。
- [ ] **引擎说明存在**: 对于此 story 可能接触的任何截止后引擎 API，包含实现说明或验证要求。
- [ ] **控制清单规则已说明**: 已引用控制清单中相关的层规则，**或**说明"N/A — 清单尚未创建"。

#### 范围清晰度
- [ ] **估算存在**: story 包含大小估算（小时、点数或 t-shirt 大小）。没有估算的 story 无法规划。
- [ ] **范围内/范围外边界已说明**: story 说明它**不**包含什么，或者在明确边界的语言中。
- [ ] **Story 依赖关系已列出**: 如果此 story 依赖于首先完成的其他 stories，则列出这些 story ID。如果没有依赖关系，明确说明"None"（不只是省略）。

#### 未解决问题
- [ ] **没有未解决的设计问题**: story 不包含在任何验收标准、实现说明或规则语句中标记为"UNRESOLVED"、"TBD"、"TODO"、"?"或等效标记的文本。
- [ ] **依赖 stories 不在 DRAFT 中**: 对于列为依赖的每个 story，检查文件是否存在且没有 DRAFT 状态。

#### 资产引用检查
- [ ] **引用的资产存在**: 扫描 story 文本中的资产路径模式。对于找到的每个资产路径：使用 Glob 检查文件是否存在。

#### DoD 定义
- [ ] **至少 3 个可测试的验收标准**: 少于 3 个表明 story 要么微不足道（应该是一个 story？）要么规格不足。
- [ ] **性能预算已说明（如果适用）**: 如果此 story 接触游戏循环、渲染或物理的任何部分，则存在性能预算或"无预期性能影响 — [reason]"说明。
- [ ] **Story Type 已声明**: story 在其头部包含 `Type:` 字段，标识测试类别。
- [ ] **测试证据要求清晰**: 如果设置了 Story Type，story 包含 `## Test Evidence` 部分，说明证据将存储在哪里。

### Phase 4: 结论分配
为每个 story 分配三个结论之一：

**READY** — 所有清单项通过或有明确的 N/A 理由。story 可以立即分配。

**NEEDS WORK** — 一个或多个清单项失败，但所有依赖 stories 都存在且不是 DRAFT。story 可以在分配前修复。

**BLOCKED** — 一个或多个依赖 stories 缺失或处于 DRAFT 状态，**或**关键设计问题（标记为 UNRESOLVED）没有所有者。story 在阻塞项解决之前无法分配。

### Phase 5: 输出格式

#### 单个 story 输出
```markdown
## Story Readiness: [story title]
File: [path]
Verdict: [READY / NEEDS WORK / BLOCKED]

### Passing Checks (N/[total])
[简要列出通过的项目]

### Gaps
- [Checklist item]: [缺失或错误的准确描述]
  Fix: [解决此差距所需的具体文本]

### Blockers (if BLOCKED)
- [什么阻塞]: [必须首先解决的 story ID 或设计问题]
```

#### 多个 story 聚合输出
```markdown
## Story Readiness Summary — [scope] — [date]

Ready:      [N] stories
Needs Work: [N] stories
Blocked:    [N] stories

### Ready Stories
- [story title] ([path])

### Needs Work
- [story title]: [主要差距 — 一行]

### Blocked Stories
- [story title]: Blocked by [story ID / design question]
```

#### 冲刺升级
如果范围是 `sprint` 且任何 Must Have stories 是 NEEDS WORK 或 BLOCKED，在输出顶部添加显著警告：

```markdown
WARNING: [N] Must Have stories 未准备好实现。
[列出它们及其主要差距或阻塞项。]
在冲刺开始前解决这些问题，或使用 `/sprint-plan update` 重新规划。
```

### Phase 6: 协作协议
此技能是只读的。它永远不会提议编辑或要求写入文件。

报告发现后，提供：

"您需要帮助填补这些 stories 中任何一个的差距吗？我可以为您批准草拟缺失的部分。"

**重定向规则:**
- 如果 story 文件根本不存在："此 story 文件完全缺失。运行 `/create-epics [layer]` 然后 `/create-stories [epic-slug]` 从 GDD 和 ADR 生成 stories。"
- 如果 story 没有 GDD 引用且工作看起来很小："此 story 没有 GDD 引用。如果更改很小（低于 ~4 小时），运行 `/quick-design [description]` 创建快速设计规范，然后在 story 中引用该规范。"

### Phase 7: 下一个 Story 交接
完成单个 story 准备状态检查（不是 `all` 或 `sprint` 范围）后：

1. 从 `production/sprints/` 读取当前冲刺文件（最近的）。
2. 查找 stories：
   - Status: READY 或 NOT STARTED
   - 不是刚刚检查的 story
   - 不被不完整的依赖关系阻塞
   - 在 Must Have 或 Should Have 层级

如果找到任何，最多显示 3 个：

```markdown
### Other Ready Stories in This Sprint

1. [Story name] — [1-line description] — Est: [X hrs]
2. [Story name] — [1-line description] — Est: [X hrs]

Run `/story-readiness [path]` 以在开始前验证。
```

如果没有冲刺文件存在或没有找到其他就绪的 stories，静默跳过此部分。

## 推荐下一步
- story 就绪后运行 `/dev-story [story-path]` 开始实现
- 运行 `/story-readiness sprint` 一次检查当前冲刺中的所有 stories
- 如果 story 文件完全缺失，运行 `/create-stories [epic-slug]`
