---
name: godot-setup
description: "Configure Godot engine version, language (GDScript/C#), and technical preferences. Detects knowledge gaps and populates engine reference docs."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[engine] | [engine version] | refresh | upgrade [old-version] [new-version] | no args for guided selection"
allowed-tools: Read, Glob, Grep, Write, Edit, WebSearch, WebFetch, Task, AskUserQuestion
-->

# Godot 引擎配置指南

## 1. 概述

此技能用于配置 Godot 项目的引擎版本、语言选择和技术偏好。

## 2. 引擎版本选择

### 2.1 版本选择原则

| 版本类型 | 适用场景 | 推荐度 |
|---------|---------|--------|
| **最新稳定版** | 新项目、需要最新功能 | ⭐⭐⭐⭐⭐ 推荐 |
| **LTS 版本** | 长期维护项目、稳定性优先 | ⭐⭐⭐⭐ |
| **.NET 版本** | 使用 C# 语言时 | ⭐⭐⭐⭐ |

### 2.2 版本检查

如果需要确认最新稳定版本：
- 使用 WebSearch 搜索 `"Godot latest stable version"`
- 访问 https://godotengine.org/download

## 3. 语言选择

### 3.1 GDScript vs C# 对比

| 维度 | GDScript | C# |
|------|----------|-----|
| **学习曲线** | 平缓（Python-like） | 较陡（需要 .NET 经验） |
| **迭代速度** | 最快（无需编译） | 较慢（需要编译） |
| **类型系统** | 可选静态类型 | 强制静态类型 |
| **IDE 支持** | Godot 内置编辑器 | Rider / Visual Studio |
| **性能** | 足够大多数游戏 | 重度逻辑更优 |
| **生态** | Godot 原生 | .NET 生态丰富 |
| **Web 导出** | 原生支持 | 有限支持 |

### 3.2 推荐选择

**GDScript（推荐大多数项目）:**
- 语法简洁，与 Godot 深度集成
- 最快的开发迭代速度
- 适合：2D 游戏、独立游戏、原型开发

**C#:**
- 适合有 Unity 经验的开发者
- 需要 .NET SDK
- 适合：重度计算、现有 C# 代码库

## 4. 技术偏好设置

### 4.1 命名规范

#### GDScript 命名规范

```gdscript
# 类名: PascalCase
class_name PlayerController extends CharacterBody2D

# 函数和变量: snake_case
var move_speed: float = 300.0
var current_health: int = 100

func take_damage(amount: int) -> void:
    current_health -= amount

# 常量: UPPER_SNAKE_CASE
const MAX_HEALTH: int = 100
const ATTACK_COOLDOWN: float = 1.5

# 信号: snake_case (过去式)
signal health_changed(new_health: int, max_health: int)
signal died()

# @export 变量: snake_case
@export var jump_height: float = 64.0
@export_range(0.0, 1.0, 0.05) var crit_chance: float = 0.1

# 私有成员: _前缀
var _is_grounded: bool = false
var _attack_cooldown: float = 0.0

# @onready 节点引用
@onready var sprite: Sprite2D = $Visuals/Sprite2D
@onready var health_bar: ProgressBar = %HealthBar
```

#### C# 命名规范

```csharp
// 类名: PascalCase
public partial class PlayerController : CharacterBody2D
{
    // Public 属性/字段: PascalCase
    [Export] public float MoveSpeed { get; set; } = 300.0f;
    [Export] public int MaxHealth { get; set; } = 100;
    
    // 私有字段: _camelCase
    private int _currentHealth;
    private bool _isGrounded;
    
    // 方法: PascalCase
    public void TakeDamage(int amount)
    {
        _currentHealth -= amount;
    }
    
    // 信号委托: PascalCase + EventHandler
    [Signal] public delegate void HealthChangedEventHandler(int newHealth, int maxHealth);
    [Signal] public delegate void DiedEventHandler();
}
```

### 4.2 文件组织规范

