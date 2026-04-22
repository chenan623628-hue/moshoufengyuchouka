# Godot 4 完全迁移整改方案

> 版本: 1.0 | 日期: 2026-04-22 | 状态: 计划阶段

---

## 一、项目现状分析

### 1.1 当前项目概况

**项目名称**: 魔兽风云 (couka)
**游戏类型**: AutoChess + Roguelite (魔兽争霸风格)
**技术栈**: TypeScript 6 + Vite 8 + Canvas 2D API
**代码量**: 29个 .ts 文件，约 4500 行

### 1.2 当前架构评分

| 维度 | 当前评分 | 满分 | 说明 |
|------|---------|------|------|
| 代码结构 | 7/10 | 10 | 分层清晰，但 Game.ts 过重 |
| 类型安全 | 5/10 | 10 | 大量 `as any`，枚举混用字符串 |
| 可扩展性 | 4/10 | 10 | 技能效果硬编码在 switch-case 中 |
| 性能设计 | 6/10 | 10 | 双重 rAF 循环存在冗余 |
| 测试覆盖 | 0/10 | 10 | 零测试 |
| 数据与逻辑分离 | 6/10 | 10 | 关卡数据设计良好，但技能数据耦合渲染 |

### 1.3 关键问题清单

#### P0 严重问题

1. **技能系统硬编码** (`Battle.ts:380-445`)
   - 所有技能效果塞在一个巨型 switch-case 中
   - 违反开闭原则，无法扩展

2. **Game.ts 上帝类** (500+ 行)
   - 负责：画布初始化 + 鼠标事件 + 拖拽逻辑 + 按钮命中测试 + 阶段切换 + 战斗触发
   - 违反单一职责原则

3. **类型不安全** (`Chess.ts:6`)
   - `race: 'human' as any`
   - 所有 4 个种族数据文件都有这个问题

#### P1 重要问题

4. **双重 requestAnimationFrame 循环**
   - `Game.ts` 有自己的 loop
   - `Battle.ts` 也有独立的 battleLoop
   - deltaTime 各自独立计算

5. **位置坐标系不一致**
   - `Chess.ts` 使用曼哈顿距离
   - `Battle.ts` 使用欧几里得距离

6. **FormationSystem 死代码**
   - `startDrag/endDrag` 方法完全未被调用
   - 实际拖拽逻辑全部在 `Game.ts` 中重复实现

---

## 二、技术栈对比与选择

### 2.1 技术栈对比

| 维度 | 当前 (TypeScript + Canvas) | Godot 4 目标 |
|------|---------------------------|--------------|
| **语言** | TypeScript | GDScript（推荐）或 C# |
| **渲染** | Canvas 2D API | Godot 2D 渲染引擎 |
| **游戏循环** | 自定义 requestAnimationFrame | Godot 内置 `_process()` / `_physics_process()` |
| **事件系统** | 自定义 Signal + EventEmitter | Godot 内置 Signal 系统 |
| **UI 系统** | 自定义 Canvas 渲染 | Godot Control 节点系统 |
| **物理** | 自定义移动逻辑 | Godot 2D 物理引擎 |
| **动画** | 无（手动实现） | AnimationPlayer / Tween |
| **粒子** | 无（或手动实现） | GPUParticles2D |
| **音效** | Web Audio API | AudioStreamPlayer |

### 2.2 语言选择建议

| 语言 | 优势 | 劣势 | 推荐度 |
|------|------|------|--------|
| **GDScript** | Godot 原生、简洁、与引擎深度集成、调试友好 | 需要学习新语言 | ⭐⭐⭐⭐⭐ 推荐 |
| **C#** | 类型安全、性能好、生态丰富 | 设置复杂、需要 .NET 环境、Web 支持有限 | ⭐⭐⭐ 有 C# 经验可选 |
| **TypeScript** | 代码可复用 | 需要 GDExtension 或第三方插件，非原生支持 | ⭐⭐ 不推荐 |

**最终选择**: GDScript

理由：
1. 语法与 Python/TypeScript 相似，学习曲线平缓
2. 与 Godot 引擎深度集成，开发效率最高
3. 现有的 TypeScript 架构设计（信号系统、策略模式）可以直接映射
4. Godot 4 官方推荐语言

---

## 三、Godot 项目架构设计

### 3.1 推荐的项目结构

