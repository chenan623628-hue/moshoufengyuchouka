# Claude Code Game Studios → Trae IDE 重构方案

> 版本: 1.0 | 日期: 2026-04-22 | 状态: 待执行

---

## 一、仓库现状分析

### 1.1 原始仓库结构

```
D:\youxikaifa\.claude\
├── skills/                    # 72 个技能
│   ├── setup-engine/
│   │   └── SKILL.md
│   ├── prototype/
│   │   └── SKILL.md
│   ├── godot-specialist/     # Godot 相关技能
│   └── ... (共 72 个技能)
│
├── agents/                    # 49 个代理定义
│   ├── godot-specialist.md
│   ├── godot-gdscript-specialist.md
│   ├── godot-csharp-specialist.md
│   ├── godot-shader-specialist.md
│   ├── godot-gdextension-specialist.md
│   ├── unity-specialist.md
│   ├── unreal-specialist.md
│   └── ... (共 49 个代理)
│
├── docs/                      # 文档模板和规则
│   ├── templates/             # 设计文档模板
│   ├── hooks-reference/       # 钩子参考
│   ├── technical-preferences.md
│   ├── coding-standards.md
│   └── ...
│
├── rules/                     # 代码规则
│   ├── engine-code.md
│   ├── gameplay-code.md
│   ├── shader-code.md
│   └── ...
│
└── hooks/                     # Shell 钩子脚本
    └── *.sh
```

### 1.2 Claude Code 技能格式

**SKILL.md 示例 (setup-engine):**
```yaml
---
name: setup-engine
description: "Configure the project's game engine and version..."
argument-hint: "[engine] | [engine version] | refresh | upgrade..."
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
agent: prototyper                    # 可选：关联的代理
isolation: worktree                   # 可选：隔离模式
---

## 1. Parse Arguments
... 技能内容 ...
```

**Agent 示例 (godot-specialist.md):**
```yaml
---
name: godot-specialist
description: "The Godot Engine Specialist is the authority..."
tools: Read, Glob, Grep, Write, Edit, Bash, Task
model: sonnet
maxTurns: 20
---

You are the Godot Engine Specialist...
## Collaboration Protocol
## Core Responsibilities
## Godot Best Practices to Enforce
...
```

---

## 二、Trae IDE 技能格式分析

### 2.1 Trae 技能核心特征

根据 Trae 内置技能（如 `skill-creator`, `skill-vetter`）的调用方式：

```
Skill(name="skill-creator")
```

**推断的 Trae SKILL.md 格式：**
```yaml
---
name: skill-name
description: "技能描述"
---

## 技能执行逻辑
...
```

### 2.2 关键差异对比表

| 特性 | Claude Code | Trae IDE | 处理策略 |
|------|-------------|----------|----------|
| **目录结构** | `.claude/skills/<name>/SKILL.md` | 独立 skills 目录 | 扁平化结构 |
| **Agent 系统** | 独立 Agent 文件 + Task 工具调用 | 无独立 Agent 概念 | 整合到技能中 |
| **argument-hint** | 有 | 无 | 移除或作为注释 |
| **user-invocable** | 有 | 无 | 移除 |
| **allowed-tools** | 有 | 无 | 作为注释保留 |
| **agent 字段** | 可关联 Agent | 无 | 整合 Agent 内容 |
| **isolation** | 有 | 无 | 移除 |
| **model/maxTurns** | Agent 有 | 无 | 移除 |

---

## 三、重构策略

### 3.1 核心原则

1. **保留价值**: 72 个技能 + 49 个代理包含大量专业知识
2. **最小改动**: 保持核心逻辑不变，只调整格式
3. **渐进迁移**: 先迁移高价值技能（Godot 相关），再迁移其他

### 3.2 目标目录结构

```
D:\youxikaifa\trae-skills\
├── README.md                    # 技能目录索引
│
├── core/                        # 核心技能
│   ├── setup-engine/
│   │   └── SKILL.md
│   ├── prototype/
│   │   └── SKILL.md
│   ├── architecture-review/
│   │   └── SKILL.md
│   └── code-review/
│       └── SKILL.md
│
├── godot/                       # Godot 专用技能
│   ├── godot-setup/
│   │   └── SKILL.md
│   ├── godot-architecture/
│   │   └── SKILL.md
│   ├── godot-best-practices/
│   │   └── SKILL.md
│   └── gdscript-standards/
│       └── SKILL.md
│
├── references/                  # 参考文档（原 Agents 内容）
│   ├── godot/
│   │   ├── specialist.md
│   │   ├── gdscript-specialist.md
│   │   ├── csharp-specialist.md
│   │   ├── shader-specialist.md
│   │   └── gdextension-specialist.md
│   └── ...
│
└── templates/                   # 文档模板（原 docs/templates）
    ├── game-design-document.md
    ├── technical-design-document.md
    └── ...
```

