// Phase 2 & Phase 3 Turn-Based RPG Architecture: Tactical Auto-Battle AI (AutoBattleAI)
// Supports full 5-Slot Skill Kits (Basic, Active Skill 1, Active Skill 2, Ultimate, Passive):
// 1. Emergency Survival: Alive ally HP < 50% -> prioritize Healer / Shield skills.
// 2. Setup & Synergy: Debuffers (DEF_DOWN, SHOCK, BURN) & Buffers (ATK_UP, CRIT_UP, SPD_UP) before Main DPS.
// 3. Synergy Finisher: Main DPS Ultimates / Active Skill 1 & 2 targeting enemies with matching synergy debuffs.
// 4. Target Selection: Focus low-HP enemies to secure kills, or prioritize enemy Healers/Supports.

import { StatusEffectManager } from './statusEffectManager';
import type {
  CharacterData,
  RpgRole,
  SkillDefinition,
  StatusEffectBearer,
  StatusEffectType,
} from './types';

export type QueuedSkillSlotType = 'ACTIVE_1' | 'ACTIVE_2' | 'ULTIMATE';

export interface AiCombatUnit extends StatusEffectBearer {
  unitId: string;
  heroId?: string;
  slotIndex: number;
  nameThai: string;
  isEnemy: boolean;
  isBoss: boolean;
  energy: number;
  activeSkillCooldown: number;
  activeSkill2Cooldown: number;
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
  useSkillType: 'BASIC' | 'ACTIVE_1' | 'ACTIVE_2' | 'ULTIMATE';
  skill: SkillDefinition;
  target: T;
}

const SETUP_DEBUFF_TYPES: StatusEffectType[] = ['DEF_DOWN', 'SHOCK', 'BURN', 'STUN', 'ATK_DOWN'];
const SETUP_BUFF_TYPES: StatusEffectType[] = ['ATK_UP', 'CRIT_UP', 'SPD_UP', 'DEF_UP'];

function getSkillForSlot(unit: AiCombatUnit, skillType: QueuedSkillSlotType): SkillDefinition {
  if (skillType === 'ULTIMATE') return unit.characterData.skills.ultimate;
  if (skillType === 'ACTIVE_2') return unit.characterData.skills.activeSkill2;
  return unit.characterData.skills.activeSkill1 ?? unit.characterData.skills.activeSkill;
}

function isUnitReadyForSkill(unit: AiCombatUnit, skillType: QueuedSkillSlotType): boolean {
  if (unit.hp <= 0) return false;
  if (unit.silenceTimer > 0) return false;
  const mod = StatusEffectManager.getModifiedStats(unit);
  if (mod.isStunned || unit.stunTimer > 0) return false;

  if (skillType === 'ULTIMATE') {
    const cost = unit.characterData.skills.ultimate.energyCost ?? 100;
    return unit.energy >= cost;
  }
  if (skillType === 'ACTIVE_2') {
    return (unit.activeSkill2Cooldown ?? 0) <= 0;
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

function enemyNeedsDebuff(enemies: AiCombatUnit[], skill: SkillDefinition): boolean {
  const debuffTypes = skill.statusEffects
    .filter((e) => SETUP_DEBUFF_TYPES.includes(e.type))
    .map((e) => e.type);
  if (debuffTypes.length === 0) return false;
  return enemies.some((enemy) =>
    debuffTypes.some((t) => !StatusEffectManager.hasStatus(enemy, t))
  );
}

function alliesNeedBuff(allies: AiCombatUnit[], skill: SkillDefinition): boolean {
  const buffTypes = skill.statusEffects
    .filter((e) => SETUP_BUFF_TYPES.includes(e.type))
    .map((e) => e.type);
  if (buffTypes.length === 0) return false;
  return allies.some((ally) =>
    buffTypes.some((t) => !StatusEffectManager.hasStatus(ally, t))
  );
}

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

    if (reqSynergy && StatusEffectManager.hasStatus(enemy, reqSynergy)) {
      score += 140;
    }

    if (StatusEffectManager.hasStatus(enemy, 'DEF_DOWN')) score += 42;
    if (StatusEffectManager.hasStatus(enemy, 'SHOCK')) score += 28;
    if (StatusEffectManager.hasStatus(enemy, 'BURN')) score += 28;

    if (enemy.hp <= estDamage * 1.15) {
      score += 115;
    } else if (hpRatio < 0.35) {
      score += 70 + (1 - hpRatio) * 45;
    } else {
      score += (1 - hpRatio) * 32;
    }

    if (enemy.rpgRole === 'Healer') score += 65;
    else if (enemy.rpgRole === 'Support') score += 45;
    else if (enemy.rpgRole === 'Debuffer') score += 25;

    score -= (enemy.hp / Math.max(1, enemy.maxHP)) * 5;

    if (score > bestScore) {
      bestScore = score;
      best = enemy;
    }
  }

  return best;
}

