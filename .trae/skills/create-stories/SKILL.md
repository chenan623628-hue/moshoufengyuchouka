---
name: "create-stories"
description: "Break a single epic into implementable story files. Reads the epic, its GDD, governing ADRs, and control manifest."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[epic-slug | epic-path] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Task, AskUserQuestion
agent: lead-programmer
-->

# 创建 Stories

将单个 epic 分解为可实现的 story 文件。读取 epic、其 GDD、管辖 ADR 和控制清单。

**每个 epic 运行此技能**，不是每层。先为 Foundation epics 运行，然后是 Core，依此类推 — 匹配依赖顺序。

## 输出
`production/epics/[epic-slug]/story-[NNN]-[slug].md` 文件

## 前置步骤
`/create-epics [system]`

## 后续步骤
`/story-readiness [story-path]` 然后 `/dev-story [story-path]`

## 参数模式
- `/create-stories [epic-slug]` — 例如 `/create-stories combat`
- `/create-stories production/epics/combat/EPIC.md` — 也接受完整路径
- 无参数 — 询问："您想将哪个 epic 分解为 stories？"

## 执行阶段

### Phase 1: 解析参数
1. 解析审查模式：`--review [full|lean|solo]`，否则读取 `production/review-mode.txt`（默认 `full`）
2. 解析 epic 路径或 slug

### Phase 2: 加载此 Epic 的所有内容
完整读取：
- `production/epics/[epic-slug]/EPIC.md` — epic 概述、管辖 ADR、GDD 需求表
- Epic 的 GDD (`design/gdd/[filename].md`) — 读取所有 8 部分，尤其是验收标准、公式和边界情况
- Epic 中列出的所有管辖 ADR — 读取 Decision、Implementation Guidelines、Engine Compatibility 和 Engine Notes 部分
- `docs/architecture/control-manifest.md` — 提取此 epic 层的规则；从头部注意 `Manifest Version` 日期
- `docs/architecture/tr-registry.yaml` — 加载此系统的所有 TR-ID

**ADR 存在验证**: 从 epic 读取管辖 ADR 列表后，确认每个 ADR 文件存在于磁盘上。如果找不到任何 ADR 文件，**在分解任何 story 之前立即停止**：

> "Epic 引用 [ADR-NNNN: title] 但 `docs/architecture/[adr-file].md` 未找到。
> 检查 epic 的 Governing ADRs 列表中的文件名，或运行 `/architecture-decision`
> 创建它。在所有引用的 ADR 文件都存在之前无法创建 stories。"

在继续到 Phase 3 之前，不要继续，直到所有引用的 ADR 文件都确认为止。

报告："已加载 epic [name]，GDD [filename]，[N] 个管辖 ADR（全部确认存在），控制清单 v[date]。"

### Phase 3: 按类型分类 Stories

| Story Type | 当验收标准引用...时分配 |
|---|---|
| **Logic** | 公式、数值阈值、状态转换、AI 决策、计算 |
| **Integration** | 两个或多个系统交互、跨边界信号、保存/加载往返 |
| **Visual/Feel** | 动画行为、VFX、"感觉响应"、时序、屏幕震动、音频同步 |
| **UI** | 菜单、HUD 元素、按钮、屏幕、对话框、工具提示 |
| **Config/Data** | 平衡调整值、仅数据文件更改 — 无新代码逻辑 |

混合 stories: 分配实现风险最高的类型。该类型确定 `/story-done` 关闭 story 之前需要什么测试证据。

### Phase 4: 将 GDD 分解为 Stories
对于每个 GDD 验收标准：

1. 将需要相同核心实现的相关标准分组
2. 每组 = 一个 story
3. 排序 stories: 基础行为优先，边界情况最后，UI 最后

**Story 大小规则**: 一个 story = 一个专注会话（~2-4 小时）。如果一组标准需要更长时间，拆分为两个 stories。

对于每个 story，确定：
- **GDD 需求**: 这满足哪个(些)验收标准？
- **TR-ID**: 在 `tr-registry.yaml` 中查找。使用稳定 ID。如果没有匹配，使用 `TR-[system]-???` 并警告。
- **管辖 ADR**: 哪个 ADR 管辖如何实现？
  - `Status: Accepted` → 正常嵌入
  - `Status: Proposed` → 设置 story `Status: Blocked` 并备注："BLOCKED: ADR-NNNN 是 Proposed — 运行 `/architecture-decision` 推进它"
- **Story Type**: 来自 Step 3 分类
- **引擎风险**: 来自 ADR 的 Knowledge Risk 字段

