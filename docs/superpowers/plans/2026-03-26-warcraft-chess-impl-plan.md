# 魔兽风云 - 完整实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan.

**Goal:** 构建一个完整的Web端肉鸽自走棋游戏

**Architecture:** 采用模块化架构，分层实现：数据层 → 核心系统 → UI层

**Tech Stack:** HTML5 + TypeScript + Canvas + LocalStorage

---

## 实现阶段划分

由于项目较大，分为以下子计划执行：

| 阶段 | 计划文件 | 描述 |
|------|----------|------|
| Phase 1 | `2026-03-26-phase1-init.md` | 项目初始化 + 核心架构 |
| Phase 2 | `2026-03-26-phase2-data.md` | 数据层配置 (棋子/技能/装备) |
| Phase 3 | `2026-03-26-phase3-draw-merge.md` | 抽卡系统 + 合成系统 |
| Phase 4 | `2026-03-26-phase4-battle.md` | 战斗系统 + AI |
| Phase 5 | `2026-03-26-phase5-tower.md` | 爬塔系统 + 随机事件 |
| Phase 6 | `2026-03-26-phase6-ui.md` | UI界面 + 整合测试 |

---

## 文件结构

```
d:/couka/
├── docs/
│   └── superpowers/
│       ├── specs/
│       │   └── 2026-03-26-warcraft-chess-rogue-design.md
│       └── plans/
│           ├── 2026-03-26-phase1-init.md       (本计划)
│           ├── 2026-03-26-phase2-data.md
│           ├── 2026-03-26-phase3-draw-merge.md
│           ├── 2026-03-26-phase4-battle.md
│           ├── 2026-03-26-phase5-tower.md
│           └── 2026-03-26-phase6-ui.md
└── src/                                           (运行时创建)
    ├── index.html
    ├── tsconfig.json
    ├── style.css
    └── src/
        ├── core/
        ├── entities/
        ├── systems/
        ├── data/
        └── ui/
```

---

## Phase 1: 项目初始化 + 核心架构

详细计划见: `2026-03-26-phase1-init.md`

### 任务概览

1. **项目基础结构** - 创建HTML入口、TypeScript配置、基础样式
2. **核心引擎** - Game主循环、State状态管理、Events事件系统
3. **实体基类** - Chess棋子基类、Unit战斗单位
4. **英雄系统** - Hero玩家数据管理

### 交付目标

- 可运行的空项目框架
- 基础游戏循环可执行
- 英雄数据可保存/加载

---

## Phase 2: 数据层配置

详细计划见: `2026-03-26-phase2-data.md`

### 任务概览

1. **棋子数据** - 16个基础棋子配置
2. **技能数据** - 技能效果配置
3. **装备数据** - 装备生成规则
4. **关卡数据** - 难度曲线配置

### 交付目标

- 完整的JSON配置数据
- 数据加载验证通过

---

## Phase 3: 抽卡系统 + 合成系统

详细计划见: `2026-03-26-phase3-draw-merge.md`

### 任务概览

1. **抽卡系统** - 三档卡池、概率实现、抽卡UI
2. **合成系统** - 3合1规则、拖拽布阵、合成动画

### 交付目标

- 可进行抽卡
- 棋子可拖拽布阵
- 三个相同棋子可合成升级

---

## Phase 4: 战斗系统

详细计划见: `2026-03-26-phase4-battle.md`

### 任务概览

1. **战斗循环** - 自动战斗逻辑、单位移动/攻击
2. **技能系统** - 被动/触发/主动技能
3. **AI行为** - 职业对应AI逻辑

### 交付目标

- 自动战斗可执行
- 技能正确触发
- AI行为符合预期

---

## Phase 5: 爬塔系统 + 随机事件

详细计划见: `2026-03-26-phase5-tower.md`

### 任务概览

1. **关卡生成** - 敌人波次、Boss战斗
2. **随机事件** - 商店、宝库、治疗等
3. **结算系统** - 通关/死亡判定

### 交付目标

- 无限爬塔可进行
- 随机事件正确触发
- 结算正确

---

## Phase 6: UI界面 + 整合测试

详细计划见: `2026-03-26-phase6-ui.md`

### 任务概览

1. **主界面** - 游戏主菜单
2. **抽卡界面** - 抽卡动画和反馈
3. **战斗HUD** - 技能按钮、战斗信息
4. **整合测试** - 完整游戏流程测试

### 交付目标

- 完整游戏UI
- 端到端可玩

---

## 验收标准

每个阶段完成后需满足：

1. 代码可编译运行 (无TypeScript错误)
2. 对应功能可正常工作
3. 符合设计文档规格
4. 提交git版本控制
