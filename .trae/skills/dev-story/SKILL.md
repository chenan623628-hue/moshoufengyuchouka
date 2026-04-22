---
name: "dev-story"
description: "Read a story file and implement it. Loads the full context (story, GDD requirement, ADR guidelines, control manifest), routes to the right programmer agent for the system and engine, implements the code and test, and confirms each acceptance criterion."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[story-path]"
allowed-tools: Read, Glob, Grep, Write, Bash, Task, AskUserQuestion
-->

# Dev Story

此技能桥接规划和代码。它完整读取 story 文件，组装程序员所需的所有上下文，路由到正确的专家代理，并驱动实现完成 — 包括编写测试。

**每个 story 的循环：**
```
/qa-plan sprint           ← 在冲刺开始前定义测试需求
/story-readiness [path]   ← 开始前验证
/dev-story [path]         ← 实现它（此技能）
/code-review [files]      ← 审查它
/story-done [path]        ← 验证并关闭它
```

## 执行阶段

### Phase 1: 查找 Story
- **如果提供路径**：直接读取该文件。
- **如果没有参数**：检查 `production/session-state/active.md` 中活跃的 story。如果找到，确认："继续处理 [story title] — 对吗？"如果未找到，询问："我们正在实现哪个 story？"

### Phase 2: 加载完整上下文
**在加载任何上下文之前，验证必需文件是否存在。**

读取以下所有内容：
- **Story 文件**：提取标题、ID、层、类型、TR-ID、管辖 ADR、清单版本、验收标准、实现说明、范围外边界、测试证据、依赖关系
- **TR 注册表**：从 `docs/architecture/tr-registry.yaml` 查找 TR-ID
- **管辖 ADR**：读取 Decision、Implementation Guidelines、Engine Compatibility 部分
- **控制清单**：提取此 story 层的规则（必需模式、禁止模式、性能护栏）
- **引擎偏好**：从 `.claude/docs/technical-preferences.md` 读取引擎、命名约定、性能预算

### Phase 3: 路由到正确的程序员
根据 story 的 **Layer**、**Type** 和 **系统名称**，确定通过 Task 生成哪个专家。

**主要代理路由表：**
| Story 上下文 | 主要代理 |
|---|---|
| Foundation 层 — 任何类型 | engine-programmer |
| 任何层 — 类型: UI | ui-programmer |
| 任何层 — 类型: Visual/Feel | gameplay-programmer |
| Core 或 Feature — 游戏玩法机制 | gameplay-programmer |
| Core 或 Feature — AI 行为、寻路 | ai-programmer |
| Core 或 Feature — 网络、复制 | network-programmer |
| Config/Data — 无代码 | 无需代理 |

### Phase 4: 实现
通过 Task 生成选定的程序员代理，传入完整上下文包：
1. 完整的 story 文件内容
2. 当前 GDD 需求文本（来自 TR 注册表）
3. ADR Decision + Implementation Guidelines（逐字 — 不要总结）
4. 此层的控制清单规则
5. 引擎命名约定和性能预算
6. ADR Engine Compatibility 部分中的任何引擎特定说明
7. 必须创建的测试文件路径
8. 明确指令：**实现此 story 并编写测试**

### Phase 5: 编写测试
对于 **Logic** 和 **Integration** stories，测试必须作为此实现的一部分编写 — 不要推迟到以后。

对于 **Visual/Feel** 和 **UI** stories：无需自动化测试。提醒代理在实现摘要中注明需要什么手动证据。

### Phase 6: 收集并总结
程序员代理完成后，收集：
- 创建或修改的文件（带路径）
- 编写的测试文件（路径和测试函数数量）
- 与 story 范围外边界的任何偏差
- 代理提出的任何问题或阻塞项

呈现简洁的实现摘要。

## 协作协议
- **实现前加载** — 不要在加载所有上下文之前开始编码
- **ADR 是法律** — 实现必须遵循 ADR 的 Implementation Guidelines
- **保持范围内** — 范围外部分是契约
- **逻辑/集成的测试不是可选的** — 没有测试文件存在不要标记实现完成
