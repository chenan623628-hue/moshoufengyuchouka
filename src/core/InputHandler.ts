/**
 * 输入处理器 - 鼠标/触摸事件、命中测试、拖拽逻辑
 *
 * 从 Game.ts 拆分而来，遵循单一职责原则
 */

import { GameState, GamePhase, UnitInstance } from './State';
import { UIRenderer } from '../ui/UIRenderer';
import { FormationSystem } from '../systems/Formation';

/**
 * 输入处理回调接口
 * InputHandler 不直接持有系统引用，通过回调与 Game 通信
 */
export interface InputCallbacks {
  startNewGame(): void;
  doDraw(pool: string): void;
  doBattle(): void;
  chooseCandidate(index: number): void;
  chooseRelic(index: number): void;
  executeEventOption(optionId: string): void;
  closeEvent(): void;
  autoMerge(): void;
  toggleSpeed(): void;
  sellUnit(unitId: string): void;
}

export class InputHandler {
  private state: GameState;
  private ui: UIRenderer;
  private canvas: HTMLCanvasElement;
  private formation: FormationSystem;
  private callbacks: InputCallbacks;

  // 拖拽状态
  private dragUnit: UnitInstance | null = null;
  private dragSource: 'bench' | 'board' | null = null;
  private mouseX: number = 0;
  private mouseY: number = 0;
  private isDragging: boolean = false;
  private selectedUnit: UnitInstance | null = null;
  private hoverUnit: UnitInstance | null = null;

  constructor(
    state: GameState,
    ui: UIRenderer,
    canvas: HTMLCanvasElement,
    formation: FormationSystem,
    callbacks: InputCallbacks,
  ) {
    this.state = state;
    this.ui = ui;
    this.canvas = canvas;
    this.formation = formation;
    this.callbacks = callbacks;
    this.bindEvents();
  }

  // ========== 渲染所需的状态访问 ==========

  getDragUnit(): UnitInstance | null { return this.dragUnit; }
  getMouseX(): number { return this.mouseX; }
  getMouseY(): number { return this.mouseY; }
  getIsDragging(): boolean { return this.isDragging; }
  getSelectedUnit(): UnitInstance | null { return this.selectedUnit; }
  getHoverUnit(): UnitInstance | null { return this.hoverUnit; }

  // ========== 事件绑定 ==========

