/**
 * 爬塔系统 - 关卡和随机事件管理
 */

import { GameState, GamePhase, GameEvents, RandomEventConfig } from '../core/State';
import { getLevelConfig, isBossLevel, getBossName } from '../data/levels';
import { getRandomEvent, setEventGameState } from '../data/events';

/**
 * 塔系统
 */
export class TowerSystem {
  private state: GameState;
  private eventTriggered: boolean = false; // 防止重复触发事件
  
  constructor(state: GameState) {
    this.state = state;
    // 设置事件可以访问游戏状态
    setEventGameState(state);
  }
  
  /**
   * 进入下一关
   */
  enterNextLevel(): void {
    this.state.currentLevel++;
    this.state.phase = GamePhase.PREPARING;
    this.eventTriggered = false;
    
    this.state.signals.levelStart.emit({ level: this.state.currentLevel });
  }
  
  /**
   * 获取当前关卡信息
   */
  getCurrentLevelInfo(): {
    level: number;
    isBoss: boolean;
    bossName?: string;
    enemyCount: number;
  } {
    const level = this.state.currentLevel;
    const config = getLevelConfig(level);
    
    return {
      level,
      isBoss: isBossLevel(level),
      bossName: isBossLevel(level) ? getBossName(level) : undefined,
      enemyCount: config.enemyCount,
    };
  }
  
  /**
   * 触发随机事件（战斗后调用）
   */
  triggerPostBattleEvent(): void {
    if (this.eventTriggered) return;
    
    // 40%概率触发随机事件
    if (Math.random() < 0.4) {
      this.eventTriggered = true;
      const event = getRandomEvent();
      this.state.currentEvent = event;
      this.state.phase = GamePhase.RANDOM_EVENT;
      this.state.signals.randomEvent.emit({ type: event.type, title: event.title });
    } else {
      // 直接进入下一关
      setTimeout(() => {
        if (this.state.hero.currentHp > 0) {
          this.enterNextLevel();
        }
      }, 1000);
    }
  }
  
  /**
   * 触发随机事件（手动）
   */
  triggerRandomEvent(): RandomEventConfig {
    const event = getRandomEvent();
    this.state.currentEvent = event;
    this.state.phase = GamePhase.RANDOM_EVENT;
    
    this.state.signals.randomEvent.emit({ type: event.type, title: event.title });
    
    return event;
  }
  
  /**
   * 执行事件选项
   */
  executeEventOption(optionId: string): void {
    const event = this.state.currentEvent;
    if (!event) return;
    
    const option = event.options.find(o => o.id === optionId);
    if (!option) return;
    
    // 检查消耗
    if (option.cost && this.state.hero.gold < option.cost) {
      console.warn('[Tower] 金币不足');
      return;
    }
    
    // 扣除消耗
    if (option.cost) {
      this.state.modifyGold(-option.cost);
    }
    
    // 执行操作
    try {
      option.action();
    } catch (err) {
      console.error('[Tower] 事件执行出错:', err);
    }
    
    // 关闭事件，返回准备阶段
    this.closeEvent();
  }
  
  /**
   * 关闭随机事件（不会触发新事件或进入下一关）
   */
  closeEvent(): void {
    this.state.currentEvent = null;
    this.state.phase = GamePhase.PREPARING;
    // 不在这里递归调用 triggerPostBattleEvent 或 enterNextLevel
    // 而是由调用方决定下一步
  }
  
  /**
   * 跳过事件直接下一关
   */
  skipEvent(): void {
    this.state.currentEvent = null;
    this.state.phase = GamePhase.PREPARING;
    this.eventTriggered = true;
    this.enterNextLevel();
  }
  
  /**
   * 获取关卡进度
   */
  getProgress(): { current: number; total: number } {
    return {
      current: this.state.currentLevel,
      total: this.state.currentLevel,
    };
  }
  
  /**
   * 获取Boss信息
   */
  getBossInfo(): { name: string; level: number } | null {
    if (!isBossLevel(this.state.currentLevel)) return null;
    
    return {
      name: getBossName(this.state.currentLevel),
      level: this.state.currentLevel,
    };
  }
}

export default TowerSystem;
