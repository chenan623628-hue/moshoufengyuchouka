---
name: "setup-engine"
description: "Configure the project's game engine and version. Pins the engine in CLAUDE.md, detects knowledge gaps, and populates engine reference docs via WebSearch when the version is beyond the LLM's training data."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[engine] | [engine version] | refresh | upgrade [old-version] [new-version] | no args for guided selection"
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
-->

# 引擎配置

配置项目的游戏引擎和版本。在 CLAUDE.md 中固定引擎，检测知识差距，并在版本超出 LLM 训练数据时通过 WebSearch 填充引擎参考文档。

## 参数模式
- **完整规范**: `/setup-engine godot 4.6` — 提供引擎和版本
- **仅引擎**: `/setup-engine unity` — 提供引擎，版本将被查找
- **无参数**: `/setup-engine` — 完全引导模式（引擎推荐 + 版本）
- **刷新**: `/setup-engine refresh` — 更新参考文档
- **升级**: `/setup-engine upgrade [old-version] [new-version]` — 迁移到新引擎版本

## 执行阶段

### Phase 1: 解析参数
四种模式：
1. 完整规范：引擎和版本都提供
2. 仅引擎：引擎提供，版本将被查找
3. 无参数：完全引导模式
4. 刷新：更新参考文档
5. 升级：迁移到新引擎版本

### Phase 2: 引导模式（无参数）
如果未指定引擎，运行交互式引擎选择过程。

#### 检查现有游戏概念
- 读取 `design/gdd/game-concept.md`（如存在）
- 提取类型、范围、平台目标、美术风格、团队规模
- 如果没有概念，告知用户考虑先运行 `/brainstorm`

#### 如果用户想在没有概念的情况下选择，按此顺序询问：

**问题 1 — 先前经验（总是先问）：**
- 提示："你以前用过这些引擎吗？"
- 选项：`Godot` / `Unity` / `Unreal Engine 5` / `Multiple — I'll explain` / `None of them`
- 如果选择特定引擎 → 推荐该引擎。先前经验胜过所有其他因素。

**问题 2-6 — 决策矩阵输入（仅当没有先前引擎经验时）：**

**问题 2 — 目标平台（总是第二问）：**
- 提示："你这个游戏的目标平台是什么？"
- 选项：`PC (Steam / Epic)` / `Mobile (iOS / Android)` / `Console` / `Web / Browser` / `Multiple platforms`

**平台规则：**
- 移动 → Unity 强烈推荐
- 主机 → Unity 或 Unreal
- Web → Godot 干净导出到 Web
- 仅 PC → 所有引擎可行
- 多平台 → Unity 跨 PC/移动/主机最便携

**后续问题：**
1. 什么类型的游戏？（2D、3D，或两者？）
2. 主要输入方法？（键盘/鼠标、游戏手柄、触摸，或混合？）
3. 团队规模和经验？（solo 初学者、solo 有经验、小团队？）
4. 有强烈的语言偏好吗？（GDScript、C#、C++、可视化脚本？）
5. 引擎许可预算？（仅免费，或商业许可可以？）

### Phase 3: 引擎诚实权衡

#### Godot 4
**真正的优势：**
- 2D（同类最佳）
- 风格化/独立 3D
- 快速迭代
- 永远免费（MIT）
- 开源
- 最温和的学习曲线
- 最适合想要完全控制的 solo 开发者

**实际限制：**
- 3D 生态与 Unity/Unreal 相比较薄
- 大型开放世界 3D 非常困难，在 Godot 中基本未经测试
- 主机导出需要第三方发行商或大量额外工作
- 较小的专业就业市场

**许可现实：** 真正免费，没有收入门槛。MIT 许可证意味着你拥有一切。

#### Unity
**真正的优势：**
- 中等范围 3D 和移动的行业标准
- 庞大的资产商店和教程生态
- C# 是专业语言
- 独立开发者最佳主机认证支持
- 几乎所有类型的强大社区

