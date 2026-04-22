/**
 * 控制类技能效果 - 眩晕、定根、减速
 *
 * 这些技能的共同点：施加负面 Buff 影响目标行动能力
 */

import { SkillEffect, SkillContext } from '../SkillEffect';

// ============================================================
// 眩晕 - 盾牌猛击（步兵）
// ============================================================

export class ShieldBashEffect implements SkillEffect {
  readonly skillId = 'skill_shield_bash';

  execute({ target, level }: SkillContext): void {
    const duration = 800 + level * 200; // 1s, 1.2s, 1.4s
    target.addBuff({
      id: 'stun',
      name: '眩晕',
      source: this.skillId,
      duration,
      effects: { attackSpeed: -999 }, // 完全无法攻击
    });
  }
}

// ============================================================
// 定根 - 捕捉网（猎手）、缠绕（德鲁伊）
// ============================================================

export class EnsnareEffect implements SkillEffect {
  readonly skillId = 'skill_ensnare';

  execute({ target, level }: SkillContext): void {
    const duration = 1500 + level * 500; // 2s, 2.5s, 3s
    target.addBuff({
      id: 'root',
      name: '定身',
      source: this.skillId,
      duration,
      effects: { moveSpeed: -999 }, // 完全无法移动
    });
  }
}

export class EntangleEffect implements SkillEffect {
  readonly skillId = 'skill_entangle';

  execute({ target, level }: SkillContext): void {
    const duration = 2000 + level * 500;
    target.addBuff({
      id: 'root',
      name: '缠绕',
      source: this.skillId,
      duration,
      effects: { moveSpeed: -999 },
    });
  }
}

// ============================================================
// 减速 - 冰霜呼吸、冰甲术
// ============================================================

export class FrostBreathEffect implements SkillEffect {
  readonly skillId = 'skill_frost_breath';

  execute({ target, level }: SkillContext): void {
    const slowAmount = 0.3 + level * 0.1; // 减速 40%, 50%, 60%
    const duration = 2000 + level * 500;
    target.addBuff({
      id: 'slow_frost',
      name: '冰霜减速',
      source: this.skillId,
      duration,
      effects: { moveSpeed: -slowAmount },
    });
  }
}

export class FrostArmorEffect implements SkillEffect {
  readonly skillId = 'skill_frost_armor';

  // 冰甲被攻击时反弹减速（触发型）
  execute({ source, target, level }: SkillContext): void {
    const slowAmount = 0.2 + level * 0.1;
    const duration = 1500;
    // 对攻击者施加减速（source 被作为"受击者"传入，target 是攻击者）
    target.addBuff({
      id: 'slow_frost',
      name: '冰甲反弹',
      source: this.skillId,
      duration,
      effects: { moveSpeed: -slowAmount, attackSpeed: -slowAmount },
    });
  }
}
