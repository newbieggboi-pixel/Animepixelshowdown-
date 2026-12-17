// Unified Pure Damage & Synergy Calculation Engine (CombatCalculator)
// Single source of truth for calculating final damage using:
// 1) StatusEffectManager.getModifiedStats()
// 2) Skill scalingStat ('ATK' | 'DEF' | 'HP') & multiplier
// 3) 6-Element advantage/disadvantage multiplier (+20% / -15%)
// 4) Conditional Synergy bonuses (checking target/attacker active status effects)
// 5) Critical Hit calculation (critRate & critDmg)
// 6) Defense mitigation formula and SHIELD absorption preview

import { StatusEffectManager } from './statusEffectManager';
import type {
  RpgElement,
  SkillDefinition,
  StatusEffectApplication,
  StatusEffectBearer,
  SynergyCondition,
} from './types';

export const ELEMENT_ADVANTAGE_MULTIPLIER = 1.2; // +20% elemental advantage
export const ELEMENT_DISADVANTAGE_MULTIPLIER = 0.85; // -15% elemental disadvantage

export interface ElementMatchupResult {
  multiplier: number;
  relation: 'ADVANTAGE' | 'DISADVANTAGE' | 'NEUTRAL';
  note: string | null;
}

/**
 * 6-Element Tactical Wheel:
 * Fire -> Wind -> Lightning -> Water -> Fire (+20% advantage / -15% disadvantage)
 * Light <-> Dark (+20% mutual advantage)
 */
