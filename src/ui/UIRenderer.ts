/**
 * UI渲染器 - 界面绘制（优化版）
 * - 下方放棋子，上方放敌人
 * - 按钮均匀分布，不重叠
 * - 悬停查看棋子详细信息
 * - 动态布局适配屏幕
 */

import { GameState, GamePhase, DrawPoolType, UnitInstance, BattleStats, UnitJob } from '../core/State';
import { BOARD_CONFIG, getBenchConfig } from '../systems/Formation';
import { BattleSystem, BattleState } from '../systems/Battle';
import { ChessFactory } from '../entities/Chess';
import { getBossName } from '../data/levels';

export interface RenderOptions {
  dragUnit: UnitInstance | null;
  dragX: number;
  dragY: number;
  isDragging: boolean;
  selectedUnit: UnitInstance | null;
  hoverUnit: UnitInstance | null;
  mouseX: number;
  mouseY: number;
}

export class UIRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private battleSystem: BattleSystem | null = null;
  
  // 布局参数（动态计算）
  private topBarH = 52;
  private boardTopY = 0;      // 棋盘起始Y（含顶部信息）
  private boardDrawY = 0;     // 实际棋盘绘制起始Y
  private benchAreaY = 0;     // 待命区起始Y
  private bottomBarY = 0;     // 底部按钮栏Y
  private bottomBarH = 70;    // 底部按钮栏高度
  private boardOX = 0;        // 棋盘水平偏移
  
  // Boss动画状态
  private bossAnimTime = 0;          // Boss动画累计时间
  private bossParticles: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string }[] = [];
  private bossWarningAlpha = 0;      // Boss警告横幅透明度
  private bossWarningTimer = 0;      // Boss警告计时器
  private bossEntryComplete = false; // Boss入场动画是否完成
  private lastFrameTime = 0;         // 上一帧时间
  
  // 技能特效粒子
  private skillParticles: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string; alpha: number }[] = [];
  
  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.recalcLayout();
  }
  
  setBattleSystem(bs: BattleSystem): void {
    this.battleSystem = bs;
    // 注册技能特效回调
    bs.setSkillEffectCallback((gridX, gridY, color) => {
      const cellSize = this.getAdaptiveCellSize();
      const px = this.boardOX + gridX * cellSize + cellSize / 2;
      const py = this.boardDrawY + gridY * cellSize + cellSize / 2;
      this.emitSkillParticles(px, py, color, 25);
      this.emitSkillRing(px, py, color);
    });
  }
  
  /**
   * 触发Boss入场动画
   */
  triggerBossEntry(): void {
    this.bossAnimTime = 0;
    this.bossWarningAlpha = 1;
    this.bossWarningTimer = 3.0; // 3秒警告动画
    this.bossEntryComplete = false;
    this.bossParticles = [];
  }
  
  /**
   * 重置Boss动画状态
   */
  resetBossAnim(): void {
    this.bossAnimTime = 0;
    this.bossWarningAlpha = 0;
    this.bossWarningTimer = 0;
    this.bossEntryComplete = false;
    this.bossParticles = [];
  }
  
  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.recalcLayout();
  }
  
  /** 重新计算布局 */
  private recalcLayout(): void {
    const cellSize = this.getAdaptiveCellSize();
    this.boardOX = (this.width - BOARD_CONFIG.width * cellSize) / 2;
    this.boardTopY = this.topBarH + 4;
    this.boardDrawY = this.boardTopY + 18; // 预留标签空间
    this.benchAreaY = this.boardDrawY + BOARD_CONFIG.height * cellSize + 8;
    this.bottomBarY = this.height - this.bottomBarH;
  }
  
  /** 根据屏幕大小计算合适的格子尺寸 */
  getAdaptiveCellSize(): number {
    const availableH = this.height - this.topBarH - 20 - 10 - 130 - 70; // 减去顶栏、标签、间隔、待命区、底栏
    const availableW = this.width - 40;
    const cellByH = Math.floor(availableH / BOARD_CONFIG.height);
    const cellByW = Math.floor(availableW / BOARD_CONFIG.width);
    return Math.max(50, Math.min(80, cellByH, cellByW));
  }
  
  render(state: GameState, options?: Partial<RenderOptions>): void {
    const opts: RenderOptions = {
      dragUnit: null,
      dragX: 0,
      dragY: 0,
      isDragging: false,
      selectedUnit: null,
      hoverUnit: null,
      mouseX: 0,
      mouseY: 0,
      ...options,
    };
    
    this.recalcLayout();
    
    // 计算帧时间
    const now = performance.now();
    const dt = this.lastFrameTime === 0 ? 0.016 : (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    
    switch (state.phase) {
      case GamePhase.MENU:
        this.resetBossAnim();
        this.renderMenu();
        break;
      case GamePhase.PREPARING:
        this.resetBossAnim();
        this.renderPreparing(state, opts);
        break;
      case GamePhase.CHOOSING:
        this.resetBossAnim();
        this.renderPreparing(state, opts); // 背景还是准备阶段
        this.renderChooseOverlay(state, opts);
        break;
      case GamePhase.CHOOSING_RELIC:
        this.resetBossAnim();
        this.renderPreparing(state, opts);
        this.renderRelicOverlay(state, opts);
        break;
      case GamePhase.BATTLE:
        this.renderBattle(state, opts, dt);
        break;
      case GamePhase.RANDOM_EVENT:
        this.resetBossAnim();
        this.renderRandomEvent(state);
        break;
      case GamePhase.GAME_OVER:
        this.resetBossAnim();
        this.renderGameOver(state);
        break;
    }
  }
  
  // ===================== 菜单 =====================
  private renderMenu(): void {
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    this.drawBackground();
    
    // 标题背景光效
    const glow = this.ctx.createRadialGradient(cx, cy - 80, 0, cx, cy - 80, 300);
    glow.addColorStop(0, 'rgba(255, 215, 0, 0.15)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    this.ctx.fillStyle = glow;
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    this.ctx.font = 'bold 64px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    // 文字阴影
    this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.ctx.fillText('⚔️ 魔兽风云', cx + 3, cy - 97);
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText('⚔️ 魔兽风云', cx, cy - 100);
    
    this.ctx.font = '20px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.fillText('棋子肉鸽爬塔游戏', cx, cy - 45);
    
    this.drawButton(cx, cy + 30, 220, 54, '#4CAF50', '🟢 开始游戏', 20);
    
    this.ctx.font = '14px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    this.ctx.fillText('4种族 · 16棋子 · 无限爬塔', cx, cy + 90);
  }
  
  // ===================== 准备阶段 =====================
  private renderPreparing(state: GameState, opts: RenderOptions): void {
    this.drawBackground();
    this.drawTopBar(state);
    this.drawBoard(state);
    this.drawBench(state);
    this.drawBottomBar(state);
    this.drawRelicsBar(state);
    
    // 拖拽中的棋子
    if (opts.isDragging && opts.dragUnit) {
      this.drawUnitCard(opts.dragX, opts.dragY, opts.dragUnit, 0.75);
    }
    
    // 悬停/选中的棋子信息面板
    const infoUnit = opts.hoverUnit || opts.selectedUnit;
    if (infoUnit && !opts.isDragging) {
      this.drawUnitInfoPanel(infoUnit, opts.mouseX, opts.mouseY);
    }
  }
  
  /** 绘制遗物栏（底部上方） */
  private drawRelicsBar(state: GameState): void {
    if (state.relics.length === 0) return;
    
    const barY = this.bottomBarY - 42;
    const barH = 38;
    
    // 背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.fillRect(0, barY, this.width, barH);
    this.ctx.fillStyle = 'rgba(224, 64, 251, 0.15)';
    this.ctx.fillRect(0, barY, this.width, 1);
    
    // 标题
    this.ctx.font = '12px "Microsoft YaHei"';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#e040fb';
    this.ctx.fillText('🏆 遗物:', 12, barY + barH / 2);
    
    // 遗物图标列表
    const startX = 75;
    state.relics.forEach((relic, i) => {
      const rx = startX + i * 36;
      // 图标
      this.ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(relic.icon, rx + 16, barY + barH / 2);
    });
  }
  
  // ===================== 候选选择面板（5选1）=====================
  private renderChooseOverlay(state: GameState, opts: RenderOptions): void {
    const candidates = state.drawCandidates;
    if (candidates.length === 0) return;
    
    // 半透明遮罩
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    // 面板尺寸
    const cardW = 110;
    const cardH = 150;
    const gap = 16;
    const totalW = candidates.length * cardW + (candidates.length - 1) * gap;
    const panelW = totalW + 60;
    const panelH = cardH + 120;
    const panelX = cx - panelW / 2;
    const panelY = cy - panelH / 2;
    
    // 面板阴影
    this.ctx.fillStyle = 'rgba(0,0,0,0.4)';
    this.ctx.beginPath();
    this.ctx.roundRect(panelX + 4, panelY + 4, panelW, panelH, 16);
    this.ctx.fill();
    
    // 面板背景
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(panelX, panelY, panelW, panelH, 16);
    this.ctx.fill();
    this.ctx.stroke();
    
    // 标题
    this.ctx.font = 'bold 22px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText('🎴 选择一个棋子', cx, panelY + 30);
    
    this.ctx.font = '13px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.ctx.fillText('点击你想获得的棋子', cx, panelY + 55);
    
    // 5个候选卡片
    const cardsStartX = cx - totalW / 2;
    const cardsStartY = panelY + 75;
    
    candidates.forEach((unit, i) => {
      const cardX = cardsStartX + i * (cardW + gap);
      const cardY = cardsStartY;
      const cardCX = cardX + cardW / 2;
      const cardCY = cardY + cardH / 2;
      
      // 检查鼠标悬停
      const isHover = opts.mouseX >= cardX && opts.mouseX <= cardX + cardW &&
                       opts.mouseY >= cardY && opts.mouseY <= cardY + cardH;
      
      // 卡片背景
      if (isHover) {
        // 悬停发光
        this.ctx.shadowColor = '#ffd700';
        this.ctx.shadowBlur = 15;
      }
      
      this.ctx.fillStyle = isHover ? 'rgba(255, 215, 0, 0.15)' : 'rgba(255, 255, 255, 0.05)';
      this.ctx.beginPath();
      this.ctx.roundRect(cardX, cardY, cardW, cardH, 10);
      this.ctx.fill();
      
      this.ctx.strokeStyle = isHover ? '#ffd700' : 'rgba(255, 255, 255, 0.2)';
      this.ctx.lineWidth = isHover ? 2 : 1;
      this.ctx.beginPath();
      this.ctx.roundRect(cardX, cardY, cardW, cardH, 10);
      this.ctx.stroke();
      
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
      
      // 棋子图标（复用 drawUnitCard）
      this.drawUnitCard(cardCX, cardCY - 10, unit, 1, cardW * 0.65);
      
      // 棋子名字
      const typeData = ChessFactory.getUnitType(unit.typeId);
      if (typeData) {
        this.ctx.font = 'bold 13px "Microsoft YaHei"';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'top';
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText(typeData.name, cardCX, cardY + cardH - 32);
        
        // 种族+职业
        const raceName = unit.typeId.startsWith('hu_') ? '人类' :
                         unit.typeId.startsWith('or_') ? '兽族' :
                         unit.typeId.startsWith('ud_') ? '亡灵' :
                         unit.typeId.startsWith('ne_') ? '暗夜' : '?';
        this.ctx.font = '10px "Microsoft YaHei"';
        this.ctx.fillStyle = unit.star === 4 ? 'rgba(224,64,251,0.8)' : 'rgba(255,255,255,0.45)';
        const starLabel = unit.star === 4 ? `★★★★ 传说` : `${raceName} · ★${unit.star}`;
        this.ctx.fillText(starLabel, cardCX, cardY + cardH - 16);
      }
    });
    
    // 悬停的候选棋子 → 显示详细信息面板
    const hoverCard = this.findHoveredCard(candidates, cardsStartX, cardsStartY, cardW, cardH, gap, opts.mouseX, opts.mouseY);
    if (hoverCard !== null) {
      const hoverUnit = candidates[hoverCard];
      const hCardX = cardsStartX + hoverCard * (cardW + gap);
      const hCardY = cardsStartY;
      // 信息面板位置：卡片正下方
      const infoX = hCardX + cardW / 2;
      const infoY = hCardY + cardH + 15;
      this.drawUnitInfoPanel(hoverUnit, infoX, infoY, true);
    }
  }
  
  // ===================== 遗物选择 =====================
  private renderRelicOverlay(state: GameState, opts: RenderOptions): void {
    const candidates = state.relicCandidates;
    if (candidates.length === 0) return;
    
    // 半透明遮罩
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    // 面板尺寸
    const cardW = 200;
    const cardH = 220;
    const gap = 24;
    const totalW = candidates.length * cardW + (candidates.length - 1) * gap;
    const panelW = totalW + 60;
    const panelH = cardH + 100;
    const panelX = cx - panelW / 2;
    const panelY = cy - panelH / 2;
    
    // 面板阴影
    this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.ctx.beginPath();
    this.ctx.roundRect(panelX + 4, panelY + 4, panelW, panelH, 16);
    this.ctx.fill();
    
    // 面板背景
    const bgGrad = this.ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
    bgGrad.addColorStop(0, '#1a1a2e');
    bgGrad.addColorStop(1, '#16213e');
    this.ctx.fillStyle = bgGrad;
    this.ctx.strokeStyle = '#e040fb';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(panelX, panelY, panelW, panelH, 16);
    this.ctx.fill();
    this.ctx.stroke();
    
    // 标题
    this.ctx.font = 'bold 24px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#e040fb';
    this.ctx.fillText('🏆 选择一个遗物', cx, panelY + 30);
    
    this.ctx.font = '13px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.ctx.fillText('遗物效果永久生效，选择一个强化你的队伍', cx, panelY + 55);
    
    // 遗物卡片
    const cardsStartX = cx - totalW / 2;
    const cardsStartY = panelY + 75;
    
    candidates.forEach((relic, i) => {
      const cardX = cardsStartX + i * (cardW + gap);
      const cardY = cardsStartY;
      const cardCX = cardX + cardW / 2;
      
      // 检查鼠标悬停
      const isHover = opts.mouseX >= cardX && opts.mouseX <= cardX + cardW &&
                       opts.mouseY >= cardY && opts.mouseY <= cardY + cardH;
      
      // 悬停发光
      if (isHover) {
        this.ctx.shadowColor = relic.color;
        this.ctx.shadowBlur = 20;
      }
      
      // 卡片背景
      this.ctx.fillStyle = isHover ? `${relic.color}22` : 'rgba(255, 255, 255, 0.05)';
      this.ctx.beginPath();
      this.ctx.roundRect(cardX, cardY, cardW, cardH, 12);
      this.ctx.fill();
      
      this.ctx.strokeStyle = isHover ? relic.color : 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = isHover ? 2.5 : 1;
      this.ctx.beginPath();
      this.ctx.roundRect(cardX, cardY, cardW, cardH, 12);
      this.ctx.stroke();
      
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
      
      // 遗物图标（大号）
      this.ctx.font = '48px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(relic.icon, cardCX, cardY + 55);
      
      // 遗物名称
      this.ctx.font = 'bold 16px "Microsoft YaHei"';
      this.ctx.fillStyle = relic.color;
      this.ctx.fillText(relic.name, cardCX, cardY + 105);
      
      // 遗物描述
      this.ctx.font = '13px "Microsoft YaHei"';
      this.ctx.fillStyle = 'rgba(255,255,255,0.75)';
      // 分行显示描述
      const descLines = this.wrapText(relic.description, cardW - 24);
      descLines.forEach((line, li) => {
        this.ctx.fillText(line, cardCX, cardY + 135 + li * 18);
      });
    });
  }
  
  /** 文本自动换行 */
  private wrapText(text: string, maxWidth: number): string[] {
    const words = text.split('');
    const lines: string[] = [];
    let currentLine = '';
    for (const char of words) {
      const testLine = currentLine + char;
      const metrics = this.ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = char;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines.length > 0 ? lines : [text];
  }
  
  /** 获取遗物卡片布局（供点击检测） */
  getRelicCardLayout(): { cardX: number; cardY: number; cardW: number; cardH: number; index: number }[] | null {
    const cardW = 200;
    const cardH = 220;
    const gap = 24;
    const totalW = 3 * cardW + 2 * gap;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const panelH = cardH + 100;
    const panelY = cy - panelH / 2;
    const cardsStartX = cx - totalW / 2;
    const cardsStartY = panelY + 75;
    
    const cards = [];
    for (let i = 0; i < 3; i++) {
      cards.push({
        cardX: cardsStartX + i * (cardW + gap),
        cardY: cardsStartY,
        cardW,
        cardH,
        index: i,
      });
    }
    return cards;
  }
  
  // ===================== 战斗加速按钮 =====================
  
  private drawSpeedButton(state: GameState): void {
    const btnW = 70;
    const btnH = 32;
    const btnX = this.width - btnW - 12;
    const btnY = this.topBarH + 6;
    const speed = state.battleSpeed;
    
    // 按钮背景
    this.ctx.fillStyle = speed === 2 ? 'rgba(231, 76, 60, 0.8)' : 'rgba(52, 152, 219, 0.6)';
    this.ctx.beginPath();
    this.ctx.roundRect(btnX, btnY, btnW, btnH, 8);
    this.ctx.fill();
    this.ctx.strokeStyle = speed === 2 ? '#e74c3c' : '#3498db';
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();
    
    // 按钮文字
    this.ctx.font = 'bold 14px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#fff';
    this.ctx.fillText(speed === 2 ? '⏩ x2' : '▶ x1', btnX + btnW / 2, btnY + btnH / 2);
  }
  
  getSpeedButtonLayout(): { x: number; y: number; w: number; h: number } {
    const btnW = 70;
    const btnH = 32;
    return {
      x: this.width - btnW - 12,
      y: this.topBarH + 6,
      w: btnW,
      h: btnH,
    };
  }
  
  // ===================== 技能特效粒子 =====================
  
  emitSkillParticles(x: number, y: number, color: string, count: number = 20): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
      const speed = 60 + Math.random() * 120;
      this.skillParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.6 + Math.random() * 0.8,
        maxLife: 0.6 + Math.random() * 0.8,
        size: 3 + Math.random() * 5,
        color,
        alpha: 1,
      });
    }
  }
  
  emitSkillRing(x: number, y: number, color: string): void {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 / 12) * i;
      const speed = 100;
      this.skillParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        maxLife: 0.5,
        size: 4,
        color,
        alpha: 1,
      });
    }
  }
  
  private updateAndDrawSkillParticles(dt: number): void {
    for (let i = this.skillParticles.length - 1; i >= 0; i--) {
      const p = this.skillParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.skillParticles.splice(i, 1);
        continue;
      }
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }
  
  // ===================== 战斗阶段 =====================
  private renderBattle(state: GameState, opts?: RenderOptions, dt: number = 0.016): void {
    this.drawBackground();
    this.drawTopBar(state);
    
    // Boss战检测
    const isBoss = this.battleSystem?.getIsBossLevel() ?? false;
    
    // Boss入场警告动画
    if (isBoss && this.bossWarningTimer > 0) {
      this.bossWarningTimer -= dt;
      this.bossAnimTime += dt;
      this.updateBossParticles(dt);
      this.drawBossWarning(state);
      // 在警告期间也绘制战场（暗化的）
      this.drawBattleField(state, opts, dt, isBoss, true);
      return;
    }
    
    this.bossAnimTime += dt;
    this.updateBossParticles(dt);
    
    this.drawBattleField(state, opts, dt, isBoss, false);
    
    // Boss专属顶部HP大条
    if (isBoss) {
      this.drawBossHpBar(state, opts, dt);
    }
    
    // 加速按钮（右上角）
    this.drawSpeedButton(state);
    
    // 技能特效粒子
    this.updateAndDrawSkillParticles(dt);
    
    // 战斗中悬停单位信息面板
    if (opts && opts.hoverUnit) {
      this.drawUnitInfoPanel(opts.hoverUnit, opts.mouseX, opts.mouseY);
    }
  }
  
  /** 绘制战场（含Boss特效） */
  private drawBattleField(state: GameState, opts: RenderOptions | undefined, dt: number, isBoss: boolean, dimmed: boolean): void {
    const cellSize = this.getAdaptiveCellSize();
    const ox = this.boardOX;
    
    // 战场网格
    for (let y = 0; y < BOARD_CONFIG.height; y++) {
      for (let x = 0; x < BOARD_CONFIG.width; x++) {
        const px = ox + x * cellSize;
        const py = this.boardDrawY + y * cellSize;
        if (y < 2) {
          this.ctx.fillStyle = isBoss ? 'rgba(180, 40, 40, 0.15)' : 'rgba(220, 80, 80, 0.12)';
        } else if (y > 2) {
          this.ctx.fillStyle = 'rgba(80, 150, 220, 0.12)';
        } else {
          this.ctx.fillStyle = 'rgba(255, 255, 100, 0.06)';
        }
        this.ctx.fillRect(px, py, cellSize, cellSize);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(px, py, cellSize, cellSize);
      }
    }
    
    // 分隔线
    const sepY1 = this.boardDrawY + 2 * cellSize;
    const sepY2 = this.boardDrawY + 3 * cellSize;
    this.ctx.strokeStyle = isBoss ? 'rgba(255, 60, 60, 0.5)' : 'rgba(255, 200, 80, 0.35)';
    this.ctx.lineWidth = isBoss ? 2 : 1.5;
    this.ctx.setLineDash([6, 4]);
    this.ctx.beginPath();
    this.ctx.moveTo(ox, sepY1);
    this.ctx.lineTo(ox + BOARD_CONFIG.width * cellSize, sepY1);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(ox, sepY2);
    this.ctx.lineTo(ox + BOARD_CONFIG.width * cellSize, sepY2);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
    
    // 区域标签
    this.ctx.font = '11px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    this.ctx.fillStyle = isBoss ? 'rgba(255, 80, 80, 0.8)' : 'rgba(220, 100, 100, 0.6)';
    this.ctx.fillText(isBoss ? '💀 Boss区域' : '⚡ 敌方', ox + BOARD_CONFIG.width * cellSize / 2, this.boardDrawY + 2);
    this.ctx.fillStyle = 'rgba(100, 180, 220, 0.6)';
    this.ctx.fillText('🛡️ 我方', ox + BOARD_CONFIG.width * cellSize / 2, sepY2 + 2);
    
    // 绘制战斗单位
    if (this.battleSystem) {
      const units = this.battleSystem.getUnits();
      
      // 敌人（Boss用专属渲染）
      for (const eu of units.enemy) {
        if (!eu.isDead) {
          const px = ox + eu.position.x * cellSize + cellSize / 2;
          const py = this.boardDrawY + eu.position.y * cellSize + cellSize / 2;
          const isThisBoss = isBoss && eu.unit.typeId.startsWith('boss_');
          if (isThisBoss) {
            this.drawBossUnit(px, py, eu, cellSize, dt);
          } else {
            this.drawBattleUnit(px, py, eu, 'enemy', cellSize);
          }
        }
      }
      
      // 玩家
      for (const pu of units.player) {
        if (!pu.isDead) {
          const px = ox + pu.position.x * cellSize + cellSize / 2;
          const py = this.boardDrawY + pu.position.y * cellSize + cellSize / 2;
          this.drawBattleUnit(px, py, pu, 'player', cellSize);
        }
      }
      
      // 战斗日志（右侧小面板）
      this.drawBattleLogs();
      
      // 战斗时间（顶部信息栏）
      const bs = this.battleSystem.getBattleState();
      this.ctx.font = '14px "Microsoft YaHei"';
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
      const timeText = bs === BattleState.PREPARING
        ? '准备中...'
        : `${this.battleSystem.getBattleTime().toFixed(1)}s / 30s`;
      this.ctx.fillText(timeText, this.width / 2, this.topBarH - 6);
    }
    
    // 暗化遮罩
    if (dimmed) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      this.ctx.fillRect(0, 0, this.width, this.height);
    }
  }
  
  // ===================== Boss专属渲染 =====================
  
  /** 绘制Boss单位（专属特效） */
  private drawBossUnit(x: number, y: number, bu: any, cellSize: number, dt: number): void {
    const size = cellSize * 1.1; // Boss比普通单位大10%
    const radius = size / 2;
    const stats = bu.getEffectiveStats();
    const t = this.bossAnimTime;
    
    this.ctx.save();
    
    // ---- Boss光环 ----
    // 外圈脉冲
    const pulseRadius = radius + 8 + Math.sin(t * 3) * 4;
    const pulseAlpha = 0.15 + Math.sin(t * 2) * 0.1;
    this.ctx.beginPath();
    this.ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = `rgba(255, 40, 40, ${pulseAlpha})`;
    this.ctx.fill();
    
    // 内圈旋转光环
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(t * 0.5);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius + 4, 0, Math.PI * 1.5);
    this.ctx.strokeStyle = `rgba(255, 100, 0, ${0.4 + Math.sin(t * 4) * 0.2})`;
    this.ctx.lineWidth = 2.5;
    this.ctx.stroke();
    this.ctx.restore();
    
    // 反向旋转光环
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(-t * 0.8);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius + 10, 0.5, Math.PI * 1.2 + 0.5);
    this.ctx.strokeStyle = `rgba(255, 200, 0, ${0.2 + Math.sin(t * 3) * 0.15})`;
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();
    this.ctx.restore();
    
    // ---- 阴影（大阴影） ----
    this.ctx.beginPath();
    this.ctx.ellipse(x + 3, y + radius + 6, radius * 0.8, 4, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(0,0,0,0.4)';
    this.ctx.fill();
    
    // ---- 主体 ----
    const bossColor = this.getBossColor(bu.unit.typeId);
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    const bossGrad = this.ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
    bossGrad.addColorStop(0, this.lightenColor(bossColor, 50));
    bossGrad.addColorStop(0.6, bossColor);
    bossGrad.addColorStop(1, this.darkenColor(bossColor, 30));
    this.ctx.fillStyle = bossGrad;
    this.ctx.fill();
    
    // Boss专属边框（粗金色 + 外发光）
    this.ctx.shadowColor = '#ff4444';
    this.ctx.shadowBlur = 12;
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 3.5;
    this.ctx.stroke();
    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
    
    // ---- Boss名字 ----
    const name = this.getBossName(bu.unit.typeId);
    this.ctx.font = `bold ${Math.max(12, size * 0.2)}px "Microsoft YaHei"`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    // 文字描边
    this.ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    this.ctx.lineWidth = 3;
    this.ctx.strokeText(name, x, y - radius * 0.3);
    // 文字
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText(name, x, y - radius * 0.3);
    
    // BOSS标签
    this.ctx.font = `bold ${Math.max(8, size * 0.11)}px "Microsoft YaHei"`;
    this.ctx.fillStyle = '#ff4444';
    const bossTag = '👑 BOSS';
    this.ctx.fillText(bossTag, x, y - radius - 12);
    
    // ---- HP条（Boss专用） ----
    this.drawBossMiniHpBar(x, y + radius + 2, size * 0.85, stats);
    
    // ---- 属性文字 ----
    this.ctx.font = `${Math.max(9, size * 0.14)}px "Microsoft YaHei"`;
    this.ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    this.ctx.lineWidth = 2;
    this.ctx.fillStyle = '#ff6600';
    const atkText = `⚔${stats.attack}`;
    this.ctx.strokeText(atkText, x - 15, y + radius * 0.5);
    this.ctx.fillText(atkText, x - 15, y + radius * 0.5);
    this.ctx.fillStyle = '#42a5f5';
    const defText = `🛡${stats.defense}`;
    this.ctx.strokeText(defText, x + 18, y + radius * 0.5);
    this.ctx.fillText(defText, x + 18, y + radius * 0.5);
    
    // ---- Boss粒子 ----
    this.drawBossParticles(x, y, radius);
    
    // Buff显示
    if (bu.unit.buffs && bu.unit.buffs.length > 0) {
      this.ctx.font = `${Math.max(8, size * 0.12)}px "Microsoft YaHei"`;
      this.ctx.fillStyle = '#00bcd4';
      const buffNames = bu.unit.buffs.map((b: any) => b.name).join(' ');
      this.ctx.fillText(buffNames, x, y - radius - 24);
    }
    
    this.ctx.restore();
  }
  
  /** 获取Boss颜色 */
  private getBossColor(typeId: string): string {
    const bossColors: { [key: string]: string } = {
      boss_troll: '#2d5a1e',    // 巨魔 - 深绿
      boss_ogre: '#5a3d1e',     // 食人魔 - 棕色
      boss_dragon: '#8b1a1a',   // 红龙 - 暗红
      boss_lich: '#1a1a4e',     // 巫妖王 - 暗紫蓝
    };
    return bossColors[typeId] || '#8b0000';
  }
  
  /** 获取Boss名称 */
  private getBossName(typeId: string): string {
    const bossNames: { [key: string]: string } = {
      boss_troll: '巨魔领袖',
      boss_ogre: '食人魔王',
      boss_dragon: '红龙',
      boss_lich: '巫妖王',
    };
    return bossNames[typeId] || 'BOSS';
  }
  
  /** 深化颜色 */
  private darkenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - percent);
    const g = Math.max(0, ((num >> 8) & 0xff) - percent);
    const b = Math.max(0, (num & 0xff) - percent);
    return `rgb(${r},${g},${b})`;
  }
  
  /** 更新Boss粒子 */
  private updateBossParticles(dt: number): void {
    // 生成新粒子
    if (this.bossAnimTime > 0 && Math.random() < 0.3) {
      this.bossParticles.push({
        x: this.width / 2 + (Math.random() - 0.5) * 200,
        y: this.boardDrawY + 30 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 20,
        vy: -20 - Math.random() * 30,
        life: 1.0,
        maxLife: 1.0,
        size: 2 + Math.random() * 3,
        color: Math.random() > 0.5 ? '#ff4444' : '#ffd700',
      });
    }
    
    // 更新已有粒子
    for (let i = this.bossParticles.length - 1; i >= 0; i--) {
      const p = this.bossParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 0.8;
      if (p.life <= 0) {
        this.bossParticles.splice(i, 1);
      }
    }
    
    // 限制粒子数量
    if (this.bossParticles.length > 50) {
      this.bossParticles = this.bossParticles.slice(-50);
    }
  }
  
  /** 绘制Boss粒子 */
  private drawBossParticles(centerX: number, centerY: number, radius: number): void {
    for (const p of this.bossParticles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color.replace(')', `,${alpha})`).replace('rgb', 'rgba').replace('#ff4444', `rgba(255,68,68,${alpha})`).replace('#ffd700', `rgba(255,215,0,${alpha})`);
      // 简化：直接用rgba
      if (p.color === '#ff4444') {
        this.ctx.fillStyle = `rgba(255,68,68,${alpha})`;
      } else {
        this.ctx.fillStyle = `rgba(255,215,0,${alpha})`;
      }
      this.ctx.fill();
    }
  }
  
  /** Boss专用迷你HP条 */
  private drawBossMiniHpBar(x: number, y: number, width: number, stats: BattleStats): void {
    const barH = 5;
    const barX = x - width / 2;
    
    this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
    this.ctx.fillRect(barX, y, width, barH);
    
    const hpRatio = Math.max(0, stats.hp / stats.maxHp);
    // Boss HP条渐变
    const hpGrad = this.ctx.createLinearGradient(barX, y, barX + width, y);
    if (hpRatio > 0.6) {
      hpGrad.addColorStop(0, '#ff4444');
      hpGrad.addColorStop(1, '#ff8800');
    } else if (hpRatio > 0.3) {
      hpGrad.addColorStop(0, '#ff6600');
      hpGrad.addColorStop(1, '#ffaa00');
    } else {
      hpGrad.addColorStop(0, '#ff0000');
      hpGrad.addColorStop(1, '#ff3300');
    }
    this.ctx.fillStyle = hpGrad;
    this.ctx.fillRect(barX, y, width * hpRatio, barH);
    
    // 金色边框
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(barX, y, width, barH);
  }
  
  /** Boss顶部大HP条 */
  private drawBossHpBar(state: GameState, opts: RenderOptions | undefined, dt: number): void {
    if (!this.battleSystem) return;
    const units = this.battleSystem.getUnits();
    const boss = units.enemy.find(e => !e.isDead && e.unit.typeId.startsWith('boss_'));
    if (!boss) return;
    
    const stats = boss.getEffectiveStats();
    const bossName = this.getBossName(boss.unit.typeId);
    const hpRatio = Math.max(0, stats.hp / stats.maxHp);
    
    const barW = Math.min(500, this.width - 80);
    const barH = 22;
    const barX = (this.width - barW) / 2;
    const barY = this.topBarH + 6;
    
    this.ctx.save();
    
    // 背景
    this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
    this.ctx.beginPath();
    this.ctx.roundRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);
    this.ctx.fill();
    
    // 空血条
    this.ctx.fillStyle = 'rgba(60,20,20,0.8)';
    this.ctx.beginPath();
    this.ctx.roundRect(barX, barY, barW, barH, 4);
    this.ctx.fill();
    
    // 血条渐变
    const hpGrad = this.ctx.createLinearGradient(barX, barY, barX + barW * hpRatio, barY);
    hpGrad.addColorStop(0, '#cc0000');
    hpGrad.addColorStop(0.5, '#ff2200');
    hpGrad.addColorStop(1, '#ff6600');
    this.ctx.fillStyle = hpGrad;
    this.ctx.beginPath();
    this.ctx.roundRect(barX, barY, barW * hpRatio, barH, 4);
    this.ctx.fill();
    
    // 光泽
    this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
    this.ctx.fillRect(barX + 2, barY + 1, barW * hpRatio - 4, barH / 2 - 1);
    
    // Boss名字 + HP数字
    const hpText = `${Math.max(0, Math.floor(stats.hp))} / ${stats.maxHp}`;
    this.ctx.font = 'bold 13px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    // 描边
    this.ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    this.ctx.lineWidth = 2;
    this.ctx.strokeText(`👑 ${bossName}  ${hpText}`, this.width / 2, barY + barH / 2);
    this.ctx.fillStyle = '#fff';
    this.ctx.fillText(`👑 ${bossName}  ${hpText}`, this.width / 2, barY + barH / 2);
    
    // 金色边框
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.roundRect(barX, barY, barW, barH, 4);
    this.ctx.stroke();
    
    // 低血量闪烁效果
    if (hpRatio < 0.3 && hpRatio > 0) {
      const flashAlpha = Math.abs(Math.sin(this.bossAnimTime * 4)) * 0.15;
      this.ctx.fillStyle = `rgba(255, 0, 0, ${flashAlpha})`;
      this.ctx.beginPath();
      this.ctx.roundRect(barX, barY, barW, barH, 4);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }
  
  /** Boss入场警告横幅 */
  private drawBossWarning(state: GameState): void {
    const t = this.bossAnimTime;
    const alpha = this.bossWarningAlpha;
    
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, alpha);
    
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    // 全屏红色闪烁边框
    const borderFlash = Math.abs(Math.sin(t * 6));
    const borderWidth = 20 + borderFlash * 30;
    const borderAlpha = 0.3 + borderFlash * 0.3;
    
    // 上下左右边框
    const grad1 = this.ctx.createLinearGradient(0, 0, 0, borderWidth);
    grad1.addColorStop(0, `rgba(255, 0, 0, ${borderAlpha})`);
    grad1.addColorStop(1, 'rgba(255, 0, 0, 0)');
    this.ctx.fillStyle = grad1;
    this.ctx.fillRect(0, 0, this.width, borderWidth);
    
    const grad2 = this.ctx.createLinearGradient(0, this.height, 0, this.height - borderWidth);
    grad2.addColorStop(0, `rgba(255, 0, 0, ${borderAlpha})`);
    grad2.addColorStop(1, 'rgba(255, 0, 0, 0)');
    this.ctx.fillStyle = grad2;
    this.ctx.fillRect(0, this.height - borderWidth, this.width, borderWidth);
    
    const grad3 = this.ctx.createLinearGradient(0, 0, borderWidth, 0);
    grad3.addColorStop(0, `rgba(255, 0, 0, ${borderAlpha})`);
    grad3.addColorStop(1, 'rgba(255, 0, 0, 0)');
    this.ctx.fillStyle = grad3;
    this.ctx.fillRect(0, 0, borderWidth, this.height);
    
    const grad4 = this.ctx.createLinearGradient(this.width, 0, this.width - borderWidth, 0);
    grad4.addColorStop(0, `rgba(255, 0, 0, ${borderAlpha})`);
    grad4.addColorStop(1, 'rgba(255, 0, 0, 0)');
    this.ctx.fillStyle = grad4;
    this.ctx.fillRect(this.width - borderWidth, 0, borderWidth, this.height);
    
    // Boss名字（大字）
    const bossName = getBossName(state.currentLevel);
    const scale = Math.min(1, t * 2); // 缩放入场
    const shake = t > 0.5 ? (Math.random() - 0.5) * 4 : 0;
    
    this.ctx.save();
    this.ctx.translate(cx + shake, cy - 30);
    this.ctx.scale(scale, scale);
    
    // 文字阴影
    this.ctx.font = 'bold 72px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
    this.ctx.fillText(bossName, 3, 3);
    
    // 主文字
    const textGrad = this.ctx.createLinearGradient(-150, -30, 150, 30);
    textGrad.addColorStop(0, '#ff4444');
    textGrad.addColorStop(0.5, '#ff8800');
    textGrad.addColorStop(1, '#ffcc00');
    this.ctx.fillStyle = textGrad;
    this.ctx.fillText(bossName, 0, 0);
    
    this.ctx.restore();
    
    // "DANGER" 横条
    const dangerY = cy + 35;
    const dangerAlpha = Math.abs(Math.sin(t * 5));
    this.ctx.font = 'bold 18px "Microsoft YaHei"';
    this.ctx.fillStyle = `rgba(255, 60, 60, ${0.6 + dangerAlpha * 0.4})`;
    this.ctx.fillText('⚠ BOSS战 ⚠', cx, dangerY);
    
    // 关卡文字
    this.ctx.font = '16px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255,255,255,0.7)';
    this.ctx.fillText(`第 ${state.currentLevel} 层`, cx, dangerY + 30);
    
    // 底部粒子
    this.drawBossParticles(cx, cy + 80, 100);
    
    this.ctx.restore();
  }
  
  // ===================== 随机事件 =====================
  private renderRandomEvent(state: GameState): void {
    this.drawBackground();
    
    const event = state.currentEvent;
    if (!event) return;
    this.setCurrentEvent(event);
    
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    const panelW = Math.min(480, this.width - 40);
    const panelH = 180 + event.options.length * 56;
    const panelX = cx - panelW / 2;
    const panelY = cy - panelH / 2;
    
    // 面板阴影
    this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.ctx.beginPath();
    this.ctx.roundRect(panelX + 4, panelY + 4, panelW, panelH, 16);
    this.ctx.fill();
    
    // 面板
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.strokeStyle = '#ffd700';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(panelX, panelY, panelW, panelH, 16);
    this.ctx.fill();
    this.ctx.stroke();
    
    this.ctx.font = 'bold 28px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText(event.title, cx, panelY + 40);
    
    this.ctx.font = '15px "Microsoft YaHei"';
    this.ctx.fillStyle = '#bbb';
    this.ctx.fillText(event.description, cx, panelY + 75);
    
    this.ctx.font = '13px "Microsoft YaHei"';
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText(`💰 当前金币: ${state.hero.gold}`, cx, panelY + 105);
    
    event.options.forEach((option, i) => {
      const y = panelY + 140 + i * 56;
      const canAfford = !option.cost || state.hero.gold >= option.cost;
      const text = option.cost ? `${option.text} (${option.cost}💰)` : option.text;
      this.drawButton(cx, y, panelW - 60, 42, canAfford ? '#3498db' : '#444', text, 8);
    });
    
    // 关闭按钮（右上角）
    this.ctx.font = 'bold 20px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.ctx.fillText('✕', panelX + panelW - 24, panelY + 20);
  }
  
  /** 获取事件关闭按钮区域 */
  getEventCloseButton(): { x: number; y: number; w: number; h: number } | null {
    const event = this.currentEventRef;
    if (!event) return null;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const panelW = Math.min(480, this.width - 40);
    const panelH = 180 + event.options.length * 56;
    const panelX = cx - panelW / 2;
    const panelY = cy - panelH / 2;
    return { x: panelX + panelW - 44, y: panelY, w: 44, h: 44 };
  }
  
  private currentEventRef: any = null;
  
  setCurrentEvent(event: any): void {
    this.currentEventRef = event;
  }
  
  // ===================== 游戏结束 =====================
  private renderGameOver(state: GameState): void {
    const cx = this.width / 2;
    const cy = this.height / 2;
    
    this.drawBackground();
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    this.ctx.font = 'bold 56px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#ff4444';
    this.ctx.fillText('💀 游戏结束', cx, cy - 80);
    
    this.ctx.font = '24px "Microsoft YaHei"';
    this.ctx.fillStyle = '#fff';
    this.ctx.fillText(`最终到达第 ${state.currentLevel} 层`, cx, cy - 15);
    
    this.ctx.font = '18px "Microsoft YaHei"';
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText(`等级 Lv.${state.hero.level}  |  金币 ${state.hero.gold}`, cx, cy + 25);
    
    this.drawButton(cx, cy + 90, 220, 54, '#4CAF50', '🔄 重新开始', 12);
  }
  
  // ===================== 基础绘制 =====================
  
  private drawBackground(): void {
    const gradient = this.ctx.createLinearGradient(0, 0, this.width, this.height);
    gradient.addColorStop(0, '#0f1923');
    gradient.addColorStop(0.5, '#162032');
    gradient.addColorStop(1, '#0d1926');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // 微妙的网格纹理
    this.ctx.strokeStyle = 'rgba(255,255,255,0.015)';
    this.ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
  }
  
  private drawTopBar(state: GameState): void {
    // 半透明背景
    const barGrad = this.ctx.createLinearGradient(0, 0, 0, this.topBarH);
    barGrad.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    barGrad.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    this.ctx.fillStyle = barGrad;
    this.ctx.fillRect(0, 0, this.width, this.topBarH);
    // 底部线
    this.ctx.fillStyle = 'rgba(255, 215, 0, 0.15)';
    this.ctx.fillRect(0, this.topBarH - 1, this.width, 1);
    
    const midY = this.topBarH / 2;
    
    // 左侧信息
    this.ctx.font = '16px "Microsoft YaHei"';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    
    // HP
    this.ctx.fillStyle = '#ff6b6b';
    this.ctx.fillText(`❤️ ${state.hero.currentHp}/${state.hero.maxHp}`, 16, midY);
    
    // 金币
    this.ctx.fillStyle = '#ffd700';
    this.ctx.fillText(`💰 ${state.hero.gold}`, 130, midY);
    
    // 等级 + 经验条
    this.ctx.fillStyle = '#4CAF50';
    this.ctx.fillText(`⭐ Lv.${state.hero.level}`, 240, midY);
    const expNeeded = state.hero.level * 100;
    const expRatio = expNeeded > 0 ? state.hero.exp / expNeeded : 0;
    this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.ctx.fillRect(320, midY - 5, 80, 10);
    this.ctx.fillStyle = '#4CAF50';
    this.ctx.fillRect(320, midY - 5, 80 * Math.min(1, expRatio), 10);
    this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(320, midY - 5, 80, 10);
    
    // 中间 - 关卡
    this.ctx.textAlign = 'center';
    this.ctx.font = '18px "Microsoft YaHei"';
    this.ctx.fillStyle = '#fff';
    const isBoss = state.currentLevel % 5 === 0;
    if (isBoss) {
      this.ctx.fillStyle = '#ff4444';
      this.ctx.fillText(`🔥 BOSS战 · 第 ${state.currentLevel} 层`, this.width / 2, midY);
    } else {
      this.ctx.fillText(`第 ${state.currentLevel} 层`, this.width / 2, midY);
    }
    
    // 右侧 - 棋子数量
    this.ctx.textAlign = 'right';
    this.ctx.font = '14px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.ctx.fillText(`场上 ${state.hero.board.length}/8`, this.width - 16, midY - 8);
    this.ctx.fillText(`待命 ${state.hero.bench.length}/10`, this.width - 16, midY + 10);
  }
  
  // ===================== 棋盘（准备阶段）=====================
  
  private drawBoard(state: GameState): void {
    const cellSize = this.getAdaptiveCellSize();
    const ox = this.boardOX;
    
    for (let y = 0; y < BOARD_CONFIG.height; y++) {
      for (let x = 0; x < BOARD_CONFIG.width; x++) {
        const px = ox + x * cellSize;
        const py = this.boardDrawY + y * cellSize;
        
        if (y >= 3) {
          // 玩家区域（下方 3-4 行）
          this.ctx.fillStyle = 'rgba(80, 150, 220, 0.08)';
        } else if (y < 2) {
          // 敌人区域（上方 0-1 行）
          this.ctx.fillStyle = 'rgba(220, 80, 80, 0.08)';
        } else {
          // 中间区域
          this.ctx.fillStyle = 'rgba(255, 255, 100, 0.04)';
        }
        this.ctx.fillRect(px, py, cellSize, cellSize);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(px, py, cellSize, cellSize);
      }
    }
    
    // 分隔线
    const sepY1 = this.boardDrawY + 2 * cellSize;
    const sepY2 = this.boardDrawY + 3 * cellSize;
    this.ctx.strokeStyle = 'rgba(255, 200, 80, 0.25)';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([5, 4]);
    this.ctx.beginPath();
    this.ctx.moveTo(ox, sepY1);
    this.ctx.lineTo(ox + BOARD_CONFIG.width * cellSize, sepY1);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(ox, sepY2);
    this.ctx.lineTo(ox + BOARD_CONFIG.width * cellSize, sepY2);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
    
    // 区域标签
    this.ctx.font = '11px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    this.ctx.fillStyle = 'rgba(220, 100, 100, 0.5)';
    this.ctx.fillText('⚡ 敌方', ox + BOARD_CONFIG.width * cellSize / 2, this.boardDrawY + 2);
    this.ctx.fillStyle = 'rgba(100, 180, 220, 0.5)';
    this.ctx.fillText('🛡️ 我方（拖入棋子）', ox + BOARD_CONFIG.width * cellSize / 2, sepY2 + 2);
    
    // 玩家棋子
    for (const unit of state.hero.board) {
      if (unit.position) {
        const px = ox + unit.position.x * cellSize + cellSize / 2;
        const py = this.boardDrawY + unit.position.y * cellSize + cellSize / 2;
        this.drawUnitCard(px, py, unit, 1);
      }
    }
  }
  
  // ===================== 待命区 =====================
  
  private drawBench(state: GameState): void {
    const bc = getBenchConfig();
    // 动态计算待命区位置
    const cellSize = this.getAdaptiveCellSize();
    const benchY = this.boardDrawY + BOARD_CONFIG.height * cellSize + 8;
    const benchCellSize = Math.min(60, cellSize - 10);
    const benchCols = Math.min(9, Math.floor((this.width - 40) / benchCellSize));
    const benchRows = 2;
    const benchStartX = (this.width - benchCols * benchCellSize) / 2;
    
    // 标签
    this.ctx.font = '12px "Microsoft YaHei"';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    this.ctx.fillText(
      `📦 待命区 (${state.hero.bench.length}/10)`,
      this.width / 2, benchY - 2
    );
    
    // 待命区背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    this.ctx.beginPath();
    this.ctx.roundRect(benchStartX - 6, benchY - 2, benchCols * benchCellSize + 12, benchRows * benchCellSize + 6, 8);
    this.ctx.fill();
    
    // 待命区棋子
    for (let i = 0; i < state.hero.bench.length; i++) {
      const unit = state.hero.bench[i];
      const col = i % benchCols;
      const row = Math.floor(i / benchCols);
      const px = benchStartX + col * benchCellSize + benchCellSize / 2;
      const py = benchY + row * benchCellSize + benchCellSize / 2;
      this.drawUnitCard(px, py, unit, 1, benchCellSize);
    }
    
    // 空槽位
    for (let i = state.hero.bench.length; i < benchCols * benchRows; i++) {
      const col = i % benchCols;
      const row = Math.floor(i / benchCols);
      const px = benchStartX + col * benchCellSize;
      const py = benchY + row * benchCellSize;
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([3, 3]);
      this.ctx.strokeRect(px + 4, py + 4, benchCellSize - 8, benchCellSize - 8);
      this.ctx.setLineDash([]);
    }
    
    // 更新待命区配置供外部点击检测使用
    this.benchAreaY = benchY;
  }
  
  // ===================== 底部按钮栏 =====================
  
  private drawBottomBar(state: GameState): void {
    // 半透明背景
    const barGrad = this.ctx.createLinearGradient(0, this.bottomBarY, 0, this.height);
    barGrad.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
    barGrad.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
    this.ctx.fillStyle = barGrad;
    this.ctx.fillRect(0, this.bottomBarY, this.width, this.bottomBarH);
    // 顶部线
    this.ctx.fillStyle = 'rgba(255, 215, 0, 0.1)';
    this.ctx.fillRect(0, this.bottomBarY, this.width, 1);
    
    const btnY = this.bottomBarY + this.bottomBarH / 2;
    const margin = 16;
    const btnH = 44;
    
    // 4个按钮均匀分布
    const btnW = (this.width - margin * 2 - 30 * 3) / 4;
    const gap = 30;
    const startX = margin;
    
    const pools: { type: DrawPoolType; name: string; cost: number; color: string }[] = [
      { type: DrawPoolType.NORMAL, name: '普通抽卡', cost: 5, color: '#3498db' },
      { type: DrawPoolType.ELITE, name: '精英抽卡', cost: 20, color: '#9b59b6' },
      { type: DrawPoolType.LEGEND, name: '传说抽卡', cost: 40, color: '#f39c12' },
    ];
    
    pools.forEach((pool, i) => {
      const bx = startX + i * (btnW + gap) + btnW / 2;
      const canAfford = state.hero.gold >= pool.cost;
      this.drawButton(bx, btnY, btnW, btnH, canAfford ? pool.color : '#444', `${pool.name}\n${pool.cost}💰`, 8);
    });
    
    // 开战按钮
    const canBattle = state.hero.board.length > 0;
    const battleBtnX = startX + 3 * (btnW + gap) + btnW / 2;
    this.drawButton(battleBtnX, btnY, btnW, btnH, canBattle ? '#e74c3c' : '#555',
      canBattle ? '⚔️ 开战!' : '先布阵', 8);
  }
  
  // ===================== 棋子绘制 =====================
  
  /** 绘制棋子（圆形卡片） */
  private drawUnitCard(x: number, y: number, unit: any, alpha: number = 1, overrideSize?: number): void {
    const size = overrideSize || this.getAdaptiveCellSize() * 0.68;
    const radius = size / 2;
    
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    
    // 外圈发光
    const glowColor = this.getUnitGlowColor(unit.typeId, unit.star);
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius + 3, 0, Math.PI * 2);
    this.ctx.fillStyle = glowColor;
    this.ctx.fill();
    
    // 主圆
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    const unitGrad = this.ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
    unitGrad.addColorStop(0, this.lightenColor(this.getUnitColor(unit.typeId), 30));
    unitGrad.addColorStop(1, this.getUnitColor(unit.typeId));
    this.ctx.fillStyle = unitGrad;
    this.ctx.fill();
    
    // 边框（4星传说：紫色发光）
    if (unit.star === 4) {
      // 传说级外发光
      this.ctx.save();
      this.ctx.shadowColor = '#e040fb';
      this.ctx.shadowBlur = 15;
      this.ctx.strokeStyle = '#e040fb';
      this.ctx.lineWidth = 3.5;
      this.ctx.stroke();
      this.ctx.shadowBlur = 0;
      this.ctx.restore();
      // 旋转光环
      this.ctx.save();
      this.ctx.translate(x, y);
      this.ctx.rotate(performance.now() / 1000 * 0.8);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, radius + 5, 0, Math.PI * 1.2);
      this.ctx.strokeStyle = 'rgba(224, 64, 251, 0.4)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      this.ctx.restore();
    } else {
      const borderColor = unit.star === 1 ? 'rgba(180,180,180,0.6)' : unit.star === 2 ? 'rgba(100,180,255,0.8)' : 'rgba(255,215,0,0.9)';
      this.ctx.strokeStyle = borderColor;
      this.ctx.lineWidth = unit.star === 3 ? 3 : 2;
      this.ctx.stroke();
    }
    
    // 名字（顶部）
    const name = this.getUnitShortName(unit.typeId);
    const icon = this.getUnitIcon(unit.typeId);
    this.ctx.font = `bold ${Math.max(11, size * 0.2)}px "Microsoft YaHei"`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    if (unit.star === 4) {
      this.ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      this.ctx.lineWidth = 2.5;
      this.ctx.strokeText(name, x, y - radius * 0.45);
    }
    this.ctx.fillStyle = unit.star === 4 ? '#ffd700' : '#fff';
    this.ctx.fillText(name, x, y - radius * 0.45);
    
    // 图标（大号emoji居中偏上）
    this.ctx.font = `${Math.max(18, size * 0.4)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(icon, x, y - radius * 0.05);
    
    // 星级 + 等级（图标下方）
    const starText = '★'.repeat(unit.star);
    this.ctx.font = `${Math.max(9, size * 0.14)}px "Microsoft YaHei"`;
    this.ctx.fillStyle = unit.star === 4 ? '#e040fb' : '#ffd700';
    this.ctx.fillText(`${starText} Lv${unit.level}`, x, y + radius * 0.4);
    
    // HP条
    if (unit.currentStats) {
      this.drawHpBar(x, y + radius + 3, size * 0.7, unit.currentStats);
    }
    
    this.ctx.restore();
  }
  
  /** 绘制战斗单位 */
  private drawBattleUnit(x: number, y: number, bu: any, team: 'player' | 'enemy', cellSize: number): void {
    const size = cellSize * 0.72;
    const radius = size / 2;
    const stats = bu.getEffectiveStats();
    
    this.ctx.save();
    
    // 阴影
    this.ctx.beginPath();
    this.ctx.arc(x + 2, y + 2, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.ctx.fill();
    
    // 主圆
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    const color = team === 'player' ? this.getUnitColor(bu.unit.typeId) : '#c0392b';
    const grad = this.ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
    grad.addColorStop(0, this.lightenColor(color, 20));
    grad.addColorStop(1, color);
    this.ctx.fillStyle = grad;
    this.ctx.fill();
    
    // 边框
    this.ctx.strokeStyle = team === 'player' ? '#2ecc71' : '#e74c3c';
    this.ctx.lineWidth = 2.5;
    this.ctx.stroke();
    
    // 名字
    const name = this.getUnitShortName(bu.unit.typeId);
    const icon = this.getUnitIcon(bu.unit.typeId);
    this.ctx.font = `bold ${Math.max(10, size * 0.2)}px "Microsoft YaHei"`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#fff';
    this.ctx.fillText(name, x, y - radius * 0.5);
    
    // 图标
    this.ctx.font = `${Math.max(16, size * 0.35)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"`;
    this.ctx.fillText(icon, x, y - radius * 0.1);
    
    // HP条
    this.drawHpBar(x, y + radius * 0.05, size * 0.7, stats);
    
    // 攻击力
    this.ctx.font = `${Math.max(9, size * 0.15)}px "Microsoft YaHei"`;
    this.ctx.fillStyle = '#ff9800';
    this.ctx.fillText(`⚔${stats.attack}`, x, y + radius * 0.4);
    
    // Buff 显示
    if (bu.unit.buffs && bu.unit.buffs.length > 0) {
      this.ctx.font = `${Math.max(8, size * 0.12)}px "Microsoft YaHei"`;
      this.ctx.fillStyle = '#00bcd4';
      const buffNames = bu.unit.buffs.map((b: any) => b.name).join(' ');
      this.ctx.fillText(buffNames, x, y - radius - 6);
    }
    
    this.ctx.restore();
  }
  
  // ===================== 棋子信息面板 =====================
  
  /** 查找鼠标悬停的候选卡片索引 */
  private findHoveredCard(
    candidates: UnitInstance[],
    startX: number, startY: number,
    cardW: number, cardH: number, gap: number,
    mx: number, my: number
  ): number | null {
    for (let i = 0; i < candidates.length; i++) {
      const cx = startX + i * (cardW + gap);
      if (mx >= cx && mx <= cx + cardW && my >= startY && my <= startY + cardH) {
        return i;
      }
    }
    return null;
  }
  
  /** 绘制棋子详情面板
   * @param below 当为 true 时，面板从 anchor 下方开始（用于候选面板场景）
   */
  private drawUnitInfoPanel(unit: UnitInstance, mouseX: number, mouseY: number, below: boolean = false): void {
    const typeData = ChessFactory.getUnitType(unit.typeId);
    if (!typeData) return;
    
    // 动态计算面板高度（有技能时更高）
    const hasSkills = unit.skills && unit.skills.length > 0;
    const skillCount = hasSkills ? unit.skills.length : 0;
    const panelW = 230;
    const panelH = hasSkills ? 250 + skillCount * 18 : 240;
    
    // 面板位置
    let px: number;
    let py: number;
    
    if (below) {
      // 面板从锚点下方开始，水平居中
      px = mouseX - panelW / 2;
      py = mouseY;
    } else {
      // 靠近鼠标但不超出屏幕
      px = mouseX + 20;
      py = mouseY - panelH / 2;
    }
    
    // 边界修正
    if (px + panelW > this.width - 10) px = this.width - panelW - 10;
    if (px < 10) px = 10;
    if (py < 10) py = 10;
    if (below) {
      // 下方模式：如果放不下就放到锚点上方
      if (py + panelH > this.height - 10) py = mouseY - panelH;
    } else {
      if (py + panelH > this.height - 10) py = this.height - panelH - 10;
    }
    
    // 面板背景
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    this.ctx.beginPath();
    this.ctx.roundRect(px, py, panelW, panelH, 10);
    this.ctx.fill();
    
    // 边框颜色 = 种族色
    this.ctx.strokeStyle = this.getUnitColor(unit.typeId);
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(px, py, panelW, panelH, 10);
    this.ctx.stroke();
    
    let lineY = py + 24;
    const leftX = px + 14;
    const rightX = px + panelW / 2 + 10;
    
    // 名称 + 星级
    const starStr = '★'.repeat(unit.star);
    this.ctx.font = 'bold 16px "Microsoft YaHei"';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    // 4星传说用紫色
    const nameColor = unit.star === 4 ? '#e040fb' : '#ffffff';
    this.ctx.fillStyle = nameColor;
    this.ctx.fillText(`${typeData.name}`, leftX, lineY);
    this.ctx.fillStyle = unit.star === 4 ? '#e040fb' : '#ffd700';
    this.ctx.font = '14px "Microsoft YaHei"';
    this.ctx.fillText(starStr, leftX + this.ctx.measureText(typeData.name).width + 6, lineY);
    
    lineY += 24;
    
    // 种族 + 职业
    const raceName = this.getRaceName(unit.typeId);
    const jobName = this.getJobName(unit.typeId);
    this.ctx.font = '12px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255,255,255,0.6)';
    this.ctx.fillText(`种族: ${raceName}  |  职业: ${jobName}`, leftX, lineY);
    
    lineY += 22;
    
    // 分隔线
    this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(leftX, lineY);
    this.ctx.lineTo(px + panelW - 14, lineY);
    this.ctx.stroke();
    lineY += 12;
    
    // 属性面板 - 两列
    const stats = unit.currentStats;
    const leftStats = [
      { label: '❤️ 生命', value: `${stats.hp}/${stats.maxHp}`, color: '#ff6b6b' },
      { label: '⚔️ 攻击', value: `${stats.attack}`, color: '#ff9800' },
      { label: '🛡️ 防御', value: `${stats.defense}`, color: '#42a5f5' },
      { label: '⚡ 攻速', value: `${stats.attackSpeed.toFixed(1)}/s`, color: '#ab47bc' },
    ];
    const rightStats = [
      { label: '🏃 移速', value: `${stats.moveSpeed}`, color: '#26c6da' },
      { label: '🎯 射程', value: `${stats.range}`, color: '#66bb6a' },
      { label: '💥 暴击', value: `${(stats.crit * 100).toFixed(0)}%`, color: '#ef5350' },
      { label: '🗡️ 暴伤', value: `${stats.critDamage.toFixed(1)}x`, color: '#ffa726' },
    ];
    
    this.ctx.font = '12px "Microsoft YaHei"';
    
    for (let i = 0; i < leftStats.length; i++) {
      const ly = lineY + i * 18;
      this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(leftStats[i].label, leftX, ly);
      this.ctx.fillStyle = leftStats[i].color;
      this.ctx.fillText(leftStats[i].value, leftX + 62, ly);
      
      this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
      this.ctx.fillText(rightStats[i].label, rightX, ly);
      this.ctx.fillStyle = rightStats[i].color;
      this.ctx.fillText(rightStats[i].value, rightX + 62, ly);
    }
    
    lineY += leftStats.length * 18 + 10;
    
    // 技能列表
    if (unit.skills && unit.skills.length > 0) {
      this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      this.ctx.beginPath();
      this.ctx.moveTo(leftX, lineY);
      this.ctx.lineTo(px + panelW - 14, lineY);
      this.ctx.stroke();
      lineY += 14;
      
      this.ctx.font = 'bold 11px "Microsoft YaHei"';
      this.ctx.fillStyle = '#ab47bc';
      this.ctx.fillText('技能:', leftX, lineY);
      lineY += 16;
      
      this.ctx.font = '11px "Microsoft YaHei"';
      for (const skillId of unit.skills) {
        const skill = ChessFactory.getSkill(skillId);
        if (skill) {
          this.ctx.fillStyle = 'rgba(255,255,255,0.7)';
          this.ctx.fillText(`• ${skill.name}: ${skill.description}`, leftX, lineY);
          lineY += 15;
        }
      }
    }
    
    // 出售提示
    lineY += 6;
    this.ctx.font = '11px "Microsoft YaHei"';
    this.ctx.fillStyle = 'rgba(255, 200, 0, 0.6)';
    this.ctx.textAlign = 'center';
    const sellPrice = unit.star * 2 + unit.level;
    this.ctx.fillText(`💡 右键出售（${sellPrice}金）`, px + panelW / 2, lineY);
    
    this.ctx.restore();
  }
  
  // ===================== 战斗日志 =====================
  
  private drawBattleLogs(): void {
    if (!this.battleSystem) return;
    const logs = this.battleSystem.getLogs();
    if (logs.length === 0) return;
    
    const logW = 200;
    const logH = 180;
    const logX = this.width - logW - 10;
    const logY = this.boardDrawY + 4;
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.beginPath();
    this.ctx.roundRect(logX, logY, logW, logH, 8);
    this.ctx.fill();
    
    // 标题
    this.ctx.font = 'bold 11px "Microsoft YaHei"';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.ctx.fillText('📜 战斗日志', logX + 8, logY + 6);
    
    this.ctx.font = '11px "Microsoft YaHei"';
    const recentLogs = logs.slice(-7);
    recentLogs.forEach((log, i) => {
      let color = '#999';
      let text = '';
      
      switch (log.type) {
        case 'attack':
          color = '#ff9800';
          text = `${this.getUnitShortName(log.source)} → ${this.getUnitShortName(log.target)}: -${log.value}`;
          break;
        case 'heal':
          color = '#4CAF50';
          text = `${this.getUnitShortName(log.source)} 治疗 ${this.getUnitShortName(log.target)}: +${log.value}`;
          break;
        case 'death':
          color = '#f44336';
          text = `💀 ${this.getUnitShortName(log.source)} 阵亡`;
          break;
        case 'skill':
          color = '#9c27b0';
          text = `✨ ${this.getUnitShortName(log.source)} 发动技能`;
          break;
        case 'system':
          color = '#ffd700';
          text = `📢 ${log.value}`;
          break;
      }
      
      this.ctx.fillStyle = color;
      this.ctx.fillText(text, logX + 8, logY + 22 + i * 20, logW - 16);
    });
  }
  
  // ===================== HP条 =====================
  
  private drawHpBar(x: number, y: number, width: number, stats: BattleStats): void {
    const barH = 4;
    const barX = x - width / 2;
    
    this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.ctx.fillRect(barX, y, width, barH);
    
    const hpRatio = Math.max(0, stats.hp / stats.maxHp);
    const hpColor = hpRatio > 0.6 ? '#4CAF50' : hpRatio > 0.3 ? '#ff9800' : '#f44336';
    this.ctx.fillStyle = hpColor;
    this.ctx.fillRect(barX, y, width * hpRatio, barH);
    
    this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    this.ctx.lineWidth = 0.5;
    this.ctx.strokeRect(barX, y, width, barH);
  }
  
  // ===================== 辅助函数 =====================
  
  private getUnitColor(typeId: string): string {
    const colors: { [key: string]: string } = {
      hu_: '#2980b9',
      or_: '#27ae60',
      ud_: '#7b2d8b',
      ne_: '#d35400',
      boss_: '#c0392b',
    };
    for (const prefix in colors) {
      if (typeId.startsWith(prefix)) return colors[prefix];
    }
    return '#7f8c8d';
  }
  
  private getUnitGlowColor(typeId: string, star: number): string {
    if (star === 3) return 'rgba(255, 215, 0, 0.2)';
    if (star === 2) return 'rgba(100, 180, 255, 0.15)';
    return 'rgba(255, 255, 255, 0.05)';
  }
  
  private lightenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 0xff) + percent);
    const b = Math.min(255, (num & 0xff) + percent);
    return `rgb(${r},${g},${b})`;
  }
  
  private getUnitShortName(typeId: string): string {
    const names: { [key: string]: string } = {
      hu_peasant: '农民', hu_footman: '步兵', hu_gryphon: '狮鹫', hu_knight: '骑士', hu_paladin: '圣骑',
      or_peon: '苦工', or_raider: '狼骑', or_tauren: '牛头', or_kodo: '科多', or_blademaster: '剑圣',
      ud_acolyte: '侍僧', ud_ghoul: '食尸', ud_meatwagon: '绞肉', ud_frost_drake: '冰龙', ud_lich: '巫妖',
      ne_wisp: '精灵', ne_archer: '弓手', ne_druid: '树人', ne_bear: '熊德', ne_storm_crow: '猛禽',
      boss_troll: '巨魔', boss_ogre: '食人', boss_dragon: '红龙', boss_lich: '巫妖',
    };
    return names[typeId] || typeId.split('_').pop() || '?';
  }
  
  private getUnitIcon(typeId: string): string {
    const typeData = ChessFactory.getUnitType(typeId);
    if (typeData && typeData.icon) return typeData.icon;
    const icons: { [key: string]: string } = {
      boss_troll: '👹', boss_ogre: '👿', boss_dragon: '🐉', boss_lich: '💀',
    };
    return icons[typeId] || '●';
  }
  
  private getRaceName(typeId: string): string {
    if (typeId.startsWith('hu_')) return '🧑 人类';
    if (typeId.startsWith('or_')) return '👹 兽族';
    if (typeId.startsWith('ud_')) return '💀 亡灵';
    if (typeId.startsWith('ne_')) return '🌿 暗夜';
    return '❓ 未知';
  }
  
  private getJobName(typeId: string): string {
    const typeData = ChessFactory.getUnitType(typeId);
    if (!typeData) return '未知';
    const jobMap: { [key: string]: string } = {
      farmer: '🌱 农民',
      warrior: '⚔️ 战士',
      tank: '🛡️ 坦克',
      ranged: '🏹 远程',
      caster: '🔮 法师',
      support: '💊 辅助',
      hunter: '🏹 猎手',
      flying: '🦅 飞行',
    };
    return jobMap[typeData.job] || typeData.job;
  }
  
  // ===================== 按钮 =====================
  
  private drawButton(x: number, y: number, width: number, height: number, color: string, text: string, radius: number = 8): void {
    const left = x - width / 2;
    const top = y - height / 2;
    
    // 阴影
    this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.ctx.beginPath();
    this.ctx.roundRect(left + 2, top + 2, width, height, radius);
    this.ctx.fill();
    
    // 按钮主体
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(left, top, width, height, radius);
    this.ctx.fill();
    
    // 高光
    this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
    this.ctx.beginPath();
    this.ctx.roundRect(left, top, width, height / 2, [radius, radius, 0, 0]);
    this.ctx.fill();
    
    // 文字（支持换行）
    const lines = text.split('\n');
    const fontSize = Math.max(12, Math.min(15, width / text.length * 1.5));
    this.ctx.font = `bold ${fontSize}px "Microsoft YaHei"`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#fff';
    
    if (lines.length === 1) {
      this.ctx.fillText(text, x, y);
    } else {
      const lineH = fontSize + 2;
      const startY = y - (lines.length - 1) * lineH / 2;
      for (let i = 0; i < lines.length; i++) {
        this.ctx.fillText(lines[i], x, startY + i * lineH);
      }
    }
  }
  
  // ===================== 公共方法（供外部碰撞检测使用）=====================
  
  /** 获取底部按钮栏布局信息 */
  getBottomBarLayout(): { barY: number; barH: number; buttons: { id: string; x: number; y: number; w: number; h: number }[] } {
    const margin = 16;
    const btnH = 44;
    const gap = 30;
    const btnW = (this.width - margin * 2 - gap * 3) / 4;
    const btnY = this.bottomBarY + this.bottomBarH / 2;
    const startX = margin;
    
    const buttons = [
      { id: 'draw_normal', x: startX + 0 * (btnW + gap), y: btnY - btnH / 2, w: btnW, h: btnH },
      { id: 'draw_elite', x: startX + 1 * (btnW + gap), y: btnY - btnH / 2, w: btnW, h: btnH },
      { id: 'draw_legend', x: startX + 2 * (btnW + gap), y: btnY - btnH / 2, w: btnW, h: btnH },
      { id: 'battle', x: startX + 3 * (btnW + gap), y: btnY - btnH / 2, w: btnW, h: btnH },
    ];
    
    return { barY: this.bottomBarY, barH: this.bottomBarH, buttons };
  }
  
  /** 获取棋盘绘制区域 */
  getBoardDrawArea(): { offsetX: number; startY: number; cellSize: number } {
    return {
      offsetX: this.boardOX,
      startY: this.boardDrawY,
      cellSize: this.getAdaptiveCellSize(),
    };
  }
  
  /** 获取待命区绘制区域 */
  getBenchDrawArea(): { startX: number; startY: number; cellSize: number; cols: number; rows: number } {
    const cellSize = this.getAdaptiveCellSize();
    const benchCellSize = Math.min(60, cellSize - 10);
    const benchCols = Math.min(9, Math.floor((this.width - 40) / benchCellSize));
    const benchRows = 2;
    const benchStartX = (this.width - benchCols * benchCellSize) / 2;
    return {
      startX: benchStartX,
      startY: this.benchAreaY,
      cellSize: benchCellSize,
      cols: benchCols,
      rows: benchRows,
    };
  }
  
  /** 获取候选选择面板中卡片的布局（供点击检测）*/
  getChooseCardLayout(): { cardX: number; cardY: number; cardW: number; cardH: number; index: number }[] | null {
    const candidates = 5; // 固定5个
    const cardW = 110;
    const cardH = 150;
    const gap = 16;
    const totalW = candidates * cardW + (candidates - 1) * gap;
    const panelH = cardH + 120;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const cardsStartX = cx - totalW / 2;
    const cardsStartY = cy - panelH / 2 + 75;
    
    const cards = [];
    for (let i = 0; i < candidates; i++) {
      cards.push({
        cardX: cardsStartX + i * (cardW + gap),
        cardY: cardsStartY,
        cardW,
        cardH,
        index: i,
      });
    }
    return cards;
  }
  
  /** 获取战斗中指定位置下的单位（供悬停检测） */
  getBattleUnitAtPosition(mx: number, my: number): UnitInstance | null {
    if (!this.battleSystem) return null;
    const units = this.battleSystem.getUnits();
    const cellSize = this.getAdaptiveCellSize();
    const ox = this.boardOX;
    const allUnits = [...units.player, ...units.enemy];
    
    for (const bu of allUnits) {
      if (bu.isDead) continue;
      const px = ox + bu.position.x * cellSize + cellSize / 2;
      const py = this.boardDrawY + bu.position.y * cellSize + cellSize / 2;
      const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);
      if (dist < cellSize * 0.4) {
        return bu.unit;
      }
    }
    return null;
  }
}

export default UIRenderer;
