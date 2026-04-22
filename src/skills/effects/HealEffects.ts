/**
 * 回复类技能效果 - 治疗、回血、护盾
 */

import { SkillEffect, SkillContext } from '../SkillEffect';

// ============================================================
// 击杀回血 - 吞噬（食尸鬼）
// ============================================================

export class DevourEffect implements SkillEffect {
  readonly skillId = 'skill_devour';

  /** 只在目标死亡时触发（击杀时回血） */
  canTrigger({ target }: SkillContext): boolean {
    return target.isDead;
  }

  execute({ source, level }: SkillContext): void {
    const healAmount = 80 + level * 40; // 120, 160, 200
    source.heal(healAmount);
  }
}

// ============================================================
// 被动：复活 - 圣骑士终极
// ============================================================

export class ResurrectionEffect implements SkillEffect {
  readonly skillId = 'skill_resurrection';

  /** 只在源单位死亡时触发一次 */
  canTrigger({ source }: SkillContext): boolean {
    // 只有首次死亡才触发（通过标记位判断）
    return source.isDead && !source.resurrected;
  }

  execute({ source, level }: SkillContext): void {
    const reviveHp = 0.3 + level * 0.1; // 40%, 50%, 60% HP 复活
    source.isDead = false;
    const maxHp = source.unit.currentStats.maxHp;
    source.unit.currentStats.hp = Math.floor(maxHp * reviveHp);

    // 标记已复活，避免无限复活
    source.resurrected = true;
  }
}

// ============================================================
// 神圣护盾 - 圣骑士主动（无敌状态）
// ============================================================

export class DivineShieldEffect implements SkillEffect {
  readonly skillId = 'skill_divine_shield';

  execute({ source, level }: SkillContext): void {
    const duration = 1500 + level * 500; // 2s, 2.5s, 3s
    source.addBuff({
      id: 'divine_shield',
      name: '神圣护盾',
      source: this.skillId,
      duration,
      effects: { defense: 9999 }, // 用超高护甲模拟无敌
    });
  }
}