```
project/
├── project.godot           # Godot 项目配置
├── main.tscn               # 主场景
├──
├── scenes/                 # 场景文件
│   ├── game/
│   │   ├── GameManager.tscn    # 游戏管理器
│   │   └── PhaseController.tscn # 阶段控制器
│   ├── board/
│   │   ├── BattleBoard.tscn     # 战场
│   │   ├── BattleUnit.tscn      # 战斗单位
│   │   └── BenchArea.tscn       # 待命区
│   ├── ui/
│   │   ├── HUD.tscn             # 战斗 HUD
│   │   ├── CardPicker.tscn      # 5选1界面
│   │   └── UnitTooltip.tscn     # 棋子提示
│   └── particles/
│       └── SkillEffect.tscn     # 技能粒子效果
│
├── scripts/                # GDScript 脚本
│   ├── autoload/           # 全局单例（AutoLoad）
│   │   ├── game_state.gd        # 游戏状态
│   │   ├── signal_bus.gd        # 全局信号总线
│   │   └── game_config.gd       # 游戏配置
│   │
│   ├── core/               # 核心系统
│   │   ├── game/
│   │   │   ├── game_manager.gd
│   │   │   └── phase_controller.gd
│   │   ├── systems/
│   │   │   ├── battle_system.gd
│   │   │   ├── draw_system.gd
│   │   │   ├── merge_system.gd
│   │   │   └── skill_executor.gd
│   │   └── input/
│   │       └── input_handler.gd
│   │
│   ├── entities/           # 游戏实体
│   │   ├── units/
│   │   │   ├── battle_unit.gd
│   │   │   ├── player_unit.gd
│   │   │   └── enemy_unit.gd
│   │   └── hero/
│   │       └── hero_state.gd
│   │
│   ├── skills/             # 技能系统
│   │   ├── skill_effect.gd
│   │   ├── skill_registry.gd
│   │   └── effects/
│   │       ├── stun_effect.gd
│   │       ├── poison_effect.gd
│   │       ├── heal_effect.gd
│   │       └── aoe_effect.gd
│   │
│   └── ui/                 # UI 脚本
│       ├── hud.gd
│       ├── card_picker.gd
│       └── unit_tooltip.gd
│
├── resources/              # 资源文件（纯数据）
│   ├── units/              # 棋子数据资源
│   │   ├── human/
│   │   ├── orc/
│   │   ├── nightelf/
│   │   └── undead/
│   ├── skills/             # 技能数据资源
│   ├── equips/             # 装备数据资源
│   └── levels/             # 关卡数据资源
│
└── assets/                 # 美术资源
    ├── sprites/            # 精灵图
    ├── particles/          # 粒子效果
    ├── fonts/              # 字体
    └── audio/              # 音效
```

### 3.2 核心系统映射表

| TypeScript 实现 | Godot 4 实现 | 说明 |
|-----------------|--------------|------|
| `Game.ts`（单例） | `GameManager.gd`（AutoLoad） | Godot 使用 AutoLoad 实现全局单例 |
| `GameLoop.ts` | `_process(delta)` / `_physics_process(delta)` | Godot 内置游戏循环 |
| `Signal.ts` | Godot 内置 `signal` | Godot 信号系统更强大 |
| `State.ts` | `GameState.gd`（AutoLoad）+ `@export` | 使用 Resource 系统管理数据 |
| `BattleSystem.ts` | `BattleSystem.gd`（Node） | 作为场景节点组织 |
| `SkillRegistry.ts` | `SkillRegistry.gd`（AutoLoad） | 技能注册表 |
| `UIRenderer.ts` | Control 节点 + Theme | Godot UI 系统 |
| `InputHandler.ts` | `_input()` / `_gui_input()` | Godot 输入系统 |

---

## 四、详细迁移计划

### 阶段一：项目评估与准备（1-2 天）

#### 任务清单

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M1-01 | 安装 Godot 4.6.2 | 0.5h | 无 | P0 |
| M1-02 | 学习 GDScript 基础 | 4h | M1-01 | P0 |
| M1-03 | 分析当前项目所有模块 | 2h | 无 | P0 |
| M1-04 | 导出当前项目数据结构 | 1h | M1-03 | P1 |
| M1-05 | 创建 Godot 项目脚手架 | 1h | M1-01 | P0 |

#### 交付物

- [ ] Godot 4.6.2 安装完成
- [ ] 当前项目模块分析文档
- [ ] 数据结构导出文件（JSON 格式）
- [ ] 基础 Godot 项目结构

---

### 阶段二：Godot 架构设计（2-3 天）

#### 任务清单

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M2-01 | 设计 AutoLoad 单例结构 | 1h | M1-05 | P0 |
| M2-02 | 实现 SignalBus 信号总线 | 2h | M2-01 | P0 |
| M2-03 | 设计 Resource 数据结构 | 2h | M1-04 | P0 |
| M2-04 | 实现 UnitResource 棋子资源 | 2h | M2-03 | P0 |
| M2-05 | 实现 SkillResource 技能资源 | 2h | M2-03 | P0 |
| M2-06 | 设计场景树结构 | 1h | M2-01 | P1 |
| M2-07 | 创建主场景 main.tscn | 1h | M2-06 | P1 |

#### 核心代码示例

##### SignalBus 信号总线

```gdscript
# scripts/autoload/signal_bus.gd
extends Node

# 游戏状态信号
signal gold_changed(amount: int, delta: int)
signal hp_changed(current: int, max: int)
signal level_up(new_level: int, old_level: int)
signal phase_changed(from_phase: int, to_phase: int)

# 战斗信号
signal battle_start()
signal battle_end(victory: bool)
signal unit_died(unit: Node, killer: Node)
signal unit_attacked(source: Node, target: Node, damage: int)
signal skill_triggered(skill_id: String, unit: Node, target: Node)

# UI 信号
signal relic_chosen(relic_id: String)
signal unit_sold(unit_id: String)
```

##### UnitResource 棋子资源

