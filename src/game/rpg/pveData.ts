// Phase 4 PvE Content Data: Adventure Stages (Normal/Hard/Nightmare), 5 Boss Raids,
// 5 Element Dungeons, and Infinite Tower (Floors 1-30+) with Floor Modifiers.

import {
  ELEMENT_INFO,
  STORY_CHAPTERS,
  STORY_CHAPTER_COUNT,
  STORY_STAGES_PER_CHAPTER,
  type ElementType,
} from '../data';
import type {
  BossMechanicId,
  BossMechanicSpec,
  BossRaidDefinition,
  BossRaidId,
  DifficultyTier,
  ElementDungeonDefinition,
  EquipmentRarity,
  StageData,
  TowerFloorDefinition,
  TowerModifierId,
  TowerModifierSpec,
} from './types';

export interface DifficultyConfig {
  id: DifficultyTier;
  labelThai: string;
  shortThai: string;
  hpMult: number;
  atkMult: number;
  defMult: number;
  spdBonus: number;
  cpMult: number;
  rewardMult: number;
  accentHex: string;
}

export const DIFFICULTY_TIERS: DifficultyTier[] = ['Normal', 'Hard', 'Nightmare'];

export const DIFFICULTY_CONFIGS: Record<DifficultyTier, DifficultyConfig> = {
  Normal: {
    id: 'Normal',
    labelThai: 'ปกติ (Normal)',
    shortThai: 'ปกติ',
    hpMult: 1.0,
    atkMult: 1.0,
    defMult: 1.0,
    spdBonus: 0,
    cpMult: 1.0,
    rewardMult: 1.0,
    accentHex: '#34D399',
  },
  Hard: {
    id: 'Hard',
    labelThai: 'ยาก (Hard)',
    shortThai: 'ยาก',
    hpMult: 1.85,
    atkMult: 1.5,
    defMult: 1.35,
    spdBonus: 8,
    cpMult: 1.65,
    rewardMult: 1.65,
    accentHex: '#F59E0B',
  },
  Nightmare: {
    id: 'Nightmare',
    labelThai: 'ฝันร้าย (Nightmare)',
    shortThai: 'ฝันร้าย',
    hpMult: 3.1,
    atkMult: 2.15,
    defMult: 1.85,
    spdBonus: 18,
    cpMult: 2.8,
    rewardMult: 2.5,
    accentHex: '#F43F5E',
  },
};

