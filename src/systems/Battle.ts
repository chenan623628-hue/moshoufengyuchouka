/**
 * 战斗系统 - 核心战斗逻辑
 */

import { GameState, GamePhase, GameEvents, EnemyData, UnitJob, UnitInstance, Position } from '../core/State';
import { GameLoop } from '../core/GameLoop';
import { BattleUnit } from '../entities/Unit';
import { EnemyFactory } from '../entities/Enemy';
import { ChessFactory } from '../entities/Chess';
import { getLevelConfig, isBossLevel } from '../data/levels';
import { BOARD_CONFIG } from './Formation';
import { SkillRegistry } from '../skills';

// 战斗状态
export enum BattleState {
  IDLE = 'idle',           // 空闲
  PREPARING = 'preparing', // 准备(3,2,1倒计时)
  FIGHTING = 'fighting',  // 战斗中
  ENDING = 'ending',      // 结算
}

// 战斗日志（用于UI显示）
export interface BattleLog {
  type: 'attack' | 'heal' | 'skill' | 'death' | 'system';
  source: string;
  target: string;
  value: number | string;
  time: number;
}

/**
 * 战斗系统
 */
export class BattleSystem {
  private state: GameState;
  private playerUnits: BattleUnit[] = [];
  private enemyUnits: BattleUnit[] = [];
  private battleState: BattleState = BattleState.IDLE;
  private battleTime: number = 0;
  private roundTime: number = 0;
  private battleLogs: BattleLog[] = [];
  private maxBattleTime: number = 30; // 最大战斗时间(秒)
  private unsubUpdate: (() => void) | null = null;
  private skillEffectCallback: ((x: number, y: number, color: string) => void) | null = null;
  private resolveBattle: (() => void) | null = null;
  
  constructor(state: GameState) {
    this.state = state;
  }
  
  setSkillEffectCallback(cb: (x: number, y: number, color: string) => void): void {
    this.skillEffectCallback = cb;
  }
  
  /**
   * 开始战斗（返回的 Promise 在战斗真正结束后 resolve）
   */
  async startBattle(): Promise<void> {
    if (this.state.hero.board.length === 0) {
      console.warn('No units on board');
      return;
    }
    
    // 生成敌人（放在上方 y=0-1 行）
    this.spawnEnemies();
    
    // 玩家棋子：棋盘上3-4行 → 战斗中3-4行（保持下方）
    this.playerUnits = this.state.hero.board
      .filter(u => u.position && u.position.y >= 3)
      .map((unit, index) => {
        const pos = {
          x: unit.position?.x ?? (index % BOARD_CONFIG.width),
          y: unit.position?.y ?? 3,
        };
        // 进入战斗前恢复HP到最大值
        unit.currentStats.hp = unit.currentStats.maxHp;
        unit.buffs = [];
        return new BattleUnit(unit, 'player', pos);
      });
    
    // 进入准备阶段
    this.state.phase = GamePhase.BATTLE;
    this.battleState = BattleState.PREPARING;
    this.battleLogs = [];
    this.battleTime = 0;
    this.addLog('system', '', '', '战斗开始！');
    this.state.signals.battleStart.emit();
    
    // 倒计时
    await this.countdown();
    
    // 开始战斗
    this.battleState = BattleState.FIGHTING;
    // 注册到统一 GameLoop，替代独立的 requestAnimationFrame
    this.unsubUpdate = GameLoop.getInstance().addUpdateListener((dt) => this.battleUpdate(dt));
    
    // 返回一个 Promise，战斗结束后才 resolve
    return new Promise<void>((resolve) => {
      this.resolveBattle = resolve;
    });
  }
  
  /**
   * 倒计时
   */
  private async countdown(): Promise<void> {
    for (let i = 3; i > 0; i--) {
      this.state.signals.battleRound.emit({ round: i, type: 'countdown' });
      await new Promise(resolve => setTimeout(resolve, 800));
    }
  }
  
  /**
   * 战斗更新（由统一 GameLoop 驱动）
   */
  private battleUpdate(dt: number): void {
    if (this.battleState !== BattleState.FIGHTING) return;
    
    // 应用倍速
    const speedDt = dt * this.state.battleSpeed;
    
    this.battleTime += speedDt;
    this.roundTime += speedDt;
    
    // 超时判定
    if (this.battleTime >= this.maxBattleTime) {
      this.addLog('system', '', '', '战斗超时！');
      this.endBattle(false);
      return;
    }
    
    // 更新所有单位
    this.update(speedDt);
    
    // 检查战斗结束
    this.checkBattleEnd();
  }
  
  /**
   * 注销 GameLoop 监听
   */
  private unregisterLoop(): void {
    if (this.unsubUpdate) {
      this.unsubUpdate();
      this.unsubUpdate = null;
    }
  }
  
