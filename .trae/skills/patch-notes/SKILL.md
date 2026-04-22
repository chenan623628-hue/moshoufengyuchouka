---
name: patch-notes
description: "Generate player-facing patch notes from git history, sprint data, and internal changelogs. Translates developer language into clear, engaging player communication."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[version] [--style brief|detailed|full]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Bash
agent: community-manager
-->

## 核心流程

### Phase 1: 解析参数

- `version`: 生成注释的发布版本 (如 `1.2.0`)
- `--style`: 输出样式 — `brief` (项目符号)、`detailed` (带上下文)、`full` (带开发者评论)。默认：`detailed`。

如果未提供版本，在继续之前询问用户。

### Phase 2: 收集变更数据

- 如果存在，读取 `production/releases/[version]/changelog.md` 处的内部变更日志
- 同时检查 `docs/CHANGELOG.md` 获取相关版本条目
- 作为后备，在之前的发布 tag 和当前 tag/HEAD 之间运行 `git log`
- 读取 `production/sprints/` 中的冲刺回顾获取上下文
- 读取 `design/balance/` 中的任何平衡变更文档
- 如果可用，从 QA 读取错误修复记录

**如果没有可用的变更日志数据** (`production/releases/[version]/changelog.md` 或 `docs/CHANGELOG.md` 中没有此版本的条目，且 git log 为空或不可用)：

> "No changelog data found for [version]. Run `/changelog [version]` first to generate the internal changelog, then re-run `/patch-notes [version]`."

停止，不生成注释。

### Phase 2b: 检测语气指南和模板

**语气指南检测** — 在起草注释之前，检查写作风格指导：

1. 检查 `.claude/docs/technical-preferences.md` 是否有任何 "tone"、"voice" 或 "style" 字段或部分。
2. 检查 `docs/PATCH-NOTES-STYLE.md` 是否存在。
3. 检查 `design/community/tone-guide.md` 是否存在。
4. 如果任何来源包含语气/声音/风格指令，提取它们并应用于生成注释的语言和框架。
5. 如果没有找到语气指导，默认：
   玩家友好、非技术语言；热情但不夸张；
   专注于玩家体验，而不是开发者变更了什么。

**模板检测** — 检查是否存在补丁注释模板：

1. Glob 查找 `docs/patch-notes-template.md` 和 `.claude/docs/templates/patch-notes-template.md`。
2. 如果在任一位置找到，读取它并将其用作 Phase 4 的输出结构，而不是内置样式模板 (Brief / Detailed / Full)。用分类数据填充模板的部分。
3. 如果未找到，使用 Phase 4 中定义的内置样式模板。

### Phase 3: 分类和翻译

将所有变更分类为面向玩家的类别：

- **New Content**: 新功能、地图、角色、物品、模式
- **Gameplay Changes**: 平衡调整、机制变更、进度变更
- **Quality of Life**: UI 改进、便利功能、可访问性
- **Bug Fixes**: 按系统分组 (战斗、UI、网络等)
- **Performance**: 玩家可能注意到的优化改进
- **Known Issues**: 关于未解决问题的透明度

将开发者语言翻译为玩家语言：

- "Refactored damage calculation pipeline" → "Improved hit detection accuracy"
- "Fixed null reference in inventory manager" → "Fixed a crash when opening inventory"
- "Reduced GC allocations in combat loop" → "Improved combat performance"
- 移除不影响玩家的纯内部变更
- 保留平衡变更的具体数字 (伤害：50 → 45)

### Phase 4: 生成补丁注释

#### Brief 样式
```markdown
# Patch [Version] — [Title]

**New**
- [Feature 1]
- [Feature 2]

**Changes**
- [Balance/mechanic change with before → after values]

**Fixes**
- [Bug fix 1]
- [Bug fix 2]

**Known Issues**
- [Issue 1]
```

#### Detailed 样式
```markdown
# Patch [Version] — [Title]
*[Date]*

## Highlights
[1-2 sentence summary of the most exciting changes]

## New Content
### [Feature Name]
[2-3 sentences describing the feature and why players should be excited]

## Gameplay Changes
### Balance
| Change | Before | After | Reason |
| ---- | ---- | ---- | ---- |
| [Item/ability] | [old value] | [new value] | [brief rationale] |

### Mechanics
- **[Change]**: [explanation of what changed and why]

## Quality of Life
- [Improvement with context]

## Bug Fixes
### Combat
- Fixed [description of what players experienced]

### UI
- Fixed [description]

### Networking
- Fixed [description]

## Performance
- [Improvement players will notice]

## Known Issues
- [Issue and workaround if available]
```

#### Full 样式
包含 Detailed 中的所有内容，加上：
```markdown
## Developer Commentary
### [Topic]
> [Developer insight into a major change — why it was made, what was considered,
> what the team learned. Written in first-person team voice.]
```

### Phase 5: 审查输出

检查生成的注释：

- 没有内部行话 (用玩家友好的语言替换技术术语)
- 没有引用内部系统、工单或冲刺编号
- 平衡变更包含之前/之后的值
- 错误修复描述玩家体验，而不是技术原因
- 语气与游戏的声音匹配 (根据游戏风格调整正式程度)

### Phase 6: 保存补丁注释

向用户呈现完成的补丁注释，以及：按类别分类的变更计数，以及任何被排除的内部变更 (供审查)。

询问："May I write these patch notes to `docs/patch-notes/[version].md`?"

如果是，将文件写入 `docs/patch-notes/[version].md`，必要时创建目录。同时写入 `production/releases/[version]/patch-notes.md` 作为内部存档副本。

## 下一步

- 运行 `/release-checklist` 在发布之前验证所有其他发布门是否满足。
- 公开发布之前与 community-manager 分享补丁注释草稿进行语气审查。