export const BOSS_MECHANICS_CATALOG: Record<BossMechanicId, BossMechanicSpec> = {
  DRAGON_CHARGE_BREATH: {
    id: 'DRAGON_CHARGE_BREATH',
    nameThai: 'ชาร์จลมหายใจมังกร',
    summaryThai: 'ชาร์จพลังล่วงหน้า 1 เทิร์น แล้วปล่อยไฟ AoE + เผาไหม้ BURN รุนแรงทั้งทีม',
    counterTipThai: 'เตรียมโล่ SHIELD หรือเก็บฮีลไว้ใช้ในเทิร์นถัดไปทันทีที่ขึ้นเตือน',
    threshold: 1,
    accentHex: '#F97316',
  },
  GOLEM_STONE_ARMOR: {
    id: 'GOLEM_STONE_ARMOR',
    nameThai: 'เกราะศิลา (-65% DMG)',
    summaryThai: 'ลดดาเมจที่ได้รับ 65% ตลอดเวลา จนกว่าจะติดดีบัฟ DEF_DOWN (เกราะแตก +25% DMG)',
    counterTipThai: 'ใช้สกิลลดเกราะ DEF_DOWN เพื่อทำลายเกราะศิลา',
    threshold: 0.65,
    accentHex: '#D97706',
  },
  PHANTOM_EVASION: {
    id: 'PHANTOM_EVASION',
    nameThai: 'เงาหลบหลีก (หลบโจมตีเดี่ยว)',
    summaryThai: 'มีโอกาสหลบ 40% หรือลดดาเมจ 45% ต่อสกิลเป้าหมายเดี่ยว · แพ้ทางสกิล AoE และ SHOCK (+35% DMG)',
    counterTipThai: 'เน้นสกิลโจมตีหมู่ (ALL_ENEMIES) หรือแปะสถานะ SHOCK',
    threshold: 0.4,
    accentHex: '#A855F7',
  },
  ANCIENT_KING_PHASE_SHIFT: {
    id: 'ANCIENT_KING_PHASE_SHIFT',
    nameThai: 'ราชันย์คลั่ง (เปลี่ยนเฟส <50% HP)',
    summaryThai: 'เมื่อ HP ต่ำกว่า 50% ล้างดีบัฟทั้งหมด บัฟ ATK+SPD และปล่อยท่าหมู่มหาประลัย',
    counterTipThai: 'เร่งปิดฉากหรือเตรียมดีบัฟ/โล่ชุดใหม่หลังบอสเข้าเฟส 2',
    threshold: 0.5,
    accentHex: '#E879F9',
  },
  VOID_BEAST_CORRUPTION: {
    id: 'VOID_BEAST_CORRUPTION',
    nameThai: 'อสูรสุญญตา (สะสมดีบัฟ DoT)',
    summaryThai: 'โจมตีแปะ BURN, ATK_DOWN และ STUN ต่อเนื่อง กดดันแนวหน้าและจังหวะเทิร์น',
    counterTipThai: 'พกฮีลเลอร์/ตัวล้างดีบัฟ หรือเร่งเบิร์สดาเมจด้วยคริติคอล',
    threshold: 0.35,
    accentHex: '#EC4899',
  },
};

export const BOSS_RAID_LIST: BossRaidDefinition[] = [
  {
    id: 'Dragon',
    characterId: 'raid_boss_dragon',
    nameThai: 'มังกรเพลิงพิโรธ อิ๊กนิส',
    titleThai: 'จ้าวเวหาเพลิงนรก (Charge & Burn)',
    element: 'Fire',
    spriteRow: 14,
    attackType: 'Melee',
    projectileStyle: 'None',
    accentHex: '#F97316',
    secondaryHex: '#FACC15',
    mechanics: [BOSS_MECHANICS_CATALOG.DRAGON_CHARGE_BREATH],
    recommendedSetId: 'FurySet',
    baseRecommendedCP: 6200,
  },
  {
    id: 'Golem',
    characterId: 'raid_boss_golem',
    nameThai: 'โกเลมศิลาอมตะ ไททัน',
    titleThai: 'ปราการหินยักษ์ (Stone Armor)',
    element: 'Wind',
    spriteRow: 13,
    attackType: 'Melee',
    projectileStyle: 'None',
    accentHex: '#F59E0B',
    secondaryHex: '#34D399',
    mechanics: [BOSS_MECHANICS_CATALOG.GOLEM_STONE_ARMOR],
    recommendedSetId: 'VanguardSet',
    baseRecommendedCP: 7800,
  },
  {
    id: 'Phantom',
    characterId: 'raid_boss_phantom',
    nameThai: 'ภูตเงาลวงตา น็อกทิส',
    titleThai: 'จอมหลอกหลอนแห่งความมืด (Evasion)',
    element: 'Dark',
    spriteRow: 3,
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#A855F7',
    secondaryHex: '#38BDF8',
    mechanics: [BOSS_MECHANICS_CATALOG.PHANTOM_EVASION],
    recommendedSetId: 'StormSet',
    baseRecommendedCP: 9400,
  },
  {
    id: 'AncientKing',
    characterId: 'raid_boss_ancient_king',
    nameThai: 'ราชันย์โบราณ เซราฟิม',
    titleThai: 'ผู้พิพากษา 2 เฟส (Phase Shift <50% HP)',
    element: 'Light',
    spriteRow: 10,
    attackType: 'Ranged',
    projectileStyle: 'LightningBolt',
    accentHex: '#FACC15',
    secondaryHex: '#E879F9',
    mechanics: [BOSS_MECHANICS_CATALOG.ANCIENT_KING_PHASE_SHIFT],
    recommendedSetId: 'SwiftSet',
    baseRecommendedCP: 11500,
  },
  {
    id: 'VoidBeast',
    characterId: 'raid_boss_void_beast',
    nameThai: 'อสูรมิติสุญญตา ออบลิเวียน',
    titleThai: 'จ้าวคำสาปอเวจี (Stacking DoT & Stun)',
    element: 'Water',
    spriteRow: 7,
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#EC4899',
    secondaryHex: '#38BDF8',
    mechanics: [BOSS_MECHANICS_CATALOG.VOID_BEAST_CORRUPTION],
    recommendedSetId: 'StormSet',
    baseRecommendedCP: 13800,
  },
];

