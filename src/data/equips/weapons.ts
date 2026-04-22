/**
 * 装备数据 - 武器
 */

import { Equipment, EquipmentQuality, EquipmentSlot } from '../../core/State';

export const weaponEquips: Equipment[] = [
  // 白色 普通
  {
    id: 'wpn_wooden_sword',
    name: '木剑',
    quality: EquipmentQuality.COMMON,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 5 }],
    subStats: [],
  },
  // 绿色 优秀
  {
    id: 'wpn_iron_sword',
    name: '铁剑',
    quality: EquipmentQuality.UNCOMMON,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 12 }],
    subStats: [{ stat: 'crit', value: 3 }],
  },
  // 蓝色 精良
  {
    id: 'wpn_steel_sword',
    name: '钢剑',
    quality: EquipmentQuality.RARE,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 25 }],
    subStats: [
      { stat: 'crit', value: 5 },
      { stat: 'attackSpeed', value: 5 },
    ],
  },
  // 紫色 史诗
  {
    id: 'wpn_flaming_sword',
    name: '火焰剑',
    quality: EquipmentQuality.EPIC,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 45 }],
    subStats: [
      { stat: 'crit', value: 10 },
      { stat: 'attackSpeed', value: 10 },
    ],
    effect: {
      id: 'eff_fire',
      name: '火焰',
      description: '攻击时造成额外火焰伤害',
      trigger: 'onHit',
    },
  },
  // 橙色 传说
  {
    id: 'wpn_legendary_blade',
    name: '霜之哀伤',
    quality: EquipmentQuality.LEGENDARY,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 80 }],
    subStats: [
      { stat: 'crit', value: 20 },
      { stat: 'attackSpeed', value: 15 },
      { stat: 'critDamage', value: 30 },
    ],
    effect: {
      id: 'eff_frost_blade',
      name: '冰霜',
      description: '攻击时减速目标并造成冰霜伤害',
      trigger: 'onHit',
    },
  },
  // 法杖
  {
    id: 'wpn_staff',
    name: '法杖',
    quality: EquipmentQuality.RARE,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 20 }],
    subStats: [
      { stat: 'attack', value: 10 },
      { stat: 'maxMana', value: 50 },
    ],
  },
  // 弓
  {
    id: 'wpn_bow',
    name: '长弓',
    quality: EquipmentQuality.RARE,
    slot: EquipmentSlot.WEAPON,
    mainStats: [{ stat: 'attack', value: 22 }],
    subStats: [
      { stat: 'attack', value: 8 },
      { stat: 'range', value: 1 },
    ],
  },
];

export default weaponEquips;
