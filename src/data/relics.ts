/**
 * 遗物系统 - 获胜后3选1的被动效果
 * 每次获胜随机出现3个遗物供选择，效果永久叠加
 */

export interface Relic {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
  /** 应用到单位属性上的效果 */
  apply: (stats: { attack: number; defense: number; hp: number; maxHp: number; attackSpeed: number; crit: number }) => void;
}

export const allRelics: Relic[] = [
  {
    id: 'relic_power',
    name: '力量之书',
    icon: '📕',
    description: '所有棋子攻击力 +15',
    color: '#e74c3c',
    apply: (s) => { s.attack += 15; },
  },
  {
    id: 'relic_armor',
    name: '守护之盾',
    icon: '🛡️',
    description: '所有棋子护甲 +8',
    color: '#3498db',
    apply: (s) => { s.defense += 8; },
  },
  {
    id: 'relic_vitality',
    name: '生命精华',
    icon: '💚',
    description: '所有棋子最大HP +100',
    color: '#2ecc71',
    apply: (s) => { s.hp += 100; s.maxHp += 100; },
  },
  {
    id: 'relic_swiftness',
    name: '疾风之靴',
    icon: '👢',
    description: '所有棋子攻速 +0.2',
    color: '#1abc9c',
    apply: (s) => { s.attackSpeed += 0.2; },
  },
  {
    id: 'relic_fury',
    name: '狂暴战鼓',
    icon: '🥁',
    description: '所有棋子暴击率 +10%',
    color: '#e67e22',
    apply: (s) => { s.crit += 0.1; },
  },
  {
    id: 'relic_greed',
    name: '贪婪金币',
    icon: '🪙',
    description: '战斗胜利金币 +50%',
    color: '#f1c40f',
    apply: () => {}, // 特殊效果，在结算时单独处理
  },
  {
    id: 'relic_lifesteal',
    name: '吸血鬼之牙',
    icon: '🧛',
    description: '所有棋子攻击力 +10，攻击时回复等量HP',
    color: '#8e44ad',
    apply: (s) => { s.attack += 10; },
  },
  {
    id: 'relic_titan',
    name: '泰坦之力',
    icon: '💪',
    description: '所有棋子HP +80，攻击力 +8',
    color: '#d35400',
    apply: (s) => { s.hp += 80; s.maxHp += 80; s.attack += 8; },
  },
  {
    id: 'relic_cold',
    name: '冰霜之心',
    icon: '❄️',
    description: '所有棋子护甲 +5，最大HP +60',
    color: '#85c1e9',
    apply: (s) => { s.defense += 5; s.hp += 60; s.maxHp += 60; },
  },
  {
    id: 'relic_crit',
    name: '致命宝珠',
    icon: '🔮',
    description: '所有棋子暴击伤害 +30%',
    color: '#c0392b',
    apply: (s) => { /* critDamage 在 getEffectiveStats 中处理 */ },
  },
  {
    id: 'relic_haste',
    name: '急速卷轴',
    icon: '📜',
    description: '所有棋子攻速 +0.15，移速 +0.3',
    color: '#27ae60',
    apply: (s) => { s.attackSpeed += 0.15; },
  },
  {
    id: 'relic_stone',
    name: '磐石之躯',
    icon: '🪨',
    description: '所有棋子护甲 +12',
    color: '#7f8c8d',
    apply: (s) => { s.defense += 12; },
  },
  // ====== 负向遗物 ======
  {
    id: 'relic_cursed_blade',
    name: '诅咒之刃',
    icon: '🗡️',
    description: '攻击力 +25，但护甲 -8',
    color: '#c0392b',
    apply: (s) => { s.attack += 25; s.defense -= 8; },
  },
  {
    id: 'relic_fragile',
    name: '脆弱水晶',
    icon: '💎',
    description: '暴击 +15%，但最大HP -120',
    color: '#e74c3c',
    apply: (s) => { s.crit += 0.15; s.hp -= 120; s.maxHp -= 120; },
  },
  {
    id: 'relic_blood_pact',
    name: '血之契约',
    icon: '🩸',
    description: '攻击力 +30，最大HP -200',
    color: '#8b0000',
    apply: (s) => { s.attack += 30; s.hp -= 200; s.maxHp -= 200; },
  },
  {
    id: 'relic_decay',
    name: '腐朽之力',
    icon: '☠️',
    description: '护甲 +20，攻速 -0.3',
    color: '#555555',
    apply: (s) => { s.defense += 20; s.attackSpeed -= 0.3; },
  },
  {
    id: 'relic_glass_cannon',
    name: '玻璃大炮',
    icon: '💥',
    description: '攻击力 +40，护甲 -15',
    color: '#ff6600',
    apply: (s) => { s.attack += 40; s.defense -= 15; },
  },
  {
    id: 'relic_hollow',
    name: '空洞之心',
    icon: '🖤',
    description: '最大HP +200，攻击力 -20',
    color: '#333333',
    apply: (s) => { s.hp += 200; s.maxHp += 200; s.attack -= 20; },
  },
];

/**
 * 随机获取3个不重复的遗物
 */
export function getRandomRelics(count: number = 3): Relic[] {
  const shuffled = [...allRelics].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
