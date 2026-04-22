# Phase 4: 战斗系统 实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan.

**Goal:** 实现自动战斗系统、技能系统和AI行为

**Architecture:** 战斗循环 → 单位AI → 技能处理 → 伤害计算

---

## Chunk 1: 战斗循环

### Files
- Create: `d:/couka/src/systems/Battle.ts`

- [ ] **Step 1: 创建战斗系统**

```typescript
// src/systems/Battle.ts
import { Unit, BattleStats, createUnit, Buff } from '../entities/Unit';
import { Chess } from '../entities/Chess';
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';
import { getUnitById } from '../data/units';
import { getSkillById, SkillData } from '../data/skills';

export interface BattleState {
  isRunning: boolean;
  playerUnits: Unit[];
  enemyUnits: Unit[];
  round: number;
  winner: 'player' | 'enemy' | null;
}

let battleState: BattleState = {
  isRunning: false,
  playerUnits: [],
  enemyUnits: [],
  round: 0,
  winner: null
};

// 战斗配置
const TICK_INTERVAL = 0.5;  // AI决策间隔(秒)
const FRAME_RATE = 60;

export function startBattle(): void {
  const board = gameState.get('board');
  if (board.length === 0) {
    console.warn('No units on board!');
    return;
  }
  
  // 将棋子转换为战斗单位
  battleState.playerUnits = board.map(chess => {
    const unitType = getUnitById(chess.data.id);
    if (!unitType) throw new Error(`Unit type not found: ${chess.data.id}`);
    
    const stats = calculateStats(unitType, chess.data.level);
    const unit = createUnit(chess, stats);
    
    // 设置战场位置
    const boardIndex = board.findIndex(b => b.data.uniqueId === chess.data.uniqueId);
    unit.gridPosition = {
      row: Math.floor(boardIndex / 8),
      col: boardIndex % 8
    };
    
    return unit;
  });
  
  // 从关卡生成敌人
  const level = gameState.get('level');
  const { createLevelEnemies } = require('../data/levels');
  battleState.enemyUnits = createLevelEnemies(level);
  
  // 设置敌人位置
  battleState.enemyUnits.forEach((unit, index) => {
    unit.gridPosition = {
      row: Math.floor(index / 4),
      col: 7 - (index % 4)
    };
  });
  
  battleState.isRunning = true;
  battleState.round = 0;
  battleState.winner = null;
  
  gameState.set('phase', 'battle');
  globalEvents.emit('battle:start', battleState);
}

function calculateStats(unitType: any, level: number): BattleStats {
  const multiplier = 1 + (level - 1) * 0.5;
  return {
    hp: Math.floor(unitType.baseStats.hp * multiplier),
    maxHp: Math.floor(unitType.baseStats.hp * multiplier),
    mana: 0,
    maxMana: 100,
    attack: Math.floor(unitType.baseStats.attack * multiplier),
    defense: Math.floor(unitType.baseStats.defense * multiplier),
    attackSpeed: unitType.baseStats.attackSpeed,
    moveSpeed: unitType.baseStats.moveSpeed,
    range: unitType.baseStats.range,
    crit: unitType.baseStats.crit,
    critDamage: unitType.baseStats.critDamage
  };
}

export function updateBattle(dt: number): void {
  if (!battleState.isRunning) return;
  
  battleState.round += dt;
  
  // 更新所有单位
  [...battleState.playerUnits, ...battleState.enemyUnits]
    .filter(u => u.isAlive)
    .forEach(unit => {
      updateUnit(unit, dt);
    });
  
  // 检查胜负
  const playerAlive = battleState.playerUnits.filter(u => u.isAlive).length;
  const enemyAlive = battleState.enemyUnits.filter(u => u.isAlive).length;
  
  if (playerAlive === 0) {
    endBattle('enemy');
  } else if (enemyAlive === 0) {
    endBattle('player');
  }
  
  globalEvents.emit('battle:update', battleState);
}

function updateUnit(unit: Unit, dt: number): void {
  // 更新冷却
  if (unit.attackCooldown > 0) {
    unit.attackCooldown -= dt;
  }
  if (unit.manaRegenCooldown > 0) {
    unit.manaRegenCooldown -= dt;
  } else {
    unit.stats.mana = Math.min(unit.stats.mana + 5, unit.stats.maxMana);
    unit.manaRegenCooldown = 1;
  }
  
  // 更新Buff
  updateBuffs(unit, dt);
  
  // 找到目标
  const enemies = unit.onBench ? battleState.enemyUnits : battleState.playerUnits;
  const aliveEnemies = enemies.filter(e => e.isAlive);
  
  if (aliveEnemies.length === 0) return;
  
  const target = findTarget(unit, aliveEnemies);
  if (!target) return;
  
  unit.currentTarget = target;
  
  // 决策
  const distance = getDistance(unit, target);
  const inRange = distance <= unit.stats.range;
  
  if (inRange && unit.attackCooldown <= 0) {
    // 攻击
    attack(unit, target);
    unit.attackCooldown = 1 / unit.stats.attackSpeed;
  } else if (!inRange) {
    // 移动
    moveTowards(unit, target);
  }
}

function findTarget(unit: Unit, enemies: Unit[]): Unit | null {
  if (enemies.length === 0) return null;
  
  // 根据职业选择目标
  switch (unit.data.job) {
    case 'tank':
      // 优先攻击前排
      return enemies.sort((a, b) => a.gridPosition.row - b.gridPosition.row)[0];
    case 'ranged':
      // 保持距离，找最近的
      return enemies.sort((a, b) => getDistance(unit, a) - getDistance(unit, b))[0];
    case 'support':
      // 治疗友军
      const injured = battleState.playerUnits
        .filter(u => u.isAlive && u.stats.hp < u.stats.maxHp * 0.7)
        .sort((a, b) => a.stats.hp / a.stats.maxHp - b.stats.hp / b.stats.maxHp)[0];
      if (injured && !unit.onBench) return injured;
      // 无友军可治疗则攻击
      return enemies.sort((a, b) => getDistance(unit, a) - getDistance(unit, b))[0];
    default:
      // 默认找最近的
      return enemies.sort((a, b) => getDistance(unit, a) - getDistance(unit, b))[0];
  }
}

function getDistance(a: Unit, b: Unit): number {
  return Math.abs(a.gridPosition.col - b.gridPosition.col) + 
         Math.abs(a.gridPosition.row - b.gridPosition.row);
}

function attack(attacker: Unit, target: Unit): void {
  // 伤害计算
  let damage = attacker.stats.attack - target.stats.defense * 0.5;
  damage = Math.max(1, damage);  // 至少1点伤害
  
  // 暴击
  if (Math.random() < attacker.stats.crit) {
    damage *= attacker.stats.critDamage;
    globalEvents.emit('battle:crit', { attacker, target, damage });
  }
  
  target.stats.hp -= Math.floor(damage);
  
  if (target.stats.hp <= 0) {
    target.stats.hp = 0;
    target.isAlive = false;
    globalEvents.emit('battle:kill', { killer: attacker, target });
  }
  
  // 检查触发技能
  checkTriggerSkill(attacker, 'onAttack');
  
  globalEvents.emit('battle:attack', { attacker, target, damage });
}

function moveTowards(unit: Unit, target: Unit): void {
  const speed = unit.stats.moveSpeed * 0.5;  // 移动速度
  const dx = target.gridPosition.col - unit.gridPosition.col;
  const dy = target.gridPosition.row - unit.gridPosition.row;
  
  if (Math.abs(dx) > Math.abs(dy)) {
    unit.gridPosition.col += dx > 0 ? Math.ceil(speed) : Math.floor(-speed);
  } else {
    unit.gridPosition.row += dy > 0 ? Math.ceil(speed) : Math.floor(-speed);
  }
  
  // 边界检查
  unit.gridPosition.col = Math.max(0, Math.min(7, unit.gridPosition.col));
  unit.gridPosition.row = Math.max(0, Math.min(3, unit.gridPosition.row));
}

function updateBuffs(unit: Unit, dt: number): void {
  unit.buffs = unit.buffs.filter(buff => {
    buff.duration -= dt * 1000;
    return buff.duration > 0;
  });
}

function checkTriggerSkill(unit: Unit, event: string): void {
  const unitType = getUnitById(unit.data.id);
  if (!unitType) return;
  
  unitType.skills.forEach(skillId => {
    const skill = getSkillById(skillId);
    if (!skill || skill.type !== 'trigger') return;
    if (!skill.trigger || skill.trigger.event !== event) return;
    
    // 检查触发概率
    if (skill.trigger.chance && Math.random() > skill.trigger.chance) return;
    
    applySkillEffect(unit, skill);
  });
}

function applySkillEffect(unit: Unit, skill: SkillData): void {
  const level = unit.data.level;
  const effect = skill.levelEffects[level];
  if (!effect) return;
  
  switch (skill.id) {
    // 这里实现各种技能效果
    case 'shield_bash':
    case 'ensnare':
      // 眩晕/定身
      if (unit.currentTarget) {
        unit.currentTarget.buffs.push({
          id: skill.id,
          type: 'stun',
          value: effect.value,
          duration: effect.duration || 0,
          sourceId: unit.data.uniqueId
        });
      }
      break;
    
    case 'poison_arrow':
    case 'plague':
      // 持续伤害
      if (unit.currentTarget) {
        unit.currentTarget.buffs.push({
          id: skill.id,
          type: 'slow',
          value: effect.value,
          duration: effect.duration || 0,
          sourceId: unit.data.uniqueId
        });
      }
      break;
    
    // 更多技能...
  }
}

export function endBattle(winner: 'player' | 'enemy'): void {
  battleState.isRunning = false;
  battleState.winner = winner;
  
  if (winner === 'player') {
    // 战斗胜利
    const level = gameState.get('level');
    const goldReward = 20 + level * 5;
    const gold = gameState.get('gold');
    gameState.set('gold', gold + goldReward);
    
    // 进入随机事件
    gameState.set('phase', 'event');
  } else {
    // 战斗失败
    const hp = gameState.get('heroHp');
    gameState.set('heroHp', hp - 1);
    
    if (hp - 1 <= 0) {
      gameState.set('phase', 'result');
    } else {
      gameState.set('phase', 'event');
    }
  }
  
  globalEvents.emit('battle:end', battleState);
}

export function getBattleState(): BattleState {
  return battleState;
}
