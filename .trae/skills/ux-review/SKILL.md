---
name: "ux-review"
description: "Validates a UX spec, HUD design, or interaction pattern library for completeness, accessibility compliance, GDD alignment, and implementation readiness."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[file-path or 'all' or 'hud' or 'patterns']"
allowed-tools: Read, Glob, Grep
agent: ux-designer
-->

# UX Review

在 UX 规范进入实现管道之前验证它们。作为 `/team-ui` 管道中 UX 设计和视觉设计/实现之间的质量门。

**运行此技能：**
- 使用 `/ux-design` 完成 UX 规范后
- 在移交给 `ui-programmer` 或 `art-director` 之前
- 在 Pre-Production 到 Production 门禁检查之前（要求关键屏幕有已审查的 UX 规范）
- 在 UX 规范进行重大修订后

**结论级别：**
- **APPROVED** — 规范完整、一致且可实现
- **NEEDS REVISION** — 发现具体差距；在交接前修复但无需完全重新设计
- **MAJOR REVISION NEEDED** — 范围、玩家需求或完整性方面的基本问题；需要重大返工

## 执行阶段

### Phase 1: 解析参数
- **特定文件路径**（例如 `/ux-review design/ux/inventory.md`）：验证该一个文档
- **`all`**：查找 `design/ux/` 中的所有文件并验证每个
- **`hud`**：专门验证 `design/ux/hud.md`
- **`patterns`**：专门验证 `design/ux/interaction-patterns.md`
- **无参数**：询问用户要验证哪个规范

对于 `all`，先输出摘要表（文件 | 结论 | 主要问题），然后是每个的完整详细信息。

### Phase 2: 加载交叉引用上下文
在验证任何规范之前，加载：

1. **输入和平台配置**：读取 `.claude/docs/technical-preferences.md` 并提取 `## Input & Platform`
2. `design/accessibility-requirements.md` 中承诺的可访问性层级（如果存在）
3. `design/ux/interaction-patterns.md` 中的交互模式库（如果存在）
4. 规范头部中引用的 GDD（读取它们的 UI 需求部分）
5. `design/player-journey.md` 中的玩家旅程地图（如果存在）用于上下文到达验证

### Phase 3: 验证检查清单

#### UX 规范验证检查清单
**完整性（必需节）**
- [ ] 文档头部存在，包含 Status、Author、Platform Target
- [ ] Purpose & Player Need — 有玩家视角的需求陈述（不是开发者视角）
- [ ] Player Context on Arrival — 描述玩家的状态和之前的活动
- [ ] Navigation Position — 显示屏幕在层次结构中的位置
- [ ] Entry & Exit Points — 所有入口源和出口目的地都有记录
- [ ] Layout Specification — 定义了区域，存在组件库存表
- [ ] States & Variants — 至少：加载、空/已填充和错误状态有记录
- [ ] Interaction Map — 覆盖所有目标输入方法
- [ ] Data Requirements — 每个显示的数据元素都有源系统和所有者
- [ ] Events Fired — 每个玩家操作都有对应的事件或空解释
- [ ] Transitions & Animations — 至少指定了进入/退出转换
- [ ] Accessibility Requirements — 存在屏幕级别的需求
- [ ] Localization Considerations — 文本元素的最大字符数
- [ ] Acceptance Criteria — 至少 5 个具体的可测试标准

**质量检查**
- 玩家需求清晰度
- 状态完整性
- 输入方法覆盖
- 数据架构（没有数据元素将 "UI" 列为所有者）
- 可访问性
- GDD 对齐
- 模式库一致性
- 本地化
- 验收标准质量

### Phase 4: 输出结论

```markdown
## UX Review: [Document Name]
**Date**: [date]
**Document**: [file path]
**Platform Target**: [from header]
**Accessibility Tier**: [from header or accessibility-requirements.md]

### Completeness: [X/Y sections present]
### Quality Issues: [N found]
### GDD Alignment: [ALIGNED / GAPS FOUND]
### Accessibility: [COMPLIANT / GAPS / NON-COMPLIANT]
### Pattern Library: [CONSISTENT / INCONSISTENCIES FOUND]

### Verdict: APPROVED / NEEDS REVISION / MAJOR REVISION NEEDED
**Blocking issues**: [N] — must be resolved before implementation
**Advisory issues**: [N] — recommended but not blocking

[For APPROVED]: This spec is ready for handoff to `/team-ui` Phase 2 (Visual Design).
[For NEEDS REVISION]: Address the [N] blocking issues above, then re-run `/ux-review`.
[For MAJOR REVISION NEEDED]: The spec has fundamental gaps in [areas]. Recommend returning to `/ux-design` to rework [sections].
```

## 协作协议
此技能是 **READ-ONLY** — 它从不编辑或写入文件。它只报告发现。

提供结论后：
- 对于 **APPROVED**：建议运行 `/team-ui` 开始实现协调
- 对于 **NEEDS REVISION**：提供帮助修复具体差距（"您想让我帮助起草缺失的错误状态吗？"）— 但不要自动修复；等待用户指示
- 对于 **MAJOR REVISION NEEDED**：建议使用特定部分返回 `/ux-design` 进行返工

永远不要阻止用户继续 — 结论是建议性的。记录风险，呈现发现，让用户决定是否不顾顾虑继续。
