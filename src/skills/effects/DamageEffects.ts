/**
 * 伤害类技能效果 - 毒、圣光打击、范围爆炸、Boss 技能
 */

import { SkillEffect, SkillContext } from '../SkillEffect';

// ============================================================
// 持续伤害 - 毒箭（猎手）、腐烂（亡灵）
// ============================================================

export class PoisonArrowEffect implements SkillEffect {
  readonly skillId = 'skill_poison_arrow';

  execute({ target, level }: SkillContext): void {
    const damage = 5 + level * 3; // 8, 11, 14 每秒
    const duration = 3000;
    target.addBuff({
      id: 'poison',
      name: '中毒',
      source: this.skillId,
      duration,
      effects: { attack: -damage }, // 降低攻击力模拟持续中毒（简化版）
    });
  }
}

export class RotEffect implements SkillEffect {
  readonly skillId = 'skill_rot';

  execute({ target, level }: SkillContext): void {
    const defense = -3 - level * 2; // -5, -7, -9 防御
    const duration = 4000;
    target.addBuff({
      id: 'rot',
      name: '腐烂',
      source: this.skillId,
      duration,
      effects: { defense },
    });
  }
}

// ============================================================
// 直接额外伤害 - 圣光打击（骑士）
// ============================================================

export class HolyStrikeEffect implements SkillEffect {
  readonly skillId = 'skill_holy_strike';

  execute({ source, target, level }: SkillContext): void {
    // 圣光伤害 = 攻击力的 20~40%
    const ratio = 0.2 + level * 0.1;
    const stats = source.getEffectiveStats();
    const bonusDamage = Math.floor(stats.attack * ratio);
    target.takeDamage(bonusDamage);
  }
}

// ============================================================
// 死亡爆炸 - 亡语爆炸（亡灵）
// ============================================================

export class UnholyExplosionEffect implements SkillEffect {
  readonly skillId = 'skill_unholy_explosion';

  /** 只在源单位死亡时触发 */
  canTrigger({ source }: SkillContext): boolean {
    return source.isDead;
  }

  execute({ source, allUnits, level }: SkillContext): void {
    const explosionRange = 2;
    const damage = 30 + level * 20; // 50, 70, 90

    const enemies = allUnits.filter(u =>
      u.team !== source.team &&
      !u.isDead &&
      this.distanceTo(source.position, u.position) <= explosionRange
    );

    enemies.forEach(enemy => enemy.takeDamage(damage));
  }

  private distanceTo(
    a: { x: number; y: number },
    b: { x: number; y: number }
  ): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }
}

// ============================================================
// Boss 范围攻击
// ============================================================

export class BossSmashEffect implements SkillEffect {
  readonly skillId = 'skill_boss_smash';

  execute({ source, allUnits, level }: SkillContext): void {
    const smashRange = 1.5;
    const damage = 50 + level * 30;

    const enemies = allUnits.filter(u =>
      u.team !== source.team &&
      !u.isDead &&
      this.distanceTo(source.position, u.position) <= smashRange
    );

    enemies.forEach(enemy => enemy.takeDamage(damage));
  }

  private distanceTo(
    a: { x: number; y: number },
    b: { x: number; y: number }
  ): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }
}

// ============================================================
// 通用 AOE 效果（可配置参数，供多种 Boss 技能复用）
// ============================================================

export class AoeEffect implements SkillEffect {
  constructor(
    public readonly skillId: string,
    private readonly range: number,
    private readonly baseDamage: number,
    private readonly damagePerLevel: number = 20,
  ) {}

  execute({ source, allUnits, level }: SkillContext): void {
    const damage = this.baseDamage + this.damagePerLevel * (level - 1);

    allUnits
      .filter(u =>
        u.team !== source.team &&
        !u.isDead &&
        Math.sqrt((u.position.x - source.position.x) ** 2 +
                  (u.position.y - source.position.y) ** 2) <= this.range
      )
      .forEach(u => u.takeDamage(damage));
  }
}
