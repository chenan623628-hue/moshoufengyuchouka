# 魔兽风云：棋子肉鸽游戏 - 技术设计文档

**版本**: 1.0
**日期**: 2026-03-26
**状态**: 设计阶段

---

## 1. 项目概述

### 1.1 游戏类型
Web端肉鸽自走棋游戏，融合魔兽争霸元素与传统自走棋合成玩法。

### 1.2 核心循环
```
抽卡 → 合成升级 → 布阵 → 自动战斗 → 获得金币/装备 → 下一关
         ↑                                      ↓
         ←←←← 死亡/通关 ← 随机事件 ← 结算 ←←←←←
```

### 1.3 第一阶段范围 (MVP)
- 4种族 x 4基础兵种 = 16个棋子
- 4级合成系统（1级→2级→3级→4级）
  - **星级说明**：抽卡获得的1-3星棋子作为"初始星级"
  - **合成规则**：3个相同ID+等级的棋子 → 升1级（例：3个1星农民 → 1个2星农民）
  - **等级上限**：最高4级，每级属性x1.5倍
- 简单自动战斗
- 基础装备系统
- 无限爬塔(每5层Boss)
- 预留扩展接口

---

## 2. 系统架构

### 2.1 技术栈
```
前端: HTML5 + TypeScript + Canvas
后端: 本地存储 (LocalStorage) + JSON
部署: 静态网页 (可 Electron 打包)
```

### 2.2 模块划分
```
src/
├── core/           # 核心游戏引擎
│   ├── Game.ts    # 游戏主循环
│   ├── State.ts   # 状态管理
│   └── Events.ts  # 事件系统
├── entities/       # 游戏实体
│   ├── Chess.ts   # 棋子基类
│   ├── Unit.ts    # 战斗单位
│   ├── Hero.ts    # 英雄(玩家)
│   └── Enemy.ts   # 敌人单位
├── systems/        # 游戏系统
│   ├── Draw.ts     # 抽卡系统
│   ├── Merge.ts    # 合成系统
│   ├── Battle.ts   # 战斗系统
│   ├── Equipment.ts # 装备系统
│   └── Tower.ts    # 爬塔系统
├── data/           # 数据配置
│   ├── units/      # 棋子数据
│   ├── skills/     # 技能数据
│   ├── equips/     # 装备数据
│   ├── levels/     # 关卡数据
│   └── hero/       # 英雄数据
└── ui/             # 界面层
    ├── GameUI.ts   # 主界面
    ├── DrawUI.ts   # 抽卡界面
    └── BattleUI.ts # 战斗界面
```

### 2.3 英雄系统 (Hero)
玩家控制的主角单位，作为阵容指挥官：

```typescript
interface Hero {
  id: string;
  name: string;           // 英雄名称
  
  // 玩家属性
  maxHp: number;         // 英雄生命值(战斗外)
  currentHp: number;     // 当前生命值
  gold: number;          // 金币
  level: number;          // 玩家等级
  
  // 阵容
  bench: Unit[];         // 待命区(最多10个棋子)
  board: Unit[];         // 战场区(最多8个棋子)
  
  // 装备
  equipment: {
    weapon?: Equipment;
    armor?: Equipment;
    accessory?: Equipment;
  };
}
```

**英雄属性**：
- 初始生命值：10点
- 初始金币：50
- 初始等级：1
- 生命值：决定可以承受多少场战斗失败(每场失败-1)
- 死亡条件：生命值归零时游戏结束
- 恢复途径：随机事件中的治疗、金币购买

---

## 3. 核心系统设计

### 3.1 抽卡系统 (Draw System)

#### 3.1.1 卡池分类
| 卡池 | 消耗金币 | 1星概率 | 2星概率 | 3星概率 |
|------|----------|---------|---------|---------|
| 普通池 | 10 | 60% | 35% | 5% |
| 精英池 | 30 | 0% | 60% | 40% |
| 传说池 | 50 | 0% | 20% | 80% |

