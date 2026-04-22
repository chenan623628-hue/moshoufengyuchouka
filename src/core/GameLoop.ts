/**
 * 统一游戏主循环 - 仿 Godot SceneTree._process
 *
 * 解决原有问题：
 * 1. 原代码存在 Game.ts 和 Battle.ts 两个独立 requestAnimationFrame 循环
 * 2. 现在统一为单一循环，所有系统注册监听器
 * 3. 限制最大 deltaTime，防止标签页切换后的跳帧问题
 *
 * 用法：
 * ```ts
 * const loop = GameLoop.getInstance();
 * const unsubUpdate = loop.addUpdateListener((dt) => mySystem.update(dt));
 * const unsubRender = loop.addRenderListener(() => myRenderer.render());
 * loop.start();
 *
 * // 停止时清理
 * unsubUpdate();
 * unsubRender();
 * ```
 */

export type UpdateCallback = (dt: number) => void;
export type RenderCallback = () => void;

export class GameLoop {
  private static instance: GameLoop;

  /** 逻辑更新监听器（有 deltaTime） */
  private readonly updateListeners = new Map<symbol, UpdateCallback>();

  /** 渲染监听器（每帧调用） */
  private readonly renderListeners = new Map<symbol, RenderCallback>();

  private lastTime = 0;
  private rafId: number | null = null;
  private _isRunning = false;

  /**
   * 标签页不活跃时帧间隔可能很大，限制最大 dt 避免物理穿透
   */
  private readonly MAX_DT = 0.05; // 50ms ≈ 20fps

  private constructor() {}

  static getInstance(): GameLoop {
    if (!GameLoop.instance) {
      GameLoop.instance = new GameLoop();
    }
    return GameLoop.instance;
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  /**
   * 注册逻辑更新监听器
   * @param callback 每帧调用，参数为 deltaTime（秒）
   * @returns 取消注册函数
   */
  addUpdateListener(callback: UpdateCallback): () => void {
    const key = Symbol();
    this.updateListeners.set(key, callback);
    return () => this.updateListeners.delete(key);
  }

  /**
   * 注册渲染监听器
   * @param callback 每帧调用（在 update 之后）
   * @returns 取消注册函数
   */
  addRenderListener(callback: RenderCallback): () => void {
    const key = Symbol();
    this.renderListeners.set(key, callback);
    return () => this.renderListeners.delete(key);
  }

  /**
   * 启动循环
   */
  start(): void {
    if (this._isRunning) return;
    this._isRunning = true;
    this.lastTime = performance.now();
    this.tick();
  }

  /**
   * 停止循环
   */
  stop(): void {
    this._isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * 重置（清除所有监听器并停止）
   */
  reset(): void {
    this.stop();
    this.updateListeners.clear();
    this.renderListeners.clear();
  }

  private tick = (): void => {
    if (!this._isRunning) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(rawDt, this.MAX_DT);
    this.lastTime = now;

    // 1. 逻辑更新
    this.updateListeners.forEach(cb => {
      try {
        cb(dt);
      } catch (err) {
        console.error('[GameLoop] update 监听器异常:', err);
      }
    });

    // 2. 渲染
    this.renderListeners.forEach(cb => {
      try {
        cb();
      } catch (err) {
        console.error('[GameLoop] render 监听器异常:', err);
      }
    });

    this.rafId = requestAnimationFrame(this.tick);
  };
}
