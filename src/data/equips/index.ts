/**
 * 装备数据导出
 */

import { Equipment } from '../../core/State';
import { weaponEquips } from './weapons';
import { armorEquips, accessoryEquips } from './armor';

/**
 * 装备数据
 */
export const allEquips: Equipment[] = [
  ...weaponEquips,
  ...armorEquips,
  ...accessoryEquips,
];

/**
 * 随机获取一个装备
 */
export function getRandomEquipment(quality?: Equipment['quality']): Equipment {
  let pool = allEquips;
  
  if (quality) {
    pool = pool.filter(e => e.quality === quality);
  }
  
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * 根据品质获取装备
 */
export function getEquipmentByQuality(quality: Equipment['quality']): Equipment[] {
  return allEquips.filter(e => e.quality === quality);
}

export { weaponEquips, armorEquips, accessoryEquips };
