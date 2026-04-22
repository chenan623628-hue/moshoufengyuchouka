/**
 * 所有棋子数据导出
 */

import { ChessFactory } from '../../entities/Chess';
import { humanUnits } from './human';
import { orcUnits } from './orc';
import { undeadUnits } from './undead';
import { nightElfUnits } from './nightelf';

/**
 * 初始化所有棋子数据
 */
export function initUnitData(): void {
  const allUnits = [
    ...humanUnits,
    ...orcUnits,
    ...undeadUnits,
    ...nightElfUnits,
  ];
  
  for (const unit of allUnits) {
    ChessFactory.registerUnitType(unit);
  }
  
  console.log(`[Data] 已加载 ${allUnits.length} 个棋子类型`);
}

export { humanUnits, orcUnits, undeadUnits, nightElfUnits };
