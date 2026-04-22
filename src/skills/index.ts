/**
 * 技能系统初始化入口
 *
 * 在游戏启动时调用 initSkillEffects() 注册所有技能效果
 *
 * 【扩展指南】新增技能的步骤：
 * 1. 在 effects/ 目录创建新文件（如 effects/TeleportEffect.ts）
 * 2. 实现 SkillEffect 接口
 * 3. 在本文件的 initSkillEffects() 中 import 并 register
 * 4. 完成！不需要修改 Battle.ts 或任何其他文件
 */

import { SkillRegistry } from './SkillEffect';

// 控制类
import {
  ShieldBashEffect,
  EnsnareEffect,
  EntangleEffect,
  FrostBreathEffect,
  FrostArmorEffect,
} from './effects/ControlEffects';

// 伤害类
import {
  PoisonArrowEffect,
  RotEffect,
  HolyStrikeEffect,
  UnholyExplosionEffect,
  BossSmashEffect,
  AoeEffect,
} from './effects/DamageEffects';

// 回复类
import {
  DevourEffect,
  ResurrectionEffect,
  DivineShieldEffect,
} from './effects/HealEffects';

// 增益类
import {
  FrenzyEffect,
  FrenziedEffect,
  ChargeEffect,
  CycloneEffect,
} from './effects/BuffEffects';

/**
 * 初始化并注册所有技能效果
 * 应在游戏数据加载阶段调用（initGameData 之后）
 */
export function initSkillEffects(): void {
  if (SkillRegistry.initialized) return;

  SkillRegistry.register(
    // 控制
    new ShieldBashEffect(),
    new EnsnareEffect(),
    new EntangleEffect(),
    new FrostBreathEffect(),
    new FrostArmorEffect(),

    // 伤害
    new PoisonArrowEffect(),
    new RotEffect(),
    new HolyStrikeEffect(),
    new UnholyExplosionEffect(),
    new BossSmashEffect(),

    // 回复
    new DevourEffect(),
    new ResurrectionEffect(),
    new DivineShieldEffect(),

    // 增益
    new FrenzyEffect(),
    new FrenziedEffect(),
    new ChargeEffect(),
    new CycloneEffect(),
  );

  SkillRegistry.markInitialized();

  console.log(
    `[SkillRegistry] 已注册 ${SkillRegistry.getRegisteredIds().length} 个技能效果:`,
    SkillRegistry.getRegisteredIds().join(', ')
  );
}

export { SkillRegistry } from './SkillEffect';
export type { SkillEffect, SkillContext } from './SkillEffect';
