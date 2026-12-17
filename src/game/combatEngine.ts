// 60 FPS Collision-Synced 2D Pixel-Art Combat Engine (15x5 Master Sprite Sheet Edition)
// Strict 3-Tier Combat Choreography:
// 1. Normal Attack (Fast Single-Target ~0.45s)
// 2. Active Skill (< UR: R / SR / SSR — Fast 0.60s, NO Cut-in, NO Dim, NO Screen Shake):
//    - WINDUP (Col 1, 0.14s) w/ small elemental spark -> DASH_IN (Col 4, 0.12s, Melee only)
//    - STRIKE (Col 2, 0.22s): Single-target (R 1.6x / SR 2.1x) or Heavy Line Pierce (SSR 2.8x) + compact VFX + "สกิล!"
//    - FOLLOW_THROUGH (Col 3, 0.12s) -> DASH_BACK (Col 0, 0.15s, Melee only) -> IDLE
// 3. True Ultimate (UR ONLY: Jinwoo, Rimuru, Gojo, Killua, Sasuke — Dramatic 1.30s):
//    - Triggers Left-Side Anime Cut-in (1.30s) & arena dim (rgba(5, 5, 18, 0.58))
//    - WINDUP (Col 1, 0.42s) w/ spinning magic circle & rising aura -> DASH_IN (Col 4, 0.15s, Melee only)
//    - STRIKE (Col 2, 0.40s, 1.25x hero scale): 5.5x Full-Arena AoE + 25% DEF Ignore + white flash + screen shake + bespoke UR VFX
//    - FOLLOW_THROUGH (Col 3, 0.33s) w/ dissipating embers/smoke -> clean return to (homeX, homeY) & Col 0 (IDLE)
// - Anti-Freeze Watchdog: Guarantees no unit can ever stay stuck outside IDLE beyond 2.4s.

import {
  HEROES,
  RARITY_INFO,
  ELEMENT_INFO,
  GAME_MODES,
  ENEMY_TEMPLATES,
  BOSS_TEMPLATES,
  ELEMENTAL_RAID_BOSSES,
  STORY_STAGES_PER_CHAPTER,
  WORLD_BOSS_CONFIG,
  getRaidBossScaledStats,
  calculateHeroStats,
  computeTeamSynergies,
  getGearDungeonTierDef,
  getStoryChapter,
  getStoryStageIndex,
  type PlayerProfile,
  type GameMode,
  type RaidDifficulty,
  type ElementType,
  type RarityType,
  type AttackType,
  type ProjectileStyle,
  type UltimateVfxType,
  type GearSetId,
} from './data';
import {
  SPRITE_COL,
  type SpriteFacing,
  type SpriteFrameCol,
} from './spriteSheet';
import { soundFX } from './sound';
import {
  AutoBattleAI,
  BOSS_RAID_LIST,
  BossMechanicManager,
  CombatCalculator,
  DEFAULT_FORMATION,
  DEFAULT_HERO_SKILL_LEVELS,
  DIFFICULTY_CONFIGS,
  HERO_CHARACTER_DATA,
  StatCalculator,
  StatusEffectManager,
  TurnManager,
  buildEnemyCharacterData,
  getBossMechanicForChapter,
  getBossRaidDefinition,
  getCharacterData,
  getEffectiveTurnSpeed,
  getElementDungeonDefinition,
  getFormationSlotSpec,
  getSkillEffectiveHealRatio,
  getSkillEffectiveMultiplier,
  getTowerFloorConfig,
  normalizeFormationId,
  normalizeHeroSkillLevels,
  selectHeroTargetWithFormation,
  type ActiveStatusEffect,
  type BossMechanicSpec,
  type BossRaidId,
  type CharacterData,
  type DifficultyTier,
  type EquipmentSetId,
  type FormationId,
  type FormationRow,
  type HeroSkillLevels,
  type PassiveTriggerHook,
  type QueuedSkillSlotType,
  type RpgElement,
  type RpgRole,
  type SkillDefinition,
  type StatusEffectApplication,
  type TowerModifierSpec,
  type TurnOrderEntry,
} from './rpg';

export type CombatTurnPhase =
  | 'IDLE'
  | 'TURN_START'
  | 'AWAITING_INPUT'
  | 'EXECUTING_ACTION'
  | 'RESOLVING_VFX'
  | 'TURN_END'
  | 'NEXT_TURN';

export type ManualTurnActionType = 'BASIC' | 'ACTIVE_1' | 'ACTIVE_2' | 'ULTIMATE';

export const MAX_SKILL_QUEUE_SIZE = 3;

export interface QueuedSkillEntry {
  id: string;
  unitId: string;
  heroId: string;
  slotIndex: number;
  skillType: QueuedSkillSlotType;
  skillNameThai: string;
  heroNameThai: string;
  element: ElementType;
  spriteRow: number;
  isAuto?: boolean;
}

export type UnitAnimState =
  | 'IDLE'
  | 'STAGE_RUN'
  | 'WINDUP'
  | 'DASH_IN'
  | 'STRIKE'
  | 'FOLLOW_THROUGH'
  | 'DASH_BACK'
  | 'VICTORY';

export type CastKind = 'NORMAL' | 'SKILL' | 'ULTIMATE';

export const WORLD_W = 360;
export const WORLD_H = 180;

// 1. Normal Attack timings (Fast, Single-Target ~0.45s)
export const NORMAL_MELEE_WINDUP_SEC = 0.10;
export const NORMAL_MELEE_DASH_IN_SEC = 0.14;
export const NORMAL_MELEE_STRIKE_SEC = 0.14;
export const NORMAL_MELEE_DASH_BACK_SEC = 0.16;

export const NORMAL_RANGED_WINDUP_SEC = 0.12;
export const NORMAL_RANGED_STRIKE_SEC = 0.18;

// 2. Active Skill timings (< UR: R / SR / SSR — Fast 0.60s, NO Cut-in, NO Dim, NO Shake)
export const ACTIVE_SKILL_WINDUP_SEC = 0.14;
export const ACTIVE_SKILL_MELEE_DASH_IN_SEC = 0.12;
export const ACTIVE_SKILL_STRIKE_SEC = 0.22;
export const ACTIVE_SKILL_FOLLOW_THROUGH_SEC = 0.12;
export const ACTIVE_SKILL_DASH_BACK_SEC = 0.15;

// 3. True Ultimate timings (UR ONLY — Dramatic 1.30s, Left Cut-in + Dim + Shake + 1.25x Scale)
export const ULTIMATE_WINDUP_SEC = 0.42;
export const ULTIMATE_MELEE_DASH_IN_SEC = 0.15;
export const ULTIMATE_STRIKE_SEC = 0.40;
export const ULTIMATE_FOLLOW_THROUGH_SEC = 0.33;
export const ULTIMATE_DIM_TOTAL_SEC = 1.30;

export const HIT_FLASH_SEC = 0.14;
export const HIT_JITTER_SEC = 0.16;
export const WATCHDOG_MAX_BUSY_SEC = 2.4;

export type MassiveUltStyle = 'BEAM' | 'ORB' | 'DRAGON' | 'SLASH' | 'BURST';

export interface PendingAttackAction {
  kind:
    | 'MELEE_BASIC'
    | 'RANGED_BASIC'
    | 'MELEE_SKILL'
    | 'RANGED_SKILL'
    | 'MELEE_ULT'
    | 'RANGED_ULT'
    | 'BOSS_SKILL_2'
    | 'BOSS_CALAMITY_ULT';
  castKind: CastKind;
  targetUnitId: string;
  allTargetIds: string[];
  skillMult: number;
  defIgnore: number;
  isUltimate: boolean;
  isLinePierce?: boolean;
  ultimateVfx?: UltimateVfxType;
  teamHeal?: boolean;
  bossElement?: ElementType;
  bossSkillNameThai?: string;
  rpgSkill?: SkillDefinition;
  bonusStatuses?: StatusEffectApplication[];
}

export interface DashAfterimage {
  id: number;
  spriteRow: number;
  bossElement?: ElementType;
  col: SpriteFrameCol;
  facing: SpriteFacing;
  x: number;
  y: number;
  drawSize: number;
  color: string;
  isUltimate: boolean;
  age: number;
  maxLife: number;
}

export interface BossSkillVfx {
  id: number;
  element: ElementType;
  skillTier: 2 | 3; // 2 = Signature Elemental Skill, 3 = Boss Calamity Ultimate
  isWorldBossUlt?: boolean;
  originX: number;
  originY: number;
  targetCoords: { x: number; y: number }[];
  age: number;
  maxLife: number;
}

export interface LootOrb {
  id: number;
  kind: 'stone' | 'gem' | 'gold' | 'trait' | 'star' | 'chest';
  x: number;
  y: number;
  vx: number;
  vy: number;
  floorY: number;
  color: string;
  size: number;
  age: number;
  maxLife: number;
}

export interface MassiveUltimateVfx {
  id: number;
  attackerUnitId: string;
  vfxType: UltimateVfxType;
  style: MassiveUltStyle;
  originX: number;
  originY: number;
  facing: SpriteFacing;
  color: string;
  secondaryColor: string;
  targetCoords: { x: number; y: number }[];
  age: number;
  maxLife: number;
  strikeDuration: number;
}

export interface SmokeSparkParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  isSmoke: boolean;
  age: number;
  maxLife: number;
}

export interface CombatUnit {
  unitId: string;
  heroId?: string;
  isTrialGuest?: boolean;
  partnerSynergyApplied?: boolean;
  stars?: number;
  rarity: RarityType;
  spriteRow: number; // Row 0-14 on the 15-Hero x 5-Frame Master Sprite Sheet
  slotIndex: number;
  nameThai: string;
  element: ElementType;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
  isEnemy: boolean;
  isBoss: boolean;
  facing: SpriteFacing;
  maxHP: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDamage: number;
  ultDmgBonus: number;
  dmgReductionPct?: number;
  energyRegenMult: number;
  defIgnore: number;
  lifestealPct: number;
  skillCooldownRedPct: number;
  healShieldPct: number;
  energy: number;
  attackTimer: number;
  ultimateMultiplier: number;
  ultimateNameThai?: string;
  ultimateTargetType?: 'Single' | 'LinePierce' | 'AllEnemies' | 'TeamHealAndStrike';
  ultimateVfx?: UltimateVfxType;

  // Real-time spatial coordinates & hitbox
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hitboxRadius: number;
  spriteDrawSize: number;

  // Strict State-Driven Animation State Machine (NEVER clobbered while state !== 'IDLE')
  state: UnitAnimState;
  stateTimer: number;
  stateDuration: number;
  busyElapsed: number; // Anti-freeze watchdog timer
  castKind: CastKind; // 'NORMAL' | 'SKILL' (< UR) | 'ULTIMATE' (UR ONLY)
  isUltimateStrike: boolean; // True ONLY for UR True Ultimate (triggers 1.25x scale, dim, magic circle)
  idlePhase: number;

  // Independent visual offsets & hit reaction (never overwrites unit.state!)
  hitFlashTimer: number;
  hitJitterTimer: number;
  hitJitterX: number;
  rangedRecoilX: number;

  // Hit-and-Run Melee Dash / Return interpolation
  dashStartX: number;
  dashStartY: number;
  dashDestX: number;
  dashDestY: number;
  afterimagesSpawned: number;
  smokeEmitTimer: number;

  // Queued attack action resolved across WINDUP -> (DASH_IN) -> STRIKE -> (FOLLOW_THROUGH) -> (DASH_BACK)
  pendingAction: PendingAttackAction | null;

  // Elemental Raid Boss AI & Enrage progression
  isElementalRaidBoss: boolean;
  isWorldBoss?: boolean;
  bossElement?: ElementType;
  bossWave: number;
  bossEnrageTier: number;
  bossTurnCount: number;
  bossGauge: number; // 0..100 Boss Rage/Skill Gauge
  activeBossSkill: 1 | 2 | 3;

  // Gear 3-Piece Set Passive & Invulnerability
  activeGearSet: GearSetId | null;
  invulnTimer: number;
  archangelReviveUsed: boolean;

  // Combat Status Effects & Shields
  shieldHp: number;
  maxShieldHp: number;
  burnTimer: number;
  burnDps: number;
  burnTickAccum: number;
  burnSourceHeroId?: string | null;
  slowTimer: number;
  blindTimer: number;
  silenceTimer: number;
  defBreakTimer: number;
  defBreakPct: number;
  antiHealTimer: number;
  stunTimer: number;
  atkBuffTimer: number;
  atkBuffPct: number;
  critDmgBuffAdd: number;
  critRateBuffAdd: number;
  aspdStacks: number; // Lin Yuexin wind-blade ASPD stack (0..3 -> +10% per stack)
  astraeaCleanseTimer: number; // Astraea passive 8s team debuff cleanse accumulator

  // Phase 1–3 Turn-Based RPG Architecture: CharacterData + 5-Slot Skills + Equipment Sets + TurnManager + Formation
  characterData: CharacterData;
  rpgElement: RpgElement;
  rpgRole: RpgRole;
  activeStatuses: ActiveStatusEffect[];
  activeSkillCooldown: number;
  activeSkill2Cooldown: number;
  skillLevels: HeroSkillLevels;
  activeEquipmentSets?: EquipmentSetId[];
  turnCount: number;
  turnInProgress: boolean;
  actionValue: number;
  formationRow: FormationRow;
  formationSlotIndex: number;
  baseAtkBeforeFormation?: number;
  baseDefBeforeFormation?: number;
  // Phase 4 Boss Mechanic runtime state
  isBossCharging?: boolean;
  bossChargeSkillName?: string;
  bossPhase?: 1 | 2;
  bossPhaseShifted?: boolean;
  bossTintOverrideHex?: string;
}

export interface ActiveProjectile {
  id: number;
  attackerUnitId: string;
  targetUnitId: string;
  pierceTargetId?: string;
  fromEnemy: boolean;
  x: number;
  y: number;
  angle: number;
  speed: number;
  radius: number;
  style: ProjectileStyle;
  color: string;
  coreColor: string;
  castKind: CastKind;
  isUltimate: boolean;
  ultimateVfx?: UltimateVfxType;
  skillMult: number;
  defIgnore: number;
  age: number;
  maxLife: number;
  trail: { x: number; y: number }[];
  rpgSkill?: SkillDefinition;
}

export interface SlashArcVfx {
  id: number;
  x: number;
  y: number;
  facing: SpriteFacing;
  color: string;
  radius: number;
  age: number;
  maxLife: number;
  isUltimate: boolean;
  isSkill?: boolean;
}

export interface ImpactBurstVfx {
  id: number;
  x: number;
  y: number;
  color: string;
  age: number;
  maxLife: number;
  maxRadius: number;
  sparks: { vx: number; vy: number; size: number; color: string }[];
}

export interface FloatingDamagePopup {
  id: number;
  x: number;
  y: number;
  damage: number;
  isCrit: boolean;
  elementNote: string | null;
  skillLabel?: string | null;
  isHeal?: boolean;
  age: number;
  maxLife: number;
}

export interface HeroBattleStats {
  heroId: string;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
}

export interface CombatWorldState {
  heroes: CombatUnit[];
  enemies: CombatUnit[];
  afterimages: DashAfterimage[];
  projectiles: ActiveProjectile[];
  massiveUlts: MassiveUltimateVfx[];
  bossSkillVfx: BossSkillVfx[];
  lootOrbs: LootOrb[];
  smokeSparks: SmokeSparkParticle[];
  slashes: SlashArcVfx[];
  impacts: ImpactBurstVfx[];
  popups: FloatingDamagePopup[];
  nextVfxId: number;
  waveResolveTimer: number;
  pendingWaveOutcome: 'NONE' | 'WIN' | 'LOSE';
  screenShakeTimer: number;
  screenShakeIntensity: number;
  ultDimTimer: number;
  ultDimDuration: number;
  ultCasterUnitId: string | null;
  ultWhiteFlashTimer: number;
  waveElapsed: number;
  stageRunTimer: number;
  stageRunDuration: number;
  battleStats: Record<string, HeroBattleStats>;
  questDamageBuffer: number;
  mode: GameMode;
  worldBossTimeLeft: number;
  worldBossDamageDealt: number;
  worldBossInitialHp: number;
  worldBossMaxHp: number;
  worldBossCompleted: boolean;
  // Phase 2 Turn-Based CombatController State Machine + Skill Queue + Formation
  turnPhase: CombatTurnPhase;
  turnPhaseTimer: number;
  activeTurnUnitId: string | null;
  activeActionIsQueuedSkill: boolean;
  skillQueue: QueuedSkillEntry[];
  turnOrderPreview: TurnOrderEntry[];
  formation: FormationId;
  // Phase 4 PvE Mode & Star/Boss State
  difficultyTier: DifficultyTier;
  bossRaidId?: BossRaidId | null;
  elementDungeonElement?: ElementType | null;
  towerModifiers: TowerModifierSpec[];
  heroDeathsThisBattle: number;
  heroTurnActionsCount: number;
  pendingBossWarning?: BossWarningCallbackPayload | null;
}

export interface UltimateCutInCallbackPayload {
  heroId: string;
  heroNameThai: string;
  skillNameThai: string;
  element: ElementType;
  vfxType: UltimateVfxType;
}

export interface BossWarningCallbackPayload {
  element: ElementType;
  bossNameThai: string;
  skillNameThai: string;
}

const ENEMY_SLOTS: [number, number][] = [
  [248, 102],
  [296, 110],
  [238, 142],
  [288, 150],
];

const BOSS_SLOTS: [number, number][] = [
  [280, 124], // Boss towering center-right
  [234, 98],  // Guard top-front
  [234, 150], // Guard bottom-front
];

// Center-front anchor where melee heroes dash before unleashing massive AoE Ultimates
const ULTIMATE_MELEE_STAGE_X = 186;
const ULTIMATE_MELEE_STAGE_Y = 126;

// Exact hand/weapon muzzle coordinate
export function getMuzzleCoordinate(unit: CombatUnit): { x: number; y: number } {
  if (unit.isElementalRaidBoss) {
    return {
      x: unit.x - 36,
      y: unit.y - 4,
    };
  }
  return {
    x: unit.x + (unit.facing === 'right' ? 16 : -16),
    y: unit.y - 4,
  };
}

// Exact melee front edge coordinate for Normal Attack hit-and-run
export function getMeleeFrontEdge(attacker: CombatUnit, target: CombatUnit): { x: number; y: number } {
  if (target.isElementalRaidBoss) {
    // Stop cleanly in front of the towering 2.45x Raid Boss without clipping inside its massive sprite
    const frontOffset = attacker.facing === 'right' ? -66 : 66;
    return {
      x: Math.max(32, Math.min(WORLD_W - 32, target.x + frontOffset)),
      y: Math.max(110, Math.min(144, attacker.homeY)),
    };
  }
  if (attacker.isElementalRaidBoss) {
    // Towering boss lunges toward frontline while keeping grounded floor height
    return {
      x: Math.max(168, Math.min(WORLD_W - 32, target.x + 64)),
      y: attacker.homeY,
    };
  }
  const offset = attacker.facing === 'right' ? -42 : 42;
  return {
    x: Math.max(28, Math.min(WORLD_W - 28, target.x + offset)),
    y: target.y,
  };
}

// STRICT 15x5 state-driven sprite column resolution:
// Col 0 = IDLE (and DASH_BACK / VICTORY bounce)
// Col 1 = WINDUP (charge / prepare)
// Col 2 = STRIKE (active release)
// Col 3 = FOLLOW_THROUGH (recoil / post-release recovery)
// Col 4 = DASH (high-speed forward dash during DASH_IN)
export function resolveUnitSpriteCol(unit: CombatUnit): SpriteFrameCol {
  switch (unit.state) {
    case 'IDLE':
    case 'DASH_BACK':
    case 'VICTORY':
      return SPRITE_COL.IDLE; // col = 0
    case 'WINDUP':
      return SPRITE_COL.WINDUP; // col = 1
    case 'STAGE_RUN':
    case 'DASH_IN':
      return SPRITE_COL.DASH; // col = 4 (Run row on standalone sheets, forward dash/stride on 15x5 sheet)
    case 'STRIKE':
      return SPRITE_COL.STRIKE; // col = 2
    case 'FOLLOW_THROUGH':
      return SPRITE_COL.FOLLOW_THROUGH; // col = 3
  }
}

export function classifyUltimateStyle(vfx?: UltimateVfxType): MassiveUltStyle {
  switch (vfx) {
    case 'GoldenKamehamehaBeam':
    case 'GodKamehamehaUltimate':
    case 'MegiddoWaterBeam':
    case 'GodspeedLightningBeam':
    case 'ChidoriLightningBeam':
      return 'BEAM';
    case 'HollowPurpleSphere':
      return 'ORB';
    case 'FireDragonWave':
    case 'RengokuFlameDragon':
    case 'EmeraldDragonTornado':
      return 'DRAGON';
    case 'ShadowMonarchSlash':
    case 'AntiMagicSlash':
    case 'StarburstSlashWave':
    case 'MalevolentShrineSlash':
    case 'CrescentLotusSwordDance':
      return 'SLASH';
    case 'RedHawkFlameBurst':
    case 'EmeraldSmashBurst':
    case 'ChainsawCrimsonBurst':
    case 'BloodSpearBurst':
    default:
      return 'BURST';
  }
}

function getUltimateSecondaryColor(vfx?: UltimateVfxType, fallback = '#FACC15'): string {
  switch (vfx) {
    case 'GoldenKamehamehaBeam':
      return '#38BDF8';
    case 'GodKamehamehaUltimate':
      return '#FACC15';
    case 'HollowPurpleSphere':
      return '#E879F9';
    case 'MegiddoWaterBeam':
      return '#67E8F9';
    case 'GodspeedLightningBeam':
    case 'ChidoriLightningBeam':
      return '#7DD3FC';
    case 'FireDragonWave':
    case 'RengokuFlameDragon':
    case 'RedHawkFlameBurst':
      return '#FDE047';
    case 'EmeraldDragonTornado':
    case 'EmeraldSmashBurst':
      return '#86EFAC';
    case 'ShadowMonarchSlash':
      return '#C084FC';
    case 'AntiMagicSlash':
      return '#F87171';
    case 'StarburstSlashWave':
      return '#67E8F9';
    case 'ChainsawCrimsonBurst':
    case 'BloodSpearBurst':
      return '#FDA4AF';
    case 'MalevolentShrineSlash':
      return '#FB923C';
    case 'AbsoluteGeassSigil':
      return '#C084FC';
    case 'CrescentLotusSwordDance':
      return '#A7F3D0';
    default:
      return fallback;
  }
}

function createBaseUnitState(hx: number, hy: number, idlePhase: number) {
  return {
    homeX: hx,
    homeY: hy,
    x: hx,
    y: hy,
    state: 'IDLE' as UnitAnimState,
    stateTimer: 0,
    stateDuration: 0,
    busyElapsed: 0,
    castKind: 'NORMAL' as CastKind,
    isUltimateStrike: false,
    idlePhase,
    hitFlashTimer: 0,
    hitJitterTimer: 0,
    hitJitterX: 0,
    rangedRecoilX: 0,
    dashStartX: hx,
    dashStartY: hy,
    dashDestX: hx,
    dashDestY: hy,
    afterimagesSpawned: 0,
    smokeEmitTimer: 0,
    pendingAction: null as PendingAttackAction | null,
    isElementalRaidBoss: false,
    bossWave: 1,
    bossEnrageTier: 0,
    bossTurnCount: 0,
    bossGauge: 0,
    activeBossSkill: 1 as 1 | 2 | 3,
    activeGearSet: null as GearSetId | null,
    invulnTimer: 0,
    archangelReviveUsed: false,
    shieldHp: 0,
    maxShieldHp: 0,
    burnTimer: 0,
    burnDps: 0,
    burnTickAccum: 0,
    slowTimer: 0,
    blindTimer: 0,
    silenceTimer: 0,
    defBreakTimer: 0,
    defBreakPct: 0,
    antiHealTimer: 0,
    stunTimer: 0,
    atkBuffTimer: 0,
    atkBuffPct: 0,
    critDmgBuffAdd: 0,
    critRateBuffAdd: 0,
    aspdStacks: 0,
    astraeaCleanseTimer: 0,
    lifestealPct: 0,
    skillCooldownRedPct: 0,
    healShieldPct: 0,
    activeStatuses: [] as ActiveStatusEffect[],
    activeSkillCooldown: 0,
    activeSkill2Cooldown: 0,
    skillLevels: { ...DEFAULT_HERO_SKILL_LEVELS },
    activeEquipmentSets: [] as EquipmentSetId[],
    turnCount: 0,
    turnInProgress: false,
    actionValue: 100,
    formationRow: 'FRONT' as FormationRow,
    formationSlotIndex: 0,
    isBossCharging: false,
    bossPhase: 1 as 1 | 2,
    bossPhaseShifted: false,
  };
}

type RawEnemyUnit = Omit<CombatUnit, 'characterData' | 'rpgElement' | 'rpgRole'> &
  Partial<Pick<CombatUnit, 'characterData' | 'rpgElement' | 'rpgRole'>> & {
    bossMechanics?: BossMechanicSpec[];
  };

function withEnemyCharacterData(raw: RawEnemyUnit): CombatUnit {
  const rpgElement: RpgElement =
    raw.rpgElement ?? (raw.nameThai.includes('สายฟ้า') ? 'Lightning' : raw.element);
  const characterData =
    raw.characterData ??
    buildEnemyCharacterData({
      id: raw.unitId,
      nameThai: raw.nameThai,
      rarity: raw.rarity,
      element: raw.element,
      rpgElement,
      isBoss: raw.isBoss || raw.isElementalRaidBoss || raw.isWorldBoss,
      spriteRow: raw.spriteRow,
      attackType: raw.attackType,
      projectileStyle: raw.projectileStyle,
      accentHex: raw.accentHex,
      hp: raw.maxHP,
      atk: raw.atk,
      def: raw.def,
      spd: raw.spd,
      critRate: raw.critRate,
      critDmg: raw.critDamage,
      ultimateNameThai: raw.ultimateNameThai,
      ultimateMultiplier: raw.ultimateMultiplier,
      bossMechanics: raw.bossMechanics,
    });
  return {
    ...raw,
    characterData,
    rpgElement: characterData.element,
    rpgRole: raw.rpgRole ?? characterData.role,
  };
}

