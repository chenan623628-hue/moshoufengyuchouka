/**
 * 合成系统 - 三个相同棋子合成升级
 * 规则：3个相同typeId的棋子合成，升级为更高等级
 * 1星×3 → 2星，2星×3 → 3星，3星×3 → 传说级(4星)
 */

import { GameState, UnitInstance } from '../core/State';
import { ChessFactory } from '../entities/Chess';

/**
 * 合成结果
 */
export interface MergeResult {
  success: boolean;
  newUnit?: UnitInstance;
  removedUnits?: string[];
  message?: string;
}

/**
 * 3星→4星传说进化路线
 * 3个相同typeId的3星棋子 → 对应种族的传说棋子
 */
const LEGENDARY_EVOLUTION: { [typeId: string]: string } = {
  // 人类传说
  hu_gryphon: 'hu_paladin',
  hu_knight: 'hu_paladin',
  // 兽族传说
  or_tauren: 'or_blademaster',
  or_kodo: 'or_blademaster',
  // 亡灵传说
  ud_meatwagon: 'ud_lich',
  ud_frost_drake: 'ud_lich',
  // 暗夜精灵传说
  ne_druid: 'ne_storm_crow',
  ne_bear: 'ne_storm_crow',
};

/**
 * 合成系统
 */
export class MergeSystem {
  private state: GameState;
  
  constructor(state: GameState) {
    this.state = state;
  }
  
  /**
   * 检查是否可以合成
   */
  canMerge(unitId: string): { canMerge: boolean; candidates: UnitInstance[]; message?: string } {
    const unit = this.findUnitById(unitId);
    
    if (!unit) {
      return { canMerge: false, candidates: [], message: '找不到该棋子' };
    }
    
    // 4星已达传说上限
    if (unit.star >= 4) {
      return { canMerge: false, candidates: [], message: '已达传说级，无法继续合成' };
    }
    
    // 查找相同typeId且相同star的棋子
    const candidates = this.findMergeCandidates(unit);
    
    if (candidates.length < 2) {
      return { 
        canMerge: false, 
        candidates, 
        message: `需要3个相同棋子，当前只有${candidates.length + 1}个` 
      };
    }
    
    return { canMerge: true, candidates };
  }
  
  /**
   * 执行合成
   */
  merge(unitId: string): MergeResult {
    const unit = this.findUnitById(unitId);
    
    if (!unit) {
      return { success: false, message: '找不到该棋子' };
    }
    
    if (unit.star >= 4) {
      return { success: false, message: '已达传说级，无法继续合成' };
    }
    
    // 查找可合成的棋子
    const candidates = this.findMergeCandidates(unit);
    
    if (candidates.length < 2) {
      return { 
        success: false, 
        message: `需要3个相同棋子，当前只有${candidates.length + 1}个` 
      };
    }
    
    // 记录原位置
    const wasOnBoard = this.state.hero.board.some(u => u.id === unit.id);
    const originalPosition = unit.position;
    
    // 3个棋子合成
    const toMerge = [unit, ...candidates.slice(0, 2)];
    const removedIds = toMerge.map(u => u.id);
    
    // 从待命区和战场移除
    for (const u of toMerge) {
      this.removeUnit(u.id);
    }
    
    let newUnit: UnitInstance | null = null;
    let message = '';
    
    if (unit.star === 3) {
      // ★★★ 3星→4星：进化为传说棋子
      const legendaryId = LEGENDARY_EVOLUTION[unit.typeId];
      if (!legendaryId) {
        // 没有进化路线，升星到4星（属性提升但不变身）
        const newStar = 4 as const;
        newUnit = ChessFactory.createUnit(unit.typeId, 1, newStar);
        message = `进化! ${this.getUnitName(unit.typeId)} ★★★ → ★★★★`;
      } else {
        newUnit = ChessFactory.createUnit(legendaryId, 1, 4);
        message = `传说进化! ${this.getUnitName(unit.typeId)} ★★★ → ${this.getUnitName(legendaryId)} ★★★★`;
      }
    } else {
      // 普通升星
      const newStar = (unit.star + 1) as 1 | 2 | 3 | 4;
      newUnit = ChessFactory.createUnit(unit.typeId, 1, newStar);
      const starStr = '★'.repeat(newStar);
      message = `合成成功! ${'★'.repeat(unit.star)} → ${starStr}`;
    }
    
    if (!newUnit) {
      // 合成失败，把棋子放回去
      console.error('[Merge] 创建新棋子失败，尝试恢复');
      return { success: false, message: '创建棋子失败' };
    }
    
    // 放回原位置（如果在战场上），否则放待命区
    if (wasOnBoard && originalPosition) {
      this.state.addToBoard(newUnit, originalPosition);
    } else {
      this.state.addToBench(newUnit);
    }
    
    console.log(`[Merge] ${message}`);
    
    return {
      success: true,
      newUnit,
      removedUnits: removedIds,
      message,
    };
  }
  
