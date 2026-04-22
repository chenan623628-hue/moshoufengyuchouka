---
name: "design-review"
description: "Reviews a game design document for completeness, internal consistency, implementability, and adherence to project design standards. Run this before handing a design document to programmers."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[path-to-design-doc] [--depth full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Edit, Task, AskUserQuestion
-->

# 设计审查

审查游戏设计文档的完整性、内部一致性、可实现性以及对项目设计标准的遵守情况。在将设计文档交给程序员之前运行此技能。

## 参数模式
- **`--depth full`**: 完整审查 — 所有阶段 + 专家代理委派
- **`--depth lean`**: 所有阶段，无专家代理 — 更快，单会话分析
- **`--depth solo`**: 仅阶段 1-4，无委派，无阶段 5 下一步提示 — 在另一个技能中调用时使用
- 默认：如果未提供标志，`full`

> **注意**: `--depth` 控制此技能的**分析深度**（生成多少专家代理）。它独立于 `production/review-mode.txt` 中的全局审查模式，后者控制总监门禁生成。这是两个不同的概念。

## 执行阶段

### Phase 0: 解析参数
提取 `--depth [full|lean|solo]`（如果存在）。默认值为 `full`。

### Phase 1: 加载文档
完整读取目标设计文档。读取 CLAUDE.md 以了解项目上下文和标准。读取目标文档引用或暗示的相关设计文档（检查 `design/gdd/` 中的相关系统）。

**依赖图验证:** 对于 Dependencies 部分中列出的每个系统，使用 Glob 检查其 GDD 文件是否存在于 `design/gdd/` 中。标记任何尚不存在的文件 — 这些是下游作者会遇到的损坏引用。

**传说/叙事一致性:** 如果 `design/gdd/game-concept.md` 或 `design/narrative/` 中的任何文件存在，读取它。注意此 GDD 中与已建立的世界规则、基调或设计支柱矛盾的任何机械选择。

**先前审查检查:** 检查 `design/gdd/reviews/[doc-name]-review-log.md` 是否存在。如果存在，读取最近的条目 — 注意给出的结论和列出的阻塞项。这是一次重新审查；跟踪先前的项是否已解决。

### Phase 2: 完整性检查
对照设计文档标准清单评估：

- [ ] 有概述部分（一段摘要）
- [ ] 有玩家幻想部分（预期感觉）
- [ ] 有详细规则部分（明确的机制）
- [ ] 有公式部分（所有数学都用变量定义）
- [ ] 有边界情况部分（处理不寻常情况）
- [ ] 有依赖部分（列出其他系统）
- [ ] 有调节旋钮部分（标识可配置值）
- [ ] 有验收标准部分（可测试的成功条件）

### Phase 3: 一致性和可实现性

**内部一致性:**
- 公式产生的值与描述的行为匹配吗？
- 边界情况与主要规则矛盾吗？
- 依赖是双向的吗（其他系统知道这个系统吗）？

**可实现性:**
- 规则是否足够精确，程序员可以无需猜测即可实现？
- 是否有任何"挥手"部分缺少细节？
- 考虑了性能影响吗？

**跨系统一致性:**
- 这与任何现有机制冲突吗？
- 这会与其他系统产生意外交互吗？
- 这与游戏已建立的基调和支柱一致吗？

### Phase 3b: 对抗性专家审查（仅 full 模式）
**在 `lean` 或 `solo` 模式下跳过此阶段。**

**此阶段在 full 模式下是必需的。** 不要跳过它。

**在生成任何代理之前**，打印此通知：
> "Full review: 并行生成专家代理。这通常需要 8-15 分钟。使用 `--review lean` 进行更快的单会话分析。"

#### Step 1 — 识别 GDD 接触的所有领域
读取 GDD 并识别存在的每个领域。GDD 可以同时接触多个领域 — 要彻底。

| 如果 GDD 包含... | 生成这些代理 |
|-------------------|---------------|
| 成本、价格、掉落、奖励、经济 | `economy-designer` |
| 战斗统计、伤害、健康、DPS | `game-designer`, `systems-designer` |
| AI 行为、寻路、目标 | `ai-programmer` |
| 关卡布局、生成、波次结构 | `level-designer` |
| 玩家进度、XP、解锁 | `economy-designer`, `game-designer` |
| UI、HUD、菜单、玩家显示 | `ux-designer`, `ui-programmer` |
| 对话、任务、故事、传说 | `narrative-director` |
| 动画、感觉、时序、juice | `gameplay-programmer` |
| 多人、同步、复制 | `network-programmer` |
| 音频提示、音乐触发器 | `audio-director` |
| 性能、绘制调用、内存 | `performance-analyst` |
| 引擎特定模式或 API | 主要引擎专家 |
| 验收标准、测试覆盖率 | `qa-lead` |
| 数据模式、资源结构 | `systems-designer` |
| 任何游戏玩法系统 | `game-designer`（总是） |

**始终至少生成 `game-designer` 和 `systems-designer` 作为基线最小值。** 每个 GDD 都接触他们的领域。

#### Step 2 — 并行生成所有相关专家
同时发出所有 Task 调用。不要一个一个生成。

**对抗性提示每个专家：**
> "这是 [system] 的 GDD 和主审查目前的结构发现。
> 你的工作**不是**验证这个设计 — 你的工作是**发现问题**。
> 从你的领域专业知识挑战设计选择。有什么不对、
> 规格不足、可能导致问题或完全缺失？
> 具体且批判性。欢迎与主审查意见不一致。"

#### Step 3 — 高级主管审查
所有专家响应后，生成 `creative-director` 作为**高级审查者**:
- 提供：GDD、所有专家发现、他们之间的任何分歧
- 询问："综合这些发现。最重要的问题是什么？你同意专家们的意见吗？你对这个设计的整体结论是什么？"
- creative-director 的综合成为阶段 4 中的**最终结论**。

#### Step 4 — 暴露分歧
如果专家之间或与 creative-director 不同意，**不要**默默选择一个观点。在阶段 4 中明确呈现分歧，以便用户可以裁决。

将每个发现标记为其来源：`[game-designer]`、`[economy-designer]`、`[creative-director]` 等。

### Phase 4: 输出审查
```markdown
## Design Review: [Document Title]
Specialists consulted: [list agents spawned]
Re-review: [Yes — prior verdict was X on YYYY-MM-DD / No — first review]

### Completeness: [X/8 sections present]
[列出缺失的部分]

### Dependency Graph
[列出每个声明的依赖及其 GDD 文件是否存在于磁盘上]
- ✓ enemy-definition-data.md — exists
- ✗ loot-system.md — NOT FOUND (file does not exist yet)

### Required Before Implementation
[编号列表 — 仅阻塞项。每个项都标记有来源代理。]

### Recommended Revisions
[编号列表 — 重要但不阻塞。来源标记。]

### Specialist Disagreements
[代理之间或与主审查意见不一致的任何情况。
呈现双方 — 不要默默解决。]

### Nice-to-Have
[次要改进，低优先级。]

### Senior Verdict [creative-director]
[创意总监的综合和整体评估。]

### Scope Signal
基于以下估计实现范围：依赖计数、公式计数、
接触的系统、以及是否需要新的 ADR。
- **S** — 单个系统，无公式，无新 ADR，<3 个依赖
- **M** — 中等复杂度，1-2 个公式，3-6 个依赖
- **L** — 多系统集成，3+ 个公式，可能需要新 ADR
- **XL** — 横切关注点，5+ 个依赖，可能需要多个新 ADR
明确标记："Rough scope signal: M (producer should verify before sprint planning)"

### Verdict: [APPROVED / NEEDS REVISION / MAJOR REVISION NEEDED]
```

此技能是只读的 — 阶段 4 期间不写入任何文件。

### Phase 5: 下一步
使用 `AskUserQuestion` 进行所有关闭交互。永远不要纯文本。

#### 第一个小部件 — 下一步做什么：
如果 **APPROVED**（首次通过，无需修订），直接进入系统索引小部件、审查日志小部件，然后是最终关闭小部件。

如果 **NEEDS REVISION** 或 **MAJOR REVISION NEEDED**，选项：
- `[A] 现在修订 GDD — 一起解决阻塞项`
- `[B] 在这里停止 — 在单独的会话中修订`
- `[C] 按原样接受并继续（仅当所有项都是建议性的）`

**如果用户选择 [A] — 现在修订：**
处理所有阻塞项，仅在您无法单独从 GDD 和现有文档解决问题时才询问设计决策。将所有设计决策问题分组到单个多标签 `AskUserQuestion` 中，然后再进行任何编辑 — 不要为每个阻塞器单独中断修订。

所有修订完成后，显示摘要表（阻塞器 → 应用的修复）并使用 `AskUserQuestion` 进行**修订后关闭小部件**：

- 提示："修订完成 — [N] 个阻塞器已解决。下一步？"
- 注意当前上下文使用情况：如果上下文高于 ~50%，添加："(推荐：重新审查前 /clear — 此会话已使用 X% 上下文。完整重新审查运行 5 个代理，需要干净的上下文。)"
- 选项：
  - `[A] 在新会话中重新审查 — /clear 后运行 /design-review [doc-path]`
  - `[B] 接受修订并标记已批准 — 更新系统索引，跳过重新审查`
  - `[C] 移动到下一个系统 — /design-system [next-system] (#N in design order)`
  - `[D] 在这里停止`

永远不要以纯文本结束修订流程。始终关闭此小部件。

#### 第二个小部件 — 系统索引更新（始终单独显示此）：
使用第二个 `AskUserQuestion`:
- 提示："我可以更新 `design/gdd/systems-index.md` 以将 [system] 标记为 [In Review / Approved] 吗？"
- 选项：`[A] 是的 — 更新它` / `[B] 不 — 保持原样`

#### 第三个小部件 — 审查日志（始终提供）：
使用第三个 `AskUserQuestion`:
- 提示："我可以将此审查摘要附加到 `design/gdd/reviews/[doc-name]-review-log.md` 吗？这会创建修订历史，以便将来的重新审查可以跟踪更改的内容。"
- 选项：`[A] 是的 — 附加到审查日志` / `[B] 不 — 跳过`

#### 最终关闭小部件 — 所有文件写入完成后始终显示：
一旦系统索引和审查日志小部件得到回答，检查项目状态并显示一个最终的 `AskUserQuestion`:

动态构建选项列表 — 仅包含真正下一步的选项：
- `[_] 运行 /design-review [other-gdd-path] — [system name] 仍为 [In Review / NEEDS REVISION]`（如果另一个 GDD 需要审查则包含）
- `[_] 运行 /consistency-check — 验证此 GDD 的值不与现有 GDD 冲突`（如果 ≥1 个其他 GDD 存在则始终包含）
- `[_] 运行 /review-all-gdds — 所有设计系统的整体设计理论审查`（如果 ≥2 个 GDD 存在则包含）
- `[_] 运行 /design-system [next-system] — 设计顺序中的下一个`（始终包含，命名实际系统）
- `[_] 在这里停止`

仅为包含的选项分配字母 A、B、C…。将最推进管道的选项标记为 `(recommended)`。

## 协作协议
1. **先扫描**: 检查所有工件和质量门禁
2. **询问未知项**: 不要对无法验证的事物假设 PASS
3. **展示发现**: 显示带状态的完整清单
4. **用户决定**: 结论是建议 — 用户做出最终决定
5. **获得批准**: "我可以将此审查摘要写入 `design/gdd/reviews/` 吗？"

## 推荐下一步
- 在新会话中运行 `/design-review [other-gdd-path]` 以审查其他 GDD
- 运行 `/consistency-check` 以验证此 GDD 的值不与现有 GDD 冲突
- 运行 `/review-all-gdds`（≥2 个 GDD 已设计后）进行跨 GDD 一致性检查
- 运行 `/gate-check systems-design` 当所有 MVP GDD 都已设计和审查时
