// Turn-Based RPG Architecture (Phase 1–3) — Public Barrel Export

export * from './types';
export {
  STATUS_EFFECT_META,
  StatusEffectManager,
  type ApplyStatusResult,
  type StatusEffectMeta,
  type TurnStartDotEvent,
  type TurnStartResult,
} from './statusEffectManager';
export {
  CombatCalculator,
  ELEMENT_ADVANTAGE_MULTIPLIER,
  ELEMENT_DISADVANTAGE_MULTIPLIER,
  calculateDamage,
  getRpgElementMultiplier,
  type CalculateDamageOptions,
  type DamageCalculationResult,
  type ElementMatchupResult,
} from './combatCalculator';
export {
  CHARACTER_DATABASE,
  DEFAULT_HERO_SKILL_LEVELS,
  ENEMY_CHARACTER_DATA,
  HERO_CHARACTER_DATA,
  MAX_SKILL_LEVEL,
  buildEnemyCharacterData,
  getCharacterData,
  getSkillEffectiveHealRatio,
  getSkillEffectiveMultiplier,
  getSkillUpgradeCost,
  normalizeHeroSkillLevels,
  type EnemyCharacterFactoryParams,
} from './characterDatabase';
export {
  ALL_FORMATION_IDS,
  BACK_ROW_ATK_BONUS,
  DEFAULT_FORMATION,
  FORMATION_CONFIGS,
  FRONT_ROW_DEF_BONUS,
  doesSkillBypassFrontline,
  getFormationConfig,
  getFormationSlotSpec,
  normalizeFormationId,
  selectHeroTargetWithFormation,
  type FormationDefinition,
  type FormationId,
  type FormationRow,
  type FormationSlotSpec,
  type FormationTargetOptions,
  type FormationTargetableUnit,
} from './formation';
export {
  ACTION_GAUGE_BASE,
  TurnManager,
  computeFullTurnAV,
  getEffectiveTurnSpeed,
  type TurnOrderEntry,
  type TurnOrderUnit,
} from './turnManager';
export {
  AutoBattleAI,
  selectTacticalEnemyTarget,
  type AiCombatUnit,
  type AutoSkillQueueCandidate,
  type AutoTurnActionDecision,
  type QueuedSkillSlotType,
} from './autoBattleAI';
export {
  ALL_EQUIPMENT_SET_IDS,
  ALL_EQUIPMENT_SLOTS,
  EQUIPMENT_SETS,
  EQUIPMENT_SLOT_META,
  EQUIPMENT_STAT_META,
  EquipmentManager,
  FORGE_EQUIPMENT_GOLD_COST,
  MAX_EQUIPMENT_LEVEL,
  formatEquipmentStatRoll,
  type AggregatedEquipmentBonuses,
  type EquipmentSetMeta,
  type EquipmentSlotMeta,
} from './equipmentManager';
export {
  StatCalculator,
  type ComputedHeroStatBreakdown,
  type StatValueBreakdown,
} from './statCalculator';
export {
  BOSS_MECHANICS_CATALOG,
  BOSS_RAID_BY_ID,
  BOSS_RAID_LIST,
  DIFFICULTY_CONFIGS,
  DIFFICULTY_TIERS,
  ELEMENT_DUNGEON_LIST,
  ELEMENT_DUNGEON_ORDER,
  TOWER_MAX_PREVIEW_FLOOR,
  TOWER_MODIFIER_CATALOG,
  TOWER_MODIFIER_ROTATION,
  buildAdventureStageData,
  getAdventureStageKey,
  getBossMechanicForChapter,
  getBossRaidDefinition,
  getElementDungeonDefinition,
  getTowerFloorConfig,
  type DifficultyConfig,
} from './pveData';
export {
  BossMechanicManager,
  type BossHitEvaluation,
  type BossMechanicCarrier,
  type BossPhaseTransitionResult,
  type BossTurnDecision,
} from './bossMechanicManager';
export { RewardManager } from './rewardManager';
export {
  CURRENCY_META,
  DAILY_SHOP_CATALOG,
  EconomyManager,
  FORGE_EQUIPMENT_MATERIAL_COST,
  MILEAGE_SHOP_CATALOG,
  type CurrencyMeta,
  type TransactionResult,
} from './economyManager';
export {
  GachaManager,
  type GachaExecuteResult,
  type GachaPullOutcomeItem,
  type PullCostPreview,
} from './gachaManager';


