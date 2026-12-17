// Exact TypeScript mirror of HeroConfig.lua, GearConfig.lua, and TeamOptimizer.lua
// Includes: 1.00% UR / 150 UR Pity, Hero Trait System, Auto-Salvage & 1★-6★ Star Limit-Break,
// Level Cap Breakthrough (20/40/60 -> 80) with Elemental Stones, and Elemental Raid Mode.

import { EquipmentManager } from './rpg/equipmentManager';
import type {
  BossRaidId,
  DifficultyTier,
  EquipmentData,
  HeroSkillLevels,
  SummonHistoryEntry,
  TeamPreset,
} from './rpg/types';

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
  | 'CrescentLotusSwordDance'
  | 'GodKamehamehaUltimate'
  | 'SolarEclipseCataclysm'
  | 'CelestialScalesOfJudgment'
  | 'AutonomousKamehameha'
  | 'PhoenixAscension20F';

import type { ItemSheetSliceKey } from './itemSheetTexture';

export type GearSlot = 'Weapon' | 'Armor' | 'Relic';
export type GearCategory = 'damage' | 'tank';
export type GearSlotType = 'offense' | 'tank' | 'accessory';
export type GearRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';
export type GearSetId =
  | 'NoviceTraveler'
  | 'VanguardIron'
  | 'ArcaneMystic'
  | 'SunfirePaladin'
  | 'ShadowMonarch'
  | 'CelestialArchangel';
export type GameMode =
  | 'Endless'
  | 'InfiniteTower'
  | 'Campaign'
  | 'Dungeon'
  | 'BossRaid'
  | 'ElementDungeon'
  | 'ElementalRaid'
  | 'LightEvoDungeon'
  | 'GearDungeon'
  | 'WorldBoss';
export type RaidDifficulty = 'Normal' | 'Hard' | 'Hell';
export type TraitRarity = 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
export type HeroRole = 'tank' | 'fighter' | 'caster' | 'support' | 'marksman' | 'assassin';

export const HERO_ROLE_ORDER: HeroRole[] = [
  'tank',
  'fighter',
  'caster',
  'support',
  'marksman',
  'assassin',
];

export const HERO_ROLE_INFO: Record<
  HeroRole,
  {
    id: HeroRole;
    nameThai: string;
    shortThai: string;
    iconUrl: string;
    combatTraitThai: string;
    colorHex: string;
    badgeClass: string;
  }
> = {
  tank: {
    id: 'tank',
    nameThai: 'แทงค์',
    shortThai: 'แทงค์',
    iconUrl: '/assets/roles/role_tank.png',
    combatTraitThai: 'แนวหน้าทนทานสูง · รับดาเมจแทนทีม',
    colorHex: '#60A5FA',
    badgeClass: 'border-sky-400/55 bg-sky-500/15 text-sky-200',
  },
  fighter: {
    id: 'fighter',
    nameThai: 'ไฟเตอร์',
    shortThai: 'ไฟเตอร์',
    iconUrl: '/assets/roles/role_fighter.png',
    combatTraitThai: 'ต่อสู้ประชิดสมดุล · ดาเมจ & ยืนระยะ',
    colorHex: '#FB923C',
    badgeClass: 'border-orange-400/55 bg-orange-500/15 text-orange-200',
  },
  caster: {
    id: 'caster',
    nameThai: 'แคสเตอร์',
    shortThai: 'แคสเตอร์',
    iconUrl: '/assets/roles/role_caster.png',
    combatTraitThai: 'จอมเวทระยะไกล · สกิลรุนแรง & ควบคุมสนาม',
    colorHex: '#C084FC',
    badgeClass: 'border-purple-400/55 bg-purple-500/15 text-purple-200',
  },
  support: {
    id: 'support',
    nameThai: 'ซัพพอร์ต',
    shortThai: 'ซัพพอร์ต',
    iconUrl: '/assets/roles/role_support.png',
    combatTraitThai: 'สนับสนุนทีม · ฟื้นฟู HP & บัฟเกราะ',
    colorHex: '#34D399',
    badgeClass: 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200',
  },
  marksman: {
    id: 'marksman',
    nameThai: 'มาร์กแมน',
    shortThai: 'มาร์กแมน',
    iconUrl: '/assets/roles/role_marksman.png',
    combatTraitThai: 'โจมตีระยะไกลต่อเนื่อง · คริติคอลแม่นยำ',
    colorHex: '#FACC15',
    badgeClass: 'border-amber-400/55 bg-amber-500/15 text-amber-200',
  },
  assassin: {
    id: 'assassin',
    nameThai: 'แอซซาซิน',
    shortThai: 'แอซซาซิน',
    iconUrl: '/assets/roles/role_assassin.png',
    combatTraitThai: 'สังหารว่องไว · คริดาเมจ & สปีดสูงมาก',
    colorHex: '#F43F5E',
    badgeClass: 'border-rose-400/55 bg-rose-500/15 text-rose-200',
  },
};

export interface TraitDefinition {
  id: string;
  nameThai: string;
  nameEng: string;
  rarity: TraitRarity;
  iconUrl: string;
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
  lifestealPct?: number;
  skillCooldownRedPct?: number;
  healShieldPct?: number;
}

export interface HeroDefinition {
  id: string;
  spriteRow: number; // Row 0-14 on the 15-Hero x 5-Frame Master Sprite Sheet, 15+ standalone sheets
  nameThai: string;
  nameEn?: string;
  titleThai: string;
  titleEn?: string;
  loreThai?: string;
  loreEn?: string;
  rarity: RarityType;
  element: ElementType;
  role: HeroRole;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  roleThai: string;
  roleEn?: string;
  passiveNameThai: string;
  passiveNameEn?: string;
  passiveDescThai: string;
  passiveDescEn?: string;
  baseHP: number;
  baseATK: number;
  baseDEF: number;
  baseSPD: number;
  critRate: number;
  critDamage: number;
  ultimateNameThai: string;
  ultimateNameEn?: string;
  ultimateDescThai: string;
  ultimateDescEn?: string;
  ultimateMultiplier: number;
  ultimateTargetType: 'Single' | 'LinePierce' | 'AllEnemies' | 'TeamHealAndStrike';
  ultimateVfx: UltimateVfxType;
  accentHex: string;
  secondaryHex: string;
  /** Optional official high-res splash illustration URL (e.g. Kaelth, Fenghuang) */
  splashUrl?: string;
  /** Optional portrait image URL cropped cleanly for UI thumbnails */
  portraitUrl?: string;
  /** CSS object-position for face/upper-body portrait crops (default '50% 10%') */
  portraitObjectPosition?: string;
  gachaExcluded?: boolean;
  /** True for Time-Limited UR heroes obtainable exclusively from their active Limited Banner */
  limitedExclusive?: boolean;
}

export interface OwnedHeroData {
  id: string;
  level: number;
  levelCap: 20 | 40 | 60 | 80;
  stars: number; // 0 to 6
  copies: number; // Legacy duplicate counter (kept for save migration)
  shards: number; // Hero Shards (ชิ้นส่วนฮีโร่: +10 per duplicate)
  traitId: string | null;
  equippedDamageId?: string | null; // Slot 1: ช่องโจมตี (OFFENSE - Weapons)
  equippedTankId?: string | null; // Slot 2: ช่องป้องกัน (TANK - Armor)
  equippedAccessoryId?: string | null; // Slot 3: ช่องของตกแต่ง (ACCESSORY - Relics)
  /** Phase 3: 5-Slot RPG Skill Levels (Lv.1..10 each) */
  skillLevels?: HeroSkillLevels;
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
  slotType: GearSlotType;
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
  gokuEvoStone: '/assets/ui/icon_evo_stone_goku.png',
  awakeStone: '/assets/ui/icon_awake_stone.png',
  evoKey: '/assets/ui/icon_evo_key.png',
  limitedTicket: '/assets/items/item_limited_ticket.png',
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
  evoStoneGoku: '/assets/ui/icon_evo_stone_goku.png',
  awakeStone: '/assets/ui/icon_awake_stone.png',
  evoKey: '/assets/ui/icon_evo_key.png',
  evoDungeon: '/assets/ui/icon_evo_dungeon.png',
  battleLog: '/assets/ui/icon_battle_log.png',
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
  storyChapters: {
    7: '/assets/bg/bg_chapter7.png',
    8: '/assets/bg/bg_chapter8.png',
    9: '/assets/bg/bg_chapter9.png',
    10: '/assets/bg/bg_chapter10.png',
  } as Record<number, string>,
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
  STAGE_BACKGROUNDS.storyChapters[7],
  STAGE_BACKGROUNDS.storyChapters[8],
  STAGE_BACKGROUNDS.storyChapters[9],
  STAGE_BACKGROUNDS.storyChapters[10],
];