export function buildHeroCombatUnits(
  profile: PlayerProfile,
  options?: { trialHeroIds?: string[] }
): CombatUnit[] {
  const units: CombatUnit[] = [];
  const formation = normalizeFormationId(profile.settings?.formation);

  // Merge owned equipped squad with any stage-specific Trial Guest heroes (e.g. Lunaria on Story Stage 1-1)
  const squadEntries: { heroId: string; isTrialGuest: boolean }[] = profile.equippedSquad
    .slice(0, 5)
    .map((heroId) => ({ heroId, isTrialGuest: false }));

  const extraTrials = (options?.trialHeroIds ?? []).filter(
    (trialId) =>
      Boolean(HEROES[trialId]) &&
      !squadEntries.some((entry) => entry.heroId === trialId)
  );
  for (const trialId of extraTrials) {
    if (squadEntries.length < 5) {
      squadEntries.push({ heroId: trialId, isTrialGuest: true });
    }
  }

  const effectiveHeroIds = squadEntries.map((e) => e.heroId);
  const synergies = computeTeamSynergies(effectiveHeroIds);

  squadEntries.forEach(({ heroId, isTrialGuest }, idx) => {
    const def = HEROES[heroId];
    if (!def) return;
    const owned = isTrialGuest
      ? {
          id: heroId,
          level: Math.max(1, Math.min(40, profile.level || 1)),
          levelCap: 40 as const,
          stars: 1,
          copies: 0,
          shards: 0,
          traitId: null,
          equippedDamageId: null,
          equippedTankId: null,
          equippedAccessoryId: null,
          skillLevels: { basic: 1, active1: 1, active2: 1, ultimate: 1, passive: 1 },
        }
      : profile.ownedHeroes[heroId];

    if (owned && def) {
      const breakdown = StatCalculator.calculateHeroStatBreakdown(
        owned,
        isTrialGuest ? [] : profile.gearInventory,
        isTrialGuest ? [] : profile.rpgEquipmentInventory
      );
      const stats = breakdown.final;
      const syn = synergies.perHero[heroId];
      const maxHP = syn ? Math.floor(stats.hp * (1 + syn.hpPct)) : stats.hp;
      const baseAtk = syn ? Math.floor(stats.atk * (1 + syn.atkPct)) : stats.atk;
      const baseDef = syn ? Math.floor(stats.def * (1 + syn.defPct)) : stats.def;
      const spdVal = syn ? Math.floor(stats.spd * (1 + syn.spdPct)) : stats.spd;
      const critRate = Math.min(0.98, stats.critRate + (syn?.critRateAdd ?? 0));
      const critDamage = stats.critDamage + (syn?.critDmgAdd ?? 0);
      const ultDmgBonus = stats.ultDmgBonus + (syn?.skillDmgPct ?? 0);
      const healShieldPct = stats.healShieldPct + (syn?.healShieldPct ?? 0);
      const heroSkillLevels = normalizeHeroSkillLevels(owned.skillLevels);
      const activeEquipmentSets = breakdown.activeSetIds;

      // Phase 2 Formation Mechanics: Front Row (+15% DEF), Back Row (+20% ATK)
      const slotSpec = getFormationSlotSpec(formation, idx);
      const hx = slotSpec.x;
      const hy = slotSpec.y;
      const atk = Math.round(baseAtk * (1 + slotSpec.atkBonusPct));
      const defVal = Math.round(baseDef * (1 + slotSpec.defBonusPct));

      const rarityInfo = RARITY_INFO[def.rarity];
      const charData =
        HERO_CHARACTER_DATA[heroId] ??
        buildEnemyCharacterData({
          id: heroId,
          nameThai: def.nameThai,
          rarity: def.rarity,
          element: def.element,
          isBoss: false,
          spriteRow: def.spriteRow,
          attackType: def.attackType,
          projectileStyle: def.projectileStyle,
          accentHex: def.accentHex,
          hp: maxHP,
          atk,
          def: defVal,
          spd: spdVal,
          critRate,
          critDmg: critDamage,
          ultimateNameThai: def.ultimateNameThai,
          ultimateMultiplier: def.ultimateMultiplier,
        });
      units.push({
        unitId: isTrialGuest ? `hero_trial_${heroId}` : `hero_${idx}`,
        heroId,
        isTrialGuest,
        stars: owned.stars,
        rarity: def.rarity,
        spriteRow: def.spriteRow,
        slotIndex: idx,
        nameThai: def.nameThai,
        element: def.element,
        attackType: def.attackType,
        projectileStyle: def.projectileStyle,
        accentHex: def.accentHex,
        isEnemy: false,
        isBoss: false,
        facing: 'right',
        maxHP,
        hp: maxHP,
        atk,
        def: defVal,
        spd: spdVal,
        critRate,
        critDamage,
        ultDmgBonus,
        dmgReductionPct: stats.dmgReductionPct,
        energyRegenMult: stats.energyRegenMult,
        defIgnore: rarityInfo.defIgnore,
        energy: isTrialGuest ? 55 : 45,
        attackTimer: 0.24 * idx,
        ultimateMultiplier: Number((def.ultimateMultiplier * stats.ultStarMultiplier).toFixed(2)),
        ultimateNameThai: def.ultimateNameThai,
        ultimateTargetType: def.ultimateTargetType,
        ultimateVfx: def.ultimateVfx,
        hitboxRadius: 14,
        spriteDrawSize: 44,
        ...createBaseUnitState(hx, hy, idx * 1.15),
        formationRow: slotSpec.row,
        formationSlotIndex: idx,
        baseAtkBeforeFormation: baseAtk,
        baseDefBeforeFormation: baseDef,
        activeGearSet: stats.activeSetId,
        lifestealPct: stats.lifestealPct,
        skillCooldownRedPct: stats.skillCooldownRedPct,
        healShieldPct,
        characterData: charData,
        rpgElement: charData.element,
        rpgRole: charData.role,
        skillLevels: heroSkillLevels,
        activeEquipmentSets,
      });
    }
  });
  return units;
}

/**
 * Live-sync Hero stats (6-Slot Equipment, Set Bonuses, Skill Levels, Level-Ups) directly into active PixiJS CombatUnits
 * without resetting the current wave or battle progress.
 */
export function syncHeroCombatStatsInPlace(
  world: CombatWorldState,
  profile: PlayerProfile
): void {
  const formation = normalizeFormationId(profile.settings?.formation ?? world.formation);
  const synergies = computeTeamSynergies(profile.equippedSquad);
  for (const unit of world.heroes) {
    if (!unit.heroId || unit.isTrialGuest) continue;
    const owned = profile.ownedHeroes[unit.heroId];
    const def = HEROES[unit.heroId];
    if (!owned || !def) continue;

    const breakdown = StatCalculator.calculateHeroStatBreakdown(
      owned,
      profile.gearInventory,
      profile.rpgEquipmentInventory
    );
    const stats = breakdown.final;
    const syn = synergies.perHero[unit.heroId];
    const newMaxHP = syn ? Math.floor(stats.hp * (1 + syn.hpPct)) : stats.hp;
    const baseAtk = syn ? Math.floor(stats.atk * (1 + syn.atkPct)) : stats.atk;
    const baseDef = syn ? Math.floor(stats.def * (1 + syn.defPct)) : stats.def;
    const prevSpd = getEffectiveTurnSpeed(unit);
    const newSpd = syn ? Math.floor(stats.spd * (1 + syn.spdPct)) : stats.spd;
    const slotSpec = getFormationSlotSpec(formation, unit.slotIndex);

    const hpRatio = unit.maxHP > 0 ? unit.hp / unit.maxHP : 1;
    unit.maxHP = newMaxHP;
    if (unit.hp > 0) {
      unit.hp = Math.max(1, Math.min(newMaxHP, Math.round(newMaxHP * hpRatio)));
    }
    unit.baseAtkBeforeFormation = baseAtk;
    unit.baseDefBeforeFormation = baseDef;
    unit.atk = Math.round(baseAtk * (1 + slotSpec.atkBonusPct));
    unit.def = Math.round(baseDef * (1 + slotSpec.defBonusPct));
    unit.spd = newSpd;
    unit.critRate = Math.min(0.98, stats.critRate + (syn?.critRateAdd ?? 0));
    unit.critDamage = stats.critDamage + (syn?.critDmgAdd ?? 0);
    unit.ultDmgBonus = stats.ultDmgBonus + (syn?.skillDmgPct ?? 0);
    unit.healShieldPct = stats.healShieldPct + (syn?.healShieldPct ?? 0);
    unit.skillLevels = normalizeHeroSkillLevels(owned.skillLevels);
    unit.activeEquipmentSets = breakdown.activeSetIds;
    unit.stars = owned.stars;
    unit.ultimateMultiplier = Number((def.ultimateMultiplier * stats.ultStarMultiplier).toFixed(2));
    TurnManager.rescaleActionValueForSpeed(unit, prevSpd);
  }
  refreshTurnOrderPreview(world);
}

/**
 * Live-apply a new Team Formation ('2-3' | '3-2' | '1-4' | '4-1') to the active CombatWorldState:
 * Updates hero battlefield coordinates (homeX, homeY) and recalculates Front (+15% DEF) / Back (+20% ATK) bonuses.
 */
export function applyFormationToWorld(
  world: CombatWorldState,
  formationId: FormationId
): void {
  const nextFormation = normalizeFormationId(formationId);
  world.formation = nextFormation;
  world.heroes.forEach((hero, idx) => {
    const slotSpec = getFormationSlotSpec(nextFormation, idx);
    hero.formationRow = slotSpec.row;
    hero.formationSlotIndex = idx;
    hero.homeX = slotSpec.x;
    hero.homeY = slotSpec.y;

    const baseAtk = hero.baseAtkBeforeFormation ?? hero.atk;
    const baseDef = hero.baseDefBeforeFormation ?? hero.def;
    hero.baseAtkBeforeFormation = baseAtk;
    hero.baseDefBeforeFormation = baseDef;
    hero.atk = Math.round(baseAtk * (1 + slotSpec.atkBonusPct));
    hero.def = Math.round(baseDef * (1 + slotSpec.defBonusPct));

    if (hero.state === 'IDLE' || hero.state === 'VICTORY') {
      hero.x = slotSpec.x;
      hero.y = slotSpec.y;
    }
  });
}

// Spawn a single towering 2.45x-scale Elemental Raid Boss (60% arena height) ground-anchored at right floor line
export function spawnElementalRaidEnemies(
  element: ElementType,
  wave: number
): CombatUnit[] {
  const raidBoss = ELEMENTAL_RAID_BOSSES[element];
  const scaled = getRaidBossScaledStats(element, wave);

  const bx = 274; // ~76% of WORLD_W (360)
  const by = 106; // Center Y so bottom feet anchor cleanly on floor (~153.5) while wings/halo tower overhead
  const bossUnit: RawEnemyUnit = {
    unitId: `raid_boss_${element}_${scaled.wave}`,
    rarity: 'UR',
    spriteRow: raidBoss.spriteRow,
    slotIndex: 0,
    nameThai: raidBoss.bossNameThai,
    element,
    attackType: raidBoss.attackType,
    projectileStyle: raidBoss.projectileStyle,
    accentHex: raidBoss.accentHex,
    isEnemy: true,
    isBoss: true,
    facing: 'left',
    maxHP: scaled.hp,
    hp: scaled.hp,
    atk: scaled.atk,
    def: scaled.def,
    spd: scaled.spd,
    critRate: 0.16,
    critDamage: 1.65,
    ultDmgBonus: 0,
    energyRegenMult: 1,
    defIgnore: 0,
    energy: 0,
    attackTimer: 0,
    ultimateMultiplier: 2.35,
    ultimateNameThai: raidBoss.skill3.nameThai,
    hitboxRadius: 36,
    spriteDrawSize: Math.round(44 * 2.45), // 2.45x regular 44px hero -> 108px (~60% of 180px arena height!)
    ...createBaseUnitState(bx, by, 0.35),
    isElementalRaidBoss: true,
    bossElement: element,
    bossWave: scaled.wave,
    bossEnrageTier: scaled.enrageTier,
    bossTurnCount: 0,
    bossGauge: 0,
    activeBossSkill: 1,
  };

  return [withEnemyCharacterData(bossUnit)];
}

export function spawnLightEvoDungeonEnemies(dungeonWave: number): CombatUnit[] {
  const waveNum = Math.max(1, Math.min(3, Math.floor(dungeonWave)));
  const enemies: RawEnemyUnit[] = [];

  if (waveNum >= 3) {
    // Wave 3: Divine Light Boss + 2 Light Elite Guardians (Medium-to-Hard Ch.3-4 scaled challenge)
    const [bx, by] = BOSS_SLOTS[0];
    const bossMaxHP = 22500;
    enemies.push({
      unitId: `evo_light_boss_w3`,
      rarity: 'UR',
      spriteRow: 10, // Celestial Radiant Gold Hero/Archangel silhouette
      slotIndex: 0,
      nameThai: 'จ้าวแห่งแสงสวรรค์ (ผู้พิทักษ์หินอีโว)',
      element: 'Light',
      attackType: 'Ranged',
      projectileStyle: 'LightningBolt',
      accentHex: '#FACC15',
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: bossMaxHP,
      hp: bossMaxHP,
      atk: 295,
      def: 118,
      spd: 116,
      critRate: 0.22,
      critDamage: 1.8,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0,
      ultimateMultiplier: 2.0,
      hitboxRadius: 20,
      spriteDrawSize: 64,
      ...createBaseUnitState(bx, by, 0.3),
    });

    const guardNames = ['ราชองครักษ์แสงศักดิ์สิทธิ์', 'อัศวินหอกทองสุริยัน'];
    const guardRows = [29, 24];
    for (let i = 0; i < 2; i++) {
      const [gx, gy] = BOSS_SLOTS[i + 1];
      enemies.push({
        unitId: `evo_light_guard_w3_${i}`,
        rarity: 'SSR',
        spriteRow: guardRows[i],
        slotIndex: i + 1,
        nameThai: guardNames[i],
        element: 'Light',
        attackType: 'Melee',
        projectileStyle: 'None',
        accentHex: '#FDE047',
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: 5400,
        hp: 5400,
        atk: 185,
        def: 85,
        spd: 108 + i * 4,
        critRate: 0.14,
        critDamage: 1.55,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.25 * (i + 1),
        ultimateMultiplier: 1.2,
        hitboxRadius: 15,
        spriteDrawSize: 44,
        ...createBaseUnitState(gx, gy, 0.9 + i * 0.7),
      });
    }
    return enemies.map(withEnemyCharacterData);
  }

  // Waves 1 & 2: Light-Element Guardians
  const count = waveNum === 1 ? 3 : 4;
  const mobNames = [
    'ผู้พิทักษ์แสงสุริยัน',
    'อัศวินหอกสวรรค์',
    'นักเวทแสงนิรันดร์',
    'องครักษ์ปีกทองคำ',
  ];
  const mobRows = [29, 24, 19, 10];
  for (let i = 0; i < count; i++) {
    const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
    const isFrontElite = waveNum === 2 && i === 0;
    const hp = waveNum === 1 ? 3300 + i * 250 : isFrontElite ? 5600 : 4500 + i * 220;
    enemies.push({
      unitId: `evo_light_mob_${waveNum}_${i}`,
      rarity: isFrontElite ? 'SSR' : 'SR',
      spriteRow: mobRows[i % mobRows.length],
      slotIndex: i,
      nameThai: isFrontElite ? 'หัวหน้าผู้พิทักษ์แสงทอง' : mobNames[i % mobNames.length],
      element: 'Light',
      attackType: i % 2 === 1 ? 'Ranged' : 'Melee',
      projectileStyle: i % 2 === 1 ? 'LightningBolt' : 'None',
      accentHex: '#FACC15',
      isEnemy: true,
      isBoss: isFrontElite,
      facing: 'left',
      maxHP: hp,
      hp,
      atk: waveNum === 1 ? 148 + i * 8 : isFrontElite ? 205 : 178 + i * 7,
      def: waveNum === 1 ? 66 + i * 4 : isFrontElite ? 92 : 80 + i * 4,
      spd: 96 + i * 4,
      critRate: 0.12,
      critDamage: 1.5,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0.2 * i,
      ultimateMultiplier: 1.0,
      hitboxRadius: isFrontElite ? 16 : 14,
      spriteDrawSize: isFrontElite ? 50 : 44,
      ...createBaseUnitState(ex, ey, 0.7 + i * 0.9),
    });
  }
  return enemies.map(withEnemyCharacterData);
}

export function spawnGearDungeonEnemies(tier: number, dungeonWave: number): CombatUnit[] {
  const tierDef = getGearDungeonTierDef(tier);
  const waveNum = Math.max(1, Math.min(3, Math.floor(dungeonWave)));
  const enemies: RawEnemyUnit[] = [];

  const tierHpScale = [1.0, 2.45, 6.2, 14.8][tierDef.tier - 1] ?? 1.0;
  const tierAtkScale = [1.0, 1.85, 3.15, 4.9][tierDef.tier - 1] ?? 1.0;
  const tierDefScale = [1.0, 1.65, 2.55, 3.85][tierDef.tier - 1] ?? 1.0;
  const el = tierDef.bossElement;
  const elemColor = ELEMENT_INFO[el].colorHex;

  if (waveNum >= 3) {
    const [bx, by] = BOSS_SLOTS[0];
    const bossHP = Math.round(7800 * tierHpScale);
    enemies.push({
      unitId: `gear_boss_t${tierDef.tier}_w3`,
      rarity: tierDef.tier >= 3 ? 'UR' : 'SSR',
      spriteRow: tierDef.tier === 4 ? 3 : tierDef.tier === 3 ? 21 : tierDef.tier === 2 ? 14 : 13,
      slotIndex: 0,
      nameThai: `${tierDef.bossNameThai} (ระดับ ${tierDef.tier})`,
      element: el,
      attackType: tierDef.tier >= 3 ? 'Ranged' : 'Melee',
      projectileStyle: tierDef.tier >= 3 ? 'LightningBolt' : 'None',
      accentHex: elemColor,
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: bossHP,
      hp: bossHP,
      atk: Math.round(148 * tierAtkScale),
      def: Math.round(54 * tierDefScale),
      spd: 98 + tierDef.tier * 6,
      critRate: 0.16 + tierDef.tier * 0.02,
      critDamage: 1.65 + tierDef.tier * 0.05,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0,
      ultimateMultiplier: 1.85,
      hitboxRadius: 20,
      spriteDrawSize: 64,
      ...createBaseUnitState(bx, by, 0.35),
    });

    const guardNames = ['องครักษ์คลังแสง', 'ทหารเกราะโบราณ'];
    const guardRows = [25, 29];
    for (let i = 0; i < 2; i++) {
      const [gx, gy] = BOSS_SLOTS[i + 1];
      const gHp = Math.round(2400 * tierHpScale);
      enemies.push({
        unitId: `gear_guard_t${tierDef.tier}_w3_${i}`,
        rarity: 'SR',
        spriteRow: guardRows[i],
        slotIndex: i + 1,
        nameThai: guardNames[i],
        element: el,
        attackType: 'Melee',
        projectileStyle: 'None',
        accentHex: elemColor,
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: gHp,
        hp: gHp,
        atk: Math.round(98 * tierAtkScale),
        def: Math.round(40 * tierDefScale),
        spd: 94 + i * 4,
        critRate: 0.12,
        critDamage: 1.5,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.25 * (i + 1),
        ultimateMultiplier: 1.1,
        hitboxRadius: 15,
        spriteDrawSize: 44,
        ...createBaseUnitState(gx, gy, 0.9 + i * 0.7),
      });
    }
    return enemies.map(withEnemyCharacterData);
  }

  // Waves 1 & 2: Armory Sentinels
  const count = waveNum === 1 ? 3 : 4;
  const mobNames = ['ทหารศาสตราโบราณ', 'นักเวทคลังแสง', 'ผู้พิทักษ์ประตูเหล็ก', 'อัศวินเกราะศิลา'];
  const mobRows = [25, 19, 24, 29];
  for (let i = 0; i < count; i++) {
    const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
    const isFrontElite = waveNum === 2 && i === 0;
    const baseHp = waveNum === 1 ? 1450 + i * 140 : isFrontElite ? 2750 : 2050 + i * 160;
    const hp = Math.round(baseHp * tierHpScale);
    enemies.push({
      unitId: `gear_mob_t${tierDef.tier}_w${waveNum}_${i}`,
      rarity: isFrontElite ? 'SSR' : 'SR',
      spriteRow: mobRows[i % mobRows.length],
      slotIndex: i,
      nameThai: isFrontElite ? `หัวหน้าคลังแสง (ระดับ ${tierDef.tier})` : mobNames[i % mobNames.length],
      element: el,
      attackType: i % 2 === 1 ? 'Ranged' : 'Melee',
      projectileStyle: i % 2 === 1 ? 'Fireball' : 'None',
      accentHex: elemColor,
      isEnemy: true,
      isBoss: isFrontElite,
      facing: 'left',
      maxHP: hp,
      hp,
      atk: Math.round((waveNum === 1 ? 88 + i * 5 : isFrontElite ? 122 : 102 + i * 5) * tierAtkScale),
      def: Math.round((waveNum === 1 ? 34 + i * 2 : isFrontElite ? 48 : 40 + i * 2) * tierDefScale),
      spd: 90 + i * 4,
      critRate: 0.1,
      critDamage: 1.5,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0.2 * i,
      ultimateMultiplier: 1.0,
      hitboxRadius: isFrontElite ? 16 : 14,
      spriteDrawSize: isFrontElite ? 50 : 44,
      ...createBaseUnitState(ex, ey, 0.7 + i * 0.9),
    });
  }
  return enemies.map(withEnemyCharacterData);
}

const WORLD_BOSS_BASE_ATK = 1980; // ~4.5x threat level vs old 440, plus +25% ATK Enrage stack every 15s

export function spawnWorldBossEnemies(
  globalCurrentHp: number,
  globalMaxHp: number
): CombatUnit[] {
  const safeMaxHp = Math.max(1, Math.floor(globalMaxHp || WORLD_BOSS_CONFIG.defaultMaxHp));
  const safeCurHp = Math.max(1, Math.min(safeMaxHp, Math.floor(globalCurrentHp || safeMaxHp)));
  return [
    withEnemyCharacterData({
      unitId: 'world_boss_colossus',
      rarity: 'SECRET',
      spriteRow: 3,
      slotIndex: 0,
      nameThai: WORLD_BOSS_CONFIG.nameThai,
      element: 'Dark',
      attackType: 'Ranged',
      projectileStyle: 'EnergyOrb',
      accentHex: '#C026D3',
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: safeMaxHp,
      hp: safeCurHp,
      atk: WORLD_BOSS_BASE_ATK,
      def: 175,
      spd: 112,
      critRate: 0.24,
      critDamage: 1.85,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0.16,
      energy: 0,
      attackTimer: 0.35,
      ultimateMultiplier: 3.5,
      hitboxRadius: 36,
      spriteDrawSize: Math.round(44 * WORLD_BOSS_CONFIG.spriteScale),
      ...createBaseUnitState(274, 112, 0.2),
      isElementalRaidBoss: true,
      isWorldBoss: true,
      bossElement: 'Dark',
      bossWave: 1,
      bossEnrageTier: 0,
      bossTurnCount: 0,
      bossGauge: 35,
      activeBossSkill: 1,
    }),
  ];
}

export function spawnBossRaidEnemies(
  bossRaidId: BossRaidId = 'Dragon',
  difficulty: DifficultyTier = 'Normal'
): CombatUnit[] {
  const bossDef = getBossRaidDefinition(bossRaidId);
  const charData = getCharacterData(bossDef.characterId);
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const baseStats = charData?.stats ?? {
    hp: 10500,
    atk: 420,
    def: 130,
    spd: 104,
    critRate: 0.18,
    critDmg: 1.7,
  };
  const maxHP = Math.round(baseStats.hp * diffCfg.hpMult);
  const atk = Math.round(baseStats.atk * diffCfg.atkMult);
  const def = Math.round(baseStats.def * diffCfg.defMult);
  const spd = Math.round(baseStats.spd + diffCfg.spdBonus);
  const bx = 272;
  const by = 122;

  const bossUnit: RawEnemyUnit = {
    unitId: `boss_raid_${bossRaidId}_${difficulty}`,
    rarity: charData?.rarity ?? 'UR',
    spriteRow: bossDef.spriteRow,
    slotIndex: 0,
    nameThai: `${bossDef.nameThai} (${diffCfg.shortThai})`,
    element: bossDef.element,
    attackType: bossDef.attackType,
    projectileStyle: bossDef.projectileStyle,
    accentHex: bossDef.accentHex,
    isEnemy: true,
    isBoss: true,
    facing: 'left',
    maxHP,
    hp: maxHP,
    atk,
    def,
    spd,
    critRate: baseStats.critRate,
    critDamage: baseStats.critDmg,
    ultDmgBonus: 0,
    energyRegenMult: 1,
    defIgnore: 0.12,
    energy: 0,
    attackTimer: 0,
    ultimateMultiplier: charData?.skills.ultimate.multiplier ?? 2.35,
    ultimateNameThai: charData?.skills.ultimate.nameThai ?? bossDef.titleThai,
    hitboxRadius: 30,
    spriteDrawSize: Math.round(44 * 2.1),
    ...createBaseUnitState(bx, by, 0.25),
    bossElement: bossDef.element,
    bossMechanics: bossDef.mechanics,
    characterData: charData
      ? {
          ...charData,
          stats: { ...baseStats, hp: maxHP, atk, def, spd },
          bossMechanics: bossDef.mechanics,
        }
      : undefined,
  };

  return [withEnemyCharacterData(bossUnit)];
}

