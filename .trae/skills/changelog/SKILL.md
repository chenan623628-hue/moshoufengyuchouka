---
name: changelog
description: "Auto-generates a changelog from git commits, sprint data, and design documents. Produces both internal and player-facing versions."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[version|sprint-number]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash, Write
agent: community-manager
-->

## 核心流程

### Phase 1: 解析参数

读取参数以确定目标版本或冲刺编号。如果提供了版本，使用对应的 git tag。如果提供了冲刺编号，使用冲刺日期范围。

验证仓库是否已初始化：运行 `git rev-parse --is-inside-work-tree` 确认 git 可用。如果不是 git 仓库，通知用户并优雅退出。

### Phase 2: 收集变更数据

读取自上次 tag 或发布以来的 git log：

```
git log --oneline [last-tag]..HEAD
```

如果不存在 tag，读取完整 log 或合理的最近范围 (最后 100 次提交)。

从 `production/sprints/` 读取相关时期的冲刺报告，以了解计划的工作和变更背后的上下文。

从 `design/gdd/` 读取已完成的设计文档，了解在此期间实现的任何新功能。

### Phase 3: 分类变更

将每个变更分类到以下类别之一：

- **New Features**: 全新的游戏系统、模式或内容
- **Improvements**: 对现有功能的增强、UX 改进、性能提升
- **Bug Fixes**: 对损坏行为的修正
- **Balance Changes**: 游戏数值调整、难度、经济
- **Known Issues**: 团队已知但尚未解决的问题
- **Miscellaneous**: 不适合上述类别的变更，或提交消息过于模糊无法自信分类的提交

对于每个提交，检查消息是否包含任务 ID 或 story 引用 (如 `[STORY-123]`、`TR-`、`#NNN` 或类似)。计数缺少任何任务引用的提交，并在 Phase 4 Metrics 部分中包含此计数：`Commits without task reference: [N]`。

### Phase 4: 生成内部变更日志

```markdown
# Internal Changelog: [Version]
Date: [Date]
Sprint(s): [Sprint numbers covered]
Commits: [Count] ([first-hash]..[last-hash])

## New Features
- [Feature Name] -- [Technical description, affected systems]
  - Commits: [hash1], [hash2]
  - Owner: [who implemented it]
  - Design doc: [link if applicable]

## Improvements
- [Improvement] -- [What changed technically and why]
  - Commits: [hashes]
  - Owner: [who]

## Bug Fixes
- [BUG-ID] [Description of bug and root cause]
  - Fix: [What was changed]
  - Commits: [hashes]
  - Owner: [who]

## Balance Changes
- [What was tuned] -- [Old value -> New value] -- [Design intent]
  - Owner: [who]

## Technical Debt / Refactoring
- [What was cleaned up and why]
  - Commits: [hashes]

## Miscellaneous
- [Change that didn't fit other categories, or vague commit message]
  - Commits: [hashes]

## Known Issues
- [Issue description] -- [Severity] -- [ETA for fix if known]

## Metrics
- Total commits: [N]
- Files changed: [N]
- Lines added: [N]
- Lines removed: [N]
- Commits without task reference: [N]
```

### Phase 5: 生成面向玩家的变更日志

```markdown
# What is New in [Version]

## New Features
- **[Feature Name]**: [Player-friendly description of what they can now do
  and why it is exciting. Focus on the experience, not the implementation.]

## Improvements
- **[What improved]**: [How this makes the game better for the player.
  Be specific but avoid jargon.]

## Bug Fixes
- Fixed an issue where [describe what the player experienced, not what was
  wrong in the code]
- Fixed [player-visible symptom]

## Balance Changes
- [What changed in player-understandable terms and the design intent.
  Example: "Healing potions now restore 50 HP (up from 30) -- we felt
  players needed more recovery options in late-game encounters."]

## Known Issues
- We are aware of [issue description in player terms] and are working on a
  fix. [Workaround if one exists.]

---
Thank you for playing! Your feedback helps us make the game better.
Report issues at [link].
```

### Phase 6: 输出

向用户输出生成的两个变更日志。内部变更日志是主要的工作文档。面向玩家的变更日志在审查后可准备社区发布。

### Phase 7: 提供文件写入选项

呈现变更日志后，询问用户：

> "May I write this changelog to `docs/CHANGELOG.md`?
> [A] Yes, append this entry (recommended if the file already exists)
> [B] Yes, overwrite the file entirely
> [C] No — I'll copy it manually"

- 在询问之前检查 `docs/CHANGELOG.md` 是否存在。如果存在，默认推荐为 **[A] append**。
- 如果用户选择 [A]：将新的内部变更日志条目追加到现有文件的顶部 (最新条目在前)。
- 如果用户选择 [B]：用新的变更日志覆盖文件。
- 如果用户选择 [C]：在此处停止，不写入。

成功写入后：**CHANGELOG WRITTEN** — 变更日志已保存到 `docs/CHANGELOG.md`。
如果用户拒绝：**COMPLETE** — 变更日志已生成。

## 下一步

- 使用 `/patch-notes [version]` 生成风格化、保存的版本供公开发布。
- 在外部分发变更日志之前使用 `/release-checklist`。