```gdscript
# scripts/resources/unit_resource.gd
class_name UnitResource
extends Resource

@export var id: StringName
@export var name: String
@export var race: StringName  # "human", "orc", "nightelf", "undead"
@export var star: int  # 1-4
@export var job: StringName  # "tank", "melee", "ranged", "support", "flying"

# 基础属性
@export var base_hp: int
@export var base_attack: int
@export var base_defense: int
@export var base_attack_speed: float
@export var attack_range: int
@export var move_speed: float

# 技能
@export var skill_ids: Array[StringName]
@export var skill_unlock: Dictionary  # {level: skill_id}
```

##### GameState 游戏状态

```gdscript
# scripts/autoload/game_state.gd
extends Node

class_name HeroState
var gold: int = 10
var level: int = 1
var exp: int = 0
var max_hp: int = 3
var current_hp: int = 3
var board: Array[Node] = []
var bench: Array[Node] = []
var buffs: Array[Dictionary] = []

class_name GameState
var hero: HeroState
var current_level: int = 1
var phase: int = 0
var battle_speed: float = 1.0
var relics: Array[Dictionary] = []
var relic_candidates: Array[Dictionary] = []

func _init():
    hero = HeroState.new()
```

#### 交付物

- [ ] SignalBus.gd 信号总线
- [ ] GameState.gd 游戏状态
- [ ] UnitResource.gd 棋子资源
- [ ] SkillResource.gd 技能资源
- [ ] LevelResource.gd 关卡资源
- [ ] EquipResource.gd 装备资源
- [ ] main.tscn 主场景

---

### 阶段三：核心系统迁移（5-7 天）

#### 第一周：基础架构搭建

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M3-01 | 实现 PhaseController 阶段控制器 | 2h | M2-02 | P0 |
| M3-02 | 实现 GameManager 游戏管理器 | 3h | M3-01 | P0 |
| M3-03 | 实现 InputHandler 输入处理器 | 2h | M2-02 | P1 |
| M3-04 | 设计技能系统架构 | 1h | M2-05 | P0 |
| M3-05 | 实现 SkillEffect 基类 | 1h | M3-04 | P0 |
| M3-06 | 实现 SkillRegistry 技能注册表 | 2h | M3-05 | P0 |
| M3-07 | 迁移所有技能效果（10+个） | 4h | M3-06 | P0 |

##### PhaseController 阶段控制器

```gdscript
# scripts/core/game/phase_controller.gd
class_name PhaseController
extends Node

enum GamePhase {
    MENU = 0,
    PREPARING = 1,
    CHOOSING = 2,
    BATTLE = 3,
    CHOOSING_RELIC = 4,
    EVENT = 5,
    GAME_OVER = 6
}

var current_phase: GamePhase = GamePhase.MENU

signal phase_enter(phase: GamePhase)
signal phase_exit(phase: GamePhase)

func switch_to(new_phase: GamePhase) -> void:
    var old_phase = current_phase
    phase_exit.emit(old_phase)
    current_phase = new_phase
    phase_enter.emit(new_phase)
    SignalBus.phase_changed.emit(int(old_phase), int(new_phase))
```

##### SkillEffect 技能效果基类

```gdscript
# scripts/skills/skill_effect.gd
class_name SkillEffect
extends RefCounted

var id: StringName

func _init(skill_id: StringName):
    id = skill_id

func execute(context: SkillContext) -> void:
    push_error("SkillEffect.execute() must be overridden")

func can_trigger(context: SkillContext) -> bool:
    return true
```

##### SkillContext 技能上下文

```gdscript
# scripts/skills/skill_context.gd
class_name SkillContext
extends RefCounted

var source: Node  # BattleUnit
var target: Node  # BattleUnit
var all_units: Array[Node]
var level: int

func _init(p_source: Node, p_target: Node, p_all_units: Array[Node], p_level: int):
    source = p_source
    target = p_target
    all_units = p_all_units
    level = p_level
```

##### StunEffect 眩晕效果

```gdscript
# scripts/skills/effects/stun_effect.gd
class_name StunEffect
extends SkillEffect

func _init():
    super("stun")

func execute(context: SkillContext) -> void:
    var duration: float = 1.0 + context.level * 0.2
    var buff := {
        id = "stun",
        name = "眩晕",
        source = id,
        duration = duration,
        effects = { attack_speed = -1.0 }
    }
    context.target.call("add_buff", buff)
```

#### 第二周：战斗系统迁移

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M3-08 | 设计 BattleUnit 战斗单位 | 1h | M2-04 | P0 |
| M3-09 | 实现 BattleUnit 基础类 | 3h | M3-08 | P0 |
| M3-10 | 实现 PlayerUnit 玩家单位 | 2h | M3-09 | P0 |
| M3-11 | 实现 EnemyUnit 敌人单位 | 2h | M3-09 | P0 |
| M3-12 | 设计 BattleSystem 战斗系统 | 1h | M3-01 | P0 |
| M3-13 | 实现 BattleSystem 核心逻辑 | 6h | M3-12 | P0 |
| M3-14 | 实现 AI 目标选择逻辑 | 3h | M3-13 | P0 |
| M3-15 | 实现技能触发逻辑 | 3h | M3-07, M3-13 | P0 |
| M3-16 | 实现战斗结算逻辑 | 2h | M3-13 | P0 |

##### BattleUnit 战斗单位

