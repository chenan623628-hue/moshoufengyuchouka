---
name: propagate-design-change
description: "When a GDD is revised, scans all ADRs and the traceability index to identify which architectural decisions are now potentially stale."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[path/to/changed-gdd.md]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Bash
agent: technical-director
-->

## 核心流程

### 1. 验证参数

GDD 路径参数是**必需的**。如果缺失，失败：
> "Usage: `/propagate-design-change design/gdd/[system].md`
> Provide the path to the GDD that was changed."

验证文件是否存在。如果不存在，失败：
> "[path] not found. Check the path and try again."

### 2. 读取已变更的 GDD

完整读取当前 GDD。

### 3. 读取之前版本

运行 git 获取之前提交的版本：

```bash
git show HEAD:design/gdd/[filename].md
```

如果文件没有 git 历史记录 (新文件)，报告：
> "No previous version in git — this appears to be a new GDD, not a revision.
> Nothing to propagate."

如果 git 返回之前的版本，执行概念性差异：
- 识别已更改的部分 (新规则、已删除规则、已修改的公式、已更改的验收标准、已更改的调整旋钮)
- 识别未更改的部分
- 生成变更摘要：

```
## Change Summary: [GDD filename]
Date of revision: [today]

Changed sections:
- [Section name]: [what changed — new rule, removed rule, formula modified, etc.]

Unchanged sections:
- [Section name]

Key changes affecting architecture:
- [Change 1 — likely to affect ADRs]
- [Change 2]
```

### 4. 加载架构输入

读取 `docs/architecture/` 中的所有 ADR：
- 对于每个 ADR，读取完整文件
- 提取 "GDD Requirements Addressed" 表
- 注意每个 ADR 引用哪些 GDD 文档和需求 ID

如果存在，读取 `docs/architecture/architecture-traceability.md`。

报告："Loaded [N] ADRs. [M] reference [gdd filename]."

### 5. 影响分析

对于引用已变更 GDD 的每个 ADR：

将 ADR 的 "GDD Requirements Addressed" 条目与 GDD 的已变更部分进行比较。对于每个引用的需求：

1. **在当前 GDD 中定位需求** — 它仍然存在吗？
2. **比较**：编写 ADR 时 GDD 说的是什么 vs 现在说的是什么？
3. **评估 ADR 决策**：架构决策仍然有效吗？

将每个受影响的 ADR 分类为：

| Status | Meaning |
|--------|---------|
| ✅ **Still Valid** | GDD 变更不影响此 ADR 决策 |
| ⚠️ **Needs Review** | GDD 变更可能影响此 ADR — 需要人工判断 |
| 🔴 **Likely Superseded** | GDD 变更直接与 ADR 的假设相矛盾 |

对于每个受影响的 ADR，生成影响条目：

```
### ADR-NNNN: [title]
Status: [Still Valid / Needs Review / Likely Superseded]

What the ADR assumed about this GDD:
  "[relevant quote from the ADR's GDD Requirements Addressed section]"

What the GDD now says:
  "[relevant quote from the current GDD]"

Assessment:
  [Explanation of whether the ADR decision is still valid, and why]

Recommended action:
  [Keep as-is | Review and update | Mark Superseded and write new ADR]
```

### 6. 呈现影响报告

向用户呈现完整的影响报告，然后再请求任何操作。格式：

```
## Design Change Impact Report
GDD: [filename]
Date: [today]
Changes detected: [N sections changed]
ADRs referencing this GDD: [M]

### Not Affected
[ADRs referencing this GDD whose decisions remain valid]

### Needs Review ([count])
[ADRs that may need updating]

### Likely Superseded ([count])
[ADRs whose assumptions are now contradicted]
```

### 7. 解决工作流

对于标记为 "Needs Review" 或 "Likely Superseded" 的每个 ADR，询问用户要做什么：

依次询问每个 ADR：
> "ADR-NNNN ([title]) — [status]. What would you like to do?"
> Options:
> - "Mark Superseded (I'll write a new ADR)" — updates ADR status line to `Superseded by: [pending]`
> - "Update in place (minor revision)" — opens the ADR for editing; note what to revise
> - "Keep as-is (the change doesn't actually affect this decision)"
> - "Skip for now (revisit later)"

对于标记为 **Superseded** 的 ADR：
- 更新 ADR 的 Status 字段：`Superseded by ADR-[next number] (pending — see change-impact-[date]-[system].md)`
- 询问："May I update the status in [ADR filename]?"

### 8. 更新可追溯性索引

如果 `docs/architecture/architecture-traceability.md` 存在：
- 将已变更的 GDD 需求添加到 "Superseded Requirements" 表：

```markdown
## Superseded Requirements
| Date | GDD | Requirement | Changed To | ADRs Affected | Resolution |
|------|-----|-------------|------------|---------------|------------|
| [date] | [gdd] | [old requirement text] | [new requirement text] | ADR-NNNN | [Superseded/Updated/Valid] |
```

询问："May I update the traceability index?"

### 9. 输出变更影响文档

询问："May I write the change impact report to `docs/architecture/change-impact-[date]-[system-slug].md`?"

文档包含：
- Step 3 中的变更摘要
- Step 5 中的完整影响分析
- Step 7 中做出的解决决策
- 需要编写或更新的 ADR 列表

如果用户批准：**COMPLETE** — 变更影响报告已保存。
如果用户拒绝：**BLOCKED** — 用户拒绝写入。

## 下一步

基于解决决策，建议：

- **标记为已取代的 ADRs**："Run `/architecture-decision [title]` to write the replacement ADR. Then re-run `/propagate-design-change` to verify coverage."
- **要就地更新的 ADRs**：列出每个 ADR 中要更新的特定字段
- **如果许多 ADRs 受影响**："Run `/architecture-review` after all ADRs are updated to verify the full traceability matrix is still coherent."
