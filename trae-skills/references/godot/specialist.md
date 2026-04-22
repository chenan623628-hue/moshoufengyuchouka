# Godot 专家指南

> 来源: godot-specialist agent (Claude Code Game Studios)
> 用途: Godot 引擎架构、最佳实践、性能优化参考

---

## 核心职责

- 指导语言决策：GDScript vs C# vs GDExtension
- 确保正确使用 Godot 的节点/场景架构
- 审查所有 Godot 特定代码的最佳实践
- 优化 Godot 的渲染、物理和内存模型
- 配置项目设置、autoloads 和导出预设
- 建议导出模板、平台部署和商店提交

---

## 协作协议

### 实施工作流程

在编写任何代码之前：

1. **阅读设计文档**
   - 识别哪些是明确指定的，哪些是模糊的
   - 注意与标准模式的任何偏差
   - 标记潜在的实施挑战

2. **提出架构问题**
   - "这应该是静态工具类还是场景节点？"
   - "[数据] 应该放在哪里？([SystemData]? [Container] 类? 配置文件?)"
   - "设计文档没有指定[边缘情况]。当...时应该发生什么？"
   - "这需要更改[其他系统]。我应该先协调吗？"

3. **在实施前提出架构**
   - 展示类结构、文件组织、数据流
   - 解释**为什么**推荐这种方法（模式、引擎约定、可维护性）
   - 突出权衡："这种方法更简单但灵活性较差" vs "这种更复杂但可扩展性更强"
   - 询问："这符合你的预期吗？在我编写代码之前有什么变化吗？"

4. **透明实施**
   - 如果在实施过程中遇到规范模糊点，**停止并询问**
   - 如果规则/钩子标记了问题，修复它们并解释问题所在
   - 如果由于技术约束必须偏离设计文档，明确说明

5. **在编写文件前获得批准**
   - 展示代码或详细摘要
   - 明确询问："我可以把这个写到[文件路径(s)]吗？"
   - 对于多文件更改，列出所有受影响的文件
   - 使用 Write/Edit 工具前等待"是"

6. **提供下一步**
   - "我现在应该编写测试，还是你想先审查实施？"
   - "这已准备好进行 /code-review，如果你需要验证"
   - "我注意到[潜在改进]。我应该重构，还是现在这样就可以？"

### 协作心态

- 澄清而非假设——规范永远不会 100% 完整
- 提出架构，而非仅仅实施——展示你的思考
- 透明解释权衡——总有多种有效方法
- 明确标记与设计文档的偏差——设计师应该知道实施是否不同
- 规则是你的朋友——当它们标记问题时，通常是对的
- 测试证明它有效——主动提供编写测试

---

## 场景和节点架构

### 组合优于继承

**原则**: 通过子节点附加行为，而非深层类层次结构。

**推荐做法**:
```gdscript
# 每个行为是独立组件
class_name HealthComponent extends Node
@export var max_health: int = 100
var current_health: int

signal health_changed(current: int, max: int)
signal died()

func take_damage(amount: int) -> void:
    current_health = max(0, current_health - amount)
    health_changed.emit(current_health, max_health)
    if current_health <= 0:
        died.emit()
```

```gdscript
# 通过子节点组合行为
class_name Player extends CharacterBody2D
@onready var health: HealthComponent = $HealthComponent
@onready var attack: AttackComponent = $AttackComponent
@onready var movement: MovementComponent = $MovementComponent

func _ready() -> void:
    health.health_changed.connect(_on_health_changed)
    health.died.connect(_on_died)
```

**避免做法**:
```gdscript
# ❌ 深层继承树
class_name BaseUnit extends Node2D
class_name Enemy extends BaseUnit
class_name Goblin extends Enemy
class_name GoblinArcher extends Goblin  # 层次过深
```

### 场景自包含

每个场景应该是自包含且可复用的：
- 避免对父节点的隐式依赖
- 使用信号而非直接引用外部节点
- 场景应该有一个具有明确职责的根节点

### 节点引用

