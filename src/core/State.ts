/**
 * 游戏状态管理 - 核心状态与类型定义
 */

import { EventEmitter, GameEvents } from './Events';
import { GameSignalBus } from './Signal';
import type { Relic } from '../data/relics';
export { EventEmitter, GameEvents };

// ==================== 枚举定义 ====================

// 游戏阶段
export enum GamePhase {
  LOADING = 'loading',
  MENU = 'menu',
  PREPARING = 'preparing',
  CHOOSING = 'choosing',       // 抽卡候选选择阶段（5选1）
  CHOOSING_RELIC = 'choosing_relic', // 遗物选择阶段（3选1）
  BATTLE = 'battle',
  RANDOM_EVENT = 'random_event',
  LEVEL_COMPLETE = 'level_complete',
  GAME_OVER = 'game_over',
}

// 抽卡卡池类型
export enum DrawPoolType {
  NORMAL = 'normal',
  ELITE = 'elite',
  LEGEND = 'legend',
}

// 装备槽位
export enum EquipmentSlot {
  WEAPON = 'weapon',
  ARMOR = 'armor',
  ACCESSORY = 'accessory',
}

// 装备品质
export enum EquipmentQuality {
  COMMON = 'common',
  UNCOMMON = 'uncommon',
  RARE = 'rare',
  EPIC = 'epic',
  LEGENDARY = 'legendary',
}

// 棋子职业
export enum UnitJob {
  FARMER = 'farmer',
  WARRIOR = 'warrior',
  TANK = 'tank',
  RANGED = 'ranged',
  CASTER = 'caster',
  SUPPORT = 'support',
  HUNTER = 'hunter',
  FLYING = 'flying',
}

// 棋子种族
export enum UnitRace {
  HUMAN = 'human',
  ORC = 'orc',
  UNDEAD = 'undead',
  NIGHTELF = 'nightelf',
  NEUTRAL = 'neutral',
}

// 技能类型
export enum SkillType {
  PASSIVE = 'passive',
  ACTIVE = 'active',
  TRIGGER = 'trigger',
}

// 技能触发事件
export enum SkillTriggerEvent {
  ON_ATTACK = 'onAttack',
  ON_HIT = 'onHit',
  ON_DEAD = 'onDead',
  ON_HP_BELOW = 'onHpBelow',
  ON_KILL = 'onKill',
}

// 随机事件类型
export enum RandomEventType {
  SHOP = 'shop',
  TREASURE = 'treasure',
  HEAL = 'heal',
  EXTRA_BATTLE = 'extra_battle',
  GACHA = 'gacha',
}

// ==================== 接口定义 ====================

// 战斗属性
export interface BattleStats {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  defense: number;
  attackSpeed: number;
  moveSpeed: number;
  range: number;
  crit: number;
  critDamage: number;
}

// 位置坐标
export interface Position {
  x: number;
  y: number;
}

// 装备特效
export interface EquipmentEffect {
  id: string;
  name: string;
  description: string;
  trigger?: 'onAttack' | 'onHit' | 'onDead' | 'onKill' | 'always' | 'onHpBelow';
}

// 装备
export interface Equipment {
  id: string;
  name: string;
  quality: EquipmentQuality;
  slot: EquipmentSlot;
  mainStats: { stat: string; value: number }[];
  subStats: { stat: string; value: number }[];
  effect?: EquipmentEffect;
}

// 技能效果配置
export interface SkillLevelEffect {
  value: number;
  cooldown?: number;
  duration?: number;
}

// 技能数据
export interface SkillData {
  id: string;
  name: string;
  type: SkillType;
  description: string;
  levelEffects: { [level: number]: SkillLevelEffect };
  trigger?: {
    event: SkillTriggerEvent;
    condition?: (unit: any) => boolean;
    chance?: number;
  };
}

// 棋子类型数据
export interface UnitTypeData {
  id: string;
  name: string;
  icon: string;
  race: UnitRace;
  star: 1 | 2 | 3 | 4;
  job: UnitJob;
  baseStats: BattleStats;
  skills: string[];
  skillUnlock: { [level: number]: string };
}

// 战场单位实例
export interface UnitInstance {
  id: string;
  typeId: string;
  level: number;
  star: 1 | 2 | 3 | 4;
  job: string;
  position?: Position;
  currentStats: BattleStats;
  skills: string[];
  equipment: { weapon?: Equipment; armor?: Equipment; accessory?: Equipment };
  buffs: BuffInstance[];
}

// Buff实例
export interface BuffInstance {
  id: string;
  name: string;
  source: string;
  duration: number;
  effects: { [key: string]: number };
}

// 玩家/英雄数据
export interface HeroData {
  id: string;
  name: string;
  maxHp: number;
  currentHp: number;
  gold: number;
  level: number;
  exp: number;
  bench: UnitInstance[];
  board: UnitInstance[];
  equipment: {
    weapon?: Equipment;
    armor?: Equipment;
    accessory?: Equipment;
  };
}

// 敌人数据
export interface EnemyData {
  id: string;
  name: string;
  typeId: string;
  level: number;
  position: Position;
  currentStats: BattleStats;
  skills: string[];
}

