/**
 * 装备数据 - 防具和饰品
 */

import { Equipment, EquipmentQuality, EquipmentSlot } from '../../core/State';

// 防具
export const armorEquips: Equipment[] = [
  // 白色 普通
  {
    id: 'arm_cloth',
    name: '布衣',
    quality: EquipmentQuality.COMMON,
    slot: EquipmentSlot.ARMOR,
    mainStats: [{ stat: 'defense', value: 3 }],
    subStats: [],
  },
  // 绿色 优秀
  {
    id: 'arm_leather',
    name: '皮甲',
    quality: EquipmentQuality.UNCOMMON,
    slot: EquipmentSlot.ARMOR,
    mainStats: [{ stat: 'defense', value: 8 }],
    subStats: [{ stat: 'hp', value: 50 }],
  },
  // 蓝色 精良
  {
    id: 'arm_chain',
    name: '锁甲',
    quality: EquipmentQuality.RARE,
    slot: EquipmentSlot.ARMOR,
    mainStats: [{ stat: 'defense', value: 18 }],
    subStats: [
      { stat: 'hp', value: 100 },
      { stat: 'defense', value: 5 },
    ],
  },
  // 紫色 史诗
  {
    id: 'arm_plate',
    name: '板甲',
    quality: EquipmentQuality.EPIC,
    slot: EquipmentSlot.ARMOR,
    mainStats: [{ stat: 'defense', value: 35 }],
    subStats: [
      { stat: 'hp', value: 200 },
      { stat: 'defense', value: 10 },
    ],
    effect: {
      id: 'eff_armor_sturdy',
      name: '坚固',
      description: '受到的暴击伤害降低50%',
      trigger: 'onHit',
    },
  },
  // 橙色 传说
  {
    id: 'arm_legendary',
    name: '泰坦战甲',
    quality: EquipmentQuality.LEGENDARY,
    slot: EquipmentSlot.ARMOR,
    mainStats: [{ stat: 'defense', value: 60 }],
    subStats: [
      { stat: 'hp', value: 400 },
      { stat: 'defense', value: 20 },
    ],
    effect: {
      id: 'eff_legendary_armor',
      name: '泰坦之力',
      description: '生命值低于30%时获得护盾',
      trigger: 'onHpBelow',
    },
  },
];

// 饰品
export const accessoryEquips: Equipment[] = [
  // 白色 普通
  {
    id: 'acc_ring',
    name: '戒指',
    quality: EquipmentQuality.COMMON,
    slot: EquipmentSlot.ACCESSORY,
    mainStats: [{ stat: 'crit', value: 2 }],
    subStats: [],
  },
  // 绿色 优秀
  {
    id: 'acc_pendant',
    name: '项链',
    quality: EquipmentQuality.UNCOMMON,
    slot: EquipmentSlot.ACCESSORY,
    mainStats: [{ stat: 'attackSpeed', value: 5 }],
    subStats: [{ stat: 'crit', value: 3 }],
  },
  // 蓝色 精良
  {
    id: 'acc_rare_ring',
    name: '敏捷之戒',
    quality: EquipmentQuality.RARE,
    slot: EquipmentSlot.ACCESSORY,
    mainStats: [{ stat: 'crit', value: 10 }],
    subStats: [
      { stat: 'attackSpeed', value: 10 },
      { stat: 'moveSpeed', value: 5 },
    ],
  },
  // 紫色 史诗
  {
    id: 'acc_epic_amulet',
    name: '暴击护符',
    quality: EquipmentQuality.EPIC,
    slot: EquipmentSlot.ACCESSORY,
    mainStats: [{ stat: 'crit', value: 18 }],
    subStats: [
      { stat: 'critDamage', value: 25 },
      { stat: 'attackSpeed', value: 15 },
    ],
    effect: {
      id: 'eff_crit_bless',
      name: '暴击祝福',
      description: '暴击时额外恢复生命值',
      trigger: 'onHit',
    },
  },
  // 橙色 传说
  {
    id: 'acc_legendary_trinket',
    name: '奈萨里奥之泪',
    quality: EquipmentQuality.LEGENDARY,
    slot: EquipmentSlot.ACCESSORY,
    mainStats: [{ stat: 'crit', value: 25 }],
    subStats: [
      { stat: 'critDamage', value: 50 },
      { stat: 'attackSpeed', value: 20 },
      { stat: 'attack', value: 30 },
    ],
    effect: {
      id: 'eff_legendary_destiny',
      name: '命运',
      description: '暴击时额外造成真实伤害',
      trigger: 'onHit',
    },
  },
];

export default { armorEquips, accessoryEquips };
