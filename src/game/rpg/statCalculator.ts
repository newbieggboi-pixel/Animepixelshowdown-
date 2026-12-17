// Phase 3 Turn-Based RPG Architecture: Central StatCalculator
// Single Source of Truth combining Hero Base Stats (Level, Stars, Trait, Legacy Gear)
// with the 6-Slot RPG Equipment System + 4-Piece Set Bonuses for both Hero Detail UI & Live PixiJS Combat.

import {
  calculateHeroStats,
  type EffectiveHeroStats,
  type GearInstance,
  type OwnedHeroData,
} from '../data';
import {
  EquipmentManager,
  type AggregatedEquipmentBonuses,
} from './equipmentManager';
import type { EquipmentData, EquipmentSetId, EquipmentSlot } from './types';

export interface StatValueBreakdown {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDamage: number;
  ultDmgBonus: number;
}

export interface ComputedHeroStatBreakdown {
  /** Base stats (Hero level + stars + breakthrough + trait + legacy 3-slot gear) */
  base: StatValueBreakdown;
  /** Delta stats contributed specifically by the 6-Slot RPG Equipment + 4-Piece Set Bonuses */
  equipmentDelta: StatValueBreakdown;
  /** Final effective stats applied directly inside PixiJS combat and displayed on Hero Detail UI */
  final: EffectiveHeroStats;
  /** Equipped 6-slot items map */
  equippedSlots: Record<EquipmentSlot, EquipmentData | null>;
  /** Raw aggregated 6-slot equipment & set bonus breakdown */
  equipmentBonuses: AggregatedEquipmentBonuses;
  /** Active 4-piece set IDs */
  activeSetIds: EquipmentSetId[];
  /** Piece count per equipment set */
  setPieceCounts: Record<EquipmentSetId, number>;
}

export const StatCalculator = {
  /**
   * Calculate complete hero stat breakdown (Base + 6-Slot Equipment + 4-Piece Set Bonuses = Final).
   * Safe to call from both React UI (Hero Detail) and CombatEngine (`buildHeroCombatUnits`).
   */
  calculateHeroStatBreakdown(
    owned: OwnedHeroData,
    legacyGearInventory: GearInstance[],
    rpgEquipmentInventory?: EquipmentData[]
  ): ComputedHeroStatBreakdown {
    const baseStats = calculateHeroStats(owned, legacyGearInventory);
    const equippedSlots = EquipmentManager.getEquippedForHero(rpgEquipmentInventory, owned.id);
    const eq = EquipmentManager.computeEquipmentBonuses(equippedSlots);

    const finalHp = Math.max(1, Math.floor((baseStats.hp + eq.hpFlat) * (1 + eq.hpPct)));
    const finalAtk = Math.max(1, Math.floor((baseStats.atk + eq.atkFlat) * (1 + eq.atkPct)));
    const finalDef = Math.max(1, Math.floor((baseStats.def + eq.defFlat) * (1 + eq.defPct)));
    const finalSpd = Math.max(1, Math.floor((baseStats.spd + eq.spdFlat) * (1 + eq.spdPct)));
    const finalCritRate = Math.min(0.98, Number((baseStats.critRate + eq.critRate).toFixed(4)));
    const finalCritDmg = Number((baseStats.critDamage + eq.critDmg).toFixed(4));
    const finalUltDmgBonus = Number((baseStats.ultDmgBonus + eq.ultDmgPct).toFixed(4));

    // Unified Combat Power formula incorporating all 6-slot stats + Ult DMG + Speed
    const combatPower = Math.floor(
      finalHp * 0.25 +
        finalAtk * 2.8 +
        finalDef * 1.9 +
        finalSpd * 4.5 +
        finalCritRate * 1200 +
        (finalCritDmg - 1.5) * 900 +
        finalUltDmgBonus * 1400
    );

    const final: EffectiveHeroStats = {
      ...baseStats,
      hp: finalHp,
      atk: finalAtk,
      def: finalDef,
      spd: finalSpd,
      critRate: finalCritRate,
      critDamage: finalCritDmg,
      ultDmgBonus: finalUltDmgBonus,
      combatPower: Math.max(baseStats.combatPower, combatPower),
    };

    const base: StatValueBreakdown = {
      hp: baseStats.hp,
      atk: baseStats.atk,
      def: baseStats.def,
      spd: baseStats.spd,
      critRate: baseStats.critRate,
      critDamage: baseStats.critDamage,
      ultDmgBonus: baseStats.ultDmgBonus,
    };

    const equipmentDelta: StatValueBreakdown = {
      hp: finalHp - baseStats.hp,
      atk: finalAtk - baseStats.atk,
      def: finalDef - baseStats.def,
      spd: finalSpd - baseStats.spd,
      critRate: Number((finalCritRate - baseStats.critRate).toFixed(4)),
      critDamage: Number((finalCritDmg - baseStats.critDamage).toFixed(4)),
      ultDmgBonus: Number((finalUltDmgBonus - baseStats.ultDmgBonus).toFixed(4)),
    };

    return {
      base,
      equipmentDelta,
      final,
      equippedSlots,
      equipmentBonuses: eq,
      activeSetIds: eq.activeSetIds,
      setPieceCounts: eq.pieceCounts,
    };
  },
};
