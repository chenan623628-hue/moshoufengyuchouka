/**
 * 英雄类 - 玩家控制的单位
 */

import { HeroData, UnitInstance, Equipment } from '../core/State';
import { ChessFactory } from './Chess';

export class Hero {
  private data: HeroData;
  private onGoldChange?: (gold: number) => void;
  private onHpChange?: (hp: number, maxHp: number) => void;
  
  constructor(data?: Partial<HeroData>) {
    this.data = {
      id: 'hero_1',
      name: '指挥官',
      maxHp: 10,
      currentHp: 10,
      gold: 50,
      level: 1,
      exp: 0,
      bench: [],
      board: [],
      equipment: {},
      ...data,
    };
  }
  
  /**
   * 获取数据
   */
  getData(): HeroData {
    return this.data;
  }
  
  /**
   * 获取金币
   */
  getGold(): number {
    return this.data.gold;
  }
  
  /**
   * 修改金币
   */
  modifyGold(amount: number): number {
    this.data.gold = Math.max(0, this.data.gold + amount);
    this.onGoldChange?.(this.data.gold);
    return this.data.gold;
  }
  
  /**
   * 获取生命值
   */
  getHp(): { current: number; max: number } {
    return {
      current: this.data.currentHp,
      max: this.data.maxHp,
    };
  }
  
  /**
   * 修改生命值
   */
  modifyHp(amount: number): { current: number; max: number } {
    this.data.currentHp = Math.max(0, Math.min(this.data.maxHp, this.data.currentHp + amount));
    this.onHpChange?.(this.data.currentHp, this.data.maxHp);
    return {
      current: this.data.currentHp,
      max: this.data.maxHp,
    };
  }
  
  /**
   * 获取待命区棋子
   */
  getBench(): UnitInstance[] {
    return this.data.bench;
  }
  
  /**
   * 获取战场棋子
   */
  getBoard(): UnitInstance[] {
    return this.data.board;
  }
  
  /**
   * 添加棋子到待命区
   */
  addToBench(unit: UnitInstance): boolean {
    if (this.data.bench.length >= 10) {
      return false;
    }
    this.data.bench.push(unit);
    return true;
  }
  
  /**
   * 从待命区移除棋子
   */
  removeFromBench(unitId: string): UnitInstance | null {
    const index = this.data.bench.findIndex(u => u.id === unitId);
    if (index === -1) return null;
    const [unit] = this.data.bench.splice(index, 1);
    return unit;
  }
  
  /**
   * 添加棋子到战场
   */
  addToBoard(unit: UnitInstance): boolean {
    if (this.data.board.length >= 8) {
      return false;
    }
    this.data.board.push(unit);
    return true;
  }
  
  /**
   * 从战场移除棋子
   */
  removeFromBoard(unitId: string): UnitInstance | null {
    const index = this.data.board.findIndex(u => u.id === unitId);
    if (index === -1) return null;
    const [unit] = this.data.board.splice(index, 1);
    return unit;
  }
  
  /**
   * 获取装备
   */
  getEquipment(): HeroData['equipment'] {
    return this.data.equipment;
  }
  
  /**
   * 穿戴装备
   */
  equip(slot: 'weapon' | 'armor' | 'accessory', equipment: Equipment): Equipment | null {
    const old = this.data.equipment[slot] || null;
    this.data.equipment[slot] = equipment;
    return old;
  }
  
  /**
   * 卸下装备
   */
  unequip(slot: 'weapon' | 'armor' | 'accessory'): Equipment | null {
    const equipment = this.data.equipment[slot] || null;
    delete this.data.equipment[slot];
    return equipment;
  }
  
  /**
   * 增加经验
   */
  addExp(amount: number): boolean {
    this.data.exp += amount;
    
    // 升级逻辑(每级需要100经验)
    const expNeeded = this.data.level * 100;
    if (this.data.exp >= expNeeded) {
      this.data.exp -= expNeeded;
      this.data.level++;
      this.data.maxHp += 2;
      this.data.currentHp = this.data.maxHp;
      return true; // 升级了
    }
    return false;
  }
  
  /**
   * 获取总战斗力
   */
  getPower(): number {
    let power = 0;
    
    // 棋子战斗力
    for (const unit of [...this.data.bench, ...this.data.board]) {
      const stats = unit.currentStats;
      power += stats.attack + stats.defense * 2 + Math.floor(stats.hp / 10);
    }
    
    // 装备战斗力
    for (const equip of Object.values(this.data.equipment)) {
      if (equip) {
        for (const stat of [...equip.mainStats, ...equip.subStats]) {
          if (stat.stat === 'attack') power += stat.value;
          if (stat.stat === 'defense') power += stat.value * 2;
          if (stat.stat === 'hp') power += Math.floor(stat.value / 10);
        }
      }
    }
    
    return power;
  }
  
  /**
   * 监听金币变化
   */
  onGoldChanged(callback: (gold: number) => void): void {
    this.onGoldChange = callback;
  }
  
  /**
   * 监听生命值变化
   */
  onHpChanged(callback: (hp: number, maxHp: number) => void): void {
    this.onHpChange = callback;
  }
}