export const BOSS_RAID_BY_ID: Record<BossRaidId, BossRaidDefinition> = {
  Dragon: BOSS_RAID_LIST[0],
  Golem: BOSS_RAID_LIST[1],
  Phantom: BOSS_RAID_LIST[2],
  AncientKing: BOSS_RAID_LIST[3],
  VoidBeast: BOSS_RAID_LIST[4],
};

export function getBossRaidDefinition(id: BossRaidId): BossRaidDefinition {
  return BOSS_RAID_BY_ID[id] ?? BOSS_RAID_LIST[0];
}

export const ELEMENT_DUNGEON_ORDER: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

export const ELEMENT_DUNGEON_LIST: ElementDungeonDefinition[] = [
  {
    element: 'Fire',
    nameThai: 'วิหารอัคคีพิโรธ',
    subtitleThai: 'ฟาร์มหินธาตุไฟ · หินอัปสกิล · เซ็ต Fury',
    advantageTipThai: 'ธาตุน้ำชนะทางไฟ +30% DMG · ระวังการชาร์จพ่นไฟของบอส',
    bossNameThai: 'เจ้าแห่งเปลวเพลิง อิกนิส',
    bossSpriteRow: 14,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    accentHex: ELEMENT_INFO.Fire.colorHex,
    baseRecommendedCP: 5600,
    bossMechanics: [BOSS_MECHANICS_CATALOG.DRAGON_CHARGE_BREATH],
  },
  {
    element: 'Water',
    nameThai: 'มหาสมุทรอเวจี',
    subtitleThai: 'ฟาร์มหินธาตุน้ำ · หินอัปสกิล · เซ็ต Storm',
    advantageTipThai: 'ธาตุลมชนะทางน้ำ +30% DMG · ระวังดีบัฟคำสาปต่อเนื่อง',
    bossNameThai: 'ลิเวียธานแห่งห้วงลึก',
    bossSpriteRow: 7,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'EnergyOrb',
    accentHex: ELEMENT_INFO.Water.colorHex,
    baseRecommendedCP: 6200,
    bossMechanics: [BOSS_MECHANICS_CATALOG.VOID_BEAST_CORRUPTION],
  },
  {
    element: 'Wind',
    nameThai: 'หุบเขาวายุคลั่ง',
    subtitleThai: 'ฟาร์มหินธาตุลม · หินอัปสกิล · เซ็ต Swift',
    advantageTipThai: 'ธาตุไฟชนะทางลม +30% DMG · บอสมีเกราะศิลารอ DEF_DOWN',
    bossNameThai: 'พญาวายุศิลา การูด้า',
    bossSpriteRow: 13,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    accentHex: ELEMENT_INFO.Wind.colorHex,
    baseRecommendedCP: 6800,
    bossMechanics: [BOSS_MECHANICS_CATALOG.GOLEM_STONE_ARMOR],
  },
  {
    element: 'Light',
    nameThai: 'มหาวิหารแสงนิรันดร์',
    subtitleThai: 'ฟาร์มหินธาตุแสง · หินอีโวแสง · เซ็ต Vanguard',
    advantageTipThai: 'ธาตุมืดปะทะธาตุแสง +25% DMG · บอสเปลี่ยนเฟสเมื่อ HP < 50%',
    bossNameThai: 'อัครทูตสุริยันต์ มิคาเอล',
    bossSpriteRow: 10,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'LightningBolt',
    accentHex: ELEMENT_INFO.Light.colorHex,
    baseRecommendedCP: 8200,
    bossMechanics: [BOSS_MECHANICS_CATALOG.ANCIENT_KING_PHASE_SHIFT],
  },
  {
    element: 'Dark',
    nameThai: 'อาณาจักรเงามรณะ',
    subtitleThai: 'ฟาร์มหินธาตุมืด · หินอัปสกิล · เซ็ต Storm/Fury',
    advantageTipThai: 'ธาตุแสงปะทะธาตุมืด +25% DMG · ใช้สกิล AoE หรือ SHOCK ฝ่าเงาหลบหลีก',
    bossNameThai: 'จักรพรรดิเงา น็อกเทิร์น',
    bossSpriteRow: 3,
    attackType: 'Melee' as never,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    accentHex: ELEMENT_INFO.Dark.colorHex,
    baseRecommendedCP: 8800,
    bossMechanics: [BOSS_MECHANICS_CATALOG.PHANTOM_EVASION],
  },
].map((entry) => {
  const { attackType: _ignored, ...rest } = entry as ElementDungeonDefinition & {
    attackType?: unknown;
  };
  return rest;
});

