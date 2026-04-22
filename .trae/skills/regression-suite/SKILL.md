---
name: regression-suite
description: "Map test coverage to GDD critical paths, identify fixed bugs without regression tests."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[update | audit | report]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit
-->

## 核心流程

### 1. 解析参数

**模式**：
- `/regression-suite update` — 扫描此冲刺的新错误修复并检查回归测试是否存在；将新测试添加到套件清单
- `/regression-suite audit` — 全面审计所有 GDD 关键路径与现有测试覆盖；标记没有回归测试的路径
- `/regression-suite report` — 只读状态报告 (不写入)；适合冲刺审查
- 无参数 — 如果冲刺活跃则运行 `update`，否则运行 `audit`

### 2. 加载上下文

#### Step 2a — 加载现有的回归套件

如果存在，读取 `tests/regression-suite.md`。提取：
- 总注册回归测试
- 最后更新日期
- 任何标记为 `STALE` 或 `QUARANTINED` 的测试

如果不存在：记录 "No regression suite found — will create one."

#### Step 2b — 加载测试清单

Glob 所有测试文件：
```
tests/unit/**/*_test.*
tests/integration/**/*_test.*
tests/regression/**/*
```

对于每个文件，注意系统 (来自目录路径) 和文件名。
除非需要名称到测试的映射，否则不要读取测试文件内容。

#### Step 2c — 加载 GDD 关键路径

对于 `audit` 模式：读取 `design/gdd/systems-index.md` 获取所有系统。
对于每个 MVP 层级系统，读取其 GDD 并提取：
- 验收标准 (这些定义关键路径)
- 公式部分 (公式必须有回归测试)
- 边缘情况部分 (已知边缘情况应该有回归测试)

对于 `update` 模式：跳过完整 GDD 扫描。相反，读取当前冲刺计划和 story 文件以查找此冲刺中状态为 Complete 的 stories。

#### Step 2d — 加载已关闭的错误

Glob `production/qa/bugs/*.md` 并过滤具有 `Status: Closed` 或 `Status: Fixed` 字段的错误。注意：
- 错误所在的 story 或系统
- 修复描述中是否提到了回归测试

### 3. 映射覆盖 — 关键路径

仅适用于 `audit` 模式：

对于每个 GDD 验收标准，确定测试是否存在：

1. Grep `tests/unit/[system]/` 和 `tests/integration/[system]/` 查找与标准的关键名词/动词相关的文件名和函数名
2. 分配覆盖：

| Status | Meaning |
|--------|---------|
| **COVERED** | 存在针对此标准逻辑的测试文件 |
| **PARTIAL** | 存在测试但未覆盖所有情况 (如仅快乐路径) |
| **MISSING** | 未找到此关键路径的测试 |
| **EXEMPT** | Visual/Feel 或 UI 标准 — 设计上不可自动化 |

3. 将对应于公式或状态机的 MISSING 项目提升为 **HIGH PRIORITY** 间隙 — 这些是最可能的回归来源。

### 4. 映射覆盖 — 已修复的错误

对于每个已关闭的错误：

1. 从错误的元数据中提取系统 slug
2. Grep `tests/unit/[system]/` 和 `tests/integration/[system]/` 查找引用错误 ID 或特定失败场景的测试
3. 分配：
   - **HAS REGRESSION TEST** — 找到会捕获此错误的测试
   - **MISSING REGRESSION TEST** — 错误已修复但没有测试防止复发

对于 MISSING REGRESSION TEST 项目：
- 将它们标记为回归间隙
- 建议测试文件路径：`tests/unit/[system]/[bug-slug]_regression_test.[ext]`
- 注意："Without this test, this bug can silently return in a future sprint."

### 5. 检测覆盖漂移

当游戏增长但回归套件没有增长时，会发生覆盖漂移。

