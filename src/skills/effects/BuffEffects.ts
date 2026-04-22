/**
 * 增益类技能效果 - 提升自身或友军属性
 */

import { SkillEffect, SkillContext } from '../SkillEffect';

// ============================================================
// 被动：狂暴 - HP 低于 50% 时提升攻速（兽族单位）
// ============================================================

export class FrenzyEffect implements SkillEffect {
  readonly skillId = 'skill_frenzy';

  canTrigger({ source }: SkillContext): boolean {
    const stats = source.getEffectiveStats();
    // 触发条件：HP < 50% 且当前没有狂暴 buff
    return (
      stats.hp < stats.maxHp * 0.5 &&
      !source.unit.buffs.some(b => b.id === 'frenzy')
    );
  }

  execute({ source, level }: SkillContext): void {
    const attackSpeedBonus = 0.3 + level * 0.2; // +50%, +70%, +90%
    source.addBuff({
      id: 'frenzy',
      name: '狂暴',
      source: this.skillId,
      duration: 3000,
      effects: { attackSpeed: attackSpeedBonus },
    });
  }
}

// 狂怒（另一个版本，血量越低越强）
export class FrenziedEffect implements SkillEffect {
  readonly skillId = 'skill_frenzied';

  canTrigger({ source }: SkillContext): boolean {
    const stats = source.getEffectiveStats();
    return (
      stats.hp < stats.maxHp * 0.5 &&
      !source.unit.buffs.some(b => b.id === 'frenzy')
    );
  }

  execute({ source, level }: SkillContext): void {
    const stats = source.getEffectiveStats();
    // 血量越低加成越高
    const missingHpRatio = 1 - stats.hp / stats.maxHp;
    const attackBonus = missingHpRatio * (0.5 + level * 0.2);
    source.addBuff({
      id: 'frenzy',
      name: '狂怒',
      source: this.skillId,
      duration: 2000,
      effects: { attack: Math.floor(stats.attack * attackBonus) },
    });
  }
}

// ============================================================
// 冲锋 - 骑士主动（提升攻击力）
// ============================================================

export class ChargeEffect implements SkillEffect {
  readonly skillId = 'skill_charge';

  execute({ source, level }: SkillContext): void {
    const stats = source.getEffectiveStats();
    const atkBonus = Math.floor(stats.attack * (0.4 + level * 0.2));
    const duration = 1500;
    source.addBuff({
      id: 'charge',
      name: '冲锋',
      source: this.skillId,
      duration,
      effects: { attack: atkBonus },
    });
  }
}

// ============================================================
// 旋风斩 - 狮鹫骑士主动（对周围造成伤害）
// ============================================================

export class CycloneEffect implements SkillEffect {
  readonly skillId = 'skill_cyclone';

  execute({ source, allUnits, level }: SkillContext): void {
    const range = 1.5;
    const stats = source.getEffectiveStats();
    const damage = Math.floor(stats.attack * (0.8 + level * 0.2));

    allUnits
      .filter(u =>
        u.team !== source.team &&
        !u.isDead &&
        Math.sqrt((u.position.x - source.position.x) ** 2 +
                  (u.position.y - source.position.y) ** 2) <= range
      )
      .forEach(u => u.takeDamage(damage));
  }
}