export function spawnElementDungeonEnemies(
  element: ElementType = 'Fire',
  dungeonWave = 1,
  difficulty: DifficultyTier = 'Normal'
): CombatUnit[] {
  const def = getElementDungeonDefinition(element);
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const waveNum = Math.max(1, Math.min(3, Math.floor(dungeonWave)));
  const elIdxMap: Record<ElementType, number> = { Fire: 0, Water: 1, Wind: 2, Light: 3, Dark: 4 };
  const tierIndexMult = 1 + (elIdxMap[element] ?? 0) * 0.12;
  const hpMult = diffCfg.hpMult * tierIndexMult;
  const atkMult = diffCfg.atkMult * (1 + (elIdxMap[element] ?? 0) * 0.08);
  const defMult = diffCfg.defMult;
  const matchingTemplates = ENEMY_TEMPLATES.filter((t) => t.element === element);
  const pickTpl = (idx: number) =>
    matchingTemplates.length > 0
      ? matchingTemplates[idx % matchingTemplates.length]
      : ENEMY_TEMPLATES[idx % ENEMY_TEMPLATES.length];

  const enemies: RawEnemyUnit[] = [];

  if (waveNum >= 3) {
    const [bx, by] = BOSS_SLOTS[0];
    const bossHP = Math.round(8200 * hpMult);
    enemies.push({
      unitId: `el_dungeon_boss_${element}_${difficulty}`,
      rarity: 'UR',
      spriteRow: def.bossSpriteRow,
      slotIndex: 0,
      nameThai: def.bossNameThai,
      element,
      attackType: def.bossAttackType,
      projectileStyle: def.bossProjectileStyle,
      accentHex: def.accentHex,
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: bossHP,
      hp: bossHP,
      atk: Math.round(315 * atkMult),
      def: Math.round(92 * defMult),
      spd: 98 + diffCfg.spdBonus,
      critRate: 0.18,
      critDamage: 1.7,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0.1,
      energy: 0,
      attackTimer: 0,
      ultimateMultiplier: 2.15,
      hitboxRadius: 24,
      spriteDrawSize: 78,
      ...createBaseUnitState(bx, by, 0.3),
      bossElement: element,
      bossMechanics: def.bossMechanics,
    });

    for (let i = 0; i < 2; i++) {
      const tpl = pickTpl(i);
      const [gx, gy] = BOSS_SLOTS[i + 1];
      const guardHp = Math.round(2450 * hpMult);
      enemies.push({
        unitId: `el_dungeon_guard_${element}_${i}`,
        rarity: 'SR',
        spriteRow: tpl.spriteRow,
        slotIndex: i + 1,
        nameThai: tpl.nameThai,
        element,
        attackType: tpl.attackType,
        projectileStyle: tpl.projectileStyle,
        accentHex: def.accentHex,
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: guardHp,
        hp: guardHp,
        atk: Math.round(145 * atkMult),
        def: Math.round(48 * defMult),
        spd: 92 + i * 4 + Math.floor(diffCfg.spdBonus * 0.5),
        critRate: 0.12,
        critDamage: 1.5,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.2 * i,
        ultimateMultiplier: 1.1,
        hitboxRadius: 14,
        spriteDrawSize: 44,
        ...createBaseUnitState(gx, gy, 0.8 + i * 0.6),
      });
    }
    return enemies.map(withEnemyCharacterData);
  }

  const count = waveNum === 1 ? 3 : 4;
  for (let i = 0; i < count; i++) {
    const tpl = pickTpl(i);
    const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
    const isElite = waveNum === 2 && i === 0;
    const hp = Math.round((isElite ? 2800 : 1750 + i * 160) * hpMult);
    enemies.push({
      unitId: `el_dungeon_${element}_w${waveNum}_${i}`,
      rarity: isElite ? 'SSR' : 'SR',
      spriteRow: isElite ? def.bossSpriteRow : tpl.spriteRow,
      slotIndex: i,
      nameThai: isElite ? `ผู้พิทักษ์${ELEMENT_INFO[element].nameThai}` : tpl.nameThai,
      element,
      attackType: tpl.attackType,
      projectileStyle: tpl.projectileStyle,
      accentHex: def.accentHex,
      isEnemy: true,
      isBoss: isElite,
      facing: 'left',
      maxHP: hp,
      hp,
      atk: Math.round((isElite ? 185 : 132 + i * 8) * atkMult),
      def: Math.round((isElite ? 62 : 42 + i * 3) * defMult),
      spd: 88 + i * 3 + Math.floor(diffCfg.spdBonus * 0.5),
      critRate: isElite ? 0.15 : 0.1,
      critDamage: 1.5,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0.2 * i,
      ultimateMultiplier: isElite ? 1.35 : 1.0,
      hitboxRadius: isElite ? 16 : 14,
      spriteDrawSize: isElite ? 52 : 44,
      ...createBaseUnitState(ex, ey, 0.7 + i * 0.9),
    });
  }
  return enemies.map(withEnemyCharacterData);
}

export function spawnWaveEnemies(
  wave: number,
  mode: GameMode,
  raidElement: ElementType = 'Fire',
  _raidDifficulty: RaidDifficulty = 'Normal',
  gearDungeonTier = 1,
  worldBossHp?: { currentHp: number; maxHp: number },
  pveOptions?: {
    difficultyTier?: DifficultyTier;
    bossRaidId?: BossRaidId;
    elementDungeonElement?: ElementType;
  }
): CombatUnit[] {
  if (mode === 'WorldBoss') {
    return spawnWorldBossEnemies(
      worldBossHp?.currentHp ?? WORLD_BOSS_CONFIG.defaultMaxHp,
      worldBossHp?.maxHp ?? WORLD_BOSS_CONFIG.defaultMaxHp
    );
  }
  if (mode === 'BossRaid') {
    return spawnBossRaidEnemies(
      pveOptions?.bossRaidId ?? 'Dragon',
      pveOptions?.difficultyTier ?? 'Normal'
    );
  }
  if (mode === 'ElementDungeon') {
    return spawnElementDungeonEnemies(
      pveOptions?.elementDungeonElement ?? raidElement,
      wave,
      pveOptions?.difficultyTier ?? 'Normal'
    );
  }
  if (mode === 'ElementalRaid') {
    return spawnElementalRaidEnemies(raidElement, wave);
  }
  if (mode === 'LightEvoDungeon') {
    return spawnLightEvoDungeonEnemies(wave);
  }
  if (mode === 'GearDungeon') {
    return spawnGearDungeonEnemies(gearDungeonTier, wave);
  }
  const isBossWave = wave % 5 === 0;
  const w = Math.max(1, wave);
  const modeEnemyScale = GAME_MODES[mode].enemyScale;
  // Smooth 3-tier Infinite/Wave scaling:
  // Waves 1-20: +10% HP / +8% ATK per wave
  // Waves 21-50: +14% HP / +10% ATK per wave
  // Waves 51+: +18% HP / +13% ATK per wave
  const hpBase = 0.65;
  const atkBase = 0.65;
  const hpAt20 = hpBase * Math.pow(1.1, 19);
  const atkAt20 = atkBase * Math.pow(1.08, 19);
  const hpAt50 = hpAt20 * Math.pow(1.14, 30);
  const atkAt50 = atkAt20 * Math.pow(1.1, 30);

  const rawHpScale =
    w <= 20
      ? hpBase * Math.pow(1.1, w - 1)
      : w <= 50
        ? hpAt20 * Math.pow(1.14, w - 20)
        : hpAt50 * Math.pow(1.18, w - 50);

  const rawAtkScale =
    w <= 20
      ? atkBase * Math.pow(1.08, w - 1)
      : w <= 50
        ? atkAt20 * Math.pow(1.1, w - 20)
        : atkAt50 * Math.pow(1.13, w - 50);

  const hpScale = rawHpScale * modeEnemyScale;
  const atkScale = rawAtkScale * modeEnemyScale;
  const defScale = atkScale;
  const bossHpMult = wave >= 10 ? (wave % 10 === 0 ? 1.65 : 1.35) : 1.1;
  const bossAtkMult = wave >= 10 ? (wave % 10 === 0 ? 1.4 : 1.25) : 1.08;
  const bossDefMult = wave >= 10 ? 1.3 : 1.05;
  const enemies: RawEnemyUnit[] = [];

  if (isBossWave) {
    const towerBossDef =
      mode === 'InfiniteTower'
        ? BOSS_RAID_LIST[Math.max(0, Math.floor(wave / 5) - 1) % BOSS_RAID_LIST.length]
        : null;
    const boss = BOSS_TEMPLATES[(Math.floor(wave / 5) - 1) % BOSS_TEMPLATES.length];
    const [bx, by] = BOSS_SLOTS[0];
    const bossMaxHP = Math.floor(1450 * hpScale * bossHpMult);
    enemies.push({
      unitId: `boss_${wave}`,
      rarity: towerBossDef ? 'UR' : 'SSR',
      spriteRow: towerBossDef ? towerBossDef.spriteRow : boss.spriteRow,
      slotIndex: 0,
      nameThai: towerBossDef ? `ผู้พิทักษ์ชั้น ${wave}: ${towerBossDef.nameThai}` : boss.nameThai,
      element: towerBossDef ? towerBossDef.element : boss.element,
      attackType: towerBossDef ? towerBossDef.attackType : boss.attackType,
      projectileStyle: towerBossDef ? towerBossDef.projectileStyle : boss.projectileStyle,
      accentHex: towerBossDef ? towerBossDef.accentHex : boss.accentHex,
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: bossMaxHP,
      hp: bossMaxHP,
      atk: Math.floor(98 * atkScale * bossAtkMult),
      def: Math.floor(42 * defScale * bossDefMult),
      spd: wave >= 10 ? Math.min(118, 88 + Math.floor((wave - 9) * 1.5)) : 88,
      critRate: wave >= 10 ? 0.2 : 0.15,
      critDamage: wave >= 10 ? 1.75 : 1.6,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0,
      ultimateMultiplier: 1.8,
      hitboxRadius: 18,
      spriteDrawSize: towerBossDef ? 74 : 58,
      ...createBaseUnitState(bx, by, 0.3),
      bossMechanics: towerBossDef ? towerBossDef.mechanics : undefined,
    });

    for (let i = 0; i < 2; i++) {
      const tpl = ENEMY_TEMPLATES[(wave + i) % ENEMY_TEMPLATES.length];
      const [gx, gy] = BOSS_SLOTS[i + 1];
      const minionMaxHP = Math.floor(380 * hpScale);
      enemies.push({
        unitId: `minion_${wave}_${i}`,
        rarity: 'R',
        spriteRow: tpl.spriteRow,
        slotIndex: i + 1,
        nameThai: tpl.nameThai,
        element: tpl.element,
        attackType: tpl.attackType,
        projectileStyle: tpl.projectileStyle,
        accentHex: tpl.accentHex,
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: minionMaxHP,
        hp: minionMaxHP,
        atk: Math.floor(48 * atkScale),
        def: Math.floor(20 * defScale),
        spd: 82 + i * 4,
        critRate: 0.08,
        critDamage: 1.4,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.25 * (i + 1),
        ultimateMultiplier: 1.0,
        hitboxRadius: 14,
        spriteDrawSize: 42,
        ...createBaseUnitState(gx, gy, 1.1 + i * 0.85),
      });
    }
  } else {
    const count = wave <= 2 ? 2 : wave <= 6 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const tpl = ENEMY_TEMPLATES[(wave * 2 + i) % ENEMY_TEMPLATES.length];
      const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
      const mobMaxHP = Math.floor(340 * hpScale);
      enemies.push({
        unitId: `enemy_${wave}_${i}`,
        rarity: 'R',
        spriteRow: tpl.spriteRow,
        slotIndex: i,
        nameThai: tpl.nameThai,
        element: tpl.element,
        attackType: tpl.attackType,
        projectileStyle: tpl.projectileStyle,
        accentHex: tpl.accentHex,
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: mobMaxHP,
        hp: mobMaxHP,
        atk: Math.floor(44 * atkScale),
        def: Math.floor(18 * defScale),
        spd: 78 + ((i * 5) % 14),
        critRate: wave >= 10 ? 0.12 : 0.08,
        critDamage: 1.45,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.22 * i,
        ultimateMultiplier: 1.0,
        hitboxRadius: 14,
        spriteDrawSize: 42,
        ...createBaseUnitState(ex, ey, 0.7 + i * 1.05),
      });
    }
  }
  return enemies.map(withEnemyCharacterData);
}

export function spawnStoryStageEnemies(
  chapter: number,
  stage: number,
  difficulty: DifficultyTier = 'Normal'
): CombatUnit[] {
  const chDef = getStoryChapter(chapter);
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const stageIdx = getStoryStageIndex(chapter, stage); // 1..60
  const isChapterBoss = stage === STORY_STAGES_PER_CHAPTER;
  const isMiniBoss = !isChapterBoss && (stage === 3 || stage === 5);

  // Smooth early story scaling for Ch.1-4 (-25% stats), tactical Ch.5-6, and endgame Ch.7-10 (37..60)
  const earlyChapterRelief = chapter <= 4 ? 0.75 : 1.0;
  const hpAt9 = 0.58 + 8 * 0.14; // 1.70
  const hpAt36 = hpAt9 * Math.pow(1.16, 27);
  const rawHpScale =
    stageIdx < 10
      ? 0.58 + (Math.max(1, stageIdx) - 1) * 0.14
      : stageIdx <= 36
        ? hpAt9 * Math.pow(1.16, stageIdx - 9)
        : hpAt36 * Math.pow(1.1, stageIdx - 36);

  const atkAt9 = 0.58 + 8 * 0.11; // 1.46
  const atkAt36 = atkAt9 * Math.pow(1.105, 27);
  const rawAtkScale =
    stageIdx < 10
      ? 0.58 + (Math.max(1, stageIdx) - 1) * 0.11
      : stageIdx <= 36
        ? atkAt9 * Math.pow(1.105, stageIdx - 9)
        : atkAt36 * Math.pow(1.07, stageIdx - 36);

  const hpScale = rawHpScale * GAME_MODES.Campaign.enemyScale * earlyChapterRelief * diffCfg.hpMult;
  const atkScale = rawAtkScale * GAME_MODES.Campaign.enemyScale * earlyChapterRelief * diffCfg.atkMult;
  const defScale = atkScale * (diffCfg.defMult / Math.max(1, diffCfg.atkMult));
  const enemies: RawEnemyUnit[] = [];

  // Prefer chapter-themed elemental enemies for strong visual identity
  const matchingTemplates = ENEMY_TEMPLATES.filter((t) => t.element === chDef.element);
  const pickMobTemplate = (idx: number) =>
    idx % 2 === 0 && matchingTemplates.length > 0
      ? matchingTemplates[idx % matchingTemplates.length]
      : ENEMY_TEMPLATES[(stageIdx * 2 + idx) % ENEMY_TEMPLATES.length];

  if (isChapterBoss) {
    const [bx, by] = BOSS_SLOTS[0];
    const bossHpMult = 1.45 + (chapter - 1) * 0.14;
    const bossAtkMult = 1.25 + (chapter - 1) * 0.08;
    const bossDefMult = 1.15 + (chapter - 1) * 0.08;
    const bossMaxHP = Math.floor(1520 * hpScale * bossHpMult);
    const chapterMechanic = getBossMechanicForChapter(chapter);
    enemies.push({
      unitId: `story_boss_${chapter}_${stage}_${difficulty}`,
      rarity: chapter >= 4 || difficulty !== 'Normal' ? 'UR' : 'SSR',
      spriteRow: chDef.bossSpriteRow,
      slotIndex: 0,
      nameThai:
        difficulty === 'Normal'
          ? chDef.bossNameThai
          : `${chDef.bossNameThai} (${diffCfg.shortThai})`,
      element: chDef.element,
      attackType: chDef.bossAttackType,
      projectileStyle: chDef.bossProjectileStyle,
      accentHex: chDef.bossAccentHex,
      isEnemy: true,
      isBoss: true,
      facing: 'left',
      maxHP: bossMaxHP,
      hp: bossMaxHP,
      atk: Math.floor(96 * atkScale * bossAtkMult),
      def: Math.floor(40 * defScale * bossDefMult),
      spd: Math.min(132, 86 + chapter * 5 + diffCfg.spdBonus),
      critRate: 0.14 + chapter * 0.02,
      critDamage: 1.65 + chapter * 0.05,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: difficulty === 'Nightmare' ? 0.1 : 0,
      energy: 0,
      attackTimer: 0,
      ultimateMultiplier: 1.85,
      hitboxRadius: 19,
      spriteDrawSize: 64,
      ...createBaseUnitState(bx, by, 0.3),
      bossMechanics: [chapterMechanic],
    });

    for (let i = 0; i < 2; i++) {
      const tpl = pickMobTemplate(i);
      const [gx, gy] = BOSS_SLOTS[i + 1];
      const guardMaxHP = Math.floor(420 * hpScale);
      enemies.push({
        unitId: `story_guard_${chapter}_${stage}_${i}`,
        rarity: 'SR',
        spriteRow: tpl.spriteRow,
        slotIndex: i + 1,
        nameThai: tpl.nameThai,
        element: chDef.element,
        attackType: tpl.attackType,
        projectileStyle: tpl.projectileStyle,
        accentHex: chDef.bossAccentHex,
        isEnemy: true,
        isBoss: false,
        facing: 'left',
        maxHP: guardMaxHP,
        hp: guardMaxHP,
        atk: Math.floor(48 * atkScale),
        def: Math.floor(20 * defScale),
        spd: 82 + i * 5 + Math.floor(diffCfg.spdBonus * 0.5),
        critRate: 0.1,
        critDamage: 1.45,
        ultDmgBonus: 0,
        energyRegenMult: 1,
        defIgnore: 0,
        energy: 0,
        attackTimer: 0.25 * (i + 1),
        ultimateMultiplier: 1.0,
        hitboxRadius: 14,
        spriteDrawSize: 42,
        ...createBaseUnitState(gx, gy, 1.1 + i * 0.85),
      });
    }
    return enemies.map(withEnemyCharacterData);
  }

  const mobCount = stageIdx <= 2 ? 2 : stageIdx <= 8 ? 3 : 4;
  for (let i = 0; i < mobCount; i++) {
    const isEliteSlot = isMiniBoss && i === 0;
    const tpl = pickMobTemplate(i);
    const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
    const mobMaxHP = Math.floor((isEliteSlot ? 640 : 330) * hpScale);
    enemies.push({
      unitId: `story_mob_${chapter}_${stage}_${i}`,
      rarity: isEliteSlot ? 'SR' : 'R',
      spriteRow: isEliteSlot ? chDef.bossSpriteRow : tpl.spriteRow,
      slotIndex: i,
      nameThai: isEliteSlot ? `หัวหน้า${tpl.nameThai}` : tpl.nameThai,
      element: i === 0 ? chDef.element : tpl.element,
      attackType: tpl.attackType,
      projectileStyle: tpl.projectileStyle,
      accentHex: isEliteSlot ? chDef.bossAccentHex : tpl.accentHex,
      isEnemy: true,
      isBoss: isEliteSlot,
      facing: 'left',
      maxHP: mobMaxHP,
      hp: mobMaxHP,
      atk: Math.floor((isEliteSlot ? 62 : 43) * atkScale),
      def: Math.floor((isEliteSlot ? 26 : 17) * defScale),
      spd: 78 + ((i * 5) % 14) + (isEliteSlot ? 6 : 0) + Math.floor(diffCfg.spdBonus * 0.5),
      critRate: isEliteSlot ? 0.14 : 0.08,
      critDamage: isEliteSlot ? 1.55 : 1.4,
      ultDmgBonus: 0,
      energyRegenMult: 1,
      defIgnore: 0,
      energy: 0,
      attackTimer: 0.2 * i,
      ultimateMultiplier: isEliteSlot ? 1.35 : 1.0,
      hitboxRadius: isEliteSlot ? 16 : 14,
      spriteDrawSize: isEliteSlot ? 50 : 42,
      ...createBaseUnitState(ex, ey, 0.7 + i * 1.05),
    });
  }

  return enemies.map(withEnemyCharacterData);
}

export function createCombatWorld(
  profile: PlayerProfile,
  wave: number,
  mode: GameMode,
  raidElement: ElementType,
  raidDifficulty: RaidDifficulty = 'Normal',
  storyChapter = 1,
  storyStage = 1,
  gearDungeonTier = 1,
  worldBossHp?: { currentHp: number; maxHp: number },
  pveOptions?: {
    difficultyTier?: DifficultyTier;
    bossRaidId?: BossRaidId;
    elementDungeonElement?: ElementType;
  }
): CombatWorldState {
  const stageTrialHeroIds =
    mode === 'Campaign' && storyChapter === 1 && storyStage === 1 && !profile.ownedHeroes.lunaria
      ? ['lunaria']
      : [];
  const heroes = buildHeroCombatUnits(profile, { trialHeroIds: stageTrialHeroIds });
  const initialStats: Record<string, HeroBattleStats> = {};
  for (const h of heroes) {
    if (h.heroId) {
      initialStats[h.heroId] = {
        heroId: h.heroId,
        damageDealt: 0,
        damageTaken: 0,
        healingDone: 0,
      };
    }
  }
  const difficultyTier: DifficultyTier = pveOptions?.difficultyTier ?? 'Normal';
  const bossRaidId = pveOptions?.bossRaidId ?? null;
  const elementDungeonElement = pveOptions?.elementDungeonElement ?? raidElement;
  const towerModifiers = mode === 'InfiniteTower' ? getTowerFloorConfig(wave).modifiers : [];

  const wbMaxHp = Math.max(1, Math.floor(worldBossHp?.maxHp ?? WORLD_BOSS_CONFIG.defaultMaxHp));
  const wbCurHp = Math.max(1, Math.min(wbMaxHp, Math.floor(worldBossHp?.currentHp ?? wbMaxHp)));
  const world: CombatWorldState = {
    heroes,
    enemies:
      mode === 'WorldBoss'
        ? spawnWorldBossEnemies(wbCurHp, wbMaxHp)
        : mode === 'Campaign'
          ? spawnStoryStageEnemies(storyChapter, storyStage, difficultyTier)
          : spawnWaveEnemies(
              wave,
              mode,
              raidElement,
              raidDifficulty,
              gearDungeonTier,
              worldBossHp,
              pveOptions
            ),
    afterimages: [],
    projectiles: [],
    massiveUlts: [],
    bossSkillVfx: [],
    lootOrbs: [],
    smokeSparks: [],
    slashes: [],
    impacts: [],
    popups: [],
    nextVfxId: 1,
    waveResolveTimer: 0,
    pendingWaveOutcome: 'NONE',
    screenShakeTimer: 0,
    screenShakeIntensity: 0,
    ultDimTimer: 0,
    ultDimDuration: ULTIMATE_DIM_TOTAL_SEC,
    ultCasterUnitId: null,
    ultWhiteFlashTimer: 0,
    waveElapsed: 0,
    stageRunTimer: 0,
    stageRunDuration: 0,
    battleStats: initialStats,
    questDamageBuffer: 0,
    mode,
    worldBossTimeLeft: mode === 'WorldBoss' ? WORLD_BOSS_CONFIG.raidDurationSec : 0,
    worldBossDamageDealt: 0,
    worldBossInitialHp: mode === 'WorldBoss' ? wbCurHp : 0,
    worldBossMaxHp: mode === 'WorldBoss' ? wbMaxHp : 0,
    worldBossCompleted: false,
    turnPhase: 'IDLE',
    turnPhaseTimer: 0,
    activeTurnUnitId: null,
    activeActionIsQueuedSkill: false,
    skillQueue: [],
    turnOrderPreview: [],
    formation: normalizeFormationId(profile.settings?.formation ?? DEFAULT_FORMATION),
    difficultyTier,
    bossRaidId,
    elementDungeonElement,
    towerModifiers,
    heroDeathsThisBattle: 0,
    heroTurnActionsCount: 0,
    pendingBossWarning: null,
  };
  triggerBattleStartPassives(world);
  triggerPartyStageRun(world, 0.92);
  return world;
}

/**
 * Triggers the synchronized Stage / Wave Transition Run animation across all alive party members
 * while the battlefield background scrolls and incoming enemies enter from the right.
 */
export function triggerPartyStageRun(world: CombatWorldState, durationSec = 0.92): void {
  const safeDur = Math.max(0.25, durationSec);
  world.stageRunDuration = safeDur;
  world.stageRunTimer = safeDur;
  world.waveElapsed = 0;
  for (const h of world.heroes) {
    if (h.hp <= 0) continue;
    h.x = h.homeX;
    h.y = h.homeY;
    h.rangedRecoilX = 0;
    h.hitJitterX = 0;
    h.pendingAction = null;
    h.isUltimateStrike = false;
    h.state = 'STAGE_RUN';
    h.stateDuration = safeDur;
    h.stateTimer = safeDur;
    h.busyElapsed = 0;
    h.smokeEmitTimer = 0.04;
  }
}

function ensureHeroBattleStats(world: CombatWorldState, heroId: string): HeroBattleStats {
  if (!world.battleStats[heroId]) {
    world.battleStats[heroId] = {
      heroId,
      damageDealt: 0,
      damageTaken: 0,
      healingDone: 0,
    };
  }
  return world.battleStats[heroId];
}

export function resetBattleStats(world: CombatWorldState) {
  const next: Record<string, HeroBattleStats> = {};
  for (const h of world.heroes) {
    if (h.heroId) {
      next[h.heroId] = {
        heroId: h.heroId,
        damageDealt: 0,
        damageTaken: 0,
        healingDone: 0,
      };
    }
  }
  world.battleStats = next;
}

function findUnitById(world: CombatWorldState, unitId: string): CombatUnit | undefined {
  return (
    world.heroes.find((u) => u.unitId === unitId) ??
    world.enemies.find((u) => u.unitId === unitId)
  );
}

// ==================== PHASE 1 RPG STATUS, PASSIVE & TURN LIFECYCLE HELPERS ====================

function applyRpgStatusEffects(
  world: CombatWorldState,
  source: CombatUnit,
  primaryTarget: CombatUnit | null,
  effects: StatusEffectApplication[] | undefined,
  allowPassiveTrigger = true
): number {
  if (!effects || effects.length === 0) return 0;
  const allies = (source.isEnemy ? world.enemies : world.heroes).filter((u) => u.hp > 0);
  const enemies = (source.isEnemy ? world.heroes : world.enemies).filter((u) => u.hp > 0);
  let appliedCount = 0;

  for (const eff of effects) {
    const scope = eff.applyTo ?? 'TARGET';
    let recipients: CombatUnit[] = [];
    if (scope === 'SELF') {
      if (source.hp > 0) recipients = [source];
    } else if (scope === 'ALL_ALLIES') {
      recipients = allies;
    } else if (scope === 'LOWEST_ALLY') {
      if (allies.length > 0) {
        const lowest = allies.reduce((best, cur) =>
          cur.hp / Math.max(1, cur.maxHP) < best.hp / Math.max(1, best.maxHP) ? cur : best
        );
        recipients = [lowest];
      }
    } else if (scope === 'ALL_ENEMIES') {
      recipients = enemies;
    } else if (primaryTarget && primaryTarget.hp > 0) {
      recipients = [primaryTarget];
    }

    let debuffAppliedInEffect = false;
    for (const recipient of recipients) {
      const prevSpd = eff.type === 'SPD_UP' ? getEffectiveTurnSpeed(recipient) : 0;
      const res = StatusEffectManager.applyStatus(recipient, eff, source);
      if (res.applied) {
        appliedCount += 1;
        if (StatusEffectManager.isDebuff(eff.type) && recipient.isEnemy !== source.isEnemy) {
          debuffAppliedInEffect = true;
        }
        if (eff.type === 'SPD_UP' && prevSpd > 0) {
          TurnManager.rescaleActionValueForSpeed(recipient, prevSpd);
        }
        if (eff.type === 'SHIELD' && !source.isEnemy && source.heroId && res.instance) {
          ensureHeroBattleStats(world, source.heroId).healingDone += Math.floor(res.instance.value);
        }
      }
    }

    // Partner Debuff Energy Synergy (e.g., Lunaria inflicts debuff -> Kaelth gains +10 Energy)
    if (debuffAppliedInEffect && !source.isEnemy) {
      const partnerSyn = source.characterData?.skills.passive.partnerSynergy;
      if (partnerSyn && partnerSyn.energyOnDebuff > 0) {
        const partner = world.heroes.find(
          (u) => u.hp > 0 && u.heroId === partnerSyn.partnerHeroId
        );
        if (partner) {
          partner.energy = Math.min(100, partner.energy + partnerSyn.energyOnDebuff);
          spawnDamagePopup(
            world,
            partner.x,
            partner.y - 16,
            partnerSyn.energyOnDebuff,
            false,
            `+${partnerSyn.energyOnDebuff} EN (พันธะ)`,
            true,
            null
          );
        }
      }
    }
  }

  if (appliedCount > 0) {
    refreshTurnOrderPreview(world);
    if (allowPassiveTrigger) {
      triggerPassiveHook(world, source, 'onStatusApplied', primaryTarget ?? undefined);
    }
  }
  return appliedCount;
}