### Phase 5: 展示 Stories 以供审查
在写入任何文件之前，展示完整的 story 列表：

```markdown
## Stories for Epic: [name]

Story 001: [title] — Logic — ADR-NNNN
  Covers: TR-[system]-001 ([requirement 摘要])
  Test required: tests/unit/[system]/[slug]_test.[ext]

Story 002: [title] — Integration — ADR-MMMM
  Covers: TR-[system]-002, TR-[system]-003

[N stories total: N Logic, N Integration, N Visual/Feel, N UI, N Config/Data]
```

使用 `AskUserQuestion`：
- 提示："我可以将这些 [N] 个 stories 写入 `production/epics/[epic-slug]/` 吗？"
- 选项：`[A] 是的 — 写入所有 [N] 个 stories` / `[B] 还不行 — 我想先审查或调整`

### Phase 6: 写入 Story 文件
对于每个 story，写入 `production/epics/[epic-slug]/story-[NNN]-[slug].md`：

```markdown
# Story [NNN]: [title]

> **Epic**: [epic name]
> **Status**: Ready
> **Layer**: [Foundation / Core / Feature / Presentation]
> **Type**: [Logic | Integration | Visual/Feel | UI | Config/Data]
> **Manifest Version**: [date from control-manifest.md header]

## Context

**GDD**: `design/gdd/[filename].md`
**Requirement**: `TR-[system]-NNN`

**ADR Governing Implementation**: [ADR-NNNN: title]
**ADR Decision Summary**: [1-2 句子摘要]

**Engine**: [name + version] | **Risk**: [LOW / MEDIUM / HIGH]
**Engine Notes**: [来自 ADR Engine Compatibility 部分]

**Control Manifest Rules (this layer)**:
- Required: [相关必需模式]
- Forbidden: [相关禁止模式]
- Guardrail: [相关性能护栏]

---

## Acceptance Criteria

*来自 GDD `design/gdd/[filename].md`，范围限定为此 story:*

- [ ] [criterion 1]
- [ ] [criterion 2]

---

## Implementation Notes

*来自 ADR-NNNN Implementation Guidelines:*

[来自 ADR 的具体、可操作的指导]

---

## Out of Scope

*由相邻 stories 处理 — 不在这里实现:*

- [Story NNN+1]: [它处理什么]

---

## Test Evidence

**Story Type**: [type]
**Required evidence**:
- Logic: `tests/unit/[system]/[story-slug]_test.[ext]` — 必须存在并通过
- Integration: `tests/integration/[system]/[story-slug]_test.[ext]` 或游戏测试文档
- Visual/Feel: `production/qa/evidence/[story-slug]-evidence.md` + 签署
- UI: `production/qa/evidence/[story-slug]-evidence.md` 或交互测试
- Config/Data: 烟雾检查通过 (`production/qa/smoke-*.md`)

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: [Story NNN-1 must be DONE, or "None"]
- Unlocks: [Story NNN+1, or "None"]
```

### 同时更新 `production/epics/[epic-slug]/EPIC.md`
将 "Stories: Not yet created" 行替换为填充表格：

```markdown
## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | [title] | Logic | Ready | ADR-NNNN |
```

### Phase 7: 写入后
使用 `AskUserQuestion` 关闭，提供上下文感知的下一步：

检查：
- `production/epics/` 中是否还有其他没有 stories 的 epics？列出它们。
- 这是最后一个 epic 吗？如果是，将 `/sprint-plan` 作为选项包含。

小部件：
- 提示："[N] 个 stories 已写入 `production/epics/[epic-slug]/`。下一步？"
- 选项（包括所有适用的）：
  - `[A] 开始实现 — 运行 /story-readiness [first-story-path]`（推荐）
  - `[B] 为 [next-epic-slug] 创建 stories — 运行 /create-stories [slug]`（仅当其他 epics 还没有 stories 时）
  - `[C] 规划冲刺 — 运行 /sprint-plan`（仅当所有 epics 都有 stories 时）
  - `[D] 在此会话中停止`

在输出中注意："按顺序处理 stories — 每个 story 的 `Depends on:` 字段告诉您在开始之前必须完成什么。"

## 协作协议
1. **展示前读取** — 在展示 story 列表之前静默加载所有输入
2. **一次询问** — 一次展示 epic 的所有 stories，不是一个一个
3. **阻塞 stories 警告** — 在写入前标记任何带 Proposed ADR 的 story
4. **写入前询问** — 在写入文件之前获得完整 story 集的批准
5. **不发明** — 验收标准来自 GDD，实现说明来自 ADR，规则来自清单
6. **永不开始实现** — 此技能停在 story 文件级别