export function getRpgElementMultiplier(
  attacker: RpgElement,
  defender: RpgElement
): ElementMatchupResult {
  if (
    (attacker === 'Fire' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Lightning') ||
    (attacker === 'Lightning' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Fire') ||
    (attacker === 'Wind' && defender === 'Water') // Preserve classic Wind > Water matchup as well
  ) {
    return {
      multiplier: ELEMENT_ADVANTAGE_MULTIPLIER,
      relation: 'ADVANTAGE',
      note: 'แพ้ทาง!',
    };
  }

  if (
    (attacker === 'Fire' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Lightning') ||
    (attacker === 'Lightning' && defender === 'Wind') ||
    (attacker === 'Wind' && defender === 'Fire') ||
    (attacker === 'Water' && defender === 'Wind')
  ) {
    return {
      multiplier: ELEMENT_DISADVANTAGE_MULTIPLIER,
      relation: 'DISADVANTAGE',
      note: 'ต้านทาน',
    };
  }

  if (
    (attacker === 'Light' && defender === 'Dark') ||
    (attacker === 'Dark' && defender === 'Light')
  ) {
    return {
      multiplier: ELEMENT_ADVANTAGE_MULTIPLIER,
      relation: 'ADVANTAGE',
      note: 'แพ้ทาง!',
    };
  }

  return { multiplier: 1.0, relation: 'NEUTRAL', note: null };
}

export interface CalculateDamageOptions {
  /** Additional defense ignore from gear sets, rarities, or ultimates (0..0.9) */
  extraDefIgnore?: number;
  /** Extra flat crit rate bonus (e.g. legacy temporary buffs) */
  extraCritRate?: number;
  /** Extra flat crit damage bonus */
  extraCritDmg?: number;
  /** Extra multiplicative damage modifier (e.g. gear damage reduction, vanguard passive) */
  externalDamageMultiplier?: number;
  /** Extra defense multiplier on defender (e.g. team passive aura) */
  defenderDefMultiplier?: number;
  /** Override multiplier when star scaling or multi-hit split applies */
  multiplierOverride?: number;
  /** Injectable PRNG for deterministic testing (defaults to Math.random) */
  rng?: () => number;
  /** Disable random +/-6% variance when true (useful for previews/tests) */
  disableVariance?: boolean;
}

export interface DamageCalculationResult {
  /** Final post-mitigation damage before shield absorption */
  finalDamage: number;
  /** Portion of finalDamage absorbed by target's active SHIELD */
  shieldAbsorbed: number;
  /** Actual HP loss after SHIELD absorption */
  hpDamage: number;
  /** Remaining target shield after this hit (preview — pure function does not mutate target) */
  shieldRemaining: number;
  isCrit: boolean;
  elementMultiplier: number;
  elementNote: string | null;
  synergyMultiplier: number;
  triggeredSynergies: string[];
  bonusStatusesToApply: StatusEffectApplication[];
  scalingStatUsed: 'ATK' | 'DEF' | 'HP';
  effectiveScalingValue: number;
  effectiveDefenderDef: number;
}

function evaluateSynergyCondition(
  cond: SynergyCondition | undefined,
  attacker: StatusEffectBearer,
  target: StatusEffectBearer
): boolean {
  if (!cond) return false;
  const subjectUnit = cond.subject === 'ATTACKER' ? attacker : target;
  if (cond.anyDebuff) {
    return StatusEffectManager.getModifiedStats(subjectUnit).activeDebuffCount > 0;
  }
  return StatusEffectManager.hasStatus(subjectUnit, cond.requiredStatus);
}

/**
 * Pure unified damage & synergy calculator.
 * Does NOT mutate attacker or target — callers apply HP/shield loss and status effects explicitly.
 */
export function calculateDamage(
  attacker: StatusEffectBearer,
  target: StatusEffectBearer,
  skill: SkillDefinition,
  options: CalculateDamageOptions = {}
): DamageCalculationResult {
  const rng = options.rng ?? Math.random;

  // 1. Dynamic effective stats via StatusEffectManager
  const atkStats = StatusEffectManager.getModifiedStats(attacker);
  const defStats = StatusEffectManager.getModifiedStats(target);

  // 2. Scaling Stat Selection ('ATK' | 'DEF' | 'HP')
  const scalingStatUsed = skill.scalingStat;
  let effectiveScalingValue = atkStats.atk;
  if (scalingStatUsed === 'DEF') {
    effectiveScalingValue = Math.max(atkStats.def, Math.round(atkStats.atk * 0.5));
  } else if (scalingStatUsed === 'HP') {
    // HP-scaling attacks convert a balanced portion of Max HP into offensive power
    effectiveScalingValue = Math.max(Math.round(atkStats.maxHP * 0.16), Math.round(atkStats.atk * 0.65));
  }

  const skillMult = options.multiplierOverride ?? skill.multiplier;
  const rawPower = Math.max(1, effectiveScalingValue * skillMult);

  // 3. Elemental Advantage / Disadvantage (+20% / -15%)
  const attackerElem: RpgElement =
    attacker.rpgElement ?? attacker.characterData?.element ?? attacker.element;
  const targetElem: RpgElement =
    target.rpgElement ?? target.characterData?.element ?? target.element;
  const elemMatchup = getRpgElementMultiplier(attackerElem, targetElem);

  // 4. Conditional Synergy Bonuses (Skill Synergy + Attacker Passive Synergy)
  let synergyBonusPct = 0;
  let synergyCritRate = 0;
  let synergyDefIgnore = 0;
  const triggeredSynergies: string[] = [];
  const bonusStatusesToApply: StatusEffectApplication[] = [];

  const checkAndCollect = (cond?: SynergyCondition) => {
    if (cond && evaluateSynergyCondition(cond, attacker, target)) {
      synergyBonusPct += cond.bonusDamagePct ?? 0;
      synergyCritRate += cond.bonusCritRate ?? 0;
      synergyDefIgnore += cond.defIgnoreBonus ?? 0;
      if (cond.labelThai && !triggeredSynergies.includes(cond.labelThai)) {
        triggeredSynergies.push(cond.labelThai);
      }
      if (cond.bonusStatus) {
        bonusStatusesToApply.push(cond.bonusStatus);
      }
    }
  };

  checkAndCollect(skill.synergyCondition);
  checkAndCollect(attacker.characterData?.skills.passive.synergyCondition);

  // DARK_VULNERABILITY: increases incoming Dark damage taken (default +20%)
  if (attackerElem === 'Dark') {
    const darkVuln = StatusEffectManager.getActiveStatuses(target).find(
      (s) => s.type === 'DARK_VULNERABILITY'
    );
    if (darkVuln) {
      const vulnPct = darkVuln.value > 0 ? darkVuln.value : 0.2;
      synergyBonusPct += vulnPct;
      const label = `จุดอ่อนความมืด +${Math.round(vulnPct * 100)}%`;
      if (!triggeredSynergies.includes(label)) triggeredSynergies.push(label);
    }
  }

  // Per-debuff bonus damage (e.g. Lunaria Ultimate: Eclipse Requiem)
  if (skill.bonusDamagePerDebuffPct && skill.bonusDamagePerDebuffPct > 0 && defStats.activeDebuffCount > 0) {
    const counted = Math.min(6, defStats.activeDebuffCount);
    const perDebuffBonus = counted * skill.bonusDamagePerDebuffPct;
    synergyBonusPct += perDebuffBonus;
    const label = `ดีบัฟ ×${counted} (+${Math.round(perDebuffBonus * 100)}%)`;
    if (!triggeredSynergies.includes(label)) triggeredSynergies.push(label);
  }

  const synergyMultiplier = 1 + synergyBonusPct;

  // 5. Critical Hit Calculation
  const effectiveCritRate = Math.max(
    0,
    Math.min(1, atkStats.critRate + synergyCritRate + (options.extraCritRate ?? 0))
  );
  const effectiveCritDmg = Math.max(1.0, atkStats.critDmg + (options.extraCritDmg ?? 0));
  const isCrit = rng() <= effectiveCritRate;
  const critMultiplier = isCrit ? effectiveCritDmg : 1.0;

  // 6. Defense Mitigation Formula (with DEF Ignore + 15% damage floor)
  const totalDefIgnore = Math.max(
    0,
    Math.min(
      0.9,
      (skill.defIgnore ?? 0) +
        (options.extraDefIgnore ?? 0) +
        synergyDefIgnore
    )
  );
  const defAuraMult = options.defenderDefMultiplier ?? 1.0;
  const effectiveDefenderDef = Math.max(0, defStats.def * defAuraMult * (1 - totalDefIgnore));
  const defenseMitigation = Math.max(0.15, 1000 / (1000 + effectiveDefenderDef));

  // 7. Variance & External Modifiers (e.g., Tank Gear DMG Reduction, Vanguard Set)
  const variance = options.disableVariance ? 1.0 : 0.94 + rng() * 0.12;
  const externalMult = Math.max(0.1, options.externalDamageMultiplier ?? 1.0);

  const finalDamage = Math.max(
    1,
    Math.floor(
      rawPower *
        defenseMitigation *
        elemMatchup.multiplier *
        synergyMultiplier *
        critMultiplier *
        externalMult *
        variance
    )
  );

  // 8. Pure SHIELD Absorption Calculation
  const shieldAvailable = defStats.shieldTotal;
  const shieldAbsorbed = Math.min(shieldAvailable, finalDamage);
  const hpDamage = Math.max(0, finalDamage - shieldAbsorbed);
  const shieldRemaining = Math.max(0, shieldAvailable - shieldAbsorbed);

  return {
    finalDamage,
    shieldAbsorbed,
    hpDamage,
    shieldRemaining,
    isCrit,
    elementMultiplier: elemMatchup.multiplier,
    elementNote: elemMatchup.note,
    synergyMultiplier,
    triggeredSynergies,
    bonusStatusesToApply,
    scalingStatUsed,
    effectiveScalingValue,
    effectiveDefenderDef,
  };
}

export const CombatCalculator = {
  calculateDamage,
  getRpgElementMultiplier,
};
