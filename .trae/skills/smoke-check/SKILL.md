---
name: smoke-check
description: "在 QA 交接前运行关键路径冒烟测试关卡。执行自动化测试套件、验证核心功能并生成 PASS/FAIL 报告。在冲刺的故事实现后、手动 QA 开始前运行。失败的冒烟检查意味着构建还没有准备好进行 QA。"
---

## 冒烟检查工作流

**参数格式**: `[sprint | quick | --platform pc|console|mobile|all]`

**支持的工具**: Read, Glob, Grep, Write

---

## 说明

此技能是"实现完成"和"准备好进行 QA 交接"之间的关卡。它运行自动化测试套件、检查测试覆盖差距、与开发人员批量验证关键路径，并生成 PASS/FAIL 报告。

规则很简单：**失败冒烟检查的构建不交给 QA。** 将损坏的构建交给 QA 会浪费他们的时间并打击团队士气。

**输出**: `production/qa/smoke-[date].md`

---

## 解析参数

参数可以组合：`/smoke-check sprint --platform console`

### 基础模式（第一个参数，默认：`sprint`）:
- `sprint` — 针对当前冲刺的故事进行完整冒烟检查
- `quick` — 跳过覆盖扫描和第 3 批；用于快速重新检查

### 平台标志（`--platform`，默认：无）:
- `--platform pc` — 添加 PC 特定检查（键盘、鼠标、窗口模式）
- `--platform console` — 添加控制台特定检查（游戏手柄、TV 安全区域、平台认证要求）
- `--platform mobile` — 添加移动端特定检查（触摸、横竖屏、电池/热行为）
- `--platform all` — 添加所有平台变体；输出每个平台的结论表

---

## 阶段 1: 检测测试设置

在运行任何内容之前，了解环境：

1. **测试框架检查**: 验证 `tests/` 目录存在。
   如果不存在："在 `tests/` 未找到测试目录。运行 `/test-setup` 搭建测试基础设施，或如果测试在其他位置手动创建目录。" 然后停止。

2. **引擎检测**: 读取项目配置并提取引擎值。

3. **冒烟测试列表**: 检查是否存在 `production/qa/smoke-tests.md` 或 `tests/smoke/`。如果找到冒烟测试列表，加载它以供使用。

4. **QA 计划检查**: Glob `production/qa/qa-plan-*.md` 并取最近修改的文件。

---

## 阶段 2: 运行自动化测试

尝试通过 Bash 运行测试套件。根据检测到的引擎选择命令：

### Godot 4:
```bash
godot --headless --script tests/gdunit4_runner.gd 2>&1
```

如果 GDUnit4 运行器脚本不在该路径，尝试：
```bash
godot --headless -s addons/gdunit4/GdUnitRunner.gd 2>&1
```

### 未知引擎 / 未配置:
"引擎未配置。运行 `/setup-engine` 指定引擎，然后重新运行 `/smoke-check`。"

### 解析运行器输出:
- 运行的总测试数
- 通过计数
- 失败计数
- 任何失败测试的名称（最多 10 个；如果更多，记录计数）
- 运行器本身的任何崩溃或错误输出

---

## 阶段 3: 检查测试覆盖

从以下优先顺序绘制故事列表：
1. 在阶段 1 中找到的 QA 计划（其测试摘要表列出每个故事的预期测试文件路径）
2. `production/sprints/` 中的当前冲刺计划（最近修改的文件）
3. 如果传递了 `quick` 参数，完全跳过此阶段并记录：
   "覆盖扫描已跳过 — 运行 `/smoke-check sprint` 进行完整覆盖分析。"

对于范围内的每个故事：

1. 从故事的文件路径提取系统 slug
   （例如 `production/epics/combat/story-001.md` → `combat`）
2. Glob `tests/unit/[system]/` 和 `tests/integration/[system]/` 查找名称包含故事 slug 或密切相关术语的文件
3. 检查故事文件本身的 `Test file:` 头字段或"测试证据"章节

为每个故事分配覆盖状态：

| 状态 | 含义 |
|------|------|
| **COVERED** | 找到与此故事的系统和范围匹配的测试文件 |
| **MANUAL** | 故事类型是视觉/感觉或 UI；找到测试证据文档 |
| **MISSING** | 逻辑或集成故事没有匹配的测试文件 |
| **EXPECTED** | 配置/数据故事 — 不需要测试文件；抽查就足够 |
| **UNKNOWN** | 故事文件缺失或不可读 |

MISSING 条目是建议性差距。它们不会导致 FAIL 结论，但必须在报告中突出显示，并且必须在 `/story-done` 可以完全关闭这些故事之前解决。