function triggerPassiveHook(
  world: CombatWorldState,
  unit: CombatUnit,
  hook: PassiveTriggerHook,
  target?: CombatUnit
): void {
  if (unit.hp <= 0) return;
  const passive = unit.characterData?.skills.passive;
  if (!passive || passive.trigger !== hook) return;

  if (passive.statusEffects && passive.statusEffects.length > 0) {
    applyRpgStatusEffects(world, unit, target ?? null, passive.statusEffects, false);
  }
  if (passive.energyBonus && !unit.isEnemy) {
    unit.energy = Math.min(100, unit.energy + Math.round(passive.energyBonus * unit.energyRegenMult));
  }
  if (passive.healPct && passive.healPct > 0) {
    const antiHealMult = unit.antiHealTimer > 0 ? 0.5 : 1.0;
    const healAmt = Math.max(
      1,
      Math.floor(unit.maxHP * passive.healPct * antiHealMult * (1 + (unit.healShieldPct ?? 0)))
    );
    unit.hp = Math.min(unit.maxHP, unit.hp + healAmt);
    if (!unit.isEnemy && unit.heroId) {
      ensureHeroBattleStats(world, unit.heroId).healingDone += healAmt;
    }
  }
  if (passive.cleanseDebuffCount && passive.cleanseDebuffCount > 0) {
    const allies = (unit.isEnemy ? world.enemies : world.heroes).filter((u) => u.hp > 0);
    let cleansed = 0;
    for (const ally of allies) {
      const removed = StatusEffectManager.cleanseDebuffs(ally, passive.cleanseDebuffCount);
      cleansed += removed.length;
    }
    if (cleansed > 0) {
      spawnDamagePopup(world, unit.x, unit.y - 12, cleansed, false, 'ล้างดีบัฟ', true, null);
    }
  }
}

export function refreshTurnOrderPreview(world: CombatWorldState): void {
  world.turnOrderPreview = TurnManager.predictTurnOrder(
    [...world.heroes, ...world.enemies],
    8,
    world.activeTurnUnitId
  );
}

export function triggerBattleStartPassives(world: CombatWorldState): void {
  // Direct Partner Synergy Passives (e.g., Lunaria + Kaelth: Fated Resonance +15% ATK & +10% Crit Rate)
  for (const h of world.heroes) {
    if (h.hp <= 0 || h.partnerSynergyApplied) continue;
    const partnerSyn = h.characterData?.skills.passive.partnerSynergy;
    if (!partnerSyn) continue;
    const partner = world.heroes.find(
      (ally) => ally.hp > 0 && ally.heroId === partnerSyn.partnerHeroId
    );
    if (partner) {
      h.partnerSynergyApplied = true;
      h.atk = Math.round(h.atk * (1 + partnerSyn.atkBonusPct));
      h.critRate = Math.min(0.98, h.critRate + partnerSyn.critRateBonus);
      if (!partner.partnerSynergyApplied) {
        partner.partnerSynergyApplied = true;
        partner.atk = Math.round(partner.atk * (1 + partnerSyn.atkBonusPct));
        partner.critRate = Math.min(0.98, partner.critRate + partnerSyn.critRateBonus);
      }
      spawnDamagePopup(
        world,
        h.x,
        h.y - 18,
        Math.round(partnerSyn.atkBonusPct * 100),
        false,
        'พันธะชะตากรรม +15% ATK/+10% CRIT',
        true,
        null
      );
      spawnDamagePopup(
        world,
        partner.x,
        partner.y - 18,
        Math.round(partnerSyn.atkBonusPct * 100),
        false,
        'พันธะชะตากรรม +15% ATK/+10% CRIT',
        true,
        null
      );
    }
  }

  for (const h of world.heroes) {
    triggerPassiveHook(world, h, 'onBattleStart');
  }
  for (const e of world.enemies) {
    triggerPassiveHook(world, e, 'onBattleStart');
  }

  // Phase 4: Infinite Tower Floor Modifiers applied cleanly via StatusEffectManager
  if (world.mode === 'InfiniteTower' && world.towerModifiers.length > 0) {
    for (const mod of world.towerModifiers) {
      if (mod.id === 'ENEMY_SPD_UP') {
        for (const e of world.enemies) {
          StatusEffectManager.applyStatus(e, { type: 'SPD_UP', duration: 99, value: 0.25, applyTo: 'SELF' }, e);
        }
      } else if (mod.id === 'ENEMY_SHIELD_START') {
        for (const e of world.enemies) {
          StatusEffectManager.applyStatus(e, { type: 'SHIELD', duration: 4, value: 0.2, applyTo: 'SELF' }, e);
        }
      } else if (mod.id === 'ATK_CRIT_FRENZY') {
        for (const u of [...world.heroes, ...world.enemies]) {
          StatusEffectManager.applyStatus(u, { type: 'ATK_UP', duration: 99, value: 0.15, applyTo: 'SELF' }, u);
          StatusEffectManager.applyStatus(u, { type: 'CRIT_UP', duration: 99, value: 0.2, applyTo: 'SELF' }, u);
        }
      } else if (mod.id === 'BACK_ROW_ATK_PLUS_30') {
        for (const h of world.heroes) {
          if (h.formationRow === 'BACK') {
            StatusEffectManager.applyStatus(h, { type: 'ATK_UP', duration: 99, value: 0.3, applyTo: 'SELF' }, h);
          }
        }
        for (const e of world.enemies) {
          if (e.slotIndex >= 2) {
            StatusEffectManager.applyStatus(e, { type: 'ATK_UP', duration: 99, value: 0.3, applyTo: 'SELF' }, e);
          }
        }
      }
    }
  }

  // Initialize Phase 2 Turn-Based Action Values & CombatController timeline for the wave
  world.turnPhase = 'IDLE';
  world.turnPhaseTimer = 0;
  world.activeTurnUnitId = null;
  world.activeActionIsQueuedSkill = false;
  world.skillQueue = [];
  TurnManager.initializeActionValues([...world.heroes, ...world.enemies]);
  refreshTurnOrderPreview(world);
}

function finishUnitTurn(unit: CombatUnit): void {
  if (!unit.turnInProgress) return;
  unit.turnInProgress = false;
  const prevSpd = getEffectiveTurnSpeed(unit);
  if (unit.activeSkillCooldown > 0) {
    unit.activeSkillCooldown = Math.max(0, unit.activeSkillCooldown - 1);
  }
  if (unit.activeSkill2Cooldown > 0) {
    unit.activeSkill2Cooldown = Math.max(0, unit.activeSkill2Cooldown - 1);
  }
  StatusEffectManager.processTurnEnd(unit);
  TurnManager.rescaleActionValueForSpeed(unit, prevSpd);
}

function beginUnitTurn(world: CombatWorldState, unit: CombatUnit): { canAct: boolean } {
  if (unit.hp <= 0) return { canAct: false };
  unit.turnCount += 1;

  const hasBurnMod =
    world.mode === 'InfiniteTower' && world.towerModifiers.some((m) => m.id === 'BURN_DMG_PLUS_50');

  const turnStart = StatusEffectManager.processTurnStart(unit);
  for (const dot of turnStart.dotEvents) {
    const dotDamage =
      dot.type === 'BURN' && hasBurnMod ? Math.round(dot.damage * 1.5) : dot.damage;
    const { invulnBlocked } = applyRawHpLossWithShieldAndArchangel(
      world,
      unit,
      dotDamage,
      dot.labelThai
    );
    if (!invulnBlocked) {
      if (unit.isEnemy) {
        world.questDamageBuffer += dotDamage;
        if (dot.sourceId && HEROES[dot.sourceId]) {
          ensureHeroBattleStats(world, dot.sourceId).damageDealt += dotDamage;
        }
        const phaseShift = BossMechanicManager.checkPostDamageTransitions(unit);
        if (phaseShift.triggered) {
          spawnDamagePopup(world, unit.x, unit.y - 16, 0, true, 'เฟส 2 คลั่ง!', false, 'PHASE 2!');
          world.pendingBossWarning = {
            element: unit.bossElement ?? unit.element,
            bossNameThai: phaseShift.titleThai ?? unit.nameThai,
            skillNameThai: phaseShift.subtitleThai ?? 'เข้าสู่เฟส 2 คลั่ง!',
          };
        }
      }
      unit.hitFlashTimer = Math.max(unit.hitFlashTimer, 0.08);
      spawnDamagePopup(
        world,
        unit.x,
        unit.y - 6,
        dotDamage,
        false,
        dot.stacks > 1 ? `${dot.labelThai}×${dot.stacks}` : dot.labelThai,
        false,
        null
      );
    }
    if (unit.hp <= 0) {
      resetUnitToIdle(unit);
      return { canAct: false };
    }
  }

  triggerPassiveHook(world, unit, 'onTurnStart');
  if (unit.hp <= 0) {
    resetUnitToIdle(unit);
    return { canAct: false };
  }

  if (turnStart.isStunned || unit.stunTimer > 0) {
    spawnDamagePopup(world, unit.x, unit.y - 8, 0, false, 'STUNNED · ข้ามเทิร์น', false, 'ติดสตั๊น!');
    unit.turnInProgress = true;
    finishUnitTurn(unit);
    return { canAct: false };
  }

  if (!unit.isEnemy) {
    world.heroTurnActionsCount += 1;
  }
  unit.turnInProgress = true;
  return { canAct: true };
}

function computeDamage(
  world: CombatWorldState,
  attacker: CombatUnit,
  defender: CombatUnit,
  skillMult: number,
  defIgnore = 0,
  skill?: SkillDefinition,
  bossMechanicMultiplier = 1
) {
  // ShadowMonarch 3-Piece Set Passive: Ignore 30% Target DEF
  const shadowIgnore = !attacker.isEnemy && attacker.activeGearSet === 'ShadowMonarch' ? 0.3 : 0;

  // Astraea Passive (สมดุลแห่งสวรรค์): +15% Team DEF while Astraea is alive
  const hasAstraeaDefAura =
    !defender.isEnemy &&
    world.heroes.some((h) => h.hp > 0 && h.heroId === 'AstraeaGoddess');
  const legacyDefBreakMult =
    !StatusEffectManager.hasStatus(defender, 'DEF_DOWN') && defender.defBreakTimer > 0
      ? Math.max(0.4, 1 - (defender.defBreakPct || 0.3))
      : 1.0;
  const defenderDefMultiplier = (hasAstraeaDefAura ? 1.15 : 1.0) * legacyDefBreakMult;

  // Legacy temporary ATK / Crit buffs only apply if not already represented in StatusEffectManager
  const legacyAtkMult =
    !StatusEffectManager.hasStatus(attacker, 'ATK_UP') && attacker.atkBuffTimer > 0
      ? 1 + attacker.atkBuffPct
      : 1.0;
  const extraCritRate =
    !StatusEffectManager.hasStatus(attacker, 'CRIT_UP') && attacker.atkBuffTimer > 0
      ? attacker.critRateBuffAdd
      : 0;
  const extraCritDmg = attacker.atkBuffTimer > 0 ? attacker.critDmgBuffAdd : 0;

  // VanguardIron 2-Piece Set Passive & Tank Gear DMG Reduction %
  const vanguardDmgMult =
    !defender.isEnemy && defender.activeGearSet === 'VanguardIron' && world.waveElapsed <= 10
      ? 0.9
      : 1.0;
  const gearDmgReductionMult = !defender.isEnemy
    ? 1 - Math.min(0.55, Math.max(0, defender.dmgReductionPct ?? 0))
    : 1.0;

  const resolvedSkill: SkillDefinition = skill ?? attacker.characterData.skills.basicAttack;

  const calc = CombatCalculator.calculateDamage(attacker, defender, resolvedSkill, {
    extraDefIgnore: defIgnore + shadowIgnore,
    extraCritRate,
    extraCritDmg,
    externalDamageMultiplier:
      legacyAtkMult * vanguardDmgMult * gearDmgReductionMult * bossMechanicMultiplier,
    defenderDefMultiplier,
    multiplierOverride: skillMult,
  });

  return {
    damage: calc.finalDamage,
    isCrit: calc.isCrit,
    note: calc.elementNote,
    triggeredSynergies: calc.triggeredSynergies,
    bonusStatusesToApply: calc.bonusStatusesToApply,
  };
}

function spawnImpactBurst(
  world: CombatWorldState,
  x: number,
  y: number,
  color: string,
  castKind: CastKind = 'NORMAL'
) {
  const count = castKind === 'ULTIMATE' ? 14 : castKind === 'SKILL' ? 8 : 5;
  const sparks: { vx: number; vy: number; size: number; color: string }[] = [];
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const spd = (castKind === 'ULTIMATE' ? 66 : castKind === 'SKILL' ? 46 : 34) + Math.random() * 26;
    sparks.push({
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: i % 3 === 0 ? 3 : 2,
      color: i % 2 === 0 ? color : '#FFFFFF',
    });
  }
  world.impacts.push({
    id: world.nextVfxId++,
    x,
    y,
    color,
    age: 0,
    maxLife: castKind === 'ULTIMATE' ? 0.40 : castKind === 'SKILL' ? 0.28 : 0.22,
    maxRadius: castKind === 'ULTIMATE' ? 20 : castKind === 'SKILL' ? 13 : 9,
    sparks,
  });
}

function spawnSlashArc(
  world: CombatWorldState,
  x: number,
  y: number,
  facing: SpriteFacing,
  color: string,
  castKind: CastKind = 'NORMAL'
) {
  world.slashes.push({
    id: world.nextVfxId++,
    x,
    y,
    facing,
    color,
    radius: castKind === 'ULTIMATE' ? 22 : castKind === 'SKILL' ? 16 : 12,
    age: 0,
    maxLife: castKind === 'ULTIMATE' ? 0.30 : castKind === 'SKILL' ? 0.24 : 0.18,
    isUltimate: castKind === 'ULTIMATE',
    isSkill: castKind === 'SKILL',
  });
}

function spawnDamagePopup(
  world: CombatWorldState,
  x: number,
  y: number,
  damage: number,
  isCrit: boolean,
  elementNote: string | null,
  isHeal = false,
  skillLabel: string | null = null
) {
  world.popups.push({
    id: world.nextVfxId++,
    x: x + (Math.random() - 0.5) * 8,
    y: y - 15,
    damage,
    isCrit,
    elementNote,
    skillLabel,
    isHeal,
    age: 0,
    maxLife: skillLabel ? 0.78 : 0.68,
  });
}

function spawnDashAfterimage(world: CombatWorldState, unit: CombatUnit, isUltimate: boolean) {
  world.afterimages.push({
    id: world.nextVfxId++,
    spriteRow: unit.spriteRow,
    bossElement: unit.isElementalRaidBoss ? unit.bossElement : undefined,
    col: SPRITE_COL.DASH, // Always use Column 4 (DASH) for forward dash trails!
    facing: unit.facing,
    x: unit.x,
    y: unit.y,
    drawSize: unit.spriteDrawSize,
    color: ELEMENT_INFO[unit.element].colorHex,
    isUltimate,
    age: 0,
    maxLife: isUltimate ? 0.28 : 0.16,
  });
}

// Spawn visibly flying Loot Orbs & Golden Treasure Chests on Raid Boss defeat
function spawnBossLootExplosion(world: CombatWorldState, boss: CombatUnit) {
  const elemColor = ELEMENT_INFO[boss.element].colorHex;
  const specs: { kind: LootOrb['kind']; color: string; size: number }[] = [
    { kind: 'chest', color: '#FACC15', size: 8 },
    { kind: 'stone', color: elemColor, size: 5 },
    { kind: 'stone', color: elemColor, size: 5 },
    { kind: 'stone', color: elemColor, size: 4 },
    { kind: 'gem', color: '#C084FC', size: 5 },
    { kind: 'gem', color: '#E879F9', size: 4 },
    { kind: 'gold', color: '#F59E0B', size: 4 },
    { kind: 'gold', color: '#FDE047', size: 4 },
    { kind: 'gold', color: '#F59E0B', size: 4 },
    { kind: 'trait', color: '#38BDF8', size: 5 },
    { kind: 'star', color: '#FEF08A', size: 5 },
    { kind: 'star', color: '#FBBF24', size: 4 },
  ];

  specs.forEach((sp, idx) => {
    const spread = (idx - specs.length / 2) * 14 + (Math.random() - 0.5) * 18;
    world.lootOrbs.push({
      id: world.nextVfxId++,
      kind: sp.kind,
      x: boss.x + (Math.random() - 0.5) * 14,
      y: boss.y - 6,
      vx: -38 + spread * 0.85,
      vy: -88 - Math.random() * 55,
      floorY: 142 + (idx % 4) * 6,
      color: sp.color,
      size: sp.size,
      age: 0,
      maxLife: 1.45,
    });
  });
}

function spawnSmokeSparks(
  world: CombatWorldState,
  x: number,
  y: number,
  color: string,
  count: number
) {
  for (let i = 0; i < count; i++) {
    const isSmoke = i % 2 === 0;
    world.smokeSparks.push({
      id: world.nextVfxId++,
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 26 + (isSmoke ? 4 : 18),
      vy: -14 - Math.random() * 24,
      size: isSmoke ? 3 + Math.floor(Math.random() * 3) : 2,
      color: isSmoke ? '#94A3B8' : i % 3 === 0 ? '#FFFFFF' : color,
      isSmoke,
      age: 0,
      maxLife: isSmoke ? 0.42 : 0.30,
    });
  }
}

function resetUnitToIdle(unit: CombatUnit) {
  unit.x = unit.homeX;
  unit.y = unit.homeY;
  unit.state = 'IDLE';
  unit.stateTimer = 0;
  unit.stateDuration = 0;
  unit.busyElapsed = 0;
  unit.castKind = 'NORMAL';
  unit.isUltimateStrike = false;
  unit.pendingAction = null;
  unit.rangedRecoilX = 0;
  unit.afterimagesSpawned = 0;
  unit.smokeEmitTimer = 0;
}

function applyRawHpLossWithShieldAndArchangel(
  world: CombatWorldState,
  target: CombatUnit,
  rawDamage: number,
  initialNote: string | null
): { shieldNote: string | null; invulnBlocked: boolean; triggeredRevive: boolean } {
  if (target.invulnTimer > 0) {
    return { shieldNote: 'อมตะ!', invulnBlocked: true, triggeredRevive: false };
  }

  let remainingDmg = Math.max(0, Math.floor(rawDamage));
  let shieldNote = initialNote;

  // Track real-time Damage Taken (includes shield absorption & DoT ticks) for allied heroes
  if (!target.isEnemy && target.heroId && remainingDmg > 0) {
    ensureHeroBattleStats(world, target.heroId).damageTaken += remainingDmg;
  }

  if (remainingDmg > 0 && (target.shieldHp > 0 || StatusEffectManager.hasStatus(target, 'SHIELD'))) {
    const shieldRes = StatusEffectManager.absorbShield(target, remainingDmg);
    if (shieldRes.absorbed > 0) {
      remainingDmg = shieldRes.remainingDamage;
      shieldNote = shieldRes.shieldBroken ? 'โล่แตก!' : 'โล่แสงป้องกัน';
    }
  }

  const wasAlive = target.hp > 0;
  if (
    wasAlive &&
    target.hp - remainingDmg <= 0 &&
    !target.isEnemy &&
    target.activeGearSet === 'CelestialArchangel' &&
    !target.archangelReviveUsed
  ) {
    // CelestialArchangel 3-Piece Set Passive: Survive first fatal hit with 35% Max HP Shield + 1.5s Invuln
    target.archangelReviveUsed = true;
    target.hp = Math.max(1, Math.floor(target.maxHP * 0.01));
    const shieldRes = StatusEffectManager.applyStatus(
      target,
      { type: 'SHIELD', duration: 2, value: 0.35, applyTo: 'SELF' },
      target
    );
    const shieldAmt = Math.max(
      1,
      Math.floor(shieldRes.instance?.value ?? target.maxHP * 0.35 * (1 + (target.healShieldPct ?? 0)))
    );
    target.invulnTimer = 1.5;
    if (target.heroId) {
      ensureHeroBattleStats(world, target.heroId).healingDone += shieldAmt;
    }
    spawnDamagePopup(
      world,
      target.x,
      target.y - 12,
      shieldAmt,
      false,
      'โล่ 35% + อมตะ 1.5วิ',
      true,
      'ปีกเทวทูต!'
    );
    soundFX.playLimitBreak();
    return { shieldNote: 'ปีกเทวทูต!', invulnBlocked: false, triggeredRevive: true };
  }

  const actualLoss = Math.min(target.hp, remainingDmg);
  target.hp = Math.max(0, target.hp - remainingDmg);
  if (wasAlive && target.hp <= 0 && !target.isEnemy) {
    world.heroDeathsThisBattle += 1;
  }
  if (target.isWorldBoss && actualLoss > 0) {
    world.worldBossDamageDealt += actualLoss;
  }
  return { shieldNote, invulnBlocked: false, triggeredRevive: false };
}

// THE SINGLE SOURCE OF TRUTH FOR APPLYING DAMAGE — CALLED STRICTLY ON PHYSICAL IMPACT!
// NEVER overwrites target.state so active attack/dash animations on the target are never frozen!
function applyImpactDamage(
  world: CombatWorldState,
  attacker: CombatUnit,
  target: CombatUnit,
  skillMult: number,
  castKind: CastKind,
  isMelee: boolean,
  defIgnore = 0,
  skillLabel: string | null = null,
  rpgSkill?: SkillDefinition,
  applySkillStatuses = true
) {
  if (target.hp <= 0) return;

  // Blind status (-25% Accuracy): non-ultimate attacks can miss!
  if (attacker.blindTimer > 0 && castKind !== 'ULTIMATE' && Math.random() < 0.25) {
    spawnDamagePopup(world, target.x, target.y, 0, false, 'ตาบอด', false, 'พลาด!');
    return;
  }

  if (target.invulnTimer > 0) {
    spawnDamagePopup(world, target.x, target.y, 0, false, 'อมตะ!', false, 'ป้องกัน!');
    return;
  }

  const isUltimate = castKind === 'ULTIMATE';
  const isSkill = castKind === 'SKILL';
  const targetHpRatioBefore = target.hp / Math.max(1, target.maxHP);
  const resolvedSkill =
    rpgSkill ??
    (isUltimate
      ? attacker.characterData.skills.ultimate
      : isSkill
        ? attacker.characterData.skills.activeSkill
        : attacker.characterData.skills.basicAttack);

  const isAoeHit =
    isUltimate || resolvedSkill.targetType === 'ALL_ENEMIES' || skillLabel === 'ทะลวง!';
  const bossHitEval = BossMechanicManager.evaluateIncomingHit(target, resolvedSkill, isAoeHit);
  if (bossHitEval.hitBlocked) {
    spawnDamagePopup(
      world,
      target.x,
      target.y,
      0,
      false,
      bossHitEval.popupNote ?? 'หลบเงามายา!',
      false,
      'หลบ!'
    );
    return;
  }

  const { damage, isCrit, note, triggeredSynergies, bonusStatusesToApply } = computeDamage(
    world,
    attacker,
    target,
    skillMult,
    defIgnore,
    resolvedSkill,
    bossHitEval.damageMultiplier
  );

  const wasAlive = target.hp > 0;
  const { shieldNote } = applyRawHpLossWithShieldAndArchangel(
    world,
    target,
    damage,
    bossHitEval.popupNote ?? note
  );

  if (!attacker.isEnemy && attacker.heroId && damage > 0) {
    ensureHeroBattleStats(world, attacker.heroId).damageDealt += damage;
    world.questDamageBuffer += damage;
  }

  if (wasAlive && target.isEnemy && target.hp > 0) {
    const phaseShift = BossMechanicManager.checkPostDamageTransitions(target);
    if (phaseShift.triggered) {
      spawnDamagePopup(world, target.x, target.y - 16, 0, true, 'เฟส 2 คลั่ง!', false, 'PHASE 2!');
      world.pendingBossWarning = {
        element: target.bossElement ?? target.element,
        bossNameThai: phaseShift.titleThai ?? target.nameThai,
        skillNameThai: phaseShift.subtitleThai ?? 'เข้าสู่เฟส 2 คลั่ง!',
      };
    }
  }

  // Apply standardized RPG skill status effects & conditional synergy bonus statuses
  if (applySkillStatuses) {
    if (resolvedSkill.extendDebuffTurns && resolvedSkill.extendDebuffTurns > 0 && target.hp > 0) {
      const extended = StatusEffectManager.extendDebuffs(target, resolvedSkill.extendDebuffTurns);
      if (extended > 0) {
        spawnDamagePopup(
          world,
          target.x,
          target.y - 18,
          resolvedSkill.extendDebuffTurns,
          false,
          `ยืดดีบัฟ +${resolvedSkill.extendDebuffTurns} เทิร์น!`,
          false,
          null
        );
      }
    }
    if (resolvedSkill.statusEffects && resolvedSkill.statusEffects.length > 0) {
      applyRpgStatusEffects(world, attacker, target, resolvedSkill.statusEffects);
    }
    if (bonusStatusesToApply.length > 0) {
      applyRpgStatusEffects(world, attacker, target, bonusStatusesToApply);
    }
    triggerPassiveHook(world, attacker, 'onAttack', target);
    if (target.hp > 0) {
      triggerPassiveHook(world, target, 'onDamaged', attacker);
    }
  }

  // SunfirePaladin 3-Piece Set Passive: Crits deal extra burn damage equal to 25% of hero's ATK
  if (!attacker.isEnemy && isCrit && attacker.activeGearSet === 'SunfirePaladin' && target.hp > 0) {
    const sunfireBurn = Math.max(1, Math.floor(attacker.atk * 0.25));
    applyRawHpLossWithShieldAndArchangel(world, target, sunfireBurn, null);
    StatusEffectManager.applyStatus(
      target,
      { type: 'BURN', duration: 2, value: 0.25, stacks: 1, applyTo: 'TARGET' },
      attacker
    );
    if (attacker.heroId) {
      ensureHeroBattleStats(world, attacker.heroId).damageDealt += sunfireBurn;
    }
    world.questDamageBuffer += sunfireBurn;
    spawnDamagePopup(world, target.x + 8, target.y - 12, sunfireBurn, false, 'เผาคริ!', false, null);
  }

  // ShadowMonarch 3-Piece Set Passive: Lifesteal 12% of damage dealt when target < 50% HP
  if (
    !attacker.isEnemy &&
    attacker.activeGearSet === 'ShadowMonarch' &&
    targetHpRatioBefore < 0.5 &&
    damage > 0 &&
    attacker.hp > 0
  ) {
    const antiHealMult = attacker.antiHealTimer > 0 ? 0.5 : 1.0;
    const healAmt = Math.max(1, Math.floor(damage * 0.12 * antiHealMult));
    attacker.hp = Math.min(attacker.maxHP, attacker.hp + healAmt);
    if (attacker.heroId) {
      ensureHeroBattleStats(world, attacker.heroId).healingDone += healAmt;
    }
    spawnDamagePopup(world, attacker.x, attacker.y - 10, healAmt, false, 'ดูดเลือด', true, null);
  }

  // Trait Lifesteal % (e.g. Berserker +8%, Sovereign Monarch +5%)
  if (!attacker.isEnemy && attacker.lifestealPct > 0 && damage > 0 && attacker.hp > 0) {
    const antiHealMult = attacker.antiHealTimer > 0 ? 0.5 : 1.0;
    const traitHeal = Math.max(1, Math.floor(damage * attacker.lifestealPct * antiHealMult));
    attacker.hp = Math.min(attacker.maxHP, attacker.hp + traitHeal);
    if (attacker.heroId) {
      ensureHeroBattleStats(world, attacker.heroId).healingDone += traitHeal;
    }
    spawnDamagePopup(world, attacker.x, attacker.y - 16, traitHeal, false, 'ดูดเลือด', true, null);
  }

  // Trigger visible flying Loot Orbs/Chests + Victory Fanfare when an Elemental Raid Boss falls!
  if (wasAlive && target.hp <= 0 && target.isElementalRaidBoss) {
    spawnBossLootExplosion(world, target);
    soundFX.playVictoryFanfare();
  }

  // Standardized Phase 2 Energy Generation:
  // Basic Attack = +20 Energy, Active Skill = +30 Energy, Taking Damage = +10 Energy
  if (applySkillStatuses) {
    if (castKind === 'NORMAL' && !attacker.isEnemy && attacker.hp > 0) {
      attacker.energy = Math.min(100, attacker.energy + Math.round(20 * attacker.energyRegenMult));
    } else if (castKind === 'SKILL' && !attacker.isEnemy && attacker.hp > 0) {
      attacker.energy = Math.min(100, attacker.energy + Math.round(30 * attacker.energyRegenMult));
    }
  }
  if (damage > 0 && !target.isEnemy && target.hp > 0) {
    target.energy = Math.min(100, target.energy + Math.round(10 * target.energyRegenMult));
  }

  // Boss Rage Gauge fills when taking hits too!
  if (target.isElementalRaidBoss && target.hp > 0) {
    target.bossGauge = Math.min(100, target.bossGauge + (isUltimate ? 14 : 6));
  }

  // Crisp white hit-flash + 6px knockback jitter (completely independent of target.state!)
  target.hitFlashTimer = isUltimate ? HIT_FLASH_SEC * 1.4 : HIT_FLASH_SEC;
  target.hitJitterTimer = target.isWorldBoss ? Math.max(HIT_JITTER_SEC, 0.28) : HIT_JITTER_SEC;
  target.hitJitterX = target.facing === 'right' ? -6 : 6;

  const elemColor = ELEMENT_INFO[attacker.element].colorHex;
  const displaySkillLabel = skillLabel ?? (triggeredSynergies.length > 0 ? triggeredSynergies[0] : null);
  spawnImpactBurst(world, target.x, target.y - 2, elemColor, castKind);
  spawnDamagePopup(world, target.x, target.y, damage, isCrit, shieldNote, false, displaySkillLabel);

  if (isMelee && !isUltimate) {
    soundFX.playMeleeSlash(isCrit || isSkill);
  }
  // NEVER screen shake for < UR Active Skill! Only shake on UR True Ultimate (or tiny shake on Normal crit).
  if (isUltimate) {
    world.screenShakeTimer = Math.max(world.screenShakeTimer, 0.38);
    world.screenShakeIntensity = Math.max(world.screenShakeIntensity, 6.0);
  } else if (!isSkill && isCrit) {
    world.screenShakeTimer = Math.max(world.screenShakeTimer, 0.08);
    world.screenShakeIntensity = Math.max(world.screenShakeIntensity, 1.8);
  }
}

