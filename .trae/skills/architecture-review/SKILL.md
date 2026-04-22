---
name: "architecture-review"
description: "Validates completeness and consistency of the project architecture against all GDDs. Builds a traceability matrix mapping every GDD technical requirement to ADRs, identifies coverage gaps, detects cross-ADR conflicts, verifies engine compatibility consistency across all decisions, and produces a PASS/CONCERNS/FAIL verdict."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[focus: full | coverage | consistency | engine | single-gdd path/to/gdd.md]"
allowed-tools: Read, Glob, Grep, Write, Task, AskUserQuestion
agent: technical-director
model: opus
-->

# 架构审查

验证项目架构的完整性和一致性，对照所有 GDD。构建可追溯性矩阵，将每个 GDD 技术需求映射到 ADR，识别覆盖差距，检测跨 ADR 冲突，验证所有决策的引擎兼容性一致性，并生成 PASS/CONCERNS/FAIL 结论。

## 参数模式
- **无参数 / `full`**: 完整审查 — 所有阶段
- **`coverage`**: 仅可追溯性 — 哪些 GDD 需求没有 ADR
- **`consistency`**: 仅跨 ADR 冲突检测
- **`engine`**: 仅引擎兼容性审计
- **`single-gdd [path]`**: 审查一个特定 GDD 的架构覆盖
- **`rtm`**: 需求可追溯性矩阵 — 扩展标准矩阵以包含故事文件路径和测试文件路径

## 执行阶段

### Phase 1: 加载所有内容

#### Phase 1a — 摘要扫描（快速，低 token）
在读取任何完整文档之前，使用 Grep 从所有 GDD 和 ADR 中提取 `## Summary` 部分：
```
Grep pattern="## Summary" glob="design/gdd/*.md"
Grep pattern="## Summary" glob="docs/architecture/adr-*.md"
```

#### Phase 1b — 完整文档加载
读取所有与模式相关的输入：

**设计文档：**
- `design/gdd/` 中的所有 GDD
- `design/gdd/systems-index.md` — 权威系统列表

**架构文档：**
- `docs/architecture/` 中的所有 ADR
- `docs/architecture/architecture.md`（如存在）

**引擎参考：**
- `docs/engine-reference/[engine]/VERSION.md`
- `docs/engine-reference/[engine]/breaking-changes.md`
- `docs/engine-reference/[engine]/deprecated-apis.md`
- `docs/engine-reference/[engine]/modules/` 中的所有文件

**项目标准：**
- `.claude/docs/technical-preferences.md`

### Phase 2: 从每个 GDD 提取技术需求
技术需求是任何暗示特定架构决策的语句。

**要提取的类别：**

| 类别 | 示例 |
|------|------|
| **数据结构** | "每个实体有健康值、最大健康值、状态效果" → 需要组件/数据模式 |
| **性能约束** | "碰撞检测必须以 60fps 运行，200 个实体" → 物理预算 ADR |
| **引擎能力** | "角色动画的反向运动学" → IK 系统 ADR |
| **跨系统通信** | "伤害系统同时通知 UI 和音频" → 事件/信号架构 ADR |
| **状态持久化** | "玩家进度在会话间持久化" → 存档系统 ADR |
| **线程/时序** | "AI 决策在主线程外发生" → 并发 ADR |
| **平台需求** | "支持键盘、游戏手柄、触摸" → 输入系统 ADR |

### Phase 3: 构建可追溯性矩阵
对于 Phase 2 中提取的每个技术需求，搜索 ADR：

1. 读取每个 ADR 的 "GDD Requirements Addressed" 部分
2. 检查它是否明确引用需求或其 GDD
3. 检查 ADR 的决策文本是否隐含覆盖需求
4. 标记覆盖状态：

| 状态 | 含义 |
|------|------|
| ✅ **Covered** | ADR 明确解决此需求 |
| ⚠️ **Partial** | ADR 部分覆盖，或覆盖不明确 |
| ❌ **Gap** | 没有 ADR 解决此需求 |

**矩阵格式：**
```markdown
## Traceability Matrix

| Requirement ID | GDD | System | Requirement | ADR Coverage | Status |
|----------------|-----|--------|-------------|--------------|--------|
| TR-combat-001 | combat.md | Combat | Hitbox detection < 1 frame | ADR-0003 | ✅ |
| TR-combat-002 | combat.md | Combat | Combo window timing | — | ❌ GAP |
```

### Phase 4: 跨 ADR 冲突检测
将每个 ADR 与其他每个 ADR 比较以检测矛盾。

**冲突类型：**
- **数据所有权冲突**: 两个 ADR 声称拥有相同数据的排他所有权
- **集成契约冲突**: ADR-A 假设系统 X 有接口 Y，但 ADR-B 定义系统 X 有不同接口
- **性能预算冲突**: ADR-A 分配 N ms 给物理，ADR-B 分配 N ms 给 AI，一起超过总帧预算
- **依赖循环**: ADR-A 说系统 X 在 Y 之前初始化；ADR-B 说 Y 在 X 之前初始化
- **架构模式冲突**: ADR-A 对子系统使用事件驱动通信；ADR-B 对同一子系统使用直接函数调用
- **状态管理冲突**: 两个 ADR 定义对同一游戏状态的权威