---

## 阶段 4: 生成报告

组装完整的冒烟检查报告：

```markdown
## 冒烟检查报告
**日期**: [date]
**冲刺**: [sprint name / number, 或 "未识别"]
**引擎**: [engine]
**QA 计划**: [path, 或 "未找到 — 先运行 /qa-plan"]
**参数**: [sprint | quick | 空]

---

### 自动化测试

**状态**: [PASS ([N] tests, [N] passing) | FAIL ([N] failures) |
未运行 ([reason])]

[如果 FAIL，列出失败的测试:]
- `[test name]` — [来自运行器输出的简短失败描述]

[如果未运行:]
"需要手动确认：测试在您的本地 IDE 或 CI 中通过了吗？这将确定自动化测试行是否对 FAIL 结论有贡献。"

---

### 测试覆盖

| 故事 | 类型 | 测试文件 | 覆盖状态 |
|------|------|----------|----------|
| [title] | 逻辑 | `tests/unit/[system]/[slug]_test.[ext]` | 已覆盖 |
| [title] | 视觉/感觉 | `tests/evidence/[slug]-screenshots.md` | 手动 |
| [title] | 逻辑 | — | 缺失 ⚠ |
| [title] | 配置/数据 | — | 预期 |

**摘要**: [N] 已覆盖, [N] 手动, [N] 缺失, [N] 预期。

---

### 手动冒烟检查

- [x] 游戏启动无崩溃 — PASS
- [x] 新游戏开始 — PASS
- [x] [核心机制] — PASS
- [ ] [其他检查] — FAIL: [用户描述]
- [x] 存档/加载 — PASS
- [-] 性能 — 此会话未检查

---

### 缺失的测试证据

在通过 `/story-done` 标记为 COMPLETE 之前必须有测试证据的故事：

- **[story title]** (`[path]`) — 逻辑故事没有测试文件。
  预期位置: `tests/unit/[system]/[story-slug]_test.[ext]`

[如果没有:] "所有逻辑和集成故事都有测试覆盖。"

---

### 结论: [PASS | PASS WITH WARNINGS | FAIL]

[结论规则 — 第一个匹配的规则获胜:]

**FAIL** 如果以下任意:
- 自动化测试套件运行并报告一个或多个测试失败
- 任何第 1 批（核心稳定性）检查返回 FAIL
- 任何第 2 批（主要冲刺机制或回归检查）返回 FAIL

**PASS WITH WARNINGS** 如果所有:
- 自动化测试 PASS 或未运行（开发人员尚未确认）
- 所有第 1 批和第 2 批冒烟检查 PASS
- 一个或多个逻辑/集成故事有 MISSING 测试证据

**PASS** 如果所有:
- 自动化测试 PASS
- 所有批次中的所有冒烟检查 PASS 或 N/A
- 没有 MISSING 测试证据条目
```

---

## 阶段 5: 关卡集成

展示完整报告，然后询问：

"我可以将此冒烟检查报告写入 `production/qa/smoke-[date].md` 吗？"

只在批准后写入。

写入后，交付关卡结论：

### 如果结论是 FAIL:

"冒烟检查失败。在解决这些失败之前不要交给 QA：

[列出每个失败的自动化测试或冒烟检查，附带一行描述]

修复失败并再次运行 `/smoke-check` 以在 QA 交接前重新关卡。"

### 如果结论是 PASS WITH WARNINGS:

"冒烟检查通过但有警告。构建已准备好进行手动 QA。

要在受影响的故事上运行 `/story-done` 之前解决的建议项：
[列出 MISSING 测试证据条目]

QA 交接：与 qa-tester 代理共享 `production/qa/qa-plan-[sprint].md` 以开始手动验证。"

### 如果结论是 PASS:

"冒烟检查干净地通过。构建已准备好进行手动 QA。

QA 交接：与 qa-tester 代理共享 `production/qa/qa-plan-[sprint].md` 以开始手动验证。"

---

### 协作协议

- **永远不要将未运行视为自动 FAIL** — 记录为未运行并让开发人员手动确认状态。未确认的未运行会导致 PASS WITH WARNINGS，而不是 FAIL。
- **永远不要自动修复失败** — 报告它们并说明必须解决什么。不要尝试编辑源代码或测试文件。
- **PASS WITH WARNINGS 不阻塞 QA 交接** — 它记录供 `/story-done` 跟进的建议差距。
- **`quick` 参数** 跳过阶段 3（覆盖扫描）和阶段 4 第 3 批。用于修复特定失败后的快速重新检查。
- **在写入报告前询问** — 阶段 6 需要明确批准才能创建任何文件。