```gdscript
# scripts/entities/units/battle_unit.gd
class_name BattleUnit
extends CharacterBody2D

var unit_resource: UnitResource
var team: String  # "player" or "enemy"
var current_stats: Dictionary
var buffs: Array[Dictionary] = []
var is_dead: bool = false
var attack_cooldown: float = 0.0
var target: BattleUnit = null

# 信号
signal died(killer: BattleUnit)
signal attacked(target: BattleUnit, damage: int)
signal skill_triggered(skill_id: StringName, target: BattleUnit)

func _init(resource: UnitResource, unit_team: String):
    unit_resource = resource
    team = unit_team
    current_stats = {
        hp = resource.base_hp,
        max_hp = resource.base_hp,
        attack = resource.base_attack,
        defense = resource.base_defense,
        attack_speed = resource.base_attack_speed
    }

func _process(delta: float) -> void:
    if is_dead:
        return
    
    update_buffs(delta)
    attack_cooldown = max(0.0, attack_cooldown - delta)

func update_buffs(delta: float) -> void:
    for i in range(buffs.size() - 1, -1, -1):
        var buff = buffs[i]
        buff.duration -= delta
        if buff.duration <= 0:
            buffs.remove_at(i)

func add_buff(buff: Dictionary) -> void:
    buffs.append(buff)

func get_effective_stats() -> Dictionary:
    var stats := current_stats.duplicate()
    for buff in buffs:
        if buff.effects.has("attack_speed"):
            stats.attack_speed += buff.effects.attack_speed
    return stats

func can_attack(target: BattleUnit) -> bool:
    var dist = position.distance_to(target.position)
    var range = unit_resource.attack_range * 60.0  # 假设格子60px
    return dist <= range

func attack(target: BattleUnit) -> int:
    var stats = get_effective_stats()
    var damage = calculate_damage(stats.attack, target.current_stats.defense)
    target.take_damage(damage)
    attacked.emit(target, damage)
    return damage

func take_damage(amount: int) -> void:
    current_stats.hp -= amount
    if current_stats.hp <= 0:
        current_stats.hp = 0
        is_dead = true
        died.emit(null)

func calculate_damage(attack: int, defense: int) -> int:
    var reduction = float(defense) / (defense + 100.0)
    var damage = attack * (1.0 - reduction)
    return max(1, int(floor(damage)))
```

##### BattleSystem 战斗系统

