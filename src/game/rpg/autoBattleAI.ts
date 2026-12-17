// Phase 2 Turn-Based RPG Architecture: Tactical Auto-Battle AI (AutoBattleAI)
// Evaluates skills and targets with strict RPG priority:
// 1. Emergency Survival: Alive ally HP < 50% -> prioritize Healer / Shield skills.
// 2. Setup & Synergy: Debuffers (DEF_DOWN, SHOCK, BURN) & Buffers (ATK_UP, CRIT_UP, SPD_UP) before Main DPS.
// 3. Synergy Finisher: Main DPS Ultimates / Active Skills targeting enemies with matching synergy debuffs.
// 4. Target Selection: Focus low-HP enemies to secure kills, or prioritize enemy Healers/Supports.

import { StatusEffectManager } from './statusEffectManager';
import type {
  CharacterData,
  RpgRole,
  SkillDefinition,
  StatusEffectBearer,
  StatusEffectType,
} from './types';

export type QueuedSkillSlotType = 'ACTIVE' | 'ULTIMATE';

export interface AiCombatUnit extends StatusEffectBearer {
  unitId: string;
  heroId?: string;
  slotIndex: number;
  nameThai: string;
  isEnemy: boolean;
  isBoss: boolean;
  energy: number;
  activeSkillCooldown: number;
  silenceTimer: number;
  stunTimer: number;
  rpgRole: RpgRole;
  characterData: CharacterData;
}

export interface AutoSkillQueueCandidate {
  unit: AiCombatUnit;
  skillType: QueuedSkillSlotType;
  skill: SkillDefinition;
  target: AiCombatUnit | null;
  priorityScore: number;
  reasonTag: 'EMERGENCY_SURVIVAL' | 'SETUP_SYNERGY' | 'SYNERGY_FINISHER' | 'TACTICAL_CAST';
}

export interface AutoTurnActionDecision<T extends AiCombatUnit = AiCombatUnit> {
  useSkillType: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  skill: SkillDefinition;
  target: T;
}

const SETUP_DEBUFF_TYPES: StatusEffectType[] = ['DEF_DOWN', 'SHOCK', 'BURN', 'STUN', 'ATK_DOWN'];
const SETUP_BUFF_TYPES: StatusEffectType[] = ['ATK_UP', 'CRIT_UP', 'SPD_UP', 'DEF_UP'];

function isUnitReadyForSkill(unit: AiCombatUnit, skillType: QueuedSkillSlotType): boolean {
  if (unit.hp <= 0) return false;
  if (unit.silenceTimer > 0) return false;
  const mod = StatusEffectManager.getModifiedStats(unit);
  if (mod.isStunned || unit.stunTimer > 0) return false;

  if (skillType === 'ULTIMATE') {
    const cost = unit.characterData.skills.ultimate.energyCost ?? 100;
    return unit.energy >= cost;
  }
  return unit.activeSkillCooldown <= 0;
}

function isSurvivalSkill(skill: SkillDefinition, role: RpgRole): boolean {
  if ((skill.healRatio ?? 0) > 0) return true;
  if (skill.targetType === 'ALL_ALLIES' || skill.targetType === 'SINGLE_ALLY') {
    if (skill.statusEffects.some((e) => e.type === 'SHIELD' || e.type === 'DEF_UP')) return true;
  }
  if (skill.statusEffects.some((e) => e.type === 'SHIELD')) return true;
  if (role === 'Healer' && (skill.targetType === 'ALL_ALLIES' || skill.targetType === 'SINGLE_ALLY')) {
    return true;
  }
  return false;
}

function isDebuffSetupSkill(skill: SkillDefinition): boolean {
  return skill.statusEffects.some(
    (e) =>
      SETUP_DEBUFF_TYPES.includes(e.type) &&
      (e.applyTo === undefined || e.applyTo === 'TARGET' || e.applyTo === 'ALL_ENEMIES')
  );
}

function isBuffSetupSkill(skill: SkillDefinition): boolean {
  return skill.statusEffects.some(
    (e) =>
      SETUP_BUFF_TYPES.includes(e.type) &&
      (e.applyTo === 'ALL_ALLIES' || e.applyTo === 'SELF' || e.applyTo === 'LOWEST_ALLY')
  );
}

/**
 * Check if enemies are currently missing any key debuff that `skill` can apply.
 */
function enemyNeedsDebuff(enemies: AiCombatUnit[], skill: SkillDefinition): boolean {
  const debuffTypes = skill.statusEffects
    .filter((e) => SETUP_DEBUFF_TYPES.includes(e.type))
    .map((e) => e.type);
  if (debuffTypes.length === 0) return false;
  return enemies.some((enemy) =>
    debuffTypes.some((t) => !StatusEffectManager.hasStatus(enemy, t))
  );
}

/**
 * Check if allies are missing any key team buff that `skill` provides.
 */
