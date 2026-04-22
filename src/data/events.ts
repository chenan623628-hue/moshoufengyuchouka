/**
 * 随机事件配置
 */

import { RandomEventConfig, RandomEventType } from '../core/State';
import { ChessFactory } from '../entities/Chess';

// 注意：action 闭包中不能直接引用 GameState（避免循环引用）
// 事件 action 会在 TowerSystem.executeEventOption 中被调用
// TowerSystem 会在调用 action 前处理 cost 扣除

// 存储当前游戏状态引用（由 TowerSystem 设置）
let _gameState: any = null;

export function setEventGameState(state: any): void {
  _gameState = state;
}

/**
 * 商店事件
 */
export const shopEvent: RandomEventConfig = {
  type: RandomEventType.SHOP,
  title: '🏪 神秘商店',
  description: '发现一个神秘的商人，出售各种宝贝',
  options: [
    {
      id: 'buy_chess_elite',
      text: '购买精英棋子 (20金)',
      cost: 20,
      action: () => {
        // 给予一个随机2星棋子
        if (!_gameState) return;
        const elites = ['hu_footman', 'or_raider', 'ud_ghoul', 'ne_archer'];
        const typeId = elites[Math.floor(Math.random() * elites.length)];
        const unit = ChessFactory.createUnit(typeId, 1, 2);
        if (unit) {
          _gameState.addToBench(unit);
          console.log('[Event] 获得精英棋子:', typeId);
        }
      },
    },
    {
      id: 'buy_equip',
      text: '购买攻击之刃 (+10攻击) (50金)',
      cost: 50,
      action: () => {
        // TODO: 给场上第一个棋子加装备
        if (!_gameState) return;
        if (_gameState.hero.board.length > 0) {
          const unit = _gameState.hero.board[0];
          unit.currentStats.attack += 10;
          console.log('[Event] 给', unit.typeId, '增加10攻击力');
        }
      },
    },
    {
      id: 'leave',
      text: '离开',
      action: () => {},
    },
  ],
};

/**
 * 宝库事件
 */
export const treasureEvent: RandomEventConfig = {
  type: RandomEventType.TREASURE,
  title: '🎁 远古宝库',
  description: '发现一个远古宝库，可以选择一件宝物',
  options: [
    {
      id: 'treasure_gold',
      text: '💰 金币 (+50)',
      action: () => {
        if (_gameState) _gameState.modifyGold(50);
      },
    },
    {
      id: 'treasure_exp',
      text: '⭐ 经验 (+30)',
      action: () => {
        if (!_gameState) return;
        _gameState.hero.exp += 30;
        const expNeeded = _gameState.hero.level * 100;
        if (_gameState.hero.exp >= expNeeded) {
          _gameState.hero.exp -= expNeeded;
          _gameState.hero.level++;
          _gameState.hero.maxHp += 2;
          _gameState.hero.currentHp = _gameState.hero.maxHp;
          console.log('[Event] 升级到', _gameState.hero.level);
        }
      },
    },
    {
      id: 'treasure_heal',
      text: '❤️ 恢复全部生命',
      action: () => {
        if (_gameState) _gameState.hero.currentHp = _gameState.hero.maxHp;
      },
    },
  ],
};

/**
 * 治疗事件
 */
export const healEvent: RandomEventConfig = {
  type: RandomEventType.HEAL,
  title: '⛲ 神圣喷泉',
  description: '发现一个神圣喷泉，可以恢复生命',
  options: [
    {
      id: 'heal_small',
      text: '小恢复 (+3 HP, 10金)',
      cost: 10,
      action: () => {
        if (_gameState) _gameState.modifyHp(3);
      },
    },
    {
      id: 'heal_large',
      text: '大恢复 (+5 HP, 20金)',
      cost: 20,
      action: () => {
        if (_gameState) _gameState.modifyHp(5);
      },
    },
    {
      id: 'heal_free',
      text: '免费祈祷 (随机1-3 HP)',
      action: () => {
        if (_gameState) _gameState.modifyHp(Math.floor(Math.random() * 3) + 1);
      },
    },
  ],
};

/**
 * 抽卡事件
 */
export const gachaEvent: RandomEventConfig = {
  type: RandomEventType.GACHA,
  title: '🎰 幸运转盘',
  description: '消耗金币进行抽奖，获得强力棋子！',
  options: [
    {
      id: 'gacha_elite',
      text: '精英抽 (30金)',
      cost: 30,
      action: () => {
        if (!_gameState) return;
        const elites = ['hu_footman', 'or_raider', 'ud_ghoul', 'ne_archer',
                         'hu_gryphon', 'or_tauren', 'ud_meatwagon', 'ne_druid'];
        const typeId = elites[Math.floor(Math.random() * elites.length)];
        const star = Math.random() < 0.3 ? 3 : 2;
        const unit = ChessFactory.createUnit(typeId, 1, star as 1|2|3);
        if (unit && _gameState.addToBench(unit)) {
          console.log('[Event] 获得棋子:', typeId, star + '星');
        }
      },
    },
    {
      id: 'gacha_legend',
      text: '传说抽 (50金)',
      cost: 50,
      action: () => {
        if (!_gameState) return;
        const legends = ['hu_gryphon', 'or_tauren', 'ud_frost_drake', 'ne_druid',
                         'hu_knight', 'or_kodo', 'ne_bear'];
        const typeId = legends[Math.floor(Math.random() * legends.length)];
        const unit = ChessFactory.createUnit(typeId, 1, 3);
        if (unit && _gameState.addToBench(unit)) {
          console.log('[Event] 获得传说棋子:', typeId, '3星');
        }
      },
    },
  ],
};

/**
 * 额外战斗事件
 */
export const extraBattleEvent: RandomEventConfig = {
  type: RandomEventType.EXTRA_BATTLE,
  title: '⚔️ 挑战者',
  description: '遇到一个挑战者，战胜可以获得额外金币奖励！',
  options: [
    {
      id: 'battle_accept',
      text: '接受挑战 (胜利奖励 50金)',
      action: () => {
        if (!_gameState) return;
        _gameState.modifyGold(30); // 提前给点钱作为勇气奖励
        console.log('[Event] 接受挑战！');
        // 实际战斗由 TowerSystem 处理
      },
    },
    {
      id: 'battle_decline',
      text: '拒绝',
      action: () => {},
    },
  ],
};

/**
 * 随机事件池
 */
export const randomEvents: RandomEventConfig[] = [
  shopEvent,
  treasureEvent,
  healEvent,
  gachaEvent,
  extraBattleEvent,
];

/**
 * 随机获取一个事件
 */
export function getRandomEvent(): RandomEventConfig {
  return randomEvents[Math.floor(Math.random() * randomEvents.length)];
}

export default randomEvents;
