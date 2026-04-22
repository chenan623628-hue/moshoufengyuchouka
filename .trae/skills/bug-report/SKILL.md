---
name: bug-report
description: "Creates a structured bug report from a description, or analyzes code to identify potential bugs. Ensures every bug report has full reproduction steps, severity assessment, and context."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[description] | analyze [path-to-file]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write
-->

## 核心流程

### Phase 1: 解析参数

从参数确定模式：
- 无关键字 → **描述模式**：从提供的描述生成结构化错误报告
- `analyze [path]` → **分析模式**：读取目标文件并识别潜在错误
- `verify [BUG-ID]` → **验证模式**：确认报告的修复实际解决了错误
- `close [BUG-ID]` → **关闭模式**：将验证的错误标记为已关闭并记录解析

如果没有提供参数，在继续之前询问用户错误描述。

### Phase 2A: 描述模式

1. **解析描述**以获取关键信息：什么坏了、何时、如何重现以及预期行为是什么。

2. **使用 Grep/Glob 搜索代码库**以获取相关文件来添加上下文 (受影响的系统、可能的文件)。

3. **起草错误报告**：

```markdown
# Bug Report

## Summary
**Title**: [Concise, descriptive title]
**ID**: BUG-[NNNN]
**Severity**: [S1-Critical / S2-Major / S3-Minor / S4-Trivial]
**Priority**: [P1-Immediate / P2-Next Sprint / P3-Backlog / P4-Wishlist]
**Status**: Open
**Reported**: [Date]
**Reporter**: [Name]

## Classification
- **Category**: [Gameplay / UI / Audio / Visual / Performance / Crash / Network]
- **System**: [Which game system is affected]
- **Frequency**: [Always / Often (>50%) / Sometimes (10-50%) / Rare (<10%)]
- **Regression**: [Yes/No/Unknown -- was this working before?]

## Environment
- **Build**: [Version or commit hash]
- **Platform**: [OS, hardware if relevant]
- **Scene/Level**: [Where in the game]
- **Game State**: [Relevant state -- inventory, quest progress, etc.]

## Reproduction Steps
**Preconditions**: [Required state before starting]

1. [Exact step 1]
2. [Exact step 2]
3. [Exact step 3]

**Expected Result**: [What should happen]
**Actual Result**: [What actually happens]

## Technical Context
- **Likely affected files**: [List of files based on codebase search]
- **Related systems**: [What other systems might be involved]
- **Possible root cause**: [If identifiable from the description]

## Evidence
- **Logs**: [Relevant log output if available]
- **Visual**: [Description of visual evidence]

## Related Issues
- [Links to related bugs or design documents]

## Notes
[Any additional context or observations]
```

### Phase 2B: 分析模式

1. **读取参数中指定的目标文件**。

2. **识别潜在错误**：空引用、off-by-one 错误、竞态条件、未处理的边缘情况、资源泄漏、不正确的状态转换。

3. **对于每个潜在错误**，使用上述模板生成错误报告，填写可能的触发场景和推荐的修复。

### Phase 2C: 验证模式

读取 `production/qa/bugs/[BUG-ID].md`。提取重现步骤和预期结果。

1. **重新运行重现步骤** — 使用 Grep/Glob 检查根本原因代码路径是否仍然如描述存在。如果修复删除或更改了它，记录更改。
2. **运行相关测试** — 如果错误的系统在 `tests/` 中有测试文件，运行它并报告通过/失败。
3. **检查回归** — grep 代码库以查找导致错误的模式的任何新出现。

生成验证结论：
- **VERIFIED FIXED** — 重现步骤不再产生错误；相关测试通过
- **STILL PRESENT** — 错误如描述重现；修复未解决问题
- **CANNOT VERIFY** — 自动检查不确定；需要手动游戏测试

询问："May I update `production/qa/bugs/[BUG-ID].md` to set Status: Verified Fixed / Still Present / Cannot Verify?"

如果 STILL PRESENT：重新打开错误，将状态设置回 Open，并建议重新运行 `/hotfix [BUG-ID]`。

### Phase 2D: 关闭模式

读取 `production/qa/bugs/[BUG-ID].md`。在关闭之前确认状态是 `Verified Fixed`。如果状态是其他任何内容，停止："Bug [ID] must be Verified Fixed before it can be closed. Run `/bug-report verify [BUG-ID]` first."

将关闭记录附加到错误文件：

```markdown
## Closure Record
**Closed**: [date]
**Resolution**: Fixed — [one-line description of what was changed]
**Fix commit / PR**: [if known]
**Verified by**: qa-tester
**Closed by**: [user]
**Regression test**: [test file path, or "Manual verification"]
**Status**: Closed
```

将顶级 `**Status**: Open` 字段更新为 `**Status**: Closed`。

询问："May I update `production/qa/bugs/[BUG-ID].md` to mark it Closed?"

关闭后，检查 `production/qa/bug-triage-*.md` — 如果错误出现在开放的分类报告中，记录："Bug [ID] is referenced in the triage report. Run `/bug-triage` to refresh the open bug count."

### Phase 3: 保存报告

向用户呈现完成的错误报告。

询问："May I write this to `production/qa/bugs/BUG-[NNNN].md`?"

如果是，写入文件，必要时创建目录。结论：**COMPLETE** — 错误报告已归档。

如果否，停在这里。结论：**BLOCKED** — 用户拒绝写入。

### Phase 4: 下一步

保存后，根据模式建议：

**归档后 (描述/分析模式)：**
- 运行 `/bug-triage` 与现有开放错误一起优先排序
- 如果 S1 或 S2：运行 `/hotfix [BUG-ID]` 进行紧急修复工作流

**修复错误后 (开发人员确认修复已在)：**
- 运行 `/bug-report verify [BUG-ID]` — 在关闭之前确认修复实际有效
- 永远不要在没有验证的情况下标记错误已关闭 — 不验证的修复仍然是 Open

**验证返回 VERIFIED FIXED 后：**
- 运行 `/bug-report close [BUG-ID]` — 写入关闭记录并更新状态
- 运行 `/bug-triage` 刷新开放错误计数并从活动列表中删除它