**实际限制：**
- 2023 年许可争议损害信任（运行时费用提议后撤回 — 政策变更风险仍然真实）
- C# 比 GDScript 初始曲线更陡
- 比 Godot 更重的编辑器

**许可现实：**
- 20 万美元收入 AND 20 万安装量以下免费（Unity Personal/Plus）
- 只有当游戏真正成功时才会变得昂贵
- 大多数独立游戏永远达不到这个门槛

#### Unreal Engine 5
**真正的优势：**
- 同类最佳 3D 视觉效果（Lumen、Nanite、Chaos 物理）
- AAA 和照片级真实 3D 的行业标准
- 大型开放世界支持成熟且经过生产测试
- Blueprint 可视化脚本降低 C++ 门槛
- 针对高端 PC 或主机的游戏，视觉保真度是核心卖点

**实际限制：**
- 最陡的学习曲线
- 最重的编辑器（编译时间慢，项目规模大）
- 对于风格化/2D/小规模游戏来说过度
- C++ 真的很难
- 不适合移动或 Web
- 100 万美元总收入后 5% 版税

**许可现实：**
- 5% 版税仅适用于**每个标题 100 万美元总收入后**
- 对于第一个游戏或任何达不到 100 万美元的游戏，它不花一分钱

### Phase 4: 语言选择（仅 Godot）
如果选择 Godot，询问用户使用哪种语言：

> "Godot 支持两种主要语言：
>
>   **A) GDScript** — 类 Python，Godot 原生，最快迭代。最适合初学者、solo 开发者、来自 Python 或 Lua 的团队。
>   **B) C#** — .NET 8+，Unity 开发者熟悉，更强的 IDE 工具（Rider / Visual Studio），重度逻辑有轻微性能优势。
>   **C) 两者都用** — GDScript 用于游戏玩法/UI 脚本，C# 用于性能关键系统。高级设置 — 需要 .NET SDK 与 Godot 一起。
>
> 这个项目主要使用哪种？"

### Phase 5: 更新技术偏好
更新 `.claude/docs/technical-preferences.md`：

#### 命名约定

**Godot (GDScript):**
- 类：PascalCase（如 `PlayerController`）
- 变量/函数：snake_case（如 `move_speed`）
- 信号：snake_case 过去式（如 `health_changed`）
- 文件：snake_case 匹配类（如 `player_controller.gd`）
- 场景：PascalCase 匹配根节点（如 `PlayerController.tscn`）
- 常量：UPPER_SNAKE_CASE（如 `MAX_HEALTH`）