  /**
   * 更新战斗单位
   */
  private update(dt: number): void {
    const allUnits = [...this.playerUnits, ...this.enemyUnits];
    
    for (const unit of allUnits) {
      if (unit.isDead) continue;
      
      // 更新Buff
      unit.updateBuffs(dt);
      
      // 更新攻击冷却
      unit.attackCooldown = Math.max(0, unit.attackCooldown - dt);
      
      // Support职业特殊处理
      const job = unit.unit.job as string;
      if (job === UnitJob.SUPPORT) {
        this.updateSupport(unit, dt);
        continue;
      }
      
      // 查找敌方目标
      const targets = unit.team === 'player' 
        ? this.enemyUnits.filter(u => !u.isDead)
        : this.playerUnits.filter(u => !u.isDead);
      
      if (targets.length === 0) continue;
      
      const target = this.findTarget(unit, targets);
      if (!target) continue;
      
      // 检查是否可以攻击
      if (unit.canAttack(target)) {
        if (unit.attackCooldown <= 0) {
          this.performAttack(unit, target);
        }
      } else {
        // 移动向目标
        const dir = unit.getDirectionTo(target.position);
        unit.move(dir, dt);
      }
    }
  }
  
  /**
   * Support职业AI更新
   */
  private updateSupport(unit: BattleUnit, dt: number): void {
    const allies = unit.team === 'player' ? this.playerUnits : this.enemyUnits;
    const enemies = unit.team === 'player' ? this.enemyUnits : this.playerUnits;
    
    // 优先治疗血量低于70%的友军
    const injuredAllies = allies.filter(a => 
      !a.isDead && a.unit.currentStats.hp < a.unit.currentStats.maxHp * 0.7
    );
    
    if (injuredAllies.length > 0 && unit.attackCooldown <= 0) {
      // 找血量最少的
      injuredAllies.sort((a, b) => {
        const hpA = a.unit.currentStats.hp / a.unit.currentStats.maxHp;
        const hpB = b.unit.currentStats.hp / b.unit.currentStats.maxHp;
        return hpA - hpB;
      });
      
      const healTarget = injuredAllies[0];
      // Support有无限射程治疗友军
      const healAmount = unit.healTarget(healTarget);
      const stats = unit.getEffectiveStats();
      unit.attackCooldown = 1 / stats.attackSpeed;
      this.addLog('heal', unit.unit.typeId, healTarget.unit.typeId, healAmount);
      return;
    }
    
    // 没有可治疗的 → 攻击最近的敌人
    const aliveEnemies = enemies.filter(e => !e.isDead);
    if (aliveEnemies.length === 0) return;
    
    const target = this.findNearestTarget(unit, aliveEnemies);
    if (!target) return;
    
    if (unit.canAttack(target) && unit.attackCooldown <= 0) {
      this.performAttack(unit, target);
    } else {
      const dir = unit.getDirectionTo(target.position);
      unit.move(dir, dt);
    }
  }
  
  /**
   * 执行攻击
   */
  private performAttack(attacker: BattleUnit, target: BattleUnit): void {
    const stats = attacker.getEffectiveStats();
    attacker.attackCooldown = 1 / stats.attackSpeed;
    
    // 造成伤害
    const damage = attacker.attack(target);
    
    // 触发技能
    this.triggerSkills(attacker, target, 'onAttack');
    
    // 触发被动效果
    this.triggerPassiveSkills(attacker);
    
    // 检查目标是否死亡
    if (target.isDead) {
      this.addLog('death', target.unit.typeId, '', '');
      this.triggerSkills(target, attacker, 'onDead');
      this.triggerSkills(attacker, target, 'onKill');
    }
    
    // 发送攻击事件
    this.state.signals.battleUnitAttack.emit({
      source: attacker.unit,
      target: target.unit,
      damage,
      isCrit: false,
    });
    
    this.addLog('attack', attacker.unit.typeId, target.unit.typeId, damage);
  }
  
  /**
   * 查找目标（根据AI类型）
   */
  private findTarget(unit: BattleUnit, targets: BattleUnit[]): BattleUnit | null {
    const job = unit.unit.job as string;
    if (job === UnitJob.TANK) {
      return this.findFrontTarget(unit, targets);
    } else if (job === UnitJob.RANGED || job === UnitJob.FLYING) {
      return this.findRangedTarget(unit, targets);
    } else {
      return this.findNearestTarget(unit, targets);
    }
  }
  
  /**
   * 找前排目标
   * 玩家坦克：找y最小的敌人（最靠近自己的）
   * 敌人坦克：找y最大的玩家（最靠近自己的）
   */
  private findFrontTarget(unit: BattleUnit, targets: BattleUnit[]): BattleUnit | null {
    if (targets.length === 0) return null;
    
    // 按y值排序：玩家找y大的（前方=y增大），敌人找y小的（前方=y减小）
    const sorted = [...targets].sort((a, b) => {
      if (unit.team === 'player') return b.position.y - a.position.y; // 玩家找最上面的
      else return a.position.y - b.position.y; // 敌人找最下面的
    });
    return sorted[0] || null;
  }
  