检查漂移指标：
- 此冲刺完成的 stories 在 `tests/` 中没有对应的测试文件
- 自上次回归套件更新以来添加到 `systems-index.md` 的新系统
- 自回归套件上次更新以来添加或修订的 GDD 部分 (如果可用，使用 Grep on GDD 文件修改提示，或询问用户)
- `tests/regression-suite.md` 最后更新日期与当前日期 — 如果间隙 > 2 个冲刺，标记为可能过时

### 6. 生成报告和套件清单

#### 报告格式 (对话中)

```
## Regression Suite Status

**Mode**: [update | audit | report]
**Existing registered tests**: [N]
**Test files scanned**: [N]

### Critical Path Coverage (audit mode only)
| System | Total ACs | Covered | Partial | Missing | Exempt |
|--------|-----------|---------|---------|---------|--------|
| [name] | [N] | [N] | [N] | [N] | [N] |

**Coverage rate (non-exempt)**: [N]%

### Bug Regression Coverage
| Bug ID | System | Severity | Has Regression Test? |
|--------|--------|----------|----------------------|
| BUG-NNN | [system] | S[N] | YES / NO ⚠ |

**Bugs without regression tests**: [N]

### Coverage Drift Indicators
[List new systems or stories with no test coverage, or "None detected."]

### Recommended New Regression Tests
| Priority | System | Suggested Test File | Covers |
|----------|--------|---------------------|--------|
| HIGH | [system] | `tests/unit/[system]/[slug]_regression_test.[ext]` | BUG-NNN / AC-[N] |
| MEDIUM | [system] | `tests/unit/[system]/[slug]_test.[ext]` | [criterion] |
```

#### 套件清单格式 (`tests/regression-suite.md`)

清单是一个精选索引 — 不是测试本身，而是哪些测试应该始终在发布前通过的注册表：

```markdown
# Regression Suite Manifest

> Last Updated: [date]
> Total registered tests: [N]
> Coverage: [N]% of GDD critical paths

## How to run

[Engine-specific command to run all regression tests]

## Registered Regression Tests

### [System Name]

| Test File | Test Function (if known) | Covers | Added |
|-----------|--------------------------|--------|-------|
| `tests/unit/[system]/[file]_test.[ext]` | `test_[scenario]` | AC-N / BUG-NNN | [date] |

## Known Gaps

Tests that should exist but don't yet:

| Priority | System | Suggested Path | Covers | Reason Not Yet Written |
|----------|--------|----------------|--------|------------------------|
| HIGH | [system] | `tests/unit/[system]/[path]` | BUG-NNN | Bug fixed without test |

## Quarantined Tests

Tests that are flaky or disabled (do not run in CI):

| Test File | Function | Reason | Quarantined Since |
|-----------|----------|--------|-------------------|
| (none) | | | |
```

### 7. 写入输出

询问："May I write/update `tests/regression-suite.md` with the current regression suite manifest?"

对于 `update` 模式：追加新条目；永远不要删除现有条目 (使用 `Edit` 进行有针对性的插入)。
对于 `audit` 模式：用更新的覆盖数据重写完整清单。
对于 `report` 模式：不写入任何内容。

写入后 (如果批准)：

- 对于每个 HIGH 优先级间隙："Consider creating the missing regression test before the next sprint. Run `/test-helpers` to scaffold the test file."
- 如果错误回归间隙 > 0："These bugs can silently return without regression tests. The next sprint should include a story to write the missing tests."
- 如果检测到覆盖漂移："Regression suite may be drifting. Consider running `/regression-suite audit` at the next sprint boundary."

**Verdict**：**COMPLETE** — 回归套件已更新。(如果用户拒绝写入：**Verdict**：**BLOCKED**。)

## 下一步

- 考虑在下一个冲刺之前创建缺失的回归测试。运行 `/test-helpers` 搭建测试文件
- 如果错误回归间隙 > 0：下一个冲刺应包含编写缺失测试的 story
- 如果检测到覆盖漂移：考虑在下一个冲刺边界运行 `/regression-suite audit`
