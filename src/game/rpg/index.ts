// Turn-Based RPG Architecture (Phase 1 & Phase 2) — Public Barrel Export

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
  ENEMY_CHARACTER_DATA,
  HERO_CHARACTER_DATA,
  buildEnemyCharacterData,
  getCharacterData,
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
