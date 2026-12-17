// Phase 2 Turn-Based RPG Architecture: Dynamic Action Value (AV) / Speed Turn Order Engine
// Uses StatusEffectManager.getModifiedStats(unit).spd so SPD_UP, STUN, and unit deaths
// immediately recalculate turn order and update the live Turn Order Bar.

import type { ElementType } from '../data';
import { StatusEffectManager } from './statusEffectManager';
import type { RpgElement, RpgRole, StatusEffectBearer } from './types';

export const ACTION_GAUGE_BASE = 10000;
const MIN_EFFECTIVE_SPD = 20;

export interface TurnOrderUnit extends StatusEffectBearer {
  unitId: string;
  heroId?: string;
  nameThai: string;
  spriteRow: number;
  element: ElementType;
  rpgElement: RpgElement;
  rpgRole: RpgRole;
  isEnemy: boolean;
  isBoss: boolean;
  isElementalRaidBoss?: boolean;
  isWorldBoss?: boolean;
  bossElement?: ElementType;
  actionValue: number;
  slowTimer?: number;
  aspdStacks?: number;
  stunTimer?: number;
}

export interface TurnOrderEntry {
  unitId: string;
  heroId?: string;
  nameThai: string;
  spriteRow: number;
  element: ElementType;
  rpgElement: RpgElement;
  rpgRole: RpgRole;
  isEnemy: boolean;
  isBoss: boolean;
  isElementalRaidBoss?: boolean;
  isWorldBoss?: boolean;
  bossElement?: ElementType;
  actionValue: number;
  effectiveSpd: number;
  isStunned: boolean;
  isCurrentTurn: boolean;
}

/**
 * Compute a unit's effective Speed including StatusEffectManager SPD_UP buffs,
 * legacy slowTimer debuff, and Lin Yuexin wind-blade ASPD stacks.
 */
export function getEffectiveTurnSpeed(unit: TurnOrderUnit): number {
  const mod = StatusEffectManager.getModifiedStats(unit);
  const slowMult = (unit.slowTimer ?? 0) > 0 ? 0.78 : 1.0;
  const stackMult = 1 + (unit.aspdStacks ?? 0) * 0.08;
  return Math.max(MIN_EFFECTIVE_SPD, Math.round(mod.spd * slowMult * stackMult));
}

export function computeFullTurnAV(effectiveSpd: number): number {
  return ACTION_GAUGE_BASE / Math.max(MIN_EFFECTIVE_SPD, effectiveSpd);
}

