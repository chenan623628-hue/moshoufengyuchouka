/**
 * 强类型信号系统 - 仿 Godot Signal 设计
 *
 * 对比原 EventEmitter 的改进：
 * 1. 每个信号有明确的 payload 类型约束（不再是 any）
 * 2. connect() 返回取消订阅函数，避免手动 off()
 * 3. 支持 once() 一次性订阅
 * 4. 信号对象本身是类型化的，IDE 可以自动补全
 *
 * 使用示例：
 * ```ts
 * const goldChanged = new Signal<{ gold: number; delta: number }>();
 * const unsubscribe = goldChanged.connect(({ gold }) => console.log(gold));
 * goldChanged.emit({ gold: 100, delta: 20 });
 * unsubscribe(); // 取消订阅
 * ```
 */

type SignalHandler<T> = (payload: T) => void;

export class Signal<T = void> {
  private readonly handlers = new Set<SignalHandler<T>>();
  private readonly onceHandlers = new Set<SignalHandler<T>>();

  /**
   * 订阅信号
   * @returns 取消订阅函数（推荐在组件销毁时调用）
   */
  connect(handler: SignalHandler<T>): () => void {
    this.handlers.add(handler);
    return () => this.disconnect(handler);
  }

  /**
   * 订阅一次性信号（触发后自动取消订阅）
   */
  once(handler: SignalHandler<T>): void {
    const wrapper: SignalHandler<T> = (payload) => {
      handler(payload);
      this.onceHandlers.delete(wrapper);
    };
    this.onceHandlers.add(wrapper);
  }

  /**
   * 取消订阅
   */
  disconnect(handler: SignalHandler<T>): void {
    this.handlers.delete(handler);
  }

  /**
   * 发出信号，通知所有订阅者
   */
  emit(payload: T): void {
    // 先触发持久订阅
    this.handlers.forEach(h => {
      try {
        h(payload);
      } catch (err) {
        console.error('[Signal] 处理器抛出异常:', err);
      }
    });

    // 触发一次性订阅（拷贝一份防止遍历中修改）
    const onceHandlers = [...this.onceHandlers];
    this.onceHandlers.clear();
    onceHandlers.forEach(h => {
      try {
        h(payload);
      } catch (err) {
        console.error('[Signal] once 处理器抛出异常:', err);
      }
    });
  }

  /**
   * 清除所有订阅
   */
  clear(): void {
    this.handlers.clear();
    this.onceHandlers.clear();
  }

  /**
   * 当前订阅者数量（调试用）
   */
  get listenerCount(): number {
    return this.handlers.size + this.onceHandlers.size;
  }
}

// ============================================================
// 游戏信号类型化定义
// 所有游戏事件的 payload 类型在这里集中管理
// ============================================================

import type { UnitInstance, GamePhase, Position } from './State';

/** 金币变化信号 payload */
export interface GoldChangedPayload {
  gold: number;
  delta: number;
}

/** HP 变化信号 payload */
export interface HpChangedPayload {
  current: number;
  max: number;
  delta: number;
}

/** 单位死亡信号 payload */
export interface UnitDiedPayload {
  unit: UnitInstance;
  killer: UnitInstance | null;
  team: 'player' | 'enemy';
}

/** 战斗结束信号 payload */
export interface BattleEndPayload {
  victory: boolean;
  level: number;
  playerSurvived: number;
  enemySurvived: number;
}

/** 阶段切换信号 payload */
export interface PhaseChangedPayload {
  from: GamePhase;
  to: GamePhase;
}

/** 等级提升信号 payload */
export interface LevelUpPayload {
  newLevel: number;
  oldLevel: number;
}

/** 棋子抽卡信号 payload */
export interface DrawResultPayload {
  units: UnitInstance[];
  poolType: string;
  cost: number;
}

/**
 * 游戏信号集合
 * 在 GameState 中实例化并持有，替代原 EventEmitter
 */
export class GameSignalBus {
  /** 金币变化 */
  readonly goldChanged = new Signal<GoldChangedPayload>();
  /** 玩家 HP 变化 */
  readonly hpChanged = new Signal<HpChangedPayload>();
  /** 单位死亡（战斗中） */
  readonly unitDied = new Signal<UnitDiedPayload>();
  /** 战斗结束 */
  readonly battleEnd = new Signal<BattleEndPayload>();
  /** 游戏阶段切换 */
  readonly phaseChanged = new Signal<PhaseChangedPayload>();
  /** 玩家等级提升 */
  readonly levelUp = new Signal<LevelUpPayload>();
  /** 抽卡结果 */
  readonly drawResult = new Signal<DrawResultPayload>();
  /** 游戏开始（新游戏） */
  readonly gameStart = new Signal<void>();
  /** 游戏结束 */
  readonly gameOver = new Signal<{ reachedLevel: number }>();
  /** 合成成功 */
  readonly mergeDone = new Signal<{ unit: UnitInstance; newStar: number }>();

  // 补充信号
  /** 单位放置 */
  readonly unitPlaced = new Signal<{ unit: UnitInstance; location: string; position?: Position }>();
  /** 单位移除 */
  readonly unitRemoved = new Signal<{ unit: UnitInstance; location: string }>();
  /** 战斗开始 */
  readonly battleStart = new Signal<void>();
  /** 战斗回合 */
  readonly battleRound = new Signal<{ round: number; type: string }>();
  /** 战斗单位攻击 */
  readonly battleUnitAttack = new Signal<{ source: UnitInstance; target: UnitInstance; damage: number; isCrit: boolean }>();
  /** 战斗技能触发 */
  readonly battleSkillTrigger = new Signal<{ unit: UnitInstance; skillId: string; target: UnitInstance }>();
  /** 关卡开始 */
  readonly levelStart = new Signal<{ level: number }>();
  /** 关卡完成 */
  readonly levelComplete = new Signal<{ level: number }>();
  /** 关卡失败 */
  readonly levelFailed = new Signal<{ level: number }>();
  /** 随机事件 */
  readonly randomEvent = new Signal<{ type: string; title: string }>();
  /** 游戏加载 */
  readonly gameLoad = new Signal<void>();

  /**
   * 清除所有信号订阅（用于游戏重置）
   */
  clearAll(): void {
    Object.values(this).forEach(signal => {
      if (signal instanceof Signal) signal.clear();
    });
  }
}
