// Turn-Based RPG Architecture (Phase 1–3): Standardized Character Data, 5-Slot Skills,
// 7-Class Taxonomy, Status/Synergy Types, and 6-Slot Equipment Data Schema.
// Preserves full compatibility with existing PixiJS rendering, Gacha, UI, and Supabase save_data.

import type {
  AttackType,
  ElementType,
  HeroRole,
  ProjectileStyle,
  RarityType,
  UltimateVfxType,
} from '../data';

export type RpgRarity = RarityType; // 'R' | 'SR' | 'SSR' | 'UR' | 'SECRET'

export type RpgElement = 'Fire' | 'Water' | 'Wind' | 'Lightning' | 'Light' | 'Dark';

export type RpgRole =
  | 'Main DPS'
  | 'Sub DPS'
  | 'Tank'
  | 'Healer'
  | 'Support'
  | 'Debuffer';

/** 7-Class RPG Taxonomy per MASTER_SPEC.md */
export type RpgClass =
  | 'Warrior'
  | 'Assassin'
  | 'Mage'
  | 'Ranger'
  | 'Defender'
  | 'Support'
  | 'Debuffer';

export interface RpgClassMeta {
  id: RpgClass;
  labelEn: string;
  labelThai: string;
  colorHex: string;
}

export const RPG_CLASS_META: Record<RpgClass, RpgClassMeta> = {
  Warrior: { id: 'Warrior', labelEn: 'Warrior', labelThai: 'นักรบ', colorHex: '#F97316' },
  Assassin: { id: 'Assassin', labelEn: 'Assassin', labelThai: 'นักฆ่า', colorHex: '#EC4899' },
  Mage: { id: 'Mage', labelEn: 'Mage', labelThai: 'จอมเวท', colorHex: '#8B5CF6' },
  Ranger: { id: 'Ranger', labelEn: 'Ranger', labelThai: 'นักธนู', colorHex: '#10B981' },
  Defender: { id: 'Defender', labelEn: 'Defender', labelThai: 'ผู้พิทักษ์', colorHex: '#3B82F6' },
  Support: { id: 'Support', labelEn: 'Support', labelThai: 'สนับสนุน', colorHex: '#38BDF8' },
  Debuffer: { id: 'Debuffer', labelEn: 'Debuffer', labelThai: 'ดีบัฟ', colorHex: '#A855F7' },
};

export type HeroSkillSlotKey = 'basic' | 'active1' | 'active2' | 'ultimate' | 'passive';

export interface HeroSkillLevels {
  basic: number;
  active1: number;
  active2: number;
  ultimate: number;
  passive: number;
}

export type ScalingStat = 'ATK' | 'DEF' | 'HP';

export type SkillTargetType =
  | 'SINGLE_ENEMY'
  | 'ALL_ENEMIES'
  | 'SINGLE_ALLY'
  | 'ALL_ALLIES'
  | 'SELF';

export type PassiveTriggerHook =
  | 'onBattleStart'
  | 'onTurnStart'
  | 'onAttack'
  | 'onDamaged'
  | 'onStatusApplied';

export type BuffStatusType = 'ATK_UP' | 'DEF_UP' | 'SPD_UP' | 'CRIT_UP' | 'SHIELD';
export type DebuffStatusType =
  | 'BURN'
  | 'SHOCK'
  | 'DEF_DOWN'
  | 'ATK_DOWN'
  | 'STUN'
  | 'DARK_VULNERABILITY'
  | 'CORRUPTION';
export type StatusEffectType = BuffStatusType | DebuffStatusType;

export interface StatusEffectApplication {
  type: StatusEffectType;
  /** Duration in turns */
  duration: number;
  /**
   * Numeric magnitude:
   * - Stat buffs/debuffs (ATK_UP, DEF_UP, SPD_UP, CRIT_UP, DEF_DOWN, ATK_DOWN): decimal fraction (e.g., 0.25 = 25%)
   * - SHIELD: fraction of caster/target Max HP (if <= 2.0) or flat shield HP (if > 2.0)
   * - BURN / SHOCK: fraction of caster ATK per turn per stack (if <= 3.0) or flat DoT per turn (if > 3.0)
   * - STUN: 1
   */
  value: number;
  stacks?: number;
  /** Probability 0..1 (default 1.0) */
  chance?: number;
  /** Who receives the status effect when this skill resolves */
  applyTo?: 'TARGET' | 'SELF' | 'ALL_ALLIES' | 'LOWEST_ALLY' | 'ALL_ENEMIES';
}