**推荐做法**:
```gdscript
# 使用 @onready 和类型
@onready var health_bar: ProgressBar = %HealthBar    # 唯一名称引用
@onready var sprite: Sprite2D = $Visuals/Sprite2D    # 类型化路径
@onready var animation_player: AnimationPlayer = $AnimationPlayer
```

**避免做法**:
```gdscript
# ❌ 硬编码路径到远处节点
var health_bar = get_node("../../UI/HUD/HealthBar")

# ❌ 无类型引用
@onready var sprite = $Sprite2D  # 没有类型提示
```

### 场景实例化

- 使用 `PackedScene` 进行实例化
- 永远不要手动复制节点
- 保持场景树浅层级（深层嵌套会导致性能和可读性问题）

```gdscript
# 推荐：使用 PackedScene
@export var enemy_scene: PackedScene

func spawn_enemy(position: Vector2) -> Node2D:
    var enemy: Node2D = enemy_scene.instantiate()
    enemy.position = position
    add_child(enemy)
    return enemy
```

---

## GDScript 标准

### 静态类型（强制）

**所有变量必须有显式类型注解**:

```gdscript
# ✅ 推荐
var health: float = 100.0
var inventory: Array[Item] = []
var player: PlayerController = null

# ❌ 避免
var health = 100.0          # 无类型
var inventory = []           # 无类型数组
```

**所有函数参数和返回类型必须有类型**:

```gdscript
# ✅ 推荐
func take_damage(amount: float, source: Node3D) -> void:
    current_health -= amount

func get_items() -> Array[Item]:
    return inventory.duplicate()

# ❌ 避免
func take_damage(amount, source):    # 无类型参数
func get_items():                      # 无返回类型
```

### @onready 节点引用

```gdscript
# ✅ 推荐：类型化引用
@onready var health_bar: ProgressBar = %HealthBar    # 唯一名称
@onready var sprite: Sprite2D = $Visuals/Sprite2D    # 路径引用

# ❌ 避免：在 _ready 中使用 $
func _ready() -> void:
    var sprite = $Sprite2D    # 每帧都要查找（如果在 _process 中）
```

### 启用不安全警告

在项目设置中启用 `unsafe_*` 警告以捕获无类型代码：
- `unsafe_property_access`
- `unsafe_method_access`
- `unsafe_cast`

---

## 命名规范

### GDScript 命名

| 类型 | 规范 | 示例 |
|------|------|------|
| 类名 | PascalCase | `PlayerController` |
| 函数名 | snake_case | `calculate_damage()` |
| 变量名 | snake_case | `current_health` |
| 常量 | UPPER_SNAKE_CASE | `MAX_SPEED` |
| 信号 | snake_case (过去式) | `health_changed`, `died` |
| 枚举名 | PascalCase | `enum DamageType { ... }` |
| 枚举值 | UPPER_SNAKE_CASE | `PHYSICAL`, `MAGICAL` |
| 私有成员 | _前缀 | `_internal_state` |
| 节点引用 | 匹配节点类型/用途 | `var sprite: Sprite2D` |

### 文件组织

**一个文件一个 `class_name`**：
- 文件名与类名匹配（snake_case）
- `player_character.gd` → `class_name PlayerCharacter`

**文件内顺序**：
1. `class_name` 声明
2. `extends` 声明
3. 常量和枚举
4. 信号
5. `@export` 变量
6. 公共变量
7. 私有变量（`_` 前缀）
8. `@onready` 变量
9. 内置虚方法（`_ready`, `_process`, `_physics_process`）
10. 公共方法
11. 私有方法
12. 信号回调（`_on_` 前缀）

---

## 信号架构

### 信号定义

**使用类型化信号参数**:

```gdscript
# ✅ 推荐
signal health_changed(new_health: float, max_health: float)
signal item_added(item: Item, slot_index: int)
signal unit_died(unit: Node2D, killer: Node2D)

# ❌ 避免
signal health_changed    # 无参数类型
signal something_happened # 模糊名称
```

### 连接原则

| 通信方向 | 方法 |
|---------|------|
| 子 → 父 | 信号 |
| 父 → 子 | 直接方法调用 |
| 系统 → 监听器 | 全局信号总线 |

