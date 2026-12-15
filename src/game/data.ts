// Exact TypeScript mirror of HeroConfig.lua, GearConfig.lua, and TeamOptimizer.lua
// Includes: 1.00% UR / 150 UR Pity, Hero Trait System, Auto-Salvage & 1★-6★ Star Limit-Break,
// Level Cap Breakthrough (20/40/60 -> 80) with Elemental Stones, and Elemental Raid Mode.

export type ElementType = 'Fire' | 'Water' | 'Wind' | 'Light' | 'Dark';
export type RarityType = 'R' | 'SR' | 'SSR' | 'UR' | 'SECRET';
export type AttackType = 'Melee' | 'Ranged';
export type ProjectileStyle = 'None' | 'Arrow' | 'Fireball' | 'WindBlade' | 'EnergyOrb' | 'LightningBolt';
export type UltimateVfxType =
  | 'FireDragonWave'
  | 'EmeraldSmashBurst'
  | 'ChidoriLightningBeam'
  | 'ShadowMonarchSlash'
  | 'ChainsawCrimsonBurst'
  | 'GodspeedLightningBeam'
  | 'StarburstSlashWave'
  | 'MegiddoWaterBeam'
  | 'AntiMagicSlash'
  | 'BloodSpearBurst'
  | 'GoldenKamehamehaBeam'
  | 'HollowPurpleSphere'
  | 'RedHawkFlameBurst'
  | 'EmeraldDragonTornado'
  | 'RengokuFlameDragon'
  | 'MalevolentShrineSlash'
  | 'AbsoluteGeassSigil'
  | 'CrescentLotusSwordDance';

import type { ItemSheetSliceKey } from './itemSheetTexture';

export type GearSlot = 'Weapon' | 'Armor' | 'Relic';
export type GearCategory = 'damage' | 'tank';
export type GearRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';
export type GearSetId =
  | 'NoviceTraveler'
  | 'VanguardIron'
  | 'ArcaneMystic'
  | 'SunfirePaladin'
  | 'ShadowMonarch'
  | 'CelestialArchangel';
export type GameMode = 'Endless' | 'InfiniteTower' | 'Campaign' | 'Dungeon' | 'ElementalRaid';
export type RaidDifficulty = 'Normal' | 'Hard' | 'Hell';
export type TraitRarity = 'Common' | 'Rare' | 'Epic' | 'Mythic';

export interface TraitDefinition {
  id: string;
  nameThai: string;
  rarity: TraitRarity;
  descThai: string;
  atkPct?: number;
  hpPct?: number;
  defPct?: number;
  spdPct?: number;
  allStatsPct?: number;
  critRateAdd?: number;
  critDmgAdd?: number;
  ultDmgPct?: number;
  energyRegenPct?: number;
}

export interface HeroDefinition {
  id: string;
  spriteRow: number; // Row 0-14 on the 15-Hero x 5-Frame Master Sprite Sheet
  nameThai: string;
  titleThai: string;
  rarity: RarityType;
  element: ElementType;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  roleThai: string;
  baseHP: number;
  baseATK: number;
  baseDEF: number;
  baseSPD: number;
  critRate: number;
  critDamage: number;
  ultimateNameThai: string;
  ultimateDescThai: string;
  ultimateMultiplier: number;
  ultimateTargetType: 'Single' | 'LinePierce' | 'AllEnemies' | 'TeamHealAndStrike';
  ultimateVfx: UltimateVfxType;
  accentHex: string;
  secondaryHex: string;
}

export interface OwnedHeroData {
  id: string;
  level: number;
  levelCap: 20 | 40 | 60 | 80;
  stars: number; // 0 to 5
  copies: number; // Legacy duplicate counter (kept for save migration)
  shards: number; // Hero Shards (ชิ้นส่วนฮีโร่: +10 per duplicate)
  traitId: string | null;
  equippedDamageId?: string | null; // Slot 1: ช่องอุปกรณ์ดาเมจ
  equippedTankId?: string | null; // Slot 2: ช่องอุปกรณ์แทงค์
}

export interface GearSetDefinition {
  id: GearSetId;
  nameThai: string;
  rarity: GearRarity;
  accentHex: string;
  hpPct: number;
  atkPct: number;
  defPct: number;
  critRateAdd: number;
  critDmgAdd: number;
  energyGainPct: number;
  bonusDescThai: string;
  passiveNameThai: string;
  passiveDescThai: string;
}

export interface GearTemplate {
  templateId: string;
  nameThai: string;
  descriptionThai: string;
  slot: GearSlot;
  category: GearCategory;
  rarity: GearRarity;
  setId: GearSetId;
  iconSlice: ItemSheetSliceKey;
  iconUrl: string;
  baseHP: number;
  hpPct: number;
  baseATK: number;
  atkPct: number;
  baseDEF: number;
  critRateAdd: number;
  critDmgAdd: number;
  skillDmgPct?: number;
  dmgReductionPct?: number;
  energyGainPct: number;
  spdPct: number;
}

export const ITEM_ICON_URLS = {
  hpPotion: '/assets/items/item_hp_potion.png',
  enhanceStone: '/assets/items/item_enhance_stone.png',
  traitToken: '/assets/items/item_trait_token.png',
  starFragment: '/assets/items/item_star_fragment.png',
  soulShard: '/assets/items/item_soul_shard.png',
  Fire: '/assets/items/stone_fire.png',
  Water: '/assets/items/stone_water.png',
  Wind: '/assets/items/stone_wind.png',
  Light: '/assets/items/stone_light.png',
  Dark: '/assets/items/stone_dark.png',
} as const;

export const UI_ICON_URLS = {
  battle: '/assets/ui/icon_battle.png',
  heroes: '/assets/ui/icon_heroes.png',
  bag: '/assets/ui/icon_bag.png',
  summon: '/assets/ui/icon_summon.png',
  stage: '/assets/ui/icon_stage.png',
  quest: '/assets/ui/icon_quest.png',
  login7: '/assets/ui/icon_login7.png',
  redeem: '/assets/ui/icon_redeem.png',
  rank: '/assets/ui/icon_rank.png',
  event: '/assets/ui/icon_event.png',
  gem: '/assets/ui/icon_gem.png',
  gold: '/assets/ui/icon_gold.png',
  audio: '/assets/ui/icon_audio.png',
} as const;

export const STAGE_BACKGROUNDS = {
  infiniteTower: '/assets/backgrounds/bg_infinite_tower.jpg',
  infiniteMeadow: '/assets/backgrounds/bg_infinite_meadow.jpg',
  bossByElement: {
    Fire: '/assets/backgrounds/bg_boss_fire.jpg',
    Water: '/assets/backgrounds/bg_boss_water.jpg',
    Light: '/assets/backgrounds/bg_boss_light.jpg',
    Dark: '/assets/backgrounds/bg_boss_dark.jpg',
    Wind: '/assets/backgrounds/bg_boss_wind.jpg',
  } as Record<ElementType, string>,
  defaultFallback: '/assets/backgrounds/bg_infinite_tower.jpg',
} as const;

export const ALL_STAGE_BACKGROUND_URLS: readonly string[] = [
  STAGE_BACKGROUNDS.infiniteTower,
  STAGE_BACKGROUNDS.infiniteMeadow,
  STAGE_BACKGROUNDS.bossByElement.Fire,
  STAGE_BACKGROUNDS.bossByElement.Water,
  STAGE_BACKGROUNDS.bossByElement.Light,
  STAGE_BACKGROUNDS.bossByElement.Dark,
  STAGE_BACKGROUNDS.bossByElement.Wind,
];

export interface StoryChapterDefinition {
  chapter: number; // 1..6
  titleThai: string;
  subtitleThai: string;
  element: ElementType;
  backdropUrl: string;
  isBrightBackdrop: boolean;
  bossNameThai: string;
  bossSpriteRow: number;
  bossAttackType: AttackType;
  bossProjectileStyle: ProjectileStyle;
  bossAccentHex: string;
  stageFirstClearGems: number;
  bossFirstClearGems: number;
}

export const STORY_CHAPTER_COUNT = 6;
export const STORY_STAGES_PER_CHAPTER = 6;

export const STORY_CHAPTERS: StoryChapterDefinition[] = [
  {
    chapter: 1,
    titleThai: 'บทที่ 1: ป่าเริ่มต้น',
    subtitleThai: 'ทุ่งหญ้าคริสตัลและเส้นทางนักผจญภัย',
    element: 'Wind',
    backdropUrl: STAGE_BACKGROUNDS.infiniteMeadow,
    isBrightBackdrop: true,
    bossNameThai: 'ราชาพายุมรกตผู้พิทักษ์ป่า',
    bossSpriteRow: 13,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    bossAccentHex: '#34D399',
    stageFirstClearGems: 40,
    bossFirstClearGems: 150,
  },
  {
    chapter: 2,
    titleThai: 'บทที่ 2: หุบเขาเพลิง',
    subtitleThai: 'ปล่องภูเขาไฟลาวาและเปลวอัคคีนิรันดร์',
    element: 'Fire',
    backdropUrl: STAGE_BACKGROUNDS.bossByElement.Fire,
    isBrightBackdrop: false,
    bossNameThai: 'มังกรเพลิงลาวาทมิฬ',
    bossSpriteRow: 14,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    bossAccentHex: '#F97316',
    stageFirstClearGems: 50,
    bossFirstClearGems: 200,
  },
  {
    chapter: 3,
    titleThai: 'บทที่ 3: วิหารใต้สมุทร',
    subtitleThai: 'โบราณสถานใต้มหาสมุทรและกระแสน้ำวน',
    element: 'Water',
    backdropUrl: STAGE_BACKGROUNDS.bossByElement.Water,
    isBrightBackdrop: false,
    bossNameThai: 'จ้าวสมุทรอเวจีต้องห้าม',
    bossSpriteRow: 7,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'EnergyOrb',
    bossAccentHex: '#38BDF8',
    stageFirstClearGems: 60,
    bossFirstClearGems: 250,
  },
  {
    chapter: 4,
    titleThai: 'บทที่ 4: ยอดเขาวายุ',
    subtitleThai: 'วิหารเหนือเมฆาและพายุคมมีดแห่งฟ้า',
    element: 'Wind',
    backdropUrl: STAGE_BACKGROUNDS.bossByElement.Wind,
    isBrightBackdrop: true,
    bossNameThai: 'พญาวายุคริสตัลสวรรค์',
    bossSpriteRow: 1,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    bossAccentHex: '#2DD4BF',
    stageFirstClearGems: 70,
    bossFirstClearGems: 300,
  },
  {
    chapter: 5,
    titleThai: 'บทที่ 5: วิหารแสงสวรรค์',
    subtitleThai: 'บัลลังก์ทองคำแห่งแสงสุริยันต์ศักดิ์สิทธิ์',
    element: 'Light',
    backdropUrl: STAGE_BACKGROUNDS.bossByElement.Light,
    isBrightBackdrop: true,
    bossNameThai: 'มหาเทพสุริยันต์ผู้พิพากษา',
    bossSpriteRow: 10,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'LightningBolt',
    bossAccentHex: '#FACC15',
    stageFirstClearGems: 80,
    bossFirstClearGems: 350,
  },
  {
    chapter: 6,
    titleThai: 'บทที่ 6: จักรวรรดิรัตติกาล',
    subtitleThai: 'ปราสาทจันทร์สีเลือดและอาณาจักรเงามืด',
    element: 'Dark',
    backdropUrl: STAGE_BACKGROUNDS.bossByElement.Dark,
    isBrightBackdrop: false,
    bossNameThai: 'จักรพรรดิเงาผู้กลืนราตรี',
    bossSpriteRow: 3,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    bossAccentHex: '#C084FC',
    stageFirstClearGems: 100,
    bossFirstClearGems: 500,
  },
];

export function getStoryChapter(chapter: number): StoryChapterDefinition {
  const clamped = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  return STORY_CHAPTERS[clamped - 1] ?? STORY_CHAPTERS[0];
}

export function getStoryStageId(chapter: number, stage: number): string {
  const c = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  const s = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
  return `${c}-${s}`;
}

export function getStoryStageIndex(chapter: number, stage: number): number {
  const c = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  const s = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
  return (c - 1) * STORY_STAGES_PER_CHAPTER + s; // 1..36
}

export function getNextStoryStage(
  chapter: number,
  stage: number
): { chapter: number; stage: number; isFinalCleared: boolean } {
  const c = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
  const s = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
  if (s < STORY_STAGES_PER_CHAPTER) {
    return { chapter: c, stage: s + 1, isFinalCleared: false };
  }
  if (c < STORY_CHAPTER_COUNT) {
    return { chapter: c + 1, stage: 1, isFinalCleared: false };
  }
  return { chapter: STORY_CHAPTER_COUNT, stage: STORY_STAGES_PER_CHAPTER, isFinalCleared: true };
}

export function isStoryStageUnlocked(
  chapter: number,
  stage: number,
  maxStoryChapter: number,
  maxStoryStage: number
): boolean {
  return getStoryStageIndex(chapter, stage) <= getStoryStageIndex(maxStoryChapter, maxStoryStage);
}

export function getStoryFirstClearGems(chapter: number, stage: number): number {
  const ch = getStoryChapter(chapter);
  return stage === STORY_STAGES_PER_CHAPTER ? ch.bossFirstClearGems : ch.stageFirstClearGems;
}

export function resolveStageBackground(params: {
  mode: GameMode;
  isBossWave: boolean;
  bossElement?: ElementType | null;
  storyChapter?: number;
}): { url: string; isBrightBackdrop: boolean } {
  const { mode, isBossWave, bossElement, storyChapter } = params;

  // 1. Original dark gothic moonlit castle exclusively for Infinite Tower (หอคอยไร้สิ้นสุด)
  if (mode === 'InfiniteTower') {
    return { url: STAGE_BACKGROUNDS.infiniteTower, isBrightBackdrop: false };
  }

  // 2. Story Campaign matches the active Chapter's themed pixel backdrop (Chapters 1..6)
  if (mode === 'Campaign') {
    const chDef = getStoryChapter(storyChapter ?? 1);
    return { url: chDef.backdropUrl, isBrightBackdrop: chDef.isBrightBackdrop };
  }

  // 3. Boss waves & Elemental Raid match active Boss's element (ไฟ, น้ำ, แสง, มืด, ลม)
  if ((mode === 'ElementalRaid' || isBossWave) && bossElement) {
    const url = STAGE_BACKGROUNDS.bossByElement[bossElement] ?? STAGE_BACKGROUNDS.defaultFallback;
    return {
      url,
      isBrightBackdrop: bossElement === 'Light' || bossElement === 'Wind',
    };
  }

  // 4. Bright vibrant sunlit fantasy meadow for Infinite / Endless Mode
  if (mode === 'Endless') {
    return { url: STAGE_BACKGROUNDS.infiniteMeadow, isBrightBackdrop: true };
  }

  // 5. Default fallback -> original dark moonlit castle
  return { url: STAGE_BACKGROUNDS.defaultFallback, isBrightBackdrop: false };
}

export interface GearInstance {
  uid: string;
  templateId: string;
  level: number; // 0..10 (+5 Limit Break gate)
  limitBroken: boolean;
  equippedHeroId: string | null;
}

export interface EffectiveHeroStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDamage: number;
  ultDmgBonus: number;
  ultStarMultiplier: number;
  dmgReductionPct: number;
  energyRegenMult: number;
  combatPower: number;
  activeSetId: GearSetId | null;
}

export type ElementalStoneBag = Record<ElementType, number>;

export type QuestCategory = 'daily' | 'weekly';
export type QuestMetricKey =
  | 'enemiesKilled'
  | 'wavesCleared'
  | 'anyUpgrades'
  | 'summons'
  | 'bossesKilled'
  | 'heroUpgrades';

export interface QuestDefinition {
  id: string;
  category: QuestCategory;
  titleThai: string;
  metric: QuestMetricKey;
  target: number;
  rewardGems?: number;
  rewardGold?: number;
}

export interface QuestProgressState {
  dailyDateKey: string; // Local YYYY-MM-DD (resets at 00:00)
  weeklyWeekKey: string; // Local ISO week YYYY-Www (resets Monday 00:00)
  dailyProgress: Partial<Record<QuestMetricKey, number>>;
  weeklyProgress: Partial<Record<QuestMetricKey, number>>;
  dailyClaimedIds: string[];
  weeklyClaimedIds: string[];
}

export interface RedeemCodeDefinition {
  code: string;
  titleThai: string;
  gems: number;
  gold: number;
}

export interface LoginRewardDefinition {
  day: number; // 1..7
  type: 'gems' | 'gold' | 'ssr_hero';
  amount: number;
  labelThai: string;
  sublabelThai?: string;
}

export interface PlayerProfile {
  gems: number;
  gold: number;
  level: number;
  exp: number;
  pityCount: number; // 50-pull SSR pity
  urPityCount: number; // 150-pull hard UR pity
  totalPulls: number;
  highestWave: number;
  towerFloor: number; // Infinite Tower (หอคอยไร้สิ้นสุด) current/highest floor
  campaignStage: number;
  maxStoryChapter: number; // 1..6 highest unlocked Story chapter
  maxStoryStage: number; // 1..6 highest unlocked sub-stage in maxStoryChapter
  clearedStoryStages: string[]; // e.g. ["1-1", "1-2", ..., "6-6"] for first-clear Gem tracking
  enhancementStones: number; // หินตีบวกพื้นฐาน
  traitTokens: number; // หินสุ่มนิสัย
  soulShards: number; // เศษวิญญาณ
  starFragments: number; // เศษดาว
  elementalStones: ElementalStoneBag; // หินธาตุ 5 ธาตุ
  ownedHeroes: Record<string, OwnedHeroData>;
  gearInventory: GearInstance[];
  equippedSquad: string[];
  quests: QuestProgressState;
  redeemedCodes: string[];
  loginDayCount: number; // 0..7 claimed days
  lastLoginClaimDate: string | null; // Local YYYY-MM-DD
  eventLelouchClaimed: boolean; // Free Special Event SECRET hero claim flag
  settings: {
    speed: 1 | 2 | 3;
    autoBattle: boolean;
    autoSalvageRSR: boolean; // ย่อยตัวซ้ำ R/SR อัตโนมัติ
  };
}