  /**
   * 获取棋子名称
   */
  private getUnitName(typeId: string): string {
    return ChessFactory.getUnitType(typeId)?.name || typeId;
  }
  
  /**
   * 查找可合成的候选棋子（同时搜索待命区和战场）
   */
  private findMergeCandidates(sourceUnit: UnitInstance): UnitInstance[] {
    const candidates: UnitInstance[] = [];
    
    // 搜索待命区 + 战场
    const allUnits = [...this.state.hero.bench, ...this.state.hero.board];
    
    for (const unit of allUnits) {
      // 相同typeId + 相同星级 + 不同id = 可以合成
      if (unit.typeId === sourceUnit.typeId && unit.star === sourceUnit.star && unit.id !== sourceUnit.id) {
        candidates.push(unit);
        if (candidates.length >= 2) break;
      }
    }
    
    return candidates;
  }
  
  /**
   * 根据ID查找棋子
   */
  private findUnitById(id: string): UnitInstance | null {
    const inBench = this.state.hero.bench.find(u => u.id === id);
    if (inBench) return inBench;
    
    const inBoard = this.state.hero.board.find(u => u.id === id);
    if (inBoard) return inBoard;
    
    return null;
  }
  
  /**
   * 从待命区或战场移除棋子
   */
  private removeUnit(id: string): boolean {
    const fromBench = this.state.removeFromBench(id);
    if (fromBench) return true;
    
    const fromBoard = this.state.removeFromBoard(id);
    if (fromBoard) return true;
    
    return false;
  }
  
  /**
   * 获取棋子的合成预览
   */
  getMergePreview(unitId: string): { canMerge: boolean; newStar: number; evolution?: string } | null {
    const unit = this.findUnitById(unitId);
    
    if (!unit || unit.star >= 4) {
      return null;
    }
    
    const { canMerge } = this.canMerge(unitId);
    const evolution = unit.star === 3 ? LEGENDARY_EVOLUTION[unit.typeId] : undefined;
    
    return {
      canMerge,
      newStar: unit.star + 1,
      evolution,
    };
  }
  
  /**
   * 自动合成 - 遍历所有棋子（待命区+战场），自动合成3个相同的棋子
   * 合成后的棋子放回原位置（如果在战场上）
   */
  autoMerge(): MergeResult[] {
    const results: MergeResult[] = [];
    let merged = true;
    let safetyCounter = 0;
    const MAX_ITERATIONS = 20;
    
    while (merged && safetyCounter < MAX_ITERATIONS) {
      merged = false;
      safetyCounter++;
      const processed = new Set<string>();
      
      const allUnits = [...this.state.hero.bench, ...this.state.hero.board];
      
      for (const unit of allUnits) {
        if (processed.has(unit.id)) continue;
        if (unit.star >= 4) continue;
        
        const { canMerge } = this.canMerge(unit.id);
        if (canMerge) {
          const result = this.merge(unit.id);
          results.push(result);
          
          if (result.success && result.newUnit) {
            processed.add(result.newUnit.id);
            merged = true;
            break;
          }
        }
      }
    }
    
    if (results.length > 0) {
      for (const r of results) {
        if (r.success && r.newUnit) {
          const typeData = ChessFactory.getUnitType(r.newUnit.typeId);
          const starEmoji = r.newUnit.star === 4 ? '★★★★传说' : '★'.repeat(r.newUnit.star);
          console.log(`[Merge] 合成成功! ${typeData?.name || r.newUnit.typeId} ${starEmoji}`);
        }
      }
      console.log(`[Merge] 自动合成完成，共合成 ${results.length} 次`);
    }
    
    return results;
  }
}

export default MergeSystem;
