---
name: "create-epics"
description: "Translate approved GDDs + architecture into epics — one epic per architectural module. Defines scope, governing ADRs, engine risk, and untraced requirements."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[system-name | layer: foundation|core|feature|presentation | all] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Task, AskUserQuestion
agent: technical-director
-->

# 创建 Epics

将已批准的 GDD + 架构转换为 epics — 每个架构模块一个 epic。定义范围、管辖 ADR、引擎风险和未跟踪的需求。

**不分解为 stories** — 创建每个 epic 后运行 `/create-stories [epic-slug]`。

## 何时运行
在 `/create-control-manifest` 和 `/architecture-review` 通过之后运行。**每层运行一次**，接近该层的开发。不要在 Core 接近完成之前创建 Feature 层 epics — 设计会发生变化。

## 输出
- `production/epics/[epic-slug]/EPIC.md`
- `production/epics/index.md`

## 参数模式
- `/create-epics all` — 按层顺序处理所有系统
- `/create-epics layer: foundation` — 仅基础层
- `/create-epics layer: core` — 仅核心层
- `/create-epics layer: feature` — 仅功能层
- `/create-epics layer: presentation` — 仅展示层
- `/create-epics [system-name]` — 一个特定系统
- 无参数 — 询问："您想为哪个层或系统创建 epics？"

## 执行阶段

### Phase 1: 解析参数
1. 解析审查模式：`--review [full|lean|solo]`，否则读取 `production/review-mode.txt`，默认 `lean`
2. 解析模式：`all`、`layer:xxx`、`[system-name]` 或无参数

### Phase 2: 加载输入

#### Step 2a — 摘要扫描（快速）
在完整读取任何内容之前，先 Grep 所有 GDD 的 `## Summary` 部分：
```
Grep pattern="## Summary" glob="design/gdd/*.md"
```

对于 `layer:` 或 `[system-name]` 模式：根据摘要快速引用过滤到仅范围内的 GDD。跳过完整读取范围外的任何内容。

#### Step 2b — 完整文档加载（仅范围内系统）
仅为范围内的系统读取完整文档：
- `design/gdd/systems-index.md` — 权威系统列表、层、优先级
- 仅范围内的 GDD（Approved 或 Designed 状态）
- `docs/architecture/architecture.md` — 模块所有权和 API 边界
- 仅其领域覆盖范围内系统的已接受 ADR
- `docs/architecture/control-manifest.md` — 清单版本日期
- `docs/architecture/tr-registry.yaml` — 用于将需求追溯到 ADR 覆盖率
- `docs/engine-reference/[engine]/VERSION.md` — 引擎名称、版本、风险等级

报告："已加载 [N] 个 GDD，[M] 个 ADR，引擎：[name + version]。"

### Phase 3: 处理顺序
按依赖安全的层顺序处理：
1. **Foundation**（无依赖）
2. **Core**（依赖 Foundation）
3. **Feature**（依赖 Core）
4. **Presentation**（依赖 Feature + Core）

在每一层内，使用 `systems-index.md` 中的顺序。

### Phase 4: 定义每个 Epic
对于每个系统，将其映射到 `architecture.md` 中的架构模块。

对照 TR 注册表检查 ADR 覆盖率：
- **已跟踪需求**: 有已接受的 ADR 覆盖它们的 TR-ID
- **未跟踪需求**: 没有 ADR 的 TR-ID — 在继续前警告

在写入任何内容之前向用户展示：
```markdown
## Epic: [System Name]

**Layer**: [Foundation / Core / Feature / Presentation]
**GDD**: design/gdd/[filename].md
**Architecture Module**: [module name from architecture.md]
**Governing ADRs**: [ADR-NNNN, ADR-MMMM]
**Engine Risk**: [LOW / MEDIUM / HIGH]
**GDD Requirements Covered by ADRs**: [N / total]
**Untraced Requirements**: [list TR-IDs with no ADR, or "None"]
```

如果存在未跟踪的需求：
> "⚠️ [系统] 中有 [N] 个需求没有 ADR。可以创建 epic，但这些需求的 stories 将被标记为 Blocked，直到 ADR 存在。先运行 `/architecture-decision`，或者使用占位符继续。"

询问："我可以创建 Epic: [name] 吗？"
选项："是的，创建它"、"跳过"、"暂停 — 我需要先写 ADR"

### Phase 5: 写入 Epic 文件
批准后，询问："我可以将 epic 文件写入 `production/epics/[epic-slug]/EPIC.md` 吗？"

用户确认后，写入：

#### `production/epics/[epic-slug]/EPIC.md`
```markdown
# Epic: [System Name]

> **Layer**: [Foundation / Core / Feature / Presentation]
> **GDD**: design/gdd/[filename].md
> **Architecture Module**: [module name]
> **Status**: Ready
> **Stories**: Not yet created — run `/create-stories [epic-slug]`

## Overview

[1 段落描述此 epic 实现什么]

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|-----------------|-------------|
| ADR-NNNN: [title] | [1-line summary] | LOW/MEDIUM/HIGH |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-[system]-001 | [requirement text] | ADR-NNNN ✅ |
| TR-[system]-002 | [requirement text] | ❌ No ADR |

## Definition of Done

此 epic 完成时：
- 所有 stories 已实现、审查并通过 `/story-done` 关闭
- `design/gdd/[filename].md` 中的所有验收标准已验证
- 所有 Logic 和 Integration stories 在 `tests/` 中有通过的测试文件
- 所有 Visual/Feel 和 UI stories 在 `production/qa/evidence/` 中有签署的证据文档

## Next Step

运行 `/create-stories [epic-slug]` 将此 epic 分解为可实现的 stories。
```

#### 更新 `production/epics/index.md`
```markdown
# Epics Index

Last Updated: [date]
Engine: [name + version]

| Epic | Layer | System | GDD | Stories | Status |
|------|-------|--------|-----|---------|--------|
| [name] | Foundation | [system] | [file] | Not yet created | Ready |
```

### Phase 6: 交接
为请求的范围写入所有 epics 后：

- **Foundation + Core 完整**: 这些是 Pre-Production → Production 门禁所需的。运行 `/gate-check production` 检查准备情况。
- **提醒**: Epics 定义范围。Stories 定义实现步骤。为每个 epic 运行 `/create-stories [epic-slug]`，然后开发人员才能接手工作。

## 协作协议
1. **一次一个 epic** — 在请求创建之前展示每个 epic 定义
2. **差距警告** — 在继续前标记未跟踪的需求
3. **写入前询问** — 每个 epic 批准后再写入任何文件
4. **不发明** — 所有内容来自 GDD、ADR 和架构文档
5. **永不创建 stories** — 此技能停在 epic 级别

## 推荐下一步
- 为每个 epic 运行 `/create-stories [epic-slug]`
- 所有 epics 完整后运行 `/sprint-plan`