  /**
   * 找远程目标（优先射程内最近的）
   */
  private findRangedTarget(unit: BattleUnit, targets: BattleUnit[]): BattleUnit | null {
    const stats = unit.getEffectiveStats();
    const targetsInRange = targets.filter(t => unit.canAttack(t));
    
    if (targetsInRange.length > 0) {
      return this.findNearestTarget(unit, targetsInRange);
    }
    
    return this.findNearestTarget(unit, targets);
  }
  
  /**
   * 找最近目标（欧几里得距离）
   */
  private findNearestTarget(unit: BattleUnit, targets: BattleUnit[]): BattleUnit | null {
    if (targets.length === 0) return null;
    
    let nearest = targets[0];
    let minDist = this.euclideanDist(unit.position, nearest.position);
    
    for (let i = 1; i < targets.length; i++) {
      const dist = this.euclideanDist(unit.position, targets[i].position);
      if (dist < minDist) {
        minDist = dist;
        nearest = targets[i];
      }
    }
    
    return nearest;
  }
  
  /**
   * 欧几里得距离
   */
  private euclideanDist(a: Position, b: Position): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  /**
   * 触发技能（onAttack / onDead / onKill 触发事件）
   */
  private triggerSkills(attacker: BattleUnit, target: BattleUnit, eventType: string): void {
    for (const skillId of attacker.unit.skills) {
      const skill = ChessFactory.getSkill(skillId);
      if (!skill || skill.type !== 'trigger') continue;
      if (skill.trigger?.event !== eventType) continue;

      // 触发概率检查
      if (skill.trigger.chance && Math.random() > skill.trigger.chance) continue;

      // ✅ 使用 SkillRegistry 策略模式替代 switch-case
      const executed = SkillRegistry.execute(skillId, {
        source: attacker,
        target,
        allUnits: [...this.playerUnits, ...this.enemyUnits],
        level: attacker.unit.level,
      });

      if (executed) {
        this.state.signals.battleSkillTrigger.emit({
          skillId, unit: attacker.unit, target: target.unit,
        });
        this.addLog('skill', attacker.unit.typeId, target.unit.typeId, skill.name);
        
        // 技能特效：Boss或4星棋子触发技能时显示粒子
        if (this.skillEffectCallback) {
          const isBoss = attacker.unit.typeId.startsWith('boss_');
          const isLegendary = attacker.unit.star === 4;
          if (isBoss || isLegendary) {
            const cellSize = 60; // 近似值
            const ax = attacker.position.x;
            const ay = attacker.position.y;
            const tx = target.position.x;
            const ty = target.position.y;
            const color = isBoss ? '#ff4444' : '#e040fb';
            this.skillEffectCallback(ax, ay, color);
            this.skillEffectCallback(tx, ty, '#ffaa00');
          }
        }
      }
    }
  }

  /**
   * 触发被动技能（狂暴等低血量被动）
   */
  private triggerPassiveSkills(unit: BattleUnit): void {
    const stats = unit.getEffectiveStats();
    if (stats.hp >= stats.maxHp * 0.5) return;

    // 已有狂暴 buff 则跳过
    if (unit.unit.buffs.some(b => b.id === 'frenzy')) return;

    const frenzySkillId = unit.unit.skills.find(
      sid => sid === 'skill_frenzy' || sid === 'skill_frenzied'
    );
    if (!frenzySkillId) return;

    // ✅ 通过 SkillRegistry 执行，不再硬编码 buff 数值
    SkillRegistry.execute(frenzySkillId, {
      source: unit,
      target: unit,
      allUnits: [...this.playerUnits, ...this.enemyUnits],
      level: unit.unit.level,
    });
  }

  private spawnEnemies(): void {
    const levelConfig = getLevelConfig(this.state.currentLevel);
    const enemyCount = levelConfig.enemyCount;
    const enemyTypes = levelConfig.enemyTypes;
    
    this.enemyUnits = [];
    
    for (let i = 0; i < enemyCount; i++) {
      const typeId = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
      
      if (isBossLevel(this.state.currentLevel) && i === 0) {
        // Boss 放在上方中间
        const bossPos = { x: 4, y: 0 };
        const boss = EnemyFactory.createBoss(this.state.currentLevel, bossPos);
        const bossUnit = boss.toBattleUnit();
        bossUnit.position = bossPos;
        this.enemyUnits.push(bossUnit);
      } else {
        // 普通敌人放在上方 y=0-1 行
        const enemyPos = {
          x: 1 + (i % 6),
          y: Math.floor(i / 6),
        };
        const enemy = EnemyFactory.createEnemy(typeId, this.state.currentLevel, enemyPos);
        const eu = enemy.toBattleUnit();
        eu.position = enemyPos;
        this.enemyUnits.push(eu);
      }
    }
  }
  