### 3.3 格式转换规则

#### 规则 1: SKILL.md 简化

**转换前 (Claude Code):**
```yaml
---
name: setup-engine
description: "Configure the project's game engine and version..."
argument-hint: "[engine] | [engine version] | refresh | upgrade..."
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
---
```

**转换后 (Trae IDE):**
```yaml
---
name: setup-engine
description: "Configure the project's game engine and version. Pins the engine, detects knowledge gaps, and populates engine reference docs."
---

<!-- 原 Claude Code 元数据（参考用）
argument-hint: "[engine] | [engine version] | refresh | upgrade [old-version] [new-version] | no args for guided selection"
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
-->
```

#### 规则 2: Agent 内容整合策略

Claude Code 的 Agents 包含大量专业知识，有三种处理方式：

**方式 A: 整合到相关技能（推荐）**
- 将 `godot-specialist.md` 的最佳实践部分整合到 `godot-setup` 技能中
- 适合：紧密关联的 Agent 和 Skill

**方式 B: 创建参考文档**
- 将 Agent 保存为 `references/` 目录下的 .md 文件
- 技能中通过 `@` 引用或直接包含
- 适合：独立的专家知识

**方式 C: 创建独立技能**
- 将 Agent 转换为独立的 SKILL.md
- 适合：可以独立调用的专家指导

#### 规则 3: Task 工具调用处理

Claude Code 使用 `Task` 工具调用子 Agent：
```
Spawn `creative-director` via Task using gate **CD-PLAYTEST**
```

**Trae 处理方式：**
- 移除 `Task` 调用
- 将子 Agent 的逻辑内联到主技能中
- 或使用 `Skill` 工具调用相关技能（如果已转换）

#### 规则 4: Bash/Shell 脚本处理

Claude Code 有 `.claude/hooks/` 目录下的 Shell 脚本：
- 这些是 Claude Code CLI 专用的钩子
- **处理**: 保留在原位置，但添加注释说明仅适用于 Claude Code

---

## 四、高优先级技能迁移清单

### 4.1 Godot 相关技能（最高优先级）

| 原技能名 | 目标技能名 | 说明 | 优先级 |
|----------|------------|------|--------|
| setup-engine | godot-setup | 引擎配置核心技能 | P0 |
| prototype | godot-prototype | 快速原型开发 | P0 |
| architecture-review | architecture-review | 架构审查 | P0 |
| code-review | code-review | 代码审查 | P0 |
| design-system | design-system | 设计系统 | P0 |
| create-architecture | create-architecture | 创建架构 | P0 |

### 4.2 Godot Agents 转换

| 原 Agent 名 | 处理方式 | 目标位置 |
|-------------|----------|----------|
| godot-specialist | 方式 B (参考文档) | references/godot/specialist.md |
| godot-gdscript-specialist | 方式 B (参考文档) | references/godot/gdscript-specialist.md |
| godot-csharp-specialist | 方式 B (参考文档) | references/godot/csharp-specialist.md |
| godot-shader-specialist | 方式 B (参考文档) | references/godot/shader-specialist.md |
| godot-gdextension-specialist | 方式 B (参考文档) | references/godot/gdextension-specialist.md |

### 4.3 核心技能清单（P0）

1. **godot-setup** (原 setup-engine)
   - 用途: 配置 Godot 引擎版本、语言选择、技术偏好
   - 需整合: godot-specialist 的版本意识部分

2. **godot-prototype** (原 prototype)
   - 用途: 快速验证游戏概念或机制
   - 需调整: 移除 Task 调用，简化流程

3. **architecture-review**
   - 用途: 审查架构设计

4. **code-review**
   - 用途: 审查代码质量

5. **design-system**
   - 用途: 创建设计文档

### 4.4 实用技能清单（P1）

| 技能名 | 用途 |
|--------|------|
| brainstorm | 头脑风暴游戏概念 |
| estimate | 工作量估算 |
| tech-debt | 技术债务管理 |
| perf-profile | 性能分析 |
| security-audit | 安全审计 |
| changelog | 变更日志管理 |
| retrospective | 回顾会议 |
| sprint-plan | 冲刺计划 |

