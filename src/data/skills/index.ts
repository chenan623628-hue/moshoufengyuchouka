/**
 * 技能数据 - 所有技能定义
 */

import { SkillData, SkillType, SkillTriggerEvent } from '../../core/State';
import { ChessFactory } from '../../entities/Chess';

// ==================== 人类技能 ====================

export const skill_shield_bash: SkillData = {
  id: 'skill_shield_bash',
  name: '盾击',
  type: SkillType.TRIGGER,
  description: '攻击时20%概率晕眩目标1秒',
  levelEffects: {
    2: { value: 20, duration: 1000 },
    3: { value: 30, duration: 1000 },
    4: { value: 40, duration: 1500 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.2,
  },
};

export const skill_cyclone: SkillData = {
  id: 'skill_cyclone',
  name: '旋风',
  type: SkillType.TRIGGER,
  description: '攻击时30%概率将目标击飞2秒',
  levelEffects: {
    2: { value: 30, duration: 2000 },
    3: { value: 40, duration: 2500 },
    4: { value: 50, duration: 3000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.3,
  },
};

export const skill_charge: SkillData = {
  id: 'skill_charge',
  name: '冲锋',
  type: SkillType.PASSIVE,
  description: '提升移动速度和攻击速度',
  levelEffects: {
    2: { value: 20 },
    3: { value: 30 },
    4: { value: 50 },
  },
};

export const skill_holy_strike: SkillData = {
  id: 'skill_holy_strike',
  name: '神圣打击',
  type: SkillType.TRIGGER,
  description: '攻击时15%概率造成额外神圣伤害',
  levelEffects: {
    3: { value: 50 },
    4: { value: 80 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.15,
  },
};

// ==================== 兽族技能 ====================

export const skill_ensnare: SkillData = {
  id: 'skill_ensnare',
  name: '诱捕',
  type: SkillType.TRIGGER,
  description: '攻击时25%概率使目标定身2秒',
  levelEffects: {
    2: { value: 25, duration: 2000 },
    3: { value: 35, duration: 2500 },
    4: { value: 45, duration: 3000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.25,
  },
};

export const skill_warstomp: SkillData = {
  id: 'skill_warstomp',
  name: '战争践踏',
  type: SkillType.TRIGGER,
  description: '攻击时20%概率晕眩周围所有敌人',
  levelEffects: {
    2: { value: 20, duration: 1500 },
    3: { value: 30, duration: 2000 },
    4: { value: 40, duration: 2500 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.2,
  },
};

export const skill_endurance: SkillData = {
  id: 'skill_endurance',
  name: '耐久',
  type: SkillType.PASSIVE,
  description: '提升最大生命值和防御',
  levelEffects: {
    3: { value: 20 },
    4: { value: 35 },
  },
};

export const skill_devour: SkillData = {
  id: 'skill_devour',
  name: '吞噬',
  type: SkillType.TRIGGER,
  description: '击杀敌人时恢复生命值',
  levelEffects: {
    2: { value: 30 },
    3: { value: 50 },
    4: { value: 80 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_KILL,
    chance: 1.0,
  },
};

export const skill_tribute: SkillData = {
  id: 'skill_tribute',
  name: '贡品',
  type: SkillType.PASSIVE,
  description: '每5秒为所有友军恢复生命',
  levelEffects: {
    3: { value: 10, duration: 5000 },
    4: { value: 20, duration: 5000 },
  },
};

// ==================== 亡灵技能 ====================

export const skill_frenzy: SkillData = {
  id: 'skill_frenzy',
  name: '狂暴',
  type: SkillType.PASSIVE,
  description: '生命值低于50%时攻击速度提升',
  levelEffects: {
    2: { value: 30 },
    3: { value: 50 },
    4: { value: 80 },
  },
};

export const skill_rot: SkillData = {
  id: 'skill_rot',
  name: '腐烂',
  type: SkillType.TRIGGER,
  description: '攻击时使目标受到持续伤害',
  levelEffects: {
    2: { value: 10, duration: 3000 },
    3: { value: 20, duration: 3000 },
    4: { value: 30, duration: 4000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.3,
  },
};

export const skill_unholy_explosion: SkillData = {
  id: 'skill_unholy_explosion',
  name: '邪恶爆发',
  type: SkillType.TRIGGER,
  description: '死亡时对周围造成伤害',
  levelEffects: {
    3: { value: 100 },
    4: { value: 150 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_DEAD,
    chance: 1.0,
  },
};

export const skill_frost_breath: SkillData = {
  id: 'skill_frost_breath',
  name: '冰息',
  type: SkillType.TRIGGER,
  description: '攻击时使目标减速',
  levelEffects: {
    2: { value: 25, duration: 3000 },
    3: { value: 35, duration: 3000 },
    4: { value: 50, duration: 4000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.4,
  },
};

export const skill_frost_armor: SkillData = {
  id: 'skill_frost_armor',
  name: '冰甲',
  type: SkillType.PASSIVE,
  description: '提升防御并减速攻击者',
  levelEffects: {
    3: { value: 15 },
    4: { value: 25 },
  },
};

// ==================== 暗夜精灵技能 ====================

export const skill_poison_arrow: SkillData = {
  id: 'skill_poison_arrow',
  name: '毒箭',
  type: SkillType.TRIGGER,
  description: '攻击时使目标中毒',
  levelEffects: {
    2: { value: 8, duration: 3000 },
    3: { value: 15, duration: 3000 },
    4: { value: 25, duration: 4000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.35,
  },
};

export const skill_entangle: SkillData = {
  id: 'skill_entangle',
  name: '缠绕',
  type: SkillType.TRIGGER,
  description: '攻击时30%概率定身目标',
  levelEffects: {
    2: { value: 30, duration: 2000 },
    3: { value: 40, duration: 2500 },
    4: { value: 50, duration: 3000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.3,
  },
};

export const skill_roots: SkillData = {
  id: 'skill_roots',
  name: '扎根',
  type: SkillType.PASSIVE,
  description: '提升防御和生命恢复',
  levelEffects: {
    3: { value: 20 },
    4: { value: 35 },
  },
};

export const skill_bash: SkillData = {
  id: 'skill_bash',
  name: '重击',
  type: SkillType.TRIGGER,
  description: '攻击时20%概率晕眩',
  levelEffects: {
    2: { value: 20, duration: 1500 },
    3: { value: 30, duration: 2000 },
    4: { value: 40, duration: 2500 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.2,
  },
};

export const skill_frenzied: SkillData = {
  id: 'skill_frenzied',
  name: '狂乱',
  type: SkillType.PASSIVE,
  description: '生命值越低攻击越高',
  levelEffects: {
    3: { value: 30 },
    4: { value: 50 },
  },
};

// ==================== Boss技能 ====================

export const skill_boss_regen: SkillData = {
  id: 'skill_boss_regen',
  name: '再生',
  type: SkillType.PASSIVE,
  description: '每3秒恢复10%最大生命',
  levelEffects: {
    2: { value: 10, duration: 3000 },
    3: { value: 15, duration: 3000 },
    4: { value: 20, duration: 3000 },
  },
};

export const skill_boss_smash: SkillData = {
  id: 'skill_boss_smash',
  name: '碎裂打击',
  type: SkillType.TRIGGER,
  description: '攻击时造成范围伤害',
  levelEffects: {
    2: { value: 50 },
    3: { value: 80 },
    4: { value: 120 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.3,
  },
};

export const skill_boss_fire: SkillData = {
  id: 'skill_boss_fire',
  name: '火焰吐息',
  type: SkillType.TRIGGER,
  description: '喷吐火焰造成持续伤害',
  levelEffects: {
    2: { value: 20, duration: 3000 },
    3: { value: 35, duration: 3000 },
    4: { value: 50, duration: 4000 },
  },
  trigger: {
    event: SkillTriggerEvent.ON_ATTACK,
    chance: 0.4,
  },
};

export const skill_boss_frost: SkillData = {
  id: 'skill_boss_frost',
  name: '冰霜领域',
  type: SkillType.PASSIVE,
  description: '降低周围敌人攻速',
  levelEffects: {
    2: { value: 20 },
    3: { value: 30 },
    4: { value: 50 },
  },
};

// ==================== 技能导出 ====================

const allSkills: SkillData[] = [
  // 人类
  skill_shield_bash,
  skill_cyclone,
  skill_charge,
  skill_holy_strike,
  // 兽族
  skill_ensnare,
  skill_warstomp,
  skill_endurance,
  skill_devour,
  skill_tribute,
  // 亡灵
  skill_frenzy,
  skill_rot,
  skill_unholy_explosion,
  skill_frost_breath,
  skill_frost_armor,
  // 暗夜精灵
  skill_poison_arrow,
  skill_entangle,
  skill_roots,
  skill_bash,
  skill_frenzied,
  // Boss
  skill_boss_regen,
  skill_boss_smash,
  skill_boss_fire,
  skill_boss_frost,
];

/**
 * 初始化所有技能数据
 */
export function initSkillData(): void {
  for (const skill of allSkills) {
    ChessFactory.registerSkill(skill);
  }
  console.log(`[Data] 已加载 ${allSkills.length} 个技能`);
}

export default allSkills;