// Release the Massive Layered Full-Screen UR True Ultimate (UR ONLY: Phase 3 STRIKE Col 2 0.40s -> FOLLOW_THROUGH Col 3 0.33s)
function executeMassiveUltimateRelease(
  world: CombatWorldState,
  unit: CombatUnit,
  action: PendingAttackAction
) {
  const elemColor = ELEMENT_INFO[unit.element].colorHex;
  const vfxType = action.ultimateVfx || 'ShadowMonarchSlash';
  const style = classifyUltimateStyle(vfxType);
  const secondaryColor = getUltimateSecondaryColor(vfxType, unit.accentHex);

  unit.state = 'STRIKE';
  unit.castKind = 'ULTIMATE';
  unit.isUltimateStrike = true;
  unit.stateDuration = ULTIMATE_STRIKE_SEC; // 0.40s
  unit.stateTimer = ULTIMATE_STRIKE_SEC;
  if (action.kind === 'RANGED_ULT') {
    unit.rangedRecoilX = unit.facing === 'right' ? -7 : 7;
  }

  const muzzle = getMuzzleCoordinate(unit);

  // Gather ALL alive enemies and snapshot their coordinates for bespoke UR VFX (Rimuru Megiddo / Killua Godspeed / etc.)
  const enemiesPool = unit.isEnemy ? world.heroes : world.enemies;
  const allAliveEnemies = enemiesPool.filter((u) => u.hp > 0);
  const targetCoords = allAliveEnemies.map((u) => ({ x: u.x, y: u.y }));

  // Spawn massive signature full-screen UR VFX across the entire enemy formation
  world.massiveUlts.push({
    id: world.nextVfxId++,
    attackerUnitId: unit.unitId,
    vfxType,
    style,
    originX: muzzle.x,
    originY: muzzle.y,
    facing: unit.facing,
    color: elemColor,
    secondaryColor,
    targetCoords,
    age: 0,
    maxLife: ULTIMATE_STRIKE_SEC + ULTIMATE_FOLLOW_THROUGH_SEC,
    strikeDuration: ULTIMATE_STRIKE_SEC,
  });

  // Dramatic white flash + heavy screen shake (UR ONLY)
  world.ultWhiteFlashTimer = 0.13;
  world.screenShakeTimer = vfxType === 'GodKamehamehaUltimate' ? 0.56 : 0.4;
  world.screenShakeIntensity = vfxType === 'GodKamehamehaUltimate' ? 7.8 : 6.2;
  soundFX.playMeleeSlash(true);

  // Deal True Ultimate AoE + DEF Ignore + white hit-flash across ALL alive enemies!
  for (const tgt of allAliveEnemies) {
    if (vfxType === 'PhoenixAscension20F') {
      // Fenghuang Limited UR DPS: 3-hit Crimson Phoenix Flame burst totaling 6.8x ATK (35% DEF ignore) + Balanced Burn DoT
      const phoenixDefIgnore = Math.max(action.defIgnore, 0.35);
      const perHitMult = action.skillMult / 3;
      for (let hitIdx = 0; hitIdx < 3; hitIdx++) {
        if (tgt.hp <= 0) break;
        applyImpactDamage(
          world,
          unit,
          tgt,
          perHitMult,
          'ULTIMATE',
          true,
          phoenixDefIgnore,
          hitIdx === 0 ? 'ทะยานฟ้า!' : null,
          action.rpgSkill ?? unit.characterData.skills.ultimate,
          hitIdx === 0
        );
      }
      if (tgt.hp > 0) {
        StatusEffectManager.applyStatus(
          tgt,
          { type: 'BURN', duration: 3, value: 0.55, stacks: 2, applyTo: 'TARGET' },
          unit
        );
      }
      continue;
    }

    if (vfxType === 'ShadowMonarchSlash' && unit.heroId === 'ShadowMonarch') {
      // Sung Jin-Woo (UR): Sovereign Slash (6.2x) + Shadow Soldier Burst follow-up (1.8x) = 8.0x total!
      const primaryMult = action.skillMult * 0.775;
      const shadowSoldierMult = action.skillMult * 0.225;
      applyImpactDamage(
        world,
        unit,
        tgt,
        primaryMult,
        'ULTIMATE',
        true,
        action.defIgnore,
        'คมเขี้ยวราชันย์เงา!',
        action.rpgSkill ?? unit.characterData.skills.ultimate,
        true
      );
      if (tgt.hp > 0) {
        applyImpactDamage(
          world,
          unit,
          tgt,
          shadowSoldierMult,
          'ULTIMATE',
          true,
          Math.max(action.defIgnore, 0.3),
          'ทหารเงาจู่โจม!',
          action.rpgSkill ?? unit.characterData.skills.ultimate,
          false
        );
      }
      continue;
    }

    applyImpactDamage(
      world,
      unit,
      tgt,
      action.skillMult,
      'ULTIMATE',
      action.kind === 'MELEE_ULT',
      action.defIgnore,
      vfxType === 'AbsoluteGeassSigil'
        ? 'สตั๊นกีอัส!'
        : vfxType === 'CrescentLotusSwordDance'
          ? 'เกราะแตก -20%!'
          : vfxType === 'GodKamehamehaUltimate'
            ? 'เทพเจ้าคลื่นเต่า!'
            : null,
      action.rpgSkill ?? unit.characterData.skills.ultimate,
      true
    );
    if (vfxType === 'AbsoluteGeassSigil' && tgt.hp > 0) {
      tgt.stunTimer = Math.max(tgt.stunTimer, 1.4);
      StatusEffectManager.applyStatus(tgt, { type: 'STUN', duration: 1, value: 1, applyTo: 'TARGET' }, unit);
    }
    if (vfxType === 'GodKamehamehaUltimate' && tgt.hp > 0) {
      tgt.stunTimer = Math.max(tgt.stunTimer, 1.0);
      StatusEffectManager.applyStatus(tgt, { type: 'STUN', duration: 1, value: 1, applyTo: 'TARGET' }, unit);
    }
    if (vfxType === 'AutonomousKamehameha' && tgt.hp > 0) {
      tgt.stunTimer = Math.max(tgt.stunTimer, 1.0);
      StatusEffectManager.applyStatus(tgt, { type: 'STUN', duration: 1, value: 1, applyTo: 'TARGET' }, unit);
    }
    if (vfxType === 'CrescentLotusSwordDance' && tgt.hp > 0) {
      StatusEffectManager.applyStatus(tgt, { type: 'DEF_DOWN', duration: 3, value: 0.2, applyTo: 'TARGET' }, unit);
    }
    if (vfxType === 'SolarEclipseCataclysm' && tgt.hp > 0) {
      StatusEffectManager.applyStatus(tgt, { type: 'BURN', duration: 3, value: 0.42, stacks: 1, applyTo: 'TARGET' }, unit);
    }
  }

  // GOKU (UI) Autonomous Kamehameha: Dodge all incoming attacks for 2.5s with 4 shimmering silver-white afterimages
  if (vfxType === 'AutonomousKamehameha') {
    unit.invulnTimer = Math.max(unit.invulnTimer, 2.5);
    const dir = unit.facing === 'right' ? 1 : -1;
    const cloneOffsets = [
      { dx: -44, dy: -8, life: 0.58 },
      { dx: -30, dy: 5, life: 0.48 },
      { dx: -18, dy: -4, life: 0.38 },
      { dx: -8, dy: 2, life: 0.30 },
    ];
    for (const co of cloneOffsets) {
      world.afterimages.push({
        id: world.nextVfxId++,
        spriteRow: unit.spriteRow,
        col: SPRITE_COL.DASH,
        x: unit.x + co.dx * dir,
        y: unit.y + co.dy,
        facing: unit.facing,
        drawSize: unit.spriteDrawSize,
        age: 0,
        maxLife: co.life,
        isUltimate: true,
        color: '#E2E8F0',
      });
    }
    spawnDamagePopup(
      world,
      unit.x,
      unit.y - 14,
      25,
      false,
      'หลบหลีกอัตโนมัติ 2.5 วิ',
      true,
      'อัตนิยม!'
    );
  }

  // Aurelia's Solar Eclipse Cataclysm: Boost entire team's Skill/ATK DMG by +20% for 3 turns
  if (vfxType === 'SolarEclipseCataclysm') {
    const allies = unit.isEnemy ? world.enemies : world.heroes;
    for (const ally of allies) {
      if (ally.hp > 0) {
        StatusEffectManager.applyStatus(ally, { type: 'ATK_UP', duration: 3, value: 0.2, applyTo: 'ALL_ALLIES' }, unit);
        spawnDamagePopup(
          world,
          ally.x,
          ally.y - 8,
          20,
          false,
          'ATK+20%',
          true,
          'สุริยคราส!'
        );
      }
    }
  }

  // Lin Yuexin's Crescent Lotus Sword Dance: Grant Wind Barrier Shield (25% Max HP) to lowest-HP ally
  if (vfxType === 'CrescentLotusSwordDance') {
    const allies = (unit.isEnemy ? world.enemies : world.heroes).filter((a) => a.hp > 0);
    if (allies.length > 0) {
      const lowestAlly = allies.reduce((best, cur) =>
        cur.hp / Math.max(1, cur.maxHP) < best.hp / Math.max(1, best.maxHP) ? cur : best
      );
      const shieldRes = StatusEffectManager.applyStatus(
        lowestAlly,
        { type: 'SHIELD', duration: 2, value: 0.25, applyTo: 'LOWEST_ALLY' },
        unit
      );
      const shieldAmt = Math.max(1, Math.floor(shieldRes.instance?.value ?? lowestAlly.maxHP * 0.25));
      if (!unit.isEnemy && unit.heroId) {
        ensureHeroBattleStats(world, unit.heroId).healingDone += shieldAmt;
      }
      spawnDamagePopup(
        world,
        lowestAlly.x,
        lowestAlly.y - 10,
        shieldAmt,
        false,
        'โล่วายุ 25%',
        true,
        'โล่วายุ!'
      );
    }
  }

  // Lelouch's Absolute Geass Tactical Command: Boost entire team's ATK +35%, Crit Rate +20% & Crit DMG +45%
  if (vfxType === 'AbsoluteGeassSigil') {
    const allies = unit.isEnemy ? world.enemies : world.heroes;
    for (const ally of allies) {
      if (ally.hp > 0) {
        StatusEffectManager.applyStatus(ally, { type: 'ATK_UP', duration: 3, value: 0.35, applyTo: 'ALL_ALLIES' }, unit);
        StatusEffectManager.applyStatus(ally, { type: 'CRIT_UP', duration: 3, value: 0.2, applyTo: 'ALL_ALLIES' }, unit);
        ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6.0);
        ally.critDmgBuffAdd = Math.max(ally.critDmgBuffAdd, 0.45);
        spawnDamagePopup(
          world,
          ally.x,
          ally.y - 8,
          35,
          false,
          'ATK+35% คริ+45%',
          true,
          'บัญชาแห่งกีอัส!'
        );
      }
    }
  }

  // Astraea's Celestial Scales of Judgment: Balanced Team Burst Heal + Light Shield + Team ATK & Crit Rate +25%
  if (vfxType === 'CelestialScalesOfJudgment') {
    const allies = unit.isEnemy ? world.enemies : world.heroes;
    const healPowerMult = 1 + (unit.healShieldPct ?? 0);
    const astraeaHealRecvMult = !unit.isEnemy ? 1.15 : 1.0;
    for (const ally of allies) {
      if (ally.hp <= 0) continue;
      const antiHealMult = ally.antiHealTimer > 0 ? 0.5 : 1.0;
      const burstHeal = Math.max(
        1,
        Math.floor(
          (ally.maxHP * 0.21 + unit.atk * 0.9) * antiHealMult * healPowerMult * astraeaHealRecvMult
        )
      );
      ally.hp = Math.min(ally.maxHP, ally.hp + burstHeal);

      const shieldRes = StatusEffectManager.applyStatus(
        ally,
        { type: 'SHIELD', duration: 2, value: 0.15, applyTo: 'ALL_ALLIES' },
        unit
      );
      const shieldAmt = Math.max(1, Math.floor(shieldRes.instance?.value ?? ally.maxHP * 0.15 * healPowerMult));
      StatusEffectManager.applyStatus(ally, { type: 'ATK_UP', duration: 3, value: 0.25, applyTo: 'ALL_ALLIES' }, unit);
      StatusEffectManager.applyStatus(ally, { type: 'CRIT_UP', duration: 3, value: 0.25, applyTo: 'ALL_ALLIES' }, unit);

      if (!unit.isEnemy && unit.heroId) {
        ensureHeroBattleStats(world, unit.heroId).healingDone += burstHeal + shieldAmt;
      }

      spawnDamagePopup(
        world,
        ally.x,
        ally.y - 10,
        burstHeal,
        false,
        'โล่แสง · ATK/คริ+25%',
        true,
        'ตราชั่งพิพากษา!'
      );
    }
  } else if (action.teamHeal) {
    // Optional team heal for Rimuru (SlimeMonarch) — respects Anti-Heal (-50%) debuff & Astraea +15% Healing Received!
    const allies = unit.isEnemy ? world.enemies : world.heroes;
    const astraeaHealRecvMult =
      !unit.isEnemy && world.heroes.some((h) => h.hp > 0 && h.heroId === 'AstraeaGoddess')
        ? 1.15
        : 1.0;
    for (const ally of allies) {
      if (ally.hp > 0) {
        const healMult = ally.antiHealTimer > 0 ? 0.5 : 1.0;
        const healPowerMult = 1 + (unit.healShieldPct ?? 0);
        const healAmt = Math.max(
          1,
          Math.floor(ally.maxHP * 0.2 * healMult * healPowerMult * astraeaHealRecvMult)
        );
        ally.hp = Math.min(ally.maxHP, ally.hp + healAmt);
        if (!unit.isEnemy && unit.heroId) {
          ensureHeroBattleStats(world, unit.heroId).healingDone += healAmt;
        }
        spawnDamagePopup(
          world,
          ally.x,
          ally.y,
          healAmt,
          false,
          ally.antiHealTimer > 0 ? 'ตัดฮีล -50%' : null,
          true,
          null
        );
      }
    }
  }

  unit.pendingAction = null;
}

// Execute Elemental Raid Boss Skill 2 (Signature Elemental Skill) or Skill 3 (Boss Calamity Ultimate)
function executeBossSpecialRelease(
  world: CombatWorldState,
  boss: CombatUnit,
  action: PendingAttackAction
) {
  const elem = action.bossElement ?? boss.bossElement ?? boss.element;
  const aliveHeroes = world.heroes.filter((h) => h.hp > 0);
  if (aliveHeroes.length === 0) {
    resetUnitToIdle(boss);
    return;
  }

  const isCalamity = action.kind === 'BOSS_CALAMITY_ULT';
  boss.state = 'STRIKE';
  boss.castKind = isCalamity ? 'ULTIMATE' : 'SKILL';
  boss.isUltimateStrike = isCalamity;
  boss.stateDuration = isCalamity ? 0.52 : 0.36;
  boss.stateTimer = boss.stateDuration;
  boss.pendingAction = null;

  const muzzle = getMuzzleCoordinate(boss);

  if (isCalamity) {
    // ==================== SKILL 3: BOSS CALAMITY ULTIMATE (ALL ALLIES + SCREEN SHAKE) ====================
    world.bossSkillVfx.push({
      id: world.nextVfxId++,
      element: elem,
      skillTier: 3,
      isWorldBossUlt: Boolean(boss.isWorldBoss),
      originX: muzzle.x,
      originY: muzzle.y,
      targetCoords: aliveHeroes.map((h) => ({ x: h.x, y: h.y })),
      age: 0,
      maxLife: boss.isWorldBoss ? 1.35 : 1.05,
    });

    world.ultWhiteFlashTimer = boss.isWorldBoss ? 0.22 : 0.14;
    world.screenShakeTimer = boss.isWorldBoss ? 0.78 : 0.48;
    world.screenShakeIntensity = boss.isWorldBoss ? 10.0 : 7.0;
    soundFX.playUltimate();

    for (const hero of aliveHeroes) {
      applyImpactDamage(
        world,
        boss,
        hero,
        action.skillMult,
        'ULTIMATE',
        false,
        action.defIgnore || (boss.isWorldBoss ? 0.22 : 0.15),
        boss.isWorldBoss
          ? 'อุกกาบาตกลืนดารา!'
          : (action.bossSkillNameThai ?? 'ท่าไม้ตายบอส!'),
        action.rpgSkill
      );
      if (hero.hp > 0 && action.bonusStatuses && action.bonusStatuses.length > 0) {
        applyRpgStatusEffects(world, boss, hero, action.bonusStatuses, true);
      }
    }
    return;
  }

  // ==================== PHASE 4 DATA-DRIVEN BOSS SKILL 2 (NON-ELEMENTAL RAID) ====================
  if (!boss.isElementalRaidBoss && action.bonusStatuses) {
    soundFX.playMeleeSlash(true);
    world.screenShakeTimer = Math.max(world.screenShakeTimer, 0.26);
    world.screenShakeIntensity = Math.max(world.screenShakeIntensity, 4.2);
    const skillTargets =
      action.allTargetIds.length > 1
        ? aliveHeroes
        : [aliveHeroes.find((h) => h.unitId === action.targetUnitId) ?? aliveHeroes[0]];
    for (const tgt of skillTargets) {
      applyImpactDamage(
        world,
        boss,
        tgt,
        action.skillMult,
        'SKILL',
        false,
        action.defIgnore,
        action.bossSkillNameThai ?? 'สกิลบอส!',
        action.rpgSkill
      );
      if (tgt.hp > 0 && action.bonusStatuses.length > 0) {
        applyRpgStatusEffects(world, boss, tgt, action.bonusStatuses, true);
      }
    }
    world.bossSkillVfx.push({
      id: world.nextVfxId++,
      element: elem,
      skillTier: 2,
      originX: muzzle.x,
      originY: muzzle.y,
      targetCoords: skillTargets.map((h) => ({ x: h.x, y: h.y })),
      age: 0,
      maxLife: 0.72,
    });
    return;
  }

  // ==================== WORLD BOSS SKILL 2: HEAVY SINGLE-TARGET CLAW CLEAVE (2.2x ATK) ====================
  if (boss.isWorldBoss) {
    soundFX.playMeleeSlash(true);
    world.screenShakeTimer = Math.max(world.screenShakeTimer, 0.4);
    world.screenShakeIntensity = Math.max(world.screenShakeIntensity, 5.8);
    const sortedFront = [...aliveHeroes].sort((a, b) => b.x - a.x);
    const cleaveTarget = sortedFront[0] ?? aliveHeroes[0];
    if (cleaveTarget) {
      applyImpactDamage(
        world,
        boss,
        cleaveTarget,
        action.skillMult,
        'SKILL',
        true,
        0.16,
        'กรงเล็บกลืนดารา!'
      );
      if (cleaveTarget.hp > 0) {
        StatusEffectManager.applyStatus(
          cleaveTarget,
          { type: 'DEF_DOWN', duration: 2, value: 0.25, applyTo: 'TARGET' },
          boss
        );
      }
      world.bossSkillVfx.push({
        id: world.nextVfxId++,
        element: 'Dark',
        skillTier: 2,
        originX: muzzle.x,
        originY: muzzle.y,
        targetCoords: [{ x: cleaveTarget.x, y: cleaveTarget.y }],
        age: 0,
        maxLife: 0.55,
      });
    }
    return;
  }

  // ==================== SKILL 2: SIGNATURE ELEMENTAL SKILL + STATUS EFFECTS ====================
  soundFX.playMeleeSlash(true);
  let chosenTargets: CombatUnit[] = [];

  if (elem === 'Fire') {
    // Fire: พายุอุกกาบาตเผาผลาญ — 3 blazing meteors + Burn DoT
    chosenTargets = aliveHeroes.slice(0, 3);
    for (const tgt of chosenTargets) {
      applyImpactDamage(world, boss, tgt, 1.4, 'SKILL', false, 0, 'อุกกาบาต!');
      StatusEffectManager.applyStatus(
        tgt,
        { type: 'BURN', duration: 2, value: 0.36, stacks: 1, applyTo: 'TARGET' },
        boss
      );
    }
  } else if (elem === 'Water') {
    // Water: คุกวังวนน้ำลึก — Swirling whirlpools on frontline + Slow & ATK_DOWN
    const sortedFront = [...aliveHeroes].sort((a, b) => b.x - a.x);
    chosenTargets = sortedFront.slice(0, 2);
    for (const tgt of chosenTargets) {
      applyImpactDamage(world, boss, tgt, 1.38, 'SKILL', false, 0, 'ช้าลง -25%');
      tgt.slowTimer = 3.5;
      StatusEffectManager.applyStatus(
        tgt,
        { type: 'ATK_DOWN', duration: 2, value: 0.18, applyTo: 'TARGET' },
        boss
      );
    }
  } else if (elem === 'Wind') {
    // Wind: กรงเล็บพายุหมุน — Twin emerald mini-tornadoes on backline + Blind & SHOCK
    const sortedBack = [...aliveHeroes].sort((a, b) => a.x - b.x);
    chosenTargets = sortedBack.slice(0, 2);
    for (const tgt of chosenTargets) {
      applyImpactDamage(world, boss, tgt, 1.38, 'SKILL', false, 0, 'ตาบอด -25%');
      tgt.blindTimer = 3.0;
      StatusEffectManager.applyStatus(
        tgt,
        { type: 'SHOCK', duration: 2, value: 0.32, stacks: 1, applyTo: 'TARGET' },
        boss
      );
    }
  } else if (elem === 'Light') {
    // Light: วงแหวนผนึกศักดิ์สิทธิ์ — Golden light prism on highest-ATK ally (Silence 2.5s) + 15% Max HP Light Shield on Boss
    const highestAtk = [...aliveHeroes].sort((a, b) => b.atk - a.atk)[0];
    chosenTargets = highestAtk ? [highestAtk] : [];
    for (const tgt of chosenTargets) {
      applyImpactDamage(world, boss, tgt, 1.5, 'SKILL', false, 0, 'ใบ้ 2.5วิ!');
      tgt.silenceTimer = 2.5;
    }
    const shieldRes = StatusEffectManager.applyStatus(
      boss,
      { type: 'SHIELD', duration: 2, value: 0.15, applyTo: 'SELF' },
      boss
    );
    const shieldAmt = Math.floor(shieldRes.instance?.value ?? boss.maxHP * 0.15);
    spawnDamagePopup(world, boss.x, boss.y - 10, shieldAmt, false, 'โล่แสง 15%', true, 'โล่ศักดิ์สิทธิ์!');
  } else {
    // Dark: คำสาปสุริยคราส — Dark mist across all allies: DEF Break (-30% DEF) & Anti-Heal (-50% Healing)
    chosenTargets = aliveHeroes;
    for (const tgt of chosenTargets) {
      applyImpactDamage(world, boss, tgt, 1.25, 'SKILL', false, 0, 'เกราะแตก·ตัดฮีล');
      StatusEffectManager.applyStatus(
        tgt,
        { type: 'DEF_DOWN', duration: 2, value: 0.3, applyTo: 'TARGET' },
        boss
      );
      tgt.antiHealTimer = 4.0;
    }
  }

  world.bossSkillVfx.push({
    id: world.nextVfxId++,
    element: elem,
    skillTier: 2,
    originX: muzzle.x,
    originY: muzzle.y,
    targetCoords: chosenTargets.map((h) => ({ x: h.x, y: h.y })),
    age: 0,
    maxLife: 0.78,
  });
}

let skillQueueCounter = 1;

/**
 * Enqueue a hero's ready Active Skill (cooldown === 0) or Ultimate (energy >= energyCost)
 * into the 3-slot tactical Skill Queue so it executes cleanly between turns with zero animation overlap.
 */
