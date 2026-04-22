/**
 * 兽族阵营棋子数据
 */

import { UnitTypeData, UnitJob, UnitRace } from '../../core/State';

export const orcUnits: UnitTypeData[] = [
  // 1星 - 苦工
  {
    id: 'or_peon',
    name: '苦工',
    icon: '⛏️',
    race: UnitRace.ORC,
    star: 1,
    job: UnitJob.FARMER,
    baseStats: {
      hp: 220,
      maxHp: 220,
      mana: 0,
      maxMana: 0,
      attack: 14,
      defense: 1,
      attackSpeed: 0.5,
      moveSpeed: 1.0,
      range: 1,
      crit: 0.05,
      critDamage: 1.5,
    },
    skills: [],
    skillUnlock: {},
  },
  // 2星 - 狼骑兵
  {
    id: 'or_raider',
    name: '狼骑兵',
    icon: '🐺',
    race: UnitRace.ORC,
    star: 2,
    job: UnitJob.HUNTER,
    baseStats: {
      hp: 380,
      maxHp: 380,
      mana: 0,
      maxMana: 0,
      attack: 45,
      defense: 5,
      attackSpeed: 1.0,
      moveSpeed: 1.8,
      range: 1,
      crit: 0.15,
      critDamage: 1.5,
    },
    skills: ['skill_ensnare'],
    skillUnlock: {
      2: 'skill_ensnare',
    },
  },
  // 3星 - 牛头人
  {
    id: 'or_tauren',
    name: '牛头人',
    icon: '🐂',
    race: UnitRace.ORC,
    star: 3,
    job: UnitJob.TANK,
    baseStats: {
      hp: 900,
      maxHp: 900,
      mana: 50,
      maxMana: 50,
      attack: 50,
      defense: 20,
      attackSpeed: 0.6,
      moveSpeed: 1.0,
      range: 1,
      crit: 0.1,
      critDamage: 1.5,
    },
    skills: ['skill_warstomp', 'skill_endurance'],
    skillUnlock: {
      2: 'skill_warstomp',
      3: 'skill_endurance',
    },
  },
  // 3星 - 科多兽
  {
    id: 'or_kodo',
    name: '科多兽',
    icon: '🦏',
    race: UnitRace.ORC,
    star: 3,
    job: UnitJob.SUPPORT,
    baseStats: {
      hp: 700,
      maxHp: 700,
      mana: 100,
      maxMana: 100,
      attack: 40,
      defense: 12,
      attackSpeed: 0.7,
      moveSpeed: 1.2,
      range: 2,
      crit: 0.1,
      critDamage: 1.5,
    },
    skills: ['skill_devour', 'skill_tribute'],
    skillUnlock: {
      2: 'skill_devour',
      3: 'skill_tribute',
    },
  },
  // 4星 - 传说：剑圣
  {
    id: 'or_blademaster',
    name: '剑圣',
    icon: '🥷',
    race: UnitRace.ORC,
    star: 4,
    job: UnitJob.WARRIOR,
    baseStats: {
      hp: 1200,
      maxHp: 1200,
      mana: 80,
      maxMana: 80,
      attack: 130,
      defense: 15,
      attackSpeed: 1.2,
      moveSpeed: 2.0,
      range: 1,
      crit: 0.3,
      critDamage: 2.5,
    },
    skills: ['skill_critical_strike', 'skill_wind_walk', 'skill_bladestorm'],
    skillUnlock: {
      1: 'skill_critical_strike',
      2: 'skill_wind_walk',
      3: 'skill_bladestorm',
    },
  },
];

export default orcUnits;