export function getElementDungeonDefinition(element: ElementType): ElementDungeonDefinition {
  return (
    ELEMENT_DUNGEON_LIST.find((d) => d.element === element) ?? ELEMENT_DUNGEON_LIST[0]
  );
}

export const TOWER_MODIFIER_CATALOG: Record<TowerModifierId, TowerModifierSpec> = {
  ENEMY_SPD_UP: {
    id: 'ENEMY_SPD_UP',
    nameThai: 'กระแสลมศัตรู (ศัตรู SPD +25%)',
    descriptionThai: 'ศัตรูทุกตัวได้รับ SPD +25% ตั้งแต่เริ่มฉาก',
    accentHex: '#38BDF8',
  },
  BURN_DMG_PLUS_50: {
    id: 'BURN_DMG_PLUS_50',
    nameThai: 'เพลิงอเวจี (BURN +50% DMG)',
    descriptionThai: 'ความเสียหายจากสถานะ BURN ทั้งหมดแรงขึ้น +50%',
    accentHex: '#F97316',
  },
  BACK_ROW_ATK_PLUS_30: {
    id: 'BACK_ROW_ATK_PLUS_30',
    nameThai: 'ซุ่มยิงแถวหลัง (แถวหลัง ATK +30%)',
    descriptionThai: 'ยูนิตแถวหลังทั้งฝ่ายเราและศัตรูโจมตีแรงขึ้น +30%',
    accentHex: '#A855F7',
  },
  ENEMY_SHIELD_START: {
    id: 'ENEMY_SHIELD_START',
    nameThai: 'เกราะหอคอย (ศัตรูเริ่มด้วยโล่ 20%)',
    descriptionThai: 'ศัตรูทุกตัวเปิดฉากพร้อมเกราะ SHIELD 20% ของ Max HP',
    accentHex: '#60A5FA',
  },
  ATK_CRIT_FRENZY: {
    id: 'ATK_CRIT_FRENZY',
    nameThai: 'สนามรบคลั่ง (ATK & CRIT +20%)',
    descriptionThai: 'ทุกยูนิตในหอคอยได้รับ ATK +15% และ CRIT Rate +20%',
    accentHex: '#F43F5E',
  },
};

export const TOWER_MODIFIER_ROTATION: TowerModifierId[] = [
  'ENEMY_SPD_UP',
  'BURN_DMG_PLUS_50',
  'BACK_ROW_ATK_PLUS_30',
  'ENEMY_SHIELD_START',
  'ATK_CRIT_FRENZY',
];

