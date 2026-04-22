# Phase 5: 爬塔系统 + 随机事件 实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan.

**Goal:** 实现关卡系统、随机事件和结算系统

**Architecture:** 关卡生成 → 随机事件 → 结算奖励

---

## Chunk 1: 爬塔系统

### Files
- Create: `d:/couka/src/systems/Tower.ts`

- [ ] **Step 1: 创建爬塔系统**

```typescript
// src/systems/Tower.ts
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';
import { generateLevel, LevelConfig, createLevelEnemies } from '../data/levels';

export interface TowerState {
  currentLevel: number;
  maxLevel: number;
  isBossLevel: boolean;
}

let towerState: TowerState = {
  currentLevel: 1,
  maxLevel: 1,
  isBossLevel: false
};

export function initTower(): void {
  const saved = localStorage.getItem('warcraft-chess-tower');
  if (saved) {
    towerState = JSON.parse(saved);
  } else {
    resetTower();
  }
}

export function resetTower(): void {
  towerState = {
    currentLevel: 1,
    maxLevel: 1,
    isBossLevel: false
  };
  saveTower();
  gameState.set('level', 1);
}

export function getCurrentLevel(): LevelConfig {
  return generateLevel(towerState.currentLevel);
}

export function nextLevel(): void {
  towerState.currentLevel++;
  towerState.isBossLevel = towerState.currentLevel % 5 === 0;
  
  if (towerState.currentLevel > towerState.maxLevel) {
    towerState.maxLevel = towerState.currentLevel;
  }
  
  saveTower();
  gameState.set('level', towerState.currentLevel);
  
  globalEvents.emit('tower:levelUp', towerState);
}

export function getTowerState(): TowerState {
  return towerState;
}

function saveTower(): void {
  localStorage.setItem('warcraft-chess-tower', JSON.stringify(towerState));
}

// 难度计算
export function getDifficultyMultiplier(): number {
  return 1 + (towerState.currentLevel - 1) * 0.2;
}
```

- [ ] **Step 2: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 爬塔系统实现"
```

---

## Chunk 2: 随机事件系统

### Files
- Create: `d:/couka/src/systems/Events.ts`

- [ ] **Step 1: 创建随机事件系统**

```typescript
// src/systems/Events.ts
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';
import { draw } from './Draw';
import { generateEquipment } from '../data/equips';

export type EventType = 'shop' | 'treasure' | 'gacha' | 'battle' | 'heal';

export interface RandomEvent {
  id: string;
  type: EventType;
  name: string;
  weight: number;
  execute: () => void;
}

// 随机事件池
const EVENTS: RandomEvent[] = [
  {
    id: 'shop',
    type: 'shop',
    name: '神秘商店',
    weight: 20,
    execute: () => openShop()
  },
  {
    id: 'treasure',
    type: 'treasure',
    name: '宝箱',
    weight: 15,
    execute: () => openTreasure()
  },
  {
    id: 'gacha',
    type: 'gacha',
    name: '幸运抽奖',
    weight: 15,
    execute: () => openGacha()
  },
  {
    id: 'battle',
    type: 'battle',
    name: '额外战斗',
    weight: 20,
    execute: () => extraBattle()
  },
  {
    id: 'heal',
    type: 'heal',
    name: '休息营地',
    weight: 30,
    execute: () => healPlayer()
  }
];

let currentEvent: RandomEvent | null = null;

export function triggerRandomEvent(): RandomEvent {
  // 加权随机选择
  const totalWeight = EVENTS.reduce((sum, e) => sum + e.weight, 0);
  let rand = Math.random() * totalWeight;
  
  for (const event of EVENTS) {
    rand -= event.weight;
    if (rand <= 0) {
      currentEvent = event;
      globalEvents.emit('event:trigger', event);
      return event;
    }
  }
  
  currentEvent = EVENTS[0];
  return EVENTS[0];
}

function openShop(): void {
  const gold = gameState.get('gold');
  
  // 生成商品
  const items = [
    generateEquipment(),
    generateEquipment(),
    generateEquipment(),
    generateEquipment(),
    generateEquipment()
  ];
  
  globalEvents.emit('event:shop', { items, gold });
}

function openTreasure(): void {
  // 三选一奖励
  const rewards = [
    { type: 'gold', value: 50 + Math.floor(Math.random() * 50) },
    { type: 'equipment', value: generateEquipment('rare') },
    { type: 'equipment', value: generateEquipment('epic') }
  ];
  
  globalEvents.emit('event:treasure', { rewards });
}