// 关卡配置
export interface LevelConfig {
  id: number;
  isBoss: boolean;
  enemyCount: number;
  enemyTypes: string[];
  difficulty: number;
  rewards: {
    gold: { min: number; max: number };
    exp: number;
    equipmentChance: number;
  };
}

// 随机事件配置
export interface RandomEventConfig {
  type: RandomEventType;
  title: string;
  description: string;
  options: EventOption[];
}

export interface EventOption {
  id: string;
  text: string;
  action: () => void;
  cost?: number;
}

// ==================== 游戏状态类 ====================

export class GameState {
  // 信号系统（仿 Godot Signal，替代 EventEmitter）
  public signals: GameSignalBus;
  
  // 游戏阶段
  public phase: GamePhase = GamePhase.LOADING;
  
  // 玩家数据
  public hero: HeroData = {
    id: 'hero_1',
    name: '指挥官',
    maxHp: 10,
    currentHp: 10,
    gold: 20,
    level: 1,
    exp: 0,
    bench: [],
    board: [],
    equipment: {},
  };
  
  // 当前关卡
  public currentLevel: number = 1;
  
  // 当前敌人
  public enemies: EnemyData[] = [];
  
  // 战场单位(战斗中)
  public battleUnits: UnitInstance[] = [];
  
  // 抽卡结果
  public lastDrawResult: UnitInstance[] = [];
  
  // 抽卡候选（5选1阶段）
  public drawCandidates: UnitInstance[] = [];
  
  // 随机事件
  public currentEvent: RandomEventConfig | null = null;
  
  // 游戏时间
  public gameTime: number = 0;
  
  // 战斗回合
  public battleRound: number = 0;
  
  // 遗物系统
  public relics: Relic[] = [];
  public relicCandidates: Relic[] = [];
  
  // 战斗倍速（1或2）
  public battleSpeed: number = 1;
  
  constructor() {
    this.signals = new GameSignalBus();
  }
  
  // 重置游戏
  reset(): void {
    this.phase = GamePhase.MENU;
    this.hero = {
      id: 'hero_1',
      name: '指挥官',
      maxHp: 10,
      currentHp: 10,
      gold: 20,
      level: 1,
      exp: 0,
      bench: [],
      board: [],
      equipment: {},
    };
    this.currentLevel = 1;
    this.enemies = [];
    this.battleUnits = [];
    this.lastDrawResult = [];
    this.currentEvent = null;
    this.gameTime = 0;
    this.battleRound = 0;
    this.relics = [];
    this.relicCandidates = [];
    this.battleSpeed = 1;
    this.signals.gameStart.emit();
  }
  
  // 修改金币
  modifyGold(amount: number): void {
    this.hero.gold = Math.max(0, this.hero.gold + amount);
    this.signals.goldChanged.emit({ gold: this.hero.gold, delta: amount });
  }
  
  // 修改生命值
  modifyHp(amount: number): void {
    this.hero.currentHp = Math.max(0, Math.min(this.hero.maxHp, this.hero.currentHp + amount));
    this.signals.hpChanged.emit({ current: this.hero.currentHp, max: this.hero.maxHp, delta: amount });
    
    if (this.hero.currentHp <= 0) {
      this.phase = GamePhase.GAME_OVER;
      this.signals.gameOver.emit({ reachedLevel: this.currentLevel });
    }
  }
  
  // 添加棋子到待命区
  addToBench(unit: UnitInstance): boolean {
    if (this.hero.bench.length >= 10) {
      return false;
    }
    this.hero.bench.push(unit);
    this.signals.unitPlaced.emit({ unit, location: 'bench' });
    return true;
  }
  
  // 从待命区移除棋子
  removeFromBench(unitId: string): UnitInstance | null {
    const index = this.hero.bench.findIndex(u => u.id === unitId);
    if (index === -1) return null;
    const [unit] = this.hero.bench.splice(index, 1);
    this.signals.unitRemoved.emit({ unit, location: 'bench' });
    return unit;
  }
  
  // 添加棋子到战场
  addToBoard(unit: UnitInstance, position: Position): boolean {
    if (this.hero.board.length >= 8) {
      return false;
    }
    unit.position = position;
    this.hero.board.push(unit);
    this.signals.unitPlaced.emit({ unit, location: 'board', position });
    return true;
  }
  
  // 从战场移除棋子
  removeFromBoard(unitId: string): UnitInstance | null {
    const index = this.hero.board.findIndex(u => u.id === unitId);
    if (index === -1) return null;
    const [unit] = this.hero.board.splice(index, 1);
    this.signals.unitRemoved.emit({ unit, location: 'board' });
    return unit;
  }
  
  // 序列化存档
  serialize(): string {
    return JSON.stringify({
      hero: this.hero,
      currentLevel: this.currentLevel,
    });
  }
  
  // 反序列化加载
  deserialize(data: string): void {
    try {
      const parsed = JSON.parse(data);
      this.hero = parsed.hero;
      this.currentLevel = parsed.currentLevel;
      this.signals.gameLoad.emit();
    } catch (e) {
      console.error('Failed to load game:', e);
    }
  }
}
