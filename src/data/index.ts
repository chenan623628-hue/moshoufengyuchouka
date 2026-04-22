/**
 * 数据初始化入口 - 加载所有游戏数据
 */

import { initUnitData } from './units';
import { initSkillData } from './skills';
import { levelConfigs, getLevelConfig } from './levels';
import { allEquips, getRandomEquipment } from './equips';
import { randomEvents, getRandomEvent } from './events';
import { initSkillEffects } from '../skills';

/**
 * 初始化所有游戏数据
 * 包括：棋子数据、技能数据、技能效果注册表
 */
export function initGameData(): void {
  console.log('[Data] 正在加载游戏数据...');

  // 1. 加载棋子数据（UnitTypeData 注册到 ChessFactory）
  initUnitData();

  // 2. 加载技能数据（SkillData 注册到 ChessFactory）
  initSkillData();

  // 3. 注册技能执行器（策略模式，替代 switch-case）
  initSkillEffects();

  console.log('[Data] 游戏数据加载完成!');
}

// 导出数据
export {
  levelConfigs,
  getLevelConfig,
  allEquips,
  getRandomEquipment,
  randomEvents,
  getRandomEvent,
};
