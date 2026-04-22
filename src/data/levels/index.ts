/**
 * 关卡数据配置 - 分层难度设计
 * 
 * 分层逻辑：
 * 第1-3层:  人类(1星) → 循序渐进
 * 第4-6层: 人类(1-2星) + 兽族(1星)
 * 第7-9层: 全种族1-2星
 * 第10层:  Boss（巨魔领袖）
 * 第11-14层: 全种族2星为主
 * 第15层:  Boss（食人魔王）
 * 第16-19层: 全种族2-3星
 * 第20层:  Boss（红龙）
 * 第21+:   无限递增，全种族3星
 */

import { LevelConfig } from '../../core/State';

/**
 * 按层级划分的敌人类型池
 */
interface TierConfig {
  name: string;           // 阶段名称
  enemyTypes: string[];   // 可出现的敌人 typeId
  starRange: [number, number]; // 星级范围 [min, max]
  enemyCount: [number, number]; // 敌人数量范围
  hpMultiplier: number;   // 生命倍率
  atkMultiplier: number;  // 攻击倍率
}

// 阶段配置
const TIERS: TierConfig[] = [
  // Tier 0: 第1-3层 - 新手引导，只有人类1星
  {
    name: '新手村',
    enemyTypes: ['hu_peasant'],
    starRange: [1, 1],
    enemyCount: [2, 3],
    hpMultiplier: 0.7,  // 比玩家弱30%
    atkMultiplier: 0.7,
  },
  // Tier 1: 第4-6层 - 人类1星 + 兽族1星（第5层起才混入2星）
  {
    name: '兽人来袭',
    enemyTypes: ['hu_peasant', 'hu_footman', 'or_peon'],
    starRange: [1, 2],
    enemyCount: [3, 4],
    hpMultiplier: 0.85,  // 第4层仍然比玩家略弱
    atkMultiplier: 0.85,
  },
  // Tier 2: 第7-9层 - 四族1-2星
  {
    name: '暗夜危机',
    enemyTypes: [
      'hu_footman', 'or_peon', 'or_raider',
      'ud_acolyte', 'ud_ghoul', 'ne_wisp', 'ne_archer',
    ],
    starRange: [1, 2],
    enemyCount: [3, 5],
    hpMultiplier: 1.1,
    atkMultiplier: 1.1,
  },
  // Tier 3: 第11-14层 - 全种族2星为主
  {
    name: '亡灵天灾',
    enemyTypes: [
      'hu_footman', 'hu_gryphon', 'or_peon', 'or_raider',
      'ud_acolyte', 'ud_ghoul', 'ne_archer', 'ne_druid',
    ],
    starRange: [2, 2],
    enemyCount: [4, 5],
    hpMultiplier: 1.3,
    atkMultiplier: 1.3,
  },
  // Tier 4: 第16-19层 - 全种族2-3星
  {
    name: '部落入侵',
    enemyTypes: [
      'hu_footman', 'hu_gryphon', 'hu_knight',
      'or_raider', 'or_tauren', 'or_kodo',
      'ud_ghoul', 'ud_meatwagon', 'ud_frost_drake',
      'ne_archer', 'ne_druid', 'ne_bear',
    ],
    starRange: [2, 3],
    enemyCount: [4, 6],
    hpMultiplier: 1.5,
    atkMultiplier: 1.5,
  },
  // Tier 5: 第21+层 - 无限递增
  {
    name: '终极试炼',
    enemyTypes: [
      'hu_gryphon', 'hu_knight',
      'or_tauren', 'or_kodo',
      'ud_meatwagon', 'ud_frost_drake',
      'ne_druid', 'ne_bear',
    ],
    starRange: [3, 3],
    enemyCount: [5, 8],
    hpMultiplier: 1.8,
    atkMultiplier: 1.8,
  },
];

/**
 * 根据关卡获取 Tier
 */
function getTierForLevel(level: number): TierConfig & { levelInTier: number } {
  let tierIndex: number;
  let levelInTier: number;
  
  if (level <= 3) {
    tierIndex = 0;
    levelInTier = level;
  } else if (level <= 6) {
    tierIndex = 1;
    levelInTier = level - 3;
  } else if (level <= 9) {
    tierIndex = 2;
    levelInTier = level - 6;
  } else if (level <= 14) {
    tierIndex = 3;
    levelInTier = level - 9;
  } else if (level <= 19) {
    tierIndex = 4;
    levelInTier = level - 14;
  } else {
    tierIndex = 5;
    levelInTier = level - 19;
  }
  
  return { ...TIERS[tierIndex], levelInTier };
}