**棋子对应关系**：
- 1星池：只产出1星棋子(4种族各1个农民)
- 2星池：产出1星+2星棋子(各2个)
- 3星池：产出2星+3星棋子(各2个)

#### 3.1.2 金币获取
- 每关胜利: 20 + 关卡数 × 5
- 击杀敌人: 1-3 金币
- 精英怪/ Boss: 10-50 金币

#### 3.1.3 预留接口
```typescript
interface IDrawPool {
  id: string;
  name: string;
  cost: number;
  weights: { star: number; rate: number }[];
  unlockCondition?: () => boolean;
}
```

### 3.2 合成系统 (Merge System)

#### 3.2.1 合成规则
- 3个相同棋子 → 合成升1级
- 最高4级
- 每次合成播放动画效果

#### 3.2.2 升级效果
| 等级 | 基础属性倍数 | 技能解锁 |
|------|-------------|----------|
| 1级 | 1.0x | 无 |
| 2级 | 1.5x | 技能1 |
| 3级 | 2.0x | 技能1+2 |
| 4级 | 2.5x | 技能1+2+3 |

#### 3.2.3 预留接口
```typescript
interface IMergeRule {
  checkMerge(units: Unit[]): boolean;
  applyMerge(units: Unit[]): Unit;
  onMerge?: (result: Unit) => void;
}
```

### 3.3 战斗系统 (Battle System)

#### 3.3.1 战斗流程
1. 玩家布阵（拖拽棋子到战场）
2. 点击"开始战斗"
3. 单位自动移动/攻击（自动战斗）
4. 主动技能需玩家手动点击释放（部分棋子有主动技能）
5. 战斗结束，结算奖励

**说明**：MVP阶段以自动战斗为主，被动/触发技能自动生效，主动技能玩家点击释放。

#### 3.3.2 战斗属性
```typescript
interface BattleStats {
  hp: number;           // 生命值
  maxHp: number;         // 最大生命值
  mana: number;          // 当前魔法值
  maxMana: number;       // 最大魔法值
  attack: number;        // 攻击力
  defense: number;       // 防御力
  attackSpeed: number;   // 攻击速度(次/秒)
  moveSpeed: number;     // 移动速度(格/秒)
  range: number;         // 攻击范围(格)
  crit: number;          // 暴击率(0-1)
  critDamage: number;    // 暴击伤害(倍数)
}
```

**范围说明**：1格=近战(1格距离内可攻击)，2-4格=远程(远程武器)

#### 3.3.3 AI行为
**职业对应AI**：
| 职业 | AI行为 | 详细规则 |
|------|--------|----------|
| 农民 | 寻找最近敌人 | 无特殊逻辑 |
| 战士 | 寻找最近敌人 | 无特殊逻辑 |
| 坦克 | 优先攻击前排 | 选择y坐标最小的敌人(己方视角最前) |
| 空中 | 寻找最近敌人 | 無視地形，直接飞向目标 |
| 猎手 | 寻找最近敌人 | 无特殊逻辑 |
| 远程 | 保持距离 | 距离>3格时靠近，距离<=3格时攻击 |
| 辅助 | 治疗友军 | 优先治疗血量最低友军，无友军受伤则攻击 |
| 法师 | 寻找最近敌人 | 无特殊逻辑 |

**判定规则**：
- "前排"：己方战场最前方一格(y坐标最小)
- "距离"：曼哈顿距离(上下左右格数)
- 移动/攻击决策：每0.5秒重新评估目标

#### 3.3.4 预留接口
```typescript
interface IBattleAI {
  findTarget(unit: Unit, enemies: Unit[]): Unit | null;
  decideAction(unit: Unit): 'attack' | 'move' | 'skill';
}
```

### 3.4 技能系统 (Skill System)

#### 3.4.1 技能分类
- **被动**: 永久生效 (如: 攻击力+10%)
- **主动**: 玩家手动释放 (如: 治疗波)
- **触发**: 满足条件自动触发 (如: 血量<30%时触发护盾)