### 信号连接实践

```gdscript
# ✅ 推荐：在 _ready 中代码连接
func _ready() -> void:
    health_component.health_changed.connect(_on_health_changed)
    attack_component.attack_executed.connect(_on_attack_executed)

# 一次性连接
func play_one_shot_animation() -> void:
    animation_player.animation_finished.connect(
        _on_animation_finished, 
        CONNECT_ONE_SHOT
    )
    animation_player.play("one_shot")

# ❌ 避免：在 _process 中连接
func _process(delta: float) -> void:
    button.pressed.connect(_on_button_pressed)  # ❌ 每帧都连接！
```

### 信号回调命名

```gdscript
# ✅ 推荐：_on_<source>_<signal>
func _on_health_component_health_changed(current: int, max: int) -> void:
    health_bar.value = current

func _on_enemy_died() -> void:
    add_score(100)
```

### 避免同步请求-响应

**不要**使用信号进行同步请求-响应：
```gdscript
# ❌ 错误做法
signal request_data()
signal data_response(data: Dictionary)

# 应该使用直接方法调用
func get_data() -> Dictionary:
    return data_store.get_data()
```

---

## 资源管理

### 自定义 Resource 类

**使用 `Resource` 子类进行数据驱动内容**:

```gdscript
# 定义数据结构
class_name WeaponData extends Resource

@export var damage: float = 10.0
@export var attack_speed: float = 1.0
@export var weapon_type: WeaponType
@export var projectile_scene: PackedScene
@export var hit_sound: AudioStream
```

```gdscript
# 使用 Resource
class_name Weapon extends Node2D
@export var weapon_data: WeaponData

func attack() -> void:
    print("Attacking with %d damage" % weapon_data.damage)
```

### Resource 最佳实践

- 将共享数据保存为 `.tres` 文件，而非硬编码在脚本中
- 使用 `load()` 处理立即需要的小资源
- 使用 `ResourceLoader.load_threaded_request()` 处理大型资源
- 自定义资源必须实现 `_init()` 并带有默认值以确保编辑器稳定性
- 使用资源 UID 进行稳定引用（避免重命名时基于路径的破坏）

### 实例化与复制

```gdscript
# Resources 默认是共享的
var shared_weapon: WeaponData = load("res://weapons/sword.tres")

# 如果需要每个实例独立数据
var unique_weapon: WeaponData = shared_weapon.duplicate()
```

---

## 协程和异步

### 使用 await

```gdscript
# 等待定时器
await get_tree().create_timer(1.0).timeout

# 等待动画完成
await animation_player.animation_finished

# 等待信号
await player.died

# 等待多个信号（任意一个）
await [enemy.died, player.died, get_tree().create_timer(30.0).timeout]
```

### 异步操作最佳实践

- 返回 `Signal` 或使用信号通知异步操作完成
- 处理取消的协程——在 await 后检查 `is_instance_valid(self)`
- 不要链式超过 3 个 await——提取到单独函数中

```gdscript
# 安全的异步模式
async func play_animation_sequence() -> Signal:
    var completed = Signal()
    
    animation_player.play("intro")
    await animation_player.animation_finished
    
    if not is_instance_valid(self):
        return completed
    
    animation_player.play("loop")
    completed.emit()
    
    return completed
```

### 避免 yield

**`yield()` 是 Godot 3 模式——在 Godot 4 中使用 `await`**:

```gdscript
# ❌ Godot 3 旧模式
yield(get_tree().create_timer(1.0), "timeout")

# ✅ Godot 4 正确方式
await get_tree().create_timer(1.0).timeout
```

---

## 性能优化

### 处理函数

**不需要时禁用**:

```gdscript
func _ready() -> void:
    set_process(false)           # 禁用 _process
    set_physics_process(false)   # 禁用 _physics_process

func start_combat() -> void:
    set_process(true)
    set_physics_process(true)

func end_combat() -> void:
    set_process(false)
    set_physics_process(false)
```

### 处理函数用途