export const AutoBattleAI = {
  selectTacticalEnemyTarget,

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

    let hasReadySetupSupport = false;
    const candidates: AutoSkillQueueCandidate[] = [];

    for (const ally of aliveAllies) {
      const skillSlots: QueuedSkillSlotType[] = ['ULTIMATE', 'ACTIVE_2', 'ACTIVE_1'];
      for (const skillType of skillSlots) {
        const key = `${ally.unitId}:${skillType}`;
        if (alreadyQueuedKeys.has(key)) continue;
        if (!isUnitReadyForSkill(ally, skillType)) continue;

        const skill = getSkillForSlot(ally, skillType);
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

        if (emergencyNeeded && survival) {
          score =
            1000 +
            (1 - lowestAllyRatio) * 200 +
            (skillType === 'ULTIMATE' ? 40 : skillType === 'ACTIVE_2' ? 28 : 20);
          reasonTag = 'EMERGENCY_SURVIVAL';
        } else if (
          (debuffSetup && enemyNeedsDebuff(aliveEnemies, skill)) ||
          (buffSetup && alliesNeedBuff(aliveAllies, skill))
        ) {
          const isSupportOrDebuffer =
            ally.rpgRole === 'Debuffer' || ally.rpgRole === 'Support' || ally.rpgRole === 'Tank';
          score =
            760 +
            (isSupportOrDebuffer ? 90 : 20) +
            (skillType === 'ULTIMATE' ? 35 : skillType === 'ACTIVE_2' ? 28 : 24);
          reasonTag = 'SETUP_SYNERGY';
        } else if (ally.rpgRole === 'Main DPS' || ally.rpgRole === 'Sub DPS') {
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
            (skillType === 'ULTIMATE' ? 110 : skillType === 'ACTIVE_2' ? 68 : 55) +
            (hasExactSynergy ? 130 : hasAnySynergyDebuff ? 65 : 0) +
            (ally.rpgRole === 'Main DPS' ? 30 : 10);
          reasonTag = 'SYNERGY_FINISHER';
        } else {
          if (survival && lowestAllyRatio > 0.85 && skill.multiplier <= 0.5) {
            continue;
          }
          score = 320 + (skillType === 'ULTIMATE' ? 50 : skillType === 'ACTIVE_2' ? 28 : 20);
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
   * Decide a hero's natural turn action across all 5 skill slots:
   * - Evaluates Ultimate -> Active Skill 2 -> Active Skill 1 -> Basic Attack when Auto-Battle is ON.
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

    // Evaluate Active Skill 2 and Active Skill 1 in priority order
    const activeOrder: ('ACTIVE_2' | 'ACTIVE_1')[] = ['ACTIVE_2', 'ACTIVE_1'];
    for (const slotType of activeOrder) {
      if (!isUnitReadyForSkill(actor, slotType)) continue;
      const skill = getSkillForSlot(actor, slotType);
      const survival = isSurvivalSkill(skill, actor.rpgRole);
      const shouldSkipPureHeal =
        survival && lowestAllyRatio > 0.85 && skill.multiplier <= 0.5;
      if (!shouldSkipPureHeal) {
        return {
          useSkillType: slotType,
          skill,
          target: selectTacticalEnemyTarget(actor, aliveEnemies, skill),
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
