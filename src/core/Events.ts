/**
 * 事件系统 - 游戏事件发布/订阅
 */

type EventCallback<T = any> = (data: T) => void;

export class EventEmitter {
  private events: Map<string, Set<EventCallback>> = new Map();
  
  /**
   * 订阅事件
   */
  on<T = any>(event: string, callback: EventCallback<T>): void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(callback);
  }
  
  /**
   * 取消订阅
   */
  off<T = any>(event: string, callback: EventCallback<T>): void {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }
  
  /**
   * 发布事件
   */
  emit<T = any>(event: string, data?: T): void {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.forEach(cb => cb(data));
    }
  }
  
  /**
   * 只订阅一次
   */
  once<T = any>(event: string, callback: EventCallback<T>): void {
    const wrapper: EventCallback<T> = (data) => {
      callback(data);
      this.off(event, wrapper);
    };
    this.on(event, wrapper);
  }
  
  /**
   * 清除所有事件
   */
  clear(): void {
    this.events.clear();
  }
}

// 游戏事件名称常量
export const GameEvents = {
  // 抽卡相关
  DRAW_START: 'draw:start',
  DRAW_RESULT: 'draw:result',
  DRAW_COMPLETE: 'draw:complete',
  
  // 合成相关
  MERGE_START: 'merge:start',
  MERGE_SUCCESS: 'merge:success',
  MERGE_FAIL: 'merge:fail',
  
  // 布阵相关
  UNIT_PLACED: 'unit:placed',
  UNIT_REMOVED: 'unit:removed',
  BENCH_SWAP: 'bench:swap',
  
  // 战斗相关
  BATTLE_START: 'battle:start',
  BATTLE_ROUND: 'battle:round',
  BATTLE_UNIT_DIE: 'battle:unit:die',
  BATTLE_UNIT_ATTACK: 'battle:unit:attack',
  BATTLE_SKILL_TRIGGER: 'battle:skill:trigger',
  BATTLE_END: 'battle:end',
  
  // 技能相关
  SKILL_ACTIVATED: 'skill:activated',
  SKILL_EFFECT: 'skill:effect',
  
  // 关卡相关
  LEVEL_START: 'level:start',
  LEVEL_COMPLETE: 'level:complete',
  LEVEL_FAILED: 'level:failed',
  BOSS_APPEAR: 'boss:appear',
  
  // 随机事件
  RANDOM_EVENT: 'random:event',
  EVENT_SHOP: 'event:shop',
  EVENT_TREASURE: 'event:treasure',
  EVENT_HEAL: 'event:heal',
  EVENT_BATTLE: 'event:battle',
  
  // 玩家状态
  GOLD_CHANGED: 'player:gold:changed',
  HP_CHANGED: 'player:hp:changed',
  LEVEL_UP: 'player:level:up',
  
  // 游戏状态
  GAME_START: 'game:start',
  GAME_PAUSE: 'game:pause',
  GAME_RESUME: 'game:resume',
  GAME_OVER: 'game:over',
  GAME_SAVE: 'game:save',
  GAME_LOAD: 'game:load',
} as const;

export type GameEventName = typeof GameEvents[keyof typeof GameEvents];