export interface ActiveStatusEffect {
  id: string;
  type: StatusEffectType;
  /** Remaining duration in turns */
  duration: number;
  stacks: number;
  /** Resolved effective magnitude (percentage for stat mods, flat HP for SHIELD, flat DoT/turn for BURN/SHOCK) */
  value: number;
  sourceId: string;
}

export interface SynergyCondition {
  /** Which unit is checked for the required status effect */
  subject: 'TARGET' | 'ATTACKER';
  requiredStatus: StatusEffectType;
  /** When true, triggers whenever the subject has ANY active debuff */
  anyDebuff?: boolean;
  /** Extra damage multiplier bonus (e.g., 0.40 = +40% bonus damage) */
  bonusDamagePct?: number;
  /** Extra flat crit rate added when synergy triggers (e.g., 0.25 = +25% crit rate) */
  bonusCritRate?: number;
  /** Additional DEF ignore fraction (e.g., 0.20 = ignore extra 20% DEF) */
  defIgnoreBonus?: number;
  /** Optional bonus status effect applied when the synergy condition is met */
  bonusStatus?: StatusEffectApplication;
  /** Short Thai callout displayed in combat popups */
  labelThai: string;
  /** Optional English callout */
  labelEn?: string;
}

export interface SkillDefinition {
  id: string;
  name: string;
  nameThai: string;
  descriptionThai: string;
  descriptionEn?: string;
  scalingStat: ScalingStat;
  multiplier: number;
  targetType: SkillTargetType;
  statusEffects: StatusEffectApplication[];
  synergyCondition?: SynergyCondition;
  /** Energy generated on use (basicAttack / activeSkill1 / activeSkill2) */
  energyGain?: number;
  /** Turn-based cooldown (activeSkill1 / activeSkill2) */
  cooldown?: number;
  /** Energy required to cast (ultimate) */
  energyCost?: number;
  /** Optional innate DEF ignore (0..1) */
  defIgnore?: number;
  /** Optional healing ratio (scales with scalingStat or target Max HP for Healer/Support skills) */
  healRatio?: number;
  /** Optional multi-hit visual count (total damage still equals multiplier) */
  hitCount?: number;
  /** Bonus damage fraction added per active debuff on target (e.g., 0.18 = +18% per debuff) */
  bonusDamagePerDebuffPct?: number;
  /** Extends duration of all existing active debuffs on target by N turns on hit */
  extendDebuffTurns?: number;
}

export interface PartnerSynergySpec {
  partnerHeroId: string;
  atkBonusPct: number;
  critRateBonus: number;
  energyOnDebuff: number;
  labelThai: string;
  labelEn: string;
}

export interface PassiveDefinition {
  id: string;
  name: string;
  nameThai: string;
  descriptionThai: string;
  descriptionEn?: string;
  trigger: PassiveTriggerHook;
  statusEffects?: StatusEffectApplication[];
  synergyCondition?: SynergyCondition;
  energyBonus?: number;
  healPct?: number;
  cleanseDebuffCount?: number;
  /** Flat bonus added to debuff application chance (e.g., 0.25 = +25% Effect Hit Rate) */
  effectHitRateBonus?: number;
  /** Direct duo synergy when paired with a specific partner hero (e.g., Lunaria + Kaelth) */
  partnerSynergy?: PartnerSynergySpec;
}

export interface CharacterCoreStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
}

/** 5-Slot Skill Kit per MASTER_SPEC.md */
export interface CharacterSkillKit {
  basicAttack: SkillDefinition;
  /** Primary tactical skill (Active Skill 1) */
  activeSkill1: SkillDefinition;
  /** Backward-compatible alias referencing activeSkill1 */
  activeSkill: SkillDefinition;
  /** Secondary tactical skill (Active Skill 2) */
  activeSkill2: SkillDefinition;
  ultimate: SkillDefinition;
  passive: PassiveDefinition;
}

export interface CharacterData {
  // Identity
  id: string;
  name: string;
  nameThai: string;
  rarity: RpgRarity;
  element: RpgElement;
  role: RpgRole;
  rpgClass: RpgClass;
  isEnemy?: boolean;
  isBoss?: boolean;

  // Core Stats
  stats: CharacterCoreStats;

  // 5-Slot Skill Kit
  skills: CharacterSkillKit;

