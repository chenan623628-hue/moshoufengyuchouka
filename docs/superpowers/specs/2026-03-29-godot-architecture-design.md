# 魔兽风云 × Godot 架构改造设计文档

> 版本: 1.0 | 日期: 2026-03-29 | 作者: 资深开发工程师

---

## 一、现状深度分析

### 1.1 项目概况

**魔兽风云（couka）** 是一款 TypeScript + Canvas 实现的棋子肉鸽游戏，游戏类型为 AutoChess + Roguelite，魔兽争霸风格。

**技术栈**：TypeScript 6 + Vite 8 + Canvas 2D API（无外部游戏框架）

**当前代码量**：29个 .ts 文件，约 ~4500 行

---

### 1.2 架构现状评分

| 维度 | 当前评分 | 满分 | 说明 |
|------|---------|------|------|
| 代码结构 | 7/10 | 10 | 分层清晰，但 Game.ts 过重（500+ 行） |
| 类型安全 | 5/10 | 10 | 大量 `as any`，枚举混用字符串 |
| 可扩展性 | 4/10 | 10 | 技能效果硬编码在 switch-case 中 |
| 性能设计 | 6/10 | 10 | 双重 rAF 循环存在冗余 |
| 测试覆盖 | 0/10 | 10 | 零测试 |
| 数据与逻辑分离 | 6/10 | 10 | 关卡数据设计良好，但技能数据耦合渲染 |

---

### 1.3 关键问题清单（P0-P2）

#### P0 严重问题

**问题1：技能系统硬编码（Battle.ts L380-445）**
```typescript
// ❌ 当前：所有技能效果塞在一个巨型 switch-case 中
switch (skillId) {
  case 'skill_shield_bash':
    target.addBuff({ id: 'stun', ... });
    break;
  case 'skill_poison_arrow':
    target.addBuff({ id: 'poison', ... });
    break;
  // ... 继续无限扩展...
}
```
**影响**：每增加一个技能，就要修改 `Battle.ts`，违反开闭原则，无法扩展

**问题2：Game.ts 上帝类（500+ 行）**
- 负责：画布初始化 + 鼠标事件 + 拖拽逻辑 + 按钮命中测试 + 阶段切换 + 战斗触发
- 所有逻辑耦合在一个类中，违反单一职责原则

**问题3：类型不安全（Chess.ts L6）**
```typescript
// ❌ 当前 - 转义为 any 掩盖了类型问题
race: 'human' as any,
```
所有 4 个种族数据文件都有这个问题，意味着类型系统根本无法保护 race 字段。

#### P1 重要问题

**问题4：双重 requestAnimationFrame 循环**
```typescript
// Game.ts 有自己的 loop
private loop = (): void => { ... requestAnimationFrame(this.loop) }

// Battle.ts 也有独立的 battleLoop
private battleLoop = (): void => { ... requestAnimationFrame(this.battleLoop) }
```
两个循环互相独立，update 逻辑被分散，deltaTime 各自独立计算

**问题5：位置坐标系不一致**
```typescript
// Chess.ts - 使用曼哈顿距离
export function getDistance(a, b): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); // 曼哈顿距离
}

// Battle.ts - 使用欧几里得距离
private euclideanDist(a, b): number {
  return Math.sqrt(dx * dx + dy * dy);              // 欧几里得距离
}
```
两个距离计算函数并存，同一套坐标系使用了不同的距离度量

**问题6：FormationSystem 成了死代码**
`FormationSystem` 类的 `startDrag/endDrag` 方法完全未被调用，实际拖拽逻辑全部在 `Game.ts` 中重复实现。

#### P2 优化项

- `UIRenderer.ts` 推测为超过 1000 行的单文件（需要拆分）
- 无存档/读档的实际入口触发
- `loadData` 中的假进度条（`setTimeout` 模拟）
- 星级 `1|2|3|4` 类型但 `DrawSystem` 只生成 `1|2|3`，产生不一致

---

## 二、Godot 架构理念融入方案

### 2.1 Godot 的核心设计哲学

