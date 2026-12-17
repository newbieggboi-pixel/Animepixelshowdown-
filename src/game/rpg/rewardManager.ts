// Phase 4: Unified RewardManager across Adventure (Normal/Hard/Nightmare + Sweep),
// Boss Raid, Element Dungeon, and Infinite Tower — integrating currencies, EXP level-ups,
// Enhancement/Elemental Stones, Limited Summon Tickets, and 6-Slot RPG Equipment Drops.

import {
  ELEMENT_INFO,
  HEROES,
  getExpNeeded,
  type ElementType,
  type PlayerProfile,
} from '../data';
import { EquipmentManager } from './equipmentManager';
import {
  DIFFICULTY_CONFIGS,
  buildAdventureStageData,
  getAdventureStageKey,
  getBossRaidDefinition,
  getElementDungeonDefinition,
  getTowerFloorConfig,
} from './pveData';
import type {
  BossRaidId,
  DifficultyTier,
  EquipmentData,
  EquipmentRarity,
  EquipmentSetId,
  RewardBundle,
} from './types';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rollInt(min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(lo + Math.random() * (hi - lo + 1));
}

function pickWeightedRarity(pool: EquipmentRarity[], urBoost = 0): EquipmentRarity {
  if (pool.length === 0) return 'SR';
  const r = Math.random();
  if (pool.includes('UR') && r < 0.14 + urBoost) return 'UR';
  if (pool.includes('SSR') && r < 0.52 + urBoost) return 'SSR';
  if (pool.includes('SR') && r < 0.88) return 'SR';
  return pool[0];
}

