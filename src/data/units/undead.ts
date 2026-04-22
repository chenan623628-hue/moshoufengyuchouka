/**
 * 亡灵阵营棋子数据
 */

import { UnitTypeData, UnitJob, UnitRace } from '../../core/State';

export const undeadUnits: UnitTypeData[] = [
  // 1星 - 侍僧
  {
    id: 'ud_acolyte',
    name: '侍僧',
    icon: '💀',
    race: UnitRace.UNDEAD,
    star: 1,
    job: UnitJob.FARMER,
    baseStats: {
      hp: 180,
      maxHp: 180,
      mana: 0,
      maxMana: 0,
      attack: 15,
      defense: 0,
      attackSpeed: 0.6,
      moveSpeed: 1.0,
      range: 1,
      crit: 0.05,
      critDamage: 1.5,
    },
    skills: [],
    skillUnlock: {},
  },
  // 2星 - 食尸鬼
  {
    id: 'ud_ghoul',
    name: '食尸鬼',
    icon: '🧟',
    race: UnitRace.UNDEAD,
    star: 2,
    job: UnitJob.WARRIOR,
    baseStats: {
      hp: 420,
      maxHp: 420,
      mana: 0,
      maxMana: 0,
      attack: 40,
      defense: 4,
      attackSpeed: 1.1,
      moveSpeed: 1.5,
      range: 1,
      crit: 0.15,
      critDamage: 1.6,
    },
    skills: ['skill_frenzy'],
    skillUnlock: {
      2: 'skill_frenzy',
    },
  },
  // 3星 - 绞肉车
  {
    id: 'ud_meatwagon',
    name: '绞肉车',
    icon: '💀',
    race: UnitRace.UNDEAD,
    star: 3,
    job: UnitJob.RANGED,
    baseStats: {
      hp: 500,
      maxHp: 500,
      mana: 50,
      maxMana: 50,
      attack: 60,
      defense: 8,
      attackSpeed: 0.8,
      moveSpeed: 0.8,
      range: 3,
      crit: 0.1,
      critDamage: 1.5,
    },
    skills: ['skill_rot', 'skill_unholy_explosion'],
    skillUnlock: {
      2: 'skill_rot',
      3: 'skill_unholy_explosion',
    },
  },
  // 3星 - 冰霜巨龙
  {
    id: 'ud_frost_drake',
    name: '冰霜巨龙',
    icon: '🐲',
    race: UnitRace.UNDEAD,
    star: 3,
    job: UnitJob.FLYING,
    baseStats: {
      hp: 750,
      maxHp: 750,
      mana: 80,
      maxMana: 80,
      attack: 65,
      defense: 12,
      attackSpeed: 0.9,
      moveSpeed: 2.2,
      range: 2,
      crit: 0.2,
      critDamage: 1.7,
    },
    skills: ['skill_frost_breath', 'skill_frost_armor'],
    skillUnlock: {
      2: 'skill_frost_breath',
      3: 'skill_frost_armor',
    },
  },
  // 4星 - 传说：巫妖
  {
    id: 'ud_lich',
    name: '巫妖',
    icon: '☠️',
    race: UnitRace.UNDEAD,
    star: 4,
    job: UnitJob.RANGED,
    baseStats: {
      hp: 900,
      maxHp: 900,
      mana: 200,
      maxMana: 200,
      attack: 100,
      defense: 12,
      attackSpeed: 0.8,
      moveSpeed: 0.9,
      range: 3,
      crit: 0.2,
      critDamage: 2.0,
    },
    skills: ['skill_frost_nova', 'skill_chain_frost', 'skill_death_coil'],
    skillUnlock: {
      1: 'skill_frost_nova',
      2: 'skill_chain_frost',
      3: 'skill_death_coil',
    },
  },
];

export default undeadUnits;