export const UR_PITY_THRESHOLD = 150;
export const SSR_PITY_THRESHOLD = 50;
export const MAX_HERO_STARS = 5;
export const HERO_DUPLICATE_SHARDS = 10;
export const HERO_STAR_BOOST_PER_LEVEL = 0.15; // +15% HP, ATK, DEF & Ultimate multiplier per star

export const RARITY_ORDER: Record<RarityType, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4,
  SECRET: 5,
};

export const LIMITED_UR_HERO_IDS: string[] = [
  'LinYuexin',
  'CurseKingSukuna',
  'ShadowMonarch',
  'SlimeMonarch',
  'BlindfoldedSorcerer',
  'GodspeedAssassin',
  'ShadowAvenger',
];

export const GACHA_BANNER_RATES = {
  standard: {
    R: 62,
    SR: 25,
    SSR: 10,
    UR: 3,
  },
  limited: {
    R: 60,
    SR: 25,
    SSR: 11.5,
    UR: 3.5,
    featuredUrShare: 0.75, // 75% chance for Featured Rate-Up UR when pulling UR
  },
} as const;

export const RARITY_INFO: Record<
  RarityType,
  {
    label: string;
    nameThai: string;
    colorHex: string;
    secondaryHex: string;
    borderClass: string;
    textClass: string;
    baseStars: number;
    levelGrowth: number;
    gachaRate: number;
    skillMultiplier: number;
    defIgnore: number;
    readyLabelThai: string;
    skillCategoryThai: string;
    fragmentScale: number;
    salvageSoulShards: number;
    salvageStarFragments: number;
  }
> = {
  R: {
    label: 'R',
    nameThai: 'ระดับ R',
    colorHex: '#94A3B8',
    secondaryHex: '#CBD5E1',
    borderClass: 'border-slate-400/65',
    textClass: 'text-slate-300',
    baseStars: 1,
    levelGrowth: 0.07,
    gachaRate: 62,
    skillMultiplier: 1.6,
    defIgnore: 0,
    readyLabelThai: 'สกิลพร้อม',
    skillCategoryThai: 'สกิลพื้นฐาน',
    fragmentScale: 1.0,
    salvageSoulShards: 15,
    salvageStarFragments: 12,
  },
  SR: {
    label: 'SR',
    nameThai: 'ระดับ SR',
    colorHex: '#10B981',
    secondaryHex: '#38BDF8',
    borderClass: 'border-emerald-400/70',
    textClass: 'text-emerald-300',
    baseStars: 1,
    levelGrowth: 0.085,
    gachaRate: 25,
    skillMultiplier: 2.1,
    defIgnore: 0,
    readyLabelThai: 'สกิลพร้อม',
    skillCategoryThai: 'สกิลใช้งาน',
    fragmentScale: 1.25,
    salvageSoulShards: 35,
    salvageStarFragments: 28,
  },
  SSR: {
    label: 'SSR',
    nameThai: 'ระดับ SSR',
    colorHex: '#F59E0B',
    secondaryHex: '#FDE047',
    borderClass: 'border-amber-400/80',
    textClass: 'text-amber-300',
    baseStars: 1,
    levelGrowth: 0.105,
    gachaRate: 10,
    skillMultiplier: 2.8,
    defIgnore: 0,
    readyLabelThai: 'สกิลพร้อม',
    skillCategoryThai: 'สกิลทะลวง',
    fragmentScale: 1.6,
    salvageSoulShards: 80,
    salvageStarFragments: 65,
  },
  UR: {
    label: 'UR',
    nameThai: 'ระดับ UR',
    colorHex: '#F43F5E',
    secondaryHex: '#A855F7',
    borderClass: 'border-fuchsia-400/90',
    textClass: 'text-fuchsia-300',
    baseStars: 1,
    levelGrowth: 0.14,
    gachaRate: 3,
    skillMultiplier: 5.5,
    defIgnore: 0.25,
    readyLabelThai: 'อัลติเมทพร้อม',
    skillCategoryThai: 'ท่าอัลติเมท',
    fragmentScale: 2.0,
    salvageSoulShards: 180,
    salvageStarFragments: 140,
  },
  SECRET: {
    label: 'SECRET',
    nameThai: 'ระดับ SECRET',
    colorHex: '#F43F5E',
    secondaryHex: '#C084FC',
    borderClass: 'border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.48)]',
    textClass: 'text-rose-300',
    baseStars: 1,
    levelGrowth: 0.16,
    gachaRate: 0,
    skillMultiplier: 6.5,
    defIgnore: 0.35,
    readyLabelThai: 'กีอัสพร้อม!',
    skillCategoryThai: 'ท่าอัลติเมทลับ',
    fragmentScale: 2.5,
    salvageSoulShards: 320,
    salvageStarFragments: 260,
  },
};

export const ELEMENT_ICON_URLS: Record<ElementType, string> = {
  Fire: '/assets/elements/element_fire.png',
  Water: '/assets/elements/element_water.png',
  Wind: '/assets/elements/element_wind.png',
  Light: '/assets/elements/element_light.png',
  Dark: '/assets/elements/element_dark.png',
};

export const ELEMENT_INFO: Record<
  ElementType,
  {
    nameThai: string;
    stoneNameThai: string;
    symbol: string;
    iconUrl: string;
    colorHex: string;
    textClass: string;
  }
> = {
  Fire: {
    nameThai: 'ไฟ',
    stoneNameThai: 'หินธาตุไฟ',
    symbol: '🔥',
    iconUrl: ELEMENT_ICON_URLS.Fire,
    colorHex: '#EF4444',
    textClass: 'text-red-400',
  },
  Water: {
    nameThai: 'น้ำ',
    stoneNameThai: 'หินธาตุน้ำ',
    symbol: '💧',
    iconUrl: ELEMENT_ICON_URLS.Water,
    colorHex: '#38BDF8',
    textClass: 'text-sky-400',
  },
  Wind: {
    nameThai: 'ลม',
    stoneNameThai: 'หินธาตุลม',
    symbol: '🌪',
    iconUrl: ELEMENT_ICON_URLS.Wind,
    colorHex: '#34D399',
    textClass: 'text-emerald-400',
  },
  Light: {
    nameThai: 'แสง',
    stoneNameThai: 'หินธาตุแสง',
    symbol: '✦',
    iconUrl: ELEMENT_ICON_URLS.Light,
    colorHex: '#FACC15',
    textClass: 'text-yellow-300',
  },
  Dark: {
    nameThai: 'มืด',
    stoneNameThai: 'หินธาตุมืด',
    symbol: '☾',
    iconUrl: ELEMENT_ICON_URLS.Dark,
    colorHex: '#C084FC',
    textClass: 'text-purple-300',
  },
};

// ==================== TRAIT / PERSONALITY SYSTEM (ระบบนิสัยตัวละคร) ====================
export const TRAIT_RARITY_INFO: Record<
  TraitRarity,
  { nameThai: string; ratePct: number; colorHex: string; textClass: string; borderClass: string }
> = {
  Common: {
    nameThai: 'ธรรมดา',
    ratePct: 60,
    colorHex: '#94A3B8',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-500/60',
  },
  Rare: {
    nameThai: 'หายาก',
    ratePct: 25,
    colorHex: '#38BDF8',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/70',
  },
  Epic: {
    nameThai: 'มหากาพย์',
    ratePct: 12,
    colorHex: '#C084FC',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-400/80',
  },
  Mythic: {
    nameThai: 'ตำนานเทพ',
    ratePct: 3,
    colorHex: '#F59E0B',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400',
  },
};

export const TRAITS: Record<string, TraitDefinition> = {
  // Common (60%)
  strong: {
    id: 'strong',
    nameThai: 'แข็งแกร่ง',
    rarity: 'Common',
    descThai: '+8% ATK',
    atkPct: 0.08,
  },
  tough: {
    id: 'tough',
    nameThai: 'อึดถึก',
    rarity: 'Common',
    descThai: '+10% HP',
    hpPct: 0.1,
  },
  swift: {
    id: 'swift',
    nameThai: 'ว่องไว',
    rarity: 'Common',
    descThai: '+8% SPD',
    spdPct: 0.08,
  },
  // Rare (25%)
  berserk: {
    id: 'berserk',
    nameThai: 'บ้าคลั่ง',
    rarity: 'Rare',
    descThai: '+15% ATK, -5% DEF',
    atkPct: 0.15,
    defPct: -0.05,
  },
  precise: {
    id: 'precise',
    nameThai: 'แม่นยำ',
    rarity: 'Rare',
    descThai: '+12% CRIT Rate',
    critRateAdd: 0.12,
  },
  iron_fortress: {
    id: 'iron_fortress',
    nameThai: 'ปราการเหล็ก',
    rarity: 'Rare',
    descThai: '+18% DEF',
    defPct: 0.18,
  },
  // Epic (12%)
  destroyer: {
    id: 'destroyer',
    nameThai: 'จอมทำลายล้าง',
    rarity: 'Epic',
    descThai: '+22% ATK, +15% CRIT DMG',
    atkPct: 0.22,
    critDmgAdd: 0.15,
  },
  arcane_emperor: {
    id: 'arcane_emperor',
    nameThai: 'จักรพรรดิเวทย์',
    rarity: 'Epic',
    descThai: '+20% Ultimate DMG & +15% Energy Regen',
    ultDmgPct: 0.2,
    energyRegenPct: 0.15,
  },
  // Mythic (3%)
  undefeated_king: {
    id: 'undefeated_king',
    nameThai: 'ราชันย์ไร้พ่าย',
    rarity: 'Mythic',
    descThai: '+30% All Stats',
    allStatsPct: 0.3,
  },
  god_of_war: {
    id: 'god_of_war',
    nameThai: 'เทพเจ้าแห่งสงคราม',
    rarity: 'Mythic',
    descThai: '+40% ATK & +25% CRIT DMG',
    atkPct: 0.4,
    critDmgAdd: 0.25,
  },
};

export const TRAIT_LIST: TraitDefinition[] = Object.values(TRAITS);

