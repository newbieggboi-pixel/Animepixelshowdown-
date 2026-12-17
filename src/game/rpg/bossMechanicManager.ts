// Phase 4: Data-Driven Boss Mechanic Engine (Dragon, Golem, Phantom, Ancient King, Void Beast)
// Integrates cleanly with StatusEffectManager, CombatCalculator, and Top Boss HP Bar HUD.

import { StatusEffectManager } from './statusEffectManager';
import type {
  BossActiveIndicator,
  BossMechanicSpec,
  SkillDefinition,
  StatusEffectApplication,
  StatusEffectBearer,
} from './types';

export interface BossHitEvaluation {
  hitBlocked: boolean;
  damageMultiplier: number;
  popupNote?: string;
}

export interface BossPhaseTransitionResult {
  triggered: boolean;
  titleThai?: string;
  subtitleThai?: string;
  tintHex?: string;
}

export interface BossMechanicCarrier extends StatusEffectBearer {
  nameThai?: string;
  isBoss?: boolean;
  bossTurnCount?: number;
  isBossCharging?: boolean;
  bossChargeSkillName?: string;
  bossPhase?: 1 | 2;
  bossPhaseShifted?: boolean;
  bossTintOverrideHex?: string;
}

export interface BossTurnDecision {
  kind: 'CHARGE_TELEGRAPH' | 'CHARGE_UNLEASH' | 'PHASE2_AOE' | 'SPECIAL_SKILL' | 'BASIC';
  skillNameThai: string;
  skillMultiplier: number;
  isAoe: boolean;
  isUltimate: boolean;
  defIgnore: number;
  bonusStatuses: StatusEffectApplication[];
  warningTitleThai?: string;
  warningSkillThai?: string;
  selfShieldPct?: number;
}