```gdscript
# scripts/core/systems/battle_system.gd
class_name BattleSystem
extends Node

enum BattleState {
    IDLE = 0,
    PREPARING = 1,
    FIGHTING = 2,
    ENDING = 3
}

var game_state: GameState
var player_units: Array[BattleUnit] = []
var enemy_units: Array[BattleUnit] = []
var battle_state: BattleState = BattleState.IDLE
var battle_time: float = 0.0
var max_battle_time: float = 30.0

signal battle_completed(victory: bool)

func _init(state: GameState):
    game_state = state

func start_battle() -> void:
    if game_state.hero.board.is_empty():
        push_warning("No units on board")
        return
    
    spawn_enemies()
    spawn_player_units()
    
    battle_state = BattleState.PREPARING
    battle_time = 0.0
    SignalBus.battle_start.emit()
    
    await countdown()
    
    battle_state = BattleState.FIGHTING
    set_process(true)

func countdown() -> void:
    for i in range(3, 0, -1):
        SignalBus.battle_round.emit({ round = i, type = "countdown" })
        await get_tree().create_timer(0.8).timeout

func _process(delta: float) -> void:
    if battle_state != BattleState.FIGHTING:
        return
    
    var speed_dt = delta * game_state.battle_speed
    battle_time += speed_dt
    
    if battle_time >= max_battle_time:
        end_battle(false)
        return
    
    update_units(speed_dt)
    check_battle_end()

func update_units(dt: float) -> void:
    var all_units := player_units + enemy_units
    
    for unit in all_units:
        if unit.is_dead:
            continue
        
        var job = unit.unit_resource.job
        
        if job == "support":
            update_support(unit, dt)
            continue
        
        var targets: Array[BattleUnit]
        if unit.team == "player":
            targets = enemy_units.filter(func(u): return not u.is_dead)
        else:
            targets = player_units.filter(func(u): return not u.is_dead)
        
        if targets.is_empty():
            continue
        
        var target = find_target(unit, targets)
        if not target:
            continue
        
        if unit.can_attack(target):
            if unit.attack_cooldown <= 0:
                perform_attack(unit, target)
        else:
            var dir = unit.position.direction_to(target.position)
            unit.velocity = dir * unit.unit_resource.move_speed
            unit.move_and_slide()

func update_support(unit: BattleUnit, dt: float) -> void:
    var allies: Array[BattleUnit]
    var enemies: Array[BattleUnit]
    
    if unit.team == "player":
        allies = player_units
        enemies = enemy_units
    else:
        allies = enemy_units
        enemies = player_units
    
    var injured_allies = allies.filter(func(a):
        return not a.is_dead and a.current_stats.hp < a.current_stats.max_hp * 0.7
    )
    
    if not injured_allies.is_empty() and unit.attack_cooldown <= 0:
        injured_allies.sort_custom(func(a, b):
            var hp_a = float(a.current_stats.hp) / a.current_stats.max_hp
            var hp_b = float(b.current_stats.hp) / b.current_stats.max_hp
            return hp_a < hp_b
        )
        
        var heal_target = injured_allies[0]
        var heal_amount = unit.heal_target(heal_target)
        var stats = unit.get_effective_stats()
        unit.attack_cooldown = 1.0 / stats.attack_speed
        return
    
    var alive_enemies = enemies.filter(func(e): return not e.is_dead)
    if alive_enemies.is_empty():
        return
    
    var target = find_nearest_target(unit, alive_enemies)
    if not target:
        return
    
    if unit.can_attack(target) and unit.attack_cooldown <= 0:
        perform_attack(unit, target)
    else:
        var dir = unit.position.direction_to(target.position)
        unit.velocity = dir * unit.unit_resource.move_speed
        unit.move_and_slide()

func find_target(unit: BattleUnit, targets: Array[BattleUnit]) -> BattleUnit:
    var job = unit.unit_resource.job
    
    if job == "tank":
        return find_front_target(unit, targets)
    elif job == "ranged" or job == "flying":
        return find_ranged_target(unit, targets)
    else:
        return find_nearest_target(unit, targets)

func find_front_target(unit: BattleUnit, targets: Array[BattleUnit]) -> BattleUnit:
    if targets.is_empty():
        return null
    
    var sorted := targets.duplicate()
    sorted.sort_custom(func(a, b):
        if unit.team == "player":
            return a.position.y > b.position.y
        else:
            return a.position.y < b.position.y
    )
    return sorted[0]

func find_ranged_target(unit: BattleUnit, targets: Array[BattleUnit]) -> BattleUnit:
    var targets_in_range = targets.filter(func(t): return unit.can_attack(t))
    
    if not targets_in_range.is_empty():
        return find_nearest_target(unit, targets_in_range)
    
    return find_nearest_target(unit, targets)

func find_nearest_target(unit: BattleUnit, targets: Array[BattleUnit]) -> BattleUnit:
    if targets.is_empty():
        return null
    
    var nearest = targets[0]
    var min_dist = unit.position.distance_to(nearest.position)
    
    for target in targets:
        var dist = unit.position.distance_to(target.position)
        if dist < min_dist:
            min_dist = dist
            nearest = target
    
    return nearest

func perform_attack(attacker: BattleUnit, target: BattleUnit) -> void:
    var stats = attacker.get_effective_stats()
    attacker.attack_cooldown = 1.0 / stats.attack_speed
    
    var damage = attacker.attack(target)
    
    trigger_skills(attacker, target, "onAttack")
    trigger_passive_skills(attacker)
    
    if target.is_dead:
        trigger_skills(target, attacker, "onDead")
        trigger_skills(attacker, target, "onKill")
    
    SignalBus.unit_attacked.emit(attacker, target, damage)

func trigger_skills(attacker: BattleUnit, target: BattleUnit, event_type: String) -> void:
    for skill_id in attacker.unit_resource.skill_ids:
        var skill = get_skill_data(skill_id)
        if not skill or skill.type != "trigger":
            continue
        if skill.trigger.event != event_type:
            continue
        
        if skill.trigger.has("chance") and randf() > skill.trigger.chance:
            continue
        
        var context = SkillContext.new(
            attacker,
            target,
            player_units + enemy_units,
            attacker.unit_resource.star
        )
        
        var executed = SkillRegistry.execute(skill_id, context)
        
        if executed:
            SignalBus.skill_triggered.emit(skill_id, attacker, target)

func trigger_passive_skills(unit: BattleUnit) -> void:
    var stats = unit.get_effective_stats()
    if stats.hp >= stats.max_hp * 0.5:
        return
    
    for buff in unit.buffs:
        if buff.id == "frenzy":
            return
    
    var frenzy_skill_id: StringName
    for skill_id in unit.unit_resource.skill_ids:
        if skill_id == "skill_frenzy" or skill_id == "skill_frenzied":
            frenzy_skill_id = skill_id
            break
    
    if frenzy_skill_id:
        var context = SkillContext.new(unit, unit, player_units + enemy_units, unit.unit_resource.star)
        SkillRegistry.execute(frenzy_skill_id, context)

func spawn_enemies() -> void:
    # 实现敌人生成逻辑
    pass

func spawn_player_units() -> void:
    # 实现玩家单位生成逻辑
    pass

func check_battle_end() -> void:
    var player_alive = player_units.filter(func(u): return not u.is_dead).size()
    var enemy_alive = enemy_units.filter(func(u): return not u.is_dead).size()
    
    if player_alive == 0:
        end_battle(false)
    elif enemy_alive == 0:
        end_battle(true)

func end_battle(victory: bool) -> void:
    battle_state = BattleState.ENDING
    set_process(false)
    
    if victory:
        settle_rewards()
        SignalBus.level_complete.emit({ level = game_state.current_level })
        game_state.current_level += 1
    else:
        game_state.hero.current_hp -= 1
        SignalBus.level_failed.emit({ level = game_state.current_level })
    
    await get_tree().create_timer(1.5).timeout
    
    if game_state.hero.current_hp > 0:
        game_state.phase = int(PhaseController.GamePhase.PREPARING)
    else:
        game_state.phase = int(PhaseController.GamePhase.GAME_OVER)
    
    battle_state = BattleState.IDLE
    battle_completed.emit(victory)
    SignalBus.battle_end.emit(victory)

func settle_rewards() -> void:
    var config = get_level_config(game_state.current_level)
    var gold = int(floor(
        config.rewards.gold.min + randf() * (config.rewards.gold.max - config.rewards.gold.min)
    ))
    game_state.modify_gold(gold)
    game_state.hero.exp += config.rewards.exp
    
    var exp_needed = game_state.hero.level * 100
    if game_state.hero.exp >= exp_needed:
        game_state.hero.exp -= exp_needed
        game_state.hero.level += 1
        game_state.hero.max_hp += 2
        game_state.hero.current_hp = game_state.hero.max_hp
        SignalBus.level_up.emit(game_state.hero.level, game_state.hero.level - 1)
```

