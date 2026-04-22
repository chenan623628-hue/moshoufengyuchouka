---
name: skill-test
description: "验证技能文件的结构合规性和行为正确性。三种模式：static（静态检查）、spec（行为验证）、audit（覆盖率报告）。"
---

## 技能测试工作流

**参数格式**: `static [skill-name | all] | spec [skill-name] | category [skill-name | all] | audit`

**支持的工具**: Read, Glob, Grep, Write

---

## 四种模式

| 模式 | 命令 | 用途 |
|------|------|------|
| `static` | `/skill-test static [name|all]` | 静态检查 — 每个技能 7 项合规性检查 |
| `spec` | `/skill-test spec [name]` | 行为验证 — 评估测试规范中的断言 |
| `category` | `/skill-test category [name|all]` | 类别规范 — 根据类别特定指标检查技能 |
| `audit` | `/skill-test audit` | 覆盖率报告 — 技能、测试日期 |

---

## 阶段 1: 解析参数

从第一个参数确定模式：

- `static [name]` → 对一个技能运行 7 项结构检查
- `static all` → 对所有技能运行 7 项结构检查
- `category [name]` → 运行类别特定规范
- `category all` → 为每个有类别分配的技能运行类别规范
- `audit`（或无参数）→ 列出所有技能，显示覆盖率

---

## 阶段 2A: 静态模式 — 结构检查

对于正在测试的每个技能，完整读取其 `SKILL.md` 并运行所有 7 项检查：

### 检查 1 — 必需的前置元数据字段
文件必须在 YAML 前置元数据块中包含以下所有内容：
- `name:`
- `description:`

**失败** 如果缺少任何内容。

### 检查 2 — 多个阶段
技能必须有 ≥2 个编号阶段标题。查找模式：
- `## Phase N` 或 `## Phase N:`
- `## N.`（编号的顶级章节）

**失败** 如果找到少于 2 个类似阶段的标题。

### 检查 3 — 结论关键字
技能必须包含至少一个：`PASS`, `FAIL`, `CONCERNS`, `APPROVED`, `BLOCKED`, `COMPLETE`, `READY`, `COMPLIANT`, `NON-COMPLIANT`

**失败** 如果没有任何内容。

### 检查 4 — 协作协议语言
技能必须包含写入前询问语言。查找：
- `"May I write"`（规范形式）
- `"before writing"` 或文件写入指令附近的 `"approval"`
- 同一章节中接近的 `"ask"` + `"write"`

**警告** 如果缺失（一些只读技能合法地跳过这个）。
**失败** 如果 `allowed-tools` 包含 `Write` 或 `Edit` 但没有找到写入前询问语言。

### 检查 5 — 下一步交接
技能必须以推荐的下一步操作或后续路径结束。查找：
- 提及另一个技能的最终章节（如 `/story-done`, `/gate-check`）
- "Recommended next" 或 "next step" 措辞
- "Follow-Up" 或 "After this" 章节

**警告** 如果缺失。

### 检查 6 — 参数提示合理性
`argument-hint` 必须非空。如果技能正文中提及多个模式，提示应反映它们。

**警告** 如果提示为空或记录的模式与提示不匹配。

---

### 静态模式输出格式

对于单个技能：
```
=== 技能静态检查: /[name] ===

检查 1 — 前置元数据字段:    PASS
检查 2 — 多个阶段:       PASS (找到 7 个阶段)
检查 3 — 结论关键字:      PASS (PASS, FAIL, CONCERNS)
检查 4 — 协作协议: PASS ("May I write" 找到)
检查 5 — 下一步交接:     警告 (未找到后续章节)
检查 6 — 参数提示:         PASS

结论: 警告 (1 个警告, 0 个失败)
建议: 在技能末尾添加"后续操作"章节。
```

对于 `static all`，生成摘要表然后列出任何不合规的技能：
```
=== 技能静态检查: 全部 72 个技能 ===

技能                  | 结果         | 问题
-----------------------|--------------|-------
gate-check             | 合规         |
design-review          | 合规         |
story-readiness        | 警告         | 检查 5: 无交接
...

摘要: 68 合规, 3 警告, 1 不合规
综合结论: N 警告 / N 失败
```

---

## 阶段 2B: 审计模式 — 覆盖率报告

### 步骤 1 — 枚举所有技能

Glob `.trae/skills/*/SKILL.md` 以获取完整的技能列表。

### 步骤 2 — 生成报告

```
=== 技能测试覆盖率审计 ===
日期: [date]

技能 (72 个总数)

技能                  | 有测试 | 最后测试
-----------------------|--------|----------
gate-check             | 是     | 2026-01-01
design-review          | 是     | 从未
...

技能覆盖率:  72/72 (100%)
```

---

## 阶段 3: 推荐的下一步

任何模式完成后，提供上下文后续：

- `static [name]` 后: "如果存在测试规范，运行 `/skill-test spec [name]` 验证行为正确性。"
- 有失败的 `static all` 后: "首先解决不合规的技能。单独运行 `/skill-test static [name]` 以获取详细的修复指导。"
- `audit` 后: "从关键优先级差距开始。"
