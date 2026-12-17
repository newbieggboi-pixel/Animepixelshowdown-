// Phase 2 Turn-Based RPG Architecture: Team Formation Mechanics & Battlefield Slot Positioning
// Supports 2-3, 3-2, 1-4, and 4-1 formations with Front Row (+15% DEF, high aggro)
// and Back Row (+20% ATK, protected from basic melee while Front Row stands).

import type { RpgRole, SkillDefinition } from './types';

export type FormationId = '2-3' | '3-2' | '1-4' | '4-1';
export type FormationRow = 'FRONT' | 'BACK';

export interface FormationSlotSpec {
  slotIndex: number;
  row: FormationRow;
  x: number;
  y: number;
  /** Front row: +15% DEF (0.15); Back row: 0 */
  defBonusPct: number;
  /** Back row: +20% ATK (0.20); Front row: 0 */
  atkBonusPct: number;
  /** Relative enemy single-target aggro weight */
  aggroWeight: number;
}

export interface FormationDefinition {
  id: FormationId;
  label: string;
  nameThai: string;
  shortDescThai: string;
  frontCount: number;
  backCount: number;
  slots: FormationSlotSpec[];
}

export const FRONT_ROW_DEF_BONUS = 0.15; // +15% DEF
export const BACK_ROW_ATK_BONUS = 0.20;  // +20% ATK
export const DEFAULT_FORMATION: FormationId = '2-3';
export const ALL_FORMATION_IDS: FormationId[] = ['2-3', '3-2', '1-4', '4-1'];

function buildRowSlots(
  frontCoords: [number, number][],
  backCoords: [number, number][]
): FormationSlotSpec[] {
  const slots: FormationSlotSpec[] = [];
  let idx = 0;
  for (const [x, y] of frontCoords) {
    slots.push({
      slotIndex: idx++,
      row: 'FRONT',
      x,
      y,
      defBonusPct: FRONT_ROW_DEF_BONUS,
      atkBonusPct: 0,
      aggroWeight: 3.4,
    });
  }
  for (const [x, y] of backCoords) {
    slots.push({
      slotIndex: idx++,
      row: 'BACK',
      x,
      y,
      defBonusPct: 0,
      atkBonusPct: BACK_ROW_ATK_BONUS,
      aggroWeight: 1.0,
    });
  }
  return slots;
}

/**
 * Battlefield world coordinates (WORLD_W = 360, WORLD_H = 180):
 * - Front Row: x = 114..128 (closer to center/enemies, protects Back Row)
 * - Back Row:  x = 52..72  (rear firing line with +20% ATK bonus)
 * Floor band spans roughly y = 84..156 for clean depth-sorting without clipping HUD.
 */
export const FORMATION_CONFIGS: Record<FormationId, FormationDefinition> = {
  '2-3': {
    id: '2-3',
    label: '2-3',
    nameThai: 'แนวรุกสมดุล (หน้า 2 • หลัง 3)',
    shortDescThai: 'หน้า 2 ตัว (+15% DEF) • หลัง 3 ตัว (+20% ATK)',
    frontCount: 2,
    backCount: 3,
    slots: buildRowSlots(
      [
        [120, 102],
        [124, 144],
      ],
      [
        [62, 88],
        [54, 122],
        [66, 154],
      ]
    ),
  },
  '3-2': {
    id: '3-2',
    label: '3-2',
    nameThai: 'ป้อมปราการ (หน้า 3 • หลัง 2)',
    shortDescThai: 'หน้า 3 ตัว (+15% DEF) • หลัง 2 ตัว (+20% ATK)',
    frontCount: 3,
    backCount: 2,
    slots: buildRowSlots(
      [
        [118, 88],
        [128, 122],
        [118, 154],
      ],
      [
        [60, 104],
        [64, 144],
      ]
    ),
  },
  '1-4': {
    id: '1-4',
    label: '1-4',
    nameThai: 'หอกทะลวงเดี่ยว (หน้า 1 • หลัง 4)',
    shortDescThai: 'หน้า 1 แทงค์ (+15% DEF) • หลัง 4 ดาเมจ (+20% ATK)',
    frontCount: 1,
    backCount: 4,
    slots: buildRowSlots(
      [[128, 122]],
      [
        [58, 84],
        [72, 108],
        [56, 134],
        [72, 156],
      ]
    ),
  },
  '4-1': {
    id: '4-1',
    label: '4-1',
    nameThai: 'กำแพงเหล็ก (หน้า 4 • หลัง 1)',
    shortDescThai: 'หน้า 4 แนวหน้า (+15% DEF) • หลัง 1 แครี่ (+20% ATK)',
    frontCount: 4,
    backCount: 1,
    slots: buildRowSlots(
      [
        [114, 84],
        [128, 108],
        [114, 134],
        [128, 156],
      ],
      [[56, 122]]
    ),
  },
};