export const RewardManager = {
  /** Compute 1-3 star rating for an Adventure battle clear */
  computeAdventureStars(params: {
    heroDeathsThisBattle: number;
    heroTurnActionsCount: number;
    turnLimit: number;
  }): 1 | 2 | 3 {
    if (params.heroDeathsThisBattle > 0) return 1;
    if (params.heroTurnActionsCount <= params.turnLimit) return 3;
    return 2;
  },

  /** Compute rewards for clearing an Adventure Stage (supports Normal/Hard/Nightmare & First-Clear) */
  computeAdventureVictory(params: {
    chapter: number;
    stage: number;
    difficulty: DifficultyTier;
    isFirstClear: boolean;
    starsEarned: 1 | 2 | 3;
  }): RewardBundle {
    const stageData = buildAdventureStageData(params.chapter, params.stage, params.difficulty);
    const gold = rollInt(stageData.drops.goldRange[0], stageData.drops.goldRange[1]);
    let gems = stageData.drops.gems ?? 10;
    const accountExp = stageData.drops.exp;
    let limitedTickets = 0;
    let summonTickets = 0;
    const enhancementStones = stageData.drops.enhancementStones ?? 1;
    const skillMaterials = enhancementStones;
    const equipmentMaterials = params.difficulty === 'Nightmare' ? 3 : params.difficulty === 'Hard' ? 2 : 1;
    const elDrop = stageData.drops.elementalStones;
    const elementalStones: Partial<Record<ElementType, number>> = elDrop
      ? { [elDrop.element]: elDrop.count }
      : {};
    const equipmentDrops: EquipmentData[] = [];

    if (params.isFirstClear) {
      gems += stageData.firstClearDrops.gems;
      limitedTickets += stageData.firstClearDrops.limitedTickets;
      summonTickets += stageData.isBossStage ? 1 : 0;
      if (stageData.firstClearDrops.guaranteedEquipmentRarity) {
        equipmentDrops.push(
          EquipmentManager.generateEquipmentItem(
            undefined,
            stageData.firstClearDrops.guaranteedEquipmentRarity
          )
        );
      }
    } else if (stageData.isBossStage || Math.random() < 0.38) {
      const rarity = pickWeightedRarity(stageData.drops.equipmentRarityPool ?? ['SR', 'SSR']);
      equipmentDrops.push(EquipmentManager.generateEquipmentItem(undefined, rarity));
    }

    const summaryLinesThai: string[] = [
      `ทอง +${gold.toLocaleString()}`,
      `เพชร +${gems.toLocaleString()}${params.isFirstClear ? ' (รวมเคลียร์ครั้งแรก)' : ''}`,
      `EXP +${accountExp.toLocaleString()}`,
      `ตำราสกิล +${skillMaterials} · แร่อุปกรณ์ +${equipmentMaterials}`,
    ];
    if (elDrop) {
      summaryLinesThai.push(`หินธาตุ${ELEMENT_INFO[elDrop.element].nameThai} +${elDrop.count}`);
    }
    if (summonTickets > 0) {
      summaryLinesThai.push(`ตั๋วอัญเชิญ +${summonTickets}`);
    }
    if (limitedTickets > 0) {
      summaryLinesThai.push(`ตั๋วอัญเชิญลิมิเต็ด +${limitedTickets}`);
    }
    if (equipmentDrops.length > 0) {
      summaryLinesThai.push(
        `อุปกรณ์ 6 ช่อง: ${equipmentDrops.map((e) => `[${e.rarity}] ${e.nameThai}`).join(', ')}`
      );
    }

    return {
      gold,
      gems,
      accountExp,
      limitedTickets,
      summonTickets,
      enhancementStones,
      skillMaterials,
      equipmentMaterials,
      elementalStones,
      equipmentDrops,
      firstClearTriggered: params.isFirstClear,
      starsEarned: params.starsEarned,
      summaryLinesThai,
    };
  },

  /** Instant Sweep rewards for 3-Star cleared Adventure Stages (x1 or x5) */
  computeAdventureSweep(params: {
    chapter: number;
    stage: number;
    difficulty: DifficultyTier;
    count: 1 | 5;
  }): RewardBundle {
    const stageData = buildAdventureStageData(params.chapter, params.stage, params.difficulty);
    let gold = 0;
    let gems = 0;
    let accountExp = 0;
    let enhancementStones = 0;
    const elementalStones: Partial<Record<ElementType, number>> = {};
    const equipmentDrops: EquipmentData[] = [];

    for (let i = 0; i < params.count; i++) {
      gold += rollInt(stageData.drops.goldRange[0], stageData.drops.goldRange[1]);
      gems += stageData.drops.gems ?? 8;
      accountExp += stageData.drops.exp;
      enhancementStones += stageData.drops.enhancementStones ?? 1;
      const elDrop = stageData.drops.elementalStones;
      if (elDrop) {
        elementalStones[elDrop.element] = (elementalStones[elDrop.element] ?? 0) + elDrop.count;
      }
      if (stageData.isBossStage || Math.random() < 0.35) {
        const rarity = pickWeightedRarity(stageData.drops.equipmentRarityPool ?? ['SR', 'SSR']);
        equipmentDrops.push(EquipmentManager.generateEquipmentItem(undefined, rarity));
      }
    }

    const summaryLinesThai: string[] = [
      `กวาดล้าง ${stageData.chapter}-${stageData.stage} (${DIFFICULTY_CONFIGS[params.difficulty].shortThai}) x${params.count}`,
      `ทอง +${gold.toLocaleString()} · เพชร +${gems.toLocaleString()} · EXP +${accountExp.toLocaleString()}`,
      `หินตีบวก +${enhancementStones}`,
    ];
    for (const [el, count] of Object.entries(elementalStones) as [ElementType, number][]) {
      summaryLinesThai.push(`หินธาตุ${ELEMENT_INFO[el].nameThai} +${count}`);
    }
    if (equipmentDrops.length > 0) {
      summaryLinesThai.push(
        `อุปกรณ์ดรอป x${equipmentDrops.length}: ${equipmentDrops
          .slice(0, 2)
          .map((e) => `[${e.rarity}] ${e.nameThai}`)
          .join(', ')}${equipmentDrops.length > 2 ? ` +${equipmentDrops.length - 2}` : ''}`
      );
    }

    return {
      gold,
      gems,
      accountExp,
      limitedTickets: 0,
      summonTickets: 0,
      enhancementStones,
      skillMaterials: enhancementStones,
      equipmentMaterials:
        params.count * (params.difficulty === 'Nightmare' ? 3 : params.difficulty === 'Hard' ? 2 : 1),
      elementalStones,
      equipmentDrops,
      sweepCount: params.count,
      summaryLinesThai,
    };
  },

  /** Compute rewards for clearing one of the 5 Boss Raid bosses */
  computeBossRaidVictory(params: {
    bossRaidId: BossRaidId;
    difficulty: DifficultyTier;
    isFirstClearTier: boolean;
  }): RewardBundle {
    const bossDef = getBossRaidDefinition(params.bossRaidId);
    const diffCfg = DIFFICULTY_CONFIGS[params.difficulty];
    const mult = diffCfg.rewardMult;

    const gold = Math.round(rollInt(1250, 1850) * mult);
    const gems =
      Math.round((params.difficulty === 'Nightmare' ? 140 : params.difficulty === 'Hard' ? 85 : 50)) +
      (params.isFirstClearTier ? (params.difficulty === 'Nightmare' ? 220 : params.difficulty === 'Hard' ? 130 : 80) : 0);
    const accountExp = Math.round(320 * mult);
    const enhancementStones = params.difficulty === 'Nightmare' ? 8 : params.difficulty === 'Hard' ? 5 : 3;
    const equipmentMaterials = params.difficulty === 'Nightmare' ? 10 : params.difficulty === 'Hard' ? 6 : 4;
    const elementalStoneCount = params.difficulty === 'Nightmare' ? 6 : params.difficulty === 'Hard' ? 4 : 2;
    const limitedTickets = params.isFirstClearTier && params.difficulty === 'Nightmare' ? 1 : 0;
    const summonTickets = params.isFirstClearTier ? 1 : 0;

    const rarityPool: EquipmentRarity[] =
      params.difficulty === 'Nightmare'
        ? ['SSR', 'UR']
        : params.difficulty === 'Hard'
        ? ['SR', 'SSR', 'UR']
        : ['SR', 'SSR'];
    const gearCount = params.difficulty === 'Nightmare' ? 2 : 1;
    const equipmentDrops: EquipmentData[] = [];
    for (let i = 0; i < gearCount; i++) {
      equipmentDrops.push(
        EquipmentManager.generateEquipmentItem(
          undefined,
          pickWeightedRarity(rarityPool, params.difficulty === 'Nightmare' ? 0.16 : 0.04),
          bossDef.recommendedSetId
        )
      );
    }

    const summaryLinesThai: string[] = [
      `พิชิต ${bossDef.nameThai} (${diffCfg.shortThai})`,
      `ทอง +${gold.toLocaleString()} · เพชร +${gems.toLocaleString()} · EXP +${accountExp.toLocaleString()}`,
      `ตำราสกิล +${enhancementStones} · แร่อุปกรณ์ +${equipmentMaterials} · หินธาตุ${ELEMENT_INFO[bossDef.element].nameThai} +${elementalStoneCount}`,
      `อุปกรณ์ 6 ช่อง: ${equipmentDrops.map((e) => `[${e.rarity}] ${e.nameThai}`).join(', ')}`,
    ];
    if (summonTickets > 0) {
      summaryLinesThai.push(`โบนัสเคลียร์ครั้งแรก: ตั๋วอัญเชิญ +${summonTickets}`);
    }
    if (limitedTickets > 0) {
      summaryLinesThai.push(`โบนัสเคลียร์ Nightmare ครั้งแรก: ตั๋วอัญเชิญลิมิเต็ด +${limitedTickets}`);
    }

    return {
      gold,
      gems,
      accountExp,
      limitedTickets,
      summonTickets,
      enhancementStones,
      skillMaterials: enhancementStones,
      equipmentMaterials,
      elementalStones: { [bossDef.element]: elementalStoneCount },
      equipmentDrops,
      firstClearTriggered: params.isFirstClearTier,
      summaryLinesThai,
    };
  },

  /** Compute rewards for clearing or sweeping an Element Dungeon (Fire/Water/Wind/Light/Dark) */
  computeElementDungeonRewards(params: {
    element: ElementType;
    difficulty: DifficultyTier;
    count?: 1 | 5;
    isFirstClearTier?: boolean;
  }): RewardBundle {
    const def = getElementDungeonDefinition(params.element);
    const diffCfg = DIFFICULTY_CONFIGS[params.difficulty];
    const count = params.count ?? 1;

    const setMap: Record<ElementType, EquipmentSetId> = {
      Fire: 'FurySet',
      Water: 'StormSet',
      Wind: 'SwiftSet',
      Light: 'VanguardSet',
      Dark: 'StormSet',
    };

    let gold = 0;
    let gems = 0;
    let accountExp = 0;
    let enhancementStones = 0;
    let elementStoneCount = 0;
    const equipmentDrops: EquipmentData[] = [];

    for (let i = 0; i < count; i++) {
      gold += Math.round(rollInt(780, 1180) * diffCfg.rewardMult);
      gems +=
        params.difficulty === 'Nightmare' ? 55 : params.difficulty === 'Hard' ? 35 : 20;
      accountExp += Math.round(220 * diffCfg.rewardMult);
      enhancementStones +=
        params.difficulty === 'Nightmare' ? 5 : params.difficulty === 'Hard' ? 3 : 2;
      elementStoneCount +=
        params.difficulty === 'Nightmare' ? 8 : params.difficulty === 'Hard' ? 5 : 3;

      if (i === 0 || Math.random() < 0.65) {
        const pool: EquipmentRarity[] =
          params.difficulty === 'Nightmare'
            ? ['SSR', 'UR']
            : params.difficulty === 'Hard'
            ? ['SR', 'SSR', 'UR']
            : ['SR', 'SSR'];
        equipmentDrops.push(
          EquipmentManager.generateEquipmentItem(undefined, pickWeightedRarity(pool), setMap[params.element])
        );
      }
    }

    if (params.isFirstClearTier) {
      gems += params.difficulty === 'Nightmare' ? 140 : params.difficulty === 'Hard' ? 90 : 50;
      elementStoneCount += 4;
    }

    const summaryLinesThai: string[] = [
      `${count > 1 ? `กวาดล้าง x${count}: ` : ''}${def.nameThai} (${diffCfg.shortThai})`,
      `หินธาตุ${ELEMENT_INFO[params.element].nameThai} +${elementStoneCount} · หินตีบวก +${enhancementStones}`,
      `ทอง +${gold.toLocaleString()} · เพชร +${gems.toLocaleString()} · EXP +${accountExp.toLocaleString()}`,
    ];
    if (equipmentDrops.length > 0) {
      summaryLinesThai.push(
        `อุปกรณ์ 6 ช่อง: ${equipmentDrops
          .slice(0, 2)
          .map((e) => `[${e.rarity}] ${e.nameThai}`)
          .join(', ')}${equipmentDrops.length > 2 ? ` +${equipmentDrops.length - 2}` : ''}`
      );
    }

    return {
      gold,
      gems,
      accountExp,
      limitedTickets: 0,
      summonTickets: params.isFirstClearTier ? 1 : 0,
      enhancementStones,
      skillMaterials: enhancementStones,
      equipmentMaterials: count * (params.difficulty === 'Nightmare' ? 6 : params.difficulty === 'Hard' ? 4 : 2),
      elementalStones: { [params.element]: elementStoneCount },
      equipmentDrops,
      firstClearTriggered: params.isFirstClearTier,
      sweepCount: count > 1 ? count : undefined,
      summaryLinesThai,
    };
  },

  /** Compute rewards for clearing an Infinite Tower floor (1-30+ with milestone boss floors) */
  computeTowerVictory(floor: number): RewardBundle {
    const cfg = getTowerFloorConfig(floor);
    const gold = rollInt(cfg.rewardPreview.goldRange[0], cfg.rewardPreview.goldRange[1]);
    const gems = cfg.rewardPreview.gems ?? 30;
    const accountExp = cfg.rewardPreview.exp;
    const enhancementStones = cfg.rewardPreview.enhancementStones ?? 2;
    const equipmentMaterials = cfg.isBossFloor ? 6 : 3;
    const summonTickets = cfg.isBossFloor ? 1 : 0;
    const heroShards = cfg.isBossFloor ? 5 : 0;
    const limitedTickets = cfg.rewardPreview.limitedTickets ?? 0;
    const elDrop = cfg.rewardPreview.elementalStones;
    const elementalStones: Partial<Record<ElementType, number>> = elDrop
      ? { [elDrop.element]: elDrop.count }
      : {};

    const equipmentDrops: EquipmentData[] = [];
    if (cfg.isBossFloor || floor % 3 === 0 || Math.random() < 0.45) {
      const rarity = pickWeightedRarity(cfg.rewardPreview.equipmentRarityPool ?? ['SR', 'SSR']);
      equipmentDrops.push(EquipmentManager.generateEquipmentItem(undefined, rarity));
    }

    const summaryLinesThai: string[] = [
      `ผ่าน ${cfg.titleThai}`,
      `ทอง +${gold.toLocaleString()} · เพชร +${gems.toLocaleString()} · EXP +${accountExp.toLocaleString()}`,
      `ตำราสกิล +${enhancementStones} · แร่อุปกรณ์ +${equipmentMaterials}`,
    ];
    if (elDrop) {
      summaryLinesThai.push(`หินธาตุ${ELEMENT_INFO[elDrop.element].nameThai} +${elDrop.count}`);
    }
    if (summonTickets > 0) {
      summaryLinesThai.push(`โบนัสชั้นบอส: ตั๋วอัญเชิญ +${summonTickets} · เศษฮีโร่สากล +${heroShards}`);
    }
    if (limitedTickets > 0) {
      summaryLinesThai.push(`โบนัสชั้นบอส: ตั๋วอัญเชิญลิมิเต็ด +${limitedTickets}`);
    }
    if (equipmentDrops.length > 0) {
      summaryLinesThai.push(
        `อุปกรณ์ 6 ช่อง: ${equipmentDrops.map((e) => `[${e.rarity}] ${e.nameThai}`).join(', ')}`
      );
    }

    return {
      gold,
      gems,
      accountExp,
      limitedTickets,
      summonTickets,
      enhancementStones,
      skillMaterials: enhancementStones,
      equipmentMaterials,
      heroShards,
      elementalStones,
      equipmentDrops,
      summaryLinesThai,
    };
  },

  /**
   * Apply a RewardBundle atomically to PlayerProfile:
   * - Grants Gold, Gems, Limited Tickets, Enhancement Stones, Elemental Stones
   * - Applies Account EXP + Level-ups (+50 Gems per level gained)
   * - Auto-grants small Hero EXP / keeps equipped heroes consistent
   * - Appends 6-Slot Equipment drops to rpgEquipmentInventory
   * - Updates quest progress if requested
   */
  applyRewardsToProfile(
    prev: PlayerProfile,
    bundle: RewardBundle,
    opts?: {
      recordDungeonClear?: boolean;
      extraClearedStoryStageKey?: {
        chapter: number;
        stage: number;
        difficulty: DifficultyTier;
        starsEarned: 1 | 2 | 3;
      };
      clearedBossRaid?: { id: BossRaidId; difficulty: DifficultyTier };
      clearedElementDungeon?: { element: ElementType; difficulty: DifficultyTier };
    }
  ): {
    nextProfile: PlayerProfile;
    levelsGained: number;
    levelUpBonusGems: number;
    squadHeroSummary?: string;
  } {
    let nextLevel = prev.level;
    let nextExp = prev.exp + bundle.accountExp;
    let levelsGained = 0;
    while (nextExp >= getExpNeeded(nextLevel)) {
      nextExp -= getExpNeeded(nextLevel);
      nextLevel += 1;
      levelsGained += 1;
    }
    const levelUpBonusGems = levelsGained * 50;

    const nextElementalStones = { ...prev.elementalStones };
    for (const [el, count] of Object.entries(bundle.elementalStones) as [ElementType, number][]) {
      if (count > 0) {
        nextElementalStones[el] = (nextElementalStones[el] ?? 0) + count;
      }
    }

    const existingRpgEquip = Array.isArray(prev.rpgEquipmentInventory)
      ? prev.rpgEquipmentInventory
      : EquipmentManager.createStarterEquipment();
    const nextRpgEquip = [...existingRpgEquip, ...bundle.equipmentDrops];

    // Adventure Stars & First-Clear tracking
    let nextAdventureStars = prev.adventureStars ? { ...prev.adventureStars } : {};
    let nextAdventureFirstCleared = Array.isArray(prev.adventureFirstCleared)
      ? [...prev.adventureFirstCleared]
      : [];
    if (opts?.extraClearedStoryStageKey) {
      const { chapter, stage, difficulty, starsEarned } = opts.extraClearedStoryStageKey;
      const key = getAdventureStageKey(chapter, stage, difficulty);
      const prevStars = nextAdventureStars[key] ?? 0;
      if (starsEarned > prevStars) {
        nextAdventureStars[key] = starsEarned;
      }
      if (!nextAdventureFirstCleared.includes(key)) {
        nextAdventureFirstCleared.push(key);
      }
    }

    // Boss Raid best tier tracking
    const tierOrder: Record<DifficultyTier, number> = { Normal: 1, Hard: 2, Nightmare: 3 };
    const nextBossRaidBestTiers = prev.bossRaidBestTiers ? { ...prev.bossRaidBestTiers } : {};
    if (opts?.clearedBossRaid) {
      const { id, difficulty } = opts.clearedBossRaid;
      const curBest = nextBossRaidBestTiers[id];
      if (!curBest || tierOrder[difficulty] > tierOrder[curBest]) {
        nextBossRaidBestTiers[id] = difficulty;
      }
    }

    // Element Dungeon clear & best tier tracking
    const nextElementBestTiers = prev.elementDungeonBestTiers
      ? { ...prev.elementDungeonBestTiers }
      : {};
    const nextClearedElementDungeons = Array.isArray(prev.clearedElementDungeons)
      ? [...prev.clearedElementDungeons]
      : [];
    if (opts?.clearedElementDungeon) {
      const { element, difficulty } = opts.clearedElementDungeon;
      const key = `${element}:${difficulty}`;
      if (!nextClearedElementDungeons.includes(key)) {
        nextClearedElementDungeons.push(key);
      }
      const curBest = nextElementBestTiers[element];
      if (!curBest || tierOrder[difficulty] > tierOrder[curBest]) {
        nextElementBestTiers[element] = difficulty;
      }
    }

    const clearDelta = bundle.sweepCount ?? 1;
    const leadHeroId = prev.equippedSquad[0];
    const leadHero = leadHeroId ? HEROES[leadHeroId] : undefined;
    const squadHeroSummary = leadHero ? leadHero.nameThai : undefined;

    const gainedSkillMat = bundle.skillMaterials ?? bundle.enhancementStones;
    const nextSkillMat =
      Math.max(0, prev.skillMaterials ?? prev.enhancementStones ?? 0) + gainedSkillMat;

    const nextProfile: PlayerProfile = {
      ...prev,
      gold: prev.gold + bundle.gold,
      gems: prev.gems + bundle.gems + levelUpBonusGems,
      limitedTickets: (prev.limitedTickets ?? 0) + bundle.limitedTickets,
      summonTickets: (prev.summonTickets ?? 0) + (bundle.summonTickets ?? 0),
      enhancementStones: nextSkillMat,
      skillMaterials: nextSkillMat,
      equipmentMaterials: (prev.equipmentMaterials ?? 0) + (bundle.equipmentMaterials ?? 0),
      heroShards: (prev.heroShards ?? 0) + (bundle.heroShards ?? 0),
      elementalStones: nextElementalStones,
      level: nextLevel,
      exp: nextExp,
      rpgEquipmentInventory: nextRpgEquip,
      adventureStars: nextAdventureStars,
      adventureFirstCleared: nextAdventureFirstCleared,
      bossRaidBestTiers: nextBossRaidBestTiers,
      elementDungeonBestTiers: nextElementBestTiers,
      clearedElementDungeons: nextClearedElementDungeons,
      dungeonClearsCount: opts?.recordDungeonClear
        ? prev.dungeonClearsCount + clearDelta
        : prev.dungeonClearsCount,
      quests: prev.quests,
    };

    return {
      nextProfile,
      levelsGained,
      levelUpBonusGems,
      squadHeroSummary,
    };
  },
};

export { pickRandom };