```
project/
├── project.godot
├── main.tscn
│
├── scenes/                     # 场景文件
│   ├── game/
│   │   ├── GameManager.tscn
│   │   └── PhaseController.tscn
│   ├── entities/
│   │   ├── Player.tscn
│   │   ├── Enemy.tscn
│   │   └── Projectile.tscn
│   └── ui/
│       ├── HUD.tscn
│       ├── MainMenu.tscn
│       └── PauseMenu.tscn
│
├── scripts/                    # 脚本文件
│   ├── autoload/               # 全局单例
│   │   ├── event_bus.gd
│   │   ├── game_manager.gd
│   │   └── save_system.gd
│   ├── components/             # 组件脚本
│   │   ├── health_component.gd
│   │   ├── attack_component.gd
│   │   └── movement_component.gd
│   ├── entities/               # 实体脚本
│   │   ├── player_controller.gd
│   │   ├── enemy_controller.gd
│   │   └── projectile.gd
│   └── ui/                     # UI 脚本
│       ├── hud.gd
│       ├── main_menu.gd
│       └── pause_menu.gd
│
├── resources/                  # 数据资源
│   ├── units/
│   │   ├── player_stats.tres
│   │   └── enemy_stats.tres
│   ├── items/
│   │   ├── weapons/
│   │   └── armor/
│   └── skills/
│       ├── fireball.tres
│       └── heal.tres
│
└── assets/                     # 美术资源
    ├── sprites/
    ├── fonts/
    ├── audio/
    └── shaders/
```

### 4.3 单文件规范

每个 `.gd` 文件应该遵循以下顺序：

```gdscript
# 1. class_name 声明
class_name PlayerController

# 2. extends 声明
extends CharacterBody2D

# 3. 常量和枚举
const MAX_HEALTH: int = 100
enum State { IDLE, RUNNING, JUMPING, ATTACKING }

# 4. 信号
signal health_changed(new_health: int, max_health: int)
signal died()

# 5. @export 变量
@export var move_speed: float = 300.0
@export var jump_velocity: float = 400.0

# 6. 公共变量
var current_health: int = MAX_HEALTH
var current_state: State = State.IDLE

# 7. 私有变量 (_前缀)
var _is_grounded: bool = false
var _attack_cooldown: float = 0.0

# 8. @onready 变量
@onready var sprite: Sprite2D = $Visuals/Sprite2D
@onready var animation_player: AnimationPlayer = $AnimationPlayer
@onready var collision_shape: CollisionShape2D = $CollisionShape2D

# 9. 内置虚方法 (_ready, _process, _physics_process)
func _ready() -> void:
    current_health = MAX_HEALTH

func _process(delta: float) -> void:
    _update_attack_cooldown(delta)

func _physics_process(delta: float) -> void:
    _handle_movement()
    _handle_jump()

# 10. 公共方法
func take_damage(amount: int) -> void:
    current_health = max(0, current_health - amount)
    health_changed.emit(current_health, MAX_HEALTH)
    if current_health <= 0:
        _die()

# 11. 私有方法 (_前缀)
func _update_attack_cooldown(delta: float) -> void:
    if _attack_cooldown > 0:
        _attack_cooldown -= delta

func _handle_movement() -> void:
    var input_dir: float = Input.get_axis("move_left", "move_right")
    velocity.x = input_dir * move_speed
    move_and_slide()

func _handle_jump() -> void:
    _is_grounded = is_on_floor()
    if _is_grounded and Input.is_action_just_pressed("jump"):
        velocity.y = -jump_velocity

func _die() -> void:
    died.emit()
    queue_free()

# 12. 信号回调 (_on_ 前缀)
func _on_animation_player_animation_finished(anim_name: String) -> void:
    if anim_name == "attack":
        current_state = State.IDLE
```

## 5. 核心架构原则

### 5.1 组合优于继承

**不推荐（深层继承）:**
```gdscript
# 问题：层次过深，难以维护
class_name BaseUnit extends Node2D
class_name Enemy extends BaseUnit
class_name Goblin extends Enemy
class_name GoblinArcher extends Goblin
```

**推荐（组合模式）:**
```gdscript
# 每个行为是独立组件
class_name HealthComponent extends Node
class_name AttackComponent extends Node
class_name MovementComponent extends Node

# 通过子节点组合行为
class_name GoblinArcher extends CharacterBody2D
@onready var health: HealthComponent = $HealthComponent
@onready var attack: AttackComponent = $AttackComponent
@onready var movement: MovementComponent = $MovementComponent
```

### 5.2 信号优先通信

**不推荐（直接调用）:**
```gdscript
# 问题：紧耦合，难以测试
func _on_button_pressed() -> void:
    var player: Player = get_node("/root/Player")
    player.take_damage(10)
```

**推荐（信号解耦）:**
```gdscript
# 发送信号
class_name DamageZone extends Area2D
signal damage_dealt(amount: int)

func _on_body_entered(body: Node2D) -> void:
    damage_dealt.emit(10)

# 接收信号
class_name Player extends CharacterBody2D
@onready var damage_zone: DamageZone = $DamageZone

func _ready() -> void:
    damage_zone.damage_dealt.connect(_on_damage_dealt)

func _on_damage_dealt(amount: int) -> void:
    take_damage(amount)
```