export function rollRandomTrait(): TraitDefinition {
  const roll = Math.random() * 100;
  let rarity: TraitRarity = 'Common';
  if (roll < 3) rarity = 'Mythic';
  else if (roll < 15) rarity = 'Epic';
  else if (roll < 40) rarity = 'Rare';
  else rarity = 'Common';

  const pool = TRAIT_LIST.filter((t) => t.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? TRAITS.strong;
}

// ==================== STAR UPGRADE PROGRESSION (0★ -> 5★) ====================
export interface StarUpgradeRequirement {
  nextStar: number;
  shardsNeeded: number;
  goldCost: number;
}

const STAR_UPGRADE_TABLE: Record<number, { shards: number; gold: number }> = {
  1: { shards: 10, gold: 500 },
  2: { shards: 20, gold: 1500 },
  3: { shards: 30, gold: 3500 },
  4: { shards: 40, gold: 7000 },
  5: { shards: 50, gold: 12000 },
};

export function getStarUpgradeRequirement(
  currentStars: number,
  _rarity?: RarityType
): StarUpgradeRequirement | null {
  if (currentStars >= MAX_HERO_STARS) return null;
  const nextStar = Math.max(1, Math.floor(currentStars) + 1);
  const row = STAR_UPGRADE_TABLE[nextStar];
  if (!row) return null;
  return {
    nextStar,
    shardsNeeded: row.shards,
    goldCost: row.gold,
  };
}

// ==================== LEVEL UP & LEVEL CAP BREAKTHROUGH (20 / 40 / 60 -> 80) ====================
export interface BreakthroughRequirement {
  fromCap: 20 | 40 | 60;
  toCap: 40 | 60 | 80;
  goldCost: number;
  stonesCost: number;
  element: ElementType;
  stoneNameThai: string;
}

export function getHeroLevelUpGoldCost(level: number): number {
  return Math.floor(85 * Math.pow(Math.max(1, level), 1.25));
}

export function getBreakthroughRequirement(
  currentCap: 20 | 40 | 60 | 80,
  element: ElementType
): BreakthroughRequirement | null {
  const stoneNameThai = ELEMENT_INFO[element].stoneNameThai;
  if (currentCap === 20) {
    return { fromCap: 20, toCap: 40, goldCost: 2000, stonesCost: 10, element, stoneNameThai };
  }
  if (currentCap === 40) {
    return { fromCap: 40, toCap: 60, goldCost: 6000, stonesCost: 25, element, stoneNameThai };
  }
  if (currentCap === 60) {
    return { fromCap: 60, toCap: 80, goldCost: 15000, stonesCost: 50, element, stoneNameThai };
  }
  return null;
}

// ==================== ELEMENTAL RAID MODE (บอสเรดธาตุ 5 ธาตุ + ระบบเวฟสเกลลิ่ง) ====================
export interface ElementalRaidBossSkillInfo {
  nameThai: string;
  descThai: string;
}

export interface ElementalRaidBossDef {
  element: ElementType;
  spriteRow: number;
  bossAssetId: string;
  raidNameThai: string;
  bossNameThai: string;
  bossTitleThai: string;
  counterElement: ElementType;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
  secondaryHex: string;
  baseHP: number;
  baseATK: number;
  baseDEF: number;
  baseSPD: number;
  skill1: ElementalRaidBossSkillInfo;
  skill2: ElementalRaidBossSkillInfo;
  skill3: ElementalRaidBossSkillInfo;
  descThai: string;
}

export const ELEMENTAL_RAID_BOSSES: Record<ElementType, ElementalRaidBossDef> = {
  Fire: {
    element: 'Fire',
    spriteRow: 14,
    bossAssetId: 'rbxassetid://BOSS_FIRE_ID',
    raidNameThai: 'บอสไฟ · ปราการภูเขาไฟอเวจี',
    bossNameThai: 'จักรพรรดิมังกรเพลิง',
    bossTitleThai: 'ราชาออบซิเดียนดาบแมกมาคู่',
    counterElement: 'Water',
    attackType: 'Melee',
    projectileStyle: 'None',
    accentHex: '#F97316',
    secondaryHex: '#FDE047',
    baseHP: 4200,
    baseATK: 138,
    baseDEF: 58,
    baseSPD: 96,
    skill1: {
      nameThai: 'ดาบคู่แมกมาทะลวง',
      descThai: 'พุ่งฟันแนวหน้าด้วยดาบเพลิงคู่สร้างความเสียหายธาตุไฟ',
    },
    skill2: {
      nameThai: 'พายุอุกกาบาตเผาผลาญ',
      descThai: 'เรียกอุกกาบาต 3 ลูกถล่มทีมและติดสถานะเผาไหม้ 3 วินาที',
    },
    skill3: {
      nameThai: 'มังกรเพลิงคำรามล้างผลาญ',
      descThai: 'ปลดปล่อยคลื่นมังกรเพลิงยักษ์และวงแหวนแมกมาล้างทั้งสนาม',
    },
    descThai: 'ดรอปหินธาตุไฟและหินสุ่มนิสัย แนะนำใช้ฮีโร่ธาตุน้ำ (+30% ดาเมจ)',
  },
  Water: {
    element: 'Water',
    spriteRow: 7,
    bossAssetId: 'rbxassetid://BOSS_WATER_ID',
    raidNameThai: 'บอสน้ำ · มหาสมุทรต้องสาป',
    bossNameThai: 'ราชันย์สมุทรเลเวียธาน',
    bossTitleThai: 'ผู้พิทักษ์ตรีศูลวารีหุ้มเกราะทอง',
    counterElement: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'EnergyOrb',
    accentHex: '#38BDF8',
    secondaryHex: '#67E8F9',
    baseHP: 4600,
    baseATK: 130,
    baseDEF: 64,
    baseSPD: 92,
    skill1: {
      nameThai: 'ตรีศูลกระแสน้ำเชี่ยว',
      descThai: 'พุ่งแทงแนวหน้าด้วยคลื่นน้ำแรงดันสูง',
    },
    skill2: {
      nameThai: 'คุกวังวนน้ำลึก',
      descThai: 'สร้างวังวนน้ำหมุนใต้เท้าแนวหน้า ลดความเร็วโจมตี -25% นาน 3.5 วินาที',
    },
    skill3: {
      nameThai: 'คลื่นยักษ์สึนามิถล่มสวรรค์',
      descThai: 'ซัดคลื่นสึนามิยักษ์ถล่มฮีโร่ทุกตัวทั่วสนามรบ',
    },
    descThai: 'ดรอปหินธาตุน้ำและหินสุ่มนิสัย แนะนำใช้ฮีโร่ธาตุลม (+30% ดาเมจ)',
  },
  Wind: {
    element: 'Wind',
    spriteRow: 13,
    bossAssetId: 'rbxassetid://BOSS_WIND_ID',
    raidNameThai: 'บอสลม · วิหารพายุสลาตัน',
    bossNameThai: 'ราชันย์ครุฑวายุ',
    bossTitleThai: 'จ้าวเวหาเคียวมรกตคู่',
    counterElement: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'WindBlade',
    accentHex: '#34D399',
    secondaryHex: '#A7F3D0',
    baseHP: 3900,
    baseATK: 144,
    baseDEF: 52,
    baseSPD: 108,
    skill1: {
      nameThai: 'เคียวมรกตตัดวายุ',
      descThai: 'พุ่งเฉือนด้วยความเร็วสูงใส่แนวหน้าอย่างต่อเนื่อง',
    },
    skill2: {
      nameThai: 'กรงเล็บพายุหมุน',
      descThai: 'ปล่อยพายุหมุนคู่ใส่แนวหลัง ติดสถานะตาบอด (-25% แม่นยำ) 3 วินาที',
    },
    skill3: {
      nameThai: 'มหาพายุเฮอริเคนสลาตัน',
      descThai: 'เรียกพายุเฮอริเคนมรกตคู่ถล่มเฉือนฮีโร่ทั้งทีมหลายจังหวะ',
    },
    descThai: 'ดรอปหินธาตุลมและหินสุ่มนิสัย แนะนำใช้ฮีโร่ธาตุไฟ (+30% ดาเมจ)',
  },
  Light: {
    element: 'Light',
    spriteRow: 10,
    bossAssetId: 'rbxassetid://BOSS_LIGHT_ID',
    raidNameThai: 'บอสแสง · บัลลังก์เทวทูตสุริยัน',
    bossNameThai: 'อัครเทวทูตแห่งแสง',
    bossTitleThai: 'หกปีกศักดิ์สิทธิ์ผู้ถือหอกทองคำ',
    counterElement: 'Dark',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#FACC15',
    secondaryHex: '#FEF08A',
    baseHP: 4500,
    baseATK: 136,
    baseDEF: 66,
    baseSPD: 98,
    skill1: {
      nameThai: 'หอกแสงพิพากษา',
      descThai: 'ยิงลำแสงศักดิ์สิทธิ์จากหอกทองเจาะทะลวงแนวหน้า',
    },
    skill2: {
      nameThai: 'วงแหวนผนึกศักดิ์สิทธิ์',
      descThai: 'ผนึกฮีโร่ ATK สูงสุด (ใบ้ 2.5 วิ) และกางโล่แสง 15% Max HP',
    },
    skill3: {
      nameThai: 'ลำแสงสวรรค์ชำระบาป',
      descThai: 'ยิงลำแสงสีทองมหึมาผ่าทั้งหน้าจอชำระล้างฮีโร่ทุกตัว',
    },
    descThai: 'ดรอปหินธาตุแสงและหินสุ่มนิสัย แนะนำใช้ฮีโร่ธาตุมืด (+25% ดาเมจ)',
  },
  Dark: {
    element: 'Dark',
    spriteRow: 3,
    bossAssetId: 'rbxassetid://BOSS_DARK_ID',
    raidNameThai: 'บอสมืด · ห้วงมิติสุริยคราส',
    bossNameThai: 'จักรพรรดิปีศาจสุริยคราส',
    bossTitleThai: 'จอมมารวงแหวนหลุมดำแห่งอเวจี',
    counterElement: 'Light',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#C084FC',
    secondaryHex: '#F43F5E',
    baseHP: 4400,
    baseATK: 148,
    baseDEF: 60,
    baseSPD: 100,
    skill1: {
      nameThai: 'หนามเงาอเวจี',
      descThai: 'ซัดคลื่นเงาทมิฬจากห้วงมิติใส่แนวหน้าของทีม',
    },
    skill2: {
      nameThai: 'คำสาปสุริยคราส',
      descThai: 'แผ่หมอกทมิฬติดสถานะเกราะแตก (-30% DEF) และตัดฮีล (-50%) 4 วิ',
    },
    skill3: {
      nameThai: 'หลุมดำมิติล่มสลาย',
      descThai: 'ขยายหลุมดำกลืนกินสนามรบและระเบิดหนามเงาใต้เท้าฮีโร่ทั้งทีม',
    },
    descThai: 'ดรอปหินธาตุมืดและหินสุ่มนิสัย แนะนำใช้ฮีโร่ธาตุแสง (+25% ดาเมจ)',
  },
};

export interface RaidBossScaledStats {
  wave: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  enrageTier: number;
  enrageSpdMult: number;
  recommendedCP: number;
}

export function getRaidBossScaledStats(element: ElementType, wave: number): RaidBossScaledStats {
  const W = Math.max(1, Math.floor(wave));
  const boss = ELEMENTAL_RAID_BOSSES[element];
  const hp = Math.floor(boss.baseHP * (1 + (W - 1) * 0.45) * Math.pow(1.08, W - 1));
  const atk = Math.floor(boss.baseATK * (1 + (W - 1) * 0.25));
  const def = Math.floor(boss.baseDEF * (1 + (W - 1) * 0.2));
  const enrageTier = Math.floor(W / 5);
  const enrageSpdMult = 1 + enrageTier * 0.1;
  const spd = Math.floor(boss.baseSPD * enrageSpdMult);
  const recommendedCP = Math.floor((hp * 0.24 + atk * 10 + def * 6) * 0.85);
  return { wave: W, hp, atk, def, spd, enrageTier, enrageSpdMult, recommendedCP };
}

export interface RaidBossWaveLoot {
  wave: number;
  element: ElementType;
  stones: number;
  gems: number;
  gold: number;
  traitTokens: number;
  starFragments: number;
  relicDropChance: number; // 0.15 .. 0.85
}

export function getRaidBossWaveLoot(element: ElementType, wave: number): RaidBossWaveLoot {
  const W = Math.max(1, Math.floor(wave));
  return {
    wave: W,
    element,
    stones: Math.floor(3 + W * 1.8),
    gems: Math.floor(40 + W * 15),
    gold: Math.floor(500 + W * 250),
    traitTokens: 1 + Math.floor(W / 3),
    starFragments: 2 + Math.floor(W / 2),
    relicDropChance: Math.min(0.85, 0.15 + W * 0.03),
  };
}

export function rollRaidBossRelicDrop(_wave: number): string | null {
  // Equipment drops are exclusive to Infinite Tower (หอคอยไร้สิ้นสุด)
  return null;
}

export const RAID_WAVE_TIERS: number[] = [1, 5, 10, 20, 50];

export const RAID_DIFFICULTY_INFO: Record<
  RaidDifficulty,
  {
    id: RaidDifficulty;
    nameThai: string;
    hpMult: number;
    atkMult: number;
    stonesMin: number;
    stonesMax: number;
    traitTokens: number;
    goldReward: number;
    gemReward: number;
    recommendedCP: number;
    textClass: string;
  }
> = {
  Normal: {
    id: 'Normal',
    nameThai: 'ธรรมดา (Normal)',
    hpMult: 1.4,
    atkMult: 1.1,
    stonesMin: 5,
    stonesMax: 8,
    traitTokens: 1,
    goldReward: 650,
    gemReward: 25,
    recommendedCP: 4000,
    textClass: 'text-emerald-300',
  },
  Hard: {
    id: 'Hard',
    nameThai: 'ยาก (Hard)',
    hpMult: 3.0,
    atkMult: 1.85,
    stonesMin: 12,
    stonesMax: 16,
    traitTokens: 2,
    goldReward: 1600,
    gemReward: 45,
    recommendedCP: 9500,
    textClass: 'text-amber-300',
  },
  Hell: {
    id: 'Hell',
    nameThai: 'นรก (Hell)',
    hpMult: 6.2,
    atkMult: 2.8,
    stonesMin: 24,
    stonesMax: 32,
    traitTokens: 4,
    goldReward: 3800,
    gemReward: 80,
    recommendedCP: 20000,
    textClass: 'text-rose-400',
  },
};


export const GEAR_SLOTS: GearSlot[] = ['Weapon', 'Armor', 'Relic'];
export const GEAR_CATEGORIES: GearCategory[] = ['damage', 'tank'];

export const GEAR_CATEGORY_INFO: Record<
  GearCategory,
  {
    nameThai: string;
    shortThai: string;
    slotTitleThai: string;
    focusThai: string;
    accentTextClass: string;
    badgeClass: string;
    slotBorderClass: string;
  }
> = {
  damage: {
    nameThai: 'อุปกรณ์ดาเมจ',
    shortThai: 'ดาเมจ',
    slotTitleThai: 'ช่องอุปกรณ์ดาเมจ',
    focusThai: 'ATK · Crit Rate · Crit DMG · Skill DMG',
    accentTextClass: 'text-rose-300',
    badgeClass: 'border-rose-400/55 bg-rose-500/15 text-rose-200',
    slotBorderClass: 'border-rose-400/45',
  },
  tank: {
    nameThai: 'อุปกรณ์แทงค์',
    shortThai: 'แทงค์',
    slotTitleThai: 'ช่องอุปกรณ์แทงค์',
    focusThai: 'HP · DEF · ลดดาเมจ',
    accentTextClass: 'text-cyan-300',
    badgeClass: 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200',
    slotBorderClass: 'border-cyan-400/45',
  },
};

export const GEAR_SLOT_INFO: Record<GearSlot, { nameThai: string; shortThai: string; focusThai: string }> = {
  Weapon: { nameThai: 'อาวุธโจมตี', shortThai: 'อาวุธ', focusThai: 'ATK · ATK% · Crit Rate' },
  Armor: { nameThai: 'ชุดเกราะป้องกัน', shortThai: 'ชุดเกราะ', focusThai: 'HP · HP% · DEF' },
  Relic: { nameThai: 'เครื่องประดับ', shortThai: 'เครื่องประดับ', focusThai: 'Skill DMG / DEF · Energy%' },
};

export const MAX_GEAR_LEVEL = 10;
export const GEAR_LIMIT_BREAK_LEVEL = 5;

export const ENHANCE_SUCCESS_RATES: Record<number, number> = {
  1: 100,
  2: 85,
  3: 70,
  4: 55,
  5: 40,
  6: 35,
  7: 30,
  8: 25,
  9: 20,
  10: 15,
};

export const LIMIT_BREAK_DUPLICATES: Record<GearRarity, number> = {
  UR: 1,
  SSR: 2,
  SR: 3,
  R: 5,
  N: 5,
};

export const GEAR_RARITY_INFO: Record<
  GearRarity,
  {
    nameThai: string;
    colorHex: string;
    textClass: string;
    borderClass: string;
    baseGemCost: number;
    chestSlice: 'chest_r' | 'chest_sr' | 'chest_ssr' | 'chest_ur';
  }
> = {
  N: {
    nameThai: 'N (Normal)',
    colorHex: '#94A3B8',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-500/60',
    baseGemCost: 15,
    chestSlice: 'chest_r',
  },
  R: {
    nameThai: 'R (Blue)',
    colorHex: '#38BDF8',
    textClass: 'text-sky-400',
    borderClass: 'border-sky-400/55',
    baseGemCost: 25,
    chestSlice: 'chest_r',
  },
  SR: {
    nameThai: 'SR (Purple)',
    colorHex: '#C084FC',
    textClass: 'text-purple-400',
    borderClass: 'border-purple-400/65',
    baseGemCost: 45,
    chestSlice: 'chest_sr',
  },
  SSR: {
    nameThai: 'SSR (Gold)',
    colorHex: '#FBBF24',
    textClass: 'text-amber-400',
    borderClass: 'border-amber-400/75',
    baseGemCost: 80,
    chestSlice: 'chest_ssr',
  },
  UR: {
    nameThai: 'UR (Prismatic)',
    colorHex: '#F472B6',
    textClass: 'text-fuchsia-300',
    borderClass: 'border-fuchsia-400/85',
    baseGemCost: 130,
    chestSlice: 'chest_ur',
  },
};

export const GEAR_SETS: Record<GearSetId, GearSetDefinition> = {
  NoviceTraveler: {
    id: 'NoviceTraveler',
    nameThai: 'เซ็ทนักผจญภัยฝึกหัด',
    rarity: 'N',
    accentHex: '#94A3B8',
    hpPct: 0.08,
    atkPct: 0.06,
    defPct: 0.06,
    critRateAdd: 0,
    critDmgAdd: 0,
    energyGainPct: 0,
    bonusDescThai: '+8% HP · +6% ATK · +6% DEF',
    passiveNameThai: 'ก้าวแรกแห่งผู้กล้า',
    passiveDescThai: 'เพิ่มค่าสถานะพื้นฐานอย่างสมดุล เหมาะสำหรับไต่หอคอยชั้นเริ่มต้น',
  },
  VanguardIron: {
    id: 'VanguardIron',
    nameThai: 'เซ็ทอัศวินเริ่มต้น',
    rarity: 'R',
    accentHex: '#38BDF8',
    hpPct: 0.12,
    atkPct: 0,
    defPct: 0.12,
    critRateAdd: 0,
    critDmgAdd: 0,
    energyGainPct: 0,
    bonusDescThai: '+12% HP · +12% DEF',
    passiveNameThai: 'ปราการเริ่มต้น',
    passiveDescThai: 'ลดดาเมจที่ได้รับ -10% ในช่วง 10 วินาทีแรกของแต่ละคลื่น',
  },
  ArcaneMystic: {
    id: 'ArcaneMystic',
    nameThai: 'เซ็ทจอมเวทลึกลับ',
    rarity: 'SR',
    accentHex: '#C084FC',
    hpPct: 0,
    atkPct: 0.16,
    defPct: 0,
    critRateAdd: 0,
    critDmgAdd: 0,
    energyGainPct: 0.15,
    bonusDescThai: '+16% ATK · +15% Energy Gain',
    passiveNameThai: 'มนตราหวนคืน',
    passiveDescThai: 'คืนพลังงาน +15% ทันทีหลังใช้สกิลหรือท่าอัลติเมท',
  },
  SunfirePaladin: {
    id: 'SunfirePaladin',
    nameThai: 'เซ็ทพาลาดินสุริยัน',
    rarity: 'SSR',
    accentHex: '#FBBF24',
    hpPct: 0.20,
    atkPct: 0.22,
    defPct: 0,
    critRateAdd: 0,
    critDmgAdd: 0,
    energyGainPct: 0,
    bonusDescThai: '+22% ATK · +20% HP',
    passiveNameThai: 'เพลิงคริติคอลสุริยัน',
    passiveDescThai: 'การโจมตีติดคริติคอลสร้างดาเมจเผาไหม้เพิ่มอีก 25% ของ ATK',
  },
  ShadowMonarch: {
    id: 'ShadowMonarch',
    nameThai: 'เซ็ทจักรพรรดิเงาทมิฬ',
    rarity: 'UR',
    accentHex: '#E879F9',
    hpPct: 0,
    atkPct: 0.35,
    defPct: 0,
    critRateAdd: 0.18,
    critDmgAdd: 0.25,
    energyGainPct: 0,
    bonusDescThai: '+35% ATK · +18% Crit Rate · +25% Crit DMG',
    passiveNameThai: 'คมเขี้ยวกลืนวิญญาณ',
    passiveDescThai: 'เจาะเกราะศัตรู 30% DEF และดูดเลือด 12% เมื่อศัตรูมี HP ต่ำกว่า 50%',
  },
  CelestialArchangel: {
    id: 'CelestialArchangel',
    nameThai: 'เซ็ทเทวทูตสวรรค์',
    rarity: 'UR',
    accentHex: '#67E8F9',
    hpPct: 0.35,
    atkPct: 0,
    defPct: 0.30,
    critRateAdd: 0,
    critDmgAdd: 0,
    energyGainPct: 0.25,
    bonusDescThai: '+35% HP · +30% DEF · +25% Energy Gain',
    passiveNameThai: 'ปีกพิทักษ์สวรรค์',
    passiveDescThai: 'รอดจากดาเมจถึงตายครั้งแรกในคลื่น พร้อมโล่ 35% Max HP และอมตะ 1.5 วินาที',
  },
};

export const GEAR_SET_LIST: GearSetDefinition[] = Object.values(GEAR_SETS);

export const GAME_MODES: Record<
  Exclude<GameMode, 'ElementalRaid'>,
  { id: Exclude<GameMode, 'ElementalRaid'>; nameThai: string; subtitleThai: string; enemyScale: number; goldMult: number; gemBonus: number; dropRate: number }
> = {
  Endless: {
    id: 'Endless',
    nameThai: 'โหมดอินฟินิต (Infinite)',
    subtitleThai: 'ทุ่งหญ้าคริสตัลไร้ขอบเขต ไต่ Wave สะสมสถิติขึ้นลีดเดอร์บอร์ด ฟาร์มทอง เพชร และ EXP',
    enemyScale: 1.0,
    goldMult: 1.05,
    gemBonus: 12,
    dropRate: 0,
  },
  InfiniteTower: {
    id: 'InfiniteTower',
    nameThai: 'หอคอยไร้สิ้นสุด (Infinite Tower)',
    subtitleThai: 'ปราสาทจันทราทมิฬ — โหมดเดียวที่ดรอปอุปกรณ์ N–UR ยิ่งชั้นสูงยิ่งได้ SSR และ UR!',
    enemyScale: 1.06,
    goldMult: 1.0,
    gemBonus: 15,
    dropRate: 1.0,
  },
  Campaign: {
    id: 'Campaign',
    nameThai: 'ด่านเนื้อเรื่อง',
    subtitleThai: 'ผจญภัยตามด่านเนื้อเรื่อง ฟาร์มทอง EXP เพชร และหินตีบวกพื้นฐาน',
    enemyScale: 0.92,
    goldMult: 1.2,
    gemBonus: 18,
    dropRate: 0,
  },
  Dungeon: {
    id: 'Dungeon',
    nameThai: 'ดันเจี้ยนฟาร์มทรัพยากร',
    subtitleThai: 'ศัตรูแข็งแกร่งกว่าเดิม แต่ได้รับทอง x2.4 และหินตีบวกจำนวนมาก',
    enemyScale: 1.12,
    goldMult: 2.4,
    gemBonus: 5,
    dropRate: 0,
  },
};

export function getElementMultiplier(
  attacker: ElementType,
  defender: ElementType
): { multiplier: number; note: string | null } {
  if (
    (attacker === 'Fire' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Fire')
  ) {
    return { multiplier: 1.3, note: 'ได้เปรียบธาตุ!' };
  }
  if (
    (attacker === 'Fire' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Fire')
  ) {
    return { multiplier: 0.85, note: 'เสียเปรียบธาตุ' };
  }
  if ((attacker === 'Light' && defender === 'Dark') || (attacker === 'Dark' && defender === 'Light')) {
    return { multiplier: 1.25, note: 'ธาตุขั้วตรงข้าม!' };
  }
  return { multiplier: 1.0, note: null };
}

// 15-Hero Roster mapped strictly to Rows 0-14 of the 15-Hero x 5-Frame Master Sprite Sheet
// Strict Rarity Tiers: ONLY 5 UR (ShadowMonarch, SlimeMonarch, BlindfoldedSorcerer, GodspeedAssassin, ShadowAvenger),
// 6 SSR (GoldenWarrior, FlameHashira, StrawHatFighter, ThreeBladeSwordsman, ChainsawDevil, OneEyedGhoul),
// 3 SR (FireDragonFighter, GreenSparkHero, BlackSwordsman), 1 R (AntiMagicKnight).
export const HEROES: Record<string, HeroDefinition> = {
  // Row 0: FireDragonFighter (SR | Fire | Melee | Active Skill 2.1x Single-Target)
  FireDragonFighter: {
    id: 'FireDragonFighter',
    spriteRow: 0,
    nameThai: 'นักสู้มังกรเพลิง',
    titleThai: 'เพลิงมังกรสังหารผู้ไร้พ่าย',
    rarity: 'SR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลเดี่ยว 2.1x',
    baseHP: 1050,
    baseATK: 95,
    baseDEF: 38,
    baseSPD: 112,
    critRate: 0.18,
    critDamage: 1.65,
    ultimateNameThai: 'หมัดเหล็กมังกรเพลิง',
    ultimateDescThai: 'ปลดปล่อยหมัดเพลิงมังกรโจมตีเป้าหมายเดี่ยวอย่างรุนแรง 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'FireDragonWave',
    accentHex: '#F97316',
    secondaryHex: '#FACC15',
  },

  // Row 1: GreenSparkHero (SR | Wind | Melee | Active Skill 2.1x Single-Target)
  GreenSparkHero: {
    id: 'GreenSparkHero',
    spriteRow: 1,
    nameThai: 'ฮีโร่ประกายมรกต',
    titleThai: 'สายฟ้ามรกตผู้สืบทอดพลัง',
    rarity: 'SR',
    element: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลเดี่ยว 2.1x',
    baseHP: 1050,
    baseATK: 95,
    baseDEF: 38,
    baseSPD: 120,
    critRate: 0.18,
    critDamage: 1.65,
    ultimateNameThai: 'ดีทรอยต์สแมช',
    ultimateDescThai: 'ระเบิดสายฟ้ามรกตซัดหมัดแรงดันอากาศใส่เป้าหมายเดี่ยว 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldSmashBurst',
    accentHex: '#22C55E',
    secondaryHex: '#86EFAC',
  },

  // Row 2: ShadowAvenger (UR | Light | Melee | True Ultimate 5.5x AoE + 25% DEF Ignore)
  ShadowAvenger: {
    id: 'ShadowAvenger',
    spriteRow: 2,
    nameThai: 'ผู้ล้างแค้นสายฟ้า (ซาซึเกะ)',
    titleThai: 'อัสนีสีครามแห่งความมืดมิด',
    rarity: 'UR',
    element: 'Light',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · อัลติทั้งสนาม 5.5x',
    baseHP: 3600,
    baseATK: 360,
    baseDEF: 145,
    baseSPD: 138,
    critRate: 0.31,
    critDamage: 2.05,
    ultimateNameThai: 'พันปักษาทลายนภา',
    ultimateDescThai: 'ปลดปล่อยหอกสายฟ้าพันปักษาและคิรินกวาดล้างศัตรูทั้งสนาม 550% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'ChidoriLightningBeam',
    accentHex: '#38BDF8',
    secondaryHex: '#6366F1',
  },

  // Row 3: ShadowMonarch (UR | Dark | Melee | True Ultimate 5.5x AoE + 25% DEF Ignore)
  ShadowMonarch: {
    id: 'ShadowMonarch',
    spriteRow: 3,
    nameThai: 'จักรพรรดิเงา (จินอู)',
    titleThai: 'ราชาแห่งกองทัพวิญญาณทมิฬ',
    rarity: 'UR',
    element: 'Dark',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · อัลติทั้งสนาม 5.5x',
    baseHP: 3600,
    baseATK: 360,
    baseDEF: 145,
    baseSPD: 140,
    critRate: 0.32,
    critDamage: 2.08,
    ultimateNameThai: 'คมเขี้ยวราชันย์เงา',
    ultimateDescThai: 'ฟาดฟันคลื่นมังกรเงาอเวจีพร้อมเสาออร่าทมิฬกวาดศัตรูทั้งสนาม 550% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#A855F7',
    secondaryHex: '#4C1D95',
  },

  // Row 4: ChainsawDevil (SSR | Fire | Melee | Active Skill 2.8x Heavy Single/Line Pierce)
  ChainsawDevil: {
    id: 'ChainsawDevil',
    spriteRow: 4,
    nameThai: 'ปีศาจเลื่อยยนต์',
    titleThai: 'คมเลื่อยโลหิตคลั่งไร้ปรานี',
    rarity: 'SSR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 122,
    critRate: 0.24,
    critDamage: 1.85,
    ultimateNameThai: 'เลื่อยคลั่งผ่าอสูร',
    ultimateDescThai: 'เร่งคมเลื่อยยนต์สีชาดฟันทะลวงเป้าหมายหลักและแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'ChainsawCrimsonBurst',
    accentHex: '#EF4444',
    secondaryHex: '#FB923C',
  },

  // Row 5: GodspeedAssassin (UR | Light | Melee | True Ultimate 5.5x AoE + 25% DEF Ignore)
  GodspeedAssassin: {
    id: 'GodspeedAssassin',
    spriteRow: 5,
    nameThai: 'นักฆ่าความเร็วแสง (คิรัว)',
    titleThai: 'เทพอัสนีความเร็วเหนือเสียง',
    rarity: 'UR',
    element: 'Light',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · อัลติทั้งสนาม 5.5x',
    baseHP: 3600,
    baseATK: 360,
    baseDEF: 145,
    baseSPD: 148,
    critRate: 0.33,
    critDamage: 2.06,
    ultimateNameThai: 'กันมุล: สายฟ้าเทพความเร็ว',
    ultimateDescThai: 'ระเบิดพายุสายฟ้าความเร็วแสงสีฟ้าขาวผ่าศัตรูทั้งสนามต่อเนื่อง 550% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'GodspeedLightningBeam',
    accentHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
  },

  // Row 6: BlackSwordsman (SR | Water | Melee | Active Skill 2.1x Single-Target)
  BlackSwordsman: {
    id: 'BlackSwordsman',
    spriteRow: 6,
    nameThai: 'นักดาบดำ',
    titleThai: 'เพลงดาบคู่ดาราประกายแสง',
    rarity: 'SR',
    element: 'Water',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลเดี่ยว 2.1x',
    baseHP: 1050,
    baseATK: 95,
    baseDEF: 38,
    baseSPD: 124,
    critRate: 0.2,
    critDamage: 1.7,
    ultimateNameThai: 'ดาบคู่จู่โจม',
    ultimateDescThai: 'ร่ายรำเพลงดาบคู่สีฟ้าเงินฟาดฟันเป้าหมายเดี่ยวอย่างแม่นยำ 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'StarburstSlashWave',
    accentHex: '#38BDF8',
    secondaryHex: '#0F172A',
  },

  // Row 7: SlimeMonarch (UR | Water | Ranged | True Ultimate 5.5x AoE + 25% DEF Ignore + Team Heal)
  SlimeMonarch: {
    id: 'SlimeMonarch',
    spriteRow: 7,
    nameThai: 'จอมมารสไลม์ (ริมุรุ)',
    titleThai: 'จอมมารแปดดาราแห่งมหาพายุ',
    rarity: 'UR',
    element: 'Water',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · อัลติทั้งสนาม 5.5x',
    baseHP: 3600,
    baseATK: 360,
    baseDEF: 145,
    baseSPD: 132,
    critRate: 0.3,
    critDamage: 2.04,
    ultimateNameThai: 'เมกิดโด: ลำแสงพิพากษา',
    ultimateDescThai: 'ยิงลำแสงวารีสีฟ้าทองจากฟากฟ้าทะลวงศัตรูทั้งสนาม 550% ATK (เจาะเกราะ 25%) พร้อมฟื้นฟูทีม 20% HP',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#0EA5E9',
    secondaryHex: '#FDE047',
  },

  // Row 8: AntiMagicKnight (R | Dark | Melee | Basic Active Skill 1.6x Single-Target)
  AntiMagicKnight: {
    id: 'AntiMagicKnight',
    spriteRow: 8,
    nameThai: 'อัศวินไร้เวท',
    titleThai: 'ดาบใหญ่ปราบเวทมนตร์ทมิฬ',
    rarity: 'R',
    element: 'Dark',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลพื้นฐาน 1.6x',
    baseHP: 600,
    baseATK: 55,
    baseDEF: 20,
    baseSPD: 106,
    critRate: 0.14,
    critDamage: 1.55,
    ultimateNameThai: 'ดาบสะบั้นเวท',
    ultimateDescThai: 'ฟันดาบใหญ่สีดำสะบั้นพลังเวทใส่เป้าหมายเดี่ยว 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'AntiMagicSlash',
    accentHex: '#94A3B8',
    secondaryHex: '#64748B',
  },

  // Row 9: OneEyedGhoul (SSR | Dark | Melee | Active Skill 2.8x Heavy Single/Line Pierce)
  OneEyedGhoul: {
    id: 'OneEyedGhoul',
    spriteRow: 9,
    nameThai: 'กูลตาเดียว',
    titleThai: 'ราชาตาเดียวแห่งคาคุยะสีเลือด',
    rarity: 'SSR',
    element: 'Dark',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 124,
    critRate: 0.25,
    critDamage: 1.85,
    ultimateNameThai: 'คาคุยะ: หอกโลหิต',
    ultimateDescThai: 'แทงหอกคาคุยะสีแดงฉานทะลวงเป้าหมายและแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'BloodSpearBurst',
    accentHex: '#E11D48',
    secondaryHex: '#4C0519',
  },

  // Row 10: GoldenWarrior (SSR | Light | Ranged | Active Skill 2.8x Heavy Single/Line Pierce)
  GoldenWarrior: {
    id: 'GoldenWarrior',
    spriteRow: 10,
    nameThai: 'นักรบผมทอง',
    titleThai: 'เปลวออร่าสีทองเหนือขีดจำกัด',
    rarity: 'SSR',
    element: 'Light',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 124,
    critRate: 0.25,
    critDamage: 1.85,
    ultimateNameThai: 'พลังคลื่นเต่า',
    ultimateDescThai: 'ยิงคลื่นพลังสีฟ้าทองทะลวงเป้าหมายหลักและศัตรูแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FACC15',
    secondaryHex: '#38BDF8',
  },

  // Row 11: BlindfoldedSorcerer (UR | Dark | Ranged | True Ultimate 5.5x AoE + 25% DEF Ignore)
  BlindfoldedSorcerer: {
    id: 'BlindfoldedSorcerer',
    spriteRow: 11,
    nameThai: 'จอมเวทย์ปิดตา (โกโจ)',
    titleThai: 'ผู้ไร้เทียมทานแห่งมิติไร้ขีดจำกัด',
    rarity: 'UR',
    element: 'Dark',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · อัลติทั้งสนาม 5.5x',
    baseHP: 3600,
    baseATK: 360,
    baseDEF: 145,
    baseSPD: 136,
    critRate: 0.33,
    critDamage: 2.1,
    ultimateNameThai: 'ไสยเวทหมุนทวน: สีม่วง',
    ultimateDescThai: 'หลอมรวมสูญญากาศสีม่วงยักษ์พร้อมสายฟ้ามิติล้างศัตรูทั้งสนาม 550% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'HollowPurpleSphere',
    accentHex: '#A855F7',
    secondaryHex: '#E879F9',
  },

  // Row 12: StrawHatFighter (SSR | Fire | Melee | Active Skill 2.8x Heavy Single/Line Pierce)
  StrawHatFighter: {
    id: 'StrawHatFighter',
    spriteRow: 12,
    nameThai: 'โจรสลัดหมวกฟาง',
    titleThai: 'ราชันย์โจรสลัดหมัดเพลิง',
    rarity: 'SSR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 122,
    critRate: 0.24,
    critDamage: 1.84,
    ultimateNameThai: 'หมัดปืนกลเรดฮอว์ก',
    ultimateDescThai: 'ซัดหมัดเพลิงเรดฮอว์กทะลวงแนวหน้าและศัตรูแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'RedHawkFlameBurst',
    accentHex: '#EF4444',
    secondaryHex: '#F59E0B',
  },

  // Row 13: ThreeBladeSwordsman (SSR | Wind | Melee | Active Skill 2.8x Heavy Single/Line Pierce)
  ThreeBladeSwordsman: {
    id: 'ThreeBladeSwordsman',
    spriteRow: 13,
    nameThai: 'นักดาบสามดาบ',
    titleThai: 'จ้าววิถีดาบมรกตไร้พ่าย',
    rarity: 'SSR',
    element: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 120,
    critRate: 0.25,
    critDamage: 1.86,
    ultimateNameThai: 'วิชาสามดาบ: พายุมังกร',
    ultimateDescThai: 'หมุนฟันสามดาบปลดปล่อยพายุมังกรทะลวงเป้าหมายและแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#10B981',
    secondaryHex: '#34D399',
  },

  // Row 14: FlameHashira (SSR | Fire | Melee | Active Skill 2.8x Heavy Single/Line Pierce)
  FlameHashira: {
    id: 'FlameHashira',
    spriteRow: 14,
    nameThai: 'เสาหลักเพลิง',
    titleThai: 'หัวใจอันเร่าร้อนแห่งปราณเพลิง',
    rarity: 'SSR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลทะลวง 2.8x',
    baseHP: 1850,
    baseATK: 175,
    baseDEF: 70,
    baseSPD: 128,
    critRate: 0.26,
    critDamage: 1.88,
    ultimateNameThai: 'ปราณเพลิง: พยัคฆ์เพลิงคำราม',
    ultimateDescThai: 'พุ่งฟันพยัคฆ์เพลิงคำรามทะลวงเป้าหมายหลักและศัตรูแนวหลัง 280% ATK',
    ultimateMultiplier: 2.8,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'RengokuFlameDragon',
    accentHex: '#F97316',
    secondaryHex: '#FDE047',
  },

  // Row 15: CurseKingSukuna (UR | Fire | Melee | Standalone 4x5 Sprite Sheet | True Ultimate 5.5x AoE + 25% DEF Ignore)
  CurseKingSukuna: {
    id: 'CurseKingSukuna',
    spriteRow: 15,
    nameThai: 'ราชันย์คำสาป (สึคุนะ)',
    titleThai: 'จอมอสูรผู้ปกครองอารามสงฆ์ซ่อนมาร',
    rarity: 'UR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · อัลติทั้งสนาม 5.5x',
    baseHP: 3550,
    baseATK: 375,
    baseDEF: 140,
    baseSPD: 142,
    critRate: 0.33,
    critDamage: 2.12,
    ultimateNameThai: 'อารามสงฆ์ซ่อนมาร: ผ่ามิติ',
    ultimateDescThai:
      'กางอาณาเขตอารามสงฆ์ซ่อนมารปลดปล่อยคมมีดผ่ามิติและเพลิงเทพสวรรค์กวาดล้างศัตรูทั้งสนาม 550% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'MalevolentShrineSlash',
    accentHex: '#E11D48',
    secondaryHex: '#FB923C',
  },

  // ==================== 10 NEW R-RARITY ANIME HEROES (Rows 16..25) ====================
  IgnisStriker: {
    id: 'IgnisStriker',
    spriteRow: 16,
    nameThai: 'นักสู้เพลิงฝึกหัด',
    titleThai: 'กำปั้นอัคคีแห่งสำนักเปลวไฟ',
    rarity: 'R',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลพื้นฐาน 1.6x',
    baseHP: 640,
    baseATK: 58,
    baseDEF: 22,
    baseSPD: 112,
    critRate: 0.15,
    critDamage: 1.55,
    ultimateNameThai: 'หมัดเพลิงพิฆาต',
    ultimateDescThai: 'รวบรวมเปลวไฟไว้ที่หมัดแล้วพุ่งต่อยเป้าหมายเดี่ยวอย่างรุนแรง 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'FireDragonWave',
    accentHex: '#EF4444',
    secondaryHex: '#FB923C',
  },
  AquaArcher: {
    id: 'AquaArcher',
    spriteRow: 17,
    nameThai: 'พลธนูวารี',
    titleThai: 'ลูกศรเกลียวคลื่นแม่นยำดุจสายน้ำ',
    rarity: 'R',
    element: 'Water',
    attackType: 'Ranged',
    projectileStyle: 'Arrow',
    roleThai: 'ยิงไกล · สกิลพื้นฐาน 1.6x',
    baseHP: 580,
    baseATK: 61,
    baseDEF: 18,
    baseSPD: 116,
    critRate: 0.17,
    critDamage: 1.58,
    ultimateNameThai: 'ศรคลื่นวารีทะลวง',
    ultimateDescThai: 'น้าวคันธนูน้ำแข็งยิงลูกศรพลังน้ำใส่เป้าหมายเดี่ยว 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
  },
  GaleShinobi: {
    id: 'GaleShinobi',
    spriteRow: 18,
    nameThai: 'นินจาสายลม',
    titleThai: 'เงาคุไนวายุแห่งหมู่บ้านลับแล',
    rarity: 'R',
    element: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลพื้นฐาน 1.6x',
    baseHP: 610,
    baseATK: 60,
    baseDEF: 19,
    baseSPD: 124,
    critRate: 0.18,
    critDamage: 1.58,
    ultimateNameThai: 'พายุคุไนตัดลม',
    ultimateDescThai: 'พุ่งฟันด้วยคุไนสายลมความเร็วสูงใส่เป้าหมายเดี่ยว 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#34D399',
    secondaryHex: '#A7F3D0',
  },
  DawnSquire: {
    id: 'DawnSquire',
    spriteRow: 19,
    nameThai: 'อัศวินแสงรุ่งอรุณ',
    titleThai: 'ผู้พิทักษ์โล่เงินแห่งวิหารศักดิ์สิทธิ์',
    rarity: 'R',
    element: 'Light',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · แนวหน้า 1.6x',
    baseHP: 740,
    baseATK: 50,
    baseDEF: 32,
    baseSPD: 102,
    critRate: 0.12,
    critDamage: 1.5,
    ultimateNameThai: 'ดาบแสงรุ่งอรุณ',
    ultimateDescThai: 'ฟาดดาบอาบแสงสว่างใส่ศัตรูแนวหน้า 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FACC15',
    secondaryHex: '#FEF08A',
  },
  DuskAcolyte: {
    id: 'DuskAcolyte',
    spriteRow: 20,
    nameThai: 'จอมเวทเงาฝึกหัด',
    titleThai: 'ผู้ศึกษาคาถารัตติกาลต้องห้าม',
    rarity: 'R',
    element: 'Dark',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · สกิลพื้นฐาน 1.6x',
    baseHP: 560,
    baseATK: 64,
    baseDEF: 17,
    baseSPD: 110,
    critRate: 0.16,
    critDamage: 1.6,
    ultimateNameThai: 'ลูกแก้วเงาสลายวิญญาณ',
    ultimateDescThai: 'ยิงบอลเวทมนตร์สีม่วงมืดระเบิดใส่ศัตรูเป้าหมาย 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'HollowPurpleSphere',
    accentHex: '#A855F7',
    secondaryHex: '#D8B4FE',
  },
  EmberRonin: {
    id: 'EmberRonin',
    spriteRow: 21,
    nameThai: 'นักดาบภูเขาไฟ',
    titleThai: 'โรนินคาตานะถ่านเพลิงพเนจร',
    rarity: 'R',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลพื้นฐาน 1.6x',
    baseHP: 630,
    baseATK: 62,
    baseDEF: 21,
    baseSPD: 115,
    critRate: 0.17,
    critDamage: 1.6,
    ultimateNameThai: 'ดาบสะเก็ดอัคคี',
    ultimateDescThai: 'ชักคาตานะเพลิงฟันเฉือนเป้าหมายเดี่ยวอย่างเฉียบคม 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'RengokuFlameDragon',
    accentHex: '#F97316',
    secondaryHex: '#FDBA74',
  },
  FrostApprentice: {
    id: 'FrostApprentice',
    spriteRow: 22,
    nameThai: 'จอมเวทน้ำแข็ง',
    titleThai: 'ผู้ร่ายเกล็ดหิมะเยือกแข็ง',
    rarity: 'R',
    element: 'Water',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · สกิลพื้นฐาน 1.6x',
    baseHP: 590,
    baseATK: 60,
    baseDEF: 20,
    baseSPD: 108,
    critRate: 0.15,
    critDamage: 1.56,
    ultimateNameThai: 'หอกผลึกเหมันต์',
    ultimateDescThai: 'เรียกหอกน้ำแข็งพุ่งเสียบเป้าหมายเดี่ยวอย่างเยือกเย็น 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#0EA5E9',
    secondaryHex: '#E0F2FE',
  },
  ZephyrScout: {
    id: 'ZephyrScout',
    spriteRow: 23,
    nameThai: 'นักล่าพายุ',
    titleThai: 'หน่วยลาดตระเวนเคียวลมเหนือเมฆ',
    rarity: 'R',
    element: 'Wind',
    attackType: 'Ranged',
    projectileStyle: 'WindBlade',
    roleThai: 'ยิงไกล · สกิลพื้นฐาน 1.6x',
    baseHP: 595,
    baseATK: 59,
    baseDEF: 19,
    baseSPD: 122,
    critRate: 0.17,
    critDamage: 1.58,
    ultimateNameThai: 'คมมีดลมสลาตัน',
    ultimateDescThai: 'เหวี่ยงคมลมมรกตตัดผ่านศัตรูเป้าหมายเดี่ยว 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldSmashBurst',
    accentHex: '#10B981',
    secondaryHex: '#6EE7B7',
  },
  SolarCleric: {
    id: 'SolarCleric',
    spriteRow: 24,
    nameThai: 'นักบวชสุริยัน',
    titleThai: 'ผู้สวดภาวนาแห่งแสงฟื้นฟู',
    rarity: 'R',
    element: 'Light',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · ฟื้นฟูทีม 1.6x',
    baseHP: 650,
    baseATK: 54,
    baseDEF: 24,
    baseSPD: 106,
    critRate: 0.13,
    critDamage: 1.52,
    ultimateNameThai: 'พรแสงสุริยัน',
    ultimateDescThai: 'ยิงลำแสงศักดิ์สิทธิ์ 160% ATK พร้อมฟื้นฟูพลังชีวิตให้เพื่อนร่วมทีม',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FDE047',
    secondaryHex: '#FEF9C3',
  },
  NightRogue: {
    id: 'NightRogue',
    spriteRow: 25,
    nameThai: 'มือสังหารรัตติกาล',
    titleThai: 'มีดคู่เงาไร้เสียงในคืนเดือนมืด',
    rarity: 'R',
    element: 'Dark',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · คริติคอลสูง 1.6x',
    baseHP: 575,
    baseATK: 64,
    baseDEF: 18,
    baseSPD: 126,
    critRate: 0.21,
    critDamage: 1.65,
    ultimateNameThai: 'มีดคู่ลอบสังหาร',
    ultimateDescThai: 'ลอบพุ่งแทงด้วยมีดคู่เงามืดใส่จุดตายเป้าหมาย 160% ATK',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#9333EA',
    secondaryHex: '#C084FC',
  },

  // ==================== 5 NEW SR-RARITY ANIME HEROES (Rows 26..30) ====================
  CrimsonBlader: {
    id: 'CrimsonBlader',
    spriteRow: 26,
    nameThai: 'นักรบเพลิงคริมสัน',
    titleThai: 'ดาบใหญ่เพลิงโลหิตผู้พิชิตสมรภูมิ',
    rarity: 'SR',
    element: 'Fire',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สกิลเดี่ยว 2.1x',
    baseHP: 1120,
    baseATK: 102,
    baseDEF: 42,
    baseSPD: 116,
    critRate: 0.2,
    critDamage: 1.72,
    ultimateNameThai: 'ดาบเพลิงคริมสันผ่าปฐพี',
    ultimateDescThai: 'ปลุกเปลวเพลิงคริมสันฟาดดาบยักษ์ระเบิดความเสียหาย 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'RedHawkFlameBurst',
    accentHex: '#F43F5E',
    secondaryHex: '#FB923C',
  },
  TidalSorceress: {
    id: 'TidalSorceress',
    spriteRow: 27,
    nameThai: 'จอมเวทสมุทรคราม',
    titleThai: 'ราชินีเกลียวคลื่นและคทาไข่มุก',
    rarity: 'SR',
    element: 'Water',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · ฟื้นฟู & โจมตี 2.1x',
    baseHP: 1040,
    baseATK: 100,
    baseDEF: 38,
    baseSPD: 118,
    critRate: 0.19,
    critDamage: 1.68,
    ultimateNameThai: 'มหาคลื่นวารีคราม',
    ultimateDescThai: 'เรียกคลื่นสมุทรครามซัดศัตรู 210% ATK พร้อมฟื้นฟู HP ให้ทีม',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#0EA5E9',
    secondaryHex: '#67E8F9',
  },
  TempestSamurai: {
    id: 'TempestSamurai',
    spriteRow: 28,
    nameThai: 'นักดาบวายุสีคราม',
    titleThai: 'ซามูไรเพลงดาบพายุหมุนไร้เงา',
    rarity: 'SR',
    element: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · สปีดสูง 2.1x',
    baseHP: 1060,
    baseATK: 104,
    baseDEF: 36,
    baseSPD: 128,
    critRate: 0.22,
    critDamage: 1.74,
    ultimateNameThai: 'เพลงดาบวายุสะบั้นเมฆ',
    ultimateDescThai: 'พุ่งฟันด้วยพายุลมสีครามใส่เป้าหมายด้วยความเร็วสูง 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#10B981',
    secondaryHex: '#6EE7B7',
  },
  RadiantValkyrie: {
    id: 'RadiantValkyrie',
    spriteRow: 29,
    nameThai: 'อัศวินศักดิ์สิทธิ์วาลคิรี',
    titleThai: 'หอกแสงเทพธิดาปีกทองคำ',
    rarity: 'SR',
    element: 'Light',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · ทะลวงแนว 2.1x',
    baseHP: 1180,
    baseATK: 98,
    baseDEF: 48,
    baseSPD: 118,
    critRate: 0.19,
    critDamage: 1.7,
    ultimateNameThai: 'หอกแสงวาลคิรีพิพากษา',
    ultimateDescThai: 'ทะยานแทงหอกแสงศักดิ์สิทธิ์ทะลวงศัตรูแนวหน้า 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FACC15',
    secondaryHex: '#FEF08A',
  },
  EclipseReaper: {
    id: 'EclipseReaper',
    spriteRow: 30,
    nameThai: 'จอมมารเคียวรัตติกาล',
    titleThai: 'ยมทูตเคียวม่วงแห่งคืนสุริยคราส',
    rarity: 'SR',
    element: 'Dark',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ตีใกล้ · คริดาเมจสูง 2.1x',
    baseHP: 1020,
    baseATK: 108,
    baseDEF: 35,
    baseSPD: 125,
    critRate: 0.23,
    critDamage: 1.78,
    ultimateNameThai: 'เคียวสุริยคราสกระชากวิญญาณ',
    ultimateDescThai: 'ตวัดเคียวเงาม่วงผ่ามิติสร้างความเสียหายรุนแรง 210% ATK',
    ultimateMultiplier: 2.1,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#A855F7',
    secondaryHex: '#E879F9',
  },

  // ==================== EVENT EXCLUSIVE SECRET-RARITY HERO (Row 31) ====================
  // Row 31: LelouchViBritannia (SECRET | Dark | Ranged | Standalone 4x5 Sprite Sheet | Absolute Geass 6.5x AoE + Stun + Team Buff)
  LelouchViBritannia: {
    id: 'LelouchViBritannia',
    spriteRow: 31,
    nameThai: 'ลูลูช วิทาเนีย',
    titleThai: 'จักรพรรดิกบฏผู้ครอบครองกีอัส',
    rarity: 'SECRET',
    element: 'Dark',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ยิงไกล · จอมวางแผนบัฟทีม & สตั๊น 6.5x',
    baseHP: 3820,
    baseATK: 435,
    baseDEF: 152,
    baseSPD: 150,
    critRate: 0.36,
    critDamage: 2.25,
    ultimateNameThai: 'บัญชาแห่งกีอัส - Absolute Geass',
    ultimateDescThai:
      'ปลดปล่อยสัญลักษณ์นกกีอัสสีแดงฉานครอบคลุมทั้งสมรภูมิ สร้างดาเมจธาตุมืด 650% ATK (เจาะเกราะ 35%) ทำให้ศัตรูทั้งหมดมึนงง/สตั๊น 2.2 วิ และเพิ่ม ATK +35% กับ Crit DMG +45% ให้ทั้งทีม 6 วิ',
    ultimateMultiplier: 6.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'AbsoluteGeassSigil',
    accentHex: '#F43F5E',
    secondaryHex: '#C084FC',
  },

  // ==================== ORIGINAL UR-RARITY CHINESE SWORDSWOMAN HERO (Row 32) ====================
  // Row 32: LinYuexin (UR | Wind | Melee | Standalone 4x5 Sprite Sheet | Rapid Wind Slashes +ASPD + Crescent Lotus 5.5x AoE + DEF Break + Wind Shield)
  LinYuexin: {
    id: 'LinYuexin',
    spriteRow: 32,
    nameThai: 'หลิน เยว่ซิน',
    titleThai: 'จอมยุทธ์กระบี่บุปผาจันทรา',
    rarity: 'UR',
    element: 'Wind',
    attackType: 'Melee',
    projectileStyle: 'WindBlade',
    roleThai: 'ประชิด · เร่งสปีดตี +30% · ลดเกราะ & โล่วายุ',
    baseHP: 3180,
    baseATK: 378,
    baseDEF: 138,
    baseSPD: 154,
    critRate: 0.34,
    critDamage: 2.15,
    ultimateNameThai: 'ระบำกระบี่จันทร์เสี้ยวพันบุปผา',
    ultimateDescThai:
      'พุ่งร่ายรำกระบี่หยกทิ้งรอยจันทร์เสี้ยวและกลีบบัว สร้างดาเมจธาตุลม 550% ATK (เจาะเกราะ 25%) ใส่ศัตรูทั้งหมด ลด DEF ศัตรู 20% นาน 5 วิ และกางโล่วายุ 25% Max HP ให้เพื่อนร่วมทีมที่ HP ต่ำสุด (ตีปกติเพลงกระบี่สายลมพลิ้วเร่ง ASPD +10% สูงสุด 3 ชั้น)',
    ultimateMultiplier: 5.5,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'CrescentLotusSwordDance',
    accentHex: '#2DD4BF',
    secondaryHex: '#A7F3D0',
  },
};

export const HERO_LIST: HeroDefinition[] = Object.values(HEROES);

export function getAllUrHeroes(): HeroDefinition[] {
  return HERO_LIST.filter((h) => h.rarity === 'UR');
}

export function getFeaturedRateUpUrHero(nowMs: number = Date.now()): {
  hero: HeroDefinition;
  hourIndex: number;
  remainingSec: number;
  allUrHeroes: HeroDefinition[];
} {
  const allUrHeroes = getAllUrHeroes();
  const hourIndex = Math.floor(nowMs / 3600000);
  const hero = allUrHeroes[hourIndex % Math.max(1, allUrHeroes.length)] ?? HEROES.CurseKingSukuna;
  const nextHourMs = (hourIndex + 1) * 3600000;
  const remainingSec = Math.max(0, Math.floor((nextHourMs - nowMs) / 1000));
  return { hero, hourIndex, remainingSec, allUrHeroes };
}

// Legacy ID migration map so existing browser saves upgrade seamlessly to the 15-Hero Master Sheet
const LEGACY_HERO_ID_MAP: Record<string, string> = {
  WaterSwordsman: 'BlackSwordsman',
  DarkReaper: 'ShadowMonarch',
  OnePunchHero: 'FireDragonFighter',
  FireNinja: 'GreenSparkHero',
  LightningHunter: 'GodspeedAssassin',
  CurseKing: 'OneEyedGhoul',
  sr_water_swordsman: 'BlackSwordsman',
  ssr_blindfold_mage: 'BlindfoldedSorcerer',
  r_strawhat_pirate: 'StrawHatFighter',
  ssr_crescent_reaper: 'ShadowMonarch',
  ssr_one_punch_hero: 'FireDragonFighter',
  ur_golden_warrior: 'GoldenWarrior',
  r_orange_fox_ninja: 'GreenSparkHero',
  sr_three_sword_master: 'ThreeBladeSwordsman',
  sr_thunder_slayer: 'GodspeedAssassin',
  ssr_curse_king: 'OneEyedGhoul',
  ur_sun_captain: 'StrawHatFighter',
  sr_alchemist_arm: 'AntiMagicKnight',
  r_frost_archer: 'SlimeMonarch',
  r_shadow_acolyte: 'AntiMagicKnight',
};

export const GEAR_TEMPLATES: Record<string, GearTemplate> = {
  // ===== 0. NoviceTraveler (N — Normal) =====
  wpn_novice_bronze: {
    templateId: 'wpn_novice_bronze',
    nameThai: 'ดาบสำริดนักผจญภัย',
    descriptionThai: 'ดาบสำริดพื้นฐานสายดาเมจ เพิ่มพลังโจมตี โอกาสคริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'N',
    setId: 'NoviceTraveler',
    iconSlice: 'r_wpn_0',
    iconUrl: '/assets/items/wpn_novice_bronze.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 26,
    atkPct: 0.03,
    baseDEF: 0,
    critRateAdd: 0.02,
    critDmgAdd: 0,
    skillDmgPct: 0.04,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_novice_leather: {
    templateId: 'arm_novice_leather',
    nameThai: 'เสื้อเกราะหนังฝึกหัด',
    descriptionThai: 'ชุดเกราะหนังสายแทงค์ เพิ่ม HP พลังป้องกัน และลดดาเมจเบื้องต้น',
    slot: 'Armor',
    category: 'tank',
    rarity: 'N',
    setId: 'NoviceTraveler',
    iconSlice: 'r_arm_0',
    iconUrl: '/assets/items/arm_novice_leather.png',
    baseHP: 135,
    hpPct: 0.03,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 15,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.02,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_novice_charm: {
    templateId: 'rel_novice_charm',
    nameThai: 'เครื่องรางไม้นักเดินทาง',
    descriptionThai: 'เครื่องรางสายดาเมจ เพิ่ม ATK ดาเมจคริติคอล และดาเมจสกิลเบื้องต้น',
    slot: 'Relic',
    category: 'damage',
    rarity: 'N',
    setId: 'NoviceTraveler',
    iconSlice: 'r_rel_0',
    iconUrl: '/assets/items/rel_novice_charm.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 16,
    atkPct: 0.02,
    baseDEF: 0,
    critRateAdd: 0.01,
    critDmgAdd: 0.06,
    skillDmgPct: 0.05,
    energyGainPct: 0.04,
    spdPct: 0.03,
  },

  // ===== 1. VanguardIron (R — Blue) =====
  wpn_vanguard_iron: {
    templateId: 'wpn_vanguard_iron',
    nameThai: 'ดาบเหล็กอัศวินเริ่มต้น',
    descriptionThai: 'ดาบเหล็กกล้าสายดาเมจ เพิ่มพลังโจมตี โอกาสคริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'R',
    setId: 'VanguardIron',
    iconSlice: 'r_wpn_0',
    iconUrl: '/assets/items/wpn_vanguard_iron.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 48,
    atkPct: 0.06,
    baseDEF: 0,
    critRateAdd: 0.04,
    critDmgAdd: 0,
    skillDmgPct: 0.06,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_vanguard_iron: {
    templateId: 'arm_vanguard_iron',
    nameThai: 'เกราะเหล็กอัศวินเริ่มต้น',
    descriptionThai: 'เกราะอกเหล็กกล้าสายแทงค์ เพิ่มพลังชีวิต พลังป้องกัน และลดดาเมจที่ได้รับ',
    slot: 'Armor',
    category: 'tank',
    rarity: 'R',
    setId: 'VanguardIron',
    iconSlice: 'r_arm_0',
    iconUrl: '/assets/items/arm_vanguard_iron.png',
    baseHP: 240,
    hpPct: 0.06,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 28,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.04,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_vanguard_iron: {
    templateId: 'rel_vanguard_iron',
    nameThai: 'ตราโล่อัศวินเริ่มต้น',
    descriptionThai: 'ตราพิทักษ์สายแทงค์ เพิ่ม HP DEF ลดดาเมจ และเร่งการฟื้นพลังงาน',
    slot: 'Relic',
    category: 'tank',
    rarity: 'R',
    setId: 'VanguardIron',
    iconSlice: 'r_rel_0',
    iconUrl: '/assets/items/rel_vanguard_iron.png',
    baseHP: 180,
    hpPct: 0.04,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 22,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.05,
    energyGainPct: 0.08,
    spdPct: 0.04,
  },

  // ===== 2. ArcaneMystic (SR — Purple) =====
  wpn_arcane_mystic: {
    templateId: 'wpn_arcane_mystic',
    nameThai: 'คทาอาร์เคนลึกลับ',
    descriptionThai: 'ศาสตราเวทสีม่วงสายดาเมจ เพิ่ม ATK โอกาสคริ และดาเมจสกิลสูง',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'SR',
    setId: 'ArcaneMystic',
    iconSlice: 'sr_wpn_0',
    iconUrl: '/assets/items/wpn_arcane_mystic.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 96,
    atkPct: 0.10,
    baseDEF: 0,
    critRateAdd: 0.07,
    critDmgAdd: 0,
    skillDmgPct: 0.10,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_arcane_mystic: {
    templateId: 'arm_arcane_mystic',
    nameThai: 'เสื้อคลุมจอมเวทลึกลับ',
    descriptionThai: 'เสื้อคลุมอาคมสายแทงค์ เพิ่ม Max HP DEF และม่านพลังลดดาเมจ',
    slot: 'Armor',
    category: 'tank',
    rarity: 'SR',
    setId: 'ArcaneMystic',
    iconSlice: 'sr_arm_0',
    iconUrl: '/assets/items/arm_arcane_mystic.png',
    baseHP: 460,
    hpPct: 0.10,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 52,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.07,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_arcane_mystic: {
    templateId: 'rel_arcane_mystic',
    nameThai: 'คัมภีร์จอมเวทลึกลับ',
    descriptionThai: 'คัมภีร์เวทสายดาเมจ เร่งพลังโจมตี ดาเมจคริติคอล ดาเมจสกิล และพลังงาน',
    slot: 'Relic',
    category: 'damage',
    rarity: 'SR',
    setId: 'ArcaneMystic',
    iconSlice: 'sr_rel_0',
    iconUrl: '/assets/items/rel_arcane_mystic.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 72,
    atkPct: 0.07,
    baseDEF: 0,
    critRateAdd: 0.04,
    critDmgAdd: 0.18,
    skillDmgPct: 0.14,
    energyGainPct: 0.15,
    spdPct: 0.10,
  },

  // ===== 3. SunfirePaladin (SSR — Gold) =====
  wpn_sunfire_paladin: {
    templateId: 'wpn_sunfire_paladin',
    nameThai: 'ดาบสุริยันพาลาดิน',
    descriptionThai: 'ดาบศักดิ์สิทธิ์สายดาเมจ อาบเปลวเพลิงสุริยัน เพิ่ม ATK คริเรต และดาเมจสกิล',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'SSR',
    setId: 'SunfirePaladin',
    iconSlice: 'ssr_wpn_0',
    iconUrl: '/assets/items/wpn_sunfire_paladin.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 180,
    atkPct: 0.15,
    baseDEF: 0,
    critRateAdd: 0.11,
    critDmgAdd: 0,
    skillDmgPct: 0.14,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_sunfire_paladin: {
    templateId: 'arm_sunfire_paladin',
    nameThai: 'เกราะทองคำพาลาดินสุริยัน',
    descriptionThai: 'เกราะอัศวินทองคำสายแทงค์ เสริมพลังชีวิต เกราะ และลดความเสียหายระดับแนวหน้า',
    slot: 'Armor',
    category: 'tank',
    rarity: 'SSR',
    setId: 'SunfirePaladin',
    iconSlice: 'ssr_arm_0',
    iconUrl: '/assets/items/arm_sunfire_paladin.png',
    baseHP: 880,
    hpPct: 0.15,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 96,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.10,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_sunfire_paladin: {
    templateId: 'rel_sunfire_paladin',
    nameThai: 'แหวนเพลิงสุริยัน',
    descriptionThai: 'แหวนทองคำสายดาเมจ เสริม ATK คริติคอล ดาเมจสกิล และความเร็วโจมตี',
    slot: 'Relic',
    category: 'damage',
    rarity: 'SSR',
    setId: 'SunfirePaladin',
    iconSlice: 'ssr_rel_0',
    iconUrl: '/assets/items/rel_sunfire_paladin.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 145,
    atkPct: 0.10,
    baseDEF: 0,
    critRateAdd: 0.06,
    critDmgAdd: 0.28,
    skillDmgPct: 0.18,
    energyGainPct: 0.18,
    spdPct: 0.12,
  },

  // ===== 4. ShadowMonarch (UR — Prismatic) =====
  wpn_shadow_monarch: {
    templateId: 'wpn_shadow_monarch',
    nameThai: 'คมเขี้ยวราชันย์เงาทมิฬ',
    descriptionThai: 'ศาสตราวุธระดับ UR สายดาเมจ มอบ ATK Crit Rate และดาเมจสกิลขั้นสุด',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'UR',
    setId: 'ShadowMonarch',
    iconSlice: 'ur_wpn_0',
    iconUrl: '/assets/items/wpn_shadow_monarch.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 320,
    atkPct: 0.22,
    baseDEF: 0,
    critRateAdd: 0.16,
    critDmgAdd: 0,
    skillDmgPct: 0.20,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_shadow_monarch: {
    templateId: 'arm_shadow_monarch',
    nameThai: 'เกราะอเวจีจักรพรรดิเงา',
    descriptionThai: 'เกราะเงาทมิฬระดับ UR สายแทงค์ เสริม HP DEF และลดดาเมจมหาศาล',
    slot: 'Armor',
    category: 'tank',
    rarity: 'UR',
    setId: 'ShadowMonarch',
    iconSlice: 'ur_arm_0',
    iconUrl: '/assets/items/arm_shadow_monarch.png',
    baseHP: 1550,
    hpPct: 0.20,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 165,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.14,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_shadow_monarch: {
    templateId: 'rel_shadow_monarch',
    nameThai: 'ศิลาวิญญาณจักรพรรดิเงา',
    descriptionThai: 'ศิลาอเวจีระดับ UR สายดาเมจ เร่ง ATK Crit DMG ดาเมจสกิล และพลังงานสูงสุด',
    slot: 'Relic',
    category: 'damage',
    rarity: 'UR',
    setId: 'ShadowMonarch',
    iconSlice: 'ur_rel_0',
    iconUrl: '/assets/items/rel_shadow_monarch.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 265,
    atkPct: 0.16,
    baseDEF: 0,
    critRateAdd: 0.10,
    critDmgAdd: 0.40,
    skillDmgPct: 0.24,
    energyGainPct: 0.25,
    spdPct: 0.16,
  },

  // ===== 5. CelestialArchangel (UR — Prismatic) =====
  wpn_celestial_archangel: {
    templateId: 'wpn_celestial_archangel',
    nameThai: 'หอกแสงเทวทูตสวรรค์',
    descriptionThai: 'หอกศักดิ์สิทธิ์ระดับ UR สายดาเมจ เปล่งแสงพิพากษา เพิ่ม ATK คริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    category: 'damage',
    rarity: 'UR',
    setId: 'CelestialArchangel',
    iconSlice: 'ur_wpn_2',
    iconUrl: '/assets/items/wpn_celestial_archangel.png',
    baseHP: 0,
    hpPct: 0,
    baseATK: 295,
    atkPct: 0.18,
    baseDEF: 0,
    critRateAdd: 0.14,
    critDmgAdd: 0,
    skillDmgPct: 0.18,
    energyGainPct: 0,
    spdPct: 0,
  },
  arm_celestial_archangel: {
    templateId: 'arm_celestial_archangel',
    nameThai: 'เกราะปีกเทวทูตสวรรค์',
    descriptionThai: 'เกราะศักดิ์สิทธิ์ระดับ UR สายแทงค์ มอบพลังชีวิต ค่าป้องกัน และลดดาเมจสูงสุด',
    slot: 'Armor',
    category: 'tank',
    rarity: 'UR',
    setId: 'CelestialArchangel',
    iconSlice: 'ur_arm_2',
    iconUrl: '/assets/items/arm_celestial_archangel.png',
    baseHP: 1850,
    hpPct: 0.25,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 195,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.16,
    energyGainPct: 0,
    spdPct: 0,
  },
  rel_celestial_archangel: {
    templateId: 'rel_celestial_archangel',
    nameThai: 'มงกุฎเทวทูตสวรรค์',
    descriptionThai: 'มงกุฎศักดิ์สิทธิ์ระดับ UR สายแทงค์ เพิ่ม HP DEF ลดความเสียหาย และพลังงาน',
    slot: 'Relic',
    category: 'tank',
    rarity: 'UR',
    setId: 'CelestialArchangel',
    iconSlice: 'ur_rel_2',
    iconUrl: '/assets/items/rel_celestial_archangel.png',
    baseHP: 1420,
    hpPct: 0.18,
    baseATK: 0,
    atkPct: 0,
    baseDEF: 160,
    critRateAdd: 0,
    critDmgAdd: 0,
    dmgReductionPct: 0.15,
    energyGainPct: 0.25,
    spdPct: 0.12,
  },
};

const LEGACY_GEAR_TEMPLATE_MAP: Record<string, string> = {
  wpn_iron_katana: 'wpn_vanguard_iron',
  wpn_rune_sabre: 'wpn_arcane_mystic',
  wpn_crimson_reaver: 'wpn_sunfire_paladin',
  wpn_eclipse_sovereign: 'wpn_shadow_monarch',
  arm_night_cloak: 'arm_vanguard_iron',
  arm_obsidian_mail: 'arm_arcane_mystic',
  arm_astral_plate: 'arm_sunfire_paladin',
  arm_immortal_aegis: 'arm_celestial_archangel',
  acc_silver_ring: 'rel_vanguard_iron',
  acc_amethyst_pendant: 'rel_arcane_mystic',
  acc_bloodmoon_earring: 'rel_sunfire_paladin',
  acc_crown_of_void: 'rel_shadow_monarch',
  rel_lantern_shard: 'rel_vanguard_iron',
  rel_grimoire_page: 'rel_arcane_mystic',
  rel_hourglass_dusk: 'rel_sunfire_paladin',
  rel_heart_of_eclipse: 'rel_celestial_archangel',
};

export const ENEMY_TEMPLATES: {
  nameThai: string;
  spriteRow: number;
  element: ElementType;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
}[] = [
  { nameThai: 'เงาอัศวินไร้เวท', spriteRow: 8, element: 'Dark', attackType: 'Melee', projectileStyle: 'None', accentHex: '#A855F7' },
  { nameThai: 'อสูรเลื่อยเพลิง', spriteRow: 4, element: 'Fire', attackType: 'Melee', projectileStyle: 'None', accentHex: '#EF4444' },
  { nameThai: 'วิญญาณนักดาบดำ', spriteRow: 6, element: 'Water', attackType: 'Melee', projectileStyle: 'None', accentHex: '#38BDF8' },
  { nameThai: 'เงาพายุมรกต', spriteRow: 1, element: 'Wind', attackType: 'Melee', projectileStyle: 'None', accentHex: '#34D399' },
  { nameThai: 'มือสังหารสายฟ้ามืด', spriteRow: 5, element: 'Light', attackType: 'Melee', projectileStyle: 'None', accentHex: '#FACC15' },
];

export const BOSS_TEMPLATES: {
  nameThai: string;
  spriteRow: number;
  element: ElementType;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
}[] = [
  { nameThai: 'มังกรเพลิงเร็นโกคุทมิฬ', spriteRow: 14, element: 'Fire', attackType: 'Melee', projectileStyle: 'None', accentHex: '#F97316' },
  { nameThai: 'จอมมารสมุทรต้องห้าม', spriteRow: 7, element: 'Water', attackType: 'Ranged', projectileStyle: 'EnergyOrb', accentHex: '#38BDF8' },
  { nameThai: 'ราชาพายุมรกต', spriteRow: 13, element: 'Wind', attackType: 'Melee', projectileStyle: 'None', accentHex: '#34D399' },
  { nameThai: 'มหาเทพสุริยันต์ศักดิ์สิทธิ์', spriteRow: 10, element: 'Light', attackType: 'Ranged', projectileStyle: 'LightningBolt', accentHex: '#FACC15' },
  { nameThai: 'จักรพรรดิเงาทมิฬ', spriteRow: 3, element: 'Dark', attackType: 'Melee', projectileStyle: 'None', accentHex: '#C084FC' },
];

export function getGearScaleMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(MAX_GEAR_LEVEL, Math.floor(level)));
  if (lv <= GEAR_LIMIT_BREAK_LEVEL) {
    return 1 + lv * 0.12; // +0 = 1.00x ... +5 = 1.60x (+12% per level)
  }
  return 1.60 + (lv - GEAR_LIMIT_BREAK_LEVEL) * 0.25; // +6..+10 scales massively up to 2.85x
}

export function getGearStats(gear: GearInstance) {
  const tpl = GEAR_TEMPLATES[gear.templateId];
  if (!tpl) {
    return {
      hp: 0,
      hpPct: 0,
      atk: 0,
      atkPct: 0,
      def: 0,
      critRateAdd: 0,
      critDmgAdd: 0,
      skillDmgPct: 0,
      dmgReductionPct: 0,
      energyGainPct: 0,
      spdPct: 0,
    };
  }
  const mult = getGearScaleMultiplier(gear.level);
  const roundPct = (v: number) => Math.round(v * mult * 1000) / 1000;
  return {
    hp: Math.floor(tpl.baseHP * mult),
    hpPct: roundPct(tpl.hpPct),
    atk: Math.floor(tpl.baseATK * mult),
    atkPct: roundPct(tpl.atkPct),
    def: Math.floor(tpl.baseDEF * mult),
    critRateAdd: roundPct(tpl.critRateAdd),
    critDmgAdd: roundPct(tpl.critDmgAdd),
    skillDmgPct: roundPct(tpl.skillDmgPct ?? 0),
    dmgReductionPct: Math.min(0.45, roundPct(tpl.dmgReductionPct ?? 0)),
    energyGainPct: roundPct(tpl.energyGainPct),
    spdPct: roundPct(tpl.spdPct),
  };
}

export function getGearScore(gear: GearInstance): number {
  const s = getGearStats(gear);
  return Math.floor(
    s.hp * 0.28 +
      s.hpPct * 1200 +
      s.atk * 2.5 +
      s.atkPct * 2400 +
      s.def * 1.8 +
      s.critRateAdd * 2200 +
      s.critDmgAdd * 900 +
      s.skillDmgPct * 1600 +
      s.dmgReductionPct * 2400 +
      s.energyGainPct * 1400 +
      s.spdPct * 1200
  );
}

export function getGearEnhanceCostGems(gear: GearInstance): number {
  const tpl = GEAR_TEMPLATES[gear.templateId];
  if (!tpl) return 999999;
  const info = GEAR_RARITY_INFO[tpl.rarity];
  const lv = Math.max(0, Math.floor(gear.level));
  return Math.floor(info.baseGemCost * (1 + lv * 0.45));
}

export function getGearUpgradeCost(gear: GearInstance): number {
  return getGearEnhanceCostGems(gear);
}

export function getGearEnhanceSuccessRate(gear: GearInstance): number {
  const nextLv = Math.max(1, Math.min(MAX_GEAR_LEVEL, Math.floor(gear.level) + 1));
  return ENHANCE_SUCCESS_RATES[nextLv] ?? 15;
}

export function getGearLimitBreakReq(rarity: GearRarity): number {
  return LIMIT_BREAK_DUPLICATES[rarity] ?? 3;
}

export function countGearDuplicates(gear: GearInstance, gearInventory: GearInstance[]): number {
  return gearInventory.filter(
    (g) => g.uid !== gear.uid && g.templateId === gear.templateId && g.equippedHeroId === null
  ).length;
}

export function getHeroEquippedDualGear(
  heroId: string,
  gearInventory: GearInstance[],
  ownedHero?: OwnedHeroData | null
): {
  damage: GearInstance | null;
  tank: GearInstance | null;
} {
  let damage: GearInstance | null = null;
  let tank: GearInstance | null = null;

  if (ownedHero?.equippedDamageId) {
    const found = gearInventory.find((g) => g.uid === ownedHero.equippedDamageId);
    if (found && GEAR_TEMPLATES[found.templateId]?.category === 'damage') {
      damage = found;
    }
  }
  if (ownedHero?.equippedTankId) {
    const found = gearInventory.find((g) => g.uid === ownedHero.equippedTankId);
    if (found && GEAR_TEMPLATES[found.templateId]?.category === 'tank') {
      tank = found;
    }
  }

  // Fallback for legacy saves referencing gear.equippedHeroId
  for (const gear of gearInventory) {
    if (gear.equippedHeroId !== heroId) continue;
    const tpl = GEAR_TEMPLATES[gear.templateId];
    if (!tpl) continue;
    if (tpl.category === 'damage' && !damage) damage = gear;
    if (tpl.category === 'tank' && !tank) tank = gear;
  }

  return { damage, tank };
}

export function syncHeroEquipmentLinks(
  ownedHeroes: Record<string, OwnedHeroData>,
  gearInventory: GearInstance[]
): {
  ownedHeroes: Record<string, OwnedHeroData>;
  gearInventory: GearInstance[];
} {
  const nextHeroes: Record<string, OwnedHeroData> = {};
  for (const [id, h] of Object.entries(ownedHeroes)) {
    nextHeroes[id] = {
      ...h,
      equippedDamageId: null,
      equippedTankId: null,
    };
  }

  const nextInventory = gearInventory.map((g) => ({ ...g }));
  const claimedGearUids = new Set<string>();

  // 1. Honor explicit hero slot links first (if valid & unclaimed)
  for (const [heroId, rawHero] of Object.entries(ownedHeroes)) {
    const hero = nextHeroes[heroId];
    if (!hero) continue;

    if (rawHero.equippedDamageId && !claimedGearUids.has(rawHero.equippedDamageId)) {
      const g = nextInventory.find((item) => item.uid === rawHero.equippedDamageId);
      const tpl = g ? GEAR_TEMPLATES[g.templateId] : null;
      if (g && tpl && tpl.category === 'damage') {
        hero.equippedDamageId = g.uid;
        g.equippedHeroId = heroId;
        claimedGearUids.add(g.uid);
      }
    }

    if (rawHero.equippedTankId && !claimedGearUids.has(rawHero.equippedTankId)) {
      const g = nextInventory.find((item) => item.uid === rawHero.equippedTankId);
      const tpl = g ? GEAR_TEMPLATES[g.templateId] : null;
      if (g && tpl && tpl.category === 'tank') {
        hero.equippedTankId = g.uid;
        g.equippedHeroId = heroId;
        claimedGearUids.add(g.uid);
      }
    }
  }

  // 2. Migrate / sync any remaining gear.equippedHeroId links (highest score wins if duplicate category)
  const candidates = nextInventory
    .filter((g) => g.equippedHeroId && !claimedGearUids.has(g.uid))
    .sort((a, b) => getGearScore(b) - getGearScore(a));

  for (const g of candidates) {
    const heroId = g.equippedHeroId;
    const hero = heroId ? nextHeroes[heroId] : null;
    const tpl = GEAR_TEMPLATES[g.templateId];
    if (!hero || !tpl) {
      g.equippedHeroId = null;
      continue;
    }
    if (tpl.category === 'damage' && !hero.equippedDamageId) {
      hero.equippedDamageId = g.uid;
      claimedGearUids.add(g.uid);
    } else if (tpl.category === 'tank' && !hero.equippedTankId) {
      hero.equippedTankId = g.uid;
      claimedGearUids.add(g.uid);
    } else {
      g.equippedHeroId = null;
    }
  }

  // 3. Ensure unclaimed items have equippedHeroId === null
  for (const g of nextInventory) {
    if (!claimedGearUids.has(g.uid)) {
      g.equippedHeroId = null;
    }
  }

  return { ownedHeroes: nextHeroes, gearInventory: nextInventory };
}

export function getHeroGearSetStatus(
  heroId: string,
  gearInventory: GearInstance[],
  ownedHero?: OwnedHeroData | null
): {
  categoryMap: Partial<Record<GearCategory, GearInstance>>;
  slotMap: Partial<Record<GearSlot, GearInstance>>;
  setCounts: Partial<Record<GearSetId, number>>;
  activeSetId: GearSetId | null;
  activeSet: GearSetDefinition | null;
} {
  const dual = getHeroEquippedDualGear(heroId, gearInventory, ownedHero);
  const categoryMap: Partial<Record<GearCategory, GearInstance>> = {};
  const slotMap: Partial<Record<GearSlot, GearInstance>> = {};
  const setCounts: Partial<Record<GearSetId, number>> = {};

  for (const gear of [dual.damage, dual.tank]) {
    if (!gear) continue;
    const tpl = GEAR_TEMPLATES[gear.templateId];
    if (!tpl) continue;
    categoryMap[tpl.category] = gear;
    slotMap[tpl.slot] = gear;
    setCounts[tpl.setId] = (setCounts[tpl.setId] ?? 0) + 1;
  }

  // Dual-slot set bonus activates when both Damage + Tank slots belong to the same set (2/2)
  let activeSetId: GearSetId | null = null;
  for (const [setId, cnt] of Object.entries(setCounts) as [GearSetId, number][]) {
    if (cnt >= 2) {
      activeSetId = setId;
      break;
    }
  }

  return {
    categoryMap,
    slotMap,
    setCounts,
    activeSetId,
    activeSet: activeSetId ? GEAR_SETS[activeSetId] : null,
  };
}

// Exclusive Infinite Tower (หอคอยไร้สิ้นสุด) equipment drop rarity scaling by towerFloor:
// Floors 1-15: High N & R, small chance SR
// Floors 16-35: Mostly R & SR, small chance SSR
// Floors 36-60: Mostly SR & SSR, small chance UR
// Floors 61+: High SSR & boosted UR
export function rollTowerGearDrop(towerFloor: number, isBoss = false): string {
  const floor = Math.max(1, Math.floor(towerFloor));
  const roll = Math.random() * 100;
  let rarity: GearRarity = 'N';

  if (floor <= 15) {
    const srChance = isBoss ? 14 : 8;
    const rChance = isBoss ? 48 : 42;
    if (roll <= srChance) rarity = 'SR';
    else if (roll <= srChance + rChance) rarity = 'R';
    else rarity = 'N';
  } else if (floor <= 35) {
    const ssrChance = isBoss ? 16 : 10;
    const srChance = isBoss ? 48 : 44;
    if (roll <= ssrChance) rarity = 'SSR';
    else if (roll <= ssrChance + srChance) rarity = 'SR';
    else rarity = 'R';
  } else if (floor <= 60) {
    const urChance = isBoss ? 16 : 10;
    const ssrChance = isBoss ? 50 : 45;
    if (roll <= urChance) rarity = 'UR';
    else if (roll <= urChance + ssrChance) rarity = 'SSR';
    else rarity = 'SR';
  } else {
    const deepBonus = Math.min(15, Math.floor((floor - 60) * 0.4));
    const urChance = Math.min(55, (isBoss ? 42 : 35) + deepBonus);
    if (roll <= urChance) rarity = 'UR';
    else rarity = 'SSR';
  }

  const pool = Object.values(GEAR_TEMPLATES).filter((t) => t.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)]?.templateId ?? 'wpn_novice_bronze';
}

export function rollWaveGearDrop(wave: number, isBoss: boolean, mode: GameMode): string | null {
  // Equipment drops EXCLUSIVELY in Infinite Tower ('InfiniteTower') — never in Endless, story, dungeon, or raid waves
  if (mode !== 'InfiniteTower') return null;
  const dropChance = isBoss ? 1.0 : 0.72;
  if (Math.random() > dropChance) return null;
  return rollTowerGearDrop(wave, isBoss);
}

export function calculateHeroStats(
  owned: OwnedHeroData,
  gearInventory: GearInstance[]
): EffectiveHeroStats {
  const def = HEROES[owned.id];
  if (!def) {
    return {
      hp: 100,
      atk: 10,
      def: 5,
      spd: 50,
      critRate: 0.05,
      critDamage: 1.5,
      ultDmgBonus: 0,
      ultStarMultiplier: 1,
      dmgReductionPct: 0,
      energyRegenMult: 1,
      combatPower: 0,
      activeSetId: null,
    };
  }

  const clampedLevel = Math.min(owned.levelCap, Math.max(1, owned.level));
  const clampedStars = Math.max(0, Math.min(MAX_HERO_STARS, Math.floor(owned.stars || 0)));
  const breakthroughTier = owned.levelCap === 80 ? 3 : owned.levelCap === 60 ? 2 : owned.levelCap === 40 ? 1 : 0;
  const rarityGrowth = RARITY_INFO[def.rarity].levelGrowth; // R: 7%, SR: 8.5%, SSR: 10.5%, UR: 14%
  const levelMult = 1 + (clampedLevel - 1) * rarityGrowth + breakthroughTier * 0.14;
  // Each Star permanently boosts HP, ATK, DEF and Ultimate Skill multiplier by +15%
  const starMult = 1 + clampedStars * HERO_STAR_BOOST_PER_LEVEL;
  const ultStarMultiplier = 1 + clampedStars * HERO_STAR_BOOST_PER_LEVEL;
  const totalMult = levelMult * starMult;

  let hp = Math.floor(def.baseHP * totalMult);
  let atk = Math.floor(def.baseATK * totalMult);
  let defStat = Math.floor(def.baseDEF * totalMult);
  let spd = Math.floor(def.baseSPD * (1 + clampedStars * 0.03));
  let critRate = def.critRate;
  let critDamage = def.critDamage;
  let ultDmgBonus = 0;
  let dmgReductionPct = 0;
  let energyRegenMult = 1;

  let gearHpPct = 0;
  let gearAtkPct = 0;
  let gearSpdPct = 0;

  // Combine stats from BOTH equipped slots (Damage Slot + Tank Slot)
  const dualGear = getHeroEquippedDualGear(owned.id, gearInventory, owned);
  for (const gear of [dualGear.damage, dualGear.tank]) {
    if (!gear) continue;
    const gs = getGearStats(gear);
    hp += gs.hp;
    atk += gs.atk;
    defStat += gs.def;
    gearHpPct += gs.hpPct;
    gearAtkPct += gs.atkPct;
    gearSpdPct += gs.spdPct;
    critRate += gs.critRateAdd;
    critDamage += gs.critDmgAdd;
    ultDmgBonus += gs.skillDmgPct;
    dmgReductionPct += gs.dmgReductionPct;
    energyRegenMult += gs.energyGainPct;
  }

  const setStatus = getHeroGearSetStatus(owned.id, gearInventory, owned);
  const activeSet = setStatus.activeSet;
  const setDefPct = activeSet ? activeSet.defPct : 0;
  if (activeSet) {
    gearHpPct += activeSet.hpPct;
    gearAtkPct += activeSet.atkPct;
    critRate += activeSet.critRateAdd;
    critDamage += activeSet.critDmgAdd;
    energyRegenMult += activeSet.energyGainPct;
  }

  hp = Math.floor(hp * (1 + gearHpPct));
  atk = Math.floor(atk * (1 + gearAtkPct));
  defStat = Math.max(1, Math.floor(defStat * (1 + setDefPct)));
  spd = Math.floor(spd * (1 + gearSpdPct));

  // Apply Hero Trait / Personality passive multipliers!
  const trait = owned.traitId ? TRAITS[owned.traitId] : null;
  if (trait) {
    const allPct = trait.allStatsPct ?? 0;
    hp = Math.floor(hp * (1 + allPct + (trait.hpPct ?? 0)));
    atk = Math.floor(atk * (1 + allPct + (trait.atkPct ?? 0)));
    defStat = Math.max(1, Math.floor(defStat * (1 + allPct + (trait.defPct ?? 0))));
    spd = Math.floor(spd * (1 + allPct + (trait.spdPct ?? 0)));
    critRate += trait.critRateAdd ?? 0;
    critDamage += trait.critDmgAdd ?? 0;
    ultDmgBonus += trait.ultDmgPct ?? 0;
    energyRegenMult += trait.energyRegenPct ?? 0;
  }

  critRate = Math.min(0.95, critRate);
  dmgReductionPct = Math.min(0.55, Math.round(dmgReductionPct * 1000) / 1000);

  const combatPower = Math.floor(
    hp * 0.25 +
      atk * 2.4 +
      defStat * 1.6 +
      spd * 1.8 +
      (def.ultimateMultiplier * ultStarMultiplier + ultDmgBonus) * 120 +
      critRate * 400 +
      critDamage * 120 +
      dmgReductionPct * 1800 +
      (activeSet ? 320 : 0)
  );

  return {
    hp,
    atk,
    def: defStat,
    spd,
    critRate,
    critDamage,
    ultDmgBonus,
    ultStarMultiplier,
    dmgReductionPct,
    energyRegenMult,
    combatPower,
    activeSetId: setStatus.activeSetId,
  };
}

export function autoEquipBestGearForHero(
  heroId: string,
  gearInventory: GearInstance[],
  allowSwapFromOthers: boolean,
  ownedHeroes?: Record<string, OwnedHeroData>
): {
  updatedInventory: GearInstance[];
  updatedOwnedHeroes?: Record<string, OwnedHeroData>;
  changedCount: number;
} {
  const next = gearInventory.map((g) => ({ ...g }));
  let changedCount = 0;

  // Evaluate complete 2-piece sets (1 Damage + 1 Tank) vs pure best-per-category
  const usable = next.filter(
    (g) => g.equippedHeroId === null || g.equippedHeroId === heroId || allowSwapFromOthers
  );

  let bestSetLoadout: Record<GearCategory, GearInstance> | null = null;
  let bestSetTotalScore = -1;

  for (const setDef of GEAR_SET_LIST) {
    const pickCategory = (cat: GearCategory): GearInstance | null => {
      const cands = usable
        .filter((g) => {
          const tpl = GEAR_TEMPLATES[g.templateId];
          return tpl && tpl.category === cat && tpl.setId === setDef.id;
        })
        .sort((a, b) => getGearScore(b) - getGearScore(a));
      return cands[0] ?? null;
    };
    const dmg = pickCategory('damage');
    const tnk = pickCategory('tank');
    if (dmg && tnk) {
      const setBonusScore = getGearScore(dmg) + getGearScore(tnk) + 850;
      if (setBonusScore > bestSetTotalScore) {
        bestSetTotalScore = setBonusScore;
        bestSetLoadout = { damage: dmg, tank: tnk };
      }
    }
  }

  // Also find highest pure score per category
  const bestPerCategory: Partial<Record<GearCategory, GearInstance>> = {};
  let bestIndividualTotalScore = 0;
  for (const cat of GEAR_CATEGORIES) {
    const cands = usable
      .filter((g) => GEAR_TEMPLATES[g.templateId]?.category === cat)
      .sort((a, b) => getGearScore(b) - getGearScore(a));
    if (cands[0]) {
      bestPerCategory[cat] = cands[0];
      bestIndividualTotalScore += getGearScore(cands[0]);
    }
  }

  const chosenByCat: Partial<Record<GearCategory, GearInstance>> =
    bestSetLoadout && bestSetTotalScore >= bestIndividualTotalScore
      ? bestSetLoadout
      : bestPerCategory;

  for (const cat of GEAR_CATEGORIES) {
    const bestGear = chosenByCat[cat];
    const currentEquipped =
      next.find((g) => g.equippedHeroId === heroId && GEAR_TEMPLATES[g.templateId]?.category === cat) ??
      null;
    if (bestGear && bestGear !== currentEquipped) {
      if (currentEquipped) currentEquipped.equippedHeroId = null;
      bestGear.equippedHeroId = heroId;
      changedCount += 1;
    }
  }

  if (ownedHeroes) {
    // Re-sync hero equippedDamageId & equippedTankId cleanly from inventory truth
    const clearedHeroes: Record<string, OwnedHeroData> = {};
    for (const [id, h] of Object.entries(ownedHeroes)) {
      clearedHeroes[id] = { ...h, equippedDamageId: null, equippedTankId: null };
    }
    const synced = syncHeroEquipmentLinks(clearedHeroes, next);
    return {
      updatedInventory: synced.gearInventory,
      updatedOwnedHeroes: synced.ownedHeroes,
      changedCount,
    };
  }

  return { updatedInventory: next, changedCount };
}

export function autoEquipBestTeam(
  ownedHeroes: Record<string, OwnedHeroData>,
  gearInventory: GearInstance[]
): {
  bestSquad: string[];
  updatedInventory: GearInstance[];
  updatedOwnedHeroes: Record<string, OwnedHeroData>;
  totalCP: number;
} {
  const ranked = Object.values(ownedHeroes)
    .map((h) => ({
      id: h.id,
      baseCP: calculateHeroStats(h, []).combatPower,
    }))
    .sort((a, b) => (b.baseCP === a.baseCP ? a.id.localeCompare(b.id) : b.baseCP - a.baseCP));

  const bestSquad = ranked.slice(0, 4).map((r) => r.id);
  let inv = gearInventory.map((g) => ({ ...g, equippedHeroId: null as string | null }));

  for (const heroId of bestSquad) {
    const res = autoEquipBestGearForHero(heroId, inv, false);
    inv = res.updatedInventory;
  }

  const clearedHeroes: Record<string, OwnedHeroData> = {};
  for (const [id, h] of Object.entries(ownedHeroes)) {
    clearedHeroes[id] = { ...h, equippedDamageId: null, equippedTankId: null };
  }
  const synced = syncHeroEquipmentLinks(clearedHeroes, inv);

  let totalCP = 0;
  for (const heroId of bestSquad) {
    const owned = synced.ownedHeroes[heroId];
    if (owned) totalCP += calculateHeroStats(owned, synced.gearInventory).combatPower;
  }

  return {
    bestSquad,
    updatedInventory: synced.gearInventory,
    updatedOwnedHeroes: synced.ownedHeroes,
    totalCP,
  };
}

export function getExpNeeded(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.35));
}

// ==================== DAILY / WEEKLY QUESTS, REDEEM CODES & 7-DAY LOGIN ====================

export const DAILY_QUESTS: QuestDefinition[] = [
  {
    id: 'daily_kills_30',
    category: 'daily',
    titleThai: 'กำจัดศัตรู 30 ตัว',
    metric: 'enemiesKilled',
    target: 30,
    rewardGems: 50,
  },
  {
    id: 'daily_waves_5',
    category: 'daily',
    titleThai: 'ผ่านเวฟ 5 ครั้ง',
    metric: 'wavesCleared',
    target: 5,
    rewardGold: 500,
  },
  {
    id: 'daily_upgrade_1',
    category: 'daily',
    titleThai: 'อัปเกรดฮีโร่หรืออุปกรณ์ 1 ครั้ง',
    metric: 'anyUpgrades',
    target: 1,
    rewardGems: 30,
  },
  {
    id: 'daily_summon_1',
    category: 'daily',
    titleThai: 'อัญเชิญฮีโร่ 1 ครั้ง',
    metric: 'summons',
    target: 1,
    rewardGems: 50,
  },
];

export const WEEKLY_QUESTS: QuestDefinition[] = [
  {
    id: 'weekly_boss_5',
    category: 'weekly',
    titleThai: 'กำจัดบอส 5 ตัว',
    metric: 'bossesKilled',
    target: 5,
    rewardGems: 300,
  },
  {
    id: 'weekly_waves_40',
    category: 'weekly',
    titleThai: 'ผ่านเวฟ 40 ครั้ง',
    metric: 'wavesCleared',
    target: 40,
    rewardGold: 3000,
  },
  {
    id: 'weekly_summon_10',
    category: 'weekly',
    titleThai: 'อัญเชิญฮีโร่ 10 ครั้ง',
    metric: 'summons',
    target: 10,
    rewardGems: 300,
  },
  {
    id: 'weekly_upgrade_10',
    category: 'weekly',
    titleThai: 'อัปเกรดฮีโร่ 10 ครั้ง',
    metric: 'heroUpgrades',
    target: 10,
    rewardGems: 200,
  },
];

export const REDEEM_CODES: Record<string, RedeemCodeDefinition> = {
  welcome: {
    code: 'welcome',
    titleThai: 'ของขวัญต้อนรับผู้เล่นใหม่',
    gems: 300,
    gold: 1000,
  },
};

export const SEVEN_DAY_LOGIN_REWARDS: LoginRewardDefinition[] = [
  { day: 1, type: 'gems', amount: 150, labelThai: '150 เพชร', sublabelThai: 'เพชรเริ่มต้น' },
  { day: 2, type: 'gold', amount: 1500, labelThai: '1,500 ทอง', sublabelThai: 'ทุนอัปเลเวล' },
  { day: 3, type: 'gems', amount: 200, labelThai: '200 เพชร', sublabelThai: 'เพชรอัญเชิญ' },
  { day: 4, type: 'gold', amount: 3000, labelThai: '3,000 ทอง', sublabelThai: 'เสบียงนักรบ' },
  { day: 5, type: 'gems', amount: 300, labelThai: '300 เพชร', sublabelThai: 'โบนัสกลางสัปดาห์' },
  { day: 6, type: 'gold', amount: 5000, labelThai: '5,000 ทอง', sublabelThai: 'คลังทองคำ' },
  {
    day: 7,
    type: 'ssr_hero',
    amount: 1,
    labelThai: 'สุ่มรับฮีโร่ระดับ SSR ฟรี 1 ตัว',
    sublabelThai: 'รางวัลใหญ่ประจำสัปดาห์!',
  },
];

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalIsoWeekKey(now: Date = new Date()): string {
  // Compute ISO-8601 Monday-start week key based on local calendar date
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayNum = (localMidnight.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  localMidnight.setDate(localMidnight.getDate() - dayNum + 3); // Thursday of this ISO week
  const isoYear = localMidnight.getFullYear();
  const firstThursday = new Date(isoYear, 0, 4);
  const firstDayNum = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNum + 3);
  const weekNo =
    1 + Math.round((localMidnight.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return `${isoYear}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialQuestProgress(now: Date = new Date()): QuestProgressState {
  return {
    dailyDateKey: getLocalDateKey(now),
    weeklyWeekKey: getLocalIsoWeekKey(now),
    dailyProgress: {},
    weeklyProgress: {},
    dailyClaimedIds: [],
    weeklyClaimedIds: [],
  };
}

export function refreshQuestResets(profile: PlayerProfile, now: Date = new Date()): PlayerProfile {
  const todayKey = getLocalDateKey(now);
  const weekKey = getLocalIsoWeekKey(now);
  const cur = profile.quests ?? createInitialQuestProgress(now);
  const needDailyReset = cur.dailyDateKey !== todayKey;
  const needWeeklyReset = cur.weeklyWeekKey !== weekKey;
  if (!needDailyReset && !needWeeklyReset) {
    return profile;
  }
  return {
    ...profile,
    quests: {
      dailyDateKey: todayKey,
      weeklyWeekKey: weekKey,
      dailyProgress: needDailyReset ? {} : cur.dailyProgress,
      weeklyProgress: needWeeklyReset ? {} : cur.weeklyProgress,
      dailyClaimedIds: needDailyReset ? [] : cur.dailyClaimedIds,
      weeklyClaimedIds: needWeeklyReset ? [] : cur.weeklyClaimedIds,
    },
  };
}

export function incrementQuestMetrics(
  profile: PlayerProfile,
  deltas: Partial<Record<QuestMetricKey, number>>,
  now: Date = new Date()
): PlayerProfile {
  const refreshed = refreshQuestResets(profile, now);
  const nextDaily = { ...refreshed.quests.dailyProgress };
  const nextWeekly = { ...refreshed.quests.weeklyProgress };

  const dailyKeys: QuestMetricKey[] = ['enemiesKilled', 'wavesCleared', 'anyUpgrades', 'summons'];
  const weeklyKeys: QuestMetricKey[] = ['bossesKilled', 'wavesCleared', 'summons', 'heroUpgrades'];

  for (const key of dailyKeys) {
    const add = deltas[key] ?? 0;
    if (add > 0) {
      nextDaily[key] = (nextDaily[key] ?? 0) + add;
    }
  }
  for (const key of weeklyKeys) {
    const add = deltas[key] ?? 0;
    if (add > 0) {
      nextWeekly[key] = (nextWeekly[key] ?? 0) + add;
    }
  }

  return {
    ...refreshed,
    quests: {
      ...refreshed.quests,
      dailyProgress: nextDaily,
      weeklyProgress: nextWeekly,
    },
  };
}

export function getClaimableQuestCount(profile: PlayerProfile, now: Date = new Date()): number {
  const fresh = refreshQuestResets(profile, now);
  let count = 0;
  for (const q of DAILY_QUESTS) {
    const progress = fresh.quests.dailyProgress[q.metric] ?? 0;
    if (progress >= q.target && !fresh.quests.dailyClaimedIds.includes(q.id)) {
      count += 1;
    }
  }
  for (const q of WEEKLY_QUESTS) {
    const progress = fresh.quests.weeklyProgress[q.metric] ?? 0;
    if (progress >= q.target && !fresh.quests.weeklyClaimedIds.includes(q.id)) {
      count += 1;
    }
  }
  return count;
}

export function canClaimDailyLogin(profile: PlayerProfile, now: Date = new Date()): boolean {
  if (profile.loginDayCount >= SEVEN_DAY_LOGIN_REWARDS.length) return false;
  return profile.lastLoginClaimDate !== getLocalDateKey(now);
}

export function createStarterProfile(): PlayerProfile {
  return {
    gems: 100,
    gold: 100,
    level: 1,
    exp: 0,
    pityCount: 0,
    urPityCount: 0,
    totalPulls: 0,
    highestWave: 1,
    towerFloor: 1,
    campaignStage: 1,
    maxStoryChapter: 1,
    maxStoryStage: 1,
    clearedStoryStages: [],
    enhancementStones: 0,
    traitTokens: 0,
    soulShards: 0,
    starFragments: 0,
    elementalStones: {
      Fire: 0,
      Water: 0,
      Wind: 0,
      Light: 0,
      Dark: 0,
    },
    ownedHeroes: {
      GoldenWarrior: {
        id: 'GoldenWarrior',
        level: 1,
        levelCap: 20,
        stars: 0,
        copies: 0,
        shards: 0,
        traitId: null,
        equippedDamageId: null,
        equippedTankId: null,
      },
    },
    gearInventory: [],
    equippedSquad: ['GoldenWarrior'],
    quests: createInitialQuestProgress(),
    redeemedCodes: [],
    loginDayCount: 0,
    lastLoginClaimDate: null,
    eventLelouchClaimed: false,
    settings: {
      speed: 1,
      autoBattle: true,
      autoSalvageRSR: false,
    },
  };
}

export const STORAGE_KEY = 'anime_pixel_moon_legends_save_v6';

function resolveHeroId(rawId: string): string | null {
  if (HEROES[rawId]) return rawId;
  const mapped = LEGACY_HERO_ID_MAP[rawId];
  return mapped && HEROES[mapped] ? mapped : null;
}

function resolveGearTemplateId(rawId: string): string | null {
  if (GEAR_TEMPLATES[rawId]) return rawId;
  const mapped = LEGACY_GEAR_TEMPLATE_MAP[rawId];
  return mapped && GEAR_TEMPLATES[mapped] ? mapped : null;
}

function sanitizeQuestProgressRecord(
  raw: unknown
): Partial<Record<QuestMetricKey, number>> {
  const out: Partial<Record<QuestMetricKey, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const keys: QuestMetricKey[] = [
    'enemiesKilled',
    'wavesCleared',
    'anyUpgrades',
    'summons',
    'bossesKilled',
    'heroUpgrades',
  ];
  const src = raw as Record<string, unknown>;
  for (const k of keys) {
    const val = Number(src[k]);
    if (Number.isFinite(val) && val > 0) {
      out[k] = Math.floor(val);
    }
  }
  return out;
}

export function normalizeProfile(raw: unknown): PlayerProfile {
  const base = createStarterProfile();
  try {
    if (!raw || typeof raw !== 'object') return base;
    const parsed = raw as Partial<PlayerProfile>;

    const validOwned: Record<string, OwnedHeroData> = {};
    if (parsed.ownedHeroes && typeof parsed.ownedHeroes === 'object') {
      for (const [rawId, data] of Object.entries(parsed.ownedHeroes)) {
        const id = resolveHeroId(rawId);
        if (id && data && typeof data === 'object') {
          const cap =
            data.levelCap === 40 || data.levelCap === 60 || data.levelCap === 80 ? data.levelCap : 20;
          const prev = validOwned[id];
          const parsedStars = Number.isFinite(Number(data.stars))
            ? Math.max(0, Math.min(MAX_HERO_STARS, Math.floor(Number(data.stars))))
            : 0;
          const legacyCopies = Math.max(0, Math.floor(Number(data.copies) || 0));
          const parsedShards = Number.isFinite(Number((data as Partial<OwnedHeroData>).shards))
            ? Math.max(0, Math.floor(Number((data as Partial<OwnedHeroData>).shards)))
            : legacyCopies * HERO_DUPLICATE_SHARDS;
          validOwned[id] = {
            id,
            level: Math.max(prev?.level ?? 1, Math.min(cap, Math.max(1, Number(data.level) || 1))),
            levelCap: prev ? (Math.max(prev.levelCap, cap) as 20 | 40 | 60 | 80) : cap,
            stars: prev ? Math.max(prev.stars, parsedStars) : parsedStars,
            copies: (prev?.copies ?? 0) + legacyCopies,
            shards: (prev?.shards ?? 0) + parsedShards,
            traitId: data.traitId && TRAITS[data.traitId] ? data.traitId : (prev?.traitId ?? null),
            equippedDamageId:
              typeof (data as Partial<OwnedHeroData>).equippedDamageId === 'string'
                ? (data as Partial<OwnedHeroData>).equippedDamageId
                : (prev?.equippedDamageId ?? null),
            equippedTankId:
              typeof (data as Partial<OwnedHeroData>).equippedTankId === 'string'
                ? (data as Partial<OwnedHeroData>).equippedTankId
                : (prev?.equippedTankId ?? null),
          };
        }
      }
    }
    const rawOwnedHeroes = Object.keys(validOwned).length > 0 ? validOwned : base.ownedHeroes;

    const validSquadSet = new Set<string>();
    const validSquad: string[] = [];
    if (Array.isArray(parsed.equippedSquad)) {
      for (const rawId of parsed.equippedSquad) {
        const id = resolveHeroId(String(rawId ?? ''));
        if (id && rawOwnedHeroes[id] && !validSquadSet.has(id) && validSquad.length < 4) {
          validSquadSet.add(id);
          validSquad.push(id);
        }
      }
    }
    const equippedSquad =
      validSquad.length > 0 ? validSquad : Object.keys(rawOwnedHeroes).slice(0, 4);

    // Migrate & deduplicate dual-slot occupancy (1 Damage + 1 Tank per hero, unique gear uid per hero)
    const rawMigratedGear: GearInstance[] = [];
    if (Array.isArray(parsed.gearInventory)) {
      for (const g of parsed.gearInventory) {
        if (!g || typeof g !== 'object') continue;
        const tplId = resolveGearTemplateId(String(g?.templateId ?? ''));
        if (!tplId) continue;
        const mappedHero = g.equippedHeroId ? resolveHeroId(String(g.equippedHeroId)) : null;
        const finalHero: string | null =
          mappedHero && rawOwnedHeroes[mappedHero] ? mappedHero : null;
        const lv = Math.max(0, Math.min(MAX_GEAR_LEVEL, Math.floor(Number(g.level) || 0)));
        rawMigratedGear.push({
          uid: typeof g.uid === 'string' && g.uid ? g.uid : `gear-${Math.random().toString(36).slice(2, 9)}`,
          templateId: tplId,
          level: lv,
          limitBroken: Boolean((g as GearInstance).limitBroken) || lv > GEAR_LIMIT_BREAK_LEVEL,
          equippedHeroId: finalHero,
        });
      }
    }

    const syncedEquipment = syncHeroEquipmentLinks(
      rawOwnedHeroes,
      Array.isArray(parsed.gearInventory) ? rawMigratedGear : base.gearInventory
    );
    const ownedHeroes = syncedEquipment.ownedHeroes;
    const migratedGear = syncedEquipment.gearInventory;

    const rawQuests = parsed.quests && typeof parsed.quests === 'object' ? parsed.quests : null;
    const normalizedQuests: QuestProgressState = {
      dailyDateKey:
        typeof rawQuests?.dailyDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawQuests.dailyDateKey)
          ? rawQuests.dailyDateKey
          : base.quests.dailyDateKey,
      weeklyWeekKey:
        typeof rawQuests?.weeklyWeekKey === 'string' && /^\d{4}-W\d{2}$/.test(rawQuests.weeklyWeekKey)
          ? rawQuests.weeklyWeekKey
          : base.quests.weeklyWeekKey,
      dailyProgress: sanitizeQuestProgressRecord(rawQuests?.dailyProgress),
      weeklyProgress: sanitizeQuestProgressRecord(rawQuests?.weeklyProgress),
      dailyClaimedIds: Array.isArray(rawQuests?.dailyClaimedIds)
        ? rawQuests.dailyClaimedIds.filter((x): x is string => typeof x === 'string')
        : [],
      weeklyClaimedIds: Array.isArray(rawQuests?.weeklyClaimedIds)
        ? rawQuests.weeklyClaimedIds.filter((x): x is string => typeof x === 'string')
        : [],
    };

    const normalizedRedeemed = Array.isArray(parsed.redeemedCodes)
      ? Array.from(
          new Set(
            parsed.redeemedCodes
              .filter((c): c is string => typeof c === 'string')
              .map((c) => c.trim().toLowerCase())
              .filter(Boolean)
          )
        )
      : [];

    const normalizedLoginDayCount = Math.max(
      0,
      Math.min(SEVEN_DAY_LOGIN_REWARDS.length, Math.floor(Number(parsed.loginDayCount) || 0))
    );
    const normalizedLastLoginDate =
      typeof parsed.lastLoginClaimDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastLoginClaimDate)
        ? parsed.lastLoginClaimDate
        : null;

    const normalized: PlayerProfile = {
      ...base,
      gems: Math.max(0, Math.floor(Number(parsed.gems ?? base.gems) || 0)),
      gold: Math.max(0, Math.floor(Number(parsed.gold ?? base.gold) || 0)),
      level: Math.max(1, Math.floor(Number(parsed.level ?? base.level) || 1)),
      exp: Math.max(0, Math.floor(Number(parsed.exp ?? base.exp) || 0)),
      pityCount: Math.max(0, Math.floor(Number(parsed.pityCount ?? base.pityCount) || 0)),
      urPityCount: Math.max(0, Math.floor(Number(parsed.urPityCount) || 0)),
      totalPulls: Math.max(0, Math.floor(Number(parsed.totalPulls ?? base.totalPulls) || 0)),
      highestWave: Math.max(1, Math.floor(Number(parsed.highestWave ?? base.highestWave) || 1)),
      towerFloor: Math.max(
        1,
        Math.floor(Number(parsed.towerFloor ?? parsed.highestWave ?? base.towerFloor) || 1)
      ),
      campaignStage: Math.max(1, Math.floor(Number(parsed.campaignStage ?? base.campaignStage) || 1)),
      maxStoryChapter: Math.max(
        1,
        Math.min(STORY_CHAPTER_COUNT, Math.floor(Number(parsed.maxStoryChapter ?? base.maxStoryChapter) || 1))
      ),
      maxStoryStage: Math.max(
        1,
        Math.min(
          STORY_STAGES_PER_CHAPTER,
          Math.floor(Number(parsed.maxStoryStage ?? base.maxStoryStage) || 1)
        )
      ),
      clearedStoryStages: Array.isArray(parsed.clearedStoryStages)
        ? Array.from(
            new Set(
              parsed.clearedStoryStages.filter(
                (id): id is string => typeof id === 'string' && /^[1-6]-[1-6]$/.test(id)
              )
            )
          )
        : [],
      enhancementStones: Math.max(
        0,
        Math.floor(Number(parsed.enhancementStones ?? base.enhancementStones) || 0)
      ),
      traitTokens: Math.max(0, Math.floor(Number(parsed.traitTokens ?? base.traitTokens) || 0)),
      soulShards: Math.max(0, Math.floor(Number(parsed.soulShards ?? base.soulShards) || 0)),
      starFragments: Math.max(0, Math.floor(Number(parsed.starFragments ?? base.starFragments) || 0)),
      elementalStones: {
        Fire: Math.max(0, Math.floor(Number(parsed.elementalStones?.Fire ?? base.elementalStones.Fire) || 0)),
        Water: Math.max(0, Math.floor(Number(parsed.elementalStones?.Water ?? base.elementalStones.Water) || 0)),
        Wind: Math.max(0, Math.floor(Number(parsed.elementalStones?.Wind ?? base.elementalStones.Wind) || 0)),
        Light: Math.max(0, Math.floor(Number(parsed.elementalStones?.Light ?? base.elementalStones.Light) || 0)),
        Dark: Math.max(0, Math.floor(Number(parsed.elementalStones?.Dark ?? base.elementalStones.Dark) || 0)),
      },
      ownedHeroes,
      gearInventory: Array.isArray(parsed.gearInventory) ? migratedGear : base.gearInventory,
      equippedSquad,
      quests: normalizedQuests,
      redeemedCodes: normalizedRedeemed,
      loginDayCount: normalizedLoginDayCount,
      lastLoginClaimDate: normalizedLastLoginDate,
      eventLelouchClaimed: Boolean(parsed.eventLelouchClaimed),
      settings: {
        speed: parsed.settings?.speed === 2 || parsed.settings?.speed === 3 ? parsed.settings.speed : 1,
        autoBattle: parsed.settings?.autoBattle !== false,
        autoSalvageRSR: Boolean(parsed.settings?.autoSalvageRSR),
      },
    };

    return refreshQuestResets(normalized);
  } catch {
    return base;
  }
}

export function loadSavedProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createStarterProfile();
    const parsed = JSON.parse(raw) as unknown;
    return normalizeProfile(parsed);
  } catch {
    return createStarterProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}