export function enqueueHeroSkill(
  world: CombatWorldState,
  slotIndex: number,
  skillType: QueuedSkillSlotType,
  isAuto = false
): boolean {
  if (world.skillQueue.length >= MAX_SKILL_QUEUE_SIZE) return false;
  const hero = world.heroes.find((h) => h.slotIndex === slotIndex);
  if (!hero || hero.hp <= 0) return false;
  if (hero.silenceTimer > 0) return false;
  if (StatusEffectManager.hasStatus(hero, 'STUN') || hero.stunTimer > 0) return false;

  const skill =
    skillType === 'ULTIMATE'
      ? hero.characterData.skills.ultimate
      : skillType === 'ACTIVE_2'
        ? hero.characterData.skills.activeSkill2
        : hero.characterData.skills.activeSkill1 ?? hero.characterData.skills.activeSkill;

  if (skillType === 'ULTIMATE') {
    const cost = skill.energyCost ?? 100;
    if (hero.energy < cost) return false;
  } else if (skillType === 'ACTIVE_2') {
    if (hero.activeSkill2Cooldown > 0) return false;
  } else {
    if (hero.activeSkillCooldown > 0) return false;
  }

  const duplicate = world.skillQueue.some(
    (entry) => entry.unitId === hero.unitId && entry.skillType === skillType
  );
  if (duplicate) return false;

  world.skillQueue.push({
    id: `sq_${skillQueueCounter++}`,
    unitId: hero.unitId,
    heroId: hero.heroId || 'GoldenWarrior',
    slotIndex: hero.slotIndex,
    skillType,
    skillNameThai:
      skillType === 'ULTIMATE'
        ? hero.ultimateNameThai || skill.nameThai
        : skill.nameThai,
    heroNameThai: hero.nameThai,
    element: hero.element,
    spriteRow: hero.spriteRow,
    isAuto,
  });
  return true;
}

export function dequeueHeroSkill(world: CombatWorldState, queueId: string): boolean {
  const idx = world.skillQueue.findIndex((e) => e.id === queueId);
  if (idx === -1) return false;
  world.skillQueue.splice(idx, 1);
  return true;
}

function withSkillLevelScaling(skill: SkillDefinition, level: number): SkillDefinition {
  if (level <= 1) return skill;
  return {
    ...skill,
    multiplier: getSkillEffectiveMultiplier(skill.multiplier, level),
    healRatio: skill.healRatio ? getSkillEffectiveHealRatio(skill.healRatio, level) : skill.healRatio,
  };
}

function launchHeroBasicAttackNow(
  world: CombatWorldState,
  hero: CombatUnit,
  target: CombatUnit
): boolean {
  const aliveEnemies = world.enemies.filter((e) => e.hp > 0);
  if (hero.hp <= 0 || aliveEnemies.length === 0) return false;
  const actualTarget = target.hp > 0 ? target : aliveEnemies[0];
  const isRanged = hero.attackType === 'Ranged';
  const basicSkillDef = withSkillLevelScaling(
    hero.characterData.skills.basicAttack,
    hero.skillLevels?.basic ?? 1
  );
  const windupSec = isRanged ? NORMAL_RANGED_WINDUP_SEC : NORMAL_MELEE_WINDUP_SEC;
  hero.state = 'WINDUP';
  hero.stateDuration = windupSec;
  hero.stateTimer = windupSec;
  hero.busyElapsed = 0;
  hero.castKind = 'NORMAL';
  hero.isUltimateStrike = false;
  hero.pendingAction = {
    kind: isRanged ? 'RANGED_BASIC' : 'MELEE_BASIC',
    castKind: 'NORMAL',
    targetUnitId: actualTarget.unitId,
    allTargetIds: [actualTarget.unitId],
    skillMult: basicSkillDef.multiplier,
    defIgnore: basicSkillDef.defIgnore ?? 0,
    isUltimate: false,
    rpgSkill: basicSkillDef,
  };
  return true;
}

function launchHeroActiveSkillNow(
  world: CombatWorldState,
  hero: CombatUnit,
  target: CombatUnit,
  slot: 'ACTIVE_1' | 'ACTIVE_2' = 'ACTIVE_1'
): boolean {
  const aliveEnemies = world.enemies.filter((e) => e.hp > 0);
  if (hero.hp <= 0 || aliveEnemies.length === 0) return false;
  const rawSkillDef =
    slot === 'ACTIVE_2'
      ? hero.characterData.skills.activeSkill2
      : hero.characterData.skills.activeSkill1 ?? hero.characterData.skills.activeSkill;
  const skillLv = slot === 'ACTIVE_2' ? (hero.skillLevels?.active2 ?? 1) : (hero.skillLevels?.active1 ?? 1);
  const activeSkillDef = withSkillLevelScaling(rawSkillDef, skillLv);
  const isRanged = hero.attackType === 'Ranged';
  const isAoe = activeSkillDef.targetType === 'ALL_ENEMIES';
  const actualTarget = target.hp > 0 ? target : aliveEnemies[0];

  const cd = Math.max(1, activeSkillDef.cooldown ?? 3);
  if (slot === 'ACTIVE_2') {
    hero.activeSkill2Cooldown = cd;
  } else {
    hero.activeSkillCooldown = cd;
  }

  hero.state = 'WINDUP';
  hero.stateDuration = ACTIVE_SKILL_WINDUP_SEC;
  hero.stateTimer = ACTIVE_SKILL_WINDUP_SEC;
  hero.busyElapsed = 0;
  hero.castKind = 'SKILL';
  hero.isUltimateStrike = false;
  hero.pendingAction = {
    kind: isRanged ? 'RANGED_SKILL' : 'MELEE_SKILL',
    castKind: 'SKILL',
    targetUnitId: actualTarget.unitId,
    allTargetIds: isAoe ? aliveEnemies.map((e) => e.unitId) : [actualTarget.unitId],
    skillMult: activeSkillDef.multiplier,
    defIgnore: activeSkillDef.defIgnore ?? 0,
    isUltimate: false,
    isLinePierce: isAoe,
    teamHeal: Boolean(activeSkillDef.healRatio && activeSkillDef.healRatio > 0),
    rpgSkill: activeSkillDef,
  };
  return true;
}

/**
 * Execute a player-selected action on the Right-Side Turn Action Panel when in Manual Turn mode
 * (`world.turnPhase === 'AWAITING_INPUT'`), or enqueue Active/Ultimate when it is not currently that hero's input window.
 */
export function submitManualTurnAction(
  world: CombatWorldState,
  actionType: ManualTurnActionType,
  onCutIn?: (payload: UltimateCutInCallbackPayload) => void
): boolean {
  if (world.turnPhase !== 'AWAITING_INPUT' || !world.activeTurnUnitId) return false;
  const hero = world.heroes.find((h) => h.unitId === world.activeTurnUnitId);
  const aliveEnemies = world.enemies.filter((e) => e.hp > 0);
  if (!hero || hero.hp <= 0 || aliveEnemies.length === 0) return false;

  let launched = false;
  if (actionType === 'ULTIMATE') {
    const ultSkill = hero.characterData.skills.ultimate;
    const cost = ultSkill.energyCost ?? 100;
    if (hero.energy >= cost && hero.silenceTimer <= 0) {
      launched = launchHeroUltimateNow(
        world,
        hero,
        onCutIn,
        AutoBattleAI.selectTacticalEnemyTarget(hero, aliveEnemies, ultSkill)
      );
    }
  } else if (actionType === 'ACTIVE_2') {
    if (hero.activeSkill2Cooldown <= 0 && hero.silenceTimer <= 0) {
      const s2 = hero.characterData.skills.activeSkill2;
      launched = launchHeroActiveSkillNow(
        world,
        hero,
        AutoBattleAI.selectTacticalEnemyTarget(hero, aliveEnemies, s2),
        'ACTIVE_2'
      );
    }
  } else if (actionType === 'ACTIVE_1') {
    if (hero.activeSkillCooldown <= 0 && hero.silenceTimer <= 0) {
      const s1 = hero.characterData.skills.activeSkill1 ?? hero.characterData.skills.activeSkill;
      launched = launchHeroActiveSkillNow(
        world,
        hero,
        AutoBattleAI.selectTacticalEnemyTarget(hero, aliveEnemies, s1),
        'ACTIVE_1'
      );
    }
  } else {
    const basic = hero.characterData.skills.basicAttack;
    launched = launchHeroBasicAttackNow(
      world,
      hero,
      AutoBattleAI.selectTacticalEnemyTarget(hero, aliveEnemies, basic)
    );
  }

  if (launched) {
    world.turnPhase = 'EXECUTING_ACTION';
    world.turnPhaseTimer = 0;
  }
  return launched;
}

function launchHeroUltimateNow(
  world: CombatWorldState,
  hero: CombatUnit,
  onCutIn?: (payload: UltimateCutInCallbackPayload) => void,
  preferredTarget?: CombatUnit
): boolean {
  if (!hero || hero.hp <= 0 || hero.energy < 100) return false;
  if (hero.silenceTimer > 0) return false;
  if (StatusEffectManager.hasStatus(hero, 'STUN') || hero.stunTimer > 0) return false;
  if (hero.state !== 'IDLE') return false;

  const aliveEnemies = world.enemies.filter((e) => e.hp > 0);
  if (aliveEnemies.length === 0) return false;

  const ultSkillDef = withSkillLevelScaling(
    hero.characterData.skills.ultimate,
    hero.skillLevels?.ultimate ?? 1
  );
  const primaryTarget =
    preferredTarget && preferredTarget.hp > 0
      ? preferredTarget
      : AutoBattleAI.selectTacticalEnemyTarget(hero, aliveEnemies, ultSkillDef);
  const allTargetIds = aliveEnemies.map((e) => e.unitId);
  const ultLevelMult = getSkillEffectiveMultiplier(hero.ultimateMultiplier, hero.skillLevels?.ultimate ?? 1);
  const effectiveSkillMult = ultLevelMult * (1 + hero.ultDmgBonus);
  const vfx = hero.ultimateVfx || 'FireDragonWave';

  let refundedEnergy = 0;
  // ArcaneMystic 3-Piece Set Passive: Refund +15% Energy immediately after skill/ultimate cast
  if (hero.activeGearSet === 'ArcaneMystic') {
    refundedEnergy += 15;
    spawnDamagePopup(world, hero.x, hero.y - 8, 15, false, 'คืนพลังงาน +15%', true, 'มนตราหวนคืน!');
  }
  // Trait Skill Cooldown Reduction %: convert cooldown reduction directly into starting Energy
  if (hero.skillCooldownRedPct > 0) {
    refundedEnergy += Math.round(100 * hero.skillCooldownRedPct);
  }
  hero.energy = Math.min(95, refundedEnergy);
  hero.attackTimer = 0;
  hero.busyElapsed = 0;

  // ==================== CASE A: < UR (R / SR / SSR) -> ACTIVE SKILL (0.60s) ====================
  if (hero.rarity !== 'UR' && hero.rarity !== 'SECRET' && vfx !== 'SolarEclipseCataclysm') {
    hero.state = 'WINDUP';
    hero.stateDuration = ACTIVE_SKILL_WINDUP_SEC;
    hero.stateTimer = ACTIVE_SKILL_WINDUP_SEC;
    hero.castKind = 'SKILL';
    hero.isUltimateStrike = false;

    const isLinePierce = hero.ultimateTargetType === 'LinePierce';
    hero.pendingAction = {
      kind: hero.attackType === 'Ranged' ? 'RANGED_SKILL' : 'MELEE_SKILL',
      castKind: 'SKILL',
      targetUnitId: primaryTarget.unitId,
      allTargetIds: isLinePierce ? allTargetIds.slice(0, 2) : [primaryTarget.unitId],
      skillMult: effectiveSkillMult,
      defIgnore: ultSkillDef.defIgnore ?? 0,
      isUltimate: false,
      isLinePierce,
      ultimateVfx: vfx,
      teamHeal: hero.ultimateTargetType === 'TeamHealAndStrike',
      rpgSkill: ultSkillDef,
    };

    if (hero.rarity !== 'R') {
      soundFX.playHeroSkillSfx({
        heroId: hero.heroId,
        rarity: hero.rarity,
        element: hero.element,
        ultimateVfx: hero.ultimateVfx,
        attackType: hero.attackType,
      });
    } else if (hero.attackType === 'Ranged') {
      soundFX.playRangedShot();
    } else {
      soundFX.playMeleeSlash(false);
    }
    if (onCutIn) {
      onCutIn({
        heroId: hero.heroId || 'GoldenWarrior',
        heroNameThai: hero.nameThai,
        skillNameThai: hero.ultimateNameThai || 'สกิลไม้ตาย!',
        element: hero.element,
        vfxType: vfx,
      });
    }
    return true;
  }

  // ==================== CASE B: UR ONLY -> TRUE ULTIMATE (1.30s) ====================
  hero.state = 'WINDUP';
  hero.stateDuration = ULTIMATE_WINDUP_SEC;
  hero.stateTimer = ULTIMATE_WINDUP_SEC;
  hero.castKind = 'ULTIMATE';
  hero.isUltimateStrike = true;

  world.ultDimDuration = ULTIMATE_DIM_TOTAL_SEC;
  world.ultDimTimer = ULTIMATE_DIM_TOTAL_SEC;
  world.ultCasterUnitId = hero.unitId;

  hero.pendingAction = {
    kind: hero.attackType === 'Ranged' ? 'RANGED_ULT' : 'MELEE_ULT',
    castKind: 'ULTIMATE',
    targetUnitId: primaryTarget.unitId,
    allTargetIds,
    skillMult: effectiveSkillMult,
    defIgnore: hero.defIgnore || ultSkillDef.defIgnore || 0.25,
    isUltimate: true,
    ultimateVfx: vfx,
    teamHeal: hero.ultimateTargetType === 'TeamHealAndStrike',
    rpgSkill: ultSkillDef,
  };

  soundFX.playHeroSkillSfx({
    heroId: hero.heroId,
    rarity: hero.rarity,
    element: hero.element,
    ultimateVfx: hero.ultimateVfx,
    attackType: hero.attackType,
  });
  if (onCutIn) {
    onCutIn({
      heroId: hero.heroId || 'ShadowMonarch',
      heroNameThai: hero.nameThai,
      skillNameThai: hero.ultimateNameThai || 'ท่าอัลติเมท!',
      element: hero.element,
      vfxType: vfx,
    });
  }
  return true;
}

// Manual Ultimate trigger (hero portrait click or hotkey 1-5):
// Enqueues the hero's Ultimate into the 3-slot Skill Queue so animations never overlap!
export function triggerHeroUltimate(
  world: CombatWorldState,
  slotIndex: number,
  _onCutIn?: (payload: UltimateCutInCallbackPayload) => void,
  _forceInterruptNormal = false
): boolean {
  return enqueueHeroSkill(world, slotIndex, 'ULTIMATE', false);
}

// Transition out of WINDUP:
// - Normal Ranged: Stay at home slot -> STRIKE (Col 2, 0.18s) firing fast single projectile + 6px recoil
// - Normal Melee: Enter DASH_IN (Col 4, 0.14s) to target front edge
// - Active Skill Ranged (< UR): Stay at home slot -> STRIKE (Col 2, 0.22s) firing compact boosted elemental projectile (Line Pierce for SSR)
// - Active Skill Melee (< UR): Enter DASH_IN (Col 4, 0.12s) to target front edge -> STRIKE (0.22s) -> FOLLOW_THROUGH (0.12s) -> DASH_BACK (0.15s)
// - True Ultimate Ranged (UR ONLY): Stay at home slot -> Massive Full-Screen UR VFX (STRIKE Col 2, 0.40s, 1.25x scale)
// - True Ultimate Melee (UR ONLY): Enter DASH_IN (Col 4, 0.15s) to center-front (186, 126) w/ glowing afterimages
function onWindupComplete(world: CombatWorldState, unit: CombatUnit) {
  const action = unit.pendingAction;
  if (!action) {
    resetUnitToIdle(unit);
    return;
  }

  const enemiesPool = unit.isEnemy ? world.heroes : world.enemies;
  const aliveTargets = enemiesPool.filter((u) => u.hp > 0);
  if (aliveTargets.length === 0) {
    resetUnitToIdle(unit);
    return;
  }

  let primary = findUnitById(world, action.targetUnitId);
  if (!primary || primary.hp <= 0) {
    primary = aliveTargets[0];
    action.targetUnitId = primary.unitId;
  }

  const elemColor = ELEMENT_INFO[unit.element].colorHex;

  // ELEMENTAL RAID BOSS SKILL 2 (Signature Skill) & SKILL 3 (Calamity Ultimate)
  if (action.kind === 'BOSS_SKILL_2' || action.kind === 'BOSS_CALAMITY_ULT') {
    unit.x = unit.homeX - 8;
    unit.y = unit.homeY;
    executeBossSpecialRelease(world, unit, action);
    return;
  }

  // RANGED BASIC (Fast Single-Target): Col 2 STRIKE (0.18s) + fast small projectile
  if (action.kind === 'RANGED_BASIC') {
    unit.x = unit.homeX;
    unit.y = unit.homeY;
    unit.state = 'STRIKE';
    unit.stateDuration = NORMAL_RANGED_STRIKE_SEC;
    unit.stateTimer = NORMAL_RANGED_STRIKE_SEC;
    unit.castKind = 'NORMAL';
    unit.isUltimateStrike = false;
    unit.rangedRecoilX = unit.facing === 'right' ? -6 : 6;
    unit.pendingAction = null;

    if (!unit.isEnemy) soundFX.playRangedShot();

    const muzzle = getMuzzleCoordinate(unit);
    const ang = Math.atan2(primary.y - muzzle.y, primary.x - muzzle.x);
    const isLelouch = unit.heroId === 'LelouchViBritannia';
    const isAstraea = !unit.isEnemy && unit.heroId === 'AstraeaGoddess';

    // Astraea Normal Attack (แสงพิพากษาบริสุทธิ์): Balanced heal for lowest-HP ally (~35% reduced from 45% to 29% ATK)
    if (isAstraea) {
      const aliveAllies = world.heroes.filter((h) => h.hp > 0);
      if (aliveAllies.length > 0) {
        const lowestAlly = aliveAllies.reduce((best, cur) =>
          cur.hp / Math.max(1, cur.maxHP) < best.hp / Math.max(1, best.maxHP) ? cur : best
        );
        const antiHealMult = lowestAlly.antiHealTimer > 0 ? 0.5 : 1.0;
        const healPowerMult = (1 + (unit.healShieldPct ?? 0)) * 1.15;
        const healAmt = Math.max(1, Math.floor(unit.atk * 0.29 * antiHealMult * healPowerMult));
        lowestAlly.hp = Math.min(lowestAlly.maxHP, lowestAlly.hp + healAmt);
        if (unit.heroId) {
          ensureHeroBattleStats(world, unit.heroId).healingDone += healAmt;
        }
        spawnDamagePopup(world, lowestAlly.x, lowestAlly.y - 6, healAmt, false, 'แสงรักษา', true, null);
      }
    }

    world.projectiles.push({
      id: world.nextVfxId++,
      attackerUnitId: unit.unitId,
      targetUnitId: primary.unitId,
      fromEnemy: unit.isEnemy,
      x: muzzle.x,
      y: muzzle.y,
      angle: ang,
      speed: isLelouch ? 310 : isAstraea ? 295 : 280,
      radius: isLelouch || isAstraea ? 5 : 4,
      style: unit.projectileStyle === 'None' ? 'EnergyOrb' : unit.projectileStyle,
      color: isLelouch ? '#E11D48' : isAstraea ? '#FACC15' : elemColor,
      coreColor: isLelouch ? '#FDE047' : '#FFFFFF',
      castKind: 'NORMAL',
      isUltimate: false,
      skillMult: action.skillMult,
      defIgnore: action.defIgnore,
      age: 0,
      maxLife: 1.6,
      trail: [{ x: muzzle.x, y: muzzle.y }],
      rpgSkill: action.rpgSkill,
    });
    return;
  }

  // RANGED ACTIVE SKILL (< UR or Turn-Based Active Skill): Compact fast boosted skill orb (NO giant beam, NO dim, NO shake)
  if (action.kind === 'RANGED_SKILL') {
    unit.x = unit.homeX;
    unit.y = unit.homeY;
    unit.state = 'STRIKE';
    unit.stateDuration = ACTIVE_SKILL_STRIKE_SEC; // 0.22s
    unit.stateTimer = ACTIVE_SKILL_STRIKE_SEC;
    unit.castKind = 'SKILL';
    unit.isUltimateStrike = false;
    unit.rangedRecoilX = unit.facing === 'right' ? -6 : 6;
    unit.pendingAction = null;

    if (!unit.isEnemy) soundFX.playRangedShot();

    const skillDef = action.rpgSkill ?? unit.characterData.skills.activeSkill;

    // Support & Utility effects for Ranged Active Skills (Heals, Cleanse, Team Buffs)
    if (!unit.isEnemy && (action.teamHeal || (skillDef.healRatio && skillDef.healRatio > 0))) {
      const isElena = unit.heroId === 'ElenaSaintess';
      const basePct = skillDef.healRatio ?? (isElena ? 0.18 : 0.12);
      const healPowerMult = 1 + (unit.healShieldPct ?? 0);
      for (const ally of world.heroes) {
        if (ally.hp <= 0) continue;
        if (isElena) {
          StatusEffectManager.cleanseDebuffs(ally, 2);
          ally.burnTimer = 0;
          ally.slowTimer = 0;
          ally.blindTimer = 0;
          ally.silenceTimer = 0;
          ally.defBreakTimer = 0;
          ally.antiHealTimer = 0;
        }
        const antiHealMult = ally.antiHealTimer > 0 ? 0.5 : 1.0;
        const astraeaHealRecvMult = world.heroes.some(
          (h) => h.hp > 0 && h.heroId === 'AstraeaGoddess'
        )
          ? 1.15
          : 1.0;
        const healAmt = Math.max(
          1,
          Math.floor(ally.maxHP * basePct * antiHealMult * healPowerMult * astraeaHealRecvMult)
        );
        ally.hp = Math.min(ally.maxHP, ally.hp + healAmt);
        if (unit.heroId) {
          ensureHeroBattleStats(world, unit.heroId).healingDone += healAmt;
        }
        spawnDamagePopup(
          world,
          ally.x,
          ally.y - 6,
          healAmt,
          false,
          isElena ? 'ล้างดีบัฟ' : skillDef.nameThai,
          true,
          null
        );
      }
    } else if (!unit.isEnemy && (unit.heroId === 'NoahBard' || unit.heroId === 'FalconSky')) {
      for (const ally of world.heroes) {
        if (ally.hp <= 0) continue;
        StatusEffectManager.applyStatus(ally, { type: 'ATK_UP', duration: 2, value: 0.15, applyTo: 'ALL_ALLIES' }, unit);
      }
      spawnDamagePopup(world, unit.x, unit.y - 10, 15, false, 'ATK+15%', true, 'ปลุกพลังทีม!');
    }

    const muzzle = getMuzzleCoordinate(unit);
    const ang = Math.atan2(primary.y - muzzle.y, primary.x - muzzle.x);
    const pierceTarget = action.isLinePierce
      ? aliveTargets.find((u) => u.unitId !== primary!.unitId)
      : undefined;

    world.projectiles.push({
      id: world.nextVfxId++,
      attackerUnitId: unit.unitId,
      targetUnitId: primary.unitId,
      pierceTargetId: pierceTarget?.unitId,
      fromEnemy: unit.isEnemy,
      x: muzzle.x,
      y: muzzle.y,
      angle: ang,
      speed: 320,
      radius: 6, // Compact energized skill blast (not full-screen)
      style: unit.projectileStyle === 'None' ? 'EnergyOrb' : unit.projectileStyle,
      color: elemColor,
      coreColor: '#FEF08A',
      castKind: 'SKILL',
      isUltimate: false,
      ultimateVfx: action.ultimateVfx,
      skillMult: action.skillMult,
      defIgnore: action.defIgnore,
      age: 0,
      maxLife: 1.6,
      trail: [{ x: muzzle.x, y: muzzle.y }],
      rpgSkill: skillDef,
    });
    return;
  }

  // RANGED TRUE ULTIMATE (UR ONLY + Aurelia SolarEclipseCataclysm)
  if (action.kind === 'RANGED_ULT') {
    unit.x = unit.homeX + (unit.facing === 'right' ? 10 : -10);
    unit.y = unit.homeY;
    executeMassiveUltimateRelease(world, unit, action);
    return;
  }

  // MELEE TRUE ULTIMATE (UR ONLY: Jinwoo / Killua / Sasuke — 0.15s Dash to center-front)
  if (action.kind === 'MELEE_ULT') {
    unit.state = 'DASH_IN';
    unit.stateDuration = ULTIMATE_MELEE_DASH_IN_SEC;
    unit.stateTimer = ULTIMATE_MELEE_DASH_IN_SEC;
    unit.castKind = 'ULTIMATE';
    unit.isUltimateStrike = true;
    unit.dashStartX = unit.homeX;
    unit.dashStartY = unit.homeY;
    unit.dashDestX = unit.facing === 'right' ? ULTIMATE_MELEE_STAGE_X : WORLD_W - ULTIMATE_MELEE_STAGE_X;
    unit.dashDestY = ULTIMATE_MELEE_STAGE_Y;
    unit.afterimagesSpawned = 0;
    return;
  }

  // MELEE ACTIVE SKILL (< UR — 0.12s fast Dash to target front edge)
  if (action.kind === 'MELEE_SKILL') {
    // Tank / Fighter self-shield & lifesteal skill perks for new R/SR melee heroes
    if (!unit.isEnemy && unit.heroId) {
      const shieldPct =
        unit.heroId === 'IgnisGeneral'
          ? 0.22
          : unit.heroId === 'BronSentinel'
            ? 0.16
            : unit.heroId === 'GaleGlacier'
              ? 0.15
              : unit.heroId === 'ArthurSquire'
                ? 0.14
                : 0;
      if (shieldPct > 0) {
        const shieldAmt = Math.max(
          1,
          Math.floor(unit.maxHP * shieldPct * (1 + (unit.healShieldPct ?? 0)))
        );
        unit.shieldHp = Math.min(unit.maxHP, unit.shieldHp + shieldAmt);
        unit.maxShieldHp = Math.max(unit.maxShieldHp, unit.shieldHp);
        ensureHeroBattleStats(world, unit.heroId).healingDone += shieldAmt;
        spawnDamagePopup(world, unit.x, unit.y - 10, shieldAmt, false, 'โล่ป้องกัน', true, null);
      } else if (unit.heroId === 'WolfBerserker') {
        const healAmt = Math.max(1, Math.floor(unit.maxHP * 0.18));
        unit.hp = Math.min(unit.maxHP, unit.hp + healAmt);
        ensureHeroBattleStats(world, unit.heroId).healingDone += healAmt;
        spawnDamagePopup(world, unit.x, unit.y - 10, healAmt, false, 'ดูดเลือดคลั่ง', true, null);
      }
    }
    const dest = getMeleeFrontEdge(unit, primary);
    unit.state = 'DASH_IN';
    unit.stateDuration = ACTIVE_SKILL_MELEE_DASH_IN_SEC; // 0.12s
    unit.stateTimer = ACTIVE_SKILL_MELEE_DASH_IN_SEC;
    unit.castKind = 'SKILL';
    unit.isUltimateStrike = false;
    unit.dashStartX = unit.homeX;
    unit.dashStartY = unit.homeY;
    unit.dashDestX = dest.x;
    unit.dashDestY = dest.y;
    unit.afterimagesSpawned = 0;
    return;
  }

  // MELEE BASIC (Fast Single-Target Hit-and-Run: 0.14s DASH_IN using Col 4 DASH)
  const dest = getMeleeFrontEdge(unit, primary);
  unit.state = 'DASH_IN';
  unit.stateDuration = NORMAL_MELEE_DASH_IN_SEC;
  unit.stateTimer = NORMAL_MELEE_DASH_IN_SEC;
  unit.castKind = 'NORMAL';
  unit.isUltimateStrike = false;
  unit.dashStartX = unit.homeX;
  unit.dashStartY = unit.homeY;
  unit.dashDestX = dest.x;
  unit.dashDestY = dest.y;
  unit.afterimagesSpawned = 0;
}