  private bindEvents(): void {
    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (e.button === 2) {
        // 右键出售
        this.onRightClick(e.clientX - rect.left, e.clientY - rect.top);
        return;
      }
      this.onMouseDown(e.clientX - rect.left, e.clientY - rect.top);
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.onMouseMove(e.clientX - rect.left, e.clientY - rect.top);
    });
    this.canvas.addEventListener('mouseup', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.onMouseUp(e.clientX - rect.left, e.clientY - rect.top);
    });
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.onMouseDown(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
    });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.onMouseMove(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
    });
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.onMouseUp(e.changedTouches[0].clientX - rect.left, e.changedTouches[0].clientY - rect.top);
    });
  }

  // ========== 命中测试 ==========

  private hitTestButton(x: number, y: number): string | null {
    const layout = this.ui.getBottomBarLayout();
    for (const btn of layout.buttons) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        return btn.id;
      }
    }
    return null;
  }

  private hitTestUnit(x: number, y: number): { unit: UnitInstance; source: 'bench' | 'board' } | null {
    const boardArea = this.ui.getBoardDrawArea();
    const benchArea = this.ui.getBenchDrawArea();

    for (const unit of this.state.hero.board) {
      if (!unit.position) continue;
      const px = boardArea.offsetX + unit.position.x * boardArea.cellSize + boardArea.cellSize / 2;
      const py = boardArea.startY + unit.position.y * boardArea.cellSize + boardArea.cellSize / 2;
      if (Math.sqrt((x - px) ** 2 + (y - py) ** 2) < boardArea.cellSize * 0.4) {
        return { unit, source: 'board' };
      }
    }

    for (let i = 0; i < this.state.hero.bench.length; i++) {
      const unit = this.state.hero.bench[i];
      const col = i % benchArea.cols;
      const row = Math.floor(i / benchArea.cols);
      const px = benchArea.startX + col * benchArea.cellSize + benchArea.cellSize / 2;
      const py = benchArea.startY + row * benchArea.cellSize + benchArea.cellSize / 2;
      if (Math.sqrt((x - px) ** 2 + (y - py) ** 2) < benchArea.cellSize * 0.4) {
        return { unit, source: 'bench' };
      }
    }

    return null;
  }

  // ========== 鼠标事件处理 ==========

  private onMouseDown(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;

    switch (this.state.phase) {
      case GamePhase.MENU: {
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;
        if (x >= cx - 110 && x <= cx + 110 && y >= cy + 3 && y <= cy + 57) {
          this.callbacks.startNewGame();
        }
        break;
      }

      case GamePhase.PREPARING: {
        const btn = this.hitTestButton(x, y);
        if (btn) {
          this.handleButtonClick(btn);
          return;
        }
        const hit = this.hitTestUnit(x, y);
        if (hit) {
          // 使用 FormationSystem 管理拖拽
          if (this.formation.startDrag(hit.unit.id)) {
            this.dragUnit = hit.unit;
            this.dragSource = hit.source;
            this.isDragging = true;
            this.selectedUnit = hit.unit;
          }
        } else {
          this.selectedUnit = null;
          this.hoverUnit = null;
        }
        break;
      }

      case GamePhase.CHOOSING: {
        const cards = this.ui.getChooseCardLayout();
        if (cards) {
          for (const card of cards) {
            if (x >= card.cardX && x <= card.cardX + card.cardW &&
                y >= card.cardY && y <= card.cardY + card.cardH) {
              this.callbacks.chooseCandidate(card.index);
              return;
            }
          }
        }
        break;
      }

      case GamePhase.CHOOSING_RELIC: {
        const relicCards = this.ui.getRelicCardLayout();
        if (relicCards) {
          for (const card of relicCards) {
            if (x >= card.cardX && x <= card.cardX + card.cardW &&
                y >= card.cardY && y <= card.cardY + card.cardH) {
              this.callbacks.chooseRelic(card.index);
              return;
            }
          }
        }
        break;
      }

      case GamePhase.BATTLE: {
        // 检测加速按钮点击
        const sb = this.ui.getSpeedButtonLayout();
        if (x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h) {
          this.callbacks.toggleSpeed();
        }
        break;
      }

      case GamePhase.RANDOM_EVENT:
        this.handleEventClick(x, y);
        break;

      case GamePhase.GAME_OVER: {
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;
        if (x >= cx - 110 && x <= cx + 110 && y >= cy + 63 && y <= cy + 117) {
          this.callbacks.startNewGame();
        }
        break;
      }
    }
  }

  private onMouseMove(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;

    if (this.state.phase === GamePhase.PREPARING && !this.isDragging) {
      const hit = this.hitTestUnit(x, y);
      this.hoverUnit = hit ? hit.unit : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    }

    if (this.state.phase === GamePhase.CHOOSING) {
      const cards = this.ui.getChooseCardLayout();
      let onCard = false;
      if (cards) {
        for (const card of cards) {
          if (x >= card.cardX && x <= card.cardX + card.cardW &&
              y >= card.cardY && y <= card.cardY + card.cardH) {
            onCard = true;
            break;
          }
        }
      }
      this.canvas.style.cursor = onCard ? 'pointer' : 'default';
    }

    if (this.state.phase === GamePhase.CHOOSING_RELIC) {
      const cards = this.ui.getRelicCardLayout();
      let onCard = false;
      if (cards) {
        for (const card of cards) {
          if (x >= card.cardX && x <= card.cardX + card.cardW &&
              y >= card.cardY && y <= card.cardY + card.cardH) {
            onCard = true;
            break;
          }
        }
      }
      this.canvas.style.cursor = onCard ? 'pointer' : 'default';
    }

    if (this.state.phase === GamePhase.BATTLE) {
      this.hoverUnit = this.ui.getBattleUnitAtPosition(x, y);
      const sb = this.ui.getSpeedButtonLayout();
      const onSpeedBtn = x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h;
      this.canvas.style.cursor = onSpeedBtn ? 'pointer' : (this.hoverUnit ? 'pointer' : 'default');
    }

    if (this.isDragging) {
      this.canvas.style.cursor = 'grabbing';
    }
  }

  private onMouseUp(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;

    if (this.isDragging && this.dragUnit) {
      this.finishDrag(x, y);
      this.isDragging = false;
      this.dragUnit = null;
      this.dragSource = null;
    }

    if (this.state.phase === GamePhase.PREPARING) {
      this.canvas.style.cursor = 'default';
    }
  }

  // ========== 拖拽结束逻辑 ==========

  private finishDrag(x: number, y: number): void {
    const result = this.formation.endDrag({ x, y });
    if (result.success) {
      console.log('[Input] 棋子放置成功');
      this.callbacks.autoMerge();
    } else {
      console.log('[Input]', result.message || '放置失败');
    }
    this.formation.cancelDrag();
  }

  // ========== 按钮/事件点击 ==========

  private handleButtonClick(btn: string): void {
    switch (btn) {
      case 'draw_normal': this.callbacks.doDraw('normal'); break;
      case 'draw_elite': this.callbacks.doDraw('elite'); break;
      case 'draw_legend': this.callbacks.doDraw('legend'); break;
      case 'battle': this.callbacks.doBattle(); break;
    }
  }

  // ========== 右键出售 ==========

  private onRightClick(x: number, y: number): void {
    if (this.state.phase !== GamePhase.PREPARING) return;
    
    // 检查是否点击了待命区的棋子
    const hit = this.hitTestUnit(x, y);
    if (hit && hit.source === 'bench') {
      this.callbacks.sellUnit(hit.unit.id);
    }
  }

  private handleEventClick(x: number, y: number): void {
    const event = this.state.currentEvent;
    if (!event) return;

    const cx = this.canvas.width / 2;
    const panelH = 180 + event.options.length * 56;
    const panelY = this.canvas.height / 2 - panelH / 2;
    const panelW = Math.min(480, this.canvas.width - 40);
    const panelX = cx - panelW / 2;

    // 检查关闭按钮（右上角）
    if (x >= panelX + panelW - 44 && x <= panelX + panelW && y >= panelY && y <= panelY + 44) {
      this.callbacks.closeEvent();
      return;
    }

    event.options.forEach((option, i) => {
      const optY = panelY + 140 + i * 56;
      if (x >= cx - (panelW - 60) / 2 && x <= cx + (panelW - 60) / 2 && y >= optY - 21 && y <= optY + 21) {
        this.callbacks.executeEventOption(option.id);
      }
    });
  }
}
