/**
 * 游戏主入口 - 核心引擎（拆分版）
 *
 * 职责：初始化、状态管理、渲染调度
 * 输入处理已拆分至 InputHandler
 */

import { GameState, GamePhase, DrawPoolType } from './State';
import { GameLoop } from './GameLoop';
import { InputHandler } from './InputHandler';
import { DrawSystem, MergeSystem, FormationSystem, BattleSystem, TowerSystem } from '../systems';
import { UIRenderer } from '../ui/UIRenderer';
import { isBossLevel } from '../data/levels';
import { getRandomRelics } from '../data/relics';

export class Game {
  private static instance: Game;
  private state: GameState;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private gameLoop: GameLoop;
  private inputHandler!: InputHandler;
  private isRunning: boolean = false;

  public width: number = 1280;
  public height: number = 720;

  // 系统
  public drawSystem!: DrawSystem;
  public mergeSystem!: MergeSystem;
  public formationSystem!: FormationSystem;
  public battleSystem!: BattleSystem;
  public towerSystem!: TowerSystem;
  public uiRenderer!: UIRenderer;

  private constructor() {
    this.state = new GameState();
    this.gameLoop = GameLoop.getInstance();
  }

  static getInstance(): Game {
    if (!Game.instance) {
      Game.instance = new Game();
    }
    return Game.instance;
  }

  async init(): Promise<void> {
    try {
      this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
      if (!this.canvas) throw new Error('Canvas #game-canvas not found');
      this.ctx = this.canvas.getContext('2d')!;

      this.resize();
      window.addEventListener('resize', () => this.resize());

      this.uiRenderer = new UIRenderer(this.ctx, this.width, this.height);

      this.setLoadingProgress(10, '加载配置...');
      await this.loadData();

      this.setLoadingProgress(100, '完成!');
    } catch (err) {
      console.error('[Game] 初始化失败:', err);
      this.setLoadingProgress(100, '加载完成(部分功能不可用)');
    }

    this.hideLoading();
    this.initSystems();
    this.state.phase = GamePhase.MENU;
    console.log('[Game] 初始化完成');
  }

  private initSystems(): void {
    this.drawSystem = new DrawSystem(this.state);
    this.mergeSystem = new MergeSystem(this.state);
    this.formationSystem = new FormationSystem(this.state);
    this.battleSystem = new BattleSystem(this.state);
    this.towerSystem = new TowerSystem(this.state);

    this.uiRenderer.setBattleSystem(this.battleSystem);

    // 初始化输入处理器（绑定鼠标/触摸事件）
    this.inputHandler = new InputHandler(this.state, this.uiRenderer, this.canvas, this.formationSystem, {
      startNewGame: () => this.startNewGame(),
      doDraw: (pool) => this.doDraw(pool as DrawPoolType),
      doBattle: () => this.doBattle(),
      chooseCandidate: (index) => {
        const chosen = this.drawSystem.chooseCandidate(index);
        if (chosen) {
          this.mergeSystem.autoMerge();
          this.state.phase = GamePhase.PREPARING;
          console.log('[Game] 选择了棋子:', chosen.typeId, '★' + chosen.star);
        }
      },
      executeEventOption: (id) => this.towerSystem.executeEventOption(id),
      closeEvent: () => this.towerSystem.closeEvent(),
      autoMerge: () => this.mergeSystem.autoMerge(),
      chooseRelic: (index) => this.chooseRelic(index),
      toggleSpeed: () => this.toggleSpeed(),
      sellUnit: (unitId) => this.sellUnit(unitId),
    });

    // 注册渲染到统一 GameLoop
    this.gameLoop.addRenderListener(() => this.render());

    console.log('[Game] 系统初始化完成');
  }