#### 3.4.2 技能效果类型
- 伤害类: 直接伤害/持续伤害/溅射伤害
- 治疗类: 单体治疗/群体治疗/持续恢复
- 增益类: 攻击力提升/防御力提升/攻速提升
- 减益类: 眩晕/减速/沉默/易伤
- 特殊类: 召唤/传送/复活

#### 3.4.3 预留接口
```typescript
interface ISkill {
  id: string;
  name: string;
  type: 'passive' | 'active' | 'trigger';
  level: number;        // 技能等级
  cooldown: number;    // 冷却时间(秒)
  manaCost: number;     // 魔法值消耗
  
  // 触发条件
  trigger?: {
    event: 'onAttack' | 'onHit' | 'onDead' | 'onHpBelow';
    chance?: number;
  };
  
  // 效果
  effects: SkillEffect[];
}

interface SkillEffect {
  type: 'damage' | 'heal' | 'buff' | 'debuff';
  value: number | (unit: Unit) => number;
  target: 'self' | 'enemy' | 'ally' | 'allEnemies' | 'allAllies';
  duration?: number;
}
```

### 3.5 装备系统 (Equipment System)

#### 3.5.1 装备品质
| 品质 | 颜色 | 主属性 | 副属性条数 | 特效概率 |
|------|------|--------|------------|----------|
| 普通 | #FFFFFF | 1 | 0 | 0% |
| 优秀 | #00FF00 | 1 | 1 | 0% |
| 精良 | #0070DD | 2 | 2 | 10% |
| 史诗 | #A335EE | 2 | 3 | 25% |
| 传说 | #FF8000 | 3 | 4 | 50% |

#### 3.5.2 装备槽位
- 武器 (攻击)
- 防具 (防御)
- 饰品 (暴击/攻速)

#### 3.5.3 装备获取途径
- **战斗掉落**：每场战斗胜利后概率掉落装备
- **Boss奖励**：Boss关卡必掉1件装备(品质更高)
- **商店购买**：随机事件中的商店可购买
- **宝库选择**：随机事件宝库可选择装备

**MVP限制**：棋子暂不穿戴装备，仅英雄可装备3件

#### 3.5.3 预留接口
```typescript
interface IEquipment {
  id: string;
  name: string;
  quality: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  slot: 'weapon' | 'armor' | 'accessory';
  mainStats: { stat: string; value: number }[];
  subStats: { stat: string; value: number }[];
  effect?: IEquipmentEffect;
}

// 装备特效接口
interface IEquipmentEffect {
  id: string;
  name: string;
  description: string;
  trigger?: 'onAttack' | 'onHit' | 'onDead' | 'onKill' | 'always';
  apply: (unit: Unit, target?: Unit) => void;
}
```

### 3.6 爬塔系统 (Tower System)

#### 3.6.1 关卡结构
```
每层结构: 1场战斗 → 随机事件
每5层: 第5/10/15...层为Boss关卡
Boss后: 结算界面 → 下一循环
... 无限循环，难度递增
```

**说明**：
- 每层只有1场战斗，敌人数量由难度曲线决定
- 每5层为一个大循环(Boss关卡)
- Boss关卡胜利后进入结算界面，可选择继续下一循环

#### 3.6.2 难度曲线
- 敌人属性 = 基础值 × (1 + 层数 × 0.2)
- 敌人数量 = 3 + floor(层数 / 3)，最小3，最大8

#### 3.6.3 随机事件
| 事件 | 描述 |
|------|------|
| 商店 | 消耗金币购买棋子/装备 |
| 宝库 | 三选一奖励 |
| 抽奖 | 消耗金币抽卡 |
| 事件战斗 | 额外战斗，高风险高回报 |
| 治疗 | 恢复玩家生命值 |

#### 3.6.4 预留接口
```typescript
interface IRandomEvent {
  id: string;
  name: string;
  weight: number;  // 出现权重
  execute(): void;
  unlockCondition?: () => boolean;
}
```

---

## 4. 数据配置

### 4.1 棋子数据 (第一阶段)

