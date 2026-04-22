/**
 * 暗夜精灵阵营棋子数据
 */

import { UnitTypeData, UnitJob, UnitRace } from '../../core/State';

export const nightElfUnits: UnitTypeData[] = [
  // 1星 - 小精灵
  {
    id: 'ne_wisp',
    name: '小精灵',
    icon: '✨',
    race: UnitRace.NIGHTELF,
    star: 1,
    job: UnitJob.FARMER,
    baseStats: {
      hp: 120,
      maxHp: 120,
      mana: 0,
      maxMana: 0,
      attack: 12,
      defense: 1,
      attackSpeed: 0.5,
      moveSpeed: 1.2,
      range: 1,
      crit: 0.05,
      critDamage: 1.5,
    },
    skills: [],
    skillUnlock: {},
  },
  // 2星 - 弓箭手
  {
    id: 'ne_archer',
    name: '弓箭手',
    icon: '🏹',
    race: UnitRace.NIGHTELF,
    star: 2,
    job: UnitJob.RANGED,
    baseStats: {
      hp: 350,
      maxHp: 350,
      mana: 30,
      maxMana: 30,
      attack: 55,
      defense: 3,
      attackSpeed: 1.2,
      moveSpeed: 1.3,
      range: 3,
      crit: 0.15,
      critDamage: 1.5,
    },
    skills: ['skill_poison_arrow'],
    skillUnlock: {
      2: 'skill_poison_arrow',
    },
  },
  // 3星 - 树人
  {
    id: 'ne_druid',
    name: '树人',
    icon: '🌲',
    race: UnitRace.NIGHTELF,
    star: 3,
    job: UnitJob.TANK,
    baseStats: {
      hp: 700,
      maxHp: 700,
      mana: 60,
      maxMana: 60,
      attack: 40,
      defense: 18,
      attackSpeed: 0.6,
      moveSpeed: 0.8,
      range: 1,
      crit: 0.1,
      critDamage: 1.5,
    },
    skills: ['skill_entangle', 'skill_roots'],
    skillUnlock: {
      2: 'skill_entangle',
      3: 'skill_roots',
    },
  },
  // 3星 - 熊德
  {
    id: 'ne_bear',
    name: '熊德',
    icon: '🐻',
    race: UnitRace.NIGHTELF,
    star: 3,
    job: UnitJob.WARRIOR,
    baseStats: {
      hp: 850,
      maxHp: 850,
      mana: 50,
      maxMana: 50,
      attack: 70,
      defense: 14,
      attackSpeed: 0.8,
      moveSpeed: 1.2,
      range: 1,
      crit: 0.12,
      critDamage: 1.6,
    },
    skills: ['skill_bash', 'skill_frenzied'],
    skillUnlock: {
      2: 'skill_bash',
      3: 'skill_frenzied',
    },
  },
  // 4星 - 传说：猛禽德鲁伊
  {
    id: 'ne_storm_crow',
    name: '猛禽德鲁伊',
    icon: '🦉',
    race: UnitRace.NIGHTELF,
    star: 4,
    job: UnitJob.FLYING,
    baseStats: {
      hp: 1100,
      maxHp: 1100,
      mana: 150,
      maxMana: 150,
      attack: 110,
      defense: 18,
      attackSpeed: 1.0,
      moveSpeed: 2.5,
      range: 2,
      crit: 0.25,
      critDamage: 2.2,
    },
    skills: ['skill_frenzied', 'skill_storm_bolt', 'skill_transformation'],
    skillUnlock: {
      1: 'skill_frenzied',
      2: 'skill_storm_bolt',
      3: 'skill_transformation',
    },
  },
];

export default nightElfUnits;
