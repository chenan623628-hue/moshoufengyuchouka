/**
 * 布阵系统 - 棋子拖拽和摆放
 */

import { GameState, UnitInstance, Position } from '../core/State';

// 战场配置
export const BOARD_CONFIG = {
  width: 8,           // 战场宽度(格子)
  height: 5,          // 战场高度(格子)
  cellSize: 80,       // 格子大小(像素)
  playerZoneY: 0,     // 玩家区域起始Y
  enemyZoneY: 3,      // 敌人区域起始Y
};

// 待命区配置（使用动态计算）
export function getBenchConfig(): { cols: number; rows: number; startX: number; startY: number; cellSize: number } {
  const boardOX = (window.innerWidth - BOARD_CONFIG.width * BOARD_CONFIG.cellSize) / 2;
  const benchWidth = BOARD_CONFIG.width * BOARD_CONFIG.cellSize;
  const cellSize = 70;
  const cols = Math.floor(benchWidth / cellSize);
  const rows = 2;
  // 待命区在战场正下方，空出间距
  const startY = 80 + BOARD_CONFIG.height * BOARD_CONFIG.cellSize + 20;
  const startX = boardOX;
  
  return { cols: Math.max(cols, 5), rows, startX, startY, cellSize };
}

/**
 * 布阵系统
 */
export class FormationSystem {
  private state: GameState;
  private dragUnit: UnitInstance | null = null;
  private dragSource: 'bench' | 'board' | null = null;
  
  constructor(state: GameState) {
    this.state = state;
  }
  
  /**
   * 开始拖拽棋子
   */
  startDrag(unitId: string): boolean {
    const unit = this.findUnit(unitId);
    if (!unit) return false;
    
    if (this.state.hero.bench.find(u => u.id === unitId)) {
      this.dragSource = 'bench';
    } else if (this.state.hero.board.find(u => u.id === unitId)) {
      this.dragSource = 'board';
    } else {
      return false;
    }
    
    this.dragUnit = unit;
    return true;
  }
  
  /**
   * 结束拖拽
   */
  endDrag(targetPos: Position): { success: boolean; message?: string } {
    if (!this.dragUnit) {
      return { success: false, message: '没有拖拽的棋子' };
    }
    
    const unit = this.dragUnit;
    this.dragUnit = null;
    
    const location = this.getLocationType(targetPos);
    
    if (location === 'board') {
      const boardPos = this.screenToBoard(targetPos);
      if (!this.isValidBoardPosition(boardPos)) {
        return { success: false, message: '战场位置无效' };
      }
      
      if (this.dragSource === 'board') {
        this.state.removeFromBoard(unit.id);
      } else {
        this.state.removeFromBench(unit.id);
      }
      
      if (!this.state.addToBoard(unit, boardPos)) {
        if (this.dragSource === 'bench') {
          this.state.addToBench(unit);
        } else {
          this.state.addToBoard(unit, { x: 0, y: 0 });
        }
        return { success: false, message: '战场已满' };
      }
      
      return { success: true };
      
    } else if (location === 'bench') {
      if (this.dragSource === 'bench') {
        this.state.removeFromBench(unit.id);
      } else {
        this.state.removeFromBoard(unit.id);
      }
      
      if (!this.state.addToBench(unit)) {
        if (this.dragSource === 'bench') {
          this.state.addToBench(unit);
        } else {
          this.state.addToBoard(unit, { x: 0, y: 0 });
        }
        return { success: false, message: '待命区已满' };
      }
      
      return { success: true };
    }
    
    return { success: false, message: '无法放置' };
  }
  
  cancelDrag(): void {
    this.dragUnit = null;
    this.dragSource = null;
  }
  
  getDragUnit(): UnitInstance | null {
    return this.dragUnit;
  }
  
  private findUnit(id: string): UnitInstance | null {
    return (
      this.state.hero.bench.find(u => u.id === id) ||
      this.state.hero.board.find(u => u.id === id) ||
      null
    );
  }
  
  private getLocationType(pos: Position): 'board' | 'bench' | 'invalid' {
    if (pos.y >= 80 && pos.y < 80 + BOARD_CONFIG.height * BOARD_CONFIG.cellSize) {
      return 'board';
    }
    
    const bc = getBenchConfig();
    if (pos.y >= bc.startY && pos.y < bc.startY + bc.rows * bc.cellSize) {
      return 'bench';
    }
    
    return 'invalid';
  }
  
  screenToBoard(pos: Position): Position {
    const boardOX = (window.innerWidth - BOARD_CONFIG.width * BOARD_CONFIG.cellSize) / 2;
    return {
      x: Math.floor((pos.x - boardOX) / BOARD_CONFIG.cellSize),
      y: Math.floor((pos.y - 80) / BOARD_CONFIG.cellSize),
    };
  }
  
  screenToBench(pos: Position): number {
    const bc = getBenchConfig();
    const col = Math.floor((pos.x - bc.startX) / bc.cellSize);
    const row = Math.floor((pos.y - bc.startY) / bc.cellSize);
    return row * bc.cols + col;
  }
  
  private isValidBoardPosition(pos: Position): boolean {
    if (pos.x < 0 || pos.x >= BOARD_CONFIG.width) return false;
    if (pos.y < 0 || pos.y >= BOARD_CONFIG.height) return false;
    if (pos.y < 3) return false; // 玩家只能放下方两行（3-4）
    
    const occupied = this.state.hero.board.some(u => 
      u.position && u.position.x === pos.x && u.position.y === pos.y
    );
    
    return !occupied;
  }
  
  getUnitScreenPosition(unit: UnitInstance): Position | null {
    if (unit.position) {
      const boardOX = (window.innerWidth - BOARD_CONFIG.width * BOARD_CONFIG.cellSize) / 2;
      return {
        x: boardOX + unit.position.x * BOARD_CONFIG.cellSize + BOARD_CONFIG.cellSize / 2,
        y: 80 + unit.position.y * BOARD_CONFIG.cellSize + BOARD_CONFIG.cellSize / 2,
      };
    }
    
    const benchIndex = this.state.hero.bench.findIndex(u => u.id === unit.id);
    if (benchIndex !== -1) {
      const bc = getBenchConfig();
      const col = benchIndex % bc.cols;
      const row = Math.floor(benchIndex / bc.cols);
      return {
        x: bc.startX + col * bc.cellSize + bc.cellSize / 2,
        y: bc.startY + row * bc.cellSize + bc.cellSize / 2,
      };
    }
    
    return null;
  }
  
  getBoardOccupancy(): boolean[][] {
    const occupancy: boolean[][] = Array(BOARD_CONFIG.height).fill(null)
      .map(() => Array(BOARD_CONFIG.width).fill(false));
    
    for (const unit of this.state.hero.board) {
      if (unit.position) {
        occupancy[unit.position.y][unit.position.x] = true;
      }
    }
    
    return occupancy;
  }
}

export default FormationSystem;