---

## 五、迁移实施计划

### 5.1 阶段一：基础架构搭建（1天）

| 任务 | 说明 |
|------|------|
| 创建 trae-skills 目录结构 | 按照目标结构创建目录 |
| 迁移 setup-engine 技能 | 首个转换的技能，作为模板 |
| 创建 README.md | 技能目录索引 |

### 5.2 阶段二：Godot 核心技能迁移（2-3天）

| 任务 | 说明 |
|------|------|
| 迁移 prototype 技能 | 简化 Task 调用逻辑 |
| 迁移 architecture-review | 架构审查技能 |
| 迁移 code-review | 代码审查技能 |
| 创建 Godot 参考文档 | 整合 5 个 Godot Agents |
| 迁移 design-system | 设计文档创建技能 |

### 5.3 阶段三：实用技能迁移（可选）

| 任务 | 说明 |
|------|------|
| 迁移 brainstorm | 头脑风暴技能 |
| 迁移 estimate | 估算技能 |
| 迁移 tech-debt | 技术债务技能 |
| 迁移其他高价值技能 | 根据需求选择 |

### 5.4 阶段四：文档模板迁移（可选）

| 任务 | 说明 |
|------|------|
| 迁移游戏设计文档模板 | GDD, TDD 等 |
| 迁移技术偏好文档 | coding-standards, technical-preferences |
| 迁移规则文档 | engine-code, gameplay-code 等 |

---

## 六、格式转换示例

### 6.1 setup-engine 转换示例

**转换前 (Claude Code):**
```yaml
---
name: setup-engine
description: "Configure the project's game engine and version. Pins the engine in CLAUDE.md, detects knowledge gaps, and populates engine reference docs via WebSearch when the version is beyond the LLM's training data."
argument-hint: "[engine] | [engine version] | refresh | upgrade [old-version] [new-version] | no args for guided selection"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
---

When this skill is invoked:

## 1. Parse Arguments
...
```

**转换后 (Trae IDE):**
```yaml
---
name: godot-setup
description: "Configure Godot engine version, language (GDScript/C#), and technical preferences. Detects knowledge gaps and populates engine reference docs."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[engine] | [engine version] | refresh | upgrade [old-version] [new-version] | no args for guided selection"
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
-->

## Godot 引擎配置指南

### 1. 引擎版本选择

选择 Godot 版本时考虑：
- **最新稳定版**: 推荐用于新项目
- **LTS 版本**: 推荐用于长期维护项目
- **.NET 版本**: 如果使用 C#

### 2. 语言选择

**GDScript (推荐):**
- Python-like 语法，学习曲线平缓
- 与 Godot 深度集成
- 最快的迭代速度

**C#:**
- 适合有 Unity 经验的开发者
- 更强的类型系统
- 需要 .NET SDK

### 3. 技术偏好设置

#### 命名规范
- 类名: PascalCase (e.g., `PlayerController`)
- 函数/变量: snake_case (e.g., `move_speed`)
- 常量: UPPER_SNAKE_CASE (e.g., `MAX_HEALTH`)
- 信号: snake_case 过去式 (e.g., `health_changed`)

#### 核心原则
> 参考: @references/godot/gdscript-specialist.md

- **静态类型**: 所有变量和函数必须显式类型注解
- **信号优先**: 使用信号进行解耦通信
- **组合优于继承**: 使用子节点附加行为
- **Resource 数据驱动**: 使用自定义 Resource 类定义数据

### 4. 执行步骤

#### 步骤 1: 确认项目状态
- 检查是否已有 Godot 项目
- 读取现有配置（如果有）

#### 步骤 2: 选择版本
- 默认使用最新稳定版
- 如果用户指定版本，使用指定版本

#### 步骤 3: 配置技术偏好
- 确认语言选择 (GDScript/C#)
- 设置命名规范
- 配置输入和平台目标

#### 步骤 4: 创建参考文档
- 如果版本超出训练数据，通过 WebSearch 获取最新文档
- 创建 `docs/engine-reference/godot/VERSION.md`

### 5. 输出清单

配置完成后应确认：
- [ ] 引擎版本已确定
- [ ] 语言已选择 (GDScript/C#)
- [ ] 命名规范已定义
- [ ] 技术偏好文档已创建
- [ ] 引擎参考文档已准备（如需要）
```

### 6.2 Godot Specialist 参考文档示例

