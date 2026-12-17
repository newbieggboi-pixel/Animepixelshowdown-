// Phase 1 Turn-Based RPG Architecture: Standardized Character Data Schema & Status/Synergy Types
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
export type DebuffStatusType = 'BURN' | 'SHOCK' | 'DEF_DOWN' | 'ATK_DOWN' | 'STUN';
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
}

export interface SkillDefinition {
  id: string;
  name: string;
  nameThai: string;
  descriptionThai: string;
  scalingStat: ScalingStat;
  multiplier: number;
  targetType: SkillTargetType;
  statusEffects: StatusEffectApplication[];
  synergyCondition?: SynergyCondition;
  /** Energy generated on use (basicAttack / activeSkill) */
  energyGain?: number;
  /** Turn-based cooldown (activeSkill) */
  cooldown?: number;
  /** Energy required to cast (ultimate) */
  energyCost?: number;
  /** Optional innate DEF ignore (0..1) */
  defIgnore?: number;
  /** Optional healing ratio (scales with scalingStat or target Max HP for Healer/Support skills) */
  healRatio?: number;
  /** Optional multi-hit visual count (total damage still equals multiplier) */
  hitCount?: number;
}

export interface PassiveDefinition {
  id: string;
  name: string;
  nameThai: string;
  descriptionThai: string;
  trigger: PassiveTriggerHook;
  statusEffects?: StatusEffectApplication[];
  synergyCondition?: SynergyCondition;
  energyBonus?: number;
  healPct?: number;
  cleanseDebuffCount?: number;
}

export interface CharacterCoreStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
}

export interface CharacterSkillKit {
  basicAttack: SkillDefinition;
  activeSkill: SkillDefinition;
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
  isEnemy?: boolean;
  isBoss?: boolean;

  // Core Stats
  stats: CharacterCoreStats;

  // 4-Slot Skill Kit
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