  // Preserved visual, audio, and legacy compatibility references
  spriteRow: number;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  ultimateVfx?: UltimateVfxType;
  accentHex: string;
  secondaryHex: string;
  voiceRef?: string;
  legacyElement: ElementType;
  legacyRole?: HeroRole;
  bossMechanics?: BossMechanicSpec[];
}

export interface ModifiedCombatStats {
  hp: number;
  maxHP: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  shieldTotal: number;
  isStunned: boolean;
  atkModifierPct: number;
  defModifierPct: number;
  spdModifierPct: number;
  critRateBonus: number;
  activeBuffCount: number;
  activeDebuffCount: number;
}

export interface StatusEffectBearer {
  unitId: string;
  hp: number;
  maxHP: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDamage: number;
  shieldHp: number;
  maxShieldHp: number;
  activeStatuses: ActiveStatusEffect[];
  characterData?: CharacterData;
  rpgElement?: RpgElement;
  element: ElementType;
  isEnemy?: boolean;
  heroId?: string;
  defIgnore?: number;
  dmgReductionPct?: number;
  healShieldPct?: number;
}

// ==================== Phase 3: 6-Slot Equipment System Schema ====================

export type EquipmentSlot =
  | 'Weapon'
  | 'Armor'
  | 'Helmet'
  | 'Boots'
  | 'Accessory1'
  | 'Accessory2';

export type EquipmentRarity = 'R' | 'SR' | 'SSR' | 'UR';

export type EquipmentSetId = 'StormSet' | 'SwiftSet' | 'VanguardSet' | 'FurySet';

export type EquipmentStatKey =
  | 'hp'
  | 'hpPct'
  | 'atk'
  | 'atkPct'
  | 'def'
  | 'defPct'
  | 'spd'
  | 'critRate'
  | 'critDmg'
  | 'ultDmgPct';

export interface EquipmentStatRoll {
  stat: EquipmentStatKey;
  /** Flat value for hp/atk/def/spd; decimal fraction for pct/crit stats (e.g. 0.12 = +12%) */
  value: number;
}

export interface EquipmentData {
  id: string;
  name: string;
  nameThai: string;
  slot: EquipmentSlot;
  rarity: EquipmentRarity;
  /** Enhancement level: 0 to 15 */
  level: number;
  mainStat: EquipmentStatRoll;
  /** 1 to 4 substats */
  substats: EquipmentStatRoll[];
  setId: EquipmentSetId;
  /** Hero ID currently wearing this piece, or null if in bag */
  equippedHeroId: string | null;
}

// ==================== Phase 4: PvE Content Suite & Boss Mechanics Schema ====================

export type DifficultyTier = 'Normal' | 'Hard' | 'Nightmare';

export type BossRaidId = 'Dragon' | 'Golem' | 'Phantom' | 'AncientKing' | 'VoidBeast';

export type BossMechanicId =
  | 'DRAGON_CHARGE_BREATH'
  | 'GOLEM_STONE_ARMOR'
  | 'PHANTOM_EVASION'
  | 'ANCIENT_KING_PHASE_SHIFT'
  | 'VOID_BEAST_CORRUPTION';

export interface BossMechanicSpec {
  id: BossMechanicId;
  nameThai: string;
  summaryThai: string;
  counterTipThai: string;
  /** Numeric threshold (e.g., 0.50 HP phase shift or 0.65 stone armor reduction) */
  threshold?: number;
  accentHex: string;
}

export interface BossActiveIndicator {
  id: string;
  labelThai: string;
  tone: 'danger' | 'warning' | 'vulnerable' | 'buff';
}

export type TowerModifierId =
  | 'ENEMY_SPD_UP'
  | 'BURN_DMG_PLUS_50'
  | 'BACK_ROW_ATK_PLUS_30'
  | 'ENEMY_SHIELD_START'
  | 'ATK_CRIT_FRENZY';

export interface TowerModifierSpec {
  id: TowerModifierId;
  nameThai: string;
  descriptionThai: string;
  accentHex: string;
}

export interface StageDropPreview {
  goldRange: [number, number];
  gems?: number;
  exp: number;
  enhancementStones?: number;
  elementalStones?: { element: ElementType; count: number };
  equipmentRarityPool?: EquipmentRarity[];
  limitedTickets?: number;
}