  private resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (this.uiRenderer) {
      this.uiRenderer.setSize(this.width, this.height);
    }
  }

  private setLoadingProgress(percent: number, text: string): void {
    const progress = document.getElementById('loading-progress');
    const loadingText = document.getElementById('loading-text');
    if (progress) progress.style.width = `${percent}%`;
    if (loadingText) loadingText.textContent = text;
  }

  private hideLoading(): void {
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('hidden');
  }

  private async loadData(): Promise<void> {
    this.setLoadingProgress(30, '加载棋子数据...');
    await new Promise(r => setTimeout(r, 100));
    this.setLoadingProgress(50, '加载技能数据...');
    await new Promise(r => setTimeout(r, 100));
    this.setLoadingProgress(70, '加载装备数据...');
    await new Promise(r => setTimeout(r, 100));
    this.setLoadingProgress(90, '加载关卡配置...');
    const { initGameData } = await import('../data/index');
    initGameData();
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.gameLoop.start();
  }

  stop(): void {
    this.isRunning = false;
    this.gameLoop.stop();
  }

  private render(): void {
    if (this.uiRenderer) {
      this.uiRenderer.render(this.state, {
        dragUnit: this.inputHandler.getDragUnit(),
        dragX: this.inputHandler.getMouseX(),
        dragY: this.inputHandler.getMouseY(),
        isDragging: this.inputHandler.getIsDragging(),
        selectedUnit: this.inputHandler.getSelectedUnit(),
        hoverUnit: this.inputHandler.getHoverUnit(),
        mouseX: this.inputHandler.getMouseX(),
        mouseY: this.inputHandler.getMouseY(),
      });
      return;
    }

    this.ctx.fillStyle = '#0f1923';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  startNewGame(): void {
    this.state.reset();
    this.state.phase = GamePhase.PREPARING;
    console.log('[Game] 新游戏开始，金币:', this.state.hero.gold, '关卡:', this.state.currentLevel);
  }

  getState(): GameState {
    return this.state;
  }

  private doDraw(pool: DrawPoolType): void {
    const cost = this.drawSystem.getPoolCost(pool);
    if (this.state.hero.gold < cost) {
      console.log('[Game] 金币不足，需要:', cost, '当前:', this.state.hero.gold);
      return;
    }

    const results = this.drawSystem.draw(pool);
    if (results.length > 0) {
      this.state.phase = GamePhase.CHOOSING;
      console.log('[Game] 生成', results.length, '个候选，请选择');
    }
  }

  private doBattle(): void {
    if (this.state.hero.board.length === 0) {
      console.log('[Game] 战场上没有棋子');
      return;
    }
    console.log('[Game] 开始战斗！棋子:', this.state.hero.board.length, '个');

    if (isBossLevel(this.state.currentLevel)) {
      this.uiRenderer.triggerBossEntry();
      console.log('[Game] Boss战！触发入场动画');
    }

    this.battleSystem.startBattle().then(() => {
      if (this.state.hero.currentHp > 0) {
        // 胜利后触发遗物选择
        this.showRelicSelection();
      }
    });
  }

  private showRelicSelection(): void {
    const candidates = getRandomRelics(3);
    this.state.relicCandidates = candidates;
    this.state.phase = GamePhase.CHOOSING_RELIC;
    console.log('[Game] 获胜！请选择一个遗物');
  }

  private chooseRelic(index: number): void {
    const relic = this.state.relicCandidates[index];
    if (!relic) return;

    this.state.relics.push(relic);
    this.state.relicCandidates = [];

    // 应用遗物效果到所有玩家棋子
    this.applyRelicEffects(relic);

    console.log('[Game] 获得遗物:', relic.name);

    // 遗物选择后，触发随机事件
    this.towerSystem.triggerPostBattleEvent();
  }

  private applyRelicEffects(relic: any): void {
    // 对当前所有棋子应用效果
    for (const unit of [...this.state.hero.board, ...this.state.hero.bench]) {
      relic.apply(unit.currentStats);
    }
  }

  private toggleSpeed(): void {
    this.state.battleSpeed = this.state.battleSpeed === 1 ? 2 : 1;
    console.log('[Game] 战斗倍速:', this.state.battleSpeed + 'x');
  }

  private sellUnit(unitId: string): void {
    const unit = this.state.removeFromBench(unitId);
    if (unit) {
      const refund = unit.star * 2 + unit.level; // 1星=2金, 2星=4金, 3星=6金, 4星=8金
      this.state.modifyGold(refund);
      console.log('[Game] 出售棋子:', unit.typeId, '★' + unit.star, '获得', refund, '金币');
    }
  }
}

// 启动
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

async function bootstrap() {
  window.addEventListener('error', (e) => {
    console.error('[Global Error]', e.error);
    document.body.innerHTML = `<div style="color:red;padding:20px;font-size:16px;white-space:pre-wrap;"><b>JS Error:</b>\n${e.error?.stack || e.message || 'unknown'}</div>`;
  });

  window.addEventListener('unhandledrejection', (e) => {
    console.error('[Unhandled Promise]', e.reason);
    document.body.innerHTML = `<div style="color:red;padding:20px;font-size:16px;white-space:pre-wrap;"><b>Promise Error:</b>\n${e.reason?.stack || e.reason?.message || 'unknown'}</div>`;
  });

  const game = Game.getInstance();
  await game.init();
  game.start();
}