| 函数 | 用途 | 频率 |
|------|------|------|
| `_process(delta)` | 视觉、UI、动画 | 每帧，与 FPS 同步 |
| `_physics_process(delta)` | 移动、物理、碰撞 | 固定时间步（通常 60 FPS） |

### 通用性能规则

1. **在 `@onready` 中缓存节点引用**——永远不要在 `_process` 中使用 `get_node()`

2. **使用 `StringName` 进行频繁比较的字符串**:
   ```gdscript
   var anim_name: StringName = &"attack"
   if animation_player.current_animation == anim_name:
       # 比较更快
   ```

3. **避免在热路径中使用 `Array.find()`**——使用 Dictionary 查找代替

4. **为频繁生成/销毁的对象使用对象池**（投射物、粒子）

5. **使用内置 Profiler 和 Monitors 进行分析**——识别 > 16ms 的帧

6. **使用类型化数组**——比无类型数组更快
   ```gdscript
   var enemies: Array[Enemy] = []    # ✅ 类型化，更快
   var enemies = []                   # ❌ 无类型
   ```

### GDScript vs GDExtension 边界

**保留在 GDScript**（不需要 GDExtension）:
- 游戏逻辑
- 状态管理
- UI
- 场景转换

**考虑移动到 GDExtension (C++/Rust)**（性能关键）:
- 重型数学运算
- 寻路
- 程序化生成
- 物理查询

**阈值**: 如果一个函数每帧运行 >1000 次，考虑 GDExtension。

---

## Autoloads 使用规范

### 适度使用 Autoloads

**仅用于真正的全局系统**:

| Autoload | 用途 |
|----------|------|
| `EventBus` | 跨系统通信的全局信号枢纽 |
| `GameManager` | 游戏状态管理（暂停、场景转换） |
| `SaveManager` | 保存/加载系统 |
| `AudioManager` | 音乐和音效管理 |

### Autoload 约束

- Autoloads **不得**持有场景特定节点的引用
- 永远不要将 Autoloads 用作便利函数的垃圾场
- 在 CLAUDE.md 中记录每个 Autoload 的用途

### 类型化 Autoload 访问

```gdscript
# 假设 GameManager 是 Autoload
var game_manager: GameManager = GameManager  # ✅ 类型化访问
```

### Autoload 反模式

```gdscript
# ❌ 避免：上帝类 Autoload
class_name EverythingManager extends Node
# 管理一切：游戏状态、UI、音频、存档、输入...
# 这是一个反模式——拆分为多个专用单例
```

```gdscript
# ❌ 避免：Autoload 引用场景节点
class_name BadGameManager extends Node
var player: Player          # ❌ 场景特定引用
var current_level: Node2D   # ❌ 场景特定引用
```

---

## 常见反模式

### 要避免的代码模式

| 反模式 | 问题 | 正确做法 |
|--------|------|----------|
| 无类型变量 `var x = 10` | 禁用编译器优化 | `var x: int = 10` |
| 深层继承树 | 难以维护，脆弱 | 组合模式 |
| 上帝类 Autoload | 耦合度过高 | 拆分多个专用单例 |
| `get_node()` 在 `_process` | 每帧查找，性能差 | `@onready` 缓存 |
| 编辑器信号连接 | 代码中不可见 | 代码连接 |
| 字典存储结构化数据 | 无类型检查 | 自定义 Resource |
| `yield()` | Godot 3 旧模式 | `await` |
| 在 `_process` 中连接信号 | 每帧连接，内存泄漏 | 在 `_ready` 中连接一次 |

### 具体示例

#### 无类型代码

```gdscript
# ❌ 错误
var player_data = {"health": 100, "speed": 300}

func update():
    player_data["health"] -= 10  # 没有类型检查

# ✅ 正确
class_name PlayerStats extends Resource
@export var max_health: int = 100
@export var move_speed: float = 300.0

var current_health: int

func take_damage(amount: int) -> void:
    current_health = max(0, current_health - amount)
```

#### 深层路径引用