function alliesNeedBuff(allies: AiCombatUnit[], skill: SkillDefinition): boolean {
  const buffTypes = skill.statusEffects
    .filter((e) => SETUP_BUFF_TYPES.includes(e.type))
    .map((e) => e.type);
  if (buffTypes.length === 0) return false;
  return allies.some((ally) =>
    buffTypes.some((t) => !StatusEffectManager.hasStatus(ally, t))
  );
}

/**
 * Priority 4: Tactical Target Selection for player heroes.
 * - Matches skill's synergy condition (e.g., SHOCK, BURN, DEF_DOWN) first!
 * - Focuses low-HP enemies to secure kills cleanly.
 * - Prioritizes enemy Healers & Supports when available.
 */
export function selectTacticalEnemyTarget<T extends AiCombatUnit>(
  actor: AiCombatUnit,
  aliveEnemies: T[],
  skill: SkillDefinition
): T {
  if (aliveEnemies.length === 1) return aliveEnemies[0];

  const actorAtk = StatusEffectManager.getModifiedStats(actor).atk;
  const estDamage = Math.max(1, actorAtk * Math.max(0.8, skill.multiplier));
  const reqSynergy =
    skill.synergyCondition?.subject === 'TARGET'
      ? skill.synergyCondition.requiredStatus
      : null;

  let best = aliveEnemies[0];
  let bestScore = -Infinity;

  for (const enemy of aliveEnemies) {
    let score = 0;
    const hpRatio = enemy.hp / Math.max(1, enemy.maxHP);

    // 1. Exact Synergy Condition match (e.g., Target has SHOCK / BURN / DEF_DOWN)
    if (reqSynergy && StatusEffectManager.hasStatus(enemy, reqSynergy)) {
      score += 140;
    }

    // 2. General synergy debuffs already on target (DEF_DOWN / SHOCK / BURN)
    if (StatusEffectManager.hasStatus(enemy, 'DEF_DOWN')) score += 42;
    if (StatusEffectManager.hasStatus(enemy, 'SHOCK')) score += 28;
    if (StatusEffectManager.hasStatus(enemy, 'BURN')) score += 28;

    // 3. Kill-secure priority: enemies within lethal or low-HP range (< 35% HP)
    if (enemy.hp <= estDamage * 1.15) {
      score += 115;
    } else if (hpRatio < 0.35) {
      score += 70 + (1 - hpRatio) * 45;
    } else {
      score += (1 - hpRatio) * 32;
    }

    // 4. Role priority: take out enemy Healers and Supports before bruisers
    if (enemy.rpgRole === 'Healer') score += 65;
    else if (enemy.rpgRole === 'Support') score += 45;
    else if (enemy.rpgRole === 'Debuffer') score += 25;

    // Slight tie-breaker for lower raw HP so focus-fire stays consistent
    score -= enemy.hp / Math.max(1, enemy.maxHP) * 5;

    if (score > bestScore) {
      bestScore = score;
      best = enemy;
    }
  }

  return best;
}