#### 第三周：系统完善

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M3-17 | 实现 DrawSystem 抽卡系统 | 3h | M2-04 | P0 |
| M3-18 | 实现 MergeSystem 合成系统 | 2h | M3-17 | P0 |
| M3-19 | 实现 FormationSystem 布阵系统 | 3h | M2-02 | P0 |
| M3-20 | 实现 TowerSystem 爬塔系统 | 2h | M3-01 | P1 |
| M3-21 | 整合所有系统到 GameManager | 2h | M3-02, M3-17~20 | P0 |

---

### 阶段四：UI 与视觉效果迁移（3-5 天）

#### UI 系统重构

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M4-01 | 设计 UI 主题 Theme | 2h | M2-07 | P1 |
| M4-02 | 实现 HUD 战斗界面 | 4h | M4-01, M2-02 | P0 |
| M4-03 | 实现 CardPicker 5选1界面 | 3h | M4-01, M3-17 | P0 |
| M4-04 | 实现 UnitTooltip 棋子提示 | 2h | M4-01 | P1 |
| M4-05 | 实现主菜单界面 | 2h | M4-01 | P1 |
| M4-06 | 实现游戏结束界面 | 1h | M4-01 | P1 |

#### 视觉效果增强

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M4-07 | 实现技能粒子效果 | 3h | M3-07 | P1 |
| M4-08 | 实现伤害飘字 FCT | 2h | M3-13 | P1 |
| M4-09 | 实现血条动态效果 | 1h | M4-02 | P1 |
| M4-10 | 实现屏幕震动效果 | 1h | M3-13 | P1 |
| M4-11 | 实现 Boss 入场动画 | 2h | M4-02 | P2 |

##### HUD 界面示例

```gdscript
# scripts/ui/hud.gd
class_name HUD
extends CanvasLayer

@onready var gold_label: Label = $TopBar/GoldLabel
@onready var hp_label: Label = $TopBar/HpLabel
@onready var level_label: Label = $TopBar/LevelLabel
@onready var battle_log: RichTextLabel = $BattleLog

func _ready() -> void:
    SignalBus.gold_changed.connect(_on_gold_changed)
    SignalBus.hp_changed.connect(_on_hp_changed)
    SignalBus.level_up.connect(_on_level_up)
    SignalBus.unit_attacked.connect(_on_unit_attacked)

func _on_gold_changed(amount: int, delta: int) -> void:
    gold_label.text = "金币: %d" % amount
    if delta > 0:
        show_floating_text("+%d" % delta, gold_label.global_position, Color.GREEN)

func _on_hp_changed(current: int, max_hp: int) -> void:
    hp_label.text = "生命: %d/%d" % [current, max_hp]

func _on_level_up(new_level: int, old_level: int) -> void:
    level_label.text = "等级: %d" % new_level
    show_floating_text("升级!", level_label.global_position, Color.YELLOW)

func _on_unit_attacked(source: Node, target: Node, damage: int) -> void:
    add_battle_log("%s 攻击 %s，造成 %d 伤害" % [source.name, target.name, damage])

func add_battle_log(message: String) -> void:
    battle_log.append_text(message + "\n")
    battle_log.scroll_to_line(battle_log.get_line_count() - 1)

func show_floating_text(text: String, position: Vector2, color: Color) -> void:
    # 实现飘字效果
    pass
```

---

### 阶段五：测试与优化（2-3 天）

#### 功能测试

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M5-01 | 核心玩法测试：抽卡 | 0.5h | M3-17 | P0 |
| M5-02 | 核心玩法测试：合成 | 0.5h | M3-18 | P0 |
| M5-03 | 核心玩法测试：布阵 | 0.5h | M3-19 | P0 |
| M5-04 | 核心玩法测试：战斗 | 1h | M3-16 | P0 |
| M5-05 | 边缘情况测试：棋子死亡 | 0.5h | M3-09 | P1 |
| M5-06 | 边缘情况测试：战斗超时 | 0.5h | M3-13 | P1 |
| M5-07 | 边缘情况测试：Boss战 | 0.5h | M3-13 | P1 |

#### 性能优化

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M5-08 | 节点数量优化 | 1h | M4-11 | P1 |
| M5-09 | 信号连接检查 | 0.5h | M2-02 | P1 |
| M5-10 | 资源加载优化 | 1h | M2-03 | P1 |
| M5-11 | 物理更新优化 | 0.5h | M3-09 | P1 |