export const TOWER_MAX_PREVIEW_FLOOR = 30;

export function getTowerFloorConfig(rawFloor: number): TowerFloorDefinition {
  const floor = Math.max(1, Math.floor(rawFloor) || 1);
  const isBossFloor = floor % 5 === 0;
  const bossIdx = Math.max(0, Math.floor(floor / 5) - 1) % BOSS_RAID_LIST.length;
  const bossDef = BOSS_RAID_LIST[bossIdx];
  const elements: ElementType[] = ['Wind', 'Fire', 'Water', 'Light', 'Dark'];
  const element = isBossFloor ? bossDef.element : elements[(floor - 1) % elements.length];

  const modifiers: TowerModifierSpec[] = [];
  if (floor >= 2) {
    const primaryModId = TOWER_MODIFIER_ROTATION[(floor - 2) % TOWER_MODIFIER_ROTATION.length];
    modifiers.push(TOWER_MODIFIER_CATALOG[primaryModId]);
  }
  if (floor >= 16) {
    const secondaryModId = TOWER_MODIFIER_ROTATION[(floor + 1) % TOWER_MODIFIER_ROTATION.length];
    if (!modifiers.some((m) => m.id === secondaryModId)) {
      modifiers.push(TOWER_MODIFIER_CATALOG[secondaryModId]);
    }
  }

  const recommendedCP = Math.round((1650 + floor * 720 + Math.pow(floor, 1.52) * 145) * (isBossFloor ? 1.15 : 1));
  const equipmentRarityPool: EquipmentRarity[] =
    floor >= 25
      ? ['SSR', 'UR']
      : floor >= 15
      ? ['SR', 'SSR', 'UR']
      : floor >= 6
      ? ['SR', 'SSR']
      : ['R', 'SR'];

  return {
    floor,
    isBossFloor,
    bossRaidId: isBossFloor ? bossDef.id : undefined,
    titleThai: isBossFloor
      ? `ชั้น ${floor} (บอส): ${bossDef.nameThai}`
      : `หอคอยชั้นที่ ${floor}`,
    element,
    recommendedCP,
    modifiers,
    rewardPreview: {
      goldRange: [550 + floor * 145, 800 + floor * 210],
      gems: isBossFloor ? 90 + Math.min(240, floor * 4) : 25 + Math.min(60, Math.floor(floor * 1.5)),
      exp: 180 + floor * 38,
      enhancementStones: isBossFloor ? 4 + Math.floor(floor / 5) : 1 + Math.floor(floor / 10),
      elementalStones: { element, count: isBossFloor ? 3 : 1 },
      equipmentRarityPool,
      limitedTickets: isBossFloor && floor % 10 === 0 ? 1 : 0,
    },
  };
}

export function getAdventureStageKey(
  chapter: number,
  stage: number,
  difficulty: DifficultyTier = 'Normal'
): string {
  const c = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  const s = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
  return `${c}-${s}:${difficulty}`;
}

export function getBossMechanicForChapter(chapter: number): BossMechanicSpec {
  const map: Record<number, BossMechanicId> = {
    1: 'GOLEM_STONE_ARMOR',
    2: 'DRAGON_CHARGE_BREATH',
    3: 'VOID_BEAST_CORRUPTION',
    4: 'PHANTOM_EVASION',
    5: 'ANCIENT_KING_PHASE_SHIFT',
    6: 'PHANTOM_EVASION',
    7: 'ANCIENT_KING_PHASE_SHIFT',
    8: 'VOID_BEAST_CORRUPTION',
    9: 'DRAGON_CHARGE_BREATH',
    10: 'ANCIENT_KING_PHASE_SHIFT',
  };
  return BOSS_MECHANICS_CATALOG[map[chapter] ?? 'DRAGON_CHARGE_BREATH'];
}