/**
 * 生成关卡配置
 */
export function generateLevelConfig(level: number): LevelConfig {
  const isBoss = level % 5 === 0;
  const tier = getTierForLevel(level);
  
  // 层级内渐进：第1层用弱子集，后续逐步开放
  let enemyTypes = tier.enemyTypes;
  if (tier.levelInTier === 1) {
    // 每个 Tier 的第一层只用前2种最弱的敌人
    enemyTypes = tier.enemyTypes.slice(0, Math.min(2, tier.enemyTypes.length));
  } else if (tier.levelInTier === 2) {
    // 第二层开放到前4种
    enemyTypes = tier.enemyTypes.slice(0, Math.min(4, tier.enemyTypes.length));
  }
  // 第三层以后开放全部
  
  // 敌人数量
  let enemyCount: number;
  if (isBoss) {
    enemyCount = Math.min(5, tier.enemyCount[0]); // Boss关敌人少但更强
  } else {
    const [min, max] = tier.enemyCount;
    enemyCount = min + Math.floor((max - min) * Math.min(1, (tier.levelInTier - 1) / 3));
  }
  
  // 难度系数：层级内也有递增
  const innerProgress = Math.min(1, (tier.levelInTier - 1) / 3);
  const difficulty = tier.hpMultiplier + innerProgress * 0.2;
  
  // 奖励：前3层更慷慨，让玩家有经济发育空间
  let goldMin: number, goldMax: number;
  if (level <= 3) {
    // 新手村：每次胜利给15-20金，够抽1-2次
    goldMin = 15 + level * 2;
    goldMax = 20 + level * 3;
  } else if (level <= 6) {
    // 第二阶段
    goldMin = 12 + level * 3;
    goldMax = 18 + level * 4;
  } else {
    // 后续正常递增
    goldMin = 10 + level * 3;
    goldMax = 15 + level * 5;
  }
  
  const exp = 10 + level * 5;
  const equipmentChance = isBoss ? 1.0 : Math.min(0.8, 0.15 + level * 0.03);
  
  return {
    id: level,
    isBoss,
    enemyCount,
    enemyTypes,  // 使用层级内渐进的敌人池
    difficulty,
    rewards: {
      gold: { min: goldMin, max: goldMax },
      exp,
      equipmentChance,
    },
  };
}

/**
 * 关卡数据配置
 */
export const levelConfigs: LevelConfig[] = [];

// 预生成前30层配置
for (let i = 1; i <= 30; i++) {
  levelConfigs.push(generateLevelConfig(i));
}

/**
 * 获取指定关卡配置
 */
export function getLevelConfig(level: number): LevelConfig {
  if (level <= levelConfigs.length) {
    return levelConfigs[level - 1];
  }
  // 动态生成
  return generateLevelConfig(level);
}

/**
 * 判断是否Boss关卡
 */
export function isBossLevel(level: number): boolean {
  return level % 5 === 0;
}

/**
 * 获取Boss名称
 */
export function getBossName(level: number): string {
  const bossIndex = Math.floor((level - 1) / 5) % 4;
  const bossNames = [
    '巨魔领袖',
    '食人魔王',
    '红龙',
    '巫妖王',
  ];
  return bossNames[bossIndex];
}

/**
 * 获取指定关卡的敌人属性倍率
 * 整合了 Tier 倍率 + 对数曲线缩放
 */
export function getEnemyScaling(level: number): { hpScale: number; atkScale: number; defScale: number } {
  const tier = getTierForLevel(level);
  
  // Tier 基础倍率（新手村0.8，后续递增）
  const tierHpBase = tier.hpMultiplier;
  const tierAtkBase = tier.atkMultiplier;
  
  // 层级内递增（每层增加3%）
  const innerGrowth = 1 + (tier.levelInTier - 1) * 0.03;
  
  // 对数基础缩放（跨Tier的增长）
  const logScale = 1 + Math.log2(level + 1) * 0.15; // 降低基础对数系数
  
  return {
    hpScale: tierHpBase * logScale * innerGrowth,
    atkScale: tierAtkBase * logScale * innerGrowth,
    defScale: tierHpBase * logScale * innerGrowth * 0.7,
  };
}

/**
 * 获取关卡 Tier 名称
 */
export function getTierName(level: number): string {
  const tier = getTierForLevel(level);
  return tier.name;
}

export default levelConfigs;