export const AutoBattleAI = {
  selectTacticalEnemyTarget,

  /**
   * Evaluate all alive allies and select the single highest-priority ready Active Skill
   * or Ultimate to enqueue into the 3-slot Skill Queue when Auto-Battle is enabled.
   */
  pickAutoQueueSkill(
    aliveAllies: AiCombatUnit[],
    aliveEnemies: AiCombatUnit[],
    alreadyQueuedKeys: Set<string>
  ): AutoSkillQueueCandidate | null {
    if (aliveAllies.length === 0 || aliveEnemies.length === 0) return null;

    const lowestAllyRatio = aliveAllies.reduce(
      (min, u) => Math.min(min, u.hp / Math.max(1, u.maxHP)),
      1
    );
    const emergencyNeeded = lowestAllyRatio < 0.5;

    // Check if any ready Buffer/Debuffer exists so Main DPS waits right behind setup when possible
    let hasReadySetupSupport = false;
    const candidates: AutoSkillQueueCandidate[] = [];

    for (const ally of aliveAllies) {
      const skillSlots: QueuedSkillSlotType[] = ['ULTIMATE', 'ACTIVE'];
      for (const skillType of skillSlots) {
        const key = `${ally.unitId}:${skillType}`;
        if (alreadyQueuedKeys.has(key)) continue;
        if (!isUnitReadyForSkill(ally, skillType)) continue;

        const skill =
          skillType === 'ULTIMATE'
            ? ally.characterData.skills.ultimate
            : ally.characterData.skills.activeSkill;

        const survival = isSurvivalSkill(skill, ally.rpgRole);
        const debuffSetup = isDebuffSetupSkill(skill);
        const buffSetup = isBuffSetupSkill(skill);

        if (
          (ally.rpgRole === 'Debuffer' || ally.rpgRole === 'Support') &&
          ((debuffSetup && enemyNeedsDebuff(aliveEnemies, skill)) ||
            (buffSetup && alliesNeedBuff(aliveAllies, skill)))
        ) {
          hasReadySetupSupport = true;
        }

        let score = 0;
        let reasonTag: AutoSkillQueueCandidate['reasonTag'] = 'TACTICAL_CAST';

        // PRIORITY 1: Emergency Survival (Any alive ally HP < 50%)
        if (emergencyNeeded && survival) {
          score = 1000 + (1 - lowestAllyRatio) * 200 + (skillType === 'ULTIMATE' ? 40 : 20);
          reasonTag = 'EMERGENCY_SURVIVAL';
        }
        // PRIORITY 2: Setup & Synergy (Debuffers & Buffers act before Main DPS)
        else if (
          (debuffSetup && enemyNeedsDebuff(aliveEnemies, skill)) ||
          (buffSetup && alliesNeedBuff(aliveAllies, skill))
        ) {
          const isSupportOrDebuffer =
            ally.rpgRole === 'Debuffer' || ally.rpgRole === 'Support' || ally.rpgRole === 'Tank';
          score =
            760 +
            (isSupportOrDebuffer ? 90 : 20) +
            (skillType === 'ULTIMATE' ? 35 : 25);
          reasonTag = 'SETUP_SYNERGY';
        }
        // PRIORITY 3: Synergy Finisher (Main DPS / Sub DPS Ultimates & Active Skills)
        else if (ally.rpgRole === 'Main DPS' || ally.rpgRole === 'Sub DPS') {
          const target = selectTacticalEnemyTarget(ally, aliveEnemies, skill);
          const reqStatus =
            skill.synergyCondition?.subject === 'TARGET'
              ? skill.synergyCondition.requiredStatus
              : null;
          const hasExactSynergy = reqStatus
            ? StatusEffectManager.hasStatus(target, reqStatus)
            : false;
          const hasAnySynergyDebuff =
            StatusEffectManager.hasStatus(target, 'DEF_DOWN') ||
            StatusEffectManager.hasStatus(target, 'SHOCK') ||
            StatusEffectManager.hasStatus(target, 'BURN');

          score =
            520 +
            (skillType === 'ULTIMATE' ? 110 : 55) +
            (hasExactSynergy ? 130 : hasAnySynergyDebuff ? 65 : 0) +
            (ally.rpgRole === 'Main DPS' ? 30 : 10);
          reasonTag = 'SYNERGY_FINISHER';
        }
        // Fallback tactical cast (non-emergency healer/tank active or ult)
        else {
          // Don't waste pure healing Ult when everyone is > 85% HP
          if (survival && lowestAllyRatio > 0.85 && skill.multiplier <= 0.5) {
            continue;
          }
          score = 320 + (skillType === 'ULTIMATE' ? 50 : 20);
          reasonTag = 'TACTICAL_CAST';
        }

        const target = selectTacticalEnemyTarget(ally, aliveEnemies, skill);
        candidates.push({
          unit: ally,
          skillType,
          skill,
          target,
          priorityScore: score,
          reasonTag,
        });
      }
    }

    if (candidates.length === 0) return null;

    // If a Debuffer/Buffer setup skill is ready AND no emergency heal is required,
    // slightly boost setup skills above Main DPS finishers so combos chain in order!
    if (hasReadySetupSupport && !emergencyNeeded) {
      for (const c of candidates) {
        if (c.reasonTag === 'SETUP_SYNERGY') {
          c.priorityScore += 120;
        }
      }
    }

    candidates.sort((a, b) => b.priorityScore - a.priorityScore);
    return candidates[0];
  },

  /**
   * Decide a hero's action on their own natural turn:
   * - When Auto-Battle is ON: uses tactical priority (Emergency Survival -> Setup -> Synergy Active/Ult -> Basic).
   * - When Auto-Battle is OFF: performs Basic Attack (generating +20 Energy) while waiting for manual Skill Queue taps.
   */
  chooseHeroTurnAction<T extends AiCombatUnit>(
    actor: AiCombatUnit,
    aliveAllies: AiCombatUnit[],
    aliveEnemies: T[],
    autoBattle: boolean
  ): AutoTurnActionDecision<T> {
    const basicSkill = actor.characterData.skills.basicAttack;
    if (!autoBattle) {
      return {
        useSkillType: 'BASIC',
        skill: basicSkill,
        target: selectTacticalEnemyTarget(actor, aliveEnemies, basicSkill),
      };
    }

    const lowestAllyRatio = aliveAllies.reduce(
      (min, u) => Math.min(min, u.hp / Math.max(1, u.maxHP)),
      1
    );
    const activeSkill = actor.characterData.skills.activeSkill;
    const canCastActive = isUnitReadyForSkill(actor, 'ACTIVE');

    if (canCastActive) {
      const survival = isSurvivalSkill(activeSkill, actor.rpgRole);
      const shouldSkipPureHeal =
        survival && lowestAllyRatio > 0.85 && activeSkill.multiplier <= 0.5;
      if (!shouldSkipPureHeal) {
        return {
          useSkillType: 'ACTIVE',
          skill: activeSkill,
          target: selectTacticalEnemyTarget(actor, aliveEnemies, activeSkill),
        };
      }
    }

    return {
      useSkillType: 'BASIC',
      skill: basicSkill,
      target: selectTacticalEnemyTarget(actor, aliveEnemies, basicSkill),
    };
  },
};