export interface StageData {
  stageKey: string;
  chapter: number;
  stage: number;
  difficulty: DifficultyTier;
  titleThai: string;
  isBossStage: boolean;
  bossNameThai?: string;
  bossMechanics: BossMechanicSpec[];
  recommendedCP: number;
  turnLimit: number;
  enemyElements: ElementType[];
  drops: StageDropPreview;
  firstClearDrops: {
    gems: number;
    limitedTickets: number;
    guaranteedEquipmentRarity?: EquipmentRarity;
  };
}

export interface BossRaidDefinition {
  id: BossRaidId;
  characterId: string;
  nameThai: string;
  titleThai: string;
  element: ElementType;
  spriteRow: number;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
  secondaryHex: string;
  mechanics: BossMechanicSpec[];
  recommendedSetId: EquipmentSetId;
  baseRecommendedCP: number;
}

export interface ElementDungeonDefinition {
  element: ElementType;
  nameThai: string;
  subtitleThai: string;
  advantageTipThai: string;
  bossNameThai: string;
  bossSpriteRow: number;
  bossAttackType: AttackType;
  bossProjectileStyle: ProjectileStyle;
  accentHex: string;
  baseRecommendedCP: number;
  bossMechanics: BossMechanicSpec[];
}

export interface TowerFloorDefinition {
  floor: number;
  isBossFloor: boolean;
  bossRaidId?: BossRaidId;
  titleThai: string;
  element: ElementType;
  recommendedCP: number;
  modifiers: TowerModifierSpec[];
  rewardPreview: StageDropPreview;
}

export interface RewardBundle {
  gold: number;
  gems: number;
  accountExp: number;
  limitedTickets: number;
  summonTickets?: number;
  enhancementStones: number;
  skillMaterials?: number;
  equipmentMaterials?: number;
  heroShards?: number;
  elementalStones: Partial<Record<ElementType, number>>;
  equipmentDrops: EquipmentData[];
  firstClearTriggered?: boolean;
  starsEarned?: 1 | 2 | 3;
  sweepCount?: number;
  summaryLinesThai: string[];
}

// ==================== Phase 5: Gacha (3 Banners), Economy, Shop & Cloud-Only Save ====================

export type BannerType = 'standard' | 'rateup' | 'limited';

export interface BannerRatesSpec {
  R: number;
  SR: number;
  SSR: number;
  UR: number;
}

export interface BannerData {
  id: string;
  type: BannerType;
  nameEn: string;
  nameThai: string;
  subtitleThai: string;
  ticketCurrency: 'summonTickets' | 'limitedTickets';
  gemCostSingle: number;
  gemCostTen: number;
  featuredHeroIds: string[];
  rates: BannerRatesSpec;
  hardPityLimit: number;
  softPityStart: number;
  ssrPityLimit: number;
  mileagePerPull: number;
  heroPoolIds: string[];
  countdownEndMs?: number;
  countdownLabelThai?: string;
  isActive: boolean;
}

export interface SummonHistoryEntry {
  id: string;
  timestamp: number;
  bannerType: BannerType;
  bannerNameThai: string;
  heroId: string;
  rarity: RpgRarity;
  isNew: boolean;
  shardsGained: number;
}

export type EconomyCurrencyKey =
  | 'gold'
  | 'gems'
  | 'summonTickets'
  | 'limitedTickets'
  | 'heroShards'
  | 'skillMaterials'
  | 'equipmentMaterials'
  | 'arenaMedals'
  | 'eventTokens'
  | 'mileage';

export type CurrencyWallet = Record<EconomyCurrencyKey, number>;

export interface MileageShopItem {
  id: string;
  kind: 'hero' | 'shards' | 'equipment';
  nameThai: string;
  subtitleThai: string;
  mileageCost: number;
  heroId?: string;
  heroShardsQty?: number;
  equipmentRarity?: EquipmentRarity;
  equipmentSetId?: EquipmentSetId;
  accentHex: string;
}

export interface DailyShopItem {
  id: string;
  nameThai: string;
  subtitleThai: string;
  currency: 'gold' | 'gems';
  price: number;
  dailyLimit: number;
  rewardCurrency: 'summonTickets' | 'skillMaterials' | 'equipmentMaterials' | 'heroShards';
  rewardQty: number;
  badgeThai?: string;
  accentHex: string;
}

export interface TeamPreset {
  id: string;
  name: string;
  heroIds: string[];
  formation: '2-3' | '3-2' | '1-4' | '4-1';
}

export type CloudSaveStatus = 'signed_out' | 'loading' | 'saving' | 'saved' | 'error';

