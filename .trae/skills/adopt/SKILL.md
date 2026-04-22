---
name: adopt
description: "Brownfield onboarding — audits existing project artifacts for template format compliance, classifies gaps by impact, and produces a numbered migration plan. Run this when joining an in-progress project or upgrading from an older template version."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[focus: full | gdds | adrs | stories | infra]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion
agent: technical-director
-->

## 核心流程

### Phase 1: 检测项目状态

1. 检测阶段 (如果没有 stage.txt)：
   - 10+ 源文件 → Production
   - Stories 存在 → Pre-Production
   - ADRs 存在 → Technical Setup
   - systems-index.md 存在 → Systems Design
   - game-concept.md 存在 → Concept
   - 无 → Fresh (建议运行 `/start`)

2. 检查以下文件是否存在：
   - `production/stage.txt`
   - `design/gdd/game-concept.md`
   - `design/gdd/systems-index.md`
   - `.claude/docs/technical-preferences.md`
   - `docs/engine-reference/`

### Phase 2: 格式审计

#### 2a: GDD 格式审计

每个 GDD 文件检查 8 个必需部分：
| 必需部分 | 标题模式 |
|---|---|
| Overview | `## Overview` |
| Player Fantasy | `## Player Fantasy` |
| Detailed Rules / Design | `## Detailed` or `## Core Rules` or `## Detailed Design` |
| Formulas | `## Formulas` or `## Formula` |
| Edge Cases | `## Edge Cases` |
| Dependencies | `## Dependencies` or `## Depends` |
| Tuning Knobs | `## Tuning` |
| Acceptance Criteria | `## Acceptance` |

#### 2b: ADR 格式审计

每个 ADR 文件检查关键部分：
| 部分 | 缺失影响 |
|---|---|
| `## Status` | **BLOCKING** |
| `## ADR Dependencies` | HIGH |
| `## Engine Compatibility` | HIGH |
| `## GDD Requirements Addressed` | MEDIUM |

#### 2c: systems-index.md 格式审计

检查：
- 括号状态值 (如 `"Needs Revision ("`) → **BLOCKING**
- 有效的状态值：`Not Started`, `In Progress`, `In Review`, `Designed`, `Approved`, `Needs Revision`
- 列结构：System name, Layer, Priority, Status

#### 2d: Story 格式审计

检查：
- `Manifest Version:` 字段
- TR-ID 引用 (`TR-[a-z]+-[0-9]+`)
- ADR 引用 (`ADR-`)
- Status 字段
- Acceptance criteria (checkbox list `- [ ]`)

#### 2e: 基础设施审计

| 工件 | 路径 | 缺失影响 |
|---|---|---|
| TR registry | `docs/architecture/tr-registry.yaml` | HIGH |
| Control manifest | `docs/architecture/control-manifest.md` | HIGH |
| Sprint status | `production/sprint-status.yaml` | MEDIUM |
| Stage file | `production/stage.txt` | MEDIUM |
| Engine reference | `docs/engine-reference/[engine]/VERSION.md` | HIGH |

### Phase 3: 分类和优先级

按严重性分层：
- **BLOCKING** — 会导致模板技能静默产生错误结果
- **HIGH** — 会导致生成的 stories 缺少安全检查
- **MEDIUM** — 降低质量和流水线追踪但不破坏功能
- **LOW** — 回溯改进，非紧急

### Phase 4: 构建迁移计划

按顺序执行：
1. BLOCKING 间隙优先
2. HIGH 间隙，基础设施先于 GDD/ADR 内容
3. MEDIUM 间隙，GDD 先于 ADR 再于 story
4. LOW 间隙最后

基础设施引导顺序：
1. 先修复 ADR 格式
2. 运行 `/architecture-review` → 引导 `tr-registry.yaml`
3. 运行 `/create-control-manifest` → 创建带版本戳的 manifest
4. 运行 `/sprint-plan update` → 创建 `sprint-status.yaml`
5. 运行 `/gate-check [phase]` → 写入 `stage.txt`

### Phase 5: 输出

生成 `docs/adoption-plan-[date].md` 文件，包含：
- 检测的阶段
- 引擎配置状态
- 审计的 GDD、ADR、Story 数量
- 按优先级分类的间隙列表
- 有序的行动计划 (带复选框)

## 下一步

- 完成迁移计划后，重新运行 `/adopt` 验证间隙是否已解决
- 运行 `/gate-check [current-phase]` 设置权威项目阶段
