---
name: "story-done"
description: "End-of-story completion review. Reads the story file, verifies each acceptance criterion against the implementation, checks for GDD/ADR deviations, prompts code review, updates story status to Complete."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[story-file-path] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Bash, Edit, AskUserQuestion, Task
-->

# Story Done

此技能关闭设计和实现之间的循环。在实现任何 story 结束时运行它。它确保在 story 标记完成之前验证每个验收标准，明确记录 GDD 和 ADR 偏差，提示代码审查而不是忘记，并且 story 文件反映实际完成状态。

## 执行阶段

### Phase 1: 查找 Story
- **如果提供了文件路径**：直接读取该文件。
- **如果没有提供参数**：
  1. 检查 `production/session-state/active.md` 中当前活跃的 story。
  2. 如果在那里没有找到，读取 `production/sprints/` 中最近的文件并查找标记为 IN PROGRESS 的 stories。
  3. 如果找到多个进行中的 stories，使用 `AskUserQuestion`："我们正在完成哪个 story？"

### Phase 2: 读取 Story
读取完整的 story 文件。提取并保存在上下文中：
- **Story 名称和 ID**
- **GDD 需求 TR-ID(s)** 引用
- **清单版本** 嵌入在 story 头部
- **ADR 引用**
- **验收标准** — 完整列表
- **Story Type** — 头部的 `Type:` 字段（Logic / Integration / Visual/Feel / UI / Config/Data）
- **测试证据要求**

### Phase 3: 验证验收标准
对于 story 中的每个验收标准，使用以下三种方法之一尝试验证：

### 自动验证（无需询问即可运行）
- **文件存在检查**：`Glob` 查找 story 说会创建的文件。
- **测试通过检查**：如果提到测试文件路径，通过 `Bash` 运行它。
- **无硬编码值检查**：`Grep` 查找游戏玩法代码路径中应该在配置文件中的数字文字。

### 带有确认的手动验证（使用 `AskUserQuestion`）
- 关于主观质量的标准（"感觉响应"、"动画播放正确"）
- 关于游戏玩法行为的标准（"玩家受到伤害时..."、"敌人响应..."）
- 性能标准（"在 Xms 内完成"）— 询问是否分析过或接受为假设

### 不可验证（标记但不阻塞）
- 需要完整游戏构建才能测试的标准（端到端游戏玩法场景）
- 标记为：`DEFERRED — 需要游戏测试会话`

### Phase 4: 检查偏差
将实现与设计文档进行比较。

自动运行这些检查：
1. **GDD 规则检查**：使用 `tr-registry.yaml` 中的当前需求文本，检查实现是否反映 GDD 现在实际要求的内容。
2. **清单版本过时检查**：比较 story 头部中的 `Manifest Version:` 日期与当前 `docs/architecture/control-manifest.md` 头部中的日期。
3. **ADR 约束检查**：读取引用的 ADR 的 Decision 部分。检查 `docs/architecture/control-manifest.md` 中禁止的模式。
4. **范围检查**：实现是否触及了 story 声明范围之外的文件？

对于找到的每个偏差，分类：
- **BLOCKING** — 实现与 GDD 或 ADR 矛盾（在标记完成之前必须修复）
- **ADVISORY** — 实现与规范略有偏离但功能等效（记录，用户决定）
- **OUT OF SCOPE** — 超出 story 声明边界触及了额外文件（标记供意识 — 可能有效或范围蔓延）

### Phase 5: 呈现完成报告
在更新任何文件之前，呈现完整报告。

**结论定义：**
- **COMPLETE**：所有标准通过，无阻塞偏差
- **COMPLETE WITH NOTES**：所有标准通过，记录了咨询性偏差
- **BLOCKED**：失败的标准或阻塞偏差必须首先解决

如果结论是 **BLOCKED**：不继续到阶段 6。列出必须修复的内容。提供帮助修复阻塞项。

### Phase 6: 更新 Story 状态
写入前询问："我可以更新 story 文件以标记它为 Complete 并记录完成说明吗？"

如果是，编辑 story 文件：
1. 更新状态字段：`Status: Complete`
2. 在底部添加 `## Completion Notes` 部分

## 协作协议
- **永远不要在没有用户批准的情况下标记 story 完成**
- **永远不要自动修复失败的标准** — 报告它们并询问做什么
- **偏差是事实，不是判断** — 中立地呈现它们；用户决定它们是否可接受
- **BLOCKED 结论是建议性的** — 用户可以覆盖并无论如何标记完成；如果他们这样做，明确记录风险

## 推荐下一步
- 如果所有 Must Have stories 完成：运行 `/smoke-check sprint` → `/team-qa sprint` → `/gate-check`
- 如果记录了技术债务：通过 `/tech-debt` 跟踪它以保持注册表更新