// Transition from DASH_IN -> STRIKE:
// - Normal Melee: Single-target slash (Col 2, 0.14s) -> DASH_BACK (Col 0, 0.16s)
// - Active Skill Melee (< UR): Compact elemental slash + "สกิล!" (Col 2, 0.22s; SSR hits 1 line-pierce secondary target) -> FOLLOW_THROUGH (0.12s) -> DASH_BACK (0.15s)
// - True Ultimate Melee (UR ONLY): Massive Full-Screen UR AoE (Col 2, 0.40s, 1.25x scale) -> FOLLOW_THROUGH (0.33s) -> DASH_BACK
function onMeleeDashInComplete(world: CombatWorldState, unit: CombatUnit) {
  const action = unit.pendingAction;
  const isUlt = Boolean(action?.castKind === 'ULTIMATE' || unit.isUltimateStrike);
  const isSkill = Boolean(action?.castKind === 'SKILL' || unit.castKind === 'SKILL');

  unit.x = unit.dashDestX;
  unit.y = unit.dashDestY;

  if (isUlt && action) {
    executeMassiveUltimateRelease(world, unit, action);
    return;
  }

  const elemColor = ELEMENT_INFO[unit.element].colorHex;
  const slashX = unit.x + (unit.facing === 'right' ? 18 : -18);
  const slashY = unit.y - 2;

  if (isSkill && action) {
    // Active Skill Melee Strike (< UR: 0.22s, compact elemental slash + "สกิล!" popup, NO screen shake)
    unit.state = 'STRIKE';
    unit.castKind = 'SKILL';
    unit.isUltimateStrike = false;
    unit.stateDuration = ACTIVE_SKILL_STRIKE_SEC; // 0.22s
    unit.stateTimer = ACTIVE_SKILL_STRIKE_SEC;

    spawnSlashArc(world, slashX, slashY, unit.facing, elemColor, 'SKILL');

    const fallbackPool = unit.isEnemy ? world.heroes : world.enemies;
    const alivePool = fallbackPool.filter((u) => u.hp > 0);
    let primary = findUnitById(world, action.targetUnitId);
    if (!primary || primary.hp <= 0) {
      primary = alivePool[0];
    }
    if (primary) {
      const skillDef = action.rpgSkill ?? unit.characterData.skills.activeSkill;
      applyImpactDamage(
        world,
        unit,
        primary,
        action.skillMult,
        'SKILL',
        true,
        action.defIgnore,
        skillDef.nameThai || 'สกิล!',
        skillDef,
        true
      );

      // SSR Line Pierce or ALL_ENEMIES activeSkill: strikes a secondary enemy behind/adjacent
      if (action.isLinePierce || skillDef.targetType === 'ALL_ENEMIES') {
        const secondary = alivePool.find((u) => u.unitId !== primary!.unitId);
        if (secondary) {
          spawnSlashArc(world, secondary.x - 10, secondary.y - 2, unit.facing, elemColor, 'SKILL');
          applyImpactDamage(
            world,
            unit,
            secondary,
            action.skillMult * 0.72,
            'SKILL',
            true,
            action.defIgnore,
            'ทะลวง!',
            skillDef,
            true
          );
        }
      }
    }
    unit.pendingAction = null;
    return;
  }

  // Normal Melee Strike (0.14s, single target, crisp small slash)
  unit.state = 'STRIKE';
  unit.castKind = 'NORMAL';
  unit.isUltimateStrike = false;
  unit.stateDuration = NORMAL_MELEE_STRIKE_SEC;
  unit.stateTimer = NORMAL_MELEE_STRIKE_SEC;

  const isLinYuexin = unit.heroId === 'LinYuexin';
  spawnSlashArc(world, slashX, slashY, unit.facing, isLinYuexin ? '#2DD4BF' : elemColor, 'NORMAL');
  if (isLinYuexin) {
    // Rapid twin jade wind-blade slash arcs ("เพลงกระบี่สายลมพลิ้ว")
    spawnSlashArc(world, slashX + 6, slashY - 5, unit.facing, '#A7F3D0', 'NORMAL');
  }

  if (action) {
    let tgt = findUnitById(world, action.targetUnitId);
    if (!tgt || tgt.hp <= 0) {
      const fallbackPool = unit.isEnemy ? world.heroes : world.enemies;
      tgt = fallbackPool.find((u) => u.hp > 0);
    }
    if (tgt) {
      if (isLinYuexin) {
        // Multi-hit jade wind-blade flurry (2 swift hits totaling 1.2x) + +10% ASPD stack (up to 3x = +30%)
        applyImpactDamage(world, unit, tgt, action.skillMult * 0.65, 'NORMAL', true, 0, null);
        if (tgt.hp > 0) {
          applyImpactDamage(world, unit, tgt, action.skillMult * 0.55, 'NORMAL', true, 0, null);
        }
        const prevStacks = unit.aspdStacks ?? 0;
        const nextStacks = Math.min(3, prevStacks + 1);
        unit.aspdStacks = nextStacks;
        if (nextStacks > prevStacks) {
          spawnDamagePopup(
            world,
            unit.x,
            unit.y - 10,
            nextStacks * 10,
            false,
            `ASPD +${nextStacks * 10}%`,
            true,
            `วายุ×${nextStacks}`
          );
        }
      } else {
        applyImpactDamage(world, unit, tgt, action.skillMult, 'NORMAL', true, 0, null);
      }
    }
    unit.pendingAction = null;
  }
}

export interface WorldBossFinishPayload {
  damageDealt: number;
  bossDefeated: boolean;
  timeRemaining: number;
  squadWiped: boolean;
}

export interface StepWorldOptions {
  dt: number; // scaled delta time (seconds)
  autoBattle: boolean;
  onCutIn?: (payload: UltimateCutInCallbackPayload) => void;
  onBossWarning?: (payload: BossWarningCallbackPayload) => void;
  onEnemyKilled?: (isBoss: boolean) => void;
  onWaveWin: () => void;
  onWaveLose: () => void;
  onWorldBossFinish?: (result: WorldBossFinishPayload) => void;
}