#### 人类阵营
| ID | 名称 | 星级 | 职业 | HP | 攻击 | 防御 | 攻速 | 范围 | 技能 |
|----|------|------|------|-----|------|------|------|------|------|
| human_peasant | 农民 | 1 | 农民 | 300 | 20 | 2 | 0.8 | 1 | 无 |
| human_footman | 步兵 | 2 | 战士 | 500 | 45 | 8 | 1.0 | 1 | 盾击(2级) |
| human_gryphon | 狮鹫 | 3 | 空中 | 400 | 70 | 5 | 1.2 | 2 | 闪电(3级) |
| human_knight | 骑士 | 3 | 战士 | 800 | 80 | 15 | 0.9 | 1 | 冲锋(2级),无敌(4级) |

#### 兽族阵营
| ID | 名称 | 星级 | 职业 | HP | 攻击 | 防御 | 攻速 | 范围 | 技能 |
|----|------|------|------|-----|------|------|------|------|------|
| orc_peon | 苦工 | 1 | 农民 | 280 | 18 | 2 | 0.7 | 1 | 无 |
| orc_raider | 狼骑 | 2 | 猎手 | 420 | 55 | 5 | 1.3 | 1 | 诱捕(2级) |
| orc_tauren | 牛头 | 3 | 坦克 | 900 | 60 | 20 | 0.7 | 1 | 震荡(3级),踏地(4级) |
| orc_kodo | 科多 | 3 | 辅助 | 600 | 50 | 10 | 0.8 | 3 | 战鼓(2级) |

#### 亡灵阵营
| ID | 名称 | 星级 | 职业 | HP | 攻击 | 防御 | 攻速 | 范围 | 技能 |
|----|------|------|------|-----|------|------|------|------|------|
| undead_acolyte | 侍僧 | 1 | 农民 | 250 | 15 | 1 | 0.6 | 2 | 驱散(2级) |
| undead_ghoul | 食尸鬼 | 2 | 战士 | 450 | 50 | 4 | 1.4 | 1 | 吞噬(3级) |
| undead_meatwagon | 绞肉车 | 3 | 远程 | 350 | 75 | 3 | 0.6 | 4 | 瘟疫(2级) |
| undead_lich | Lich | 3 | 法师 | 400 | 90 | 4 | 1.0 | 3 | 霜甲(2级),Nova(3级),死骑(4级) |

#### 暗夜精灵阵营
| ID | 名称 | 星级 | 职业 | HP | 攻击 | 防御 | 攻速 | 范围 | 技能 |
|----|------|------|------|-----|------|------|------|------|------|
| ne_wisp | 小精灵 | 1 | 农民 | 200 | 12 | 1 | 0.5 | 1 | 自爆(2级) |
| ne_archer | 弓箭手 | 2 | 远程 | 350 | 55 | 3 | 1.2 | 3 | 毒箭(2级) |
| ne_druid | 树人 | 3 | 坦克 | 700 | 40 | 18 | 0.6 | 1 | 缠绕(3级) |
| ne_bear | 熊德 | 3 | 战士 | 850 | 70 | 14 | 0.8 | 1 | 吼叫(2级),爪击(3级) |

#### 4.2 技能数据格式 (第一阶段)
```typescript
// 技能数据结构
interface SkillData {
  id: string;           // 技能ID
  name: string;         // 技能名称
  type: 'passive' | 'active' | 'trigger';
  description: string; // 技能描述
  
  // 等级效果配置
  // key=棋子等级(2/3/4)，value=该等级对应的技能效果
  levelEffects: {
    [unitLevel: number]: {
      value: number;     // 效果数值
      cooldown?: number; // 冷却(仅主动技能)
      duration?: number; // 持续时间(毫秒)
    };
  };
  
  // 触发条件(仅trigger类型)
  trigger?: {
    event: 'onAttack' | 'onHit' | 'onDead' | 'onHpBelow' | 'onKill';
    condition?: (unit: Unit) => boolean;
    chance?: number;     // 触发概率(0-1)
  };
}

// 示例：霜甲技能
const skill_frost_armor: SkillData = {
  id: 'skill_frost_armor',
  name: '霜甲',
  type: 'passive',
  description: '攻击时使目标减速',
  // 棋子2级时解锁技能，3级/4级效果增强
  levelEffects: {
    2: { value: 20, duration: 3000 },  // 2级: 减速20%，持续3秒
    3: { value: 30, duration: 3000 },  // 3级: 减速30%
    4: { value: 40, duration: 3000 },  // 4级: 减速40%
  },
  trigger: { event: 'onAttack', chance: 0.3 }
};
```