  /**
   * 检查战斗结束
   */
  private checkBattleEnd(): void {
    const playerAlive = this.playerUnits.filter(u => !u.isDead).length;
    const enemyAlive = this.enemyUnits.filter(u => !u.isDead).length;
    
    if (playerAlive === 0) {
      this.endBattle(false);
    } else if (enemyAlive === 0) {
      this.endBattle(true);
    }
  }
  
  /**
   * 结束战斗
   */
  private async endBattle(victory: boolean): Promise<void> {
    this.battleState = BattleState.ENDING;
    this.unregisterLoop();
    
    if (victory) {
      this.addLog('system', '', '', '胜利！');
      this.settleRewards();
      this.state.signals.levelComplete.emit({ level: this.state.currentLevel });
      this.state.currentLevel++;
    } else {
      this.addLog('system', '', '', '失败！');
      this.state.modifyHp(-1);
      this.state.signals.levelFailed.emit({ level: this.state.currentLevel });
      
      if (this.state.hero.currentHp <= 0) {
        this.addLog('system', '', '', '生命耗尽，游戏结束');
      }
    }
    
    // 同步所有存活玩家单位 HP 回 state.hero.board（不论胜负）
    for (const bu of this.playerUnits) {
      const original = this.state.hero.board.find(u => u.id === bu.unit.id);
      if (original) {
        if (bu.isDead) {
          // 死亡单位恢复到1HP（保留棋子，不删除）
          original.currentStats.hp = 1;
        } else {
          // 存活单位同步当前HP（至少保留1HP）
          original.currentStats.hp = Math.max(1, bu.unit.currentStats.hp);
        }
        // 清除buff
        original.buffs = [];
      }
    }
    
    // 延迟返回准备阶段，然后 resolve 战斗 Promise
    setTimeout(() => {
      if (this.state.hero.currentHp > 0) {
        this.state.phase = GamePhase.PREPARING;
      } else {
        this.state.phase = GamePhase.GAME_OVER;
      }
      this.battleState = BattleState.IDLE;
      // 战斗真正结束，resolve Promise
      if (this.resolveBattle) {
        this.resolveBattle();
        this.resolveBattle = null;
      }
    }, 1500);
  }
  
  /**
   * 结算奖励
   */
  private settleRewards(): void {
    const config = getLevelConfig(this.state.currentLevel);
    
    // 金币
    const gold = Math.floor(
      config.rewards.gold.min + Math.random() * (config.rewards.gold.max - config.rewards.gold.min)
    );
    this.state.modifyGold(gold);
    
    // 经验
    this.state.hero.exp += config.rewards.exp;
    
    // 升级检查
    const expNeeded = this.state.hero.level * 100;
    if (this.state.hero.exp >= expNeeded) {
      this.state.hero.exp -= expNeeded;
      this.state.hero.level++;
      this.state.hero.maxHp += 2;
      this.state.hero.currentHp = this.state.hero.maxHp;
      this.state.signals.levelUp.emit({ newLevel: this.state.hero.level, oldLevel: this.state.hero.level - 1 });
    }
  }
  
  /**
   * 清理战斗单位
   */
  private cleanup(): void {
    for (let i = this.playerUnits.length - 1; i >= 0; i--) {
      if (this.playerUnits[i].isDead) {
        this.state.removeFromBoard(this.playerUnits[i].unit.id);
        this.playerUnits.splice(i, 1);
      }
    }
  }
  
  /**
   * 添加战斗日志
   */
  private addLog(type: BattleLog['type'], source: string, target: string, value: number | string): void {
    this.battleLogs.push({ type, source, target, value, time: this.battleTime });
    // 只保留最近50条
    if (this.battleLogs.length > 50) this.battleLogs.shift();
  }
  
  /**
   * 获取战斗状态
   */
  getBattleState(): BattleState {
    return this.battleState;
  }
  
  /**
   * 获取战斗单位（用于UI渲染）
   */
  getUnits(): { player: BattleUnit[]; enemy: BattleUnit[] } {
    return {
      player: this.playerUnits,
      enemy: this.enemyUnits,
    };
  }
  
  /**
   * 获取战斗日志
   */
  getLogs(): BattleLog[] {
    return this.battleLogs;
  }
  
  /**
   * 获取战斗时间
   */
  getBattleTime(): number {
    return this.battleTime;
  }
  
  /**
   * 是否Boss战
   */
  getIsBossLevel(): boolean {
    return isBossLevel(this.state.currentLevel);
  }
}

export default BattleSystem;
