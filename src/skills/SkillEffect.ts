/**
 * 技能效果接口定义 - 策略模式（Strategy Pattern）
 *
 * 解决原有问题：
 * - 原 Battle.ts 中所有技能逻辑集中在一个巨型 switch-case 里（L380-445）
 * - 每次新增技能都需要修改 Battle.ts，违反开闭原则
 *
 * 新架构：
 * - 每个技能效果是独立的类，实现 SkillEffect 接口
 * - 新增技能只需：1. 创建新文件  2. 在 registry 中注册  3. 不修改任何现有代码
 *
 * 用法示例：
 * ```ts
 * // 注册
 * SkillRegistry.register(new StunEffect());
 *
 * // 执行
 * SkillRegistry.execute('skill_shield_bash', {
 *   source: attackerUnit,
 *   target: defenderUnit,
 *   allUnits: [...playerUnits, ...enemyUnits],
 *   level: 2,
 * });
 * ```
 */

import type { BattleUnit } from '../entities/Unit';

/**
 * 技能执行上下文
 * 包含技能执行时需要的所有信息
 */
export interface SkillContext {
  /** 技能来源单位（施法者） */
  source: BattleUnit;
  /** 主要目标单位 */
  target: BattleUnit;
  /** 战场上的所有单位（AOE 技能需要） */
  allUnits: BattleUnit[];
  /** 技能等级（影响数值，通常 1-3） */
  level: number;
}

/**
 * 技能效果接口
 * 每种技能效果实现此接口
 */
export interface SkillEffect {
  /**
   * 技能唯一 ID，与数据层 SkillData.id 对应
   */
  readonly skillId: string;

  /**
   * 执行技能效果（核心方法）
   * 注意：不应修改 context 中的 source/target 引用，
   * 通过 addBuff/takeDamage 等方法修改单位状态
   */
  execute(context: SkillContext): void;

  /**
   * 可选：检查是否满足触发条件
   * 返回 false 时不执行 execute
   * 默认总是可以触发
   */
  canTrigger?(context: SkillContext): boolean;
}

/**
 * 技能注册表
 * 维护 skillId → SkillEffect 的映射
 */
export class SkillRegistry {
  private static readonly effects = new Map<string, SkillEffect>();
  private static isInitialized = false;

  /**
   * 注册一个或多个技能效果
   */
  static register(...effects: SkillEffect[]): void {
    effects.forEach(effect => {
      if (this.effects.has(effect.skillId)) {
        console.warn(`[SkillRegistry] 技能 "${effect.skillId}" 已注册，将被覆盖`);
      }
      this.effects.set(effect.skillId, effect);
    });
  }

  /**
   * 执行技能效果
   * @returns 是否成功执行
   */
  static execute(skillId: string, context: SkillContext): boolean {
    const effect = this.effects.get(skillId);
    if (!effect) {
      // 不打 warn，因为被动技能可能没有对应效果
      return false;
    }

    // 检查触发条件
    if (effect.canTrigger && !effect.canTrigger(context)) {
      return false;
    }

    try {
      effect.execute(context);
      return true;
    } catch (err) {
      console.error(`[SkillRegistry] 技能 "${skillId}" 执行异常:`, err);
      return false;
    }
  }

  /**
   * 检查技能是否已注册
   */
  static has(skillId: string): boolean {
    return this.effects.has(skillId);
  }

  /**
   * 获取所有已注册的技能 ID（调试用）
   */
  static getRegisteredIds(): string[] {
    return [...this.effects.keys()];
  }

  static markInitialized(): void {
    this.isInitialized = true;
  }

  static get initialized(): boolean {
    return this.isInitialized;
  }
}
