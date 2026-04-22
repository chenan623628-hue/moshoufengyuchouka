# Phase 3: 抽卡系统 + 合成系统 实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan.

**Goal:** 实现抽卡系统和棋子合成系统

**Architecture:** 抽卡系统 → 棋子生成 → 拖拽布阵 → 合成检测

---

## Chunk 1: 抽卡系统

### Files
- Create: `d:/couka/src/systems/Draw.ts`
- Modify: `d:/couka/src/main.ts` (添加抽卡入口)

- [ ] **Step 1: 创建抽卡系统**

```typescript
// src/systems/Draw.ts
import { Chess, ChessData } from '../entities/Chess';
import { getUnitById, getRandomUnit, UnitType } from '../data/units';
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';

export interface DrawPool {
  id: string;
  name: string;
  cost: number;
  starWeights: { star: number; rate: number }[];
}

export const DRAW_POOLS: DrawPool[] = [
  { id: 'normal', name: '普通池', cost: 10, starWeights: [
    { star: 1, rate: 0.60 },
    { star: 2, rate: 0.35 },
    { star: 3, rate: 0.05 }
  ]},
  { id: 'elite', name: '精英池', cost: 30, starWeights: [
    { star: 1, rate: 0 },
    { star: 2, rate: 0.60 },
    { star: 3, rate: 0.40 }
  ]},
  { id: 'legend', name: '传说池', cost: 50, starWeights: [
    { star: 1, rate: 0 },
    { star: 2, rate: 0.20 },
    { star: 3, rate: 0.80 }
  ]}
];

export function draw(poolId: string): Chess[] {
  const pool = DRAW_POOLS.find(p => p.id === poolId);
  if (!pool) {
    console.error('Unknown pool:', poolId);
    return [];
  }

  const gold = gameState.get('gold');
  if (gold < pool.cost) {
    console.warn('Not enough gold:', gold, pool.cost);
    globalEvents.emit('draw:notEnoughGold');
    return [];
  }

  // 扣除金币
  gameState.set('gold', gold - pool.cost);

  // 抽取1个棋子
  const star = rollStar(pool.starWeights);
  const unitType = getRandomUnit(star as 1 | 2 | 3);
  const chess = createChessFromUnit(unitType);

  // 添加到待命区
  const bench = gameState.get('bench');
  if (bench.length < 10) {
    bench.push(chess);
    gameState.set('bench', bench);
  } else {
    globalEvents.emit('draw:benchFull');
  }

  globalEvents.emit('draw:success', chess);
  return [chess];
}

function rollStar(weights: { star: number; rate: number }[]): number {
  const rand = Math.random();
  let cumulative = 0;
  for (const w of weights) {
    cumulative += w.rate;
    if (rand <= cumulative) {
      return w.star;
    }
  }
  return weights[weights.length - 1].star;
}

function createChessFromUnit(unitType: UnitType): Chess {
  const data: ChessData = {
    id: unitType.id,
    name: unitType.name,
    race: unitType.race,
    star: unitType.star,
    job: unitType.job,
    level: 1,
    uniqueId: `${unitType.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  };
  
  return new Chess(data, { x: 0, y: 0 });
}