**检测后，分析 ADR 间的依赖图：**
1. 收集每个 ADR 的 "ADR Dependencies" 部分中的所有 `Depends On` 字段
2. **拓扑排序**: 确定正确的实现顺序
3. **标记未解决的依赖**: 如果 ADR-A 的 "Depends On" 字段引用仍为 `Proposed` 或不存在的 ADR
4. **循环检测**: 如果 ADR-A 依赖 ADR-B 且 ADR-B 依赖 ADR-A

### Phase 5: 引擎兼容性交叉检查
跨所有 ADR 检查引擎一致性：

**版本一致性：**
- 所有提及引擎版本的 ADR 是否都同意同一版本？
- 如果任何 ADR 是为较旧引擎版本编写的，将其标记为可能过时

**截止日期后 API 一致性：**
- 从所有 ADR 收集所有 "Post-Cutoff APIs Used" 字段
- 验证没有两个 ADR 对同一截止日期后 API 做出矛盾假设

**弃用 API 检查：**
- 在所有 ADR 中 Grep `deprecated-apis.md` 中列出的 API 名称
- 标记任何引用弃用 API 的 ADR

**缺失引擎兼容性部分：**
- 列出所有完全缺少引擎兼容性部分的 ADR

### Phase 5b: 设计修订标志（架构 → GDD 反馈）
对于 Phase 5 中的每个 **HIGH RISK 引擎发现**，检查任何 GDD 是否做出与已验证引擎现实矛盾的假设。

**特定检查情况：**
1. **截止日期后 API 行为与训练数据假设不同**
2. **ADR 中已知的引擎限制**
3. **弃用 API 冲突**

**GDD 修订标志表：**
```markdown
### GDD Revision Flags (Architecture → Design Feedback)

| GDD | Assumption | Reality (from ADR/engine-reference) | Action |
|-----|-----------|--------------------------------------|--------|
| combat.md | "Use HingeJoint3D damp for weapon recoil" | Jolt ignores damp — ADR-0003 | Revise GDD |
```

### Phase 6: 架构文档覆盖
如果 `docs/architecture/architecture.md` 存在，对照 GDD 验证它：
- `systems-index.md` 中的每个系统是否都出现在架构层中？
- 数据流部分是否覆盖 GDD 中定义的所有跨系统通信？
- API 边界是否支持 GDD 中的所有集成需求？
- 架构文档中有没有没有对应 GDD 的系统（孤立架构）？

### Phase 7: 输出审查报告

```markdown
## Architecture Review Report
Date: [date]
Engine: [name + version]
GDDs Reviewed: [N]
ADRs Reviewed: [M]

---

### Traceability Summary
Total requirements: [N]
✅ Covered: [X]
⚠️ Partial: [Y]
❌ Gaps: [Z]

### Coverage Gaps (no ADR exists)
For each gap:
  ❌ TR-[id]: [GDD] → [system] → [requirement]
     Suggested ADR: "/architecture-decision [suggested title]"
     Domain: [Physics/Rendering/etc]
     Engine Risk: [LOW/MEDIUM/HIGH]

### Cross-ADR Conflicts
[List all conflicts from Phase 4]

### ADR Dependency Order
[Topologically sorted implementation order]
[Unresolved dependencies and cycles if any]

### GDD Revision Flags
[GDD assumptions that conflict with verified engine behaviour]

### Engine Compatibility Issues
[List all engine issues from Phase 5]

### Architecture Document Coverage
[List missing systems and orphaned architecture from Phase 6]

---

### Verdict: [PASS / CONCERNS / FAIL]

PASS: All requirements covered, no conflicts, engine consistent
CONCERNS: Some gaps or partial coverage, but no blocking conflicts
FAIL: Critical gaps (Foundation/Core layer requirements uncovered),
      or blocking cross-ADR conflicts detected

### Blocking Issues (must resolve before PASS)
[List items that must be resolved — FAIL verdict only]

### Required ADRs
[Prioritised list of ADRs to create, most foundational first]
```

### Phase 8: 写入和更新可追溯性索引
询问用户写入批准：
- "审查完成。您想写入什么？"
  - [A] 写入所有三个文件（审查报告 + 可追溯性索引 + TR 注册表）
  - [B] 仅写入审查报告
  - [C] 暂时不写入 — 我需要先审查发现

### Phase 9: 交接
完成审查并写入批准的文件后，呈现：

1. **立即行动**: 列出要创建的前 3 个 ADR（先影响最大的差距，先基础层后功能层）
2. **门禁指南**: "当所有阻塞问题解决后，运行 `/gate-check pre-production` 推进"
3. **重新运行触发器**: "每个新 ADR 写入后重新运行 `/architecture-review` 以验证覆盖改善"