**Godot (C#):**
- 类：PascalCase（`PlayerController`）— 必须也是 `partial`
- 公共属性/字段：PascalCase（`MoveSpeed`、`JumpVelocity`）
- 私有字段：`_camelCase`（`_currentHealth`、`_isGrounded`）
- 方法：PascalCase（`TakeDamage()`、`GetCurrentHealth()`）
- 信号委托：PascalCase + `EventHandler` 后缀（`HealthChangedEventHandler`）
- 文件：PascalCase 匹配类（`PlayerController.cs`）

**Unity (C#):**
- 类：PascalCase（如 `PlayerController`）
- 公共字段/属性：PascalCase（如 `MoveSpeed`）
- 私有字段：_camelCase（如 `_moveSpeed`）
- 方法：PascalCase（如 `TakeDamage()`）
- 文件：PascalCase 匹配类（如 `PlayerController.cs`）

**Unreal (C++):**
- 类：带前缀的 PascalCase（`A` 用于 Actor，`U` 用于 UObject，`F` 用于结构体）
- 变量：PascalCase（如 `MoveSpeed`）
- 函数：PascalCase（如 `TakeDamage()`）
- 布尔值：`b` 前缀（如 `bIsAlive`）

### Phase 6: 确定知识差距
检查引擎版本是否可能超出 LLM 的训练数据。

**已知近似覆盖范围：**
- LLM 知识截止：**2025 年 5 月**
- Godot：训练数据可能覆盖到 ~4.3
- Unity：训练数据可能覆盖到 ~2023.x / early 6000.x
- Unreal：训练数据可能覆盖到 ~5.3 / early 5.4

**风险级别：**
- **训练数据内** → `LOW RISK` — 参考文档可选但推荐
- **边缘附近** → `MEDIUM RISK` — 推荐参考文档
- **超出训练数据** → `HIGH RISK` — 必需参考文档

### Phase 7: 填充引擎参考文档

#### 如果在训练数据内（低风险）：
创建最小的 `docs/engine-reference/<engine>/VERSION.md`：
```markdown
# [Engine] — Version Reference

| Field | Value |
|-------|-------|
| **Engine Version** | [version] |
| **Project Pinned** | [today's date] |
| **LLM Knowledge Cutoff** | May 2025 |
| **Risk Level** | LOW — version is within LLM training data |
```

#### 如果超出训练数据（中等或高风险）：
通过搜索网络创建完整参考文档集：

1. **搜索官方迁移/升级指南：**
   - `"[engine] [old version] to [new version] migration guide"`
   - `"[engine] [version] breaking changes"`
   - `"[engine] [version] changelog"`
   - `"[engine] [version] deprecated API"`

2. **创建完整参考目录：**
   ```
   docs/engine-reference/<engine>/
   ├── VERSION.md              # 版本固定 + 知识差距分析
   ├── breaking-changes.md     # 逐版本破坏性变更
   ├── deprecated-apis.md      # "不要用 X → 用 Y" 表
   ├── current-best-practices.md  # 训练截止后的新实践
   └── modules/                # 每子系统参考（按需创建）
   ```

### Phase 8: 刷新子命令
如果调用为 `/setup-engine refresh`：
1. 读取现有 `docs/engine-reference/<engine>/VERSION.md`
2. 使用 WebSearch 检查：
   - 上次验证后的新引擎版本
   - 更新的迁移指南
   - 新弃用的 API
3. 更新所有参考文档
4. 更新所有修改文件的 "Last verified" 日期

### Phase 9: 升级子命令
如果调用为 `/setup-engine upgrade [old-version] [new-version]`：

**步骤 1 — 读取当前版本状态**
读取 `docs/engine-reference/<engine>/VERSION.md` 确认当前固定版本。

**步骤 2 — 获取迁移指南**
使用 WebSearch 和 WebFetch 定位 `old-version` 和 `new-version` 之间的官方迁移指南。

**步骤 3 — 升级前审计**
扫描 `src/` 以查找已知在目标版本中已弃用或更改的 API 使用：
- 使用 Grep 搜索从迁移指南提取的已弃用 API 名称
- 列出每个匹配文件及找到的特定 API 引用

**步骤 4 — 更新 VERSION.md**
确认后更新：
1. `Engine Version` → `[new-version]`
2. `Project Pinned` → 今天的日期
3. 重新评估并更新 `Risk Level`
4. 添加 `## Migration Notes — [old-version] → [new-version]` 部分

### Phase 10: 输出摘要

```markdown
Engine Setup Complete
=====================
Engine:          [name] [version]
Language:        [GDScript | C# | GDScript + C# | C# | C++ + Blueprint]
Knowledge Risk:  [LOW/MEDIUM/HIGH]
Reference Docs:  [created/skipped]
CLAUDE.md:       [updated]
Tech Prefs:      [created/updated]
Agent Config:    [verified]

Next Steps:
1. Review docs/engine-reference/<engine>/VERSION.md
2. [If from /brainstorm] Run /map-systems to decompose your concept into individual systems
3. [If from /brainstorm] Run /design-system to author per-system GDDs
4. [If from /brainstorm] Run /prototype [core-mechanic] to test the core loop
5. [If fresh start] Run /brainstorm to discover your game concept
6. Create your first milestone: /sprint-plan new
```
