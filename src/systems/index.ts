/**
 * 系统模块导出
 */

import { DrawSystem } from './Draw';
import { MergeSystem } from './Merge';
import { FormationSystem, BOARD_CONFIG, getBenchConfig } from './Formation';
import { BattleSystem, BattleState } from './Battle';
import { TowerSystem } from './Tower';

export {
  DrawSystem,
  MergeSystem,
  FormationSystem,
  BattleSystem,
  TowerSystem,
  BOARD_CONFIG,
  getBenchConfig,
  BattleState,
};

// 导出类型
export type { MergeResult } from './Merge';
