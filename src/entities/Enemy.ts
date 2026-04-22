/**
 * 敌人工厂 - 创建敌人实例
 * 敌人基于棋子真实数据 + 层级系数缩放
 */

import { EnemyData, BattleStats, Position, UnitInstance } from '../core/State';
import { BattleUnit } from './Unit';
import { ChessFactory } from './Chess';
import { getEnemyScaling } from '../data/levels';

export class Enemy {
  private data: EnemyData;
  private battleUnit: BattleUnit | null = null;
  
  constructor(data: EnemyData) {
    this.data = data;
  }
  
  /**
   * 获取数据
   */
  getData(): EnemyData {
    return this.data;
  }
  
  /**
   * 转换为战斗单位
   */
  toBattleUnit(): BattleUnit {
    if (!this.battleUnit) {
      this.battleUnit = new BattleUnit(
        this.toUnitInstance(),
        'enemy',
        this.data.position
      );
    }
    return this.battleUnit;
  }
  
  /**
   * 转换为单位实例
   */
  toUnitInstance(): UnitInstance {
    return {
      id: this.data.id,
      typeId: this.data.typeId,
      level: this.data.level,
      star: 3 as const, // 敌人都是3星
      job: 'warrior',
      position: this.data.position,
      currentStats: this.data.currentStats,
      skills: this.data.skills,
      equipment: {},
      buffs: [],
    };
  }
  
  /**
   * 获取等级
   */
  getLevel(): number {
    return this.data.level;
  }
  
  /**
   * 获取名称
   */
  getName(): string {
    return this.data.name;
  }
}

/**
 * 敌人工厂 - 创建敌人实例
 */
export class EnemyFactory {
  /**
   * 根据棋子 typeId 和关卡创建敌人
   * 属性基于棋子真实数据 × 层级缩放系数
   */
  static createEnemy(typeId: string, level: number, position: Position): Enemy {
    // 尝试获取棋子真实数据
    const unitType = ChessFactory.getUnitType(typeId);
    
    let stats: BattleStats;
    
    if (unitType) {
      // 基于棋子真实数据
      const base = unitType.baseStats;
      const scaling = getEnemyScaling(level);
      
      stats = {
        hp: Math.floor(base.hp * scaling.hpScale),
        maxHp: Math.floor(base.maxHp * scaling.hpScale),
        mana: 0,
        maxMana: 0,
        attack: Math.floor(base.attack * scaling.atkScale),
        defense: Math.floor(base.defense * scaling.defScale),
        attackSpeed: base.attackSpeed,
        moveSpeed: base.moveSpeed,
        range: base.range,
        crit: base.crit,
        critDamage: base.critDamage,
      };
    } else {
      // fallback：固定数据（针对Boss等特殊单位）
      const scaling = getEnemyScaling(level);
      stats = {
        hp: Math.floor(300 * scaling.hpScale),
        maxHp: Math.floor(300 * scaling.hpScale),
        mana: 0, maxMana: 0,
        attack: Math.floor(20 * scaling.atkScale),
        defense: Math.floor(2 * scaling.defScale),
        attackSpeed: 0.8,
        moveSpeed: 1.0,
        range: 1,
        crit: 0.1,
        critDamage: 1.5,
      };
    }
    
    // 获取棋子名称
    const name = unitType ? unitType.name : typeId;
    
    const enemyData: EnemyData = {
      id: `${typeId}_${level}_${position.x}_${position.y}`,
      name,
      typeId,
      level,
      position,
      currentStats: stats,
      skills: unitType ? unitType.skills : [],
    };
    
    return new Enemy(enemyData);
  }
  
  /**
   * 兼容旧接口（已弃用，使用 createEnemy 替代）
   */
  static createEnemyForLevel(level: number, baseEnemy: EnemyData): Enemy {
    return new Enemy(baseEnemy);
  }
  
  /**
   * 创建Boss
   * Boss属性按关卡合理缩放（使用对数曲线，不会无限膨胀）
   */
  static createBoss(level: number, position: Position = { x: 4, y: 0 }): Enemy {
    const bossTypes = [
      'boss_troll',
      'boss_ogre',
      'boss_dragon',
      'boss_lich',
    ];
    
    const bossIndex = Math.floor((level / 5 - 1)) % bossTypes.length;
    const bossType = bossTypes[bossIndex];
    
    // Boss 缩放：对数曲线，比普通敌人强50%
    const scaling = getEnemyScaling(level);
    const bossHpScale = scaling.hpScale * 1.5;
    const bossAtkScale = scaling.atkScale * 1.3;
    const bossDefScale = scaling.defScale * 1.2;
    
    const bosses: { [key: string]: { name: string; baseHp: number; baseAtk: number; baseDef: number; stats: Omit<BattleStats, 'hp' | 'maxHp' | 'attack' | 'defense'> & { hp: number; maxHp: number; attack: number; defense: number }; skills: string[] } } = {
      boss_troll: {
        name: '巨魔领袖',
        baseHp: 500, baseAtk: 35, baseDef: 8,
        stats: {
          hp: 0, maxHp: 0, attack: 0, defense: 0,
          mana: 100, maxMana: 100,
          attackSpeed: 1.0, moveSpeed: 1.5, range: 1,
          crit: 0.15, critDamage: 1.5,
        },
        skills: ['skill_boss_regen'],
      },
      boss_ogre: {
        name: '食人魔王',
        baseHp: 700, baseAtk: 45, baseDef: 12,
        stats: {
          hp: 0, maxHp: 0, attack: 0, defense: 0,
          mana: 150, maxMana: 150,
          attackSpeed: 0.8, moveSpeed: 1.2, range: 1,
          crit: 0.12, critDamage: 1.8,
        },
        skills: ['skill_boss_smash'],
      },
      boss_dragon: {
        name: '红龙',
        baseHp: 900, baseAtk: 55, baseDef: 15,
        stats: {
          hp: 0, maxHp: 0, attack: 0, defense: 0,
          mana: 200, maxMana: 200,
          attackSpeed: 0.6, moveSpeed: 2.0, range: 3,
          crit: 0.2, critDamage: 2.0,
        },
        skills: ['skill_boss_fire'],
      },
      boss_lich: {
        name: '巫妖王',
        baseHp: 650, baseAtk: 70, baseDef: 6,
        stats: {
          hp: 0, maxHp: 0, attack: 0, defense: 0,
          mana: 300, maxMana: 300,
          attackSpeed: 1.2, moveSpeed: 1.0, range: 4,
          crit: 0.25, critDamage: 1.6,
        },
        skills: ['skill_boss_frost'],
      },
    };
    
    const boss = bosses[bossType] || bosses.boss_troll;
    
    // 应用缩放到 HP/ATK/DEF
    const bossStats: BattleStats = {
      ...boss.stats,
      hp: Math.floor(boss.baseHp * bossHpScale),
      maxHp: Math.floor(boss.baseHp * bossHpScale),
      attack: Math.floor(boss.baseAtk * bossAtkScale),
      defense: Math.floor(boss.baseDef * bossDefScale),
    };
    
    const enemyData: EnemyData = {
      id: `${bossType}_${level}`,
      name: boss.name,
      typeId: bossType,
      level,
      position,
      currentStats: bossStats,
      skills: boss.skills,
    };
    
    return new Enemy(enemyData);
  }
}