export const BossMechanicManager = {
  getMechanics(unit?: { characterData?: { bossMechanics?: BossMechanicSpec[] } }): BossMechanicSpec[] {
    return unit?.characterData?.bossMechanics ?? [];
  },

  hasMechanic(
    unit: { characterData?: { bossMechanics?: BossMechanicSpec[] } } | undefined,
    id: BossMechanicSpec['id']
  ): boolean {
    return this.getMechanics(unit).some((m) => m.id === id);
  },

  /**
   * Evaluate boss defensive/evasive gimmicks on incoming player attacks:
   * - GOLEM_STONE_ARMOR: -65% DMG unless DEF_DOWN is active (+25% bonus when shattered)
   * - PHANTOM_EVASION: 40% dodge / 0.55x grazing on single-target non-SHOCK; +35% DMG on AoE or SHOCK
   */
  evaluateIncomingHit(
    target: BossMechanicCarrier,
    skill: SkillDefinition | undefined,
    isAoe: boolean,
    rng: () => number = Math.random
  ): BossHitEvaluation {
    const mechanics = this.getMechanics(target);
    if (mechanics.length === 0) {
      return { hitBlocked: false, damageMultiplier: 1 };
    }

    let mult = 1;
    let popupNote: string | undefined;
    const isSkillAoe = isAoe || skill?.targetType === 'ALL_ENEMIES';

    for (const mech of mechanics) {
      if (mech.id === 'GOLEM_STONE_ARMOR') {
        if (StatusEffectManager.hasStatus(target, 'DEF_DOWN')) {
          mult *= 1.25;
          popupNote = 'เกราะหินแตก +25%!';
        } else {
          mult *= 0.35;
          popupNote = 'เกราะศิลา -65%';
        }
      } else if (mech.id === 'PHANTOM_EVASION') {
        const hasShock = StatusEffectManager.hasStatus(target, 'SHOCK');
        if (isSkillAoe || hasShock) {
          mult *= 1.35;
          popupNote = hasShock ? 'แพ้ทาง SHOCK +35%!' : 'แพ้ทาง AoE +35%!';
        } else if (rng() < 0.4) {
          return {
            hitBlocked: true,
            damageMultiplier: 0,
            popupNote: 'หลบเงามายา!',
          };
        } else {
          mult *= 0.55;
          popupNote = 'เฉียดเงา -45%';
        }
      }
    }

    return {
      hitBlocked: false,
      damageMultiplier: mult,
      popupNote,
    };
  },

  /**
   * Check post-damage HP phase shift (Ancient King < 50% HP -> cleanse debuffs, ATK_UP + SPD_UP, tint shift).
   */
  checkPostDamageTransitions(target: BossMechanicCarrier): BossPhaseTransitionResult {
    if (target.hp <= 0) {
      return { triggered: false };
    }
    if (!this.hasMechanic(target, 'ANCIENT_KING_PHASE_SHIFT')) {
      return { triggered: false };
    }
    if (target.bossPhaseShifted) {
      return { triggered: false };
    }
    const threshold =
      this.getMechanics(target).find((m) => m.id === 'ANCIENT_KING_PHASE_SHIFT')?.threshold ?? 0.5;
    if (target.hp / Math.max(1, target.maxHP) > threshold) {
      return { triggered: false };
    }

    target.bossPhaseShifted = true;
    target.bossPhase = 2;
    target.bossTintOverrideHex = '#D946EF';
    StatusEffectManager.cleanseDebuffs(target, 99);
    StatusEffectManager.applyStatus(
      target,
      { type: 'ATK_UP', duration: 4, value: 0.3, applyTo: 'SELF' },
      target
    );
    StatusEffectManager.applyStatus(
      target,
      { type: 'SPD_UP', duration: 4, value: 0.25, applyTo: 'SELF' },
      target
    );

    return {
      triggered: true,
      titleThai: target.nameThai ?? 'ราชันย์โบราณ เซราฟิม',
      subtitleThai: 'เข้าสู่เฟส 2: คลั่ง! ล้างดีบัฟ + ATK/SPD พุ่งทะยาน',
      tintHex: '#D946EF',
    };
  },

  /**
   * Select turn behavior for bosses with Phase 4 data-driven mechanics.
   * Returns null if this boss does not override the standard turn logic.
   */
  decideBossTurnAction(boss: BossMechanicCarrier): BossTurnDecision | null {
    const mechanics = this.getMechanics(boss);
    if (mechanics.length === 0) return null;

    const turn = (boss.bossTurnCount ?? 0) + 1;
    boss.bossTurnCount = turn;

    // 1. Dragon: 1-turn charge telegraph -> next turn unleashed Fire Breath AoE + BURN
    if (this.hasMechanic(boss, 'DRAGON_CHARGE_BREATH')) {
      if (boss.isBossCharging) {
        boss.isBossCharging = false;
        boss.bossChargeSkillName = undefined;
        return {
          kind: 'CHARGE_UNLEASH',
          skillNameThai: 'มังกรพิโรธ: ลมหายใจอัคคี',
          skillMultiplier: 2.35,
          isAoe: true,
          isUltimate: true,
          defIgnore: 0.18,
          bonusStatuses: [
            { type: 'BURN', duration: 3, value: 0.42, stacks: 2, chance: 0.9, applyTo: 'TARGET' },
          ],
        };
      }
      if (turn % 2 === 1 && turn >= 1) {
        boss.isBossCharging = true;
        boss.bossChargeSkillName = 'มังกรพิโรธ: ลมหายใจอัคคี';
        return {
          kind: 'CHARGE_TELEGRAPH',
          skillNameThai: 'กำลังชาร์จลมหายใจมังกร!',
          skillMultiplier: 0,
          isAoe: false,
          isUltimate: false,
          defIgnore: 0,
          bonusStatuses: [{ type: 'ATK_UP', duration: 2, value: 0.2, chance: 1, applyTo: 'SELF' }],
          warningTitleThai: boss.nameThai ?? 'มังกรเพลิงพิโรธ',
          warningSkillThai: 'กำลังชาร์จลมหายใจอัคคี — เตรียมโล่หรือฮีลด่วน!',
          selfShieldPct: 0.1,
        };
      }
      return {
        kind: 'BASIC',
        skillNameThai: 'กรงเล็บมังกรเพลิง',
        skillMultiplier: 1.15,
        isAoe: false,
        isUltimate: false,
        defIgnore: 0,
        bonusStatuses: [{ type: 'BURN', duration: 2, value: 0.3, stacks: 1, chance: 0.65, applyTo: 'TARGET' }],
      };
    }

    // 2. Ancient King: Enraged AoE barrage in Phase 2 every 2 turns
    if (this.hasMechanic(boss, 'ANCIENT_KING_PHASE_SHIFT')) {
      const inPhase2 = boss.bossPhase === 2;
      if (inPhase2 && turn % 2 === 0) {
        return {
          kind: 'PHASE2_AOE',
          skillNameThai: 'พิพากษาเฟส 2: ดาวตกสุริยันต์',
          skillMultiplier: 2.2,
          isAoe: true,
          isUltimate: true,
          defIgnore: 0.22,
          bonusStatuses: [
            { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 0.8, applyTo: 'TARGET' },
            { type: 'BURN', duration: 2, value: 0.32, stacks: 1, chance: 0.75, applyTo: 'TARGET' },
          ],
        };
      }
      if (turn % 3 === 0) {
        return {
          kind: 'SPECIAL_SKILL',
          skillNameThai: 'คลื่นแสงราชันย์',
          skillMultiplier: 1.55,
          isAoe: true,
          isUltimate: false,
          defIgnore: 0.12,
          bonusStatuses: [{ type: 'ATK_UP', duration: 2, value: 0.15, chance: 0.9, applyTo: 'SELF' }],
        };
      }
      return {
        kind: 'BASIC',
        skillNameThai: inPhase2 ? 'ดาบแสงคลั่ง' : 'คมดาบพิพากษา',
        skillMultiplier: inPhase2 ? 1.32 : 1.08,
        isAoe: false,
        isUltimate: false,
        defIgnore: inPhase2 ? 0.12 : 0,
        bonusStatuses: [],
      };
    }

    // 3. Void Beast: Stacking BURN + ATK_DOWN + STUN pressure
    if (this.hasMechanic(boss, 'VOID_BEAST_CORRUPTION')) {
      if (turn % 3 === 0) {
        return {
          kind: 'SPECIAL_SKILL',
          skillNameThai: 'กลืนกินห้วงอเวจี (Void Cataclysm)',
          skillMultiplier: 1.95,
          isAoe: true,
          isUltimate: true,
          defIgnore: 0.15,
          bonusStatuses: [
            { type: 'BURN', duration: 3, value: 0.36, stacks: 2, chance: 0.9, applyTo: 'TARGET' },
            { type: 'ATK_DOWN', duration: 2, value: 0.25, chance: 0.85, applyTo: 'TARGET' },
            { type: 'STUN', duration: 1, value: 1, chance: 0.3, applyTo: 'TARGET' },
          ],
        };
      }
      return {
        kind: turn % 2 === 0 ? 'SPECIAL_SKILL' : 'BASIC',
        skillNameThai: turn % 2 === 0 ? 'คลื่นคำสาปสุญญตา' : 'กรงเล็บอเวจี',
        skillMultiplier: turn % 2 === 0 ? 1.35 : 1.1,
        isAoe: turn % 2 === 0,
        isUltimate: false,
        defIgnore: 0.08,
        bonusStatuses: [
          { type: 'BURN', duration: 2, value: 0.3, stacks: 1, chance: 0.8, applyTo: 'TARGET' },
          { type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.65, applyTo: 'TARGET' },
          { type: 'STUN', duration: 1, value: 1, chance: 0.22, applyTo: 'TARGET' },
        ],
      };
    }

    // 4. Golem: Heavy Slam + self DEF_UP
    if (this.hasMechanic(boss, 'GOLEM_STONE_ARMOR')) {
      if (turn % 3 === 0) {
        return {
          kind: 'SPECIAL_SKILL',
          skillNameThai: 'พสุธาถล่มปฐพี',
          skillMultiplier: 1.75,
          isAoe: true,
          isUltimate: true,
          defIgnore: 0.1,
          bonusStatuses: [
            { type: 'DEF_UP', duration: 2, value: 0.25, chance: 1, applyTo: 'SELF' },
            { type: 'STUN', duration: 1, value: 1, chance: 0.28, applyTo: 'TARGET' },
          ],
          selfShieldPct: 0.12,
        };
      }
      return {
        kind: 'BASIC',
        skillNameThai: 'หมัดศิลาหนักหน่วง',
        skillMultiplier: 1.15,
        isAoe: false,
        isUltimate: false,
        defIgnore: 0,
        bonusStatuses: [{ type: 'ATK_DOWN', duration: 2, value: 0.15, chance: 0.45, applyTo: 'TARGET' }],
      };
    }

    // 5. Phantom: High-speed Mirage strikes + DEF_DOWN
    if (this.hasMechanic(boss, 'PHANTOM_EVASION')) {
      if (turn % 3 === 0) {
        return {
          kind: 'SPECIAL_SKILL',
          skillNameThai: 'คมมีดมายาราตรี',
          skillMultiplier: 1.8,
          isAoe: true,
          isUltimate: true,
          defIgnore: 0.18,
          bonusStatuses: [
            { type: 'SPD_UP', duration: 2, value: 0.2, chance: 1, applyTo: 'SELF' },
            { type: 'DEF_DOWN', duration: 2, value: 0.22, chance: 0.75, applyTo: 'TARGET' },
          ],
        };
      }
      return {
        kind: 'BASIC',
        skillNameThai: 'แทงเงาลวงตา',
        skillMultiplier: 1.18,
        isAoe: false,
        isUltimate: false,
        defIgnore: 0.12,
        bonusStatuses: [{ type: 'DEF_DOWN', duration: 2, value: 0.18, chance: 0.55, applyTo: 'TARGET' }],
      };
    }

    return null;
  },

  /** Live mechanic/phase badges rendered on the Top Boss HP Bar HUD */
  getActiveBossIndicators(boss: BossMechanicCarrier | undefined): BossActiveIndicator[] {
    if (!boss) return [];
    const indicators: BossActiveIndicator[] = [];

    for (const mech of this.getMechanics(boss)) {
      if (mech.id === 'DRAGON_CHARGE_BREATH') {
        indicators.push(
          boss.isBossCharging
            ? { id: 'dragon_charge', labelThai: 'กำลังชาร์จพ่นไฟ AoE!', tone: 'danger' }
            : { id: 'dragon_breath', labelThai: 'มังกรไฟ: เผาไหม้ BURN', tone: 'warning' }
        );
      } else if (mech.id === 'GOLEM_STONE_ARMOR') {
        const broken = StatusEffectManager.hasStatus(boss, 'DEF_DOWN');
        indicators.push(
          broken
            ? { id: 'golem_broken', labelThai: 'เกราะหินแตก (+25% DMG)', tone: 'vulnerable' }
            : { id: 'golem_armor', labelThai: 'เกราะศิลา (-65% DMG · รอ DEF_DOWN)', tone: 'warning' }
        );
      } else if (mech.id === 'PHANTOM_EVASION') {
        const shocked = StatusEffectManager.hasStatus(boss, 'SHOCK');
        indicators.push(
          shocked
            ? { id: 'phantom_shocked', labelThai: 'ติด SHOCK (รับ DMG +35%)', tone: 'vulnerable' }
            : { id: 'phantom_evade', labelThai: 'หลบตีเดี่ยว · แพ้ทาง AoE/SHOCK', tone: 'warning' }
        );
      } else if (mech.id === 'ANCIENT_KING_PHASE_SHIFT') {
        indicators.push(
          boss.bossPhase === 2
            ? { id: 'king_p2', labelThai: 'เฟส 2 คลั่ง! (ATK/SPD พุ่ง)', tone: 'danger' }
            : { id: 'king_p1', labelThai: 'เฟส 1 · เปลี่ยนเฟสที่ 50% HP', tone: 'buff' }
        );
      } else if (mech.id === 'VOID_BEAST_CORRUPTION') {
        indicators.push({
          id: 'void_dot',
          labelThai: 'คำสาปสุญญตา (BURN + ATK_DOWN + STUN)',
          tone: 'danger',
        });
      }
    }

    return indicators;
  },
};
