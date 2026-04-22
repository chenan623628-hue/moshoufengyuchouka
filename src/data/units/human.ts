/**
 * 人类阵营棋子数据
 */

import { UnitTypeData, UnitJob, UnitRace } from '../../core/State';

export const humanUnits: UnitTypeData[] = [
  // 1星 - 农民
  {
    id: 'hu_peasant',
    name: '农民',
    icon: '👨‍🌾',
    race: UnitRace.HUMAN,
    star: 1,
    job: UnitJob.FARMER,
    baseStats: {
      hp: 200,
      maxHp: 200,
      mana: 0,
      maxMana: 0,
      attack: 12,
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
  // 2星 - 步兵
  {
    id: 'hu_footman',
    name: '步兵',
    icon: '🗡️',
    race: UnitRace.HUMAN,
    star: 2,
    job: UnitJob.WARRIOR,
    baseStats: {
      hp: 400,
      maxHp: 400,
      mana: 0,
      maxMana: 0,
      attack: 35,
      defense: 8,
      attackSpeed: 0.8,
      moveSpeed: 1.2,
      range: 1,
      crit: 0.1,
      critDamage: 1.5,
    },
    skills: ['skill_shield_bash'],
    skillUnlock: {
      2: 'skill_shield_bash',
    },
  },
  // 3星 - 狮鹫
  {
    id: 'hu_gryphon',
    name: '狮鹫',
    icon: '🦅',
    race: UnitRace.HUMAN,
    star: 3,
    job: UnitJob.FLYING,
    baseStats: {
      hp: 600,
      maxHp: 600,
      mana: 50,
      maxMana: 50,
      attack: 55,
      defense: 10,
      attackSpeed: 1.0,
      moveSpeed: 2.5,
      range: 1,
      crit: 0.2,
      critDamage: 1.6,
    },
    skills: ['skill_cyclone'],
    skillUnlock: {
      2: 'skill_cyclone',
    },
  },
  // 3星 - 骑士
  {
    id: 'hu_knight',
    name: '骑士',
    icon: '🏇',
    race: UnitRace.HUMAN,
    star: 3,
    job: UnitJob.WARRIOR,
    baseStats: {
      hp: 800,
      maxHp: 800,
      mana: 0,
      maxMana: 0,
      attack: 70,
      defense: 15,
      attackSpeed: 0.9,
      moveSpeed: 1.8,
      range: 1,
      crit: 0.15,
      critDamage: 1.8,
    },
    skills: ['skill_charge', 'skill_holy_strike'],
    skillUnlock: {
      2: 'skill_charge',
      3: 'skill_holy_strike',
    },
  },
  // 4星 - 传说：圣骑士
  {
    id: 'hu_paladin',
    name: '圣骑士',
    icon: '⚔️',
    race: UnitRace.HUMAN,
    star: 4,
    job: UnitJob.TANK,
    baseStats: {
      hp: 1400,
      maxHp: 1400,
      mana: 120,
      maxMana: 120,
      attack: 90,
      defense: 28,
      attackSpeed: 0.8,
      moveSpeed: 1.3,
      range: 1,
      crit: 0.15,
      critDamage: 2.0,
    },
    skills: ['skill_holy_strike', 'skill_divine_shield', 'skill_resurrection'],
    skillUnlock: {
      1: 'skill_holy_strike',
      2: 'skill_divine_shield',
      3: 'skill_resurrection',
    },
  },
];

export default humanUnits;