通过分析 [godogen](https://github.com/htdt/godogen) 项目，Godot 4 的架构哲学对我们改造有三点核心启示：

#### 理念1：节点树（Scene Tree）= 组合优于继承

Godot 用节点树组织所有游戏对象：
```
GameScene (Node)
├── World (Node2D)
│   ├── BattleBoard (Node2D)
│   │   ├── PlayerZone (TileMap)
│   │   └── EnemyZone (TileMap)
│   ├── BenchArea (Node2D)
│   └── UILayer (CanvasLayer)
│       ├── HUD (Control)
│       └── CardPicker (Control)
└── GameManager (Node) ← 纯逻辑节点
```

**移植到 TypeScript**：用树状 `SceneNode` 类替代全局单例 `Game`，每个系统成为独立节点，通过父子关系组织。

#### 理念2：信号系统（Signals）= 解耦通信

Godot 的 Signal 比 EventEmitter 更严格：
```gdscript
# Godot - 信号有类型约束，IDE 自动补全
signal unit_died(unit: Unit, killer: Unit)
signal gold_changed(new_amount: int)
```

**移植到 TypeScript**：用泛型约束 Signal，替代当前的字符串事件 + `any` payload：
```typescript
// ❌ 当前 - 无类型约束
this.state.events.emit(GameEvents.GOLD_CHANGED, { gold: this.hero.gold });

// ✅ 改造后 - 类型安全的信号
goldChanged: Signal<{ gold: number }>
goldChanged.emit({ gold: this.hero.gold }); // 编译时类型检查
```

#### 理念3：Resource 系统 = 数据与逻辑完全分离

Godot 的 Resource 是纯数据容器，不包含任何逻辑：
```gdscript
class_name UnitResource extends Resource
@export var id: StringName
@export var name: String
@export var base_hp: int
@export var skills: Array[SkillResource]
```

**移植到 TypeScript**：将现有的 `UnitTypeData` 接口升级为不可变数据类，彻底禁止数据层持有运行时状态。

---

### 2.2 改造架构设计

#### 目标架构图

```
src/
├── core/                       ← 引擎层（仿 Godot Engine）
│   ├── Node.ts                 ← 节点基类（Godot Node）
│   ├── Scene.ts                ← 场景管理器（SceneTree）
│   ├── Signal.ts               ← 强类型信号系统（替换 EventEmitter）
│   ├── GameLoop.ts             ← 统一游戏循环（解决双rAF问题）
│   └── Resource.ts             ← 资源基类（Godot Resource）
│
├── resources/                  ← 纯数据层（仿 Godot Resources）
│   ├── UnitResource.ts         ← 棋子数据（不可变）
│   ├── SkillResource.ts        ← 技能数据（含执行器接口）
│   ├── EquipResource.ts        ← 装备数据
│   └── LevelResource.ts        ← 关卡数据
│
├── nodes/                      ← 游戏节点层（仿 Godot Nodes）
│   ├── game/
│   │   ├── GameManager.ts      ← 游戏管理器（轻量化）
│   │   └── PhaseController.ts  ← 阶段状态机
│   ├── board/
│   │   ├── BattleBoard.ts      ← 战场节点
│   │   ├── BattleUnit.ts       ← 战斗单位节点（Godot CharacterBody）
│   │   └── BenchArea.ts        ← 待命区节点
│   ├── systems/
│   │   ├── BattleSystem.ts     ← 战斗逻辑（纯系统，无渲染）
│   │   ├── DrawSystem.ts       ← 抽卡系统
│   │   ├── MergeSystem.ts      ← 合成系统
│   │   └── SkillExecutor.ts    ← 技能执行器（解决switch-case问题）
│   └── ui/
│       ├── HUD.ts              ← 战斗 HUD 节点
│       ├── CardPicker.ts       ← 5选1界面节点
│       └── UnitTooltip.ts      ← 棋子 tooltip 节点
│
├── skills/                     ← 技能实现层（策略模式）
│   ├── SkillEffect.ts          ← 技能效果接口
│   ├── effects/
│   │   ├── StunEffect.ts       ← 眩晕技能
│   │   ├── PoisonEffect.ts     ← 毒技能
│   │   ├── HealEffect.ts       ← 治疗技能
│   │   ├── AoeEffect.ts        ← AOE伤害技能
│   │   └── ...                 ← 每个技能独立文件
│   └── SkillRegistry.ts        ← 技能注册表
│
├── state/                      ← 游戏状态层
│   ├── GameState.ts            ← 全局游戏状态（精简版）
│   ├── HeroState.ts            ← 玩家状态
│   └── BattleState.ts          ← 战斗快照状态
│
└── main.ts                     ← 入口（Bootstrap）
```

---

### 2.3 核心改造项详情

#### 改造项A：强类型 Signal 系统

```typescript
// src/core/Signal.ts

type SignalHandler<T> = (payload: T) => void;

export class Signal<T = void> {
  private handlers = new Set<SignalHandler<T>>();
  private onceHandlers = new Set<SignalHandler<T>>();

  connect(handler: SignalHandler<T>): () => void {
    this.handlers.add(handler);
    return () => this.disconnect(handler); // 返回取消订阅函数
  }

  once(handler: SignalHandler<T>): void {
    this.onceHandlers.add(handler);
  }

  disconnect(handler: SignalHandler<T>): void {
    this.handlers.delete(handler);
  }

  emit(payload: T): void {
    this.handlers.forEach(h => h(payload));
    this.onceHandlers.forEach(h => h(payload));
    this.onceHandlers.clear();
  }
}

// 游戏所有信号的类型化定义
export interface GameSignals {
  goldChanged: Signal<{ gold: number; delta: number }>;
  hpChanged: Signal<{ current: number; max: number }>;
  unitDied: Signal<{ unit: UnitInstance; killer: UnitInstance | null }>;
  battleEnd: Signal<{ victory: boolean; level: number }>;
  levelUp: Signal<{ level: number }>;
  phaseChanged: Signal<{ from: GamePhase; to: GamePhase }>;
}
```

#### 改造项B：技能策略模式（解决 switch-case 地狱）

```typescript
// src/skills/SkillEffect.ts

export interface SkillContext {
  source: BattleUnit;
  target: BattleUnit;
  allUnits: BattleUnit[];
  level: number;
}

export interface SkillEffect {
  readonly id: string;
  execute(context: SkillContext): void;
  canTrigger?(context: SkillContext): boolean;
}

// src/skills/effects/StunEffect.ts
export class StunEffect implements SkillEffect {
  readonly id = 'stun';
  
  execute({ source, target, level }: SkillContext): void {
    const duration = 1000 + level * 200;
    target.addBuff({
      id: 'stun',
      name: '眩晕',
      source: this.id,
      duration,
      effects: { attackSpeed: -100 }
    });
  }
}

// src/skills/SkillRegistry.ts
export class SkillRegistry {
  private static effects = new Map<string, SkillEffect>();
  
  static register(effect: SkillEffect): void {
    this.effects.set(effect.id, effect);
  }
  
  static execute(skillId: string, context: SkillContext): void {
    const effect = this.effects.get(skillId);
    if (!effect) {
      console.warn(`[SkillRegistry] 未注册的技能: ${skillId}`);
      return;
    }
    if (effect.canTrigger?.(context) === false) return;
    effect.execute(context);
  }
}

// 启动时注册所有技能
SkillRegistry.register(new StunEffect());
SkillRegistry.register(new PoisonEffect());
SkillRegistry.register(new AoeEffect('boss_smash', 1.5));
```

#### 改造项C：统一游戏循环

```typescript
// src/core/GameLoop.ts

export type UpdateCallback = (dt: number) => void;
export type RenderCallback = () => void;

export class GameLoop {
  private static instance: GameLoop;
  private updateCallbacks = new Set<UpdateCallback>();
  private renderCallbacks = new Set<RenderCallback>();
  private lastTime = 0;
  private rafId: number | null = null;
  private isRunning = false;
  
  // 限制最大 dt，防止标签切换后的大跳帧
  private readonly MAX_DT = 0.05; // 50ms
  
  static getInstance(): GameLoop {
    if (!this.instance) this.instance = new GameLoop();
    return this.instance;
  }
  
  addUpdateListener(cb: UpdateCallback): () => void {
    this.updateCallbacks.add(cb);
    return () => this.updateCallbacks.delete(cb);
  }
  
  addRenderListener(cb: RenderCallback): () => void {
    this.renderCallbacks.add(cb);
    return () => this.renderCallbacks.delete(cb);
  }
  
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.tick();
  }
  
  private tick = (): void => {
    if (!this.isRunning) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, this.MAX_DT);
    this.lastTime = now;
    
    this.updateCallbacks.forEach(cb => cb(dt));
    this.renderCallbacks.forEach(cb => cb());
    
    this.rafId = requestAnimationFrame(this.tick);
  };
}
```

#### 改造项D：不可变 Resource 系统

```typescript
// src/resources/UnitResource.ts

import { UnitJob, UnitRace } from '../core/types';

// 完全不可变的数据类
export class UnitResource {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly race: UnitRace,      // ✅ 不再 as any
    public readonly star: 1 | 2 | 3 | 4,
    public readonly job: UnitJob,
    public readonly baseStats: Readonly<BaseStats>,
    public readonly skillIds: ReadonlyArray<string>,
    public readonly skillUnlock: Readonly<Record<number, string>>
  ) {}
  
  // 工厂方法：创建战斗实例
  createInstance(level = 1): UnitInstance {
    return UnitInstance.fromResource(this, level);
  }
}

// 注册表模式（取代 ChessFactory 的静态 Map）
export class UnitRegistry {
  private static units = new Map<string, UnitResource>();
  
  static register(...units: UnitResource[]): void {
    units.forEach(u => this.units.set(u.id, u));
  }
  
  static get(id: string): UnitResource {
    const unit = this.units.get(id);
    if (!unit) throw new Error(`[UnitRegistry] 未知棋子类型: ${id}`);
    return unit;
  }
  
  static getAll(): UnitResource[] {
    return [...this.units.values()];
  }
  
  static getByPool(pool: DrawPoolType): UnitResource[] {
    // ... 按卡池筛选
  }
}
```

---

### 2.4 Phase 2：Godot 视觉升级

godogen 项目的核心价值不只是架构，还有**视觉质量保证**理念——运行游戏→截图→AI分析→自动修复。

我们移植这个理念到 Web 端：

#### 视觉升级方向

| 当前 | 改造目标 |
|------|---------|
| Canvas 2D 纯文字棋子 | Canvas 2D + emoji/图标增强，动态阴影 |
| 无粒子效果 | 技能释放时的粒子爆发 |
| 静态血条 | 动态缩减 + 闪烁效果 |
| 无伤害数字飘动 | Floating Combat Text（FCT） |
| 无连击效果 | 暴击震动 + 色彩反馈 |

#### 技术实现（Godot 粒子系统移植）

```typescript
// src/nodes/ui/ParticleSystem.ts

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

export class ParticleEmitter {
  private particles: Particle[] = [];
  
  emitBurst(x: number, y: number, config: BurstConfig): void {
    for (let i = 0; i < config.count; i++) {
      const angle = (Math.PI * 2 / config.count) * i + Math.random() * 0.5;
      const speed = config.speed * (0.5 + Math.random() * 0.5);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: config.lifetime,
        maxLife: config.lifetime,
        size: config.size * (0.5 + Math.random()),
        color: config.colors[Math.floor(Math.random() * config.colors.length)],
        alpha: 1,
      });
    }
  }
  
  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt; // 重力
      p.life -= dt;
      p.alpha = p.life / p.maxLife;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }
  
  render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
```

---

## 三、改造实施计划

### Sprint 1（核心工程化，本次实施）

| 任务 | 文件 | 工时 |
|------|------|------|
| 修复类型安全问题（as any）| 所有 `data/` 文件 | 1h |
| 实现 Signal 系统 | `core/Signal.ts` | 1h |
| 统一 GameLoop | `core/GameLoop.ts` | 1h |
| 技能策略模式重构 | `skills/` 目录 | 3h |
| 拆分 Game.ts（上帝类） | `nodes/game/` | 2h |
| 修复双重距离函数 | `entities/Chess.ts` | 0.5h |
| 激活 FormationSystem | `systems/Formation.ts` | 0.5h |

### Sprint 2（Godot 理念深化）

| 任务 | 描述 |
|------|------|
| Resource 系统 | 棋子/技能/关卡数据全部不可变化 |
| 场景状态机 | 用 State Pattern 替代 switch(phase) |
| 粒子系统 | 战斗视觉效果大幅提升 |
| Floating Combat Text | 飘字伤害数字 |
| 存档系统 | LocalStorage 真实存档 |

### Sprint 3（品质冲刺）

| 任务 | 描述 |
|------|------|
| 单元测试 | Vitest + 纯逻辑层100%覆盖 |
| 种族羁绊系统 | 凑够同族棋子激活种族 BUFF |
| 技能动画 | 技能释放可见动效 |
| 音效系统 | Web Audio API 基础音效 |

---

## 四、代码质量标准（团队规范）

### 命名规范

```typescript
// ✅ 类名：PascalCase，描述性
class BattleUnit {}
class SkillRegistry {}

// ✅ 接口/类型：PascalCase，接口加 I 前缀（可选）
interface SkillEffect {}
type UnitId = string;

// ✅ 常量：SCREAMING_SNAKE_CASE
const MAX_BOARD_SIZE = 8;
const DEFAULT_ATTACK_SPEED = 1.0;

// ✅ 方法：camelCase，动词开头
createUnit()
findNearestTarget()
calculateDamage()

// ❌ 避免
const d = 0.05; // 无意义缩写
class Mgr {}    // 意义不明
```

### 注释规范

```typescript
/**
 * 计算战斗伤害（护甲减伤公式）
 * 
 * 公式：damage = attack × (1 - defense / (defense + 100))
 * 
 * @param attack 攻击力（含 buff 加成）
 * @param defense 护甲值（含 buff 加成）
 * @param isCrit 是否暴击
 * @param critDamage 暴击伤害倍率（如 1.5 = 150%）
 * @returns 最终伤害值（最小为 1）
 */
export function calculateDamage(
  attack: number,
  defense: number,
  isCrit: boolean,
  critDamage: number
): number {
  const reduction = defense / (defense + 100);
  let damage = attack * (1 - reduction);
  if (isCrit) damage *= critDamage;
  return Math.max(1, Math.floor(damage));
}
```

### 文件大小规范

- **单文件上限**：300 行
- **类上限**：200 行
- **方法上限**：50 行
- 超出立即拆分

### 禁止事项清单

```typescript
// ❌ 禁止使用 as any（除非有明确注释说明原因）
race: 'human' as any

// ❌ 禁止在数据文件中包含业务逻辑
export const humanUnits = [
  { ..., execute: () => { /* 业务逻辑 */ } } // 数据里不该有逻辑
];

// ❌ 禁止直接修改传入参数
function applyBuff(unit: UnitInstance, buff: BuffInstance) {
  unit.buffs.push(buff); // ❌ 直接修改入参
}

// ✅ 应该
function applyBuff(unit: UnitInstance, buff: BuffInstance): UnitInstance {
  return { ...unit, buffs: [...unit.buffs, buff] }; // 返回新对象
}
```

---

## 五、总结与优先级

**本次改造的核心价值**：

1. **可扩展性** —— 新增一个技能只需添加一个文件，不改动任何现有代码
2. **类型安全** —— 消除所有 `as any`，让编译器为我们守关
3. **可维护性** —— 单一职责，每个文件职责清晰
4. **团队协作** —— 标准化的代码规范，降低协作摩擦

**godogen 的核心启示**：  
好的游戏架构应该像 Godot 的设计——**数据即数据，逻辑即逻辑，渲染即渲染**，三者通过明确定义的接口交互，而不是混在一起。