---

## 5. 扩展接口预留

### 5.1 扩展点清单
| 位置 | 扩展内容 | 接口名称 |
|------|----------|----------|
| 抽卡 | 新卡池 | IDrawPool |
| 合成 | 新合成规则 | IMergeRule |
| 战斗 | 新AI行为 | IBattleAI |
| 技能 | 新技能类型 | ISkill |
| 装备 | 新装备特效 | IEquipmentEffect |
| 事件 | 新随机事件 | IRandomEvent |
| 种族 | 新种族 | IRace |
| 兵种 | 新棋子 | IUnitType |

### 5.1.1 扩展接口定义
```typescript
// 种族接口
interface IRace {
  id: string;
  name: string;
  color: string;        // 种族代表色
  bonus?: RaceBonus;    // 种族加成效果
}

interface RaceBonus {
  type: 'attack' | 'defense' | 'hp' | 'speed';
  value: number;
  condition: (unit: Unit, allies: Unit[]) => boolean;
}

// 棋子类型接口
interface IUnitType {
  id: string;
  name: string;
  race: string;         // 所属种族ID
  star: 1 | 2 | 3;    // 星级
  
  // 基础属性
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    attackSpeed: number;
    moveSpeed: number;
    range: number;
    crit: number;
    critDamage: number;
  };
  
  // 职业(决定AI行为)
  job: 'farmer' | 'warrior' | 'tank' | 'ranged' | 'caster' | 'support' | 'hunter' | 'flying';
  
  // 技能列表
  skills: string[];    // 技能ID列表
  
  // 升级解锁技能
  skillUnlock: {
    [level: number]: string;  // 等级: 技能ID
  };
}
```

### 5.2 配置化扩展
所有新增内容优先通过 JSON 配置添加，避免硬编码：
```typescript
// 示例：添加新棋子
const newUnit: IUnitType = {
  id: 'custom_unit',
  name: '自定义单位',
  race: 'human',
  star: 1,
  stats: { hp: 300, attack: 30, ... },
  skills: ['skill_id_1', 'skill_id_2']
};
```

---

## 6. 第一阶段开发任务

### 6.1 核心功能 (P0)
- [ ] 游戏主循环与状态管理
- [ ] 棋子数据配置与加载
- [ ] 抽卡系统 (三档卡池)
- [ ] 棋子布阵与合成
- [ ] 自动战斗系统
- [ ] 基础UI界面

### 6.2 战斗系统 (P1)
- [ ] 战斗单位属性计算
- [ ] 技能系统基础实现
- [ ] 战斗AI逻辑

### 6.3 爬塔系统 (P2)
- [ ] 关卡配置与生成
- [ ] 随机事件基础实现
- [ ] 装备系统基础实现
- [ ] 通关/死亡结算

---

## 7. 验收标准

### 7.1 功能验收
- [ ] 可以进行三档抽卡
- [ ] 三个相同棋子可正确合成升1级
- [ ] 棋子可拖拽布阵
- [ ] 战斗自动进行，技能可手动释放
- [ ] 5层关卡可循环挑战
- [ ] 随机事件正常触发
- [ ] 装备可穿戴并生效

### 7.2 视觉验收
- [ ] 棋子有清晰的星级标识
- [ ] 合成有动画反馈
- [ ] 战斗有攻击/受击特效
- [ ] UI响应及时，无明显卡顿

### 7.3 扩展验收
- [ ] 新棋子可通过配置添加
- [ ] 新技能可通过配置添加
- [ ] 新装备可通过配置添加
- [ ] 新事件可通过配置添加

---

*文档版本: 1.0 | 预留充分扩展接口，支持后续功能迭代*