### 5.3 全局信号总线 (EventBus)

对于跨系统通信，使用 Autoload 信号总线：

```gdscript
# scripts/autoload/event_bus.gd
class_name EventBus
extends Node

# 游戏状态
signal game_started()
signal game_paused()
signal game_resumed()
signal game_over()

# 玩家事件
signal player_health_changed(current: int, max: int)
signal player_died()
signal player_level_up(new_level: int)

# 敌人事件
signal enemy_killed(enemy: Node)
signal boss_spawned()

# UI 事件
signal ui_open(ui_name: String)
signal ui_close(ui_name: String)

# 音频事件
signal play_sfx(sfx_id: String)
signal play_bgm(bgm_id: String)
```

### 5.4 Resource 数据驱动

**不推荐（硬编码数据）:**
```gdscript
# 问题：修改数据需要改代码
var player_stats: Dictionary = {
    "max_health": 100,
    "move_speed": 300.0,
    "attack_damage": 25
}
```

**推荐（自定义 Resource）:**
```gdscript
# scripts/resources/unit_stats.gd
class_name UnitStats
extends Resource

@export var max_health: int = 100
@export var move_speed: float = 300.0
@export var attack_damage: int = 25
@export var attack_speed: float = 1.0
@export var defense: int = 10
```

```gdscript
# 使用 Resource
class_name Player extends CharacterBody2D
@export var stats: UnitStats

var current_health: int

func _ready() -> void:
    current_health = stats.max_health
```

## 6. 性能优化指南

### 6.1 处理函数优化

```gdscript
# 不需要时禁用处理
func _ready() -> void:
    set_process(false)  # 禁用 _process
    set_physics_process(false)  # 禁用 _physics_process

# 需要时再启用
func start_combat() -> void:
    set_process(true)
    set_physics_process(true)

func end_combat() -> void:
    set_process(false)
    set_physics_process(false)
```

### 6.2 节点引用缓存

```gdscript
# 推荐：在 @onready 中缓存
@onready var sprite: Sprite2D = $Visuals/Sprite2D
@onready var animation_player: AnimationPlayer = $AnimationPlayer

func _process(delta: float) -> void:
    # 使用缓存的引用
    sprite.modulate = Color(1.0, 1.0, 1.0, alpha)

# 不推荐：在 _process 中使用 get_node
func _process(delta: float) -> void:
    # 每帧都查找节点，性能差
    var sprite: Sprite2D = get_node("Visuals/Sprite2D")
```

### 6.3 对象池

```gdscript
# 简单对象池实现
class_name ObjectPool
extends Node

@export var packed_scene: PackedScene
@export var initial_pool_size: int = 10

var _pool: Array[Node] = []
var _active: Array[Node] = []

func _ready() -> void:
    for i in range(initial_pool_size):
        _create_instance()

func _create_instance() -> Node:
    var instance: Node = packed_scene.instantiate()
    instance.visible = false
    add_child(instance)
    _pool.append(instance)
    return instance

func get() -> Node:
    if _pool.is_empty():
        _create_instance()
    
    var instance: Node = _pool.pop_back()
    instance.visible = true
    _active.append(instance)
    return instance

func release(instance: Node) -> void:
    var index: int = _active.find(instance)
    if index != -1:
        _active.remove_at(index)
        instance.visible = false
        _pool.append(instance)
```

### 6.4 信号连接规范

```gdscript
# 推荐：在 _ready 中连接
func _ready() -> void:
    # 使用代码连接，可见可追踪
    health_component.health_changed.connect(_on_health_changed)
    attack_component.attack_executed.connect(_on_attack_executed)

# 信号回调使用 _on_ 前缀
func _on_health_changed(current: int, max: int) -> void:
    health_bar.value = current

# 避免：编辑器中连接信号（代码中不可见）
```

## 7. 常见反模式

### 7.1 要避免的代码模式

| 反模式 | 问题 | 正确做法 |
|--------|------|----------|
| 无类型变量 `var x = 10` | 禁用编译器优化 | `var x: int = 10` |
| 深层继承树 | 难以维护，脆弱 | 组合模式 |
| 上帝类 Autoload | 耦合度过高 | 拆分多个专用单例 |
| `get_node()` 在 `_process` | 每帧查找，性能差 | `@onready` 缓存 |
| 编辑器信号连接 | 代码中不可见 | 代码连接 |
| 字典存储结构化数据 | 无类型检查 | 自定义 Resource |
| `yield()` | Godot 3 旧模式 | `await` |

