/**
 * 抽卡系统 - 棋子抽取（5选1模式）
 * 每次抽卡生成5个候选棋子，玩家选择其中1个加入待命区
 */

import { GameState, DrawPoolType, UnitInstance, UnitRace, UnitJob } from '../core/State';
import { ChessFactory } from '../entities/Chess';

// 棋子分类 - 按品质
const NORMAL_UNITS = [
  'hu_peasant', 'or_peon', 'ud_acolyte', 'ne_wisp',
];

const ELITE_UNITS = [
  'hu_footman', 'or_raider', 'ud_ghoul', 'ne_archer',
];

const LEGEND_UNITS = [
  'hu_gryphon', 'hu_knight', 'or_tauren', 'or_kodo',
  'ud_meatwagon', 'ud_frost_drake', 'ne_druid', 'ne_bear',
];

// 卡池配置
interface DrawPoolConfig {
  cost: number;
  units: string[]; // 该池可以抽到的棋子列表
  name: string;
  color: string;
}

const POOL_CONFIGS: Record<DrawPoolType, DrawPoolConfig> = {
  [DrawPoolType.NORMAL]: {
    cost: 5,
    name: '普通',
    color: '#3498db',
    // 普通池：主要出1星棋子，少量2星
    units: NORMAL_UNITS,
  },
  [DrawPoolType.ELITE]: {
    cost: 20,
    name: '精英',
    color: '#9b59b6',
    // 精英池：出2星棋子为主
    units: [...ELITE_UNITS, ...NORMAL_UNITS],
  },
  [DrawPoolType.LEGEND]: {
    cost: 40,
    name: '传说',
    color: '#f39c12',
    // 传说池：出3星棋子为主
    units: [...LEGEND_UNITS, ...ELITE_UNITS],
  },
};

/**
 * 抽卡系统
 */
export class DrawSystem {
  private state: GameState;
  
  constructor(state: GameState) {
    this.state = state;
  }
  
  /**
   * 获取卡池配置
   */
  getPoolConfig(pool: DrawPoolType): DrawPoolConfig {
    return POOL_CONFIGS[pool];
  }
  
  /**
   * 获取卡池消耗
   */
  getPoolCost(pool: DrawPoolType): number {
    return POOL_CONFIGS[pool].cost;
  }
  
  /**
   * 检查是否可以抽卡
   */
  canDraw(pool: DrawPoolType): boolean {
    if (this.state.hero.bench.length >= 10) {
      return false; // 待命区已满
    }
    return this.state.hero.gold >= this.getPoolCost(pool);
  }
  
  /**
   * 执行抽卡 - 生成5个候选棋子，进入选择阶段
   * 不直接加入待命区，等玩家选择
   */
  draw(pool: DrawPoolType = DrawPoolType.NORMAL): UnitInstance[] {
    const config = POOL_CONFIGS[pool];
    
    // 检查金币
    if (this.state.hero.gold < config.cost) {
      console.warn('[Draw] 金币不足');
      return [];
    }
    
    // 检查待命区空间
    if (this.state.hero.bench.length >= 10) {
      console.warn('[Draw] 待命区已满');
      return [];
    }
    
    // 扣除金币
    this.state.modifyGold(-config.cost);
    
    // 生成5个候选
    const candidates: UnitInstance[] = [];
    for (let i = 0; i < 5; i++) {
      const unit = this.drawOneUnit(pool);
      if (unit) {
        candidates.push(unit);
      }
    }
    
    // 存储候选（供UI显示和选择使用）
    this.state.drawCandidates = candidates;
    this.state.lastDrawResult = candidates;
    
    console.log(`[Draw] ${config.name}池生成 ${candidates.length} 个候选，剩余金币: ${this.state.hero.gold}`);
    
    return candidates;
  }
  
  /**
   * 选择一个候选棋子加入待命区
   * @param index 候选列表中的索引 (0-4)
   * @returns 被选中的棋子，或 null
   */
  chooseCandidate(index: number): UnitInstance | null {
    const candidates = this.state.drawCandidates;
    if (index < 0 || index >= candidates.length) {
      console.warn('[Draw] 无效的候选索引:', index);
      return null;
    }
    
    const chosen = candidates[index];
    
    // 添加到待命区
    const added = this.state.addToBench(chosen);
    if (!added) {
      console.warn('[Draw] 待命区已满');
      return null;
    }
    
    // 清除候选
    this.state.drawCandidates = [];
    this.state.lastDrawResult = [chosen];
    
    console.log(`[Draw] 选择了 ${chosen.typeId} (★${chosen.star}) 加入待命区`);
    
    return chosen;
  }
  
  /**
   * 取消选择（关闭候选面板，不获得任何棋子）
   */
  cancelChoosing(): void {
    this.state.drawCandidates = [];
  }
  
  /**
   * 检查是否正在选择中
   */
  isChoosing(): boolean {
    return this.state.drawCandidates.length > 0;
  }
  
  /**
   * 抽一个棋子
   */
  private drawOneUnit(pool: DrawPoolType): UnitInstance | null {
    const config = POOL_CONFIGS[pool];
    
    if (config.units.length === 0) {
      console.warn('[Draw] 该池没有可用棋子');
      return null;
    }
    
    // 随机选择一个棋子类型
    const typeId = config.units[Math.floor(Math.random() * config.units.length)];
    
    // 根据卡池确定星级
    let star: 1 | 2 | 3 = 1;
    if (pool === DrawPoolType.NORMAL) {
      // 普通池: 80% 1星, 20% 2星
      star = Math.random() < 0.8 ? 1 : 2;
    } else if (pool === DrawPoolType.ELITE) {
      // 精英池: 30% 1星, 60% 2星, 10% 3星
      const roll = Math.random();
      if (roll < 0.3) star = 1;
      else if (roll < 0.9) star = 2;
      else star = 3;
    } else if (pool === DrawPoolType.LEGEND) {
      // 传说池: 10% 1星, 30% 2星, 60% 3星
      const roll = Math.random();
      if (roll < 0.1) star = 1;
      else if (roll < 0.4) star = 2;
      else star = 3;
    }
    
    // 如果选到了低品质棋子但出了高星级，重新从更高品质池选择
    if (star === 3 && NORMAL_UNITS.includes(typeId)) {
      // 3星不应该是农民，重新从精英池选
      const elites = ELITE_UNITS.length > 0 ? ELITE_UNITS : LEGEND_UNITS;
      const newTypeId = elites[Math.floor(Math.random() * elites.length)];
      return ChessFactory.createUnit(newTypeId, 1, 3);
    }
    
    // 创建棋子实例 (1级)
    return ChessFactory.createUnit(typeId, 1, star);
  }
  
  /**
   * 获取抽卡概率信息
   */
  getPoolInfo(pool: DrawPoolType): { cost: number; name: string; color: string } {
    return POOL_CONFIGS[pool];
  }
}

export default DrawSystem;