export function normalizeFormationId(value: unknown): FormationId {
  if (value === '2-3' || value === '3-2' || value === '1-4' || value === '4-1') {
    return value;
  }
  return DEFAULT_FORMATION;
}

export function getFormationConfig(formationId?: FormationId): FormationDefinition {
  return FORMATION_CONFIGS[normalizeFormationId(formationId)];
}

export function getFormationSlotSpec(
  formationId: FormationId | undefined,
  slotIndex: number
): FormationSlotSpec {
  const cfg = getFormationConfig(formationId);
  return cfg.slots[slotIndex % cfg.slots.length];
}

export interface FormationTargetableUnit {
  unitId: string;
  hp: number;
  maxHP: number;
  isEnemy: boolean;
  formationRow?: FormationRow;
  rpgRole?: RpgRole;
  x: number;
}

export interface FormationTargetOptions {
  /** True for AoE or backline-piercing/assassin skills that ignore front-row protection */
  canBypassFrontline?: boolean;
  /** True when the attacker is performing a melee single-target strike */
  isMelee?: boolean;
  /** Skill being used (used to infer AoE / assassin backline-bypass) */
  skill?: SkillDefinition;
  rng?: () => number;
}

/**
 * Determine whether an enemy skill can bypass the Front Row to strike Back Row units.
 * - AoE (`ALL_ENEMIES`) always hits everyone.
 * - Assassin / high-DEF-ignore skills (`defIgnore >= 0.25` or name contains assassin/backline keywords)
 *   can target Back Row even while Front Row is standing.
 */
export function doesSkillBypassFrontline(
  skill?: SkillDefinition,
  attackerRole?: RpgRole
): boolean {
  if (!skill) return false;
  if (skill.targetType === 'ALL_ENEMIES') return true;
  if ((skill.defIgnore ?? 0) >= 0.25) return true;
  if (attackerRole === 'Sub DPS' && (skill.cooldown ?? 0) > 0) return true;
  return false;
}

/**
 * Select a hero target for an enemy attack respecting Team Formation rules:
 * - Basic melee attacks CANNOT target Back Row while any Front Row ally is alive.
 * - Ranged / non-bypass single-target attacks heavily prioritize Front Row (3.4x aggro weight,
 *   plus extra weight on Tank role).
 * - Backline-bypass / Assassin skills can strike Back Row directly (favoring fragile carries).
 */
export function selectHeroTargetWithFormation<T extends FormationTargetableUnit>(
  aliveHeroes: T[],
  options: FormationTargetOptions = {}
): T | null {
  if (aliveHeroes.length === 0) return null;
  const rng = options.rng ?? Math.random;

  const frontHeroes = aliveHeroes.filter((h) => (h.formationRow ?? 'FRONT') === 'FRONT');
  const backHeroes = aliveHeroes.filter((h) => h.formationRow === 'BACK');

  const bypass =
    options.canBypassFrontline || doesSkillBypassFrontline(options.skill);

  // Strict protection: melee single-target attacks are blocked by living Front Row units
  if (options.isMelee && !bypass && frontHeroes.length > 0) {
    return pickWeightedHero(frontHeroes, rng, false);
  }

  // Assassin / backline bypass: can specifically hunt Back Row carries
  if (bypass && backHeroes.length > 0) {
    return pickWeightedHero(backHeroes, rng, true);
  }

  // Ranged single-target while Front Row stands: heavily favor Front Row aggro
  if (frontHeroes.length > 0) {
    // 80% chance to focus Front Row, 20% chance to snipe Back Row (if any exist)
    if (backHeroes.length === 0 || rng() < 0.80) {
      return pickWeightedHero(frontHeroes, rng, false);
    }
    return pickWeightedHero(backHeroes, rng, false);
  }

  return pickWeightedHero(aliveHeroes, rng, false);
}

function pickWeightedHero<T extends FormationTargetableUnit>(
  pool: T[],
  rng: () => number,
  preferSquishy: boolean
): T {
  if (pool.length === 1) return pool[0];
  let totalWeight = 0;
  const weights = pool.map((u) => {
    let w = (u.formationRow ?? 'FRONT') === 'FRONT' ? 3.4 : 1.0;
    if (!preferSquishy && u.rpgRole === 'Tank') {
      w *= 1.65;
    }
    if (preferSquishy && (u.rpgRole === 'Main DPS' || u.rpgRole === 'Healer')) {
      w *= 1.8;
    }
    totalWeight += w;
    return w;
  });

  let roll = rng() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