function openGacha(): void {
  const gold = gameState.get('gold');
  
  if (gold >= 10) {
    gameState.set('gold', gold - 10);
    const result = draw('normal');
    globalEvents.emit('event:gacha', { result, remainingGold: gold - 10 });
  } else {
    globalEvents.emit('event:gachaFailed', { reason: 'notEnoughGold' });
  }
}

function extraBattle(): void {
  // 额外战斗，高风险高回报
  gameState.set('phase', 'battle');
  globalEvents.emit('event:battle', { isExtra: true });
}

function healPlayer(): void {
  const currentHp = gameState.get('heroHp');
  const maxHp = 10;
  const healAmount = Math.min(3, maxHp - currentHp);
  
  gameState.set('heroHp', currentHp + healAmount);
  
  globalEvents.emit('event:heal', { healAmount, newHp: currentHp + healAmount });
}

export function selectTreasure(index: number): void {
  // 玩家选择奖励
  globalEvents.emit('event:treasureSelect', { index });
}

export function buyItem(itemIndex: number): boolean {
  const gold = gameState.get('gold');
  
  // 这里应该从商店items获取价格
  const price = 30;
  
  if (gold >= price) {
    gameState.set('gold', gold - price);
    globalEvents.emit('event:buySuccess', { itemIndex });
    return true;
  }
  
  return false;
}

export function getCurrentEvent(): RandomEvent | null {
  return currentEvent;
}

export function skipEvent(): void {
  // 跳过事件，进入下一关
  const { nextLevel } = require('./Tower');
  nextLevel();
  gameState.set('phase', 'arrange');
  
  globalEvents.emit('event:skipped');
}
```

- [ ] **Step 2: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 随机事件系统实现"
```

---

## Chunk 3: 结算系统

### Files
- Create: `d:/couka/src/systems/Settlement.ts`

- [ ] **Step 1: 创建结算系统**

```typescript
// src/systems/Settlement.ts
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';
import { generateEquipment } from '../data/equips';

export interface SettlementData {
  victory: boolean;
  level: number;
  goldEarned: number;
  equipmentDrop?: any;
  nextAction: 'continue' | 'restart' | 'menu';
}

export function calculateVictory(): SettlementData {
  const level = gameState.get('level');
  const gold = gameState.get('gold');
  const heroHp = gameState.get('heroHp');
  
  const goldReward = 20 + level * 5;
  
  // 装备掉落
  let equipmentDrop = null;
  if (Math.random() < 0.3) {
    equipmentDrop = generateEquipment();
  }
  
  const isBossLevel = level % 5 === 0;
  if (isBossLevel) {
    // Boss关卡必掉装备
    equipmentDrop = generateEquipment('rare');
  }
  
  const data: SettlementData = {
    victory: true,
    level,
    goldEarned: goldReward,
    equipmentDrop,
    nextAction: 'continue'
  };
  
  globalEvents.emit('settlement:victory', data);
  
  return data;
}

export function calculateDefeat(): SettlementData {
  const heroHp = gameState.get('heroHp');
  
  const data: SettlementData = {
    victory: false,
    level: gameState.get('level'),
    goldEarned: 0,
    nextAction: 'restart'
  };
  
  globalEvents.emit('settlement:defeat', data);
  
  return data;
}

export function restartGame(): void {
  // 重置所有状态
  gameState.reset();
  localStorage.removeItem('warcraft-chess-tower');
  
  gameState.set('phase', 'menu');
  gameState.set('level', 1);
  gameState.set('gold', 50);
  gameState.set('heroHp', 10);
  gameState.set('maxHeroHp', 10);
  gameState.set('bench', []);
  gameState.set('board', []);
  
  globalEvents.emit('game:restart');
}

export function continueGame(): void {
  gameState.set('phase', 'arrange');
  
  // 进入下一关
  const { nextLevel } = require('./Tower');
  nextLevel();
  
  globalEvents.emit('game:continue');
}

export function returnToMenu(): void {
  gameState.set('phase', 'menu');
  globalEvents.emit('game:menu');
}
```

- [ ] **Step 2: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 结算系统实现"
```

---

## 验收标准

- [ ] 关卡可正确生成
- [ ] 难度递增正确
- [ ] 随机事件可触发
- [ ] 商店可购买物品
- [ ] 战斗胜利/失败结算正确