export function buildAdventureStageData(
  chapter: number,
  stage: number,
  difficulty: DifficultyTier = 'Normal'
): StageData {
  const c = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  const s = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
  const chDef = STORY_CHAPTERS[c - 1] ?? STORY_CHAPTERS[0];
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const stageIdx = (c - 1) * STORY_STAGES_PER_CHAPTER + s; // 1..60
  const isBossStage = s === STORY_STAGES_PER_CHAPTER;

  const baseCP = Math.round((900 + stageIdx * 360 + Math.pow(stageIdx, 1.48) * 58) * (isBossStage ? 1.15 : 1));
  const recommendedCP = Math.round(baseCP * diffCfg.cpMult);

  const turnLimit = isBossStage
    ? difficulty === 'Nightmare'
      ? 24
      : difficulty === 'Hard'
      ? 22
      : 20
    : difficulty === 'Nightmare'
    ? 18
    : 15;

  const secondaryElPool: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
  const altEl = secondaryElPool[(c + s) % secondaryElPool.length];
  const enemyElements: ElementType[] =
    altEl === chDef.element ? [chDef.element] : [chDef.element, altEl];

  const baseGems = isBossStage ? chDef.bossFirstClearGems : chDef.stageFirstClearGems;
  const firstClearGems = Math.round(
    baseGems * (difficulty === 'Nightmare' ? 1.9 : difficulty === 'Hard' ? 1.4 : 1.0)
  );
  const limitedTickets =
    isBossStage && (difficulty === 'Nightmare' || c % 2 === 0 || c === 10)
      ? difficulty === 'Nightmare'
        ? 2
        : 1
      : 0;

  const equipmentRarityPool: EquipmentRarity[] =
    difficulty === 'Nightmare' || c >= 8
      ? ['SR', 'SSR', 'UR']
      : difficulty === 'Hard' || c >= 5
      ? ['SR', 'SSR']
      : c >= 3
      ? ['R', 'SR', 'SSR']
      : ['R', 'SR'];

  const guaranteedEquipmentRarity: EquipmentRarity | undefined = isBossStage
    ? difficulty === 'Nightmare'
      ? 'UR'
      : difficulty === 'Hard' || c >= 6
      ? 'SSR'
      : 'SR'
    : undefined;

  const bossMechanics = isBossStage ? [getBossMechanicForChapter(c)] : [];

  return {
    stageKey: getAdventureStageKey(c, s, difficulty),
    chapter: c,
    stage: s,
    difficulty,
    titleThai: isBossStage
      ? `ด่าน ${c}-${s} (บอส): ${chDef.bossNameThai}`
      : `ด่าน ${c}-${s}: ${chDef.titleThai.replace(/^บทที่\s*\d+:\s*/, '')}`,
    isBossStage,
    bossNameThai: isBossStage ? chDef.bossNameThai : undefined,
    bossMechanics,
    recommendedCP,
    turnLimit,
    enemyElements,
    drops: {
      goldRange: [
        Math.round((280 + stageIdx * 55) * diffCfg.rewardMult),
        Math.round((420 + stageIdx * 80) * diffCfg.rewardMult),
      ],
      gems: Math.round((isBossStage ? 20 : 8) * (difficulty === 'Nightmare' ? 1.8 : difficulty === 'Hard' ? 1.35 : 1)),
      exp: Math.round((85 + stageIdx * 24) * diffCfg.rewardMult),
      enhancementStones: Math.max(
        1,
        Math.round((isBossStage ? 2 : 1) * (difficulty === 'Nightmare' ? 2 : difficulty === 'Hard' ? 1.5 : 1))
      ),
      elementalStones: {
        element: chDef.element,
        count: isBossStage ? (difficulty === 'Nightmare' ? 3 : 2) : 1,
      },
      equipmentRarityPool,
      limitedTickets: 0,
    },
    firstClearDrops: {
      gems: firstClearGems,
      limitedTickets,
      guaranteedEquipmentRarity,
    },
  };
}