// 单抽
export function drawOnce(poolId: string = 'normal'): Chess[] {
  return draw(poolId);
// 十连抽 (保底3星)
export function drawTen(poolId: string = 'normal'): Chess[] {
  const results: Chess[] = [];
  
  for (let i = 0; i < 9; i++) {
    results.push(...draw(poolId));
  }
  
  // 第十次保底3星
  const pool = DRAW_POOLS.find(p => p.id === poolId)!;
  const guaranteedStar = 3;
  const unitType = getRandomUnit(guaranteedStar as 1 | 2 | 3);
  results.push(createChessFromUnit(unitType));
  
  return results;
}
```

- [ ] **Step 2: 测试抽卡功能**

```typescript
// 在控制台测试
import { draw, drawTen, DRAW_POOLS } from './systems/Draw';

// 测试抽卡
draw('normal');  // 消耗10金币抽1个
draw('elite');   // 消耗30金币抽1个
draw('legend');  // 消耗50金币抽1个
drawTen('normal'); // 十连抽
```

- [ ] **Step 3: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 抽卡系统实现"
```

---

## Chunk 2: 合成系统

### Files
- Create: `d:/couka/src/systems/Merge.ts`

- [ ] **Step 1: 创建合成系统**

```typescript
// src/systems/Merge.ts
import { Chess } from '../entities/Chess';
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';

export interface MergeResult {
  success: boolean;
  original: Chess[];
  result?: Chess;
}

// 检查是否可以合成
export function checkMerge(chess: Chess[], bench: Chess[], board: Chess[]): boolean {
  if (chess.length !== 3) return false;
  
  // 三个棋子必须ID相同、等级相同
  const first = chess[0];
  if (!first) return false;
  
  return chess.every(c => 
    c.data.id === first.data.id && 
    c.data.level === first.data.level &&
    c.data.level < 4  // 最高4级，不能再合成
  );
}

// 执行合成
export function merge(chess: Chess[], bench: Chess[], board: Chess[]): MergeResult {
  if (!checkMerge(chess, bench, board)) {
    return { success: false, original: chess };
  }
  
  const sourceChess = chess[0];
  const newLevel = sourceChess.data.level + 1;
  
  // 创建升级后的棋子
  const newChess = sourceChess.clone();
  newChess.data.level = newLevel;
  
  // 从bench或board中移除原棋子
  removeFromPosition(chess, bench, board);
  
  // 将新棋子添加到位置
  addToPosition(newChess, bench, board, chess[0].onBench);
  
  globalEvents.emit('merge:success', { original: chess, result: newChess });
  
  return {
    success: true,
    original: chess,
    result: newChess
  };
}

// 从bench或board中移除棋子
function removeFromPosition(chess: Chess[], bench: Chess[], board: Chess[]): void {
  chess.forEach(c => {
    const benchIndex = bench.findIndex(b => b.data.uniqueId === c.data.uniqueId);
    if (benchIndex > -1) {
      bench.splice(benchIndex, 1);
    }
    
    const boardIndex = board.findIndex(b => b.data.uniqueId === c.data.uniqueId);
    if (boardIndex > -1) {
      board.splice(boardIndex, 1);
    }
  });
  
  gameState.set('bench', bench);
  gameState.set('board', board);
}

// 添加棋子到位置
function addToPosition(chess: Chess, bench: Chess[], board: Chess[], toBench: boolean): void {
  if (toBench) {
    bench.push(chess);
    chess.onBench = true;
    gameState.set('bench', bench);
  } else {
    board.push(chess);
    chess.onBench = false;
    gameState.set('board', board);
  }
}

// 查找可合成的组合
export function findMergeable(bench: Chess[], board: Chess[]): Chess[][] {
  const all = [...bench, ...board];
  const groups: Map<string, Chess[]> = new Map();
  
  // 按 ID + 等级 分组
  all.forEach(c => {
    const key = `${c.data.id}_${c.data.level}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(c);
  });
  
  // 找出有3个或更多的组
  const mergeable: Chess[][] = [];
  groups.forEach((group) => {
    if (group.length >= 3 && group[0].data.level < 4) {
      // 返回3个一组的所有组合
      for (let i = 0; i <= group.length - 3; i++) {
        mergeable.push(group.slice(i, i + 3));
      }
    }
  });
  
  return mergeable;
}
```

- [ ] **Step 2: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 合成系统实现"
```

---

## Chunk 3: 拖拽布阵系统

### Files
- Create: `d:/couka/src/systems/DragDrop.ts`

- [ ] **Step 1: 创建拖拽系统**