export const TurnManager = {
  /**
   * Initialize Action Values for all units at the start of a battle/wave.
   * Faster units start with lower Action Value and act first.
   */
  initializeActionValues(units: TurnOrderUnit[]): void {
    for (const u of units) {
      if (u.hp <= 0) {
        u.actionValue = Number.POSITIVE_INFINITY;
        continue;
      }
      const effSpd = getEffectiveTurnSpeed(u);
      // Tiny deterministic tie-breaker favoring player heroes slightly on exact SPD ties
      const tieBias = u.isEnemy ? 0.35 : 0;
      u.actionValue = computeFullTurnAV(effSpd) + tieBias;
    }
  },

  /**
   * Keep a unit's Action Value sane if SPD_UP was just gained or expired mid-cycle.
   * Scales remaining gauge distance smoothly so faster units pull ahead dynamically.
   */
  rescaleActionValueForSpeed(
    unit: TurnOrderUnit,
    prevEffectiveSpd: number
  ): void {
    if (unit.hp <= 0 || !Number.isFinite(unit.actionValue)) return;
    const nextSpd = getEffectiveTurnSpeed(unit);
    if (nextSpd === prevEffectiveSpd || prevEffectiveSpd <= 0) return;
    const remainingDistance = Math.max(0, unit.actionValue * prevEffectiveSpd);
    unit.actionValue = remainingDistance / nextSpd;
  },

  /**
   * Advance the turn timeline to the next alive unit with the lowest Action Value.
   * Subtracts that unit's AV from all alive units so the timeline advances seamlessly.
   */
  advanceToNextTurn<T extends TurnOrderUnit>(units: T[]): T | null {
    const alive = units.filter((u) => u.hp > 0);
    if (alive.length === 0) return null;

    // Ensure every alive unit has a valid finite AV
    for (const u of alive) {
      if (!Number.isFinite(u.actionValue) || u.actionValue < 0) {
        u.actionValue = computeFullTurnAV(getEffectiveTurnSpeed(u));
      }
    }

    let nextUnit = alive[0];
    for (let i = 1; i < alive.length; i++) {
      const candidate = alive[i];
      if (
        candidate.actionValue < nextUnit.actionValue - 0.001 ||
        (Math.abs(candidate.actionValue - nextUnit.actionValue) <= 0.001 &&
          !candidate.isEnemy &&
          nextUnit.isEnemy)
      ) {
        nextUnit = candidate;
      }
    }

    const elapsedAV = Math.max(0, nextUnit.actionValue);
    for (const u of alive) {
      u.actionValue = Math.max(0, u.actionValue - elapsedAV);
    }
    nextUnit.actionValue = 0;
    return nextUnit;
  },

  /**
   * Reset a unit's Action Value after completing its turn using its current effective SPD.
   */
  finishTurnResetAV(unit: TurnOrderUnit): void {
    if (unit.hp <= 0) {
      unit.actionValue = Number.POSITIVE_INFINITY;
      return;
    }
    const effSpd = getEffectiveTurnSpeed(unit);
    unit.actionValue = computeFullTurnAV(effSpd);
  },

  /**
   * Simulate and return the next `count` (6–8) upcoming unit turns in exact execution order
   * without mutating any live combat state. Dynamically reflects SPD_UP, STUN, and deaths.
   */
  predictTurnOrder(
    units: TurnOrderUnit[],
    count = 8,
    currentUnitId: string | null = null
  ): TurnOrderEntry[] {
    const alive = units.filter((u) => u.hp > 0);
    if (alive.length === 0 || count <= 0) return [];

    const result: TurnOrderEntry[] = [];

    // Lightweight simulation state (no live mutation)
    const sim = alive.map((u) => {
      const effSpd = getEffectiveTurnSpeed(u);
      const isStunned =
        StatusEffectManager.hasStatus(u, 'STUN') || (u.stunTimer ?? 0) > 0;
      const baseAV =
        Number.isFinite(u.actionValue) && u.actionValue >= 0
          ? u.actionValue
          : computeFullTurnAV(effSpd);
      return {
        unit: u,
        av: baseAV,
        effSpd,
        isStunned,
      };
    });

    // If a unit is currently executing its turn, pin it as slot 0 ([NOW]) and simulate its next cycle after
    if (currentUnitId) {
      const activeIdx = sim.findIndex((s) => s.unit.unitId === currentUnitId);
      if (activeIdx !== -1) {
        const active = sim[activeIdx];
        result.push({
          unitId: active.unit.unitId,
          heroId: active.unit.heroId,
          nameThai: active.unit.nameThai,
          spriteRow: active.unit.spriteRow,
          element: active.unit.element,
          rpgElement: active.unit.rpgElement,
          rpgRole: active.unit.rpgRole,
          isEnemy: active.unit.isEnemy,
          isBoss: active.unit.isBoss,
          isElementalRaidBoss: active.unit.isElementalRaidBoss,
          isWorldBoss: active.unit.isWorldBoss,
          bossElement: active.unit.bossElement,
          actionValue: 0,
          effectiveSpd: active.effSpd,
          isStunned: active.isStunned,
          isCurrentTurn: true,
        });
        active.av = computeFullTurnAV(active.effSpd);
      }
    }

    while (result.length < count) {
      let bestIdx = 0;
      for (let i = 1; i < sim.length; i++) {
        const a = sim[i];
        const b = sim[bestIdx];
        if (
          a.av < b.av - 0.001 ||
          (Math.abs(a.av - b.av) <= 0.001 && !a.unit.isEnemy && b.unit.isEnemy)
        ) {
          bestIdx = i;
        }
      }

      const chosen = sim[bestIdx];
      const delta = Math.max(0, chosen.av);
      for (const s of sim) {
        s.av = Math.max(0, s.av - delta);
      }

      result.push({
        unitId: chosen.unit.unitId,
        heroId: chosen.unit.heroId,
        nameThai: chosen.unit.nameThai,
        spriteRow: chosen.unit.spriteRow,
        element: chosen.unit.element,
        rpgElement: chosen.unit.rpgElement,
        rpgRole: chosen.unit.rpgRole,
        isEnemy: chosen.unit.isEnemy,
        isBoss: chosen.unit.isBoss,
        isElementalRaidBoss: chosen.unit.isElementalRaidBoss,
        isWorldBoss: chosen.unit.isWorldBoss,
        bossElement: chosen.unit.bossElement,
        actionValue: Math.round(delta),
        effectiveSpd: chosen.effSpd,
        isStunned: chosen.isStunned,
        isCurrentTurn: false,
      });

      // Reset chosen unit's simulated AV for subsequent turns
      chosen.av = computeFullTurnAV(chosen.effSpd);
      // Stun clears after 1 skipped turn in future turn projections
      if (chosen.isStunned) {
        chosen.isStunned = false;
      }
    }

    return result;
  },
};