---

### 阶段六：发布准备（1-2 天）

| 任务 ID | 任务描述 | 预计工时 | 依赖 | 优先级 |
|---------|---------|----------|------|--------|
| M6-01 | 实现存档系统 | 2h | M2-01 | P0 |
| M6-02 | Web 平台导出测试 | 1h | M5-07 | P0 |
| M6-03 | Windows 平台导出测试 | 1h | M5-07 | P1 |
| M6-04 | 项目图标与启动画面 | 1h | 无 | P2 |

##### 存档系统示例

```gdscript
# scripts/autoload/save_system.gd
class_name SaveSystem
extends Node

const SAVE_PATH = "user://savegame.cfg"

func save_game(state: GameState) -> bool:
    var config = ConfigFile.new()
    
    config.set_value("game", "gold", state.hero.gold)
    config.set_value("game", "level", state.current_level)
    config.set_value("game", "hero_hp", state.hero.current_hp)
    config.set_value("game", "hero_max_hp", state.hero.max_hp)
    config.set_value("game", "hero_level", state.hero.level)
    config.set_value("game", "hero_exp", state.hero.exp)
    
    var err = config.save(SAVE_PATH)
    return err == OK

func load_game(state: GameState) -> bool:
    var config = ConfigFile.new()
    var err = config.load(SAVE_PATH)
    if err != OK:
        return false
    
    state.hero.gold = config.get_value("game", "gold", 10)
    state.current_level = config.get_value("game", "level", 1)
    state.hero.current_hp = config.get_value("game", "hero_hp", 3)
    state.hero.max_hp = config.get_value("game", "hero_max_hp", 3)
    state.hero.level = config.get_value("game", "hero_level", 1)
    state.hero.exp = config.get_value("game", "hero_exp", 0)
    
    return true

func has_save() -> bool:
    return FileAccess.file_exists(SAVE_PATH)

func delete_save() -> void:
    if FileAccess.file_exists(SAVE_PATH):
        DirAccess.remove_absolute(SAVE_PATH)
```

---

## 五、工作量总览

### 5.1 时间估算

| 阶段 | 任务描述 | 预计工时 | 最短 | 最长 |
|------|---------|----------|------|------|
| 阶段一 | 项目评估与准备 | 1-2 天 | 8h | 16h |
| 阶段二 | Godot 架构设计 | 2-3 天 | 16h | 24h |
| 阶段三 | 核心系统迁移 | 5-7 天 | 40h | 56h |
| 阶段四 | UI 与视觉效果 | 3-5 天 | 24h | 40h |
| 阶段五 | 测试与优化 | 2-3 天 | 16h | 24h |
| 阶段六 | 发布准备 | 1-2 天 | 8h | 16h |
| **总计** | | **14-22 天** | **112h** | **176h** |

### 5.2 里程碑计划

| 里程碑 | 时间节点 | 交付物 |
|--------|----------|--------|
| M1 | 第 2 天末 | Godot 项目框架 + 核心资源定义 |
| M2 | 第 5 天末 | 信号系统 + 技能系统 + 阶段控制器 |
| M3 | 第 12 天末 | 战斗系统 + 抽卡合成 + 布阵系统 |
| M4 | 第 17 天末 | UI 系统 + 视觉效果 |
| M5 | 第 20 天末 | 测试通过 + 性能优化 |
| M6 | 第 22 天末 | 可发布版本 |

---

## 六、风险与应对策略

### 6.1 技术风险

| 风险项 | 影响等级 | 应对策略 |
|--------|----------|----------|
| GDScript 学习曲线 | 中 | 先迁移核心逻辑，边做边学；参考官方文档 |
| 现有 TypeScript 代码复用 | 高 | 架构设计可复用，但代码需要重写；优先迁移数据结构 |
| Godot 物理与自定义移动差异 | 中 | 使用 CharacterBody2D 的 move_and_slide，或手动控制 position |
| Canvas 渲染到 Control 节点差异 | 中 | 重新设计 UI，使用 Godot 的 Control 节点系统 |

### 6.2 进度风险

| 风险项 | 影响等级 | 应对策略 |
|--------|----------|----------|
| 战斗系统复杂度超预期 | 高 | 分阶段实现：先基础攻击，再技能，再 AI |
| UI 设计迭代 | 中 | 先实现功能，再美化；使用占位资源 |
| 性能问题 | 低 | 定期性能分析；使用 Godot 的 Profiler |

### 6.3 缓解措施

1. **增量迁移策略**：不追求一次性完全重写，而是分模块迁移
2. **并行开发**：TypeScript 版本继续维护，Godot 版本并行开发
3. **原型验证**：先做最小可玩原型（MVP），验证技术可行性
4. **代码审查**：每个模块完成后进行审查，确保质量

---

## 七、验收标准

### 7.1 功能验收

| 功能点 | 验收标准 |
|--------|----------|
| 抽卡系统 | 可消耗金币抽卡，获得随机棋子 |
| 合成系统 | 3个相同1星合成2星，3个相同2星合成3星 |
| 布阵系统 | 棋子可拖拽到棋盘，从棋盘移除 |
| 战斗系统 | 单位自动移动、攻击、释放技能 |
| 技能系统 | 所有技能效果正常触发 |
| 存档系统 | 游戏状态可保存和加载 |