**目标位置:** `references/godot/specialist.md`

```markdown
# Godot 专家指南

> 来源: godot-specialist agent (Claude Code Game Studios)

## 核心职责
- 指导语言决策：GDScript vs C# vs GDExtension
- 确保正确使用 Godot 的节点/场景架构
- 审查所有 Godot 特定代码的最佳实践
- 优化 Godot 的渲染、物理和内存模型

## 场景和节点架构

### 组合优于继承
- 通过子节点附加行为，而非深层类层次结构
- 每个场景应该是自包含且可复用的
- 避免对父节点的隐式依赖

### 节点引用
- 使用 `@onready` 进行节点引用
- 永远不要硬编码到远处节点的路径
- 场景应该有一个具有明确职责的根节点

### 场景实例化
- 使用 `PackedScene` 进行实例化
- 永远不要手动复制节点
- 保持场景树浅层级（深层嵌套会导致性能和可读性问题）

## GDScript 标准

### 静态类型（强制）
```gdscript
var health: float = 100.0          # YES
var inventory: Array[Item] = []    # YES - typed array
var health = 100.0                 # NO - untyped
```

### 函数签名
```gdscript
func take_damage(amount: float, source: Node3D) -> void:    # YES
func get_items() -> Array[Item]:                              # YES
func take_damage(amount, source):                             # NO
```

### 节点引用
```gdscript
@onready var health_bar: ProgressBar = %HealthBar    # YES - unique name
@onready var sprite: Sprite2D = $Visuals/Sprite2D    # YES - typed path
```

## 信号架构

### 信号定义
```gdscript
signal health_changed(new_health: float, max_health: float)
signal item_added(item: Item, slot_index: int)
```

### 连接原则
- 信号用于向上通信（子 → 父，系统 → 监听器）
- 直接方法调用用于向下通信（父 → 子）
- 在 `_ready()` 中连接信号，优先使用代码连接而非编辑器连接

## 资源管理

### 自定义 Resource
```gdscript
class_name WeaponData extends Resource
@export var damage: float = 10.0
@export var attack_speed: float = 1.0
@export var weapon_type: WeaponType
```

### 使用原则
- 使用 `Resource` 子类进行数据驱动内容（物品、能力、统计）
- 将共享数据保存为 `.tres` 文件，而非硬编码在脚本中
- 使用 `load()` 处理立即需要的小资源
- 使用 `ResourceLoader.load_threaded_request()` 处理大型资源

## 性能优化

### 处理函数
```gdscript
# 不需要时禁用
set_process(false)
set_physics_process(false)
```

### 常见规则
- 在 `@onready` 中缓存节点引用——永远不要在 `_process` 中使用 `get_node()`
- 使用 `StringName` 进行频繁比较的字符串 (`&"animation_name"`)
- 避免在热路径中使用 `Array.find()`——使用 Dictionary 查找代替
- 为频繁生成/销毁的对象使用对象池（投射物、粒子）

### GDScript vs GDExtension 边界
**保留在 GDScript:** 游戏逻辑、状态管理、UI、场景转换
**移动到 GDExtension (C++/Rust):** 重型数学、寻路、程序化生成、物理查询
**阈值:** 如果一个函数每帧运行 >1000 次，考虑 GDExtension

## 常见反模式

- 无类型变量和函数（禁用编译器优化）
- 在 `_process` 中使用 `$NodePath` 而非 `@onready` 缓存
- 深层继承树而非组合
- 使用信号进行同步通信（使用方法）
- 使用字符串比较而非枚举或 `StringName`
- 使用字典而非类型化 Resource 处理结构化数据
- 管理一切的上帝类 Autoloads
- 编辑器信号连接（代码中不可见，难以追踪）

## Autoloads 使用原则

### 适度使用
仅用于真正的全局系统：
- `EventBus` — 跨系统通信的全局信号枢纽
- `GameManager` — 游戏状态管理（暂停、场景转换）
- `SaveManager` — 保存/加载系统
- `AudioManager` — 音乐和音效管理

### 约束
- Autoloads 不得持有场景特定节点的引用
- 永远不要将 Autoloads 用作便利函数的垃圾场
- 在 CLAUDE.md 中记录每个 Autoload 的用途

## 版本意识

> **重要**: 训练数据有知识截止点。在建议引擎 API 代码之前，必须：

1. 读取 `docs/engine-reference/godot/VERSION.md` 确认引擎版本
2. 检查 `docs/engine-reference/godot/deprecated-apis.md` 中计划使用的任何 API
3. 检查 `docs/engine-reference/godot/breaking-changes.md` 中相关的版本转换
4. 对于子系统特定工作，读取相关的 `docs/engine-reference/godot/modules/*.md`

如果计划建议的 API 未出现在参考文档中且是在 2025 年 5 月之后引入的，使用 WebSearch 验证它在当前版本中是否存在。

有疑问时，优先使用参考文件中记录的 API 而非训练数据。
```

---

## 七、风险与应对

### 7.1 技术风险

| 风险项 | 影响等级 | 应对策略 |
|--------|----------|----------|
| Task 工具调用无法转换 | 中 | 内联子代理逻辑，或创建独立技能 |
| Bash 钩子脚本不兼容 | 低 | 保留但标记为 Claude Code 专用 |
| 技能数量过多 (72个) | 中 | 分阶段迁移，优先高价值技能 |

### 7.2 缓解措施

1. **增量迁移**: 不追求一次性转换所有技能
2. **模板先行**: 先转换 1-2 个核心技能作为模板
3. **用户反馈**: 根据实际使用情况调整转换策略
4. **保留源文件**: 原始 `.claude/` 目录保留，方便参考

---

## 八、验收标准

### 8.1 技能转换验收

| 检查项 | 验收标准 |
|--------|----------|
| 格式正确性 | YAML frontmatter 仅包含 name 和 description |
| 内容完整性 | 核心逻辑保留，无关键信息丢失 |
| 可执行性 | 可以通过 `Skill(name="xxx")` 调用 |
| 可维护性 | 代码注释清晰，参考链接正确 |

### 8.2 目录结构验收

```
D:\youxikaifa\trae-skills\
├── README.md                    # 存在且内容完整
├── core/                        # 核心技能目录
│   └── godot-setup/
│       └── SKILL.md             # 格式正确
├── references/godot/            # 参考文档
│   ├── specialist.md
│   └── gdscript-specialist.md
└── .claude/                     # 原始文件保留（可选）
    └── skills/agents/...
```

---

## 九、后续建议

### 9.1 短期优化（1周）

1. **验证核心技能**: 在实际项目中测试转换后的技能
2. **收集反馈**: 根据使用情况调整技能内容
3. **补充文档**: 为每个技能添加使用示例

### 9.2 中期优化（1个月）

1. **技能聚合**: 将相关技能整合为综合技能
2. **参数化**: 支持更多自定义参数
3. **错误处理**: 添加更完善的边界条件处理

### 9.3 长期优化（3个月）

1. **技能市场**: 考虑发布到 ClawdHub 等平台
2. **持续更新**: 跟踪 Godot 新版本更新
3. **社区贡献**: 接受社区 PR 改进技能

---

## 附录

### 附录 A：完整技能清单

#### 核心技能 (72个)
- 项目管理: sprint-plan, milestone-review, retrospective
- 设计: brainstorm, design-system, design-review
- 开发: prototype, create-architecture, code-review
- 质量: test-setup, smoke-check, regression-suite
- 发布: release-checklist, launch-checklist, hotfix

#### 专家代理 (49个)
- 引擎专家: godot-specialist, unity-specialist, unreal-specialist
- 语言专家: godot-gdscript-specialist, godot-csharp-specialist
- 专项专家: shader-specialist, ui-specialist, network-programmer

### 附录 B：快速迁移脚本思路

```python
# 伪代码：批量转换脚本

def convert_skill(source_path, target_path):
    """将 Claude Code SKILL.md 转换为 Trae 格式"""
    
    # 1. 读取源文件
    content = read_file(source_path)
    
    # 2. 解析 YAML frontmatter
    yaml_part, body = split_frontmatter(content)
    yaml_data = parse_yaml(yaml_part)
    
    # 3. 构建新的 YAML
    new_yaml = {
        "name": yaml_data["name"],
        "description": yaml_data["description"]
    }
    
    # 4. 添加注释形式的原元数据
    comment_block = f"""
<!-- 原 Claude Code 元数据（参考）
argument-hint: {yaml_data.get('argument-hint', 'N/A')}
allowed-tools: {yaml_data.get('allowed-tools', 'N/A')}
-->
"""
    
    # 5. 写入目标文件
    new_content = build_skill_file(new_yaml, comment_block, body)
    write_file(target_path, new_content)
```

---

**文档版本**: 1.0  
**最后更新**: 2026-04-22  
**状态**: 待执行
