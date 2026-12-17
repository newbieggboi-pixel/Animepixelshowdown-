// Centralized Data-Driven Status Effect Engine (StatusEffectManager)
// Manages all Buffs (ATK_UP, DEF_UP, SPD_UP, CRIT_UP, SHIELD) and
// Debuffs (BURN, SHOCK, DEF_DOWN, ATK_DOWN, STUN) with turn-based lifecycles.

import type {
  ActiveStatusEffect,
  ModifiedCombatStats,
  StatusEffectApplication,
  StatusEffectBearer,
  StatusEffectType,
} from './types';

export interface StatusEffectMeta {
  type: StatusEffectType;
  kind: 'BUFF' | 'DEBUFF';
  /** Crisp 2-3 character ASCII badge code rendered reliably in PixiJS WebGL */
  badgeCode: string;
  nameThai: string;
  colorHex: string;
  colorNum: number;
  bgColorNum: number;
  borderColorNum: number;
  maxStacks: number;
  stackBehavior: 'STACK_AND_REFRESH' | 'REFRESH_KEEP_BEST' | 'ADD_SHIELD';
}

export const STATUS_EFFECT_META: Record<StatusEffectType, StatusEffectMeta> = {
  ATK_UP: {
    type: 'ATK_UP',
    kind: 'BUFF',
    badgeCode: 'A+',
    nameThai: 'โจมตี↑',
    colorHex: '#FB923C',
    colorNum: 0xfb923c,
    bgColorNum: 0x3b1708,
    borderColorNum: 0xf97316,
    maxStacks: 2,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  DEF_UP: {
    type: 'DEF_UP',
    kind: 'BUFF',
    badgeCode: 'D+',
    nameThai: 'ป้องกัน↑',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    bgColorNum: 0x08233a,
    borderColorNum: 0x0ea5e9,
    maxStacks: 2,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  SPD_UP: {
    type: 'SPD_UP',
    kind: 'BUFF',
    badgeCode: 'S+',
    nameThai: 'ความเร็ว↑',
    colorHex: '#34D399',
    colorNum: 0x34d399,
    bgColorNum: 0x062c22,
    borderColorNum: 0x10b981,
    maxStacks: 3,
    stackBehavior: 'STACK_AND_REFRESH',
  },
  CRIT_UP: {
    type: 'CRIT_UP',
    kind: 'BUFF',
    badgeCode: 'C+',
    nameThai: 'คริติคอล↑',
    colorHex: '#FACC15',
    colorNum: 0xfacc15,
    bgColorNum: 0x382804,
    borderColorNum: 0xeab308,
    maxStacks: 2,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  SHIELD: {
    type: 'SHIELD',
    kind: 'BUFF',
    badgeCode: 'SH',
    nameThai: 'โล่ป้องกัน',
    colorHex: '#5EEAD4',
    colorNum: 0x5eead4,
    bgColorNum: 0x083335,
    borderColorNum: 0x14b8a6,
    maxStacks: 1,
    stackBehavior: 'ADD_SHIELD',
  },
  BURN: {
    type: 'BURN',
    kind: 'DEBUFF',
    badgeCode: 'BR',
    nameThai: 'เผาไหม้',
    colorHex: '#F97316',
    colorNum: 0xf97316,
    bgColorNum: 0x431207,
    borderColorNum: 0xef4444,
    maxStacks: 3,
    stackBehavior: 'STACK_AND_REFRESH',
  },
  SHOCK: {
    type: 'SHOCK',
    kind: 'DEBUFF',
    badgeCode: 'SK',
    nameThai: 'ช็อตไฟฟ้า',
    colorHex: '#FDE047',
    colorNum: 0xfde047,
    bgColorNum: 0x332b05,
    borderColorNum: 0x38bdf8,
    maxStacks: 3,
    stackBehavior: 'STACK_AND_REFRESH',
  },
  DEF_DOWN: {
    type: 'DEF_DOWN',
    kind: 'DEBUFF',
    badgeCode: 'D-',
    nameThai: 'เกราะแตก',
    colorHex: '#F43F5E',
    colorNum: 0xf43f5e,
    bgColorNum: 0x3f0a19,
    borderColorNum: 0xe11d48,
    maxStacks: 2,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  ATK_DOWN: {
    type: 'ATK_DOWN',
    kind: 'DEBUFF',
    badgeCode: 'A-',
    nameThai: 'ลดพลังโจมตี',
    colorHex: '#C084FC',
    colorNum: 0xc084fc,
    bgColorNum: 0x2c0e42,
    borderColorNum: 0xa855f7,
    maxStacks: 2,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  STUN: {
    type: 'STUN',
    kind: 'DEBUFF',
    badgeCode: 'ST',
    nameThai: 'สตั๊น',
    colorHex: '#FDA4AF',
    colorNum: 0xfda4af,
    bgColorNum: 0x450a18,
    borderColorNum: 0xf43f5e,
    maxStacks: 1,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  DARK_VULNERABILITY: {
    type: 'DARK_VULNERABILITY',
    kind: 'DEBUFF',
    badgeCode: 'DK',
    nameThai: 'จุดอ่อนความมืด',
    colorHex: '#C084FC',
    colorNum: 0xc084fc,
    bgColorNum: 0x2a0845,
    borderColorNum: 0x9333ea,
    maxStacks: 1,
    stackBehavior: 'REFRESH_KEEP_BEST',
  },
  CORRUPTION: {
    type: 'CORRUPTION',
    kind: 'DEBUFF',
    badgeCode: 'CR',
    nameThai: 'กัดกร่อน',
    colorHex: '#E879F9',
    colorNum: 0xe879f9,
    bgColorNum: 0x3b0764,
    borderColorNum: 0xa855f7,
    maxStacks: 3,
    stackBehavior: 'STACK_AND_REFRESH',
  },
};

export interface TurnStartDotEvent {
  type: 'BURN' | 'SHOCK' | 'CORRUPTION';
  damage: number;
  stacks: number;
  sourceId: string;
  labelThai: string;
}

export interface TurnStartResult {
  dotEvents: TurnStartDotEvent[];
  totalDotDamage: number;
  isStunned: boolean;
}

export interface ApplyStatusResult {
  applied: boolean;
  instance: ActiveStatusEffect | null;
  stacked: boolean;
  refreshed: boolean;
}

let statusInstanceCounter = 1;

function ensureStatusList(unit: StatusEffectBearer): ActiveStatusEffect[] {
  if (!Array.isArray(unit.activeStatuses)) {
    unit.activeStatuses = [];
  }
  return unit.activeStatuses;
}

function syncUnitShieldTotal(unit: StatusEffectBearer): void {
  const list = ensureStatusList(unit);
  let total = 0;
  for (const s of list) {
    if (s.type === 'SHIELD' && s.duration > 0 && s.value > 0) {
      total += s.value;
    }
  }
  unit.shieldHp = Math.max(0, Math.floor(total));
  if (unit.shieldHp > unit.maxShieldHp) {
    unit.maxShieldHp = unit.shieldHp;
  }
}

export const StatusEffectManager = {
  isBuff(type: StatusEffectType): boolean {
    return STATUS_EFFECT_META[type].kind === 'BUFF';
  },

  isDebuff(type: StatusEffectType): boolean {
    return STATUS_EFFECT_META[type].kind === 'DEBUFF';
  },

  hasStatus(unit: StatusEffectBearer, type: StatusEffectType): boolean {
    const list = ensureStatusList(unit);
    return list.some((s) => s.type === type && s.duration > 0 && (s.type !== 'SHIELD' || s.value > 0));
  },

  getStatusStacks(unit: StatusEffectBearer, type: StatusEffectType): number {
    const list = ensureStatusList(unit);
    const found = list.find((s) => s.type === type && s.duration > 0);
    return found ? found.stacks : 0;
  },

  getActiveStatuses(unit: StatusEffectBearer): ActiveStatusEffect[] {
    return ensureStatusList(unit).filter(
      (s) => s.duration > 0 && (s.type !== 'SHIELD' || s.value > 0)
    );
  },

  /**
   * Apply a status effect to a combat unit, resolving stacking rules, duration refreshes,
   * and scaling fractional SHIELD / BURN / SHOCK values into concrete combat numbers.
   */
  applyStatus(
    target: StatusEffectBearer,
    effect: StatusEffectApplication | ActiveStatusEffect,
    source?: StatusEffectBearer | string,
    rng: () => number = Math.random
  ): ApplyStatusResult {
    if (target.hp <= 0) {
      return { applied: false, instance: null, stacked: false, refreshed: false };
    }

    const sourceUnit = typeof source === 'object' && source !== null ? source : undefined;
    const rawChance = 'chance' in effect && effect.chance !== undefined ? effect.chance : 1;
    const effectHitBonus =
      STATUS_EFFECT_META[effect.type].kind === 'DEBUFF'
        ? sourceUnit?.characterData?.skills.passive.effectHitRateBonus ?? 0
        : 0;
    const chance = Math.min(1, rawChance + effectHitBonus);
    if (chance < 1 && rng() > chance) {
      return { applied: false, instance: null, stacked: false, refreshed: false };
    }

    const sourceId =
      typeof source === 'string'
        ? source
        : source?.heroId || source?.unitId || ('sourceId' in effect ? effect.sourceId : 'system');

    const meta = STATUS_EFFECT_META[effect.type];
    const duration = Math.max(1, Math.round(effect.duration));
    const addStacks = Math.max(1, Math.round(effect.stacks ?? 1));

    // Resolve concrete value for SHIELD (fraction of target maxHP) and BURN/SHOCK/CORRUPTION (fraction of source ATK)
    let resolvedValue = effect.value;
    if (effect.type === 'SHIELD') {
      const healShieldBoost = 1 + (sourceUnit?.healShieldPct ?? 0);
      if (resolvedValue > 0 && resolvedValue <= 2.0) {
        resolvedValue = Math.max(1, Math.floor(target.maxHP * resolvedValue * healShieldBoost));
      } else {
        resolvedValue = Math.max(1, Math.floor(resolvedValue * healShieldBoost));
      }
    } else if (effect.type === 'BURN' || effect.type === 'SHOCK' || effect.type === 'CORRUPTION') {
      if (resolvedValue > 0 && resolvedValue <= 3.0) {
        const baseAtk = sourceUnit ? this.getModifiedStats(sourceUnit).atk : target.maxHP * 0.04;
        resolvedValue = Math.max(10, Math.floor(baseAtk * resolvedValue));
      } else {
        resolvedValue = Math.max(10, Math.floor(resolvedValue));
      }
    }

    const list = ensureStatusList(target);
    const existing = list.find((s) => s.type === effect.type && s.duration > 0);

    if (existing) {
      if (meta.stackBehavior === 'ADD_SHIELD') {
        existing.value = Math.min(target.maxHP, Math.floor(existing.value + resolvedValue));
        existing.duration = Math.max(existing.duration, duration);
        existing.sourceId = sourceId;
        syncUnitShieldTotal(target);
        return { applied: true, instance: existing, stacked: true, refreshed: true };
      }

      if (meta.stackBehavior === 'STACK_AND_REFRESH') {
        const prevStacks = existing.stacks;
        existing.stacks = Math.min(meta.maxStacks, existing.stacks + addStacks);
        existing.duration = Math.max(existing.duration, duration);
        existing.value = Math.max(existing.value, resolvedValue);
        existing.sourceId = sourceId;
        return {
          applied: true,
          instance: existing,
          stacked: existing.stacks > prevStacks,
          refreshed: true,
        };
      }

      // REFRESH_KEEP_BEST
      existing.duration = Math.max(existing.duration, duration);
      existing.value = Math.max(existing.value, resolvedValue);
      existing.stacks = Math.min(meta.maxStacks, Math.max(existing.stacks, addStacks));
      existing.sourceId = sourceId;
      return { applied: true, instance: existing, stacked: false, refreshed: true };
    }

    const created: ActiveStatusEffect = {
      id: `st_${statusInstanceCounter++}`,
      type: effect.type,
      duration,
      stacks: Math.min(meta.maxStacks, addStacks),
      value: resolvedValue,
      sourceId,
    };
    list.push(created);

    if (effect.type === 'SHIELD') {
      syncUnitShieldTotal(target);
    }

    return { applied: true, instance: created, stacked: false, refreshed: false };
  },

  /**
   * Lifecycle hook: called at the start of a unit's turn.
   * Computes DoT ticks (BURN, SHOCK) and checks for STUN (turn skip).
   */
  processTurnStart(unit: StatusEffectBearer): TurnStartResult {
    const list = ensureStatusList(unit);
    const dotEvents: TurnStartDotEvent[] = [];
    let totalDotDamage = 0;
    let isStunned = false;

    for (const st of list) {
      if (st.duration <= 0) continue;
      if (st.type === 'STUN') {
        isStunned = true;
      } else if (st.type === 'BURN' || st.type === 'SHOCK' || st.type === 'CORRUPTION') {
        const dmg = Math.max(5, Math.floor(st.value * Math.max(1, st.stacks)));
        totalDotDamage += dmg;
        dotEvents.push({
          type: st.type,
          damage: dmg,
          stacks: st.stacks,
          sourceId: st.sourceId,
          labelThai:
            st.type === 'BURN'
              ? 'เผาไหม้'
              : st.type === 'SHOCK'
                ? 'ช็อตไฟฟ้า'
                : 'กัดกร่อน',
        });
      }
    }

    return { dotEvents, totalDotDamage, isStunned };
  },

  /**
   * Lifecycle hook: called at the end of a unit's turn.
   * Decrements turn durations by 1 and removes expired or depleted status effects.
   */
  processTurnEnd(unit: StatusEffectBearer): StatusEffectType[] {
    const list = ensureStatusList(unit);
    const expired: StatusEffectType[] = [];
    const remaining: ActiveStatusEffect[] = [];

    for (const st of list) {
      st.duration -= 1;
      const depletedShield = st.type === 'SHIELD' && st.value <= 0;
      if (st.duration <= 0 || depletedShield) {
        expired.push(st.type);
      } else {
        remaining.push(st);
      }
    }

    unit.activeStatuses = remaining;
    syncUnitShieldTotal(unit);
    return expired;
  },

  /**
   * Absorb incoming damage using active SHIELD status instances before HP loss.
   */
  absorbShield(
    unit: StatusEffectBearer,
    incomingDamage: number
  ): { absorbed: number; remainingDamage: number; shieldBroken: boolean } {
    const raw = Math.max(0, Math.floor(incomingDamage));
    if (raw <= 0) {
      return { absorbed: 0, remainingDamage: 0, shieldBroken: false };
    }

    const list = ensureStatusList(unit);
    let remaining = raw;
    let absorbed = 0;
    let hadShield = false;

    for (const st of list) {
      if (st.type === 'SHIELD' && st.duration > 0 && st.value > 0 && remaining > 0) {
        hadShield = true;
        const take = Math.min(st.value, remaining);
        st.value = Math.max(0, st.value - take);
        remaining -= take;
        absorbed += take;
      }
    }

    // Remove depleted shield instances immediately
    if (absorbed > 0) {
      unit.activeStatuses = list.filter((s) => !(s.type === 'SHIELD' && s.value <= 0));
    }
    syncUnitShieldTotal(unit);

    // Fallback for any legacy shieldHp added outside StatusEffectManager
    if (unit.shieldHp > 0 && remaining > 0 && !hadShield) {
      const take = Math.min(unit.shieldHp, remaining);
      unit.shieldHp = Math.max(0, unit.shieldHp - take);
      remaining -= take;
      absorbed += take;
      hadShield = true;
    }

    return {
      absorbed,
      remainingDamage: remaining,
      shieldBroken: hadShield && unit.shieldHp <= 0,
    };
  },

  /**
   * Cleanse up to `count` active debuffs from a unit.
   */
  cleanseDebuffs(unit: StatusEffectBearer, count = 1): StatusEffectType[] {
    const list = ensureStatusList(unit);
    const priority: StatusEffectType[] = [
      'STUN',
      'DEF_DOWN',
      'DARK_VULNERABILITY',
      'CORRUPTION',
      'SHOCK',
      'BURN',
      'ATK_DOWN',
    ];
    const removed: StatusEffectType[] = [];

    for (const type of priority) {
      if (removed.length >= count) break;
      const idx = list.findIndex((s) => s.type === type && s.duration > 0);
      if (idx !== -1) {
        list.splice(idx, 1);
        removed.push(type);
      }
    }

    return removed;
  },

  /**
   * Extend the remaining duration of all active debuffs on a unit by `extraTurns`.
   */
  extendDebuffs(unit: StatusEffectBearer, extraTurns = 1): number {
    if (unit.hp <= 0 || extraTurns <= 0) return 0;
    const list = ensureStatusList(unit);
    let extended = 0;
    for (const st of list) {
      if (st.duration > 0 && STATUS_EFFECT_META[st.type].kind === 'DEBUFF') {
        st.duration = Math.min(9, st.duration + Math.round(extraTurns));
        extended += 1;
      }
    }
    return extended;
  },

  /**
   * Dynamically calculate effective ATK, DEF, SPD, CritRate, CritDmg, and Shield
   * based on all active buffs and debuffs on the unit.
   */
  getModifiedStats(unit: StatusEffectBearer): ModifiedCombatStats {
    const list = ensureStatusList(unit);

    let atkPct = 0;
    let defPct = 0;
    let spdPct = 0;
    let critRateBonus = 0;
    let shieldTotal = 0;
    let isStunned = false;
    let activeBuffCount = 0;
    let activeDebuffCount = 0;

    for (const st of list) {
      if (st.duration <= 0) continue;
      if (st.type === 'SHIELD' && st.value <= 0) continue;

      const meta = STATUS_EFFECT_META[st.type];
      if (meta.kind === 'BUFF') activeBuffCount += 1;
      else activeDebuffCount += 1;

      const stackedVal =
        meta.stackBehavior === 'STACK_AND_REFRESH'
          ? st.value * Math.max(1, st.stacks)
          : st.value;

      switch (st.type) {
        case 'ATK_UP':
          atkPct += stackedVal;
          break;
        case 'ATK_DOWN':
          atkPct -= stackedVal;
          break;
        case 'DEF_UP':
          defPct += stackedVal;
          break;
        case 'DEF_DOWN':
          defPct -= stackedVal;
          break;
        case 'SPD_UP':
          spdPct += stackedVal;
          break;
        case 'CRIT_UP':
          critRateBonus += stackedVal;
          break;
        case 'SHIELD':
          shieldTotal += st.value;
          break;
        case 'STUN':
          isStunned = true;
          break;
        default:
          break;
      }
    }

    // Clamp modifiers to sane RPG bounds so debuffs never invert stats negative
    const clampedAtkPct = Math.max(-0.55, Math.min(2.0, atkPct));
    const clampedDefPct = Math.max(-0.65, Math.min(2.0, defPct));
    const clampedSpdPct = Math.max(-0.5, Math.min(1.5, spdPct));

    const effectiveShield = Math.max(shieldTotal, unit.shieldHp || 0);

    return {
      hp: Math.max(0, unit.hp),
      maxHP: Math.max(1, unit.maxHP),
      atk: Math.max(1, Math.round(unit.atk * (1 + clampedAtkPct))),
      def: Math.max(0, Math.round(unit.def * (1 + clampedDefPct))),
      spd: Math.max(20, Math.round(unit.spd * (1 + clampedSpdPct))),
      critRate: Math.max(0, Math.min(1, unit.critRate + critRateBonus)),
      critDmg: Math.max(1.0, unit.critDamage),
      shieldTotal: Math.max(0, Math.floor(effectiveShield)),
      isStunned,
      atkModifierPct: clampedAtkPct,
      defModifierPct: clampedDefPct,
      spdModifierPct: clampedSpdPct,
      critRateBonus,
      activeBuffCount,
      activeDebuffCount,
    };
  },
};