export interface StoryChapterDefinition {
  chapter: number; // 1..10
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

export const STORY_CHAPTER_COUNT = 10;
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
    stageFirstClearGems: 50,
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
    stageFirstClearGems: 55,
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
    stageFirstClearGems: 65,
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
    stageFirstClearGems: 75,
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
    stageFirstClearGems: 85,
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
  {
    chapter: 7,
    titleThai: 'บทที่ 7: นครลอยฟ้าแห่งสายฟ้า',
    subtitleThai: 'เกาะศิลาขาวลอยฟ้าและเสาสายฟ้าสีทองกลางพายุเมฆ',
    element: 'Wind',
    backdropUrl: STAGE_BACKGROUNDS.storyChapters[7],
    isBrightBackdrop: true,
    bossNameThai: 'จักรพรรดิอัสนีบาตผู้ครองเวหา',
    bossSpriteRow: 10,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'LightningBolt',
    bossAccentHex: '#FACC15',
    stageFirstClearGems: 120,
    bossFirstClearGems: 600,
  },
  {
    chapter: 8,
    titleThai: 'บทที่ 8: แดนเหมันต์นิรันดร์',
    subtitleThai: 'ธารน้ำแข็งคริสตัลและซากวิหารใต้แสงออโรรา',
    element: 'Water',
    backdropUrl: STAGE_BACKGROUNDS.storyChapters[8],
    isBrightBackdrop: false,
    bossNameThai: 'ราชินีเหมันต์นิรันดร์กาล',
    bossSpriteRow: 7,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'EnergyOrb',
    bossAccentHex: '#38BDF8',
    stageFirstClearGems: 145,
    bossFirstClearGems: 700,
  },
  {
    chapter: 9,
    titleThai: 'บทที่ 9: ห้วงลึกนรกอเวจี',
    subtitleThai: 'สะพานหินออบซิเดียนเหนือลาวาเดือดและประตูนรก',
    element: 'Fire',
    backdropUrl: STAGE_BACKGROUNDS.storyChapters[9],
    isBrightBackdrop: false,
    bossNameThai: 'จอมมารออบซิเดียนแห่งอเวจี',
    bossSpriteRow: 14,
    bossAttackType: 'Melee',
    bossProjectileStyle: 'None',
    bossAccentHex: '#F97316',
    stageFirstClearGems: 170,
    bossFirstClearGems: 850,
  },
  {
    chapter: 10,
    titleThai: 'บทที่ 10: บัลลังก์แห่งพระเจ้า',
    subtitleThai: 'มหาวิหารดาราสวรรค์และบัลลังก์แห่งแสงนิรันดร์',
    element: 'Light',
    backdropUrl: STAGE_BACKGROUNDS.storyChapters[10],
    isBrightBackdrop: true,
    bossNameThai: 'มหาเทพผู้สร้างแห่งดาราจักร',
    bossSpriteRow: 11,
    bossAttackType: 'Ranged',
    bossProjectileStyle: 'LightningBolt',
    bossAccentHex: '#FDE047',
    stageFirstClearGems: 200,
    bossFirstClearGems: 1000,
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
  return (c - 1) * STORY_STAGES_PER_CHAPTER + s; // 1..60
}

export function formatStoryChapterStageLabel(rawIndex: number): string {
  const n = Math.max(1, Math.floor(Number(rawIndex) || 1));
  if (n <= STORY_CHAPTER_COUNT * STORY_STAGES_PER_CHAPTER) {
    const ch = Math.floor((n - 1) / STORY_STAGES_PER_CHAPTER) + 1;
    const st = ((n - 1) % STORY_STAGES_PER_CHAPTER) + 1;
    return `${ch}-${st}`;
  }
  return `${n}`;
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

  // 2.5 Light-Element Evolution Dungeon uses the Radiant Light Sanctuary backdrop
  if (mode === 'LightEvoDungeon') {
    return { url: STAGE_BACKGROUNDS.bossByElement.Light, isBrightBackdrop: true };
  }

  // 2.6 Equipment Farming Dungeon (Ancient Armory) uses the Fire/Forge Citadel backdrop or Dark Moonlit Castle
  if (mode === 'GearDungeon') {
    return { url: STAGE_BACKGROUNDS.infiniteTower, isBrightBackdrop: false };
  }

  // 2.7 Synchronized Global World Boss uses the Apocalyptic Dark-Cosmic Obsidian Citadel backdrop
  if (mode === 'WorldBoss') {
    return { url: WORLD_BOSS_CONFIG.bannerUrl, isBrightBackdrop: false };
  }

  // 3. Boss waves, Boss Raid, Element Dungeon & Elemental Raid match active Boss's element
  if (
    (mode === 'ElementalRaid' || mode === 'BossRaid' || mode === 'ElementDungeon' || isBossWave) &&
    bossElement
  ) {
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
  instanceId?: string;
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
  lifestealPct: number;
  skillCooldownRedPct: number;
  healShieldPct: number;
  combatPower: number;
  activeSetId: GearSetId | null;
}

export type ElementalStoneBag = Record<ElementType, number>;

export type QuestCategory = 'repeatable' | 'milestones' | 'daily';
export type QuestMetricKey =
  | 'enemiesKilled'
  | 'wavesCleared'
  | 'anyUpgrades'
  | 'summons'
  | 'bossesKilled'
  | 'heroUpgrades';

export interface QuestDefinition {
  id: string;
  category: 'daily' | 'weekly';
  titleThai: string;
  metric: QuestMetricKey;
  target: number;
  rewardGems: number;
  rewardGold?: number;
}

export interface OnlineDailyQuestDefinition {
  id: string;
  minutes: number;
  targetSeconds: number;
  titleThai: string;
  rewardGems: number;
}

export interface StoryMilestoneQuestDefinition {
  id: string;
  chapter: number;
  stageId: string;
  titleThai: string;
  subtitleThai: string;
  rewardGems: number;
}

export interface RepeatableLoopQuestDefinition {
  id: 'repeatable_dungeon' | 'repeatable_kills' | 'repeatable_summons';
  titleThai: string;
  subtitleThai: string;
  stepTarget: number;
  rewardGems: number;
}

export interface QuestProgressState {
  dailyDateKey: string; // Local YYYY-MM-DD (resets at 00:00)
  weeklyWeekKey: string; // Local ISO week YYYY-Www (resets Monday 00:00)
  dailyProgress: Partial<Record<QuestMetricKey, number>>;
  weeklyProgress: Partial<Record<QuestMetricKey, number>>;
  dailyClaimedIds: string[];
  weeklyClaimedIds: string[];
  damageTierClaimed: number; // Cumulative damage quest tier claimed (0, 1, 2...)
  dungeonLoopClaimed: number; // Repeatable every 10 dungeon clears claimed count
  killsLoopClaimed: number; // Repeatable every 100 enemy kills claimed count
  summonsLoopClaimed: number; // Repeatable every 10 Gacha summons claimed count
  onlineDailyClaimedIds: string[]; // Daily online minute milestone IDs claimed today
  milestoneClaimedIds: string[]; // Story chapter completion milestone IDs claimed
}

export interface RedeemCodeDefinition {
  code: string;
  titleThai: string;
  gems: number;
  gold: number;
  evoKeys?: number;
  unlockAllHeroes?: boolean;
  unlockHeroId?: string;
}

export const COLLECTION_REWARD_GEMS: Record<RarityType, number> = {
  R: 50,
  SR: 100,
  SSR: 200,
  UR: 500,
  SECRET: 800,
};

export interface LoginRewardDefinition {
  day: number; // 1..7
  type: 'gems' | 'gold' | 'ssr_hero';
  amount: number;
  labelThai: string;
  sublabelThai?: string;
}

export interface PlayerProfile {
  playerName: string; // Editable leaderboard display name (empty falls back to account username)
  gems: number;
  gold: number;
  level: number;
  exp: number;
  pityCount: number; // 50-pull SSR pity
  urPityCount: number; // 80-pull shared UR pity across all banners
  limitedBannerEndTimestamp: number; // Persistent 7-day Limited Banner end timestamp (ms)
  limitedGuaranteeNextUr: boolean; // True after losing 50/50 on Limited Banner -> next UR guarantees Fenghuang
  rateUpGuaranteeNextUr: boolean; // True after losing 50/50 on Hourly Rate-Up Banner -> next UR guarantees featured hourly UR
  totalPulls: number;
  highestWave: number;
  currentInfiniteWave: number; // Active Endless/Infinite Mode wave persisted across mode switches & reloads
  highestInfiniteWave: number; // Highest Endless/Infinite Mode wave reached/cleared
  highestInfiniteRewardedWave: number; // Highest Endless wave that has granted Gems (default 0)
  towerFloor: number; // Infinite Tower (หอคอยไร้สิ้นสุด) current/highest floor
  campaignStage: number;
  maxStoryChapter: number; // 1..10 highest unlocked Story chapter
  maxStoryStage: number; // 1..6 highest unlocked sub-stage in maxStoryChapter
  clearedStoryStages: string[]; // e.g. ["1-1", "1-2", ..., "10-6"] for first-clear Gem tracking
  /** Phase 4 PvE Progression (1-3 Star ratings, Boss Raid, Element Dungeon, Infinite Tower) */
  adventureStars?: Record<string, number>; // key: "${ch}-${st}:${difficulty}" -> 1..3
  adventureFirstCleared?: string[]; // key: "${ch}-${st}:${difficulty}"
  bossRaidBestTiers?: Partial<Record<BossRaidId, DifficultyTier>>;
  elementDungeonBestTiers?: Partial<Record<ElementType, DifficultyTier>>;
  clearedElementDungeons?: string[]; // key: "${element}:${difficulty}"
  highestTowerFloor?: number;
  clearedLightEvoDungeon: boolean; // True once player has cleared Light Evolution Dungeon Wave 3
  clearedGearDungeonTiers: number[]; // Tiers (1..4) cleared at Wave 3 for Sweep access
  enhancementStones: number; // หินตีบวกพื้นฐาน
  traitTokens: number; // หินสุ่มนิสัย
  soulShards: number; // เศษวิญญาณ
  starFragments: number; // เศษดาว
  gokuEvoStones: number; // หินอีโวโกคู (สำหรับวิวัฒนาการ โกคู SSR -> โกคู God UR)
  awakeStones: number; // หินปลุกพลัง Awake Stone (สำหรับวิวัฒนาการ โกคู God UR -> GOKU UI SECRET)
  totalEnemiesKilled: number; // จำนวนศัตรูที่กำจัดสะสมทั้งหมด
  totalDamageDealt: number; // ดาเมจรวมสะสมทั้งหมดจากฮีโร่ในทีม
  dungeonClearsCount: number; // จำนวนครั้งที่เคลียร์หรือกวาดล้างดันเจี้ยนสะสม
  onlineSecondsToday: number; // เวลาออนไลน์สะสมของวันนี้ (วินาที · รีเซ็ต 00:00 น.)
  evoKeys: number; // กุญแจอีโว (สูงสุด 10/10, รีเจน +1 ทุก 2 ชม.)
  lastEvoKeyTimestamp: number | null; // Timestamp เริ่มนับคูลดาวน์กุญแจอีโว (null เมื่อเต็ม 10/10)
  elementalStones: ElementalStoneBag; // หินธาตุ 5 ธาตุ
  ownedHeroes: Record<string, OwnedHeroData>;
  gearInventory: GearInstance[];
  /** Phase 3: 6-Slot RPG Equipment Inventory with Main Stat, Substats & 4-Piece Set Bonuses */
  rpgEquipmentInventory?: EquipmentData[];
  equippedSquad: string[];
  quests: QuestProgressState;
  redeemedCodes: string[];
  claimedCollectionIds: string[]; // Hero IDs whose one-time Collection Album Gem rewards have been claimed
  loginDayCount: number; // 0..7 claimed days (classic 7-day Gem/SSR login)
  lastLoginClaimDate: string | null; // Local YYYY-MM-DD (classic login)
  limitedTickets: number; // ตั๋วอัญเชิญลิมิเต็ด (ใช้สุ่มตู้ Fenghuang ก่อนใช้เพชร)
  loginEventDay: number; // 0..7 cumulative days claimed in 7-Day Limited Ticket Login Event
  lastLoginEventClaimDate: string | null; // Local YYYY-MM-DD for 7-Day Limited Ticket Login Event
  worldBossClaimedCycleId: string | null; // Last World Boss defeat cycle (respawn_at) claimed locally
  worldBossLocalDamage: number; // Player total damage in active World Boss cycle (instant UI & offline sync)
  worldBossLocalCycleId: string | null; // Cycle key matching worldBossLocalDamage
  eventLelouchClaimed: boolean; // Free Special Event SECRET hero claim flag
  eventGokuAwakeClaimed: boolean; // Event GOKU (Own Goku God -> Claim Awake Stone x1) flag
  lastAfkClaimTimestamp: number; // Timestamp (ms) of last passive AFK Chest claim (or initial creation)
  lastSavedTimestamp: number; // Timestamp (ms) of last cloud save (for offline Welcome Back check)
  quickAfkCountToday: number; // 0..3 daily Quick-Farm 2h uses
  quickAfkDateKey: string; // Local YYYY-MM-DD for Quick-Farm daily reset
  /** Phase 5 Unified Economy, Gacha History & Team Presets */
  summonTickets: number; // ตั๋วอัญเชิญมาตรฐาน (Standard & Rate-Up)
  heroShards: number; // เศษฮีโร่สากล (ใช้อัปดาวฮีโร่ใดก็ได้)
  skillMaterials: number; // ตำราอัปสกิล 5 ช่อง
  equipmentMaterials: number; // แร่ตีบวก/หลอมอุปกรณ์ 6 ช่อง
  arenaMedals: number; // เหรียญอารีน่า
  eventTokens: number; // โทเคนกิจกรรม
  mileage: number; // แต้มไมล์เลจถาวร (+1 ต่อการสุ่ม 1 ครั้ง ไม่มีวันหมดอายุ)
  summonHistory: SummonHistoryEntry[]; // ประวัติการสุ่ม 50 ครั้งล่าสุด
  shopDailyDateKey: string; // Local YYYY-MM-DD สำหรับรีเซ็ตร้านค้ารายวัน
  shopDailyPurchased: Record<string, number>; // จำนวนที่ซื้อไปแล้ววันนี้ต่อ itemId
  teamPresets: TeamPreset[]; // พรีเซ็ตทีมรบสูงสุด 5 ทีม
  openingStorySeen?: boolean; // เคยรับชมคัตซีนเปิดเรื่อง 8 ฉากแล้วหรือยัง
  settings: {
    speed: 1 | 2 | 3;
    autoBattle: boolean;
    autoSalvageRSR: boolean; // ย่อยตัวซ้ำ R/SR อัตโนมัติ
    autoNextStage: boolean; // ด่านถัดไปอัตโนมัติ (สลับตรงข้ามกับเล่นซ้ำอัตโนมัติ)
    autoRepeatStage: boolean; // เล่นซ้ำด่านนี้อัตโนมัติ (หยุดเมื่อกุญแจหมดหรือพ่ายแพ้)
    ultimateCutIn: boolean; // คัตอินท่าไม้ตายแบบ Anime Diagonal Split-Screen (เปิด/ปิด)
    formation?: '2-3' | '3-2' | '1-4' | '4-1'; // รูปแบบการจัดทัพ หน้า-หลัง
    language?: 'th' | 'en'; // ภาษาแสดงผล UI (ไทย / EN)
  };
}

export interface HeroCutInAssetSpec {
  /** True ONLY for original AI-created characters that have dedicated Anime Splash Art. Anime-inspired heroes MUST be false (pixel-art only). */
  useSplashArt: boolean;
  splashUrl?: string;
  displayNameEn?: string;
  primaryHex: string;
  secondaryHex: string;
  glowHex: string;
  taglineThai: string;
  splashObjectPosition?: string;
  splashFilter?: string;
}

export const HERO_CUTIN_ASSETS: Record<string, HeroCutInAssetSpec> = {
  // ===== ORIGINAL AI-CREATED HEROES (Use Dedicated Anime Splash Art) =====
  Fenghuang: {
    useSplashArt: true,
    splashUrl: '/assets/banners/fenghuang_banner.png',
    displayNameEn: 'Fenghuang',
    primaryHex: '#E11D48',
    secondaryHex: '#F97316',
    glowHex: '#FDE047',
    taglineThai: 'จักรพรรดินีฟีนิกซ์ · PHOENIX EMPRESS (LIMITED)',
    splashObjectPosition: '66% 24%',
    splashFilter: 'contrast(1.06) saturate(1.1)',
  },
  LinYuexin: {
    useSplashArt: true,
    splashUrl: '/assets/cutins/cutin_lin_yuexin_splash.jpg',
    displayNameEn: 'Lin Yuexin',
    primaryHex: '#0D9488',
    secondaryHex: '#2DD4BF',
    glowHex: '#A7F3D0',
    taglineThai: 'จอมยุทธ์กระบี่บุปผาจันทรา · CRESCENT LOTUS',
    splashObjectPosition: '50% 18%',
    splashFilter: 'contrast(1.04) saturate(1.08)',
  },
  AureliaEmpress: {
    useSplashArt: true,
    splashUrl: '/assets/cutins/cutin_aurelia_splash.jpg',
    displayNameEn: 'Aurelia',
    primaryHex: '#EA580C',
    secondaryHex: '#F59E0B',
    glowHex: '#FEF08A',
    taglineThai: 'จักรพรรดินีสุริยคราส · SOLAR ECLIPSE',
    splashObjectPosition: '50% 18%',
  },
  kaelth: {
    useSplashArt: true,
    splashUrl: '/assets/aistudio/file_000000000a008211892af883bab32a64_90fbd38d.png',
    displayNameEn: 'Kaelth',
    primaryHex: '#6366F1',
    secondaryHex: '#A855F7',
    glowHex: '#38BDF8',
    taglineThai: 'ดาบสะบั้นสุริยคราส · ECLIPSE SEVERANCE',
    splashObjectPosition: '48% 12%',
    splashFilter: 'contrast(1.04) saturate(1.06)',
  },
  lunaria: {
    useSplashArt: true,
    splashUrl: '/assets/sprites/lunaria_splash.png',
    displayNameEn: 'Lunaria',
    primaryHex: '#7E22CE',
    secondaryHex: '#C084FC',
    glowHex: '#E9D5FF',
    taglineThai: 'บทเพลงคราสจันทรา · ECLIPSE REQUIEM',
    splashObjectPosition: '50% 10%',
    splashFilter: 'contrast(1.04) saturate(1.08)',
  },

  // ===== ANIME-INSPIRED HEROES (Strictly Pixel-Art Sprite Only — NO Splash Illustrations) =====
  LelouchViBritannia: {
    useSplashArt: false,
    displayNameEn: 'Lelouch vi Britannia',
    primaryHex: '#7E22CE',
    secondaryHex: '#E11D48',
    glowHex: '#F59E0B',
    taglineThai: 'บัญชาเด็ดขาดแห่งกีอัส · OBEY MY COMMAND!',
  },
  GokuGod: {
    useSplashArt: false,
    displayNameEn: 'Goku (God)',
    primaryHex: '#E11D48',
    secondaryHex: '#F59E0B',
    glowHex: '#FDE047',
    taglineThai: 'เปลวเพลิงเทพเจ้าซูเปอร์ไซย่า · SUPER SAIYAN GOD',
  },
  GokuUI: {
    useSplashArt: false,
    displayNameEn: 'GOKU (UI)',
    primaryHex: '#38BDF8',
    secondaryHex: '#818CF8',
    glowHex: '#F8FAFC',
    taglineThai: 'อัตนิยมสมบูรณ์แบบ · MASTERED ULTRA INSTINCT',
  },
  AstraeaGoddess: {
    useSplashArt: false,
    displayNameEn: 'Astraea',
    primaryHex: '#F59E0B',
    secondaryHex: '#FEF08A',
    glowHex: '#FFFBEB',
    taglineThai: 'คำพิพากษาแห่งเทพธิดาแสง · CELESTIAL JUDGMENT',
  },
};

export const UR_PITY_THRESHOLD = 80;
export const SSR_PITY_THRESHOLD = 50;
export const SUMMON_COST_SINGLE = 150;
export const SUMMON_COST_TEN = 1500;
export const LIMITED_BANNER_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const LIMITED_BANNER_HERO_ID = 'Fenghuang';
export const LIMITED_BANNER_ART_URL = '/assets/banners/fenghuang_banner.png';
export const KAELTH_SPLASH_ART_URL =
  '/assets/aistudio/file_000000000a008211892af883bab32a64_90fbd38d.png';
export type GachaBannerType = 'limited' | 'standard' | 'rateup';

export function formatBannerCountdownThai(endTimestampMs: number, nowMs: number = Date.now()): {
  isActive: boolean;
  days: number;
  hours: number;
  minutes: number;
  badgeText: string;
  shortDaysText: string;
} {
  const diff = Math.max(0, endTimestampMs - nowMs);
  if (diff <= 0) {
    return {
      isActive: false,
      days: 0,
      hours: 0,
      minutes: 0,
      badgeText: 'สิ้นสุดตู้ลิมิเต็ดแล้ว',
      shortDaysText: 'หมดเวลา',
    };
  }
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  const hh = String(hours).padStart(2, '0');
  const displayDays = Math.max(1, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  return {
    isActive: true,
    days,
    hours,
    minutes,
    badgeText: `เหลือเวลาอีก ${displayDays} วัน (${days}d ${hh}h)`,
    shortDaysText: `สิ้นสุดในอีก ${displayDays} วัน!`,
  };
}

// ==================== 7-DAY LIMITED SUMMON TICKET LOGIN EVENT (10 TICKETS TOTAL) ====================
export interface LimitedTicketLoginDayDef {
  day: number; // 1..7
  tickets: number;
  labelThai: string;
  highlight?: boolean;
}

export const LIMITED_TICKET_LOGIN_REWARDS: LimitedTicketLoginDayDef[] = [
  { day: 1, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 2, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 3, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 4, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 5, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 6, tickets: 1, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×1' },
  { day: 7, tickets: 4, labelThai: 'ตั๋วอัญเชิญลิมิเต็ด ×4', highlight: true },
];

export const LIMITED_TICKET_LOGIN_TOTAL = 10;

// ==================== SYNCHRONIZED GLOBAL WORLD BOSS CONFIG ====================
export const WORLD_BOSS_CONFIG = {
  id: '1',
  nameThai: 'มังกรอเวจีกลืนดารา (Abyssal Star-Devourer)',
  subtitleThai: 'จักรพรรดิมังกรอเวจีทมิฬ — ตีร่วมกันทั้งเซิร์ฟเวอร์',
  element: 'Dark' as ElementType,
  spriteUrl: '/assets/sprites/world_boss_sheet.png',
  vfxSheetUrl: '/assets/vfx/vfx_world_boss_20f.png',
  bannerUrl: '/assets/bg/world_boss_banner.png',
  spriteScale: 2.5,
  defaultMaxHp: 250_000_000,
  raidDurationSec: 60,
  respawnDurationMs: 12 * 60 * 60 * 1000, // 12 hours
  participationGemsMin: 100,
  participationGemsMax: 300,
  killChestGemsMin: 500,
  killChestGemsMax: 1500,
} as const;

export function calculateWorldBossParticipationGems(damageDealt: number): number {
  const safeDmg = Math.max(0, Math.floor(damageDealt));
  const scaled =
    WORLD_BOSS_CONFIG.participationGemsMin +
    Math.floor(Math.sqrt(safeDmg / 3500) * 16);
  return Math.max(
    WORLD_BOSS_CONFIG.participationGemsMin,
    Math.min(WORLD_BOSS_CONFIG.participationGemsMax, scaled)
  );
}

export function calculateWorldBossKillChestGems(totalDamageDealt: number): number {
  const safeDmg = Math.max(0, Math.floor(totalDamageDealt));
  const bonus = Math.floor(Math.sqrt(safeDmg / 5000) * 55);
  const randVariance = Math.floor(Math.random() * 220);
  return Math.max(
    WORLD_BOSS_CONFIG.killChestGemsMin,
    Math.min(
      WORLD_BOSS_CONFIG.killChestGemsMax,
      WORLD_BOSS_CONFIG.killChestGemsMin + bonus + randVariance
    )
  );
}

export function rollWorldBossKillChestHero(): HeroDefinition {
  const r = Math.random();
  // 10% Limited UR Fenghuang | 25% Standard UR | 65% SSR
  if (r < 0.1 && HEROES[LIMITED_BANNER_HERO_ID]) {
    return HEROES[LIMITED_BANNER_HERO_ID];
  }
  if (r < 0.35) {
    const urPool = getGachaPoolByRarity('UR');
    if (urPool.length > 0) {
      return urPool[Math.floor(Math.random() * urPool.length)];
    }
  }
  const ssrPool = getGachaPoolByRarity('SSR');
  if (ssrPool.length > 0) {
    return ssrPool[Math.floor(Math.random() * ssrPool.length)];
  }
  return HEROES.GoldenWarrior;
}

export const MAX_HERO_STARS = 6;
export const HERO_DUPLICATE_SHARDS = 10;
export const HERO_STAR_BOOST_PER_LEVEL = 0.15; // +15% HP, ATK, DEF & Ultimate multiplier per star

// ==================== HERO EVOLUTION & EVOLUTION KEY SYSTEM ====================
export const EVO_KEY_MAX = 10;
export const EVO_KEY_REGEN_MS = 2 * 60 * 60 * 1000; // 2 hours per key
export const EVO_KEY_GEM_COST = 150;
export const EVO_DUNGEON_STONE_REWARD = 40;
export const EVO_DUNGEON_WAVES = 3;

export interface EvolutionRecipeDefinition {
  id: string;
  baseHeroId: string;
  targetHeroId: string;
  stonesCost: number;
  awakeStonesCost?: number;
  gemsCost: number;
  killsRequired?: number;
  isSecretTier?: boolean;
  titleThai: string;
}

export const EVOLUTION_RECIPES: Record<string, EvolutionRecipeDefinition> = {
  goku_god: {
    id: 'goku_god',
    baseHeroId: 'GoldenWarrior',
    targetHeroId: 'GokuGod',
    stonesCost: 1000,
    gemsCost: 1000,
    titleThai: 'วิวัฒนาการร่างเทพเจ้า (Super Saiyan God)',
  },
  goku_ui: {
    id: 'goku_ui',
    baseHeroId: 'GokuGod',
    targetHeroId: 'GokuUI',
    stonesCost: 0,
    awakeStonesCost: 1,
    gemsCost: 2000,
    killsRequired: 500,
    isSecretTier: true,
    titleThai: 'วิวัฒนาการร่างอัตนิยมสมบูรณ์แบบ (GOKU UI — SECRET)',
  },
};

export function syncEvoKeyRegen(profile: PlayerProfile, nowMs: number = Date.now()): PlayerProfile {
  const curKeys = Math.max(0, Math.min(999, Math.floor(profile.evoKeys ?? EVO_KEY_MAX)));
  if (curKeys >= EVO_KEY_MAX) {
    if (profile.evoKeys === curKeys && profile.lastEvoKeyTimestamp === null) return profile;
    return { ...profile, evoKeys: curKeys, lastEvoKeyTimestamp: null };
  }
  const lastTs =
    typeof profile.lastEvoKeyTimestamp === 'number' && Number.isFinite(profile.lastEvoKeyTimestamp)
      ? profile.lastEvoKeyTimestamp
      : nowMs;
  const elapsed = Math.max(0, nowMs - lastTs);
  const gained = Math.floor(elapsed / EVO_KEY_REGEN_MS);
  if (gained <= 0) {
    if (profile.evoKeys === curKeys && profile.lastEvoKeyTimestamp === lastTs) return profile;
    return { ...profile, evoKeys: curKeys, lastEvoKeyTimestamp: lastTs };
  }
  const nextKeys = Math.min(EVO_KEY_MAX, curKeys + gained);
  const nextTs = nextKeys >= EVO_KEY_MAX ? null : lastTs + gained * EVO_KEY_REGEN_MS;
  return { ...profile, evoKeys: nextKeys, lastEvoKeyTimestamp: nextTs };
}

export function getNextEvoKeyCountdownMs(profile: PlayerProfile, nowMs: number = Date.now()): number {
  const curKeys = Math.max(0, Math.min(999, Math.floor(profile.evoKeys ?? EVO_KEY_MAX)));
  if (curKeys >= EVO_KEY_MAX) return 0;
  const lastTs =
    typeof profile.lastEvoKeyTimestamp === 'number' && Number.isFinite(profile.lastEvoKeyTimestamp)
      ? profile.lastEvoKeyTimestamp
      : nowMs;
  const elapsed = Math.max(0, nowMs - lastTs);
  const remainder = elapsed % EVO_KEY_REGEN_MS;
  return Math.max(0, EVO_KEY_REGEN_MS - remainder);
}

export function formatCountdownHHMMSS(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RARITY_ORDER: Record<RarityType, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4,
  SECRET: 5,
};

export const LIMITED_UR_HERO_IDS: string[] = [
  'Fenghuang',
];

export const GACHA_BANNER_RATES = {
  standard: {
    R: 64,
    SR: 25,
    SSR: 10,
    UR: 1,
  },
  limited: {
    R: 64,
    SR: 25,
    SSR: 10,
    UR: 1,
    featuredUrShare: 0.5, // 50% Fenghuang on UR pull; guaranteed on next UR if missed
  },
  rateup: {
    R: 64,
    SR: 25,
    SSR: 10,
    UR: 1,
    featuredUrShare: 0.5, // 50% featured hourly UR on UR pull; guaranteed on next UR if missed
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
    baseStatMult: number;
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
    baseStatMult: 1.0,
    levelGrowth: 0.09,
    gachaRate: 64,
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
    baseStatMult: 1.0,
    levelGrowth: 0.11,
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
    baseStatMult: 1.0,
    levelGrowth: 0.14,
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
    baseStatMult: 1.35,
    levelGrowth: 0.19,
    gachaRate: 1,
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
    baseStatMult: 1.6,
    levelGrowth: 0.23,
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

// ==================== TRAIT / PERSONALITY SYSTEM (ระบบนิสัยตัวละคร 22 นิสัย) ====================
export const TRAIT_RARITY_INFO: Record<
  TraitRarity,
  { nameThai: string; ratePct: number; colorHex: string; textClass: string; borderClass: string }
> = {
  Rare: {
    nameThai: 'หายาก (Rare)',
    ratePct: 55,
    colorHex: '#38BDF8',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/70',
  },
  Epic: {
    nameThai: 'มหากาพย์ (Epic)',
    ratePct: 30,
    colorHex: '#A855F7',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-400/80',
  },
  Legendary: {
    nameThai: 'ตำนาน (Legendary)',
    ratePct: 12.5,
    colorHex: '#FBBF24',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400',
  },
  Mythic: {
    nameThai: 'มิทิก (Mythic)',
    ratePct: 2.5,
    colorHex: '#F472B6',
    textClass: 'text-fuchsia-200',
    borderClass: 'border-fuchsia-400',
  },
};

export const TRAITS: Record<string, TraitDefinition> = {
  // ===== MYTHIC (3 traits — 2.5% total, Prismatic Rainbow Aura) =====
  god_of_war: {
    id: 'god_of_war',
    nameThai: 'เทพเจ้าสงคราม',
    nameEng: 'God of War',
    rarity: 'Mythic',
    iconUrl: '/assets/traits/trait_god_of_war.png',
    descThai: '+40% ATK, +25% CRIT DMG',
    atkPct: 0.4,
    critDmgAdd: 0.25,
  },
  sovereign_monarch: {
    id: 'sovereign_monarch',
    nameThai: 'ราชันย์ไร้พ่าย',
    nameEng: 'Sovereign Monarch',
    rarity: 'Mythic',
    iconUrl: '/assets/traits/trait_sovereign_monarch.png',
    descThai: '+35% All Stats (HP/ATK/DEF) & +15% Skill DMG',
    allStatsPct: 0.35,
    ultDmgPct: 0.15,
  },
  flash_transcendence: {
    id: 'flash_transcendence',
    nameThai: 'เทพแห่งความเร็ว',
    nameEng: 'Flash Transcendence',
    rarity: 'Mythic',
    iconUrl: '/assets/traits/trait_flash_transcendence.png',
    descThai: '+45% ATK Speed, +20% CRIT Rate & -20% Skill Cooldown',
    spdPct: 0.45,
    critRateAdd: 0.2,
    skillCooldownRedPct: 0.2,
  },

  // ===== LEGENDARY (5 traits — 12.5% total, Radiant Gold Aura) =====
  berserker: {
    id: 'berserker',
    nameThai: 'จอมคลั่งกระหายเลือด',
    nameEng: 'Berserker',
    rarity: 'Legendary',
    iconUrl: '/assets/traits/trait_berserker.png',
    descThai: '+30% ATK, +15% ดูดเลือด (Lifesteal)',
    atkPct: 0.3,
    lifestealPct: 0.15,
  },
  unbreakable_bastion: {
    id: 'unbreakable_bastion',
    nameThai: 'ปราการเหล็กไหล',
    nameEng: 'Unbreakable Bastion',
    rarity: 'Legendary',
    iconUrl: '/assets/traits/trait_unbreakable_bastion.png',
    descThai: '+40% HP, +30% DEF',
    hpPct: 0.4,
    defPct: 0.3,
  },
  deadeye_assassin: {
    id: 'deadeye_assassin',
    nameThai: 'เนตรสังหาร',
    nameEng: 'Deadeye Assassin',
    rarity: 'Legendary',
    iconUrl: '/assets/traits/trait_deadeye_assassin.png',
    descThai: '+25% CRIT Rate, +40% CRIT DMG',
    critRateAdd: 0.25,
    critDmgAdd: 0.4,
  },
  archmage: {
    id: 'archmage',
    nameThai: 'จอมเวทผู้รอบรู้',
    nameEng: 'Archmage',
    rarity: 'Legendary',
    iconUrl: '/assets/traits/trait_archmage.png',
    descThai: '+35% Ultimate Skill DMG & +20% ฟื้นพลังงาน',
    ultDmgPct: 0.35,
    energyRegenPct: 0.2,
  },
  divine_guardian: {
    id: 'divine_guardian',
    nameThai: 'ผู้พิทักษ์ศักดิ์สิทธิ์',
    nameEng: 'Divine Guardian',
    rarity: 'Legendary',
    iconUrl: '/assets/traits/trait_divine_guardian.png',
    descThai: '+25% HP & +20% แรงฮีล/โล่ป้องกัน',
    hpPct: 0.25,
    healShieldPct: 0.2,
  },

  // ===== EPIC (6 traits — 30% total, Vibrant Purple Aura) =====
  fierce: {
    id: 'fierce',
    nameThai: 'ดุดัน',
    nameEng: 'Fierce',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_fierce.png',
    descThai: '+22% ATK',
    atkPct: 0.22,
  },
  tenacious: {
    id: 'tenacious',
    nameThai: 'ทรหด',
    nameEng: 'Tenacious',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_tenacious.png',
    descThai: '+25% HP',
    hpPct: 0.25,
  },
  sharpshooter: {
    id: 'sharpshooter',
    nameThai: 'แม่นยำ',
    nameEng: 'Sharpshooter',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_sharpshooter.png',
    descThai: '+15% CRIT Rate',
    critRateAdd: 0.15,
  },
  swift: {
    id: 'swift',
    nameThai: 'ปราดเปรียว',
    nameEng: 'Swift',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_swift.png',
    descThai: '+22% ATK Speed',
    spdPct: 0.22,
  },
  ironclad: {
    id: 'ironclad',
    nameThai: 'เกราะหนา',
    nameEng: 'Ironclad',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_ironclad.png',
    descThai: '+25% DEF',
    defPct: 0.25,
  },
  devastator: {
    id: 'devastator',
    nameThai: 'ทำลายล้าง',
    nameEng: 'Devastator',
    rarity: 'Epic',
    iconUrl: '/assets/traits/trait_devastator.png',
    descThai: '+28% CRIT DMG',
    critDmgAdd: 0.28,
  },

  // ===== RARE (8 traits — 55% total, Cool Cyan-Blue Aura) =====
  brave: {
    id: 'brave',
    nameThai: 'กล้าหาญ',
    nameEng: 'Brave',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_brave.png',
    descThai: '+12% ATK',
    atkPct: 0.12,
  },
  sturdy: {
    id: 'sturdy',
    nameThai: 'แข็งแกร่ง',
    nameEng: 'Sturdy',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_sturdy.png',
    descThai: '+14% HP',
    hpPct: 0.14,
  },
  enduring: {
    id: 'enduring',
    nameThai: 'อดทน',
    nameEng: 'Enduring',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_enduring.png',
    descThai: '+14% DEF',
    defPct: 0.14,
  },
  agile: {
    id: 'agile',
    nameThai: 'ว่องไว',
    nameEng: 'Agile',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_agile.png',
    descThai: '+12% ATK Speed',
    spdPct: 0.12,
  },
  keen: {
    id: 'keen',
    nameThai: 'เฉียบคม',
    nameEng: 'Keen',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_keen.png',
    descThai: '+8% CRIT Rate',
    critRateAdd: 0.08,
  },
  heavy: {
    id: 'heavy',
    nameThai: 'รุนแรง',
    nameEng: 'Heavy',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_heavy.png',
    descThai: '+15% CRIT DMG',
    critDmgAdd: 0.15,
  },
  balanced: {
    id: 'balanced',
    nameThai: 'สมดุล',
    nameEng: 'Balanced',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_balanced.png',
    descThai: '+8% HP, +8% ATK, +8% DEF',
    hpPct: 0.08,
    atkPct: 0.08,
    defPct: 0.08,
  },
  focused: {
    id: 'focused',
    nameThai: 'มุ่งมั่น',
    nameEng: 'Focused',
    rarity: 'Rare',
    iconUrl: '/assets/traits/trait_focused.png',
    descThai: '+12% Skill DMG',
    ultDmgPct: 0.12,
  },
};

const LEGACY_TRAIT_ID_MAP: Record<string, string> = {
  strong: 'brave',
  tough: 'sturdy',
  swift: 'agile',
  berserk: 'fierce',
  precise: 'sharpshooter',
  iron_fortress: 'ironclad',
  destroyer: 'devastator',
  arcane_emperor: 'archmage',
  undefeated_king: 'sovereign_monarch',
  god_of_war: 'god_of_war',
};

export const TRAIT_LIST: TraitDefinition[] = Object.values(TRAITS);

export function rollInitialRareTrait(): TraitDefinition {
  const rarePool = TRAIT_LIST.filter((t) => t.rarity === 'Rare');
  return rarePool[Math.floor(Math.random() * rarePool.length)] ?? TRAITS.brave;
}

export function rollRandomTrait(): TraitDefinition {
  const roll = Math.random() * 100;
  let rarity: TraitRarity = 'Rare';
  if (roll < 2.5) rarity = 'Mythic';
  else if (roll < 15.0) rarity = 'Legendary';
  else if (roll < 45.0) rarity = 'Epic';
  else rarity = 'Rare';

  const pool = TRAIT_LIST.filter((t) => t.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)] ?? TRAITS.brave;
}

// ==================== STAR UPGRADE PROGRESSION (0★ -> 6★) ====================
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
  6: { shards: 60, gold: 20000 },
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
export const GEAR_SLOT_TYPES: GearSlotType[] = ['offense', 'tank', 'accessory'];

export const GEAR_SLOT_TYPE_INFO: Record<
  GearSlotType,
  {
    id: GearSlotType;
    nameThai: string;
    shortThai: string;
    engLabel: string;
    slotTitleThai: string;
    focusThai: string;
    accentTextClass: string;
    badgeClass: string;
    slotBorderClass: string;
  }
> = {
  offense: {
    id: 'offense',
    nameThai: 'อาวุธ (Offense)',
    shortThai: 'โจมตี',
    engLabel: 'OFFENSE',
    slotTitleThai: 'ช่องโจมตี (OFFENSE)',
    focusThai: 'เฉพาะอาวุธ: ATK · CRIT Rate · Skill DMG',
    accentTextClass: 'text-rose-300',
    badgeClass: 'border-rose-400/55 bg-rose-500/15 text-rose-200',
    slotBorderClass: 'border-rose-400/50',
  },
  tank: {
    id: 'tank',
    nameThai: 'เกราะป้องกัน (Tank)',
    shortThai: 'ป้องกัน',
    engLabel: 'TANK',
    slotTitleThai: 'ช่องป้องกัน (TANK)',
    focusThai: 'เฉพาะชุดเกราะ/โล่: HP · DEF · ลดดาเมจ',
    accentTextClass: 'text-cyan-300',
    badgeClass: 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200',
    slotBorderClass: 'border-cyan-400/50',
  },
  accessory: {
    id: 'accessory',
    nameThai: 'เครื่องประดับ (Accessory)',
    shortThai: 'ของตกแต่ง',
    engLabel: 'ACCESSORY',
    slotTitleThai: 'ช่องของตกแต่ง (ACCESSORY)',
    focusThai: 'เฉพาะแหวน/มงกุฎ/คัมภีร์/เครื่องราง: SPD · CRIT DMG · Energy%',
    accentTextClass: 'text-amber-300',
    badgeClass: 'border-amber-400/55 bg-amber-500/15 text-amber-200',
    slotBorderClass: 'border-amber-400/50',
  },
};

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
    slotTitleThai: 'ช่องอุปกรณ์โจมตี',
    focusThai: 'ATK · Crit Rate · Crit DMG · Skill DMG',
    accentTextClass: 'text-rose-300',
    badgeClass: 'border-rose-400/55 bg-rose-500/15 text-rose-200',
    slotBorderClass: 'border-rose-400/45',
  },
  tank: {
    nameThai: 'อุปกรณ์แทงค์',
    shortThai: 'แทงค์',
    slotTitleThai: 'ช่องอุปกรณ์ป้องกัน',
    focusThai: 'HP · DEF · ลดดาเมจ',
    accentTextClass: 'text-cyan-300',
    badgeClass: 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200',
    slotBorderClass: 'border-cyan-400/45',
  },
};

export const GEAR_SLOT_INFO: Record<GearSlot, { nameThai: string; shortThai: string; focusThai: string }> = {
  Weapon: { nameThai: 'อาวุธโจมตี', shortThai: 'อาวุธ', focusThai: 'ATK · ATK% · Crit Rate' },
  Armor: { nameThai: 'ชุดเกราะป้องกัน', shortThai: 'ชุดเกราะ', focusThai: 'HP · HP% · DEF' },
  Relic: { nameThai: 'เครื่องประดับ', shortThai: 'เครื่องประดับ', focusThai: 'CRIT DMG / SPD · Energy%' },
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
  Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>,
  { id: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>; nameThai: string; subtitleThai: string; enemyScale: number; goldMult: number; gemBonus: number; dropRate: number }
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
  LightEvoDungeon: {
    id: 'LightEvoDungeon',
    nameThai: 'ดันอีโวธาตุแสง',
    subtitleThai: 'ดันเจี้ยนธาตุแสง 3 เวฟ ล่าหินอีโวโกคู ×40 ต่อรอบ (แพ้ไม่เสียกุญแจ)',
    enemyScale: 1.0,
    goldMult: 1.35,
    gemBonus: 0,
    dropRate: 0,
  },
  GearDungeon: {
    id: 'GearDungeon',
    nameThai: 'ดันเจี้ยนฟาร์มอุปกรณ์ (คลังแสงโบราณ)',
    subtitleThai: 'เลือก 4 ระดับความยาก ล่าอุปกรณ์ระดับ R–UR ครบทุกช่อง (ใช้กุญแจดันเจี้ยนร่วมกัน · แพ้ไม่เสียกุญแจ)',
    enemyScale: 1.0,
    goldMult: 1.5,
    gemBonus: 0,
    dropRate: 1.0,
  },
  BossRaid: {
    id: 'BossRaid',
    nameThai: 'เรดบอส 5 จักรพรรดิ (Boss Raid)',
    subtitleThai: 'ท้าดวล 5 บอสกลไกเฉพาะตัว (Dragon, Golem, Phantom, Ancient King, Void Beast)',
    enemyScale: 1.25,
    goldMult: 2.2,
    gemBonus: 50,
    dropRate: 1.0,
  },
  ElementDungeon: {
    id: 'ElementDungeon',
    nameThai: 'ดันเจี้ยน 5 ธาตุ (Element Dungeon)',
    subtitleThai: 'ฟาร์มหินธาตุ หินตีบวก และเซ็ตอุปกรณ์เฉพาะธาตุ (Fire, Water, Wind, Light, Dark)',
    enemyScale: 1.1,
    goldMult: 1.6,
    gemBonus: 20,
    dropRate: 0.75,
  },
};

export interface GearDungeonTierDef {
  tier: 1 | 2 | 3 | 4;
  titleThai: string;
  subtitleThai: string;
  recommendedCP: number;
  rarityLabel: string;
  goldReward: number;
  expReward: number;
  enhanceStonesReward: number;
  bonusSecondDropChance: number;
  rarityWeights: { rarity: GearRarity; weight: number }[];
  bossElement: ElementType;
  bossNameThai: string;
}

export const GEAR_DUNGEON_WAVES = 3;

export const GEAR_DUNGEON_TIERS: GearDungeonTierDef[] = [
  {
    tier: 1,
    titleThai: 'ระดับ 1 · คลังแสงชั้นนอก',
    subtitleThai: 'ดรอปอุปกรณ์ R–SR การันตี 1 ชิ้นต่อรอบ',
    recommendedCP: 1800,
    rarityLabel: 'R – SR',
    goldReward: 700,
    expReward: 150,
    enhanceStonesReward: 2,
    bonusSecondDropChance: 0.15,
    rarityWeights: [
      { rarity: 'R', weight: 65 },
      { rarity: 'SR', weight: 35 },
    ],
    bossElement: 'Wind',
    bossNameThai: 'โกเลมศิลาเฝ้าคลังแสง',
  },
  {
    tier: 2,
    titleThai: 'ระดับ 2 · โถงศาสตราโบราณ',
    subtitleThai: 'ดรอปอุปกรณ์ SR–SSR การันตี 1 ชิ้นต่อรอบ',
    recommendedCP: 5500,
    rarityLabel: 'SR – SSR',
    goldReward: 1250,
    expReward: 260,
    enhanceStonesReward: 4,
    bonusSecondDropChance: 0.25,
    rarityWeights: [
      { rarity: 'SR', weight: 60 },
      { rarity: 'SSR', weight: 40 },
    ],
    bossElement: 'Fire',
    bossNameThai: 'อัศวินเตาหลอมอัคคี',
  },
  {
    tier: 3,
    titleThai: 'ระดับ 3 · วิหารราชันย์เหล็กไหล',
    subtitleThai: 'ดรอปอุปกรณ์ SSR–UR การันตี 1 ชิ้นต่อรอบ',
    recommendedCP: 14000,
    rarityLabel: 'SSR – UR',
    goldReward: 2100,
    expReward: 420,
    enhanceStonesReward: 6,
    bonusSecondDropChance: 0.35,
    rarityWeights: [
      { rarity: 'SSR', weight: 72 },
      { rarity: 'UR', weight: 28 },
    ],
    bossElement: 'Water',
    bossNameThai: 'จอมทัพเหล็กไหลเหมันต์',
  },
  {
    tier: 4,
    titleThai: 'ระดับ 4 · มหาวิหารเทพศาสตรา',
    subtitleThai: 'อัตรา UR สูง 55%! ดรอป SSR–UR (มีโอกาสได้ 2 ชิ้น)',
    recommendedCP: 32000,
    rarityLabel: 'SSR – UR+',
    goldReward: 3500,
    expReward: 650,
    enhanceStonesReward: 10,
    bonusSecondDropChance: 0.45,
    rarityWeights: [
      { rarity: 'SSR', weight: 45 },
      { rarity: 'UR', weight: 55 },
    ],
    bossElement: 'Dark',
    bossNameThai: 'เทพเจ้าแห่งคลังแสงนิรันดร์',
  },
];

export function getGearDungeonTierDef(tier: number): GearDungeonTierDef {
  const clamped = Math.max(1, Math.min(4, Math.floor(tier) || 1));
  return GEAR_DUNGEON_TIERS[clamped - 1] ?? GEAR_DUNGEON_TIERS[0];
}

export function getElementMultiplier(
  attacker: ElementType,
  defender: ElementType
): { multiplier: number; note: string | null } {
  if (
    (attacker === 'Fire' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Fire')
  ) {
    return { multiplier: 1.3, note: 'แพ้ทาง!' };
  }
  if (
    (attacker === 'Fire' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Fire')
  ) {
    return { multiplier: 0.8, note: 'ต้านทาน' };
  }
  if ((attacker === 'Light' && defender === 'Dark') || (attacker === 'Dark' && defender === 'Light')) {
    return { multiplier: 1.25, note: 'แพ้ทาง!' };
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 2.1x',
    passiveNameThai: 'จิตวิญญาณมังกรเพลิง',
    passiveDescThai: 'เสริมหมัดเพลิงระยะประชิด สร้างความเสียหายต่อเนื่องใส่แนวหน้าอย่างหนักหน่วง',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 2.1x',
    passiveNameThai: 'วันฟอร์ออลฟูลคาวล์',
    passiveDescThai: 'ห่อหุ้มร่างกายด้วยกระแสลมมรกต เพิ่มความคล่องตัวและแรงปะทะแนวหน้า',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · อัลติทั้งสนาม 5.5x',
    passiveNameThai: 'เนตรสังสาระสีคราม',
    passiveDescThai: 'ปลดปล่อยอัลติเมทสายฟ้าทลายทั้งสนาม พร้อมเจาะทะลวงเกราะศัตรู 25%',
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

  // Row 3: ShadowMonarch (UR | Dark | Melee | True Ultimate 8.0x AoE + Shadow Soldier Burst + 25% DEF Ignore)
  ShadowMonarch: {
    id: 'ShadowMonarch',
    spriteRow: 3,
    nameThai: 'จักรพรรดิเงา (จินอู)',
    titleThai: 'ราชาแห่งกองทัพวิญญาณทมิฬ',
    rarity: 'UR',
    element: 'Dark',
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · อัลติ 8.0x + ทหารเงา',
    passiveNameThai: 'อำนาจราชันย์เงา',
    passiveDescThai: 'คมมีดทมิฬสปีดสูงพร้อมเจาะเกราะ 25% และกองทัพทหารเงารุมซ้ำเป้าหมายทั้งสนาม',
    baseHP: 3750,
    baseATK: 455,
    baseDEF: 148,
    baseSPD: 150,
    critRate: 0.4,
    critDamage: 2.4,
    ultimateNameThai: 'คมเขี้ยวราชันย์เงา & กองทัพทหารเงา',
    ultimateDescThai: 'ฟาดฟันคลื่นมังกรเงาอเวจีพร้อมกองทัพทหารเงารุมจู่โจมกวาดศัตรูทั้งสนามรวม 800% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 8.0,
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · สกิลทะลวง 2.8x',
    passiveNameThai: 'เครื่องยนต์โลหิตคลั่ง',
    passiveDescThai: 'เร่งคมเลื่อยเฉือนทะลวงแนวหน้าและแนวหลังพร้อมโอกาสคริติคอลสูง',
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

  // Row 5: GodspeedAssassin (UR | Light | Melee | True Ultimate 7.5x AoE + 25% DEF Ignore)
  GodspeedAssassin: {
    id: 'GodspeedAssassin',
    spriteRow: 5,
    nameThai: 'นักฆ่าความเร็วแสง (คิรัว)',
    titleThai: 'เทพอัสนีความเร็วเหนือเสียง',
    rarity: 'UR',
    element: 'Light',
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · อัลติอัสนี 7.5x',
    passiveNameThai: 'กันมุลอัสนีเหนือเสียง',
    passiveDescThai: 'ความเร็วโจมตีระดับแนวหน้า เร่งจังหวะฟันสายฟ้าแรงดันสูงและคริติคอลต่อเนื่อง',
    baseHP: 3720,
    baseATK: 442,
    baseDEF: 148,
    baseSPD: 166,
    critRate: 0.42,
    critDamage: 2.38,
    ultimateNameThai: 'กันมุล: สายฟ้าเทพความเร็ว',
    ultimateDescThai: 'ระเบิดพายุสายฟ้าความเร็วแสงสีฟ้าขาวผ่าศัตรูทั้งสนามต่อเนื่อง 750% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 7.5,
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 2.1x',
    passiveNameThai: 'สมาธิดาบคู่',
    passiveDescThai: 'ออกดาบคู่ประชิดได้อย่างฉับไว เก็บพลังงานท่าไม้ตายได้รวดเร็ว',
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

  // Row 7: SlimeMonarch (UR | Water | Ranged | True Ultimate 7.6x AoE + 25% DEF Ignore + Team Heal)
  SlimeMonarch: {
    id: 'SlimeMonarch',
    spriteRow: 7,
    nameThai: 'จอมมารสไลม์ (ริมุรุ)',
    titleThai: 'จอมมารแปดดาราแห่งมหาพายุ',
    rarity: 'UR',
    element: 'Water',
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์/ซัพพอร์ต · อัลติ 7.6x & ฮีล',
    passiveNameThai: 'มหาปราชญ์ราฟาเอล',
    passiveDescThai: 'ยิงเวทวารีและเพลิงทมิฬจากแนวหลังพร้อมฟื้นฟูพลังชีวิต 20% HP ให้เพื่อนร่วมทีมเมื่อใช้อัลติ',
    baseHP: 3780,
    baseATK: 435,
    baseDEF: 152,
    baseSPD: 142,
    critRate: 0.37,
    critDamage: 2.32,
    ultimateNameThai: 'เมกิดโด & กลัทโทนี: พายุพิพากษา',
    ultimateDescThai: 'ยิงลำแสงวารีสีฟ้าทองผสานพายุเพลิงทมิฬทะลวงศัตรูทั้งสนาม 760% ATK (เจาะเกราะ 25%) พร้อมฟื้นฟูทีม 20% HP',
    ultimateMultiplier: 7.6,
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
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · แนวหน้า 1.6x',
    passiveNameThai: 'ดาบต้านทานเวทมนตร์',
    passiveDescThai: 'ยืนหยัดในแนวหน้ารับแรงปะทะแทนแนวหลังด้วยดาบใหญ่สีดำทมิฬ',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · สกิลทะลวง 2.8x',
    passiveNameThai: 'คาคุยะเลือดเดือด',
    passiveDescThai: 'แทงหอกคาคุยะทะลวงศัตรูเป็นเส้นตรงพร้อมความเสียหายคริติคอลรุนแรง',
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
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'มาร์กแมน · ยิงทะลวง 2.8x',
    passiveNameThai: 'พลังซุปเปอร์ไซย่า',
    passiveDescThai: 'ยิงบอลพลังแสงระยะไกลต่อเนื่องพร้อมลำแสงคลื่นเต่าทะลวงทั้งแถว',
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

  // Row 11: BlindfoldedSorcerer (UR | Dark | Ranged | True Ultimate 8.2x AoE + 25% DEF Ignore)
  BlindfoldedSorcerer: {
    id: 'BlindfoldedSorcerer',
    spriteRow: 11,
    nameThai: 'จอมเวทย์ปิดตา (โกโจ)',
    titleThai: 'ผู้ไร้เทียมทานแห่งมิติไร้ขีดจำกัด',
    rarity: 'UR',
    element: 'Dark',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · อัลติสีม่วง 8.2x',
    passiveNameThai: 'มุเก็นไร้ขีดจำกัด',
    passiveDescThai: 'ควบคุมพลังเวทสีม่วงจากระยะไกล เจาะเกราะ 25% ทำลายล้างศัตรูทั่วสนาม',
    baseHP: 3780,
    baseATK: 465,
    baseDEF: 150,
    baseSPD: 146,
    critRate: 0.41,
    critDamage: 2.45,
    ultimateNameThai: 'ไสยเวทหมุนทวน: สีม่วง (Hollow Purple)',
    ultimateDescThai: 'หลอมรวมสูญญากาศสีน้ำเงินและแดงเป็นลำแสงสีม่วงทำลายล้างกวาดศัตรูทั้งสนาม 820% ATK (เจาะเกราะ 25%)',
    ultimateMultiplier: 8.2,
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · สกิลทะลวง 2.8x',
    passiveNameThai: 'ฮาคิราชันย์เกียร์สี่',
    passiveDescThai: 'หมัดเพลิงเรดฮอว์กเสริมแรงทะลวงแนวหลังและยืนแลกแนวหน้าได้แกร่ง',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · สกิลทะลวง 2.8x',
    passiveNameThai: 'สมาธิฮาคิสามดาบ',
    passiveDescThai: 'ฟาดฟันพายุมังกรเขียวทะลวงแนวหน้าและแนวหลังด้วยคริดาเมจสูง',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · สกิลทะลวง 2.8x',
    passiveNameThai: 'จิตวิญญาณปราณเพลิง',
    passiveDescThai: 'เร่งปราณเพลิงออกดาบรวดเร็วและคริติคอลทะลวงแนวศัตรู',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · อัลติทั้งสนาม 5.5x',
    passiveNameThai: 'กายาคำสาปไร้เทียมทาน',
    passiveDescThai: 'พลังโจมตีพื้นฐานระดับสูงสุด ขยายอาณาเขตผ่ามิติและเจาะเกราะ 25% ทั้งสนาม',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 1.6x',
    passiveNameThai: 'หมัดอุ่นเครื่องเพลิง',
    passiveDescThai: 'รวบรวมไฟไว้ที่หมัด เพิ่มจังหวะบุกประชิดแนวหน้าอย่างต่อเนื่อง',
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
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'Arrow',
    roleThai: 'มาร์กแมน · ยิงไกล 1.6x',
    passiveNameThai: 'สมาธิลูกศรวารี',
    passiveDescThai: 'ยิงธนูพลังน้ำจากแนวหลังอย่างต่อเนื่องด้วยโอกาสคริติคอลแม่นยำ',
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
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · สปีดสูง 1.6x',
    passiveNameThai: 'ก้าวเงาสายลม',
    passiveDescThai: 'เคลื่อนที่ด้วยความเร็วสูง ปิดฉากศัตรูด้วยคุไนวายุอย่างรวดเร็ว',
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
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · แนวหน้า 1.6x',
    passiveNameThai: 'โล่แห่งรุ่งอรุณ',
    passiveDescThai: 'พลังชีวิตและพลังป้องกันสูงกว่านักรบระดับเดียวกัน ยืนชนแนวหน้าได้มั่นคง',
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
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · ยิงไกล 1.6x',
    passiveNameThai: 'คาถามืดฝึกหัด',
    passiveDescThai: 'ปลดปล่อยลูกแก้วพลังความมืดจากระยะไกลสร้างดาเมจเวทสม่ำเสมอ',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 1.6x',
    passiveNameThai: 'เพลงดาบถ่านเพลิง',
    passiveDescThai: 'ชักดาบคาตานะอาบสะเก็ดไฟ ฟันประชิดด้วยคริดาเมจเฉียบคม',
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
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · ยิงไกล 1.6x',
    passiveNameThai: 'เกล็ดน้ำแข็งเยือกเย็น',
    passiveDescThai: 'ยิงเวทผลึกน้ำแข็งจากแนวหลังเพื่อสนับสนุนการทำดาเมจระยะไกล',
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
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'WindBlade',
    roleThai: 'มาร์กแมน · ยิงไกล 1.6x',
    passiveNameThai: 'ตาเหยี่ยวแห่งพายุ',
    passiveDescThai: 'เหวี่ยงคมมีดสายลมความเร็วสูงโจมตีศัตรูจากแนวหลังอย่างต่อเนื่อง',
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
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ซัพพอร์ต · ฟื้นฟูทีม 1.6x',
    passiveNameThai: 'พรฟื้นฟูสุริยัน',
    passiveDescThai: 'ร่ายเวทแสงฟื้นฟูพลังชีวิตให้เพื่อนร่วมทีมพร้อมยิงลำแสงช่วยโจมตี',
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
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · คริติคอลสูง 1.6x',
    passiveNameThai: 'คมมีดเงามืด',
    passiveDescThai: 'สปีดและอัตราคริติคอลโดดเด่นในระดับ R ลอบแทงเป้าหมายได้อย่างเฉียบขาด',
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
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ตีใกล้ 2.1x',
    passiveNameThai: 'ดาบเพลิงโลหิต',
    passiveDescThai: 'ฟาดฟันดาบใหญ่ธาตุไฟในแนวหน้า สร้างดาเมจหนักหน่วงและสมดุล',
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
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ซัพพอร์ต · ฟื้นฟู & โจมตี 2.1x',
    passiveNameThai: 'กระแสน้ำเยียวยา',
    passiveDescThai: 'ซัดคลื่นสมุทรครามใส่ศัตรูพร้อมฟื้นฟู HP ให้เพื่อนร่วมทีมอย่างสม่ำเสมอ',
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
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · สปีดสูง 2.1x',
    passiveNameThai: 'ดาบวายุความเร็วแสง',
    passiveDescThai: 'ความเร็วฟาดฟันและโอกาสคริติคอลโดดเด่น ปิดฉากศัตรูได้อย่างว่องไว',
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
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · ทะลวงแนว 2.1x',
    passiveNameThai: 'เกราะปีกวาลคิรี',
    passiveDescThai: 'DEF และ HP แนวหน้าสูง พร้อมหอกแสงทะลวงแนวหน้าและแนวหลังศัตรู',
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
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · คริดาเมจสูง 2.1x',
    passiveNameThai: 'คมเคียวสุริยคราส',
    passiveDescThai: 'คริติคอลรุนแรงและโจมตีไว ฟันเคียวเงามืดปลิดชีพเป้าหมายอย่างฉับไว',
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
  // Row 31: LelouchViBritannia (SECRET | Dark | Ranged | Tactical Carry/CC Caster | Absolute Geass 5.8x AoE + Stun + Team Buff)
  LelouchViBritannia: {
    id: 'LelouchViBritannia',
    spriteRow: 31,
    nameThai: 'ลูลูช วิทาเนีย',
    titleThai: 'จักรพรรดิกบฏผู้ครอบครองกีอัส',
    rarity: 'SECRET',
    element: 'Dark',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · สตั๊น & บัฟทีม 5.8x',
    passiveNameThai: 'จอมวางแผนภาคีอัศวินดำ',
    passiveDescThai: 'บัญชาการจากแนวหลังด้วยกีอัส สตั๊นศัตรูทั้งสนาม 2.2 วิ และบัฟ ATK +35% / CRIT DMG +45% ให้ทั้งทีม',
    baseHP: 3920,
    baseATK: 375,
    baseDEF: 156,
    baseSPD: 154,
    critRate: 0.36,
    critDamage: 2.28,
    ultimateNameThai: 'คำสั่งกีอัส - Absolute Geass',
    ultimateDescThai:
      'ปลดปล่อยสัญลักษณ์นกกีอัสสีแดงฉานครอบคลุมทั้งสมรภูมิ สร้างดาเมจธาตุมืด 580% ATK (เจาะเกราะ 35%) ทำให้ศัตรูทั้งหมดมึนงง/สตั๊น 2.2 วิ และเพิ่ม ATK +35% กับ Crit DMG +45% ให้ทั้งทีม 6 วิ',
    ultimateMultiplier: 5.8,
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
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'WindBlade',
    roleThai: 'แอซซาซิน · เร่งสปีด & โล่วายุ 5.5x',
    passiveNameThai: 'เพลงกระบี่สายลมพลิ้ว',
    passiveDescThai: 'โจมตีปกติเร่ง ASPD +10% (สูงสุด 3 ชั้น) อัลติลด DEF ศัตรู 20% และกางโล่วายุ 25% Max HP ให้เพื่อนร่วมทีม',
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

  // ==================== EVOLUTION EXCLUSIVE UR HERO (Row 33 — Excluded from ALL Gacha Banners) ====================
  // Row 33: GokuGod (UR | Light | Melee | Evolved from GoldenWarrior or Code GOD | God Kamehameha 7.8x AoE + 25% DEF Ignore + Stun)
  GokuGod: {
    id: 'GokuGod',
    spriteRow: 33,
    nameThai: 'โกคู (God)',
    titleThai: 'ร่างซูเปอร์ไซย่าก็อดเปลวเพลิงเทวะ',
    rarity: 'UR',
    element: 'Light',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ไฟเตอร์ · เทพเจ้าคลื่นเต่า 7.8x',
    passiveNameThai: 'ออร่าเปลวเพลิงเทพเจ้า',
    passiveDescThai: 'ได้รับจากระบบอีโวลูชั่นหรือโค้ด GOD เท่านั้น (ไม่ลงตู้กาชา) ปลดปล่อยคลื่นเต่าก็อดสะท้านพิภพเจาะเกราะ 25% และสตั๊นศัตรูทั้งสนาม',
    baseHP: 4050,
    baseATK: 485,
    baseDEF: 162,
    baseSPD: 158,
    critRate: 0.4,
    critDamage: 2.42,
    ultimateNameThai: 'เทพเจ้าซูเปอร์ไซย่า: คลื่นเต่าสะท้านพิภพ',
    ultimateDescThai:
      'เร่งออร่าเพลิงสีแดงฉานระดับเทพ พุ่งสกัดศัตรูแนวหน้าขึ้นกลางอากาศแล้วระดมยิงคลื่นเต่าสีทองแดงมหึมาใส่ทั้งสนาม 780% ATK (เจาะเกราะ 25%) พร้อมสตั๊นศัตรู 1.1 วิ',
    ultimateMultiplier: 7.8,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'GodKamehamehaUltimate',
    accentHex: '#EF4444',
    secondaryHex: '#FACC15',
    gachaExcluded: true,
  },

  // ==================== 10 NEW FANTASY R-RARITY HEROES (Rows 34..43) ====================
  ArthurSquire: {
    id: 'ArthurSquire',
    spriteRow: 34,
    nameThai: 'อัศวินฝึกหัด อาเธอร์',
    titleThai: 'โล่ผู้พิทักษ์แห่งรุ่งอรุณ',
    rarity: 'R',
    element: 'Light',
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · กระแทกโล่ & ตั้งการ์ด',
    passiveNameThai: 'จิตวิญญาณอัศวินฝึกหัด',
    passiveDescThai: 'ตั้งการ์ดลดความเสียหายแนวหน้าและกระแทกโล่สร้างโล่ป้องกันให้ตัวเอง',
    baseHP: 1920,
    baseATK: 138,
    baseDEF: 122,
    baseSPD: 96,
    critRate: 0.1,
    critDamage: 1.5,
    ultimateNameThai: 'โล่กระแทกศักดิ์สิทธิ์',
    ultimateDescThai: 'พุ่งกระแทกโล่แสงใส่ศัตรู 165% ATK พร้อมสร้างโล่แสงป้องกันตัวเอง 14% Max HP',
    ultimateMultiplier: 1.65,
    ultimateTargetType: 'Single',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FACC15',
    secondaryHex: '#FEF08A',
  },
  LeoRanger: {
    id: 'LeoRanger',
    spriteRow: 35,
    nameThai: 'พลธนูป่า ลีโอ',
    titleThai: 'ศรวายุแห่งพงไพร',
    rarity: 'R',
    element: 'Wind',
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'Arrow',
    roleThai: 'มาร์กแมน · ยิงธนูลมรัว',
    passiveNameThai: 'สายตาพรานป่า',
    passiveDescThai: 'ยิงธนูสายลมรวดเร็วแม่นยำพร้อมโอกาสคริติคอลสูงขึ้นในระยะไกล',
    baseHP: 1320,
    baseATK: 174,
    baseDEF: 72,
    baseSPD: 124,
    critRate: 0.18,
    critDamage: 1.62,
    ultimateNameThai: 'ห่าศรพายุป่า',
    ultimateDescThai: 'ระดมยิงลูกธนูวายุพุ่งเสียบศัตรูอย่างรวดเร็วสร้างดาเมจธาตุลม 175% ATK',
    ultimateMultiplier: 1.75,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#34D399',
    secondaryHex: '#A7F3D0',
  },
  MiaMage: {
    id: 'MiaMage',
    spriteRow: 36,
    nameThai: 'นักเวทฝึกหัด มีอา',
    titleThai: 'คทาเกล็ดน้ำแข็งเยาว์วัย',
    rarity: 'R',
    element: 'Water',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · ศรน้ำแข็ง & ลดความเร็ว',
    passiveNameThai: 'ไอเย็นแช่แข็ง',
    passiveDescThai: 'เวทมนตร์น้ำแข็งทำให้ศัตรูเคลื่อนไหวและโจมตีช้าลงชั่วขณะ',
    baseHP: 1280,
    baseATK: 178,
    baseDEF: 68,
    baseSPD: 112,
    critRate: 0.15,
    critDamage: 1.58,
    ultimateNameThai: 'คลื่นศรเหมันต์',
    ultimateDescThai: 'ยิงศรน้ำแข็งบริสุทธิ์ 170% ATK ใส่ศัตรูพร้อมทำให้ติดสถานะช้าลง -25%',
    ultimateMultiplier: 1.7,
    ultimateTargetType: 'Single',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
  },
  LilyPriestess: {
    id: 'LilyPriestess',
    spriteRow: 37,
    nameThai: 'นักบวชสาว ลิลลี่',
    titleThai: 'ระฆังมนตราฟื้นฟูแสง',
    rarity: 'R',
    element: 'Light',
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ซัพพอร์ต · ฮีลทีม & เสริมเกราะ',
    passiveNameThai: 'พรระฆังศักดิ์สิทธิ์',
    passiveDescThai: 'ปล่อยคลื่นแสงรักษาเพื่อนร่วมทีมและช่วยยืดระยะการยืนหยัดในสนามรบ',
    baseHP: 1520,
    baseATK: 146,
    baseDEF: 88,
    baseSPD: 114,
    critRate: 0.12,
    critDamage: 1.5,
    ultimateNameThai: 'บทสวดแสงเยียวยา',
    ultimateDescThai: 'โจมตีด้วยลำแสง 150% ATK พร้อมฟื้นฟู HP เพื่อนร่วมทีมทั้งหมด 12% Max HP',
    ultimateMultiplier: 1.5,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FEF08A',
    secondaryHex: '#FDE047',
  },
  KaiShadow: {
    id: 'KaiShadow',
    spriteRow: 38,
    nameThai: 'โจรเงา ไค',
    titleThai: 'มีดสั้นลอบสังหารใต้เงา',
    rarity: 'R',
    element: 'Dark',
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · แทงหลัง & เลือดไหล',
    passiveNameThai: 'ฝีเท้าไร้เงา',
    passiveDescThai: 'โจมตีรวดเร็วด้วยมีดคู่พร้อมอัตราคริติคอลและดาเมจคริติคอลที่เฉียบคม',
    baseHP: 1340,
    baseATK: 184,
    baseDEF: 66,
    baseSPD: 134,
    critRate: 0.22,
    critDamage: 1.72,
    ultimateNameThai: 'คมมีดลอบแทงเงา',
    ultimateDescThai: 'พุ่งแทงจุดตายศัตรูสร้างดาเมจธาตุมืด 185% ATK พร้อมสร้างบาดแผลเผาผลาญต่อเนื่อง',
    ultimateMultiplier: 1.85,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#A855F7',
    secondaryHex: '#C084FC',
  },
  RenRonin: {
    id: 'RenRonin',
    spriteRow: 39,
    nameThai: 'นักดาบพเนจร เร็น',
    titleThai: 'คมคาตานะเปลวเพลิงพเนจร',
    rarity: 'R',
    element: 'Fire',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · คอมโบฟันเพลิง',
    passiveNameThai: 'จิตดาบเพลิงร้อน',
    passiveDescThai: 'ฟันคอมโบดาบไฟอย่างต่อเนื่อง สร้างความเสียหายสมดุลทั้งรุกและรับ',
    baseHP: 1620,
    baseATK: 172,
    baseDEF: 86,
    baseSPD: 118,
    critRate: 0.16,
    critDamage: 1.62,
    ultimateNameThai: 'เพลงดาบเพลิงสะบั้น',
    ultimateDescThai: 'พุ่งฟันคอมโบเปลวเพลิงต่อเนื่องใส่ศัตรูสร้างดาเมจธาตุไฟ 175% ATK',
    ultimateMultiplier: 1.75,
    ultimateTargetType: 'Single',
    ultimateVfx: 'FireDragonWave',
    accentHex: '#F97316',
    secondaryHex: '#FDBA74',
  },
  BronSentinel: {
    id: 'BronSentinel',
    spriteRow: 40,
    nameThai: 'ทหารยามหินผา บรอน',
    titleThai: 'กำแพงเหล็กกล้าแห่งป้อมปราการ',
    rarity: 'R',
    element: 'Fire',
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · กำแพงเหล็ก & โล่ตัวเอง',
    passiveNameThai: 'เกราะหินผาเหล็กกล้า',
    passiveDescThai: 'ค่า HP และ DEF แข็งแกร่งสูง พร้อมเปิดโล่เหล็กดูดซับดาเมจให้ตัวเอง',
    baseHP: 2040,
    baseATK: 132,
    baseDEF: 130,
    baseSPD: 90,
    critRate: 0.08,
    critDamage: 1.5,
    ultimateNameThai: 'ปราการเหล็กคำราม',
    ultimateDescThai: 'กระแทกโล่ยักษ์สร้างดาเมจธาตุไฟ 160% ATK พร้อมกางโล่เหล็ก 16% Max HP ให้ตัวเอง',
    ultimateMultiplier: 1.6,
    ultimateTargetType: 'Single',
    ultimateVfx: 'RedHawkFlameBurst',
    accentHex: '#FB923C',
    secondaryHex: '#FED7AA',
  },
  TimGunner: {
    id: 'TimGunner',
    spriteRow: 41,
    nameThai: 'นักแม่นปืนกลไก ทิม',
    titleThai: 'ไรเฟิลกระสุนระเบิดสตีมพังก์',
    rarity: 'R',
    element: 'Fire',
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'Fireball',
    roleThai: 'มาร์กแมน · ไรเฟิลกระสุนระเบิด',
    passiveNameThai: 'กระสุนดินปืนแรงสูง',
    passiveDescThai: 'ยิงกระสุนระเบิดระยะไกลที่ทรงพลังและสร้างแรงปะทะรุนแรง',
    baseHP: 1350,
    baseATK: 180,
    baseDEF: 70,
    baseSPD: 120,
    critRate: 0.19,
    critDamage: 1.65,
    ultimateNameThai: 'กระสุนปืนใหญ่กลไก',
    ultimateDescThai: 'เล็งยิงกระสุนเพลิงระเบิดแรงสูงสร้างดาเมจธาตุไฟ 180% ATK',
    ultimateMultiplier: 1.8,
    ultimateTargetType: 'Single',
    ultimateVfx: 'RedHawkFlameBurst',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE68A',
  },
  ZenShaman: {
    id: 'ZenShaman',
    spriteRow: 42,
    nameThai: 'หมอผีหมอกดำ เซน',
    titleThai: 'คำสาปหมอกรัตติกาล',
    rarity: 'R',
    element: 'Dark',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · คำสาปเงา DoT',
    passiveNameThai: 'หมอกคำสาปกัดกร่อน',
    passiveDescThai: 'ร่ายคำสาปเงาดำกัดกร่อนศัตรูให้เสียพลังชีวิตอย่างต่อเนื่อง',
    baseHP: 1310,
    baseATK: 176,
    baseDEF: 72,
    baseSPD: 113,
    critRate: 0.15,
    critDamage: 1.6,
    ultimateNameThai: 'คำสาปวิญญาณหมอกดำ',
    ultimateDescThai: 'ปล่อยคลื่นวิญญาณคำสาป 170% ATK พร้อมติดคำสาปเผาผลาญต่อเนื่อง',
    ultimateMultiplier: 1.7,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#C084FC',
    secondaryHex: '#E9D5FF',
  },
  NoahBard: {
    id: 'NoahBard',
    spriteRow: 43,
    nameThai: 'นักกวีสายลม โนอา',
    titleThai: 'พิณวายุปลุกใจกองทัพ',
    rarity: 'R',
    element: 'Wind',
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'WindBlade',
    roleThai: 'ซัพพอร์ต · บทเพลงเร่ง ATK & สปีด',
    passiveNameThai: 'ท่วงทำนองเร่งจังหวะ',
    passiveDescThai: 'บรรเลงบทเพลงแห่งสายลมช่วยเร่งพลังโจมตีและความเร็วให้เพื่อนร่วมทีม',
    baseHP: 1460,
    baseATK: 152,
    baseDEF: 82,
    baseSPD: 126,
    critRate: 0.14,
    critDamage: 1.55,
    ultimateNameThai: 'บทเพลงสายลมเร่งศึก',
    ultimateDescThai: 'ดีดพิณคลื่นลม 155% ATK พร้อมปลุกพลัง ATK +15% ให้เพื่อนร่วมทีมทั้งทีม 5 วิ',
    ultimateMultiplier: 1.55,
    ultimateTargetType: 'Single',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#2DD4BF',
    secondaryHex: '#99F6E4',
  },

  // ==================== 7 NEW FANTASY SR-RARITY HEROES (Rows 44..50) ====================
  IgnisGeneral: {
    id: 'IgnisGeneral',
    spriteRow: 44,
    nameThai: 'แม่ทัพเกราะเพลิง อิกนิส',
    titleThai: 'ขุนพลเกราะแม็กม่าไร้พ่าย',
    rarity: 'SR',
    element: 'Fire',
    role: 'tank',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แทงค์ · เกราะแม็กม่า & เผาโต้กลับ',
    passiveNameThai: 'เกราะหลอมละลาย',
    passiveDescThai: 'ยืนหยัดรับดาเมจแนวหน้าด้วยเกราะเพลิง สร้างโล่ไฟและเผาไหม้ศัตรูรอบตัว',
    baseHP: 2680,
    baseATK: 196,
    baseDEF: 162,
    baseSPD: 102,
    critRate: 0.14,
    critDamage: 1.65,
    ultimateNameThai: 'ปราการแม็กม่าปะทุ',
    ultimateDescThai: 'ทุบค้อนเพลิงใส่ศัตรู 215% ATK กางโล่เพลิง 22% Max HP ให้ตัวเองและเผาไหม้ศัตรู',
    ultimateMultiplier: 2.15,
    ultimateTargetType: 'Single',
    ultimateVfx: 'RengokuFlameDragon',
    accentHex: '#EF4444',
    secondaryHex: '#FCA5A5',
  },
  VesperMoon: {
    id: 'VesperMoon',
    spriteRow: 45,
    nameThai: 'นักล่าเงาจันทร์ เวสเปอร์',
    titleThai: 'คมมีดคู่ใต้แสงจันทร์สีเลือด',
    rarity: 'SR',
    element: 'Dark',
    role: 'assassin',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'แอซซาซิน · พุ่งมีดคู่คริดาเมจสูง',
    passiveNameThai: 'คมจันทร์สังหาร',
    passiveDescThai: 'พุ่งจู่โจมด้วยความเร็วสูงสุดและปลดปล่อยคริติคอลเบิร์สท์รุนแรง',
    baseHP: 1840,
    baseATK: 264,
    baseDEF: 88,
    baseSPD: 146,
    critRate: 0.28,
    critDamage: 1.92,
    ultimateNameThai: 'เงาจันทร์สะบั้นคู่',
    ultimateDescThai: 'พุ่งทะยานฟันมีดคู่เงาจันทร์ 240% ATK สร้างความเสียหายคริติคอลรุนแรง',
    ultimateMultiplier: 2.4,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#A855F7',
    secondaryHex: '#DDD6FE',
  },
  SerenaTide: {
    id: 'SerenaTide',
    spriteRow: 46,
    nameThai: 'จอมเวทวารี เซเรน่า',
    titleThai: 'ราชินีคลื่นสมุทรตรีศูล',
    rarity: 'SR',
    element: 'Water',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'แคสเตอร์ · คลื่นยักษ์ทะลวง & ลดเกราะ',
    passiveNameThai: 'กระแสน้ำวนสะกดพลัง',
    passiveDescThai: 'เวทมนตร์มหาสมุทรทะลวงแนวศัตรูพร้อมลดความต้านทานของเป้าหมาย',
    baseHP: 1820,
    baseATK: 256,
    baseDEF: 92,
    baseSPD: 124,
    critRate: 0.2,
    critDamage: 1.75,
    ultimateNameThai: 'มหาคลื่นสึนามิพิโรธ',
    ultimateDescThai: 'ซัดคลื่นยักษ์ทะลวงแนวศัตรู 225% ATK พร้อมทำให้ศัตรูติดสถานะช้าลงและเกราะแตก',
    ultimateMultiplier: 2.25,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'MegiddoWaterBeam',
    accentHex: '#38BDF8',
    secondaryHex: '#7DD3FC',
  },
  FalconSky: {
    id: 'FalconSky',
    spriteRow: 47,
    nameThai: 'พรานเหยี่ยวเวหา ฟอลคอน',
    titleThai: 'ศรเหยี่ยวทะลุเมฆา',
    rarity: 'SR',
    element: 'Wind',
    role: 'marksman',
    attackType: 'Ranged',
    projectileStyle: 'Arrow',
    roleThai: 'มาร์กแมน · ศรทะลวง & ออร่าคริติคอล',
    passiveNameThai: 'เนตรเหยี่ยวเวหา',
    passiveDescThai: 'ยิงศรวายุทะลุทะลวงพร้อมอัตราคริติคอลระดับนักแม่นธนูชั้นยอด',
    baseHP: 1860,
    baseATK: 258,
    baseDEF: 90,
    baseSPD: 138,
    critRate: 0.27,
    critDamage: 1.86,
    ultimateNameThai: 'ศรพายุเหยี่ยวทะลวง',
    ultimateDescThai: 'ยิงศรลมความเร็วสูงทะลวงเป้าหมายต่อเนื่อง 230% ATK พร้อมเร่ง ATK ทีม +15%',
    ultimateMultiplier: 2.3,
    ultimateTargetType: 'LinePierce',
    ultimateVfx: 'EmeraldDragonTornado',
    accentHex: '#34D399',
    secondaryHex: '#6EE7B7',
  },
  WolfBerserker: {
    id: 'WolfBerserker',
    spriteRow: 48,
    nameThai: 'นักรบคลั่ง วูล์ฟ',
    titleThai: 'กรงเล็บหมาป่าเพลิงคลั่ง',
    rarity: 'SR',
    element: 'Fire',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · กรงเล็บดูดเลือดคลั่ง',
    passiveNameThai: 'สายเลือดหมาป่าคลั่ง',
    passiveDescThai: 'ยิ่งสู้ยิ่งดุเดือด กรงเล็บเพลิงดูดเลือดฟื้นฟูตัวเองเมื่อปลดปล่อยสกิล',
    baseHP: 2340,
    baseATK: 252,
    baseDEF: 108,
    baseSPD: 132,
    critRate: 0.22,
    critDamage: 1.82,
    ultimateNameThai: 'กรงเล็บคลั่งกระหายเลือด',
    ultimateDescThai: 'กระหน่ำขย้ำศัตรูด้วยกรงเล็บเพลิง 235% ATK พร้อมดูดเลือดฟื้นฟู HP ตัวเอง 18% Max HP',
    ultimateMultiplier: 2.35,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ChainsawCrimsonBurst',
    accentHex: '#F43F5E',
    secondaryHex: '#FDA4AF',
  },
  ElenaSaintess: {
    id: 'ElenaSaintess',
    spriteRow: 49,
    nameThai: 'นักบุญแสงศักดิ์สิทธิ์ เอเลน่า',
    titleThai: 'ทูตสวรรค์ผู้ชำระล้างบาดแผล',
    rarity: 'SR',
    element: 'Light',
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ซัพพอร์ต · ฮีลหมู่แรง & ล้างดีบัฟ',
    passiveNameThai: 'รัศมีนักบุญชำระล้าง',
    passiveDescThai: 'ฟื้นฟูพลังชีวิตทั้งทีมอย่างทรงพลังพร้อมชำระล้างดีบัฟทั้งหมดให้เพื่อนร่วมทีม',
    baseHP: 2120,
    baseATK: 214,
    baseDEF: 118,
    baseSPD: 126,
    critRate: 0.16,
    critDamage: 1.62,
    ultimateNameThai: 'พรศักดิ์สิทธิ์ชำระล้าง',
    ultimateDescThai: 'ลำแสงศักดิ์สิทธิ์โจมตี 195% ATK พร้อมฟื้นฟู HP ทั้งทีม 18% Max HP และล้างดีบัฟทั้งหมด',
    ultimateMultiplier: 1.95,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'GoldenKamehamehaBeam',
    accentHex: '#FDE047',
    secondaryHex: '#FEF9C3',
  },
  GaleGlacier: {
    id: 'GaleGlacier',
    spriteRow: 50,
    nameThai: 'อัศวินน้ำแข็ง เกล',
    titleThai: 'ดาบใหญ่ธารน้ำแข็งนิรันดร์',
    rarity: 'SR',
    element: 'Water',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟเตอร์ · ดาบน้ำแข็งแช่แข็ง & โล่น้ำแข็ง',
    passiveNameThai: 'เกราะผลึกธารน้ำแข็ง',
    passiveDescThai: 'ฟันดาบใหญ่น้ำแข็งหยุดการเคลื่อนไหวศัตรูพร้อมเสริมโล่น้ำแข็งให้ตัวเอง',
    baseHP: 2420,
    baseATK: 238,
    baseDEF: 128,
    baseSPD: 120,
    critRate: 0.2,
    critDamage: 1.78,
    ultimateNameThai: 'ดาบธารน้ำแข็งสะบั้น',
    ultimateDescThai: 'ฟันดาบผลึกน้ำแข็ง 225% ATK แช่แข็งสตั๊นศัตรู 1 วิ และกางโล่น้ำแข็ง 15% Max HP ให้ตัวเอง',
    ultimateMultiplier: 2.25,
    ultimateTargetType: 'Single',
    ultimateVfx: 'StarburstSlashWave',
    accentHex: '#67E8F9',
    secondaryHex: '#CFFAFE',
  },

  // ==================== 1 NEW FANTASY SSR-RARITY FIRE EMPRESS HERO (Row 51) ====================
  AureliaEmpress: {
    id: 'AureliaEmpress',
    spriteRow: 51,
    nameThai: 'จักรพรรดินีเพลิงสุริยัน ออโรร่า',
    titleThai: 'ผู้บัญชาสุริยคราสอัคคี',
    rarity: 'SSR',
    element: 'Fire',
    role: 'caster',
    attackType: 'Ranged',
    projectileStyle: 'Fireball',
    roleThai: 'แคสเตอร์ · อุกกาบาตสุริยคราส AoE & บัฟสกิล +20%',
    passiveNameThai: 'มงกุฎสุริยันแผดเผา',
    passiveDescThai: 'คทาสุริยันเรียกอุกกาบาตเผาผลาญศัตรูทั้งสนาม พร้อมปลุกพลังสกิลและพลังโจมตีให้ทั้งทีม +20%',
    baseHP: 2740,
    baseATK: 334,
    baseDEF: 118,
    baseSPD: 138,
    critRate: 0.29,
    critDamage: 1.98,
    ultimateNameThai: 'สุริยคราสผลาญพิภพ',
    ultimateDescThai:
      'อัญเชิญอุกกาบาตสุริยคราสถล่มศัตรูทั้งสนาม สร้างดาเมจธาตุไฟ 340% ATK เผาไหม้ศัตรูต่อเนื่อง 4 วิ และเพิ่มพลังสกิล/ATK ให้เพื่อนร่วมทีมทั้งหมด +20% นาน 6 วิ',
    ultimateMultiplier: 3.4,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'SolarEclipseCataclysm',
    accentHex: '#F97316',
    secondaryHex: '#FACC15',
  },

  // ==================== ORIGINAL UR-RARITY LIGHT SUPPORT GODDESS (Row 52) ====================
  AstraeaGoddess: {
    id: 'AstraeaGoddess',
    spriteRow: 52,
    nameThai: 'อัสเตรีย เทพธิดาแห่งตราชั่ง',
    titleThai: 'เทพธิดาพิพากษาแห่งแสงสี่ปีก',
    rarity: 'UR',
    element: 'Light',
    role: 'support',
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ซัพพอร์ต · ฮีลสมดุล, โล่แสง, บัฟ ATK/คริ +25% & ล้างดีบัฟ',
    passiveNameThai: 'สมดุลแห่งสวรรค์',
    passiveDescThai:
      'เพิ่ม DEF และประสิทธิภาพการรับฮีลให้ทั้งทีม +15% พร้อมล้างดีบัฟ 1 สถานะให้เพื่อนร่วมทีมทุก 8 วิ (ตีปกติ แสงพิพากษาบริสุทธิ์ ยิงลูกแก้วแสงพร้อมฮีลเพื่อนที่ HP ต่ำสุด)',
    baseHP: 3680,
    baseATK: 320,
    baseDEF: 162,
    baseSPD: 146,
    critRate: 0.28,
    critDamage: 1.95,
    ultimateNameThai: 'ตราชั่งพิพากษาแห่งเทพเจ้า',
    ultimateDescThai:
      'ชูตราชั่งทองคำอัญเชิญตราชั่งสวรรค์และสัญลักษณ์ปีกแสง 4 ปีกเหนือสนามรบ ฟื้นฟู HP ทั้งทีมอย่างสมดุล กางโล่แสงป้องกัน บัฟ ATK และอัตราคริติคอล +25% นาน 6 วิ พร้อมสร้างดาเมจธาตุแสง 250% ATK ใส่ศัตรูทั้งหมด',
    ultimateMultiplier: 2.5,
    ultimateTargetType: 'TeamHealAndStrike',
    ultimateVfx: 'CelestialScalesOfJudgment',
    accentHex: '#FACC15',
    secondaryHex: '#FFFBEB',
  },

  // ==================== 2ND-STAGE EVOLUTION EXCLUSIVE SECRET HERO (Row 53 — Excluded from ALL Gacha & Codes) ====================
  GokuUI: {
    id: 'GokuUI',
    spriteRow: 53,
    nameThai: 'GOKU (UI)',
    titleThai: 'ร่างสัญชาตญาณอัตนิยมสมบูรณ์แบบ',
    rarity: 'SECRET',
    element: 'Light',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'EnergyOrb',
    roleThai: 'ไฟเตอร์ SECRET · หลบหลีก 2.5 วิ & คลื่นเต่าจักรวาล 9.2x',
    passiveNameThai: 'กายใจไร้ขีดจำกัด (Mastered Ultra Instinct)',
    passiveDescThai:
      'ได้รับจากการวิวัฒนาการ โกคู (God) UR เท่านั้น (ไม่มีในตู้กาชาและโค้ด) เมื่อใช้อัลติเมทจะหลบหลีกทุกการโจมตีอัตโนมัติ 2.5 วิ พร้อมสร้างดาเมจธาตุแสงระดับ SECRET เจาะเกราะ 35%',
    baseHP: 4820,
    baseATK: 580,
    baseDEF: 196,
    baseSPD: 174,
    critRate: 0.48,
    critDamage: 2.7,
    ultimateNameThai: 'สัญชาตญาณแห่งเทพเจ้า: คลื่นเต่าสะท้านจักรวาล',
    ultimateDescThai:
      'หลบหลีกทุกการโจมตีอัตโนมัติ 2.5 วิ พร้อมร่างเงาแสงเงิน พุ่งซัดคลื่นกระแทกใส่ศัตรูทุกตัวแล้วปลดปล่อย Autonomous Kamehameha สีเงิน-ฟ้ามหึมาใส่ทั้งสนาม 920% ATK (เจาะเกราะ 35% + สตั๊น 1.4 วิ)',
    ultimateMultiplier: 9.2,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'AutonomousKamehameha',
    accentHex: '#E2E8F0',
    secondaryHex: '#38BDF8',
    gachaExcluded: true,
  },

  // ==================== LIMITED UR FIRE SWORDSWOMAN (Row 54) ====================
  // Row 54: Fenghuang (Limited UR Pure DPS | Fire | Melee Swordswoman | Phoenix Empress | 6.8x Multi-Hit + Burn DoT)
  Fenghuang: {
    id: 'Fenghuang',
    spriteRow: 54,
    nameThai: 'เฟิ่งหวง (Fenghuang)',
    titleThai: 'จักรพรรดินีฟีนิกซ์ · Phoenix Empress (LIMITED)',
    rarity: 'UR',
    element: 'Fire',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'Fireball',
    roleThai: 'ดาเมจหลักลิมิเต็ด · ทะยานฟ้า 6.8x + เผาไหม้',
    passiveNameThai: 'ปีกฟีนิกซ์จุติใหม่ (Ashes to Dawn)',
    passiveDescThai:
      'เพลงดาบอัคคีฟีนิกซ์ระดับสูง ตีเร็วจัด พร้อมเปลวเพลิงจักรพรรดินีเจาะเกราะ 35% และเผาไหม้ DoT ต่อเนื่อง',
    baseHP: 4180,
    baseATK: 485,
    baseDEF: 165,
    baseSPD: 172,
    critRate: 0.44,
    critDamage: 2.55,
    ultimateNameThai: 'ทะยานฟ้า - เพลิงฟีนิกซ์จักรพรรดินี',
    ultimateDescThai:
      'กางปีกฟีนิกซ์สีทองแดงสะบัดคลื่นดาบเพลิงระเบิดร่างพญาหงส์ไฟ 20 เฟรมโจมตีต่อเนื่องใส่ศัตรูทุกตัวรวม 680% ATK (เจาะเกราะ 35%) พร้อมติดสถานะเผาไหม้เพลิงจักรพรรดินีต่อเนื่อง 4 วิ',
    ultimateMultiplier: 6.8,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'PhoenixAscension20F',
    accentHex: '#F43F5E',
    secondaryHex: '#FBBF24',
    limitedExclusive: true,
  },
  // Row 55: Kaelth (SR | Dark | Fighter | Default Starter Hero)
  kaelth: {
    id: 'kaelth',
    spriteRow: 55,
    nameThai: 'เคลธ์ (Kaelth)',
    nameEn: 'Kaelth',
    titleThai: 'นักดาบสูญญากาศผู้ไร้ความทรงจำ',
    titleEn: 'Amnesiac Void Swordsman',
    loreThai: 'ชายหนุ่มผู้ไร้ความทรงจำ ที่เดินทางไปพร้อมกับเธอ เพื่อค้นหาความหมายของการมีอยู่',
    loreEn: 'A young man with no memories who travels alongside her to find the meaning of his existence.',
    rarity: 'SR',
    element: 'Dark',
    role: 'fighter',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ไฟท์เตอร์ธาตุมืด · ลดเกราะ + เร่งคริติคอล & พลังงาน',
    roleEn: 'Dark Fighter · DEF Break + Crit & Energy Surge',
    passiveNameThai: 'ปณิธานผู้ไร้ความทรงจำ (Amnesiac\'s Resolve)',
    passiveNameEn: 'Amnesiac\'s Resolve',
    passiveDescThai: 'เพิ่มอัตราคริติคอลตนเอง +15% และฟื้นฟูพลังงานโบนัส +8 ทุกครั้งที่สร้างความเสียหาย',
    passiveDescEn: 'Increases own Crit Rate by +15% and grants +8 bonus Energy whenever dealing damage.',
    baseHP: 2240,
    baseATK: 268,
    baseDEF: 112,
    baseSPD: 136,
    critRate: 0.24,
    critDamage: 1.85,
    ultimateNameThai: 'ดาบสะบั้นสุริยคราส (Eclipse Severance)',
    ultimateNameEn: 'Eclipse Severance',
    ultimateDescThai:
      'ฟาดฟันดาบสูญญากาศธาตุมืดปิดฉากอย่างรุนแรง 285% ATK (เจาะเกราะ 15%) และสร้างความเสียหายเพิ่ม +35% หากเป้าหมายมีสถานะดีบัฟใดก็ได้',
    ultimateDescEn:
      'Unleashes a high-impact Dark finisher slash for 285% ATK (15% DEF Ignore), dealing +35% bonus damage if the target has any active debuff.',
    ultimateMultiplier: 2.85,
    ultimateTargetType: 'Single',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#A855F7',
    secondaryHex: '#38BDF8',
    splashUrl: KAELTH_SPLASH_ART_URL,
    portraitUrl: KAELTH_SPLASH_ART_URL,
    portraitObjectPosition: '48% 10%',
  },
  // Row 56: Lunaria (SR | Dark | Debuffer | Stage 1-1 Free Trial & Clear Unlock Hero)
  lunaria: {
    id: 'lunaria',
    spriteRow: 56,
    nameThai: 'ลูนาเรีย (Lunaria)',
    nameEn: 'Lunaria',
    titleThai: 'บุปผาคราสจันทรา',
    titleEn: 'Twilight Eclipse Debuffer',
    loreThai: '..อีกครั้งสินะ? งั้นก็ไปกันเถอะ',
    loreEn: "...Once again, huh? Then let's go together.",
    rarity: 'SR',
    element: 'Dark',
    role: 'caster',
    attackType: 'Melee',
    projectileStyle: 'None',
    roleThai: 'ดีบัฟเฟอร์ธาตุมืด · ลดเกราะ + จุดอ่อนความมืด + ซินเนอร์จี Kaelth',
    roleEn: 'Dark Debuffer · DEF Break + Dark Vulnerability + Kaelth Synergy',
    passiveNameThai: 'พันธะแห่งชะตากรรม (Fated Resonance)',
    passiveNameEn: 'Fated Resonance',
    passiveDescThai:
      'เพิ่มอัตราติดดีบัฟ +25% · ซินเนอร์จี Kaelth: เมื่อลงทีมคู่กับ Kaelth ทั้งคู่ได้รับ +15% ATK และ +10% Crit Rate และทุกครั้งที่ลูนาเรียติดดีบัฟ Kaelth จะได้รับ +10 พลังงาน',
    passiveDescEn:
      '+25% Effect Hit Rate. Kaelth Synergy: When deployed with Kaelth, both gain +15% ATK & +10% Crit Rate, and whenever Lunaria inflicts a debuff, Kaelth gains +10 Energy.',
    baseHP: 2080,
    baseATK: 256,
    baseDEF: 106,
    baseSPD: 144,
    critRate: 0.22,
    critDamage: 1.78,
    ultimateNameThai: 'บทเพลงคราสจันทรา (Eclipse Requiem)',
    ultimateNameEn: 'Eclipse Requiem',
    ultimateDescThai:
      'ฟาดฟันคลื่นกลีบดอกไม้มืดใส่ศัตรูทั้งหมด 220% ATK (เจาะเกราะ 20%) สร้างความเสียหายเพิ่ม +18% ต่อดีบัฟแต่ละชนิดบนศัตรู และยืดเวลาดีบัฟทั้งหมดบนศัตรู +1 เทิร์น',
    ultimateDescEn:
      'Heavy AoE Dark finisher (220% ATK, 20% DEF Ignore) dealing +18% bonus damage per active debuff on each enemy and extending all existing debuffs by +1 turn.',
    ultimateMultiplier: 2.2,
    ultimateTargetType: 'AllEnemies',
    ultimateVfx: 'ShadowMonarchSlash',
    accentHex: '#C084FC',
    secondaryHex: '#7E22CE',
    splashUrl: '/assets/sprites/lunaria_splash.png',
    portraitUrl: '/assets/sprites/lunaria_portrait.png',
    portraitObjectPosition: '50% 25%',
  },
};

export const LUNARIA_SPLASH_ART_URL = '/assets/sprites/lunaria_splash.png';
export const LUNARIA_PORTRAIT_URL = '/assets/sprites/lunaria_portrait.png';

export function getUnclaimedCollectionHeroIds(profile: PlayerProfile): string[] {
  const claimedSet = new Set(profile.claimedCollectionIds ?? []);
  return HERO_LIST.filter((h) => Boolean(profile.ownedHeroes[h.id]) && !claimedSet.has(h.id)).map(
    (h) => h.id
  );
}

export const HERO_LIST: HeroDefinition[] = Object.values(HEROES);

export function getAllUrHeroes(): HeroDefinition[] {
  return HERO_LIST.filter((h) => h.rarity === 'UR' && !h.gachaExcluded && !h.limitedExclusive);
}

export function getGachaPoolByRarity(rarity: RarityType): HeroDefinition[] {
  return HERO_LIST.filter(
    (h) => h.rarity === rarity && !h.gachaExcluded && !h.limitedExclusive && h.rarity !== 'SECRET'
  );
}

export function getFeaturedRateUpUrHero(nowMs: number = Date.now()): {
  hero: HeroDefinition;
  nextHero: HeroDefinition;
  hourIndex: number;
  rotationIndex: number;
  remainingSec: number;
  countdownMMSS: string;
  allUrHeroes: HeroDefinition[];
} {
  const allUrHeroes = getAllUrHeroes();
  const poolLen = Math.max(1, allUrHeroes.length);
  const hourSlot = Math.floor(nowMs / 3600000);
  const rotationIndex = hourSlot % poolLen;
  const nextIndex = (rotationIndex + 1) % poolLen;
  const hero = allUrHeroes[rotationIndex] ?? HEROES.CurseKingSukuna;
  const nextHero = allUrHeroes[nextIndex] ?? hero;
  const nextHourMs = (hourSlot + 1) * 3600000;
  const remainingSec = Math.max(0, Math.floor((nextHourMs - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const countdownMMSS = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return {
    hero,
    nextHero,
    hourIndex: hourSlot,
    rotationIndex,
    remainingSec,
    countdownMMSS,
    allUrHeroes,
  };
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
    descriptionThai: 'อาวุธดาบสำริดช่องโจมตี เพิ่มพลังโจมตี โอกาสคริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'ชุดเกราะหนังช่องป้องกัน เพิ่ม HP พลังป้องกัน และลดดาเมจเบื้องต้น',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องรางช่องของตกแต่ง เพิ่ม ATK ดาเมจคริติคอล ดาเมจสกิล และสปีด',
    slot: 'Relic',
    slotType: 'accessory',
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
    descriptionThai: 'อาวุธเหล็กกล้าช่องโจมตี เพิ่มพลังโจมตี โอกาสคริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'เกราะอกเหล็กกล้าช่องป้องกัน เพิ่มพลังชีวิต พลังป้องกัน และลดดาเมจที่ได้รับ',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องประดับช่องของตกแต่ง เพิ่ม HP DEF ลดดาเมจ และเร่งการฟื้นพลังงาน',
    slot: 'Relic',
    slotType: 'accessory',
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
    descriptionThai: 'อาวุธเวทสีม่วงช่องโจมตี เพิ่ม ATK โอกาสคริ และดาเมจสกิลสูง',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'เสื้อคลุมอาคมช่องป้องกัน เพิ่ม Max HP DEF และม่านพลังลดดาเมจ',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องประดับช่องของตกแต่ง เร่งพลังโจมตี ดาเมจคริติคอล ดาเมจสกิล และพลังงาน',
    slot: 'Relic',
    slotType: 'accessory',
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
    descriptionThai: 'อาวุธดาบศักดิ์สิทธิ์ช่องโจมตี เพิ่ม ATK คริเรต และดาเมจสกิล',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'เกราะอัศวินทองคำช่องป้องกัน เสริมพลังชีวิต เกราะ และลดความเสียหายระดับแนวหน้า',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องประดับช่องของตกแต่ง เสริม ATK คริติคอล ดาเมจสกิล และความเร็วโจมตี',
    slot: 'Relic',
    slotType: 'accessory',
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
    descriptionThai: 'อาวุธระดับ UR ช่องโจมตี มอบ ATK Crit Rate และดาเมจสกิลขั้นสุด',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'เกราะเงาทมิฬระดับ UR ช่องป้องกัน เสริม HP DEF และลดดาเมจมหาศาล',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องประดับระดับ UR ช่องของตกแต่ง เร่ง ATK Crit DMG ดาเมจสกิล และพลังงานสูงสุด',
    slot: 'Relic',
    slotType: 'accessory',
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
    descriptionThai: 'อาวุธระดับ UR ช่องโจมตี เปล่งแสงพิพากษา เพิ่ม ATK คริติคอล และดาเมจสกิล',
    slot: 'Weapon',
    slotType: 'offense',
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
    descriptionThai: 'เกราะศักดิ์สิทธิ์ระดับ UR ช่องป้องกัน มอบพลังชีวิต ค่าป้องกัน และลดดาเมจสูงสุด',
    slot: 'Armor',
    slotType: 'tank',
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
    descriptionThai: 'เครื่องประดับระดับ UR ช่องของตกแต่ง เพิ่ม HP DEF ลดความเสียหาย และพลังงาน',
    slot: 'Relic',
    slotType: 'accessory',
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

function matchesGearId(gear: GearInstance, id: string | null | undefined): boolean {
  if (!id) return false;
  return gear.uid === id || (Boolean(gear.instanceId) && gear.instanceId === id);
}

export function getGearOwnerHeroId(
  gear: GearInstance,
  ownedHeroes: Record<string, OwnedHeroData>
): string | null {
  for (const [heroId, h] of Object.entries(ownedHeroes)) {
    if (
      matchesGearId(gear, h.equippedDamageId) ||
      matchesGearId(gear, h.equippedTankId) ||
      matchesGearId(gear, h.equippedAccessoryId)
    ) {
      return heroId;
    }
  }
  if (gear.equippedHeroId && ownedHeroes[gear.equippedHeroId]) {
    return gear.equippedHeroId;
  }
  return null;
}

export function countGearDuplicates(gear: GearInstance, gearInventory: GearInstance[]): number {
  return gearInventory.filter(
    (g) => g.uid !== gear.uid && g.templateId === gear.templateId && g.equippedHeroId === null
  ).length;
}

export function getHeroEquippedGearTriad(
  heroId: string,
  gearInventory: GearInstance[],
  ownedHero?: OwnedHeroData | null
): {
  offense: GearInstance | null;
  tank: GearInstance | null;
  accessory: GearInstance | null;
} {
  let offense: GearInstance | null = null;
  let tank: GearInstance | null = null;
  let accessory: GearInstance | null = null;

  if (ownedHero?.equippedDamageId) {
    const found = gearInventory.find((g) => matchesGearId(g, ownedHero.equippedDamageId));
    if (found && GEAR_TEMPLATES[found.templateId]?.slotType === 'offense') {
      offense = found;
    }
  }
  if (ownedHero?.equippedTankId) {
    const found = gearInventory.find((g) => matchesGearId(g, ownedHero.equippedTankId));
    if (found && GEAR_TEMPLATES[found.templateId]?.slotType === 'tank') {
      tank = found;
    }
  }
  if (ownedHero?.equippedAccessoryId) {
    const found = gearInventory.find((g) => matchesGearId(g, ownedHero.equippedAccessoryId));
    if (found && GEAR_TEMPLATES[found.templateId]?.slotType === 'accessory') {
      accessory = found;
    }
  }

  // Fallback for legacy saves referencing gear.equippedHeroId
  for (const gear of gearInventory) {
    if (gear.equippedHeroId !== heroId) continue;
    const tpl = GEAR_TEMPLATES[gear.templateId];
    if (!tpl) continue;
    if (tpl.slotType === 'offense' && !offense) offense = gear;
    else if (tpl.slotType === 'tank' && !tank) tank = gear;
    else if (tpl.slotType === 'accessory' && !accessory) accessory = gear;
  }

  return { offense, tank, accessory };
}

export function getHeroEquippedDualGear(
  heroId: string,
  gearInventory: GearInstance[],
  ownedHero?: OwnedHeroData | null
): {
  damage: GearInstance | null;
  tank: GearInstance | null;
  accessory: GearInstance | null;
} {
  const triad = getHeroEquippedGearTriad(heroId, gearInventory, ownedHero);
  return { damage: triad.offense, tank: triad.tank, accessory: triad.accessory };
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
      equippedAccessoryId: null,
    };
  }

  const nextInventory = gearInventory.map((g) => ({
    ...g,
    instanceId: g.instanceId || g.uid,
  }));
  const claimedGearUids = new Set<string>();

  // 1. Honor explicit hero slot links first strictly by GearSlotType ('offense' | 'tank' | 'accessory')
  for (const [heroId, rawHero] of Object.entries(ownedHeroes)) {
    const hero = nextHeroes[heroId];
    if (!hero) continue;

    if (rawHero.equippedDamageId) {
      const g = nextInventory.find((item) => matchesGearId(item, rawHero.equippedDamageId));
      const tpl = g ? GEAR_TEMPLATES[g.templateId] : null;
      if (g && !claimedGearUids.has(g.uid) && tpl) {
        if (tpl.slotType === 'offense') {
          hero.equippedDamageId = g.uid;
          g.equippedHeroId = heroId;
          claimedGearUids.add(g.uid);
        } else if (tpl.slotType === 'accessory' && !rawHero.equippedAccessoryId) {
          // Graceful legacy migration when an accessory used to sit in equippedDamageId
          hero.equippedAccessoryId = g.uid;
          g.equippedHeroId = heroId;
          claimedGearUids.add(g.uid);
        }
      }
    }

    if (rawHero.equippedTankId) {
      const g = nextInventory.find((item) => matchesGearId(item, rawHero.equippedTankId));
      const tpl = g ? GEAR_TEMPLATES[g.templateId] : null;
      if (g && !claimedGearUids.has(g.uid) && tpl) {
        if (tpl.slotType === 'tank') {
          hero.equippedTankId = g.uid;
          g.equippedHeroId = heroId;
          claimedGearUids.add(g.uid);
        } else if (tpl.slotType === 'accessory' && !hero.equippedAccessoryId && !rawHero.equippedAccessoryId) {
          // Graceful legacy migration when a defensive relic used to sit in equippedTankId
          hero.equippedAccessoryId = g.uid;
          g.equippedHeroId = heroId;
          claimedGearUids.add(g.uid);
        }
      }
    }

    if (rawHero.equippedAccessoryId) {
      const g = nextInventory.find((item) => matchesGearId(item, rawHero.equippedAccessoryId));
      const tpl = g ? GEAR_TEMPLATES[g.templateId] : null;
      if (g && !claimedGearUids.has(g.uid) && tpl && tpl.slotType === 'accessory') {
        hero.equippedAccessoryId = g.uid;
        g.equippedHeroId = heroId;
        claimedGearUids.add(g.uid);
      }
    }
  }

  // 2. Migrate / sync any remaining gear.equippedHeroId links (highest score wins per slotType)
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
    if (tpl.slotType === 'offense' && !hero.equippedDamageId) {
      hero.equippedDamageId = g.uid;
      claimedGearUids.add(g.uid);
    } else if (tpl.slotType === 'tank' && !hero.equippedTankId) {
      hero.equippedTankId = g.uid;
      claimedGearUids.add(g.uid);
    } else if (tpl.slotType === 'accessory' && !hero.equippedAccessoryId) {
      hero.equippedAccessoryId = g.uid;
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
  slotTypeMap: Partial<Record<GearSlotType, GearInstance>>;
  categoryMap: Partial<Record<GearCategory, GearInstance>>;
  slotMap: Partial<Record<GearSlot, GearInstance>>;
  setCounts: Partial<Record<GearSetId, number>>;
  activeSetId: GearSetId | null;
  activeSet: GearSetDefinition | null;
} {
  const triad = getHeroEquippedGearTriad(heroId, gearInventory, ownedHero);
  const slotTypeMap: Partial<Record<GearSlotType, GearInstance>> = {};
  const categoryMap: Partial<Record<GearCategory, GearInstance>> = {};
  const slotMap: Partial<Record<GearSlot, GearInstance>> = {};
  const setCounts: Partial<Record<GearSetId, number>> = {};

  for (const gear of [triad.offense, triad.tank, triad.accessory]) {
    if (!gear) continue;
    const tpl = GEAR_TEMPLATES[gear.templateId];
    if (!tpl) continue;
    slotTypeMap[tpl.slotType] = gear;
    categoryMap[tpl.category] = gear;
    slotMap[tpl.slot] = gear;
    setCounts[tpl.setId] = (setCounts[tpl.setId] ?? 0) + 1;
  }

  // 3-piece Set Bonus activates when all 3 slots (Offense + Tank + Accessory) belong to the same set (3/3)
  let activeSetId: GearSetId | null = null;
  for (const [setId, cnt] of Object.entries(setCounts) as [GearSetId, number][]) {
    if (cnt >= 3) {
      activeSetId = setId;
      break;
    }
  }

  return {
    slotTypeMap,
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
  // Equipment drops in Infinite Tower ('InfiniteTower') and Ancient Armory ('GearDungeon')
  if (mode !== 'InfiniteTower') return null;
  const dropChance = isBoss ? 1.0 : 0.72;
  if (Math.random() > dropChance) return null;
  return rollTowerGearDrop(wave, isBoss);
}

export function rollGearDungeonDrops(tier: number): string[] {
  const def = getGearDungeonTierDef(tier);
  const pickOne = (weights: { rarity: GearRarity; weight: number }[]): string => {
    const totalW = weights.reduce((s, w) => s + w.weight, 0);
    let r = Math.random() * totalW;
    let chosen: GearRarity = weights[0]?.rarity ?? 'R';
    for (const w of weights) {
      r -= w.weight;
      if (r <= 0) {
        chosen = w.rarity;
        break;
      }
    }
    const pool = Object.values(GEAR_TEMPLATES).filter((t) => t.rarity === chosen);
    return pool[Math.floor(Math.random() * pool.length)]?.templateId ?? 'wpn_vanguard_steel';
  };

  const drops: string[] = [pickOne(def.rarityWeights)];
  if (Math.random() < def.bonusSecondDropChance) {
    // Bonus second drop uses tier weights (capped to one rarity lower or same tier for excitement)
    drops.push(pickOne(def.rarityWeights));
  }
  return drops;
}

export function computeStoryStageSweepRewards(
  chapter: number,
  stage: number
): {
  gold: number;
  exp: number;
  enhanceStones: number;
  elementalStones: number;
  element: ElementType;
} {
  const stageIdx = getStoryStageIndex(chapter, stage);
  const chDef = getStoryChapter(chapter);
  const isChapterBoss = stage === STORY_STAGES_PER_CHAPTER;
  return {
    gold: Math.floor((110 + stageIdx * 42) * (isChapterBoss ? 2.6 : 1)),
    exp: Math.floor((42 + stageIdx * 16) * (isChapterBoss ? 2.2 : 1)),
    enhanceStones: isChapterBoss ? 4 : 1,
    elementalStones: isChapterBoss ? 2 : 0,
    element: chDef.element,
  };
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
      lifestealPct: 0,
      skillCooldownRedPct: 0,
      healShieldPct: 0,
      combatPower: 0,
      activeSetId: null,
    };
  }

  const clampedLevel = Math.min(owned.levelCap, Math.max(1, owned.level));
  const clampedStars = Math.max(0, Math.min(MAX_HERO_STARS, Math.floor(owned.stars || 0)));
  const breakthroughTier = owned.levelCap === 80 ? 3 : owned.levelCap === 60 ? 2 : owned.levelCap === 40 ? 1 : 0;
  const rarityInfo = RARITY_INFO[def.rarity];
  const isFenghuangApexDps = def.id === 'Fenghuang';
  const rarityGrowth = isFenghuangApexDps ? 0.23 : rarityInfo.levelGrowth; // Fenghuang Limited UR matches SECRET 23%/lvl growth
  const baseStatMult = isFenghuangApexDps ? 1.6 : rarityInfo.baseStatMult; // Fenghuang Limited UR matches SECRET +60% base scaling
  const levelMult = 1 + (clampedLevel - 1) * rarityGrowth + breakthroughTier * 0.2;
  // Each Star permanently boosts HP, ATK, DEF and Ultimate Skill multiplier by +15%
  const starMult = 1 + clampedStars * HERO_STAR_BOOST_PER_LEVEL;
  const ultStarMultiplier = 1 + clampedStars * HERO_STAR_BOOST_PER_LEVEL;
  const totalMult = baseStatMult * levelMult * starMult;

  let hp = Math.floor(def.baseHP * totalMult);
  let atk = Math.floor(def.baseATK * totalMult);
  let defStat = Math.floor(def.baseDEF * totalMult);
  let spd = Math.floor(def.baseSPD * (1 + clampedStars * 0.03));
  let critRate = def.critRate + (isFenghuangApexDps ? breakthroughTier * 0.025 + clampedStars * 0.015 : 0);
  let critDamage = def.critDamage + (isFenghuangApexDps ? breakthroughTier * 0.1 + clampedStars * 0.06 : 0);
  let ultDmgBonus = 0;
  let dmgReductionPct = 0;
  let energyRegenMult = 1;
  let lifestealPct = 0;
  let skillCooldownRedPct = 0;
  let healShieldPct = 0;

  let gearHpPct = 0;
  let gearAtkPct = 0;
  let gearSpdPct = 0;

  // Combine stats from ALL 3 separated slots (Offense + Tank + Accessory)
  const triadGear = getHeroEquippedGearTriad(owned.id, gearInventory, owned);
  for (const gear of [triadGear.offense, triadGear.tank, triadGear.accessory]) {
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
  const resolvedTraitId = owned.traitId ? (TRAITS[owned.traitId] ? owned.traitId : LEGACY_TRAIT_ID_MAP[owned.traitId]) : null;
  const trait = resolvedTraitId ? TRAITS[resolvedTraitId] : null;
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
    lifestealPct += trait.lifestealPct ?? 0;
    skillCooldownRedPct += trait.skillCooldownRedPct ?? 0;
    healShieldPct += trait.healShieldPct ?? 0;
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
      lifestealPct * 1200 +
      skillCooldownRedPct * 1000 +
      healShieldPct * 900 +
      (activeSet ? 380 : 0)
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
    lifestealPct,
    skillCooldownRedPct,
    healShieldPct,
    combatPower,
    activeSetId: setStatus.activeSetId,
  };
}

export function autoEquipBestGearForHero(
  heroId: string,
  gearInventory: GearInstance[],
  _allowSwapFromOthers = false,
  ownedHeroes?: Record<string, OwnedHeroData>
): {
  updatedInventory: GearInstance[];
  updatedOwnedHeroes?: Record<string, OwnedHeroData>;
  changedCount: number;
} {
  const baseSync = ownedHeroes
    ? syncHeroEquipmentLinks(ownedHeroes, gearInventory)
    : { ownedHeroes: undefined, gearInventory: gearInventory.map((g) => ({ ...g })) };

  const next = baseSync.gearInventory.map((g) => ({ ...g }));
  let changedCount = 0;

  // Strictly identify every item instance ID already equipped by OTHER heroes so Auto-Equip NEVER steals gear!
  const equippedByOtherHeroIds = new Set<string>();

  if (baseSync.ownedHeroes) {
    for (const [id, h] of Object.entries(baseSync.ownedHeroes)) {
      if (id === heroId) continue;
      if (h.equippedDamageId) equippedByOtherHeroIds.add(h.equippedDamageId);
      if (h.equippedTankId) equippedByOtherHeroIds.add(h.equippedTankId);
      if (h.equippedAccessoryId) equippedByOtherHeroIds.add(h.equippedAccessoryId);
    }
  }
  for (const g of next) {
    if (g.equippedHeroId && g.equippedHeroId !== heroId) {
      equippedByOtherHeroIds.add(g.uid);
      if (g.instanceId) equippedByOtherHeroIds.add(g.instanceId);
    }
  }

  // Scan ONLY unequipped items in inventory (+ heroId's own currently worn items), NEVER stealing from others
  const isAvailableForHero = (g: GearInstance): boolean => {
    if (equippedByOtherHeroIds.has(g.uid)) return false;
    if (g.instanceId && equippedByOtherHeroIds.has(g.instanceId)) return false;
    if (g.equippedHeroId !== null && g.equippedHeroId !== heroId) return false;
    return g.equippedHeroId === null || g.equippedHeroId === heroId;
  };

  const usable = next.filter(isAvailableForHero);

  let bestSetLoadout: Record<GearSlotType, GearInstance> | null = null;
  let bestSetTotalScore = -1;

  for (const setDef of GEAR_SET_LIST) {
    const pickSlotType = (slotType: GearSlotType): GearInstance | null => {
      const cands = usable
        .filter((g) => {
          const tpl = GEAR_TEMPLATES[g.templateId];
          return tpl && tpl.slotType === slotType && tpl.setId === setDef.id;
        })
        .sort((a, b) => getGearScore(b) - getGearScore(a));
      return cands[0] ?? null;
    };
    const off = pickSlotType('offense');
    const tnk = pickSlotType('tank');
    const acc = pickSlotType('accessory');
    if (off && tnk && acc) {
      const setBonusScore = getGearScore(off) + getGearScore(tnk) + getGearScore(acc) + 1200;
      if (setBonusScore > bestSetTotalScore) {
        bestSetTotalScore = setBonusScore;
        bestSetLoadout = { offense: off, tank: tnk, accessory: acc };
      }
    }
  }

  const bestPerSlotType: Partial<Record<GearSlotType, GearInstance>> = {};
  let bestIndividualTotalScore = 0;
  for (const st of GEAR_SLOT_TYPES) {
    const cands = usable
      .filter((g) => GEAR_TEMPLATES[g.templateId]?.slotType === st)
      .sort((a, b) => getGearScore(b) - getGearScore(a));
    if (cands[0]) {
      bestPerSlotType[st] = cands[0];
      bestIndividualTotalScore += getGearScore(cands[0]);
    }
  }

  const chosenBySlot: Partial<Record<GearSlotType, GearInstance>> =
    bestSetLoadout && bestSetTotalScore >= bestIndividualTotalScore
      ? bestSetLoadout
      : bestPerSlotType;

  for (const st of GEAR_SLOT_TYPES) {
    const bestGear = chosenBySlot[st];
    const currentEquipped =
      next.find((g) => g.equippedHeroId === heroId && GEAR_TEMPLATES[g.templateId]?.slotType === st) ??
      null;
    if (bestGear && bestGear.uid !== currentEquipped?.uid) {
      if (currentEquipped) currentEquipped.equippedHeroId = null;
      bestGear.equippedHeroId = heroId;
      changedCount += 1;
    }
  }

  if (baseSync.ownedHeroes) {
    const nextHeroes: Record<string, OwnedHeroData> = {};
    for (const [id, h] of Object.entries(baseSync.ownedHeroes)) {
      if (id === heroId) {
        const off = next.find(
          (g) => g.equippedHeroId === heroId && GEAR_TEMPLATES[g.templateId]?.slotType === 'offense'
        );
        const tnk = next.find(
          (g) => g.equippedHeroId === heroId && GEAR_TEMPLATES[g.templateId]?.slotType === 'tank'
        );
        const acc = next.find(
          (g) => g.equippedHeroId === heroId && GEAR_TEMPLATES[g.templateId]?.slotType === 'accessory'
        );
        nextHeroes[id] = {
          ...h,
          equippedDamageId: off?.uid ?? null,
          equippedTankId: tnk?.uid ?? null,
          equippedAccessoryId: acc?.uid ?? null,
        };
      } else {
        nextHeroes[id] = { ...h };
      }
    }
    const synced = syncHeroEquipmentLinks(nextHeroes, next);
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
  const syncedStart = syncHeroEquipmentLinks(ownedHeroes, gearInventory);
  const ranked = Object.values(syncedStart.ownedHeroes)
    .map((h) => ({
      id: h.id,
      baseCP: calculateHeroStats(h, syncedStart.gearInventory).combatPower,
    }))
    .sort((a, b) => (b.baseCP === a.baseCP ? a.id.localeCompare(b.id) : b.baseCP - a.baseCP));

  const bestSquad = ranked.slice(0, 5).map((r) => r.id);
  let curOwned = syncedStart.ownedHeroes;
  let curInv = syncedStart.gearInventory;

  // Equip ONLY available (unequipped) items onto squad heroes without stealing gear from any other hero
  for (const heroId of bestSquad) {
    const res = autoEquipBestGearForHero(heroId, curInv, false, curOwned);
    curInv = res.updatedInventory;
    if (res.updatedOwnedHeroes) {
      curOwned = res.updatedOwnedHeroes;
    }
  }

  const finalSynced = syncHeroEquipmentLinks(curOwned, curInv);

  let totalCP = 0;
  for (const heroId of bestSquad) {
    const owned = finalSynced.ownedHeroes[heroId];
    if (owned) totalCP += calculateHeroStats(owned, finalSynced.gearInventory).combatPower;
  }

  return {
    bestSquad,
    updatedInventory: finalSynced.gearInventory,
    updatedOwnedHeroes: finalSynced.ownedHeroes,
    totalCP,
  };
}

export function getExpNeeded(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.35));
}

// ==================== CONTINUOUS / MILESTONE / DAILY QUESTS (MIN 50 GEMS) ====================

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
    titleThai: 'ผ่านเวฟหรือด่าน 5 ครั้ง',
    metric: 'wavesCleared',
    target: 5,
    rewardGems: 50,
    rewardGold: 500,
  },
  {
    id: 'daily_upgrade_1',
    category: 'daily',
    titleThai: 'อัปเกรดฮีโร่หรืออุปกรณ์ 1 ครั้ง',
    metric: 'anyUpgrades',
    target: 1,
    rewardGems: 50,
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

export const ONLINE_DAILY_QUESTS: OnlineDailyQuestDefinition[] = [
  {
    id: 'online_5m',
    minutes: 5,
    targetSeconds: 5 * 60,
    titleThai: 'ออนไลน์ต่อเนื่อง 5 นาที',
    rewardGems: 50,
  },
  {
    id: 'online_15m',
    minutes: 15,
    targetSeconds: 15 * 60,
    titleThai: 'ออนไลน์ต่อเนื่อง 15 นาที',
    rewardGems: 80,
  },
  {
    id: 'online_30m',
    minutes: 30,
    targetSeconds: 30 * 60,
    titleThai: 'ออนไลน์ต่อเนื่อง 30 นาที',
    rewardGems: 120,
  },
  {
    id: 'online_60m',
    minutes: 60,
    targetSeconds: 60 * 60,
    titleThai: 'ออนไลน์ต่อเนื่อง 60 นาที',
    rewardGems: 200,
  },
];

export const REPEATABLE_LOOP_QUESTS: RepeatableLoopQuestDefinition[] = [
  {
    id: 'repeatable_dungeon',
    titleThai: 'นักล่าดันเจี้ยน',
    subtitleThai: 'ผ่านดันเจี้ยนใดก็ได้ครบทุกๆ 10 ครั้ง (รวมกวาดล้าง)',
    stepTarget: 10,
    rewardGems: 100,
  },
  {
    id: 'repeatable_kills',
    titleThai: 'ผู้พิชิตศัตรู',
    subtitleThai: 'กำจัดศัตรูสะสมครบทุกๆ 100 ตัว',
    stepTarget: 100,
    rewardGems: 50,
  },
  {
    id: 'repeatable_summons',
    titleThai: 'นักสุ่มผู้มั่งคั่ง',
    subtitleThai: 'สุ่มกาชาอัญเชิญฮีโร่ครบทุกๆ 10 ครั้ง',
    stepTarget: 10,
    rewardGems: 60,
  },
];

const STORY_MILESTONE_GEMS_BY_CHAPTER: number[] = [100, 120, 140, 160, 180, 200, 220, 250, 275, 300];

export const STORY_MILESTONE_QUESTS: StoryMilestoneQuestDefinition[] = STORY_CHAPTERS.map((ch, idx) => ({
  id: `story_ch_${ch.chapter}`,
  chapter: ch.chapter,
  stageId: `${ch.chapter}-${STORY_STAGES_PER_CHAPTER}`,
  titleThai: `พิชิตด่านสตอรี่ ${ch.chapter}-${STORY_STAGES_PER_CHAPTER}`,
  subtitleThai: `ผ่านบอส ${ch.titleThai} (${ch.bossNameThai}) ครั้งแรก`,
  rewardGems: STORY_MILESTONE_GEMS_BY_CHAPTER[idx] ?? 100 + idx * 20,
}));

export function getDamageQuestTierSpec(tierIndex: number): {
  tier: number;
  target: number;
  rewardGems: number;
} {
  const safeTier = Math.max(0, Math.floor(tierIndex) || 0);
  if (safeTier === 0) return { tier: 0, target: 100_000, rewardGems: 50 };
  if (safeTier === 1) return { tier: 1, target: 1_000_000, rewardGems: 75 };
  if (safeTier === 2) return { tier: 2, target: 10_000_000, rewardGems: 100 };
  if (safeTier === 3) return { tier: 3, target: 50_000_000, rewardGems: 125 };
  if (safeTier === 4) return { tier: 4, target: 100_000_000, rewardGems: 150 };
  return {
    tier: safeTier,
    target: 100_000_000 + (safeTier - 4) * 150_000_000,
    rewardGems: 150,
  };
}

export function isStoryMilestoneUnlockedByClear(profile: PlayerProfile, chapter: number): boolean {
  const stageId = `${chapter}-${STORY_STAGES_PER_CHAPTER}`;
  if ((profile.clearedStoryStages ?? []).includes(stageId)) return true;
  const maxIdx = getStoryStageIndex(profile.maxStoryChapter || 1, profile.maxStoryStage || 1);
  return maxIdx > getStoryStageIndex(chapter, STORY_STAGES_PER_CHAPTER);
}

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
    rewardGems: 100,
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
  god: {
    code: 'god',
    titleThai: 'ปลดล็อกฮีโร่พิเศษ UR โกคู (God) ฟรี!',
    gems: 0,
    gold: 0,
    unlockHeroId: 'GokuGod',
  },
  ui: {
    code: 'ui',
    titleThai: 'ปลดล็อกฮีโร่พิเศษ SECRET GOKU (UI) ฟรี!',
    gems: 0,
    gold: 0,
    unlockHeroId: 'GokuUI',
  },
  admin: {
    code: 'admin',
    titleThai: 'ปลดล็อกฮีโร่ทั้งหมดในเกม (R / SR / SSR / UR / SECRET)',
    gems: 0,
    gold: 0,
    unlockAllHeroes: true,
  },
  key: {
    code: 'key',
    titleThai: 'รับกุญแจดันเจี้ยน ×5 ฟรี!',
    gems: 0,
    gold: 0,
    evoKeys: 5,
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
    damageTierClaimed: 0,
    dungeonLoopClaimed: 0,
    killsLoopClaimed: 0,
    summonsLoopClaimed: 0,
    onlineDailyClaimedIds: [],
    milestoneClaimedIds: [],
  };
}

export function refreshQuestResets(profile: PlayerProfile, now: Date = new Date()): PlayerProfile {
  const todayKey = getLocalDateKey(now);
  const weekKey = getLocalIsoWeekKey(now);
  const cur = profile.quests ?? createInitialQuestProgress(now);
  const needDailyReset = cur.dailyDateKey !== todayKey;
  const needQuickAfkReset = (profile.quickAfkDateKey ?? '') !== todayKey;
  const needWeeklyReset = cur.weeklyWeekKey !== weekKey;
  if (!needDailyReset && !needQuickAfkReset && !needWeeklyReset) {
    return profile;
  }
  return {
    ...profile,
    onlineSecondsToday: needDailyReset ? 0 : (profile.onlineSecondsToday ?? 0),
    quickAfkCountToday: needQuickAfkReset ? 0 : Math.max(0, profile.quickAfkCountToday ?? 0),
    quickAfkDateKey: todayKey,
    quests: {
      ...cur,
      dailyDateKey: todayKey,
      weeklyWeekKey: weekKey,
      dailyProgress: needDailyReset ? {} : cur.dailyProgress,
      weeklyProgress: needWeeklyReset ? {} : cur.weeklyProgress,
      dailyClaimedIds: needDailyReset ? [] : cur.dailyClaimedIds,
      weeklyClaimedIds: needWeeklyReset ? [] : cur.weeklyClaimedIds,
      onlineDailyClaimedIds: needDailyReset ? [] : (cur.onlineDailyClaimedIds ?? []),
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

export function getRepeatableQuestMetrics(profile: PlayerProfile) {
  const q = profile.quests;
  const damageTierSpec = getDamageQuestTierSpec(q.damageTierClaimed ?? 0);
  const totalDamage = profile.totalDamageDealt ?? 0;
  let readyDamageTiers = 0;
  while (totalDamage >= getDamageQuestTierSpec((q.damageTierClaimed ?? 0) + readyDamageTiers).target) {
    readyDamageTiers += 1;
    if (readyDamageTiers > 50) break;
  }

  const dungeonClears = profile.dungeonClearsCount ?? 0;
  const readyDungeonLoops = Math.max(
    0,
    Math.floor(dungeonClears / 10) - (q.dungeonLoopClaimed ?? 0)
  );

  const totalKills = profile.totalEnemiesKilled ?? 0;
  const readyKillLoops = Math.max(0, Math.floor(totalKills / 100) - (q.killsLoopClaimed ?? 0));

  const totalPulls = profile.totalPulls ?? 0;
  const readySummonLoops = Math.max(0, Math.floor(totalPulls / 10) - (q.summonsLoopClaimed ?? 0));

  return {
    damageTierSpec,
    totalDamage,
    readyDamageTiers,
    dungeonClears,
    readyDungeonLoops,
    totalKills,
    readyKillLoops,
    totalPulls,
    readySummonLoops,
  };
}

export function getQuestTabClaimableCounts(
  profile: PlayerProfile,
  extraOnlineSeconds = 0,
  now: Date = new Date()
): {
  repeatable: number;
  milestones: number;
  daily: number;
  total: number;
} {
  const fresh = refreshQuestResets(profile, now);
  const rep = getRepeatableQuestMetrics(fresh);

  const repeatable =
    (rep.readyDamageTiers > 0 ? 1 : 0) +
    (rep.readyDungeonLoops > 0 ? 1 : 0) +
    (rep.readyKillLoops > 0 ? 1 : 0) +
    (rep.readySummonLoops > 0 ? 1 : 0);

  const claimedMilestones = fresh.quests.milestoneClaimedIds ?? [];
  const milestones = STORY_MILESTONE_QUESTS.filter(
    (m) => isStoryMilestoneUnlockedByClear(fresh, m.chapter) && !claimedMilestones.includes(m.id)
  ).length;

  const dailyActionCount = DAILY_QUESTS.filter(
    (q) =>
      (fresh.quests.dailyProgress[q.metric] ?? 0) >= q.target &&
      !fresh.quests.dailyClaimedIds.includes(q.id)
  ).length;

  const totalOnlineSec = (fresh.onlineSecondsToday ?? 0) + Math.max(0, extraOnlineSeconds);
  const claimedOnline = fresh.quests.onlineDailyClaimedIds ?? [];
  const dailyOnlineCount = ONLINE_DAILY_QUESTS.filter(
    (q) => totalOnlineSec >= q.targetSeconds && !claimedOnline.includes(q.id)
  ).length;

  const daily = dailyActionCount + dailyOnlineCount;
  return {
    repeatable,
    milestones,
    daily,
    total: repeatable + milestones + daily,
  };
}

export function getClaimableQuestCount(profile: PlayerProfile, now: Date = new Date()): number {
  return getQuestTabClaimableCounts(profile, 0, now).total;
}

export function claimQuestById(
  profile: PlayerProfile,
  category: QuestCategory,
  questId: string,
  now: Date = new Date()
): { updated: PlayerProfile; gemsGained: number; goldGained: number; summaryLabel: string } | null {
  const cur = refreshQuestResets(profile, now);

  if (category === 'daily') {
    const onlineQuest = ONLINE_DAILY_QUESTS.find((q) => q.id === questId);
    if (onlineQuest) {
      const claimedOnline = cur.quests.onlineDailyClaimedIds ?? [];
      if (
        (cur.onlineSecondsToday ?? 0) < onlineQuest.targetSeconds ||
        claimedOnline.includes(onlineQuest.id)
      ) {
        return null;
      }
      const updated: PlayerProfile = {
        ...cur,
        gems: cur.gems + onlineQuest.rewardGems,
        quests: {
          ...cur.quests,
          onlineDailyClaimedIds: [...claimedOnline, onlineQuest.id],
        },
      };
      return {
        updated,
        gemsGained: onlineQuest.rewardGems,
        goldGained: 0,
        summaryLabel: onlineQuest.titleThai,
      };
    }

    const dailyQuest = DAILY_QUESTS.find((q) => q.id === questId);
    if (!dailyQuest) return null;
    if (
      (cur.quests.dailyProgress[dailyQuest.metric] ?? 0) < dailyQuest.target ||
      cur.quests.dailyClaimedIds.includes(dailyQuest.id)
    ) {
      return null;
    }
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + dailyQuest.rewardGems,
      gold: cur.gold + (dailyQuest.rewardGold ?? 0),
      quests: {
        ...cur.quests,
        dailyClaimedIds: [...cur.quests.dailyClaimedIds, dailyQuest.id],
      },
    };
    return {
      updated,
      gemsGained: dailyQuest.rewardGems,
      goldGained: dailyQuest.rewardGold ?? 0,
      summaryLabel: dailyQuest.titleThai,
    };
  }

  if (category === 'milestones') {
    const ms = STORY_MILESTONE_QUESTS.find((m) => m.id === questId);
    const claimedMs = cur.quests.milestoneClaimedIds ?? [];
    if (!ms || !isStoryMilestoneUnlockedByClear(cur, ms.chapter) || claimedMs.includes(ms.id)) {
      return null;
    }
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + ms.rewardGems,
      quests: {
        ...cur.quests,
        milestoneClaimedIds: [...claimedMs, ms.id],
      },
    };
    return {
      updated,
      gemsGained: ms.rewardGems,
      goldGained: 0,
      summaryLabel: ms.titleThai,
    };
  }

  // Repeatable quests
  if (questId === 'repeatable_damage') {
    const curTier = cur.quests.damageTierClaimed ?? 0;
    const spec = getDamageQuestTierSpec(curTier);
    if ((cur.totalDamageDealt ?? 0) < spec.target) {
      return null;
    }
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + spec.rewardGems,
      quests: {
        ...cur.quests,
        damageTierClaimed: curTier + 1,
      },
    };
    return {
      updated,
      gemsGained: spec.rewardGems,
      goldGained: 0,
      summaryLabel: `นักรบผู้บ้าคลั่ง (ขั้น ${curTier + 1})`,
    };
  }

  if (questId === 'repeatable_dungeon') {
    const claimedLoops = cur.quests.dungeonLoopClaimed ?? 0;
    const ready = Math.max(0, Math.floor((cur.dungeonClearsCount ?? 0) / 10) - claimedLoops);
    if (ready <= 0) return null;
    const gemsGained = ready * 100;
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + gemsGained,
      quests: {
        ...cur.quests,
        dungeonLoopClaimed: claimedLoops + ready,
      },
    };
    return {
      updated,
      gemsGained,
      goldGained: 0,
      summaryLabel: `นักล่าดันเจี้ยน ×${ready} รอบ`,
    };
  }

  if (questId === 'repeatable_kills') {
    const claimedLoops = cur.quests.killsLoopClaimed ?? 0;
    const ready = Math.max(0, Math.floor((cur.totalEnemiesKilled ?? 0) / 100) - claimedLoops);
    if (ready <= 0) return null;
    const gemsGained = ready * 50;
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + gemsGained,
      quests: {
        ...cur.quests,
        killsLoopClaimed: claimedLoops + ready,
      },
    };
    return {
      updated,
      gemsGained,
      goldGained: 0,
      summaryLabel: `ผู้พิชิตศัตรู ×${ready} รอบ`,
    };
  }

  if (questId === 'repeatable_summons') {
    const claimedLoops = cur.quests.summonsLoopClaimed ?? 0;
    const ready = Math.max(0, Math.floor((cur.totalPulls ?? 0) / 10) - claimedLoops);
    if (ready <= 0) return null;
    const gemsGained = ready * 60;
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + gemsGained,
      quests: {
        ...cur.quests,
        summonsLoopClaimed: claimedLoops + ready,
      },
    };
    return {
      updated,
      gemsGained,
      goldGained: 0,
      summaryLabel: `นักสุ่มผู้มั่งคั่ง ×${ready} รอบ`,
    };
  }

  return null;
}

export function claimAllReadyQuests(
  profile: PlayerProfile,
  now: Date = new Date()
): { updated: PlayerProfile; gemsGained: number; goldGained: number; claimedCount: number } {
  let cur = refreshQuestResets(profile, now);
  let gemsGained = 0;
  let goldGained = 0;
  let claimedCount = 0;

  // 1. Repeatable Damage tiers (claim all reached tiers in sequence)
  let guard = 0;
  while (guard < 50) {
    guard += 1;
    const res = claimQuestById(cur, 'repeatable', 'repeatable_damage', now);
    if (!res) break;
    cur = res.updated;
    gemsGained += res.gemsGained;
    goldGained += res.goldGained;
    claimedCount += 1;
  }

  // 2. Repeatable loop quests
  for (const id of ['repeatable_dungeon', 'repeatable_kills', 'repeatable_summons'] as const) {
    const res = claimQuestById(cur, 'repeatable', id, now);
    if (res) {
      cur = res.updated;
      gemsGained += res.gemsGained;
      goldGained += res.goldGained;
      claimedCount += 1;
    }
  }

  // 3. Story Milestones
  for (const ms of STORY_MILESTONE_QUESTS) {
    const res = claimQuestById(cur, 'milestones', ms.id, now);
    if (res) {
      cur = res.updated;
      gemsGained += res.gemsGained;
      goldGained += res.goldGained;
      claimedCount += 1;
    }
  }

  // 4. Daily Action & Daily Online quests
  for (const dq of DAILY_QUESTS) {
    const res = claimQuestById(cur, 'daily', dq.id, now);
    if (res) {
      cur = res.updated;
      gemsGained += res.gemsGained;
      goldGained += res.goldGained;
      claimedCount += 1;
    }
  }
  for (const oq of ONLINE_DAILY_QUESTS) {
    const res = claimQuestById(cur, 'daily', oq.id, now);
    if (res) {
      cur = res.updated;
      gemsGained += res.gemsGained;
      goldGained += res.goldGained;
      claimedCount += 1;
    }
  }

  return { updated: cur, gemsGained, goldGained, claimedCount };
}

export function canClaimDailyLogin(profile: PlayerProfile, now: Date = new Date()): boolean {
  if (profile.loginDayCount >= SEVEN_DAY_LOGIN_REWARDS.length) return false;
  return profile.lastLoginClaimDate !== getLocalDateKey(now);
}

export function canClaimLimitedLoginEvent(profile: PlayerProfile, now: Date = new Date()): boolean {
  if ((profile.loginEventDay ?? 0) >= LIMITED_TICKET_LOGIN_REWARDS.length) return false;
  return profile.lastLoginEventClaimDate !== getLocalDateKey(now);
}

export function createStarterProfile(): PlayerProfile {
  return {
    playerName: '',
    gems: 100,
    gold: 100,
    level: 1,
    exp: 0,
    pityCount: 0,
    urPityCount: 0,
    limitedBannerEndTimestamp: Date.now() + LIMITED_BANNER_DURATION_MS,
    limitedGuaranteeNextUr: false,
    rateUpGuaranteeNextUr: false,
    totalPulls: 0,
    highestWave: 1,
    currentInfiniteWave: 1,
    highestInfiniteWave: 1,
    highestInfiniteRewardedWave: 0,
    towerFloor: 1,
    campaignStage: 1,
    maxStoryChapter: 1,
    maxStoryStage: 1,
    clearedStoryStages: [],
    adventureStars: {},
    adventureFirstCleared: [],
    bossRaidBestTiers: {},
    elementDungeonBestTiers: {},
    clearedElementDungeons: [],
    highestTowerFloor: 1,
    clearedLightEvoDungeon: false,
    clearedGearDungeonTiers: [],
    enhancementStones: 0,
    traitTokens: 0,
    soulShards: 0,
    starFragments: 0,
    gokuEvoStones: 0,
    awakeStones: 0,
    totalEnemiesKilled: 0,
    totalDamageDealt: 0,
    dungeonClearsCount: 0,
    onlineSecondsToday: 0,
    evoKeys: EVO_KEY_MAX,
    lastEvoKeyTimestamp: null,
    elementalStones: {
      Fire: 0,
      Water: 0,
      Wind: 0,
      Light: 0,
      Dark: 0,
    },
    ownedHeroes: {
      kaelth: {
        id: 'kaelth',
        level: 1,
        levelCap: 20,
        stars: 0,
        copies: 0,
        shards: 0,
        traitId: 'brave',
        equippedDamageId: null,
        equippedTankId: null,
        equippedAccessoryId: null,
        skillLevels: { basic: 1, active1: 1, active2: 1, ultimate: 1, passive: 1 },
      },
    },
    gearInventory: [],
    rpgEquipmentInventory: EquipmentManager.createStarterEquipment(),
    equippedSquad: ['kaelth'],
    quests: createInitialQuestProgress(),
    redeemedCodes: [],
    claimedCollectionIds: [],
    loginDayCount: 0,
    lastLoginClaimDate: null,
    limitedTickets: 0,
    loginEventDay: 0,
    lastLoginEventClaimDate: null,
    worldBossClaimedCycleId: null,
    worldBossLocalDamage: 0,
    worldBossLocalCycleId: null,
    eventLelouchClaimed: false,
    eventGokuAwakeClaimed: false,
    lastAfkClaimTimestamp: Date.now(),
    lastSavedTimestamp: Date.now(),
    quickAfkCountToday: 0,
    quickAfkDateKey: getLocalDateKey(),
    summonTickets: 10,
    heroShards: 0,
    skillMaterials: 15,
    equipmentMaterials: 15,
    arenaMedals: 0,
    eventTokens: 0,
    mileage: 0,
    summonHistory: [],
    shopDailyDateKey: getLocalDateKey(),
    shopDailyPurchased: {},
    teamPresets: [
      {
        id: 'preset-1',
        name: 'ทีมหลัก 1',
        heroIds: ['kaelth'],
        formation: '2-3',
      },
    ],
    openingStorySeen: false,
    settings: {
      speed: 1,
      autoBattle: false,
      autoSalvageRSR: false,
      autoNextStage: true,
      autoRepeatStage: false,
      ultimateCutIn: true,
      formation: '2-3',
    },
  };
}

/** 2X Speed & AUTO Skill unlock permanently once Story Stage 3-6 has been cleared. */
export const AUTO_AND_SPEED_UNLOCK_CHAPTER = 3;
export const AUTO_AND_SPEED_UNLOCK_STAGE = 6;

export function isAutoAndSpeedUnlocked(
  profile: Pick<
    PlayerProfile,
    'clearedStoryStages' | 'adventureFirstCleared' | 'maxStoryChapter' | 'maxStoryStage'
  >
): boolean {
  const requiredIdx = getStoryStageIndex(AUTO_AND_SPEED_UNLOCK_CHAPTER, AUTO_AND_SPEED_UNLOCK_STAGE);
  const maxIdx = getStoryStageIndex(profile.maxStoryChapter || 1, profile.maxStoryStage || 1);
  if (maxIdx > requiredIdx) return true;
  if (Array.isArray(profile.clearedStoryStages)) {
    if (profile.clearedStoryStages.includes('3-6')) return true;
    for (const s of profile.clearedStoryStages) {
      const m = /^(\d+)-(\d+)$/.exec(s);
      if (m && getStoryStageIndex(Number(m[1]), Number(m[2])) >= requiredIdx) return true;
    }
  }
  if (Array.isArray(profile.adventureFirstCleared)) {
    for (const k of profile.adventureFirstCleared) {
      const m = /^(\d+)-(\d+):/.exec(k);
      if (m && getStoryStageIndex(Number(m[1]), Number(m[2])) >= requiredIdx) return true;
    }
  }
  return false;
}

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
          const rawTraitId = typeof data.traitId === 'string' ? data.traitId : null;
          const mappedTraitId = rawTraitId
            ? (TRAITS[rawTraitId] ? rawTraitId : LEGACY_TRAIT_ID_MAP[rawTraitId] ?? null)
            : null;
          const rawSkillLevels = (data as Partial<OwnedHeroData>).skillLevels;
          const clampSkillLv = (v: unknown) => Math.max(1, Math.min(10, Math.floor(Number(v) || 1)));
          const normalizedSkillLevels: HeroSkillLevels = {
            basic: clampSkillLv(rawSkillLevels?.basic ?? prev?.skillLevels?.basic ?? 1),
            active1: clampSkillLv(rawSkillLevels?.active1 ?? prev?.skillLevels?.active1 ?? 1),
            active2: clampSkillLv(rawSkillLevels?.active2 ?? prev?.skillLevels?.active2 ?? 1),
            ultimate: clampSkillLv(rawSkillLevels?.ultimate ?? prev?.skillLevels?.ultimate ?? 1),
            passive: clampSkillLv(rawSkillLevels?.passive ?? prev?.skillLevels?.passive ?? 1),
          };
          validOwned[id] = {
            id,
            level: Math.max(prev?.level ?? 1, Math.min(cap, Math.max(1, Number(data.level) || 1))),
            levelCap: prev ? (Math.max(prev.levelCap, cap) as 20 | 40 | 60 | 80) : cap,
            stars: prev ? Math.max(prev.stars, parsedStars) : parsedStars,
            copies: (prev?.copies ?? 0) + legacyCopies,
            shards: (prev?.shards ?? 0) + parsedShards,
            traitId: mappedTraitId ?? prev?.traitId ?? 'brave',
            equippedDamageId:
              typeof (data as Partial<OwnedHeroData>).equippedDamageId === 'string'
                ? (data as Partial<OwnedHeroData>).equippedDamageId
                : (prev?.equippedDamageId ?? null),
            equippedTankId:
              typeof (data as Partial<OwnedHeroData>).equippedTankId === 'string'
                ? (data as Partial<OwnedHeroData>).equippedTankId
                : (prev?.equippedTankId ?? null),
            equippedAccessoryId:
              typeof (data as Partial<OwnedHeroData>).equippedAccessoryId === 'string'
                ? (data as Partial<OwnedHeroData>).equippedAccessoryId
                : (prev?.equippedAccessoryId ?? null),
            skillLevels: normalizedSkillLevels,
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
        if (id && rawOwnedHeroes[id] && !validSquadSet.has(id) && validSquad.length < 5) {
          validSquadSet.add(id);
          validSquad.push(id);
        }
      }
    }
    const equippedSquad =
      validSquad.length > 0 ? validSquad : Object.keys(rawOwnedHeroes).slice(0, 5);

    // Migrate & deduplicate dual-slot occupancy (1 Damage + 1 Tank per hero, unique gear instanceId/uid)
    const rawMigratedGear: GearInstance[] = [];
    const seenGearIds = new Set<string>();
    if (Array.isArray(parsed.gearInventory)) {
      for (const g of parsed.gearInventory) {
        if (!g || typeof g !== 'object') continue;
        const tplId = resolveGearTemplateId(String(g?.templateId ?? ''));
        if (!tplId) continue;
        const mappedHero = g.equippedHeroId ? resolveHeroId(String(g.equippedHeroId)) : null;
        const finalHero: string | null =
          mappedHero && rawOwnedHeroes[mappedHero] ? mappedHero : null;
        const lv = Math.max(0, Math.min(MAX_GEAR_LEVEL, Math.floor(Number(g.level) || 0)));
        const rawInstanceId = (g as GearInstance).instanceId;
        let uniqueId =
          typeof g.uid === 'string' && g.uid.trim()
            ? g.uid.trim()
            : typeof rawInstanceId === 'string' && rawInstanceId.trim()
              ? rawInstanceId.trim()
              : `gear-${Math.random().toString(36).slice(2, 9)}`;
        while (seenGearIds.has(uniqueId)) {
          uniqueId = `${uniqueId}-${Math.random().toString(36).slice(2, 5)}`;
        }
        seenGearIds.add(uniqueId);
        rawMigratedGear.push({
          uid: uniqueId,
          instanceId: uniqueId,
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
      damageTierClaimed: Math.max(0, Math.floor(Number(rawQuests?.damageTierClaimed ?? 0) || 0)),
      dungeonLoopClaimed: Math.max(0, Math.floor(Number(rawQuests?.dungeonLoopClaimed ?? 0) || 0)),
      killsLoopClaimed: Math.max(0, Math.floor(Number(rawQuests?.killsLoopClaimed ?? 0) || 0)),
      summonsLoopClaimed: Math.max(0, Math.floor(Number(rawQuests?.summonsLoopClaimed ?? 0) || 0)),
      onlineDailyClaimedIds: Array.isArray(rawQuests?.onlineDailyClaimedIds)
        ? rawQuests.onlineDailyClaimedIds.filter((x): x is string => typeof x === 'string')
        : [],
      milestoneClaimedIds: Array.isArray(rawQuests?.milestoneClaimedIds)
        ? rawQuests.milestoneClaimedIds.filter((x): x is string => typeof x === 'string')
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
      playerName:
        typeof parsed.playerName === 'string' ? parsed.playerName.trim().slice(0, 20) : '',
      gems: Math.max(0, Math.floor(Number(parsed.gems ?? base.gems) || 0)),
      gold: Math.max(0, Math.floor(Number(parsed.gold ?? base.gold) || 0)),
      level: Math.max(1, Math.floor(Number(parsed.level ?? base.level) || 1)),
      exp: Math.max(0, Math.floor(Number(parsed.exp ?? base.exp) || 0)),
      pityCount: Math.max(0, Math.floor(Number(parsed.pityCount ?? base.pityCount) || 0)),
      urPityCount: Math.max(0, Math.floor(Number(parsed.urPityCount) || 0)),
      limitedBannerEndTimestamp:
        typeof parsed.limitedBannerEndTimestamp === 'number' &&
        Number.isFinite(parsed.limitedBannerEndTimestamp) &&
        parsed.limitedBannerEndTimestamp > 0
          ? parsed.limitedBannerEndTimestamp
          : base.limitedBannerEndTimestamp,
      limitedGuaranteeNextUr: Boolean(parsed.limitedGuaranteeNextUr),
      rateUpGuaranteeNextUr: Boolean(parsed.rateUpGuaranteeNextUr),
      totalPulls: Math.max(0, Math.floor(Number(parsed.totalPulls ?? base.totalPulls) || 0)),
      highestWave: Math.max(1, Math.floor(Number(parsed.highestWave ?? base.highestWave) || 1)),
      currentInfiniteWave: Math.max(
        1,
        Math.floor(Number(parsed.currentInfiniteWave ?? base.currentInfiniteWave) || 1)
      ),
      highestInfiniteWave: Math.max(
        1,
        Math.floor(Number(parsed.currentInfiniteWave ?? 1) || 1),
        Math.floor(Number(parsed.highestInfiniteRewardedWave ?? 0) || 0),
        Math.floor(Number(parsed.highestInfiniteWave ?? parsed.highestWave ?? base.highestInfiniteWave) || 1)
      ),
      highestInfiniteRewardedWave: Math.max(
        0,
        Math.floor(Number(parsed.highestInfiniteRewardedWave ?? base.highestInfiniteRewardedWave) || 0)
      ),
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
                (id): id is string => typeof id === 'string' && /^([1-9]|10)-[1-6]$/.test(id)
              )
            )
          )
        : [],
      adventureStars: (() => {
        const out: Record<string, number> = {};
        if (parsed.adventureStars && typeof parsed.adventureStars === 'object') {
          for (const [k, v] of Object.entries(parsed.adventureStars)) {
            if (/^([1-9]|10)-[1-6]:(Normal|Hard|Nightmare)$/.test(k)) {
              const stars = Math.max(1, Math.min(3, Math.floor(Number(v) || 0)));
              if (stars >= 1) out[k] = stars;
            }
          }
        }
        // Backfill Normal 3-star? No, preserve stars earned honestly; backfill adventureFirstCleared from legacy clearedStoryStages
        return out;
      })(),
      adventureFirstCleared: (() => {
        const set = new Set<string>();
        if (Array.isArray(parsed.adventureFirstCleared)) {
          for (const k of parsed.adventureFirstCleared) {
            if (typeof k === 'string' && /^([1-9]|10)-[1-6]:(Normal|Hard|Nightmare)$/.test(k)) {
              set.add(k);
            }
          }
        }
        if (Array.isArray(parsed.clearedStoryStages)) {
          for (const legacy of parsed.clearedStoryStages) {
            if (typeof legacy === 'string' && /^([1-9]|10)-[1-6]$/.test(legacy)) {
              set.add(`${legacy}:Normal`);
            }
          }
        }
        return Array.from(set);
      })(),
      bossRaidBestTiers: (() => {
        const out: Partial<Record<BossRaidId, DifficultyTier>> = {};
        const validIds = new Set<string>(['Dragon', 'Golem', 'Phantom', 'AncientKing', 'VoidBeast']);
        const validTiers = new Set<string>(['Normal', 'Hard', 'Nightmare']);
        if (parsed.bossRaidBestTiers && typeof parsed.bossRaidBestTiers === 'object') {
          for (const [k, v] of Object.entries(parsed.bossRaidBestTiers)) {
            if (validIds.has(k) && typeof v === 'string' && validTiers.has(v)) {
              out[k as BossRaidId] = v as DifficultyTier;
            }
          }
        }
        return out;
      })(),
      elementDungeonBestTiers: (() => {
        const out: Partial<Record<ElementType, DifficultyTier>> = {};
        const validEls = new Set<string>(['Fire', 'Water', 'Wind', 'Light', 'Dark']);
        const validTiers = new Set<string>(['Normal', 'Hard', 'Nightmare']);
        if (parsed.elementDungeonBestTiers && typeof parsed.elementDungeonBestTiers === 'object') {
          for (const [k, v] of Object.entries(parsed.elementDungeonBestTiers)) {
            if (validEls.has(k) && typeof v === 'string' && validTiers.has(v)) {
              out[k as ElementType] = v as DifficultyTier;
            }
          }
        }
        return out;
      })(),
      clearedElementDungeons: Array.isArray(parsed.clearedElementDungeons)
        ? Array.from(
            new Set(
              parsed.clearedElementDungeons.filter(
                (k): k is string =>
                  typeof k === 'string' &&
                  /^(Fire|Water|Wind|Light|Dark):(Normal|Hard|Nightmare)$/.test(k)
              )
            )
          )
        : [],
      highestTowerFloor: Math.max(
        1,
        Math.floor(Number(parsed.highestTowerFloor ?? parsed.towerFloor ?? parsed.highestWave ?? 1) || 1)
      ),
      clearedLightEvoDungeon: Boolean(parsed.clearedLightEvoDungeon),
      clearedGearDungeonTiers: Array.isArray(parsed.clearedGearDungeonTiers)
        ? Array.from(
            new Set(
              parsed.clearedGearDungeonTiers
                .map((n) => Math.floor(Number(n)))
                .filter((n) => n >= 1 && n <= 4)
            )
          ).sort((a, b) => a - b)
        : [],
      enhancementStones: Math.max(
        0,
        Math.floor(Number(parsed.enhancementStones ?? base.enhancementStones) || 0)
      ),
      traitTokens: Math.max(0, Math.floor(Number(parsed.traitTokens ?? base.traitTokens) || 0)),
      soulShards: Math.max(0, Math.floor(Number(parsed.soulShards ?? base.soulShards) || 0)),
      starFragments: Math.max(0, Math.floor(Number(parsed.starFragments ?? base.starFragments) || 0)),
      gokuEvoStones: Math.max(0, Math.floor(Number(parsed.gokuEvoStones ?? base.gokuEvoStones) || 0)),
      awakeStones: Math.max(0, Math.floor(Number(parsed.awakeStones ?? base.awakeStones) || 0)),
      totalEnemiesKilled: Math.max(
        0,
        Math.floor(
          Number(
            parsed.totalEnemiesKilled ??
              parsed.quests?.weeklyProgress?.enemiesKilled ??
              base.totalEnemiesKilled
          ) || 0
        )
      ),
      totalDamageDealt: Math.max(
        0,
        Math.floor(Number(parsed.totalDamageDealt ?? base.totalDamageDealt) || 0)
      ),
      dungeonClearsCount: Math.max(
        0,
        Math.floor(Number(parsed.dungeonClearsCount ?? base.dungeonClearsCount) || 0)
      ),
      onlineSecondsToday: Math.max(
        0,
        Math.floor(Number(parsed.onlineSecondsToday ?? base.onlineSecondsToday) || 0)
      ),
      evoKeys:
        parsed.evoKeys === undefined || parsed.evoKeys === null
          ? EVO_KEY_MAX
          : Math.max(0, Math.min(999, Math.floor(Number(parsed.evoKeys) || 0))),
      lastEvoKeyTimestamp:
        typeof parsed.lastEvoKeyTimestamp === 'number' && Number.isFinite(parsed.lastEvoKeyTimestamp)
          ? parsed.lastEvoKeyTimestamp
          : null,
      elementalStones: {
        Fire: Math.max(0, Math.floor(Number(parsed.elementalStones?.Fire ?? base.elementalStones.Fire) || 0)),
        Water: Math.max(0, Math.floor(Number(parsed.elementalStones?.Water ?? base.elementalStones.Water) || 0)),
        Wind: Math.max(0, Math.floor(Number(parsed.elementalStones?.Wind ?? base.elementalStones.Wind) || 0)),
        Light: Math.max(0, Math.floor(Number(parsed.elementalStones?.Light ?? base.elementalStones.Light) || 0)),
        Dark: Math.max(0, Math.floor(Number(parsed.elementalStones?.Dark ?? base.elementalStones.Dark) || 0)),
      },
      ownedHeroes,
      gearInventory: Array.isArray(parsed.gearInventory) ? migratedGear : base.gearInventory,
      rpgEquipmentInventory: EquipmentManager.normalizeEquipmentInventory(
        parsed.rpgEquipmentInventory,
        new Set(Object.keys(ownedHeroes))
      ),
      equippedSquad,
      quests: normalizedQuests,
      redeemedCodes: normalizedRedeemed,
      claimedCollectionIds: Array.isArray(parsed.claimedCollectionIds)
        ? Array.from(
            new Set(
              parsed.claimedCollectionIds.filter(
                (id): id is string => typeof id === 'string' && Boolean(HEROES[id])
              )
            )
          )
        : [],
      loginDayCount: normalizedLoginDayCount,
      lastLoginClaimDate: normalizedLastLoginDate,
      eventLelouchClaimed: Boolean(parsed.eventLelouchClaimed),
      eventGokuAwakeClaimed: Boolean(parsed.eventGokuAwakeClaimed),
      limitedTickets: Math.max(0, Math.floor(Number(parsed.limitedTickets ?? 0) || 0)),
      loginEventDay: Math.max(
        0,
        Math.min(
          LIMITED_TICKET_LOGIN_REWARDS.length,
          Math.floor(Number(parsed.loginEventDay ?? 0) || 0)
        )
      ),
      lastLoginEventClaimDate:
        typeof parsed.lastLoginEventClaimDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastLoginEventClaimDate)
          ? parsed.lastLoginEventClaimDate
          : null,
      worldBossClaimedCycleId:
        typeof parsed.worldBossClaimedCycleId === 'string' && parsed.worldBossClaimedCycleId.trim()
          ? parsed.worldBossClaimedCycleId.trim().slice(0, 64)
          : null,
      worldBossLocalDamage: Math.max(0, Math.floor(Number(parsed.worldBossLocalDamage ?? 0) || 0)),
      worldBossLocalCycleId:
        typeof parsed.worldBossLocalCycleId === 'string' && parsed.worldBossLocalCycleId.trim()
          ? parsed.worldBossLocalCycleId.trim().slice(0, 64)
          : null,
      lastAfkClaimTimestamp:
        typeof parsed.lastAfkClaimTimestamp === 'number' &&
        Number.isFinite(parsed.lastAfkClaimTimestamp) &&
        parsed.lastAfkClaimTimestamp > 0
          ? parsed.lastAfkClaimTimestamp
          : base.lastAfkClaimTimestamp,
      lastSavedTimestamp:
        typeof parsed.lastSavedTimestamp === 'number' &&
        Number.isFinite(parsed.lastSavedTimestamp) &&
        parsed.lastSavedTimestamp > 0
          ? parsed.lastSavedTimestamp
          : base.lastSavedTimestamp,
      quickAfkCountToday: Math.max(
        0,
        Math.min(3, Math.floor(Number(parsed.quickAfkCountToday ?? 0) || 0))
      ),
      quickAfkDateKey:
        typeof parsed.quickAfkDateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.quickAfkDateKey)
          ? parsed.quickAfkDateKey
          : base.quickAfkDateKey,
      summonTickets: Math.max(
        0,
        Math.floor(
          Number(parsed.summonTickets !== undefined ? parsed.summonTickets : base.summonTickets) || 0
        )
      ),
      heroShards: Math.max(0, Math.floor(Number(parsed.heroShards ?? 0) || 0)),
      skillMaterials: (() => {
        if (parsed.skillMaterials !== undefined) {
          return Math.max(0, Math.floor(Number(parsed.skillMaterials) || 0));
        }
        const legacyEnh = Math.max(0, Math.floor(Number(parsed.enhancementStones ?? 0) || 0));
        return Math.max(base.skillMaterials, legacyEnh);
      })(),
      equipmentMaterials:
        parsed.equipmentMaterials !== undefined
          ? Math.max(0, Math.floor(Number(parsed.equipmentMaterials) || 0))
          : base.equipmentMaterials,
      arenaMedals: Math.max(0, Math.floor(Number(parsed.arenaMedals ?? 0) || 0)),
      eventTokens: Math.max(0, Math.floor(Number(parsed.eventTokens ?? 0) || 0)),
      mileage: Math.max(0, Math.floor(Number(parsed.mileage ?? 0) || 0)),
      summonHistory: Array.isArray(parsed.summonHistory)
        ? parsed.summonHistory
            .filter(
              (entry): entry is SummonHistoryEntry =>
                Boolean(entry) &&
                typeof entry === 'object' &&
                typeof entry.heroId === 'string' &&
                Boolean(HEROES[entry.heroId])
            )
            .slice(0, 50)
            .map((entry, idx) => ({
              id: typeof entry.id === 'string' && entry.id.trim() ? entry.id : `sum-${idx}-${Date.now()}`,
              timestamp: Number.isFinite(Number(entry.timestamp)) ? Number(entry.timestamp) : Date.now(),
              bannerType:
                entry.bannerType === 'limited' || entry.bannerType === 'rateup'
                  ? entry.bannerType
                  : 'standard',
              bannerNameThai:
                typeof entry.bannerNameThai === 'string' && entry.bannerNameThai.trim()
                  ? entry.bannerNameThai
                  : 'ตู้สุ่ม',
              heroId: entry.heroId,
              rarity: HEROES[entry.heroId].rarity,
              isNew: Boolean(entry.isNew),
              shardsGained: Math.max(0, Math.floor(Number(entry.shardsGained ?? 0) || 0)),
            }))
        : [],
      shopDailyDateKey:
        typeof parsed.shopDailyDateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.shopDailyDateKey)
          ? parsed.shopDailyDateKey
          : base.shopDailyDateKey,
      shopDailyPurchased: (() => {
        const todayKey = getLocalDateKey();
        if (parsed.shopDailyDateKey !== todayKey) return {};
        const out: Record<string, number> = {};
        if (parsed.shopDailyPurchased && typeof parsed.shopDailyPurchased === 'object') {
          for (const [k, v] of Object.entries(parsed.shopDailyPurchased)) {
            const qty = Math.max(0, Math.floor(Number(v) || 0));
            if (qty > 0) out[k] = qty;
          }
        }
        return out;
      })(),
      teamPresets: (() => {
        if (!Array.isArray(parsed.teamPresets) || parsed.teamPresets.length === 0) {
          return [
            {
              id: 'preset-1',
              name: 'ทีมหลัก 1',
              heroIds: [...equippedSquad],
              formation:
                parsed.settings?.formation === '2-3' ||
                parsed.settings?.formation === '3-2' ||
                parsed.settings?.formation === '1-4' ||
                parsed.settings?.formation === '4-1'
                  ? parsed.settings.formation
                  : '2-3',
            },
          ];
        }
        const out: TeamPreset[] = [];
        for (let i = 0; i < Math.min(5, parsed.teamPresets.length); i++) {
          const p = parsed.teamPresets[i];
          if (!p || typeof p !== 'object') continue;
          const validIds = Array.isArray(p.heroIds)
            ? Array.from(
                new Set(
                  p.heroIds
                    .map((rawId) => resolveHeroId(String(rawId ?? '')))
                    .filter((id): id is string => Boolean(id && ownedHeroes[id]))
                )
              ).slice(0, 5)
            : [];
          const form =
            p.formation === '2-3' ||
            p.formation === '3-2' ||
            p.formation === '1-4' ||
            p.formation === '4-1'
              ? p.formation
              : '2-3';
          out.push({
            id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `preset-${i + 1}`,
            name:
              typeof p.name === 'string' && p.name.trim()
                ? p.name.trim().slice(0, 20)
                : `ทีม ${i + 1}`,
            heroIds: validIds.length > 0 ? validIds : [...equippedSquad],
            formation: form,
          });
        }
        return out.length > 0
          ? out
          : [{ id: 'preset-1', name: 'ทีมหลัก 1', heroIds: [...equippedSquad], formation: '2-3' }];
      })(),
      openingStorySeen: (() => {
        if (typeof parsed.openingStorySeen === 'boolean') {
          return parsed.openingStorySeen;
        }
        const hasProgressed =
          (Array.isArray(parsed.clearedStoryStages) && parsed.clearedStoryStages.length > 0) ||
          (Number(parsed.maxStoryChapter) || 1) > 1 ||
          (Number(parsed.maxStoryStage) || 1) > 1 ||
          (Number(parsed.totalEnemiesKilled) || 0) > 0;
        return hasProgressed;
      })(),
      settings: {
        speed: parsed.settings?.speed === 2 || parsed.settings?.speed === 3 ? parsed.settings.speed : 1,
        autoBattle: Boolean(parsed.settings?.autoBattle),
        autoSalvageRSR: Boolean(parsed.settings?.autoSalvageRSR),
        autoRepeatStage: Boolean(parsed.settings?.autoRepeatStage),
        autoNextStage: Boolean(parsed.settings?.autoRepeatStage)
          ? false
          : parsed.settings?.autoNextStage !== false,
        ultimateCutIn: parsed.settings?.ultimateCutIn !== false,
        formation:
          parsed.settings?.formation === '2-3' ||
          parsed.settings?.formation === '3-2' ||
          parsed.settings?.formation === '1-4' ||
          parsed.settings?.formation === '4-1'
            ? parsed.settings.formation
            : '2-3',
        language: parsed.settings?.language === 'en' ? 'en' : parsed.settings?.language === 'th' ? 'th' : undefined,
      },
    };

    // Enforce Story Stage 3-6 progression gate on 2X Speed & AUTO Skill
    if (!isAutoAndSpeedUnlocked(normalized)) {
      normalized.settings = {
        ...normalized.settings,
        speed: 1,
        autoBattle: false,
      };
    }

    return syncEvoKeyRegen(refreshQuestResets(normalized));
  } catch {
    return base;
  }
}

export function calculateSquadCombatPower(profile: PlayerProfile): number {
  const synergies = computeTeamSynergies(profile.equippedSquad);
  return profile.equippedSquad.reduce((sum, heroId) => {
    const owned = profile.ownedHeroes[heroId];
    if (!owned) return sum;
    const base = calculateHeroStats(owned, profile.gearInventory).combatPower;
    const bonus = synergies.perHero[heroId];
    if (!bonus) return sum + base;
    const synMult =
      1 +
      bonus.atkPct * 0.45 +
      bonus.hpPct * 0.25 +
      bonus.defPct * 0.15 +
      bonus.spdPct * 0.2 +
      bonus.critRateAdd * 0.6 +
      bonus.critDmgAdd * 0.35 +
      bonus.skillDmgPct * 0.35 +
      bonus.healShieldPct * 0.25;
    return sum + Math.floor(base * synMult);
  }, 0);
}

export function resolvePlayerAvatarHeroId(profile: PlayerProfile): string {
  const firstEquipped = profile.equippedSquad.find((id) => Boolean(HEROES[id]));
  if (firstEquipped) return firstEquipped;
  const firstOwned = Object.keys(profile.ownedHeroes).find((id) => Boolean(HEROES[id]));
  return firstOwned ?? 'kaelth';
}

// ==================== TEAM SYNERGY & ELEMENTAL RESONANCE SYSTEM ====================
export interface TeamSynergyStatBonus {
  hpPct: number;
  atkPct: number;
  defPct: number;
  spdPct: number;
  critRateAdd: number;
  critDmgAdd: number;
  skillDmgPct: number;
  healShieldPct: number;
}

export interface ActiveTeamSynergy {
  id: string;
  kind: 'bond' | 'element';
  nameThai: string;
  subtitleThai: string;
  bonusLabelThai: string;
  accentHex: string;
  element?: ElementType;
  affectedHeroIds: string[];
  bonus: TeamSynergyStatBonus;
}

export interface TeamBondCatalogEntry {
  id: string;
  nameThai: string;
  subtitleThai: string;
  bonusLabelThai: string;
  accentHex: string;
}

export const TEAM_BOND_CATALOG: TeamBondCatalogEntry[] = [
  {
    id: 'eternal_rivals',
    nameThai: 'คู่ปรับตลอดกาล (Eternal Rivals)',
    subtitleThai: 'โกคู (ทุกร่าง) + ซาซึเกะ / สึคุนะ / นักสู้มังกรเพลิง',
    bonusLabelThai: '+20% ATK · +15% CRIT DMG',
    accentHex: '#F59E0B',
  },
  {
    id: 'devil_hunter_duo',
    nameThai: 'คู่หูนักล่าปีศาจ (Devil Hunter Duo)',
    subtitleThai: 'ปีศาจเลื่อยยนต์ / กูลตาเดียว + เวสเปอร์ / เซน / จินอู / ธาตุมืด-ไฟเตอร์',
    bonusLabelThai: '+18% ATK · +15% Skill DMG',
    accentHex: '#EF4444',
  },
  {
    id: 'shinobi_will',
    nameThai: 'พันธมิตรนินจา (Shinobi Will)',
    subtitleThai: 'นินจาสายลม / ซาซึเกะ / หลิน เยว่ซิน + ไค / เร็น',
    bonusLabelThai: '+18% ATK Speed · +15% HP',
    accentHex: '#10B981',
  },
  {
    id: 'divine_judgment',
    nameThai: 'สภาเทพพิพากษา (Divine Judgment)',
    subtitleThai: 'อัสเตรีย + ลูลูช วิทาเนีย / เอเลน่า',
    bonusLabelThai: '+15% All Stats · +15% Healing',
    accentHex: '#FACC15',
  },
];

export interface TeamSynergySummary {
  activeBonds: ActiveTeamSynergy[];
  activeResonance: ActiveTeamSynergy | null;
  allActive: ActiveTeamSynergy[];
  perHero: Record<string, TeamSynergyStatBonus>;
  dominantElement: ElementType | null;
  dominantElementCount: number;
}

function createEmptySynergyBonus(): TeamSynergyStatBonus {
  return {
    hpPct: 0,
    atkPct: 0,
    defPct: 0,
    spdPct: 0,
    critRateAdd: 0,
    critDmgAdd: 0,
    skillDmgPct: 0,
    healShieldPct: 0,
  };
}

function addSynergyBonus(target: TeamSynergyStatBonus, add: TeamSynergyStatBonus) {
  target.hpPct += add.hpPct;
  target.atkPct += add.atkPct;
  target.defPct += add.defPct;
  target.spdPct += add.spdPct;
  target.critRateAdd += add.critRateAdd;
  target.critDmgAdd += add.critDmgAdd;
  target.skillDmgPct += add.skillDmgPct;
  target.healShieldPct += add.healShieldPct;
}

export function computeTeamSynergies(squadHeroIds: string[]): TeamSynergySummary {
  const uniqueIds = Array.from(new Set(squadHeroIds.filter((id) => Boolean(HEROES[id]))));
  const perHero: Record<string, TeamSynergyStatBonus> = {};
  for (const id of uniqueIds) {
    perHero[id] = createEmptySynergyBonus();
  }

  const activeBonds: ActiveTeamSynergy[] = [];

  // 1. คู่ปรับตลอดกาล (Eternal Rivals): Goku (SSR/God/UI) + Rival (ShadowAvenger / CurseKingSukuna / FireDragonFighter)
  const gokuGroup = uniqueIds.filter((id) =>
    id === 'GoldenWarrior' || id === 'GokuGod' || id === 'GokuUI'
  );
  const rivalGroup = uniqueIds.filter((id) =>
    id === 'ShadowAvenger' || id === 'CurseKingSukuna' || id === 'FireDragonFighter'
  );
  if (gokuGroup.length > 0 && rivalGroup.length > 0) {
    const affected = Array.from(new Set([...gokuGroup, ...rivalGroup]));
    const bonus: TeamSynergyStatBonus = {
      ...createEmptySynergyBonus(),
      atkPct: 0.2,
      critDmgAdd: 0.15,
    };
    activeBonds.push({
      id: 'eternal_rivals',
      kind: 'bond',
      nameThai: 'คู่ปรับตลอดกาล',
      subtitleThai: 'โกคู + คู่ปรับสายฟ้า/เพลิง',
      bonusLabelThai: '+20% ATK · +15% CRIT DMG',
      accentHex: '#F59E0B',
      affectedHeroIds: affected,
      bonus,
    });
    for (const id of affected) addSynergyBonus(perHero[id], bonus);
  }

  // 2. คู่หูนักล่าปีศาจ (Devil Hunter Duo): ChainsawDevil / OneEyedGhoul / EclipseReaper + VesperMoon / ZenShaman / Dark or Fighter ally
  const devilCoreIds = uniqueIds.filter((id) =>
    id === 'ChainsawDevil' || id === 'OneEyedGhoul' || id === 'EclipseReaper'
  );
  if (devilCoreIds.length > 0) {
    const devilCoreSet = new Set<string>(devilCoreIds);
    const devilPartners = uniqueIds.filter((id) => {
      if (devilCoreSet.has(id)) return false;
      const def = HEROES[id];
      if (!def) return false;
      return (
        id === 'VesperMoon' ||
        id === 'ZenShaman' ||
        id === 'ShadowMonarch' ||
        id === 'NightRogue' ||
        def.element === 'Dark' ||
        def.role === 'fighter'
      );
    });
    if (devilPartners.length > 0) {
      const affected = Array.from(new Set([...devilCoreIds, ...devilPartners]));
      const bonus: TeamSynergyStatBonus = {
        ...createEmptySynergyBonus(),
        atkPct: 0.18,
        skillDmgPct: 0.15,
      };
      activeBonds.push({
        id: 'devil_hunter_duo',
        kind: 'bond',
        nameThai: 'คู่หูนักล่าปีศาจ',
        subtitleThai: 'นักล่าปีศาจ + เวสเปอร์/เซน/พันธมิตรมืด-ไฟเตอร์',
        bonusLabelThai: '+18% ATK · +15% Skill DMG',
        accentHex: '#EF4444',
        affectedHeroIds: affected,
        bonus,
      });
      for (const id of affected) addSynergyBonus(perHero[id], bonus);
    }
  }

  // 3. พันธมิตรนินจา (Shinobi Will): GaleShinobi / ShadowAvenger / LinYuexin / TempestSamurai + KaiShadow / RenRonin
  const shinobiLeads = uniqueIds.filter((id) =>
    id === 'GaleShinobi' ||
    id === 'ShadowAvenger' ||
    id === 'LinYuexin' ||
    id === 'TempestSamurai'
  );
  const shinobiAllies = uniqueIds.filter((id) => id === 'KaiShadow' || id === 'RenRonin');
  if (shinobiLeads.length > 0 && shinobiAllies.length > 0) {
    const affected = Array.from(new Set([...shinobiLeads, ...shinobiAllies]));
    const bonus: TeamSynergyStatBonus = {
      ...createEmptySynergyBonus(),
      spdPct: 0.18,
      hpPct: 0.15,
    };
    activeBonds.push({
      id: 'shinobi_will',
      kind: 'bond',
      nameThai: 'พันธมิตรนินจา',
      subtitleThai: 'นินจา/จอมยุทธ์ + ไค / เร็น',
      bonusLabelThai: '+18% ATK Speed · +15% HP',
      accentHex: '#10B981',
      affectedHeroIds: affected,
      bonus,
    });
    for (const id of affected) addSynergyBonus(perHero[id], bonus);
  }

  // 4. สภาเทพพิพากษา (Divine Judgment): AstraeaGoddess + LelouchViBritannia / ElenaSaintess
  const hasAstraea = uniqueIds.includes('AstraeaGoddess');
  const councilPartners = uniqueIds.filter(
    (id) => id === 'LelouchViBritannia' || id === 'ElenaSaintess'
  );
  if (hasAstraea && councilPartners.length > 0) {
    const affected = Array.from(new Set(['AstraeaGoddess', ...councilPartners]));
    const bonus: TeamSynergyStatBonus = {
      ...createEmptySynergyBonus(),
      hpPct: 0.15,
      atkPct: 0.15,
      defPct: 0.15,
      healShieldPct: 0.15,
    };
    activeBonds.push({
      id: 'divine_judgment',
      kind: 'bond',
      nameThai: 'สภาเทพพิพากษา',
      subtitleThai: 'อัสเตรีย + ลูลูช / เอเลน่า',
      bonusLabelThai: '+15% All Stats · +15% Healing',
      accentHex: '#FACC15',
      affectedHeroIds: affected,
      bonus,
    });
    for (const id of affected) addSynergyBonus(perHero[id], bonus);
  }

  // 5. Elemental Resonance (3+ / 4+ / 5 Same Element across entire squad)
  const elemCounts: Record<ElementType, number> = {
    Fire: 0,
    Water: 0,
    Wind: 0,
    Light: 0,
    Dark: 0,
  };
  for (const id of squadHeroIds) {
    const def = HEROES[id];
    if (def) elemCounts[def.element] += 1;
  }

  let dominantElement: ElementType | null = null;
  let dominantElementCount = 0;
  for (const el of ['Fire', 'Water', 'Wind', 'Light', 'Dark'] as ElementType[]) {
    if (elemCounts[el] > dominantElementCount) {
      dominantElementCount = elemCounts[el];
      dominantElement = el;
    }
  }

  let activeResonance: ActiveTeamSynergy | null = null;
  if (dominantElement && dominantElementCount >= 3) {
    const elInfo = ELEMENT_INFO[dominantElement];
    const bonus: TeamSynergyStatBonus =
      dominantElementCount >= 5
        ? { ...createEmptySynergyBonus(), atkPct: 0.3, hpPct: 0.3, critRateAdd: 0.15 }
        : dominantElementCount === 4
          ? { ...createEmptySynergyBonus(), atkPct: 0.22, hpPct: 0.22 }
          : { ...createEmptySynergyBonus(), atkPct: 0.15, hpPct: 0.15 };

    const bonusLabelThai =
      dominantElementCount >= 5
        ? '+30% ATK · +30% HP · +15% CRIT Rate'
        : dominantElementCount === 4
          ? '+22% ATK · +22% HP'
          : '+15% ATK · +15% HP';

    activeResonance = {
      id: `elem_resonance_${dominantElement}_${dominantElementCount}`,
      kind: 'element',
      nameThai:
        dominantElementCount >= 5
          ? `เรโซแนนซ์${elInfo.nameThai}บริสุทธิ์ (${dominantElementCount}/5)`
          : `เรโซแนนซ์ธาตุ${elInfo.nameThai} (${dominantElementCount})`,
      subtitleThai: `ธาตุ${elInfo.nameThai} ${dominantElementCount} ตัว — บัพทั้งทีม`,
      bonusLabelThai,
      accentHex: elInfo.colorHex,
      element: dominantElement,
      affectedHeroIds: uniqueIds,
      bonus,
    };
    for (const id of uniqueIds) addSynergyBonus(perHero[id], bonus);
  }

  return {
    activeBonds,
    activeResonance,
    allActive: [...activeBonds, ...(activeResonance ? [activeResonance] : [])],
    perHero,
    dominantElement,
    dominantElementCount,
  };
}

// ==================== IDLE / AFK FARMING SYSTEM (12H CAP + 30-MIN BONUS ROLLS + 2H QUICK FARM) ====================
export const AFK_MAX_SECONDS = 43200; // 12 hours max cap
export const AFK_OFFLINE_POPUP_MIN_SECONDS = 300; // 5 minutes offline -> show Welcome Back AFK popup
export const AFK_HUD_BADGE_MIN_SECONDS = 60; // 1 minute -> show live timer badge on HUD
export const AFK_LOOT_CHUNK_SECONDS = 1800; // Every 30 minutes of AFK time rolls bonus Equipment / Evo Stones
export const AFK_QUICK_FARM_SECONDS = 7200; // 2 hours instant Quick-Farm
export const AFK_QUICK_FARM_GEM_COST = 50;
export const AFK_QUICK_FARM_MAX_DAILY = 3;

export interface AfkYieldRates {
  stageIndex: number;
  chapter: number;
  stage: number;
  stageLabel: string;
  goldPerMin: number;
  expPerMin: number;
  gemsPerHour: number;
  gearChancePerRoll: number;
  evoStoneChancePerRoll: number;
  evoStonesPerDrop: number;
}

export interface AfkAccumulatedPreview {
  elapsedSeconds: number;
  capped: boolean;
  gold: number;
  exp: number;
  gems: number;
  lootRolls: number;
  rates: AfkYieldRates;
}

export interface AfkBonusLootResult {
  droppedGearTemplateIds: string[];
  gokuEvoStones: number;
}

export function getHighestClearedStoryIndex(profile: PlayerProfile): number {
  let maxIdx = 0;
  for (const id of profile.clearedStoryStages ?? []) {
    const match = /^(\d+)-(\d+)$/.exec(id);
    if (!match) continue;
    const ch = Number(match[1]);
    const st = Number(match[2]);
    if (ch >= 1 && ch <= STORY_CHAPTER_COUNT && st >= 1 && st <= STORY_STAGES_PER_CHAPTER) {
      maxIdx = Math.max(maxIdx, getStoryStageIndex(ch, st));
    }
  }
  if (maxIdx <= 0) {
    const unlockedIdx = getStoryStageIndex(
      profile.maxStoryChapter || 1,
      profile.maxStoryStage || 1
    );
    return Math.max(1, unlockedIdx > 1 ? unlockedIdx - 1 : 1);
  }
  return maxIdx;
}

export function getAfkYieldRates(stageIndex: number): AfkYieldRates {
  const clampedIdx = Math.max(1, Math.min(STORY_CHAPTER_COUNT * STORY_STAGES_PER_CHAPTER, Math.floor(stageIndex)));
  const chapter = Math.ceil(clampedIdx / STORY_STAGES_PER_CHAPTER);
  const stage = ((clampedIdx - 1) % STORY_STAGES_PER_CHAPTER) + 1;
  return {
    stageIndex: clampedIdx,
    chapter,
    stage,
    stageLabel: `${chapter}-${stage}`,
    goldPerMin: 120 + clampedIdx * 45,
    expPerMin: 80 + clampedIdx * 30,
    gemsPerHour: 15 + Math.floor(clampedIdx / 3) * 5,
    gearChancePerRoll: Math.min(0.65, 0.25 + clampedIdx * 0.007),
    evoStoneChancePerRoll: Math.min(0.55, 0.22 + clampedIdx * 0.005),
    evoStonesPerDrop: 5 + Math.floor(clampedIdx / 6) * 2,
  };
}

export function computeAfkAccumulatedPreview(
  profile: PlayerProfile,
  nowMs: number = Date.now(),
  fixedSeconds?: number
): AfkAccumulatedPreview {
  const stageIdx = getHighestClearedStoryIndex(profile);
  const rates = getAfkYieldRates(stageIdx);
  const rawElapsed =
    fixedSeconds !== undefined
      ? Math.max(0, Math.floor(fixedSeconds))
      : Math.max(0, Math.floor((nowMs - (profile.lastAfkClaimTimestamp || nowMs)) / 1000));
  const elapsedSeconds = Math.min(AFK_MAX_SECONDS, rawElapsed);

  return {
    elapsedSeconds,
    capped: elapsedSeconds >= AFK_MAX_SECONDS,
    gold: Math.floor((elapsedSeconds / 60) * rates.goldPerMin),
    exp: Math.floor((elapsedSeconds / 60) * rates.expPerMin),
    gems: Math.floor((elapsedSeconds / 3600) * rates.gemsPerHour),
    lootRolls: Math.floor(elapsedSeconds / AFK_LOOT_CHUNK_SECONDS),
    rates,
  };
}

export function rollAfkBonusLoot(stageIndex: number, rollCount: number): AfkBonusLootResult {
  const rates = getAfkYieldRates(stageIndex);
  const droppedGearTemplateIds: string[] = [];
  let gokuEvoStones = 0;
  const rolls = Math.max(0, Math.floor(rollCount));

  const rarityWeights: { rarity: GearRarity; weight: number }[] =
    rates.chapter <= 2
      ? [
          { rarity: 'R', weight: 65 },
          { rarity: 'SR', weight: 30 },
          { rarity: 'SSR', weight: 5 },
        ]
      : rates.chapter <= 4
        ? [
            { rarity: 'R', weight: 35 },
            { rarity: 'SR', weight: 45 },
            { rarity: 'SSR', weight: 18 },
            { rarity: 'UR', weight: 2 },
          ]
        : rates.chapter <= 7
          ? [
              { rarity: 'SR', weight: 40 },
              { rarity: 'SSR', weight: 45 },
              { rarity: 'UR', weight: 15 },
            ]
          : [
              { rarity: 'SR', weight: 20 },
              { rarity: 'SSR', weight: 50 },
              { rarity: 'UR', weight: 30 },
            ];

  const totalW = rarityWeights.reduce((sum, w) => sum + w.weight, 0);

  for (let i = 0; i < rolls; i++) {
    if (Math.random() < rates.gearChancePerRoll) {
      let r = Math.random() * totalW;
      let chosen: GearRarity = rarityWeights[0].rarity;
      for (const w of rarityWeights) {
        r -= w.weight;
        if (r <= 0) {
          chosen = w.rarity;
          break;
        }
      }
      const pool = Object.values(GEAR_TEMPLATES).filter((t) => t.rarity === chosen);
      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        if (picked) droppedGearTemplateIds.push(picked.templateId);
      }
    }
    if (Math.random() < rates.evoStoneChancePerRoll) {
      gokuEvoStones += rates.evoStonesPerDrop;
    }
  }

  return { droppedGearTemplateIds, gokuEvoStones };
}

export function formatAfkDurationShortThai(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s >= AFK_MAX_SECONDS) return '12ชม. MAX';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}ชม. ${m}น.`;
  if (m > 0) return `${m}น.`;
  return '< 1น.';
}

export function formatAfkDurationLongThai(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} ชม. ${m} นาที`;
  if (m > 0) return `${m} นาที ${sec} วิ`;
  return `${sec} วินาที`;
}