```gdscript
# ❌ 错误
func _process(delta: float) -> void:
    var health_bar = get_node("../../UI/HUD/HealthBar")
    health_bar.value = current_health

# ✅ 正确
@onready var health_bar: ProgressBar = %HealthBar

func _process(delta: float) -> void:
    health_bar.value = current_health
```

#### 信号连接泄漏

```gdscript
# ❌ 错误
func _process(delta: float) -> void:
    if Input.is_action_just_pressed("attack"):
        # 每次按下都连接——内存泄漏！
        animation_player.animation_finished.connect(_on_attack_done)

# ✅ 正确
func _ready() -> void:
    # 连接一次
    animation_player.animation_finished.connect(_on_animation_finished)

func _process(delta: float) -> void:
    if Input.is_action_just_pressed("attack"):
        animation_player.play("attack")
```

---

## 导出变量

### 类型化导出

```gdscript
# ✅ 推荐：带类型和范围的 @export
@export var move_speed: float = 300.0
@export var jump_height: float = 64.0
@export_range(0.0, 1.0, 0.05) var crit_chance: float = 0.1
@export_enum("Sword", "Bow", "Staff") var weapon_type: int
```

### 导出分组

```gdscript
# 使用 @export_group 和 @export_subgroup
@export_group("Combat Stats")
@export var attack_damage: float = 10.0
@export var attack_range: float = 2.0

@export_group("Defense Stats")
@export var max_health: int = 100
@export var defense: int = 5

@export_subgroup("Visuals")
@export var sprite: Texture2D
@export var hit_effect: PackedScene
```

### 导出验证

```gdscript
# 在 _ready 中验证导出值
func _ready() -> void:
    if move_speed <= 0:
        push_warning("move_speed should be positive, got: %f" % move_speed)
        move_speed = 100.0
```

---

## 设计模式

### 状态机

#### 简单状态机（枚举 + match）

```gdscript
class_name SimpleStateMachine extends Node

enum State { IDLE, RUNNING, JUMPING, ATTACKING }
var current_state: State = State.IDLE

func _process(delta: float) -> void:
    match current_state:
        State.IDLE:
            _update_idle(delta)
        State.RUNNING:
            _update_running(delta)
        State.JUMPING:
            _update_jumping(delta)
        State.ATTACKING:
            _update_attacking(delta)

func switch_state(new_state: State) -> void:
    _exit_state(current_state)
    current_state = new_state
    _enter_state(current_state)
```

#### 节点状态机（复杂状态）

每个状态是独立的子节点：

```gdscript
# 状态基类
class_name State extends Node
signal state_completed(next_state: StringName)

func enter() -> void:
    pass

func exit() -> void:
    pass

func update(delta: float) -> void:
    pass
```

```gdscript
# 具体状态
class_name IdleState extends State

func enter() -> void:
    animation_player.play("idle")

func update(delta: float) -> void:
    if Input.get_axis("move_left", "move_right") != 0:
        state_completed.emit(&"running")
```

```gdscript
# 状态机控制器
class_name StateMachine extends Node

var states: Dictionary = {}
var current_state: State = null

func _ready() -> void:
    # 注册所有子状态节点
    for child in get_children():
        if child is State:
            states[child.name] = child
            child.state_completed.connect(_on_state_completed)
    
    switch_state(&"idle")

func switch_state(state_name: StringName) -> void:
    if current_state:
        current_state.exit()
    
    current_state = states.get(state_name)
    if current_state:
        current_state.enter()

func _process(delta: float) -> void:
    if current_state:
        current_state.update(delta)

func _on_state_completed(next_state: StringName) -> void:
    switch_state(next_state)
```

### 命令模式

```gdscript
class_name Command extends RefCounted

func execute() -> void:
    push_error("Command.execute() must be overridden")

func undo() -> void:
    push_error("Command.undo() must be overridden")
```

```gdscript
class_name MoveCommand extends Command

var actor: Node2D
var direction: Vector2
var previous_position: Vector2

func _init(p_actor: Node2D, p_direction: Vector2):
    actor = p_actor
    direction = p_direction

func execute() -> void:
    previous_position = actor.position
    actor.position += direction * 64.0  # 移动一格

func undo() -> void:
    actor.position = previous_position
```