```typescript
// src/systems/DragDrop.ts
import { Chess, Position } from '../entities/Chess';
import { gameState } from '../core/State';
import { globalEvents } from '../core/Events';

// 区域定义
export const BENCH_RECT = { x: 100, y: 580, width: 800, height: 100 };
export const BOARD_RECT = { x: 100, y: 80, width: 800, height: 400 };
export const CELL_SIZE = 80;
export const BOARD_ROWS = 4;
export const BOARD_COLS = 8;

// 拖拽状态
let draggingChess: Chess | null = null;
let dragOffset: Position = { x: 0, y: 0 };
let originalPosition: Position = { x: 0, y: 0 };
let wasOnBench: boolean = true;

export function initDragDrop(canvas: HTMLCanvasElement): void {
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseup', onMouseUp);
}

function getMousePos(canvas: HTMLCanvasElement, e: MouseEvent): Position {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
}

function findChessAtPosition(pos: Position): Chess | null {
  const bench = gameState.get('bench');
  const board = gameState.get('board');
  const all = [...bench, ...board];
  
  for (const chess of all) {
    const chessPos = getChessScreenPosition(chess);
    if (isInside(pos, chessPos, CELL_SIZE, CELL_SIZE)) {
      return chess;
    }
  }
  
  return null;
}

function getChessScreenPosition(chess: Chess): Position {
  const isOnBench = chess.onBench;
  
  if (isOnBench) {
    const bench = gameState.get('bench');
    const index = bench.findIndex(c => c.data.uniqueId === chess.data.uniqueId);
    const col = index % 8;
    return {
      x: BENCH_RECT.x + col * CELL_SIZE + CELL_SIZE / 2,
      y: BENCH_RECT.y + CELL_SIZE / 2
    };
  } else {
    const board = gameState.get('board');
    const index = board.findIndex(c => c.data.uniqueId === chess.data.uniqueId);
    if (index < 0) return { x: 0, y: 0 };
    
    const row = Math.floor(index / BOARD_COLS);
    const col = index % BOARD_COLS;
    return {
      x: BOARD_RECT.x + col * CELL_SIZE + CELL_SIZE / 2,
      y: BOARD_RECT.y + row * CELL_SIZE + CELL_SIZE / 2
    };
  }
}

function isInside(pos: Position, center: Position, w: number, h: number): boolean {
  return pos.x >= center.x - w / 2 &&
         pos.x <= center.x + w / 2 &&
         pos.y >= center.y - h / 2 &&
         pos.y <= center.y + h / 2;
}

function onMouseDown(e: MouseEvent): void {
  const canvas = e.target as HTMLCanvasElement;
  const pos = getMousePos(canvas, e);
  
  const chess = findChessAtPosition(pos);
  if (chess) {
    draggingChess = chess;
    dragOffset = {
      x: pos.x - getChessScreenPosition(chess).x,
      y: pos.y - getChessScreenPosition(chess).y
    };
    originalPosition = getChessScreenPosition(chess);
    wasOnBench = chess.onBench;
    
    globalEvents.emit('drag:start', chess);
  }
}

function onMouseMove(e: MouseEvent): void {
  if (!draggingChess) return;
  
  const canvas = e.target as HTMLCanvasElement;
  const pos = getMousePos(canvas, e);
  
  globalEvents.emit('drag:move', {
    chess: draggingChess,
    position: {
      x: pos.x - dragOffset.x,
      y: pos.y - dragOffset.y
    }
  });
}

function onMouseUp(e: MouseEvent): void {
  if (!draggingChess) return;
  
  const canvas = e.target as HTMLCanvasElement;
  const pos = getMousePos(canvas, e);
  
  // 确定放置位置
  let targetBench = false;
  let targetIndex = -1;
  
  if (isInside(pos, {
    x: BENCH_RECT.x + BENCH_RECT.width / 2,
    y: BENCH_RECT.y + BENCH_RECT.height / 2
  }, BENCH_RECT.width, BENCH_RECT.height)) {
    targetBench = true;
    const col = Math.floor((pos.x - BENCH_RECT.x) / CELL_SIZE);
    targetIndex = col;
  } else if (isInside(pos, {
    x: BOARD_RECT.x + BOARD_RECT.width / 2,
    y: BOARD_RECT.y + BOARD_RECT.height / 2
  }, BOARD_RECT.width, BOARD_RECT.height)) {
    targetBench = false;
    const col = Math.floor((pos.x - BOARD_RECT.x) / CELL_SIZE);
    const row = Math.floor((pos.y - BOARD_RECT.y) / CELL_SIZE);
    targetIndex = row * BOARD_COLS + col;
  }
  
  // 执行移动
  if (targetIndex >= 0) {
    moveChess(draggingChess, targetBench, targetIndex);
  }
  
  globalEvents.emit('drag:end', draggingChess);
  draggingChess = null;
}

function moveChess(chess: Chess, toBench: boolean, targetIndex: number): void {
  const bench = gameState.get('bench');
  const board = gameState.get('board');
  
  // 从原位置移除
  const fromBench = chess.onBench;
  const sourceArray = fromBench ? bench : board;
  const sourceIndex = sourceArray.findIndex(c => c.data.uniqueId === chess.data.uniqueId);
  if (sourceIndex > -1) {
    sourceArray.splice(sourceIndex, 1);
  }
  
  // 放入新位置
  const targetArray = toBench ? bench : board;
  
  if (toBench) {
    if (targetIndex >= targetArray.length) {
      targetArray.push(chess);
    } else {
      targetArray.splice(targetIndex, 0, chess);
    }
    chess.onBench = true;
  } else {
    // 检查战场是否已满
    if (targetArray.length >= 8) {
      // 放回待命区
      bench.push(chess);
      chess.onBench = true;
    } else {
      if (targetIndex >= targetArray.length) {
        targetArray.push(chess);
      } else {
        targetArray.splice(targetIndex, 0, chess);
      }
      chess.onBench = false;
    }
  }
  
  gameState.set('bench', bench);
  gameState.set('board', board);
  
  globalEvents.emit('chess:moved', chess);
}

// 渲染棋子
export function renderChess(ctx: CanvasRenderingContext2D, chess: Chess, x: number, y: number, isDragging: boolean = false): void {
  const size = CELL_SIZE - 10;
  
  // 棋子背景
  ctx.save();
  ctx.translate(x, y);
  
  if (isDragging) {
    ctx.translate(0, -10);
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 20;
  }
  
  // 底色
  const raceColors: { [key: string]: string } = {
    human: '#4A90D9',
    orc: '#D94A4A',
    undead: '#9B59B6',
    nightelf: '#27AE60'
  };
  
  ctx.fillStyle = raceColors[chess.data.race] || '#666';
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.fill();
  
  // 星级
  for (let i = 0; i < chess.data.star; i++) {
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(-size / 3 + i * 15, -size / 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // 等级
  if (chess.data.level > 1) {
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${chess.data.level}`, 0, 5);
  }
  
  // 名称
  ctx.fillStyle = '#FFF';
  ctx.font = '12px Microsoft YaHei';
  ctx.textAlign = 'center';
  ctx.fillText(chess.data.name, 0, size / 2 - 5);
  
  ctx.restore();
}
```

- [ ] **Step 2: 提交**

```bash
cd d:/couka
git add .
git commit -m "feat: 拖拽布阵系统实现"
```

---

## 验收标准

- [ ] 抽卡系统可正常抽取棋子
- [ ] 金币不足时无法抽卡
- [ ] 三个相同棋子可合成升级
- [ ] 棋子可拖拽移动
- [ ] 待命区/战场区切换正常
