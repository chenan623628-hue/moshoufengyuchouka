/**
 * 棋子基类 - 所有棋子的父类
 */

import { BattleStats, Position, UnitInstance, Equipment, BuffInstance, SkillData, UnitTypeData, UnitRace, UnitJob } from '../core/State';

/**
 * 棋子工厂 - 创建棋子实例
 */
export class ChessFactory {
  private static unitTypes: Map<string, UnitTypeData> = new Map();
  private static skills: Map<string, SkillData> = new Map();
  
  /**
   * 注册棋子类型
   */
  static registerUnitType(type: UnitTypeData): void {
    this.unitTypes.set(type.id, type);
  }
  
  /**
   * 注册技能
   */
  static registerSkill(skill: SkillData): void {
    this.skills.set(skill.id, skill);
  }
  
  /**
   * 获取棋子类型
   */
  static getUnitType(id: string): UnitTypeData | undefined {
    return this.unitTypes.get(id);
  }
  
  /**
   * 获取技能
   */
  static getSkill(id: string): SkillData | undefined {
    return this.skills.get(id);
  }
  
  /**
   * 创建棋子实例
   */
  static createUnit(typeId: string, level: number = 1, star: 1 | 2 | 3 | 4 = 1): UnitInstance | null {
    const type = this.unitTypes.get(typeId);
    if (!type) {
      console.warn(`Unit type ${typeId} not found`);
      return null;
    }
    
    // 根据等级计算属性倍率
    const levelMultiplier = Math.pow(1.5, level - 1);
    
    // 星级倍率：升星显著提升属性
    // 1星=1.0x（基础）, 2星=1.8x, 3星=3.0x, 4星=5.0x（传说）
    const starMultiplier = star === 1 ? 1.0 : star === 2 ? 1.8 : star === 3 ? 3.0 : 5.0;
    
    // 计算初始属性（等级倍率 × 星级倍率）
    const combinedMultiplier = levelMultiplier * starMultiplier;
    const currentStats: BattleStats = {
      hp: Math.floor(type.baseStats.hp * combinedMultiplier),
      maxHp: Math.floor(type.baseStats.hp * combinedMultiplier),
      mana: 0,
      maxMana: type.baseStats.maxMana || 0,
      attack: Math.floor(type.baseStats.attack * combinedMultiplier),
      defense: Math.floor(type.baseStats.defense * combinedMultiplier),
      attackSpeed: type.baseStats.attackSpeed,
      moveSpeed: type.baseStats.moveSpeed,
      range: type.baseStats.range,
      crit: type.baseStats.crit,
      critDamage: type.baseStats.critDamage,
    };
    
    // 根据等级解锁技能
    const skills: string[] = [];
    for (const [unlockLevel, skillId] of Object.entries(type.skillUnlock)) {
      if (level >= parseInt(unlockLevel)) {
        skills.push(skillId);
      }
    }
    
    // 生成唯一ID
    const id = `${typeId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      id,
      typeId,
      level,
      star,
      job: type.job,
      position: undefined,
      currentStats,
      skills,
      equipment: {},
      buffs: [],
    };
  }
  
  /**
   * 克隆棋子实例
   */
  static cloneUnit(unit: UnitInstance): UnitInstance {
    return {
      ...unit,
      id: `${unit.typeId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      buffs: [...unit.buffs],
      equipment: { ...unit.equipment },
    };
  }
}

/**
 * 棋子移动帮助函数
 */
/**
 * 曼哈顿距离（网格移动步数）
 * 用于计算棋子在网格上从 A 到 B 需要走几步
 */
export function getManhattanDistance(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** @deprecated 请使用 getManhattanDistance */
export const getDistance = getManhattanDistance;

/**
 * 检查位置是否在战场范围内
 */
export function isPositionValid(pos: Position, boardWidth: number, boardHeight: number): boolean {
  return pos.x >= 0 && pos.x < boardWidth && pos.y >= 0 && pos.y < boardHeight;
}

/**
 * 欧几里得距离（连续空间直线距离）
 * 用于攻击范围、技能范围判断
 */
export function getEuclideanDistance(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 查找最近的目标（使用欧几里得距离）
 */
export function findNearestTarget(
  source: Position,
  targets: Position[]
): Position | null {
  if (targets.length === 0) return null;
  
  let nearest = targets[0];
  let minDist = getEuclideanDistance(source, nearest);
  
  for (let i = 1; i < targets.length; i++) {
    const dist = getEuclideanDistance(source, targets[i]);
    if (dist < minDist) {
      minDist = dist;
      nearest = targets[i];
    }
  }
  
  return nearest;
}

/**
 * 计算伤害
 */
export function calculateDamage(
  attack: number,
  defense: number,
  isCrit: boolean,
  critDamage: number
): number {
  let damage = attack * (1 - defense / (defense + 100)); // 护甲减伤公式
  if (isCrit) {
    damage *= critDamage;
  }
  return Math.max(1, Math.floor(damage)); // 最小伤害为1
}

/**
 * 随机触发技能效果
 */
export function tryTriggerSkill(
  skillId: string,
  source: UnitInstance,
  target: UnitInstance
): boolean {
  const skill = ChessFactory.getSkill(skillId);
  if (!skill || !skill.trigger) return false;
  
  // 检查触发概率
  if (skill.trigger.chance !== undefined) {
    if (Math.random() > skill.trigger.chance) {
      return false;
    }
  }
  
  // 检查触发条件
  if (skill.trigger.condition) {
    if (!skill.trigger.condition(source)) {
      return false;
    }
  }
  
  return true;
}