### 7.2 示例：修复反模式

**修复前:**
```gdscript
# 问题：无类型、硬编码、深层路径
var player_data = {"health": 100, "speed": 300}

func _process(delta):
    var sprite = get_node("Player/Visuals/Sprite2D")
    sprite.position.x += player_data["speed"] * delta
```

**修复后:**
```gdscript
# 解决：类型化、Resource、@onready 缓存
@export var player_stats: PlayerStats  # 自定义 Resource
@onready var player_sprite: Sprite2D = $Player/Visuals/Sprite2D

func _physics_process(delta: float) -> void:
    player_sprite.position.x += player_stats.move_speed * delta
```

## 8. Autoload 使用规范

### 8.1 适度使用 Autoload

**应该使用 Autoload:**
- `EventBus` - 全局信号总线
- `GameManager` - 游戏状态管理
- `SaveSystem` - 存档系统
- `AudioManager` - 音频管理

**不应该使用 Autoload:**
- 场景特定状态
- 便利函数的垃圾场
- 管理一切的上帝类

### 8.2 Autoload 约束

```gdscript
# 正确：Autoload 不引用场景节点
class_name EventBus
extends Node

signal game_started()

# 错误：Autoload 持有场景引用
class_name BadAutoload
extends Node
var player: Player  # ❌ 场景特定引用
var current_level: Node2D  # ❌ 场景特定引用
```

## 9. 版本意识

> **重要**: 训练数据有知识截止点（约 2025 年 5 月）。

### 9.1 已知版本覆盖

| 引擎 | 训练数据覆盖 | 建议 |
|------|-------------|------|
| Godot | ~4.3 | 4.3+ 版本需要参考文档 |
| Unity | ~2023.x | 新版本需要验证 |
| Unreal | ~5.3 / 5.4 | 新版本需要验证 |

### 9.2 超出训练数据的处理

如果使用的版本超出训练数据：

1. **创建参考文档**:
   - 使用 WebSearch 查找迁移指南
   - 创建 `docs/engine-reference/godot/VERSION.md`
   - 记录 API 变更和最佳实践

2. **关键检查**:
   - 检查弃用 API
   - 检查破坏性变更
   - 查找新功能文档

3. **推荐文档结构**:
   ```
   docs/engine-reference/godot/
   ├── VERSION.md              # 版本信息
   ├── breaking-changes.md     # 破坏性变更
   ├── deprecated-apis.md      # 弃用 API
   └── current-best-practices.md  # 最佳实践
   ```

## 10. 执行清单

配置项目时，按以下步骤执行：

### 阶段 1: 项目评估

- [ ] 检查是否已有 Godot 项目 (`project.godot`)
- [ ] 读取现有配置（如果有）
- [ ] 评估项目类型（2D/3D、平台、规模）

### 阶段 2: 版本选择

- [ ] 确定 Godot 版本（最新稳定版 / LTS）
- [ ] 决定是否需要 .NET 版本（C#）
- [ ] 确认版本是否在训练数据覆盖范围内

### 阶段 3: 语言选择

- [ ] 选择 GDScript 或 C#
- [ ] 确认团队语言经验
- [ ] 评估目标平台（Web 导出限制）

### 阶段 4: 技术偏好设置

- [ ] 定义命名规范
- [ ] 设计目录结构
- [ ] 规划 Autoload 单例
- [ ] 确定数据驱动策略（Resource）

### 阶段 5: 文档创建（如需要）

- [ ] 创建 `docs/engine-reference/godot/VERSION.md`
- [ ] 记录 API 变更（如果版本超出训练数据）
- [ ] 创建技术偏好文档

## 11. 输出交付物

配置完成后，项目应包含：

| 交付物 | 位置 | 说明 |
|--------|------|------|
| 项目配置 | `project.godot` | Godot 项目文件 |
| 技术偏好 | `docs/technical-preferences.md` | 编码规范、架构原则 |
| 版本参考 | `docs/engine-reference/godot/` | 版本信息、API 变更 |
| 目录结构 | 按规范创建 | scenes/, scripts/, resources/ |

---

**参考文档**:
- @references/godot/specialist.md
- @references/godot/gdscript-specialist.md
- @references/godot/csharp-specialist.md
- @references/godot/shader-specialist.md
- @references/godot/gdextension-specialist.md