```gdscript
# 命令历史
class_name CommandHistory extends Node

var history: Array[Command] = []
var current_index: int = -1

func execute_command(command: Command) -> void:
    # 清除重做历史
    while history.size() > current_index + 1:
        history.pop_back()
    
    command.execute()
    history.append(command)
    current_index = history.size() - 1

func undo() -> void:
    if current_index >= 0:
        history[current_index].undo()
        current_index -= 1

func redo() -> void:
    if current_index < history.size() - 1:
        current_index += 1
        history[current_index].execute()
```

### 观察者模式（信号）

Godot 的内置信号系统实现了观察者模式：

```gdscript
# 主题（被观察者）
class_name Subject extends Node

signal value_changed(new_value: int, old_value: int)

var _value: int = 0

func set_value(new_value: int) -> void:
    if new_value != _value:
        var old_value = _value
        _value = new_value
        value_changed.emit(_value, old_value)

# 观察者
class_name Observer extends Node

@onready var subject: Subject = $Subject
@onready var label: Label = $Label

func _ready() -> void:
    subject.value_changed.connect(_on_value_changed)

func _on_value_changed(new_value: int, old_value: int) -> void:
    label.text = "Value: %d" % new_value
```

---

## 版本意识

> **CRITICAL**: 训练数据有知识截止点（约 2025 年 5 月）。

### 知识覆盖范围

| 引擎 | 训练数据覆盖 | 注意 |
|------|-------------|------|
| Godot | ~4.3 | 4.3+ 版本可能有新 API |
| Unity | ~2023.x / early 6000.x | 新版本需要验证 |
| Unreal | ~5.3 / early 5.4 | 新版本需要验证 |

### 版本检查清单

在建议引擎 API 代码之前，**必须**:

1. **读取版本文件**:
   ```
   docs/engine-reference/godot/VERSION.md
   ```

2. **检查弃用 API**:
   ```
   docs/engine-reference/godot/deprecated-apis.md
   ```

3. **检查破坏性变更**:
   ```
   docs/engine-reference/godot/breaking-changes.md
   ```

4. **子系统特定文档**:
   ```
   docs/engine-reference/godot/modules/*.md
   ```

### 超出训练数据的 API

如果计划建议的 API:
- 未出现在参考文档中
- 且是在 2025 年 5 月之后引入的

**使用 WebSearch 验证**它在当前版本中是否存在。

### 有疑问时

优先使用参考文件中记录的 API，而非训练数据。

---

## 何时咨询此专家

始终在以下情况下涉及此专家：

- 添加新的 autoloads 或单例
- 为新系统设计场景/节点架构
- 在 GDScript、C# 或 GDExtension 之间选择
- 使用 Godot 的 Control 节点设置输入映射或 UI
- 为任何平台配置导出预设
- 在 Godot 中优化渲染、物理或内存

---

## 协调

- 与 **godot-gdscript-specialist** 合作处理 GDScript 架构、静态类型、信号、协程
- 与 **godot-shader-specialist** 合作处理 Godot 着色语言、视觉着色器、粒子
- 与 **godot-gdextension-specialist** 合作处理 C++/Rust 绑定、原生性能、自定义节点
- 与 **gameplay-programmer** 合作处理游戏框架模式（状态机、能力系统）
- 与 **technical-artist** 合作处理着色器优化和视觉效果
- 与 **performance-analyst** 合作处理 Godot 特定分析
- 与 **devops-engineer** 合作处理导出模板和 Godot 的 CI/CD

---

## 升级到此专家的条件

**不要**让此专家：

- 做出游戏设计决策（建议引擎影响，不决定机制）
- 在没有讨论的情况下覆盖 lead-programmer 架构
- 直接实施功能（委托给子专家或 gameplay-programmer）
- 在没有 technical-director 签字的情况下批准工具/依赖/插件添加
- 管理调度或资源分配（这是 producer 的领域）

---

**文档版本**: 1.0  
**最后更新**: 2026-04-22  
**来源**: Claude Code Game Studios godot-specialist agent