### 7.2 性能验收

| 指标 | 验收标准 |
|------|----------|
| FPS | 稳定 60 FPS |
| 内存占用 | < 500 MB |
| 启动时间 | < 3 秒 |
| 加载时间 | < 1 秒 |

### 7.3 平台验收

| 平台 | 验收标准 |
|------|----------|
| Web | Chrome/Firefox/Edge 正常运行 |
| Windows | Win10/Win11 正常运行 |

---

## 八、后续优化建议

### 8.1 短期优化（1-2 周）

1. **音效系统**：使用 AudioStreamPlayer 添加基础音效
2. **粒子效果**：技能释放时添加视觉效果
3. **动画系统**：使用 AnimationPlayer 添加单位入场、攻击动画
4. **种族羁绊**：凑够同族棋子激活种族 BUFF

### 8.2 中期优化（1 个月）

1. **网络对战**：添加多人对战功能
2. **更多英雄**：扩展英雄池和技能
3. **装备系统**：棋子可装备物品
4. **天赋系统**：玩家天赋树

### 8.3 长期优化（2-3 个月）

1. **3D 化**：考虑升级到 Godot 3D
2. **移动端适配**：触摸操作优化
3. **社区功能**：排行榜、分享功能
4. **持续更新**：新英雄、新技能、新模式

---

## 附录

### 附录 A：Godot 4 资源下载

- **官方下载**: https://godotengine.org/download
- **版本选择**: Godot 4.6.2 .NET 版本（如果需要 C#）或标准版
- **安装说明**: 解压即可使用，无需安装

### 附录 B：学习资源

- **Godot 官方文档**: https://docs.godotengine.org/
- **GDScript 入门**: https://docs.godotengine.org/en/stable/tutorials/scripting/gdscript/index.html
- **Godot 教程**: https://www.youtube.com/results?search_query=godot+4+tutorial
- **游戏开发模式**: https://gameprogrammingpatterns.com/

### 附录 C：数据迁移脚本（TypeScript 导出）

```typescript
// export_data.ts - 从现有项目导出数据为 JSON

import { humanUnits } from './src/data/units/human';
import { orcUnits } from './src/data/units/orc';
import { nightelfUnits } from './src/data/units/nightelf';
import { undeadUnits } from './src/data/units/undead';
import * as fs from 'fs';

interface ExportUnit {
    id: string;
    name: string;
    race: string;
    star: number;
    job: string;
    baseHp: number;
    baseAttack: number;
    baseDefense: number;
    baseAttackSpeed: number;
    attackRange: number;
    moveSpeed: number;
    skills: string[];
}

function exportUnits(): void {
    const allUnits = [
        ...humanUnits,
        ...orcUnits,
        ...nightelfUnits,
        ...undeadUnits
    ];

    const exported: ExportUnit[] = allUnits.map(unit => ({
        id: unit.id,
        name: unit.name,
        race: unit.race,
        star: unit.star,
        job: unit.job,
        baseHp: unit.stats.hp,
        baseAttack: unit.stats.attack,
        baseDefense: unit.stats.defense,
        baseAttackSpeed: unit.stats.attackSpeed,
        attackRange: unit.stats.range,
        moveSpeed: unit.stats.moveSpeed,
        skills: unit.skills
    }));

    fs.writeFileSync('exported_units.json', JSON.stringify(exported, null, 2));
    console.log(`Exported ${exported.length} units to exported_units.json`);
}

exportUnits();
```

### 附录 D：Godot 导入脚本（GDScript）

```gdscript
# import_data.gd - 从 JSON 导入数据到 Godot

extends Node

func import_units_from_json(json_path: String) -> Array[UnitResource]:
    var file = FileAccess.open(json_path, FileAccess.READ)
    if not file:
        push_error("Cannot open file: " + json_path)
        return []
    
    var json_text = file.get_as_text()
    file.close()
    
    var json = JSON.new()
    var parse_result = json.parse(json_text)
    if parse_result != OK:
        push_error("JSON parse error: " + json.get_error_message())
        return []
    
    var data = json.get_data()
    var units: Array[UnitResource] = []
    
    for unit_data in data:
        var unit = UnitResource.new()
        unit.id = StringName(unit_data.id)
        unit.name = unit_data.name
        unit.race = StringName(unit_data.race)
        unit.star = unit_data.star
        unit.job = StringName(unit_data.job)
        unit.base_hp = unit_data.baseHp
        unit.base_attack = unit_data.baseAttack
        unit.base_defense = unit_data.baseDefense
        unit.base_attack_speed = unit_data.baseAttackSpeed
        unit.attack_range = unit_data.attackRange
        unit.move_speed = unit_data.moveSpeed
        
        var skill_ids: Array[StringName]
        for skill_id in unit_data.skills:
            skill_ids.append(StringName(skill_id))
        unit.skill_ids = skill_ids
        
        units.append(unit)
        
        # 保存为 .tres 文件
        ResourceSaver.save(unit, "res://resources/units/%s/%s.tres" % [unit_data.race, unit_data.id])
    
    return units
```

---

**文档版本**: 1.0  
**最后更新**: 2026-04-22  
**状态**: 待执行