export function stepCombatWorld(world: CombatWorldState, opts: StepWorldOptions): void {
  if (world.mode === 'WorldBoss' && world.worldBossCompleted) {
    return;
  }
  const dt = Math.min(0.05, opts.dt);
  world.waveElapsed += dt;
  if (world.stageRunTimer > 0) {
    world.stageRunTimer = Math.max(0, world.stageRunTimer - dt);
  }
  if (world.mode === 'WorldBoss') {
    world.worldBossTimeLeft = Math.max(0, world.worldBossTimeLeft - dt);
    const elapsedSec = Math.max(0, WORLD_BOSS_CONFIG.raidDurationSec - world.worldBossTimeLeft);
    const targetEnrageStacks = Math.min(4, Math.floor(elapsedSec / 15));
    const wbUnit = world.enemies.find((e) => e.isWorldBoss && e.hp > 0);
    if (wbUnit && wbUnit.bossEnrageTier < targetEnrageStacks) {
      wbUnit.bossEnrageTier = targetEnrageStacks;
      wbUnit.atk = Math.round(WORLD_BOSS_BASE_ATK * (1 + wbUnit.bossEnrageTier * 0.25));
      world.screenShakeTimer = Math.max(world.screenShakeTimer, 0.45);
      world.screenShakeIntensity = Math.max(world.screenShakeIntensity, 6.5);
      soundFX.playBossWarningHorn();
      spawnDamagePopup(
        world,
        wbUnit.x,
        wbUnit.y - 24,
        wbUnit.bossEnrageTier * 25,
        false,
        `ATK +${wbUnit.bossEnrageTier * 25}%`,
        false,
        `คลั่งขั้นที่ ${wbUnit.bossEnrageTier}!`
      );
    }
  }

  // Snapshot alive enemies at tick start so we detect every kill reliably (melee/ranged/ult/burn)
  const aliveEnemyIdsBefore = opts.onEnemyKilled
    ? new Set(world.enemies.filter((e) => e.hp > 0).map((e) => e.unitId))
    : null;

  if (world.screenShakeTimer > 0) {
    world.screenShakeTimer = Math.max(0, world.screenShakeTimer - dt);
  }
  if (world.ultWhiteFlashTimer > 0) {
    world.ultWhiteFlashTimer = Math.max(0, world.ultWhiteFlashTimer - dt);
  }
  if (world.ultDimTimer > 0) {
    world.ultDimTimer = Math.max(0, world.ultDimTimer - dt);
    if (world.ultDimTimer === 0) {
      world.ultCasterUnitId = null;
    }
  }

  const allUnits = [...world.heroes, ...world.enemies];

  // 1. Update every unit's explicit animation state machine + anti-freeze watchdog + independent hit-flash/jitter
  for (const unit of allUnits) {
    unit.idlePhase += dt;

    // Independent white hit-flash timer
    if (unit.hitFlashTimer > 0) {
      unit.hitFlashTimer = Math.max(0, unit.hitFlashTimer - dt);
    }

    // Independent crisp 6px knockback jitter oscillation (never touches unit.state!)
    if (unit.hitJitterTimer > 0) {
      unit.hitJitterTimer = Math.max(0, unit.hitJitterTimer - dt);
      const jitterSpan = unit.isWorldBoss ? 0.28 : HIT_JITTER_SEC;
      const frac = Math.min(1, Math.max(0, 1 - unit.hitJitterTimer / jitterSpan));
      const dir = unit.facing === 'right' ? -1 : 1;
      unit.hitJitterX = dir * Math.cos(frac * Math.PI * 2.5) * 6 * (1 - frac);
      if (unit.hitJitterTimer === 0) {
        unit.hitJitterX = 0;
      }
    } else {
      unit.hitJitterX = 0;
    }

    if (unit.hp <= 0) {
      resetUnitToIdle(unit);
      continue;
    }

    if (unit.invulnTimer > 0) {
      unit.invulnTimer = Math.max(0, unit.invulnTimer - dt);
    }

    // Status Effects Tick (Legacy fallback timers — Burn skips if managed by StatusEffectManager)
    if (unit.burnTimer > 0) {
      unit.burnTimer = Math.max(0, unit.burnTimer - dt);
      if (!StatusEffectManager.hasStatus(unit, 'BURN')) {
        unit.burnTickAccum += dt;
        if (unit.burnTickAccum >= 0.75) {
          unit.burnTickAccum = 0;
          const burnDmg = Math.max(5, Math.floor(unit.burnDps * 0.75));
          const { invulnBlocked } = applyRawHpLossWithShieldAndArchangel(world, unit, burnDmg, 'เผาไหม้');
          if (!invulnBlocked) {
            if (unit.isEnemy) {
              world.questDamageBuffer += burnDmg;
              if (unit.burnSourceHeroId) {
                ensureHeroBattleStats(world, unit.burnSourceHeroId).damageDealt += burnDmg;
              }
            }
            unit.hitFlashTimer = Math.max(unit.hitFlashTimer, 0.08);
            spawnDamagePopup(world, unit.x, unit.y - 6, burnDmg, false, 'เผาไหม้', false, null);
          }
          if (unit.hp <= 0) {
            resetUnitToIdle(unit);
            continue;
          }
        }
      }
    }
    if (unit.slowTimer > 0) unit.slowTimer = Math.max(0, unit.slowTimer - dt);
    if (unit.blindTimer > 0) unit.blindTimer = Math.max(0, unit.blindTimer - dt);
    if (unit.silenceTimer > 0) unit.silenceTimer = Math.max(0, unit.silenceTimer - dt);
    if (unit.defBreakTimer > 0) {
      unit.defBreakTimer = Math.max(0, unit.defBreakTimer - dt);
      if (unit.defBreakTimer === 0) {
        unit.defBreakPct = 0;
      }
    }
    if (unit.antiHealTimer > 0) unit.antiHealTimer = Math.max(0, unit.antiHealTimer - dt);
    if (unit.stunTimer > 0) unit.stunTimer = Math.max(0, unit.stunTimer - dt);
    if (unit.atkBuffTimer > 0) {
      unit.atkBuffTimer = Math.max(0, unit.atkBuffTimer - dt);
      if (unit.atkBuffTimer === 0) {
        unit.atkBuffPct = 0;
        unit.critDmgBuffAdd = 0;
        unit.critRateBuffAdd = 0;
      }
    }

    // Astraea Passive (สมดุลแห่งสวรรค์): Cleanse 1 debuff from the team every 8 seconds
    if (!unit.isEnemy && unit.heroId === 'AstraeaGoddess' && unit.hp > 0) {
      unit.astraeaCleanseTimer += dt;
      if (unit.astraeaCleanseTimer >= 8.0) {
        unit.astraeaCleanseTimer = 0;
        let cleansedAny = false;
        for (const ally of world.heroes) {
          if (ally.hp <= 0) continue;
          const rpgCleansed = StatusEffectManager.cleanseDebuffs(ally, 1);
          if (rpgCleansed.length > 0) cleansedAny = true;
          if (ally.stunTimer > 0) {
            ally.stunTimer = 0;
            cleansedAny = true;
          } else if (ally.silenceTimer > 0) {
            ally.silenceTimer = 0;
            cleansedAny = true;
          } else if (ally.antiHealTimer > 0) {
            ally.antiHealTimer = 0;
            cleansedAny = true;
          } else if (ally.defBreakTimer > 0) {
            ally.defBreakTimer = 0;
            ally.defBreakPct = 0;
            cleansedAny = true;
          } else if (ally.burnTimer > 0) {
            ally.burnTimer = 0;
            cleansedAny = true;
          } else if (ally.blindTimer > 0) {
            ally.blindTimer = 0;
            cleansedAny = true;
          } else if (ally.slowTimer > 0) {
            ally.slowTimer = 0;
            cleansedAny = true;
          }
        }
        if (cleansedAny) {
          spawnDamagePopup(world, unit.x, unit.y - 12, 1, false, 'สมดุลสวรรค์ · ล้างดีบัฟ', true, 'ล้างดีบัฟ!');
        }
      }
    }

    // Anti-Freeze Watchdog: never allow a unit to remain stuck outside IDLE/VICTORY
    if (unit.state !== 'IDLE' && unit.state !== 'VICTORY') {
      unit.busyElapsed += dt;
      if (unit.busyElapsed >= WATCHDOG_MAX_BUSY_SEC) {
        resetUnitToIdle(unit);
        continue;
      }
    } else {
      unit.busyElapsed = 0;
    }

    // Explicit State Machine
    if (unit.state === 'WINDUP') {
      unit.stateTimer -= dt;
      const dur = Math.max(0.05, unit.stateDuration);
      const progress = Math.min(1, 1 - Math.max(0, unit.stateTimer) / dur);
      const pullDir = unit.facing === 'right' ? -1 : 1;
      const pullDist = unit.isUltimateStrike ? 7 : 4;
      unit.x = unit.homeX + pullDir * Math.sin(progress * Math.PI * 0.5) * pullDist;
      unit.y = unit.homeY;

      // Rising elemental aura particles during Ultimate WINDUP
      if (unit.isUltimateStrike) {
        unit.smokeEmitTimer -= dt;
        if (unit.smokeEmitTimer <= 0) {
          unit.smokeEmitTimer = 0.055;
          const elemColor = ELEMENT_INFO[unit.element].colorHex;
          world.smokeSparks.push({
            id: world.nextVfxId++,
            x: unit.x + (Math.random() - 0.5) * 26,
            y: unit.y + 12 + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 10,
            vy: -38 - Math.random() * 28,
            size: Math.random() > 0.4 ? 2 : 3,
            color: Math.random() > 0.35 ? elemColor : '#FFFFFF',
            isSmoke: false,
            age: 0,
            maxLife: 0.34,
          });
        }
      }

      if (unit.stateTimer <= 0) {
        onWindupComplete(world, unit);
      }
    } else if (unit.state === 'DASH_IN') {
      // Normal melee dynamically tracks enemy front edge; Ultimate melee dashes to center-front
      if (unit.pendingAction && !unit.isUltimateStrike) {
        const tgt = findUnitById(world, unit.pendingAction.targetUnitId);
        if (tgt && tgt.hp > 0) {
          const edge = getMeleeFrontEdge(unit, tgt);
          unit.dashDestX = edge.x;
          unit.dashDestY = edge.y;
        }
      }

      unit.stateTimer -= dt;
      const dur = Math.max(0.05, unit.stateDuration);
      const progress = Math.min(1, 1 - Math.max(0, unit.stateTimer) / dur);
      const ease = 1 - Math.pow(1 - progress, 2);

      unit.x = unit.dashStartX + (unit.dashDestX - unit.dashStartX) * ease;
      unit.y = unit.dashStartY + (unit.dashDestY - unit.dashStartY) * ease;

      // Spawn fading Col 4 DASH afterimages (2 for normal, 4 glowing elemental for Ultimate)
      if (unit.isUltimateStrike) {
        const thresholds = [0.18, 0.4, 0.62, 0.82];
        if (
          unit.afterimagesSpawned < thresholds.length &&
          progress >= thresholds[unit.afterimagesSpawned]
        ) {
          unit.afterimagesSpawned++;
          spawnDashAfterimage(world, unit, true);
        }
      } else {
        if (unit.afterimagesSpawned === 0 && progress >= 0.3) {
          unit.afterimagesSpawned = 1;
          spawnDashAfterimage(world, unit, false);
        } else if (unit.afterimagesSpawned === 1 && progress >= 0.65) {
          unit.afterimagesSpawned = 2;
          spawnDashAfterimage(world, unit, false);
        }
      }

      if (unit.stateTimer <= 0) {
        onMeleeDashInComplete(world, unit);
      }
    } else if (unit.state === 'STRIKE') {
      unit.stateTimer -= dt;
      const dur = Math.max(0.05, unit.stateDuration);
      const progress = Math.min(1, 1 - Math.max(0, unit.stateTimer) / dur);

      const isAtEnemy = Math.hypot(unit.x - unit.homeX, unit.y - unit.homeY) > 12;
      if (!isAtEnemy && unit.rangedRecoilX !== 0) {
        const recoilDir = unit.facing === 'right' ? -1 : 1;
        unit.rangedRecoilX = recoilDir * (unit.isUltimateStrike ? 7 : 6) * Math.max(0, 1 - progress * 1.4);
      }

      if (unit.stateTimer <= 0) {
        unit.rangedRecoilX = 0;

        if (unit.isUltimateStrike) {
          // UR True Ultimate STRIKE (Col 2, 0.40s) -> FOLLOW_THROUGH (Col 3, 0.33s) with dissipating embers & smoke!
          unit.state = 'FOLLOW_THROUGH';
          unit.stateDuration = ULTIMATE_FOLLOW_THROUGH_SEC;
          unit.stateTimer = ULTIMATE_FOLLOW_THROUGH_SEC;
          unit.smokeEmitTimer = 0;
          const elemColor = ELEMENT_INFO[unit.element].colorHex;
          spawnSmokeSparks(world, unit.x + (unit.facing === 'right' ? 14 : -14), unit.y - 4, elemColor, 6);
          spawnSmokeSparks(world, 268, 124, elemColor, 8);
        } else if (unit.castKind === 'SKILL' || unit.isElementalRaidBoss) {
          // Active Skill (< UR) & Raid Boss attacks always play Col 3 Post-Attack recovery before returning
          unit.state = 'FOLLOW_THROUGH';
          unit.stateDuration = unit.isElementalRaidBoss ? 0.22 : ACTIVE_SKILL_FOLLOW_THROUGH_SEC;
          unit.stateTimer = unit.stateDuration;
          unit.smokeEmitTimer = 0.2;
        } else if (isAtEnemy) {
          // Normal Melee: immediately hop back to (homeX, homeY) via DASH_BACK (Col 0, 0.16s)
          unit.state = 'DASH_BACK';
          unit.stateDuration = NORMAL_MELEE_DASH_BACK_SEC;
          unit.stateTimer = NORMAL_MELEE_DASH_BACK_SEC;
          unit.dashStartX = unit.x;
          unit.dashStartY = unit.y;
          unit.dashDestX = unit.homeX;
          unit.dashDestY = unit.homeY;
        } else {
          // Normal Ranged: return cleanly to IDLE (Col 0)
          resetUnitToIdle(unit);
          unit.attackTimer = 0;
        }
      }
    } else if (unit.state === 'FOLLOW_THROUGH') {
      unit.stateTimer -= dt;
      if (unit.isUltimateStrike) {
        unit.smokeEmitTimer -= dt;
        if (unit.smokeEmitTimer <= 0) {
          unit.smokeEmitTimer = 0.08;
          const elemColor = ELEMENT_INFO[unit.element].colorHex;
          spawnSmokeSparks(world, unit.x + (unit.facing === 'right' ? 12 : -12), unit.y - 2, elemColor, 2);
        }
      }

      if (unit.stateTimer <= 0) {
        const awayFromHome = Math.hypot(unit.x - unit.homeX, unit.y - unit.homeY) > 6;
        if (awayFromHome) {
          const backSec = unit.castKind === 'SKILL' ? ACTIVE_SKILL_DASH_BACK_SEC : NORMAL_MELEE_DASH_BACK_SEC;
          unit.state = 'DASH_BACK';
          unit.stateDuration = backSec;
          unit.stateTimer = backSec;
          unit.dashStartX = unit.x;
          unit.dashStartY = unit.y;
          unit.dashDestX = unit.homeX;
          unit.dashDestY = unit.homeY;
          unit.isUltimateStrike = false;
        } else {
          resetUnitToIdle(unit);
          unit.attackTimer = 0;
        }
      }
    } else if (unit.state === 'DASH_BACK') {
      unit.stateTimer -= dt;
      const dur = Math.max(0.05, unit.stateDuration);
      const t = Math.min(1, 1 - Math.max(0, unit.stateTimer) / dur);
      const ease = t * (2 - t);
      const hopArc = Math.sin(t * Math.PI) * 12;

      unit.x = unit.dashStartX + (unit.homeX - unit.dashStartX) * ease;
      unit.y = unit.dashStartY + (unit.homeY - unit.dashStartY) * ease - hopArc;

      if (unit.stateTimer <= 0) {
        resetUnitToIdle(unit);
        unit.attackTimer = 0;
      }
    } else if (unit.state === 'STAGE_RUN') {
      unit.stateTimer -= dt;
      unit.x = unit.homeX;
      unit.y = unit.homeY;
      unit.rangedRecoilX = 0;
      unit.smokeEmitTimer -= dt;
      if (unit.smokeEmitTimer <= 0) {
        unit.smokeEmitTimer = 0.12;
        const elemColor = ELEMENT_INFO[unit.element].colorHex;
        world.smokeSparks.push({
          id: world.nextVfxId++,
          x: unit.x - 10 + (Math.random() - 0.5) * 6,
          y: unit.y + 15 + (Math.random() - 0.5) * 3,
          vx: -48 - Math.random() * 24,
          vy: -6 - Math.random() * 10,
          size: Math.random() > 0.45 ? 2 : 1.5,
          color: Math.random() > 0.35 ? '#CBD5E1' : elemColor,
          isSmoke: true,
          age: 0,
          maxLife: 0.28,
        });
      }
      if (unit.stateTimer <= 0) {
        resetUnitToIdle(unit);
      }
    } else if (unit.state === 'IDLE') {
      unit.x = unit.homeX;
      unit.y = unit.homeY;
      unit.rangedRecoilX = 0;
    }
  }

  // 2. Update Dash Afterimages & Smoke/Spark Particles
  world.afterimages = world.afterimages.filter((img) => {
    img.age += dt;
    return img.age < img.maxLife;
  });

  world.smokeSparks = world.smokeSparks.filter((pt) => {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    return pt.age < pt.maxLife;
  });

  // 3. Update Projectiles with Math.atan2 homing vector & real per-frame hitbox collision
  const survivingProjectiles: ActiveProjectile[] = [];
  for (const proj of world.projectiles) {
    proj.age += dt;
    if (proj.age >= proj.maxLife) continue;

    let target = findUnitById(world, proj.targetUnitId);
    if (!target || target.hp <= 0) {
      const pool = proj.fromEnemy ? world.heroes : world.enemies;
      const alive = pool.filter((u) => u.hp > 0);
      if (alive.length === 0) continue;
      target = alive.reduce((best, cur) => {
        const dCur = Math.hypot(cur.x - proj.x, cur.y - proj.y);
        const dBest = Math.hypot(best.x - proj.x, best.y - proj.y);
        return dCur < dBest ? cur : best;
      }, alive[0]);
      proj.targetUnitId = target.unitId;
    }

    const dx = target.x - proj.x;
    const dy = target.y - proj.y;
    const distBefore = Math.hypot(dx, dy);
    proj.angle = Math.atan2(dy, dx);

    const stepDist = proj.speed * dt;
    if (distBefore <= target.hitboxRadius + proj.radius + stepDist * 0.5) {
      const attacker = findUnitById(world, proj.attackerUnitId);
      if (attacker) {
        applyImpactDamage(
          world,
          attacker,
          target,
          proj.skillMult,
          proj.castKind,
          false,
          proj.defIgnore,
          proj.castKind === 'SKILL' ? (proj.rpgSkill?.nameThai || 'สกิล!') : null,
          proj.rpgSkill,
          true
        );
        if (proj.pierceTargetId) {
          const pierceTgt = findUnitById(world, proj.pierceTargetId);
          if (pierceTgt && pierceTgt.hp > 0 && pierceTgt.unitId !== target.unitId) {
            applyImpactDamage(
              world,
              attacker,
              pierceTgt,
              proj.skillMult * 0.72,
              'SKILL',
              false,
              proj.defIgnore,
              'ทะลวง!',
              proj.rpgSkill,
              true
            );
          }
        }
      }
      continue;
    }

    proj.x += Math.cos(proj.angle) * stepDist;
    proj.y += Math.sin(proj.angle) * stepDist;

    const distAfter = Math.hypot(target.x - proj.x, target.y - proj.y);
    if (distAfter <= target.hitboxRadius + proj.radius) {
      const attacker = findUnitById(world, proj.attackerUnitId);
      if (attacker) {
        applyImpactDamage(
          world,
          attacker,
          target,
          proj.skillMult,
          proj.castKind,
          false,
          proj.defIgnore,
          proj.castKind === 'SKILL' ? (proj.rpgSkill?.nameThai || 'สกิล!') : null,
          proj.rpgSkill,
          true
        );
        if (proj.pierceTargetId) {
          const pierceTgt = findUnitById(world, proj.pierceTargetId);
          if (pierceTgt && pierceTgt.hp > 0 && pierceTgt.unitId !== target.unitId) {
            applyImpactDamage(
              world,
              attacker,
              pierceTgt,
              proj.skillMult * 0.72,
              'SKILL',
              false,
              proj.defIgnore,
              'ทะลวง!',
              proj.rpgSkill,
              true
            );
          }
        }
      }
      continue;
    }

    proj.trail.push({ x: proj.x, y: proj.y });
    if (proj.trail.length > 5) proj.trail.shift();
    survivingProjectiles.push(proj);
  }
  world.projectiles = survivingProjectiles;

  // 4. Update Massive Layered AoE Ultimates
  world.massiveUlts = world.massiveUlts.filter((ult) => {
    ult.age += dt;
    const caster = findUnitById(world, ult.attackerUnitId);
    if (caster && caster.hp > 0 && ult.age < ult.strikeDuration) {
      const muzzle = getMuzzleCoordinate(caster);
      ult.originX = muzzle.x;
      ult.originY = muzzle.y;
    }
    return ult.age < ult.maxLife;
  });

  // 4B. Update Boss Skill 2 & Boss Calamity Ultimate VFX + Flying Loot Orbs
  world.bossSkillVfx = world.bossSkillVfx.filter((vfx) => {
    vfx.age += dt;
    return vfx.age < vfx.maxLife;
  });

  world.lootOrbs = world.lootOrbs.filter((orb) => {
    orb.age += dt;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.vy += 260 * dt; // Arcade gravity bounce
    if (orb.y >= orb.floorY) {
      orb.y = orb.floorY;
      orb.vy = -Math.abs(orb.vy) * 0.48;
      orb.vx *= 0.82;
    }
    return orb.age < orb.maxLife;
  });

  // 5. Update Slash Arcs, Impact Bursts, and Damage Popups
  world.slashes = world.slashes.filter((s) => {
    s.age += dt;
    return s.age < s.maxLife;
  });

  world.impacts = world.impacts.filter((imp) => {
    imp.age += dt;
    return imp.age < imp.maxLife;
  });

  world.popups = world.popups.filter((p) => {
    p.age += dt;
    return p.age < p.maxLife;
  });

  // 5B. Emit kill events for any enemies defeated during this tick
  if (aliveEnemyIdsBefore && opts.onEnemyKilled) {
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0 && aliveEnemyIdsBefore.has(enemy.unitId)) {
        opts.onEnemyKilled(Boolean(enemy.isBoss || enemy.isElementalRaidBoss));
      }
    }
  }

  // 6. Check Wave Win / Loss (or World Boss 60s Raid Completion)
  const aliveHeroes = world.heroes.filter((h) => h.hp > 0);
  const aliveEnemies = world.enemies.filter((e) => e.hp > 0);

  if (world.mode === 'WorldBoss') {
    if (
      !world.worldBossCompleted &&
      (world.worldBossTimeLeft <= 0 || aliveEnemies.length === 0 || aliveHeroes.length === 0)
    ) {
      world.worldBossCompleted = true;
      opts.onWorldBossFinish?.({
        damageDealt: Math.floor(world.worldBossDamageDealt),
        bossDefeated: aliveEnemies.length === 0,
        timeRemaining: world.worldBossTimeLeft,
        squadWiped: aliveHeroes.length === 0,
      });
      return;
    }
  }

  if (world.mode !== 'WorldBoss' && aliveEnemies.length === 0) {
    const hadRaidBoss = world.enemies.some((e) => e.isElementalRaidBoss);
    if (world.pendingWaveOutcome !== 'WIN') {
      world.pendingWaveOutcome = 'WIN';
      world.waveResolveTimer = hadRaidBoss ? 1.25 : 0.85;
      for (const h of aliveHeroes) {
        h.pendingAction = null;
        if (h.state === 'IDLE') {
          h.state = 'VICTORY';
          h.stateTimer = world.waveResolveTimer;
          h.stateDuration = world.waveResolveTimer;
        }
      }
    } else {
      for (const h of aliveHeroes) {
        if (h.state === 'IDLE') {
          h.state = 'VICTORY';
        }
      }
      world.waveResolveTimer -= dt;
      if (world.waveResolveTimer <= 0) {
        world.pendingWaveOutcome = 'NONE';
        opts.onWaveWin();
      }
    }
    return;
  }

  if (world.mode !== 'WorldBoss' && aliveHeroes.length === 0) {
    if (world.pendingWaveOutcome !== 'LOSE') {
      world.pendingWaveOutcome = 'LOSE';
      world.waveResolveTimer = 0.45;
    } else {
      world.waveResolveTimer -= dt;
      if (world.waveResolveTimer <= 0) {
        world.pendingWaveOutcome = 'NONE';
        opts.onWaveLose();
      }
    }
    return;
  }

  world.pendingWaveOutcome = 'NONE';

  // Drain deferred Boss Phase / Charge warnings into UI warning callback cleanly
  if (world.pendingBossWarning) {
    const warn = world.pendingBossWarning;
    world.pendingBossWarning = null;
    opts.onBossWarning?.(warn);
    soundFX.playBossWarningHorn();
  }

  // ==================== 7. PHASE 2 SEQUENTIAL TURN-BASED COMBAT CONTROLLER ====================
  // Strict state machine: IDLE -> TURN_START -> EXECUTING_ACTION -> RESOLVING_VFX -> TURN_END -> NEXT_TURN
  // Guarantees zero overlapping animations/VFX while executing queued Active/Ultimate skills cleanly between turns.

  // Prune any stale entries from the Skill Queue (dead caster, silenced, stunned, or no longer ready)
  if (world.skillQueue.length > 0) {
    world.skillQueue = world.skillQueue.filter((entry) => {
      const caster = world.heroes.find((h) => h.unitId === entry.unitId);
      if (!caster || caster.hp <= 0) return false;
      if (caster.silenceTimer > 0) return false;
      if (StatusEffectManager.hasStatus(caster, 'STUN') || caster.stunTimer > 0) return false;
      if (entry.skillType === 'ULTIMATE') {
        const cost = caster.characterData.skills.ultimate.energyCost ?? 100;
        return caster.energy >= cost;
      }
      if (entry.skillType === 'ACTIVE_2') {
        return caster.activeSkill2Cooldown <= 0;
      }
      return caster.activeSkillCooldown <= 0;
    });
  }

  // Tactical Auto-Battle AI: evaluate and enqueue up to 3 ready skills in strict priority order
  if (opts.autoBattle && world.skillQueue.length < MAX_SKILL_QUEUE_SIZE) {
    const queuedKeys = new Set(world.skillQueue.map((q) => `${q.unitId}:${q.skillType}`));
    const aiPick = AutoBattleAI.pickAutoQueueSkill(aliveHeroes, aliveEnemies, queuedKeys);
    if (aiPick) {
      enqueueHeroSkill(world, aiPick.unit.slotIndex, aiPick.skillType, true);
    }
  }

  const activeActor = world.activeTurnUnitId ? findUnitById(world, world.activeTurnUnitId) : undefined;

  if (world.turnPhase === 'IDLE') {
    const anyUnitBusy = allUnits.some((u) => u.hp > 0 && u.state !== 'IDLE');
    if (anyUnitBusy) {
      return;
    }

    // Step A: Execute the next valid Queued Skill cleanly between normal turns!
    while (world.skillQueue.length > 0) {
      const nextQueued = world.skillQueue.shift()!;
      const caster = world.heroes.find((h) => h.unitId === nextQueued.unitId);
      if (!caster || caster.hp <= 0) continue;
      if (caster.silenceTimer > 0 || StatusEffectManager.hasStatus(caster, 'STUN') || caster.stunTimer > 0) {
        continue;
      }

      let launched = false;
      if (nextQueued.skillType === 'ULTIMATE') {
        launched = launchHeroUltimateNow(
          world,
          caster,
          opts.onCutIn,
          AutoBattleAI.selectTacticalEnemyTarget(
            caster,
            aliveEnemies,
            caster.characterData.skills.ultimate
          )
        );
      } else if (nextQueued.skillType === 'ACTIVE_2' && caster.activeSkill2Cooldown <= 0) {
        launched = launchHeroActiveSkillNow(
          world,
          caster,
          AutoBattleAI.selectTacticalEnemyTarget(
            caster,
            aliveEnemies,
            caster.characterData.skills.activeSkill2
          ),
          'ACTIVE_2'
        );
      } else if (nextQueued.skillType === 'ACTIVE_1' && caster.activeSkillCooldown <= 0) {
        launched = launchHeroActiveSkillNow(
          world,
          caster,
          AutoBattleAI.selectTacticalEnemyTarget(
            caster,
            aliveEnemies,
            caster.characterData.skills.activeSkill1 ?? caster.characterData.skills.activeSkill
          ),
          'ACTIVE_1'
        );
      }

      if (launched) {
        world.activeTurnUnitId = caster.unitId;
        world.activeActionIsQueuedSkill = true;
        world.turnPhase = 'EXECUTING_ACTION';
        world.turnPhaseTimer = 0;
        refreshTurnOrderPreview(world);
        return;
      }
    }

    // Step B: Advance Speed-Based Action Value timeline to the next unit
    const nextUnit = TurnManager.advanceToNextTurn([...aliveHeroes, ...aliveEnemies]);
    if (nextUnit) {
      world.activeTurnUnitId = nextUnit.unitId;
      world.activeActionIsQueuedSkill = false;
      world.turnPhase = 'TURN_START';
      world.turnPhaseTimer = 0;
      refreshTurnOrderPreview(world);
    }
    return;
  }

  // Manual Turn Input Phase: waits for player to tap Basic / Active 1 / Active 2 / Ultimate on Right-Side Panel
  if (world.turnPhase === 'AWAITING_INPUT') {
    if (!activeActor || activeActor.hp <= 0 || activeActor.isEnemy) {
      world.turnPhase = 'TURN_END';
      world.turnPhaseTimer = 0;
      return;
    }
    // If player toggles Auto-Battle ON while waiting, immediately resume with AutoBattleAI!
    if (opts.autoBattle) {
      const decision = AutoBattleAI.chooseHeroTurnAction(
        activeActor,
        aliveHeroes,
        aliveEnemies,
        true
      );
      if (decision.useSkillType === 'ACTIVE_2' && activeActor.activeSkill2Cooldown <= 0 && activeActor.silenceTimer <= 0) {
        launchHeroActiveSkillNow(world, activeActor, decision.target, 'ACTIVE_2');
      } else if (decision.useSkillType === 'ACTIVE_1' && activeActor.activeSkillCooldown <= 0 && activeActor.silenceTimer <= 0) {
        launchHeroActiveSkillNow(world, activeActor, decision.target, 'ACTIVE_1');
      } else {
        launchHeroBasicAttackNow(world, activeActor, decision.target);
      }
      world.turnPhase = 'EXECUTING_ACTION';
      world.turnPhaseTimer = 0;
    }
    return;
  }

  if (world.turnPhase === 'TURN_START') {
    if (!activeActor || activeActor.hp <= 0) {
      world.activeTurnUnitId = null;
      world.turnPhase = 'NEXT_TURN';
      world.turnPhaseTimer = 0.04;
      refreshTurnOrderPreview(world);
      return;
    }

    const turn = beginUnitTurn(world, activeActor);
    if (!turn.canAct) {
      if (activeActor.hp > 0) {
        TurnManager.finishTurnResetAV(activeActor);
      }
      world.activeTurnUnitId = null;
      world.turnPhase = 'NEXT_TURN';
      world.turnPhaseTimer = 0.22;
      refreshTurnOrderPreview(world);
      return;
    }

    const curAliveHeroes = world.heroes.filter((h) => h.hp > 0);
    const curAliveEnemies = world.enemies.filter((e) => e.hp > 0);
    if (curAliveHeroes.length === 0 || curAliveEnemies.length === 0) {
      world.turnPhase = 'TURN_END';
      world.turnPhaseTimer = 0;
      return;
    }

    // ---- HERO NATURAL TURN ----
    if (!activeActor.isEnemy) {
      // Hybrid Turn-Based Manual Control: when Auto-Battle is OFF, pause turn cleanly for Right-Side Action Panel input!
      if (!opts.autoBattle) {
        world.turnPhase = 'AWAITING_INPUT';
        world.turnPhaseTimer = 0;
        return;
      }

      const decision = AutoBattleAI.chooseHeroTurnAction(
        activeActor,
        curAliveHeroes,
        curAliveEnemies,
        true
      );

      if (decision.useSkillType === 'ACTIVE_2' && activeActor.activeSkill2Cooldown <= 0 && activeActor.silenceTimer <= 0) {
        launchHeroActiveSkillNow(world, activeActor, decision.target, 'ACTIVE_2');
      } else if (decision.useSkillType === 'ACTIVE_1' && activeActor.activeSkillCooldown <= 0 && activeActor.silenceTimer <= 0) {
        launchHeroActiveSkillNow(world, activeActor, decision.target, 'ACTIVE_1');
      } else {
        launchHeroBasicAttackNow(world, activeActor, decision.target);
      }

      world.turnPhase = 'EXECUTING_ACTION';
      world.turnPhaseTimer = 0;
      return;
    }

    // ---- ELEMENTAL RAID BOSS / WORLD BOSS 3-SKILL TURN ----
    if (activeActor.isElementalRaidBoss && activeActor.bossElement) {
      const bossDef = ELEMENTAL_RAID_BOSSES[activeActor.bossElement];
      activeActor.bossTurnCount += 1;

      if (activeActor.bossGauge >= 100) {
        activeActor.bossGauge = 0;
        activeActor.activeBossSkill = 3;
        activeActor.state = 'WINDUP';
        activeActor.stateDuration = activeActor.isWorldBoss ? 0.68 : 0.62;
        activeActor.stateTimer = activeActor.stateDuration;
        activeActor.busyElapsed = 0;
        activeActor.castKind = 'ULTIMATE';
        activeActor.isUltimateStrike = true;
        world.ultDimDuration = 1.45;
        world.ultDimTimer = 1.45;
        world.ultCasterUnitId = activeActor.unitId;
        activeActor.pendingAction = {
          kind: 'BOSS_CALAMITY_ULT',
          castKind: 'ULTIMATE',
          targetUnitId: curAliveHeroes[0].unitId,
          allTargetIds: curAliveHeroes.map((h) => h.unitId),
          skillMult: activeActor.isWorldBoss ? 3.5 : 2.35,
          defIgnore: activeActor.isWorldBoss ? 0.22 : 0.15,
          isUltimate: true,
          bossElement: activeActor.bossElement,
          bossSkillNameThai: activeActor.isWorldBoss
            ? 'อุกกาบาตกลืนดารา (Abyssal Meteor)'
            : bossDef.skill3.nameThai,
          rpgSkill: activeActor.characterData.skills.ultimate,
        };
        opts.onBossWarning?.({
          element: activeActor.bossElement,
          bossNameThai: activeActor.isWorldBoss ? WORLD_BOSS_CONFIG.nameThai : bossDef.bossNameThai,
          skillNameThai: activeActor.isWorldBoss
            ? 'อุกกาบาตกลืนดารา (Abyssal Meteor)'
            : bossDef.skill3.nameThai,
        });
        soundFX.playBossWarningHorn();
      } else if (
        activeActor.isWorldBoss
          ? activeActor.bossTurnCount % 2 === 0
          : activeActor.bossTurnCount % 3 === 0
      ) {
        activeActor.bossGauge = Math.min(100, activeActor.bossGauge + (activeActor.isWorldBoss ? 30 : 26));
        activeActor.activeBossSkill = 2;
        activeActor.state = 'WINDUP';
        activeActor.stateDuration = 0.34;
        activeActor.stateTimer = 0.34;
        activeActor.busyElapsed = 0;
        activeActor.castKind = 'SKILL';
        activeActor.isUltimateStrike = false;
        activeActor.pendingAction = {
          kind: 'BOSS_SKILL_2',
          castKind: 'SKILL',
          targetUnitId: curAliveHeroes[0].unitId,
          allTargetIds: curAliveHeroes.map((h) => h.unitId),
          skillMult: activeActor.isWorldBoss ? 2.2 : 1.4,
          defIgnore: activeActor.isWorldBoss ? 0.16 : 0,
          isUltimate: false,
          bossElement: activeActor.bossElement,
          bossSkillNameThai: activeActor.isWorldBoss ? 'กรงเล็บกลืนดารา' : bossDef.skill2.nameThai,
          rpgSkill: activeActor.characterData.skills.activeSkill,
        };
      } else {
        activeActor.bossGauge = Math.min(100, activeActor.bossGauge + (activeActor.isWorldBoss ? 24 : 22));
        activeActor.activeBossSkill = 1;
        const isRanged = activeActor.attackType === 'Ranged';
        const target =
          selectHeroTargetWithFormation(curAliveHeroes, {
            isMelee: !isRanged,
            skill: activeActor.characterData.skills.basicAttack,
          }) ?? curAliveHeroes[0];
        activeActor.state = 'WINDUP';
        activeActor.stateDuration = isRanged ? 0.2 : 0.16;
        activeActor.stateTimer = activeActor.stateDuration;
        activeActor.busyElapsed = 0;
        activeActor.castKind = 'NORMAL';
        activeActor.isUltimateStrike = false;
        activeActor.pendingAction = {
          kind: isRanged ? 'RANGED_BASIC' : 'MELEE_BASIC',
          castKind: 'NORMAL',
          targetUnitId: target.unitId,
          allTargetIds: [target.unitId],
          skillMult: activeActor.isWorldBoss ? 1.55 : 1.05,
          defIgnore: activeActor.isWorldBoss ? 0.1 : 0,
          isUltimate: false,
          rpgSkill: activeActor.characterData.skills.basicAttack,
        };
      }

      world.turnPhase = 'EXECUTING_ACTION';
      world.turnPhaseTimer = 0;
      return;
    }

    // ---- PHASE 4 DATA-DRIVEN BOSS MECHANICS TURN (Dragon Charge, Golem, Phantom, Ancient King, Void Beast) ----
    const bossDecision = BossMechanicManager.decideBossTurnAction(activeActor);
    if (bossDecision) {
      const bossElem = activeActor.bossElement ?? activeActor.element;
      if (bossDecision.kind === 'CHARGE_TELEGRAPH') {
        activeActor.state = 'STRIKE';
        activeActor.stateDuration = 0.42;
        activeActor.stateTimer = 0.42;
        activeActor.busyElapsed = 0;
        activeActor.castKind = 'SKILL';
        activeActor.isUltimateStrike = false;
        activeActor.pendingAction = null;
        for (const st of bossDecision.bonusStatuses) {
          StatusEffectManager.applyStatus(activeActor, st, activeActor);
        }
        if (bossDecision.selfShieldPct && bossDecision.selfShieldPct > 0) {
          StatusEffectManager.applyStatus(
            activeActor,
            { type: 'SHIELD', duration: 2, value: bossDecision.selfShieldPct, applyTo: 'SELF' },
            activeActor
          );
        }
        spawnDamagePopup(
          world,
          activeActor.x,
          activeActor.y - 16,
          0,
          true,
          'เตรียมพ่นไฟ AoE!',
          false,
          'กำลังชาร์จ!'
        );
        opts.onBossWarning?.({
          element: bossElem,
          bossNameThai: bossDecision.warningTitleThai ?? activeActor.nameThai,
          skillNameThai: bossDecision.warningSkillThai ?? bossDecision.skillNameThai,
        });
        soundFX.playBossWarningHorn();
      } else if (bossDecision.isUltimate || bossDecision.isAoe) {
        const useCalamity = bossDecision.isUltimate;
        activeActor.state = 'WINDUP';
        activeActor.stateDuration = useCalamity ? 0.56 : 0.34;
        activeActor.stateTimer = activeActor.stateDuration;
        activeActor.busyElapsed = 0;
        activeActor.castKind = useCalamity ? 'ULTIMATE' : 'SKILL';
        activeActor.isUltimateStrike = useCalamity;
        if (useCalamity) {
          world.ultDimDuration = 1.2;
          world.ultDimTimer = 1.2;
          world.ultCasterUnitId = activeActor.unitId;
        }
        const syntheticSkill: SkillDefinition = {
          ...(useCalamity
            ? activeActor.characterData.skills.ultimate
            : activeActor.characterData.skills.activeSkill),
          nameThai: bossDecision.skillNameThai,
          multiplier: bossDecision.skillMultiplier,
          targetType: 'ALL_ENEMIES',
          defIgnore: bossDecision.defIgnore,
          statusEffects: [],
        };
        activeActor.pendingAction = {
          kind: useCalamity ? 'BOSS_CALAMITY_ULT' : 'BOSS_SKILL_2',
          castKind: useCalamity ? 'ULTIMATE' : 'SKILL',
          targetUnitId: curAliveHeroes[0].unitId,
          allTargetIds: curAliveHeroes.map((h) => h.unitId),
          skillMult: bossDecision.skillMultiplier,
          defIgnore: bossDecision.defIgnore,
          isUltimate: useCalamity,
          bossElement: bossElem,
          bossSkillNameThai: bossDecision.skillNameThai,
          rpgSkill: syntheticSkill,
          bonusStatuses: bossDecision.bonusStatuses,
        };
        if (useCalamity) {
          opts.onBossWarning?.({
            element: bossElem,
            bossNameThai: activeActor.nameThai,
            skillNameThai: bossDecision.skillNameThai,
          });
          soundFX.playBossWarningHorn();
        }
      } else {
        const isRanged = activeActor.attackType === 'Ranged';
        const basicSkill: SkillDefinition = {
          ...activeActor.characterData.skills.basicAttack,
          nameThai: bossDecision.skillNameThai,
          multiplier: bossDecision.skillMultiplier,
          defIgnore: bossDecision.defIgnore,
          statusEffects: bossDecision.bonusStatuses,
        };
        const target =
          selectHeroTargetWithFormation(curAliveHeroes, {
            isMelee: !isRanged,
            skill: basicSkill,
          }) ?? curAliveHeroes[0];
        activeActor.state = 'WINDUP';
        activeActor.stateDuration = isRanged ? 0.2 : 0.16;
        activeActor.stateTimer = activeActor.stateDuration;
        activeActor.busyElapsed = 0;
        activeActor.castKind = 'NORMAL';
        activeActor.isUltimateStrike = false;
        activeActor.pendingAction = {
          kind: isRanged ? 'RANGED_BASIC' : 'MELEE_BASIC',
          castKind: 'NORMAL',
          targetUnitId: target.unitId,
          allTargetIds: [target.unitId],
          skillMult: bossDecision.skillMultiplier,
          defIgnore: bossDecision.defIgnore,
          isUltimate: false,
          rpgSkill: basicSkill,
        };
      }

      world.turnPhase = 'EXECUTING_ACTION';
      world.turnPhaseTimer = 0;
      return;
    }

    // ---- STANDARD ENEMY / STAGE BOSS TURN (Formation-Aware Targeting) ----
    const isRanged = activeActor.attackType === 'Ranged';
    const useActive = activeActor.isBoss && activeActor.activeSkillCooldown <= 0;
    const chosenSkill = useActive
      ? activeActor.characterData.skills.activeSkill
      : activeActor.characterData.skills.basicAttack;
    if (useActive) {
      activeActor.activeSkillCooldown = Math.max(2, chosenSkill.cooldown ?? 3);
    }

    const target =
      selectHeroTargetWithFormation(curAliveHeroes, {
        isMelee: !isRanged,
        skill: chosenSkill,
      }) ?? curAliveHeroes[0];
    const isAoe = chosenSkill.targetType === 'ALL_ENEMIES';
    const windupSec = useActive
      ? ACTIVE_SKILL_WINDUP_SEC
      : isRanged
        ? NORMAL_RANGED_WINDUP_SEC
        : NORMAL_MELEE_WINDUP_SEC;

    activeActor.state = 'WINDUP';
    activeActor.stateDuration = windupSec;
    activeActor.stateTimer = windupSec;
    activeActor.busyElapsed = 0;
    activeActor.castKind = useActive ? 'SKILL' : 'NORMAL';
    activeActor.isUltimateStrike = false;
    activeActor.pendingAction = {
      kind: useActive
        ? isRanged
          ? 'RANGED_SKILL'
          : 'MELEE_SKILL'
        : isRanged
          ? 'RANGED_BASIC'
          : 'MELEE_BASIC',
      castKind: useActive ? 'SKILL' : 'NORMAL',
      targetUnitId: target.unitId,
      allTargetIds: isAoe ? curAliveHeroes.map((h) => h.unitId) : [target.unitId],
      skillMult: chosenSkill.multiplier,
      defIgnore: chosenSkill.defIgnore ?? 0,
      isUltimate: false,
      isLinePierce: isAoe,
      rpgSkill: chosenSkill,
    };

    world.turnPhase = 'EXECUTING_ACTION';
    world.turnPhaseTimer = 0;
    return;
  }

  if (world.turnPhase === 'EXECUTING_ACTION') {
    world.turnPhaseTimer += dt;
    const actorDone =
      !activeActor ||
      activeActor.hp <= 0 ||
      activeActor.state === 'IDLE' ||
      activeActor.state === 'VICTORY' ||
      world.turnPhaseTimer >= WATCHDOG_MAX_BUSY_SEC;

    if (actorDone) {
      if (activeActor && activeActor.hp > 0 && activeActor.state !== 'IDLE' && activeActor.state !== 'VICTORY') {
        resetUnitToIdle(activeActor);
      }
      world.turnPhase = 'RESOLVING_VFX';
      world.turnPhaseTimer = 0;
    }
    return;
  }

  if (world.turnPhase === 'RESOLVING_VFX') {
    world.turnPhaseTimer += dt;
    const vfxDone =
      world.projectiles.length === 0 &&
      world.massiveUlts.length === 0 &&
      world.bossSkillVfx.length === 0;
    if (vfxDone || world.turnPhaseTimer >= 1.35) {
      world.turnPhase = 'TURN_END';
      world.turnPhaseTimer = 0;
    }
    return;
  }

  if (world.turnPhase === 'TURN_END') {
    if (!world.activeActionIsQueuedSkill && activeActor) {
      if (activeActor.hp > 0) {
        finishUnitTurn(activeActor);
        TurnManager.finishTurnResetAV(activeActor);
      } else {
        activeActor.turnInProgress = false;
      }
    }
    world.activeTurnUnitId = null;
    world.activeActionIsQueuedSkill = false;
    refreshTurnOrderPreview(world);
    world.turnPhase = 'NEXT_TURN';
    world.turnPhaseTimer = 0.08;
    return;
  }

  if (world.turnPhase === 'NEXT_TURN') {
    world.turnPhaseTimer -= dt;
    if (world.turnPhaseTimer <= 0) {
      world.turnPhase = 'IDLE';
      world.turnPhaseTimer = 0;
      refreshTurnOrderPreview(world);
    }
  }
}
