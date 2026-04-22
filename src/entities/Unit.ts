/**
 * 战斗单位 - 战场上的单位实例
 */

import { UnitInstance, BattleStats, Position, BuffInstance } from '../core/State';
import { calculateDamage } from './Chess';

export class BattleUnit {
  public unit: UnitInstance;
  public team: 'player' | 'enemy';
  public position: Position;
  public target: Position | null = null;
  public attackCooldown: number = 0;
  public isDead: boolean = false;
  public resurrected: boolean = false;
  
  // 原始属性快照（战斗开始时保存，用于恢复HP）
  public originalMaxHp: number;
  
  constructor(unit: UnitInstance, team: 'player' | 'enemy', position: Position) {
    // 深拷贝属性，避免直接修改原始数据
    this.unit = {
      ...unit,
      currentStats: { ...unit.currentStats },
      buffs: [],
    };
    this.team = team;
    this.position = { ...position };
    this.originalMaxHp = this.unit.currentStats.maxHp;
  }
  
  /**
   * 获取当前属性(含Buff)
   */
  getEffectiveStats(): BattleStats {
    const stats = { ...this.unit.currentStats };
    
    // 应用Buff效果
    for (const buff of this.unit.buffs) {
      if (buff.effects.attack) stats.attack += buff.effects.attack;
      if (buff.effects.defense) stats.defense += buff.effects.defense;
      if (buff.effects.attackSpeed) stats.attackSpeed += buff.effects.attackSpeed;
      if (buff.effects.moveSpeed) stats.moveSpeed += buff.effects.moveSpeed;
      if (buff.effects.crit) stats.crit += buff.effects.crit;
    }
    
    return stats;
  }
  
  /**
   * 受到伤害
   */
  takeDamage(damage: number): void {
    this.unit.currentStats.hp = Math.max(0, this.unit.currentStats.hp - damage);
    if (this.unit.currentStats.hp <= 0) {
      this.isDead = true;
    }
  }
  
  /**
   * 治疗
   */
  heal(amount: number): void {
    this.unit.currentStats.hp = Math.min(
      this.unit.currentStats.maxHp,
      this.unit.currentStats.hp + amount
    );
  }
  
  /**
   * 添加Buff
   */
  addBuff(buff: BuffInstance): void {
    // 检查是否同名Buff可叠加
    const existing = this.unit.buffs.find(b => b.id === buff.id);
    if (existing) {
      existing.duration = Math.max(existing.duration, buff.duration);
      // 增强效果
      for (const [key, value] of Object.entries(buff.effects)) {
        existing.effects[key] = (existing.effects[key] || 0) + value;
      }
    } else {
      this.unit.buffs.push(buff);
    }
  }
  
  /**
   * 更新Buff
   */
  updateBuffs(dt: number): void {
    for (let i = this.unit.buffs.length - 1; i >= 0; i--) {
      const buff = this.unit.buffs[i];
      buff.duration -= dt * 1000;
      if (buff.duration <= 0) {
        this.unit.buffs.splice(i, 1);
      }
    }
  }
  
  /**
   * 移动 - 使用网格坐标系统，moveSpeed表示每秒移动几个格子
   */
  move(direction: Position, dt: number): void {
    const stats = this.getEffectiveStats();
    const speed = stats.moveSpeed * dt; // 格子/秒
    
    this.position.x += direction.x * speed;
    this.position.y += direction.y * speed;
  }
  
  /**
   * 获取移动方向(指向目标)，返回归一化方向向量
   */
  getDirectionTo(target: Position): Position {
    const dx = target.x - this.position.x;
    const dy = target.y - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist === 0) return { x: 0, y: 0 };
    
    return {
      x: dx / dist,
      y: dy / dist,
    };
  }
  
  /**
   * 检查是否可以攻击目标（使用欧几里得距离）
   */
  canAttack(target: BattleUnit): boolean {
    const stats = this.getEffectiveStats();
    const dx = this.position.x - target.position.x;
    const dy = this.position.y - target.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist <= stats.range;
  }
  
  /**
   * 执行攻击（使用护甲减伤公式）
   */
  attack(target: BattleUnit): number {
    const stats = this.getEffectiveStats();
    const targetStats = target.getEffectiveStats();
    
    // 暴击判定
    const isCrit = Math.random() < stats.crit;
    
    // 使用护甲减伤公式
    const damage = calculateDamage(
      stats.attack,
      targetStats.defense,
      isCrit,
      stats.critDamage
    );
    
    target.takeDamage(damage);
    return damage;
  }
  
  /**
   * 治疗友军
   */
  healTarget(target: BattleUnit): number {
    const stats = this.getEffectiveStats();
    // 治疗量 = 攻击力的60%
    const healAmount = Math.floor(stats.attack * 0.6);
    target.heal(healAmount);
    return healAmount;
  }
  
  /**
   * 恢复到满血（战斗结束后调用）
   */
  restoreHp(): void {
    this.unit.currentStats.hp = this.originalMaxHp;
    this.unit.buffs = [];
  }
  
  /**
   * 获取战场位置(网格坐标)
   */
  getGridPosition(): Position {
    return {
      x: Math.floor(this.position.x),
      y: Math.floor(this.position.y),
    };
  }
}
