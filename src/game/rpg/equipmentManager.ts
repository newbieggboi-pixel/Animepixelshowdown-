// Phase 3 Turn-Based RPG Architecture: 6-Slot Equipment System & 4-Piece Set Bonus Manager
// Slots: Weapon, Armor, Helmet, Boots, Accessory1, Accessory2
// 4-Piece Set Bonuses: StormSet (+25% Ult DMG), SwiftSet (+15% SPD), VanguardSet (+25% DEF), FurySet (+20% ATK)

import type {
  EquipmentData,
  EquipmentRarity,
  EquipmentSetId,
  EquipmentSlot,
  EquipmentStatKey,
  EquipmentStatRoll,
} from './types';

export const ALL_EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'Weapon',
  'Armor',
  'Helmet',
  'Boots',
  'Accessory1',
  'Accessory2',
];

export const MAX_EQUIPMENT_LEVEL = 15;
export const FORGE_EQUIPMENT_GOLD_COST = 400;

export interface EquipmentSlotMeta {
  slot: EquipmentSlot;
  labelEn: string;
  labelThai: string;
  shortCode: string;
  defaultMainStats: EquipmentStatKey[];
}

export const EQUIPMENT_SLOT_META: Record<EquipmentSlot, EquipmentSlotMeta> = {
  Weapon: {
    slot: 'Weapon',
    labelEn: 'Weapon',
    labelThai: 'อาวุธ',
    shortCode: 'WPN',
    defaultMainStats: ['atk', 'atkPct'],
  },
  Armor: {
    slot: 'Armor',
    labelEn: 'Armor',
    labelThai: 'เกราะอก',
    shortCode: 'ARM',
    defaultMainStats: ['def', 'defPct', 'hpPct'],
  },
  Helmet: {
    slot: 'Helmet',
    labelEn: 'Helmet',
    labelThai: 'หมวกเกราะ',
    shortCode: 'HLM',
    defaultMainStats: ['hp', 'hpPct'],
  },
  Boots: {
    slot: 'Boots',
    labelEn: 'Boots',
    labelThai: 'รองเท้า',
    shortCode: 'BTS',
    defaultMainStats: ['spd', 'atkPct', 'hpPct'],
  },
  Accessory1: {
    slot: 'Accessory1',
    labelEn: 'Accessory I',
    labelThai: 'เครื่องประดับ 1',
    shortCode: 'AC1',
    defaultMainStats: ['critRate', 'atkPct', 'ultDmgPct'],
  },
  Accessory2: {
    slot: 'Accessory2',
    labelEn: 'Accessory II',
    labelThai: 'เครื่องประดับ 2',
    shortCode: 'AC2',
    defaultMainStats: ['critDmg', 'ultDmgPct', 'hpPct'],
  },
};

export interface EquipmentSetMeta {
  id: EquipmentSetId;
  nameEn: string;
  nameThai: string;
  requiredPieces: 4;
  bonusLabelThai: string;
  bonusLabelEn: string;
  accentHex: string;
  atkPct?: number;
  defPct?: number;
  spdPct?: number;
  ultDmgPct?: number;
}

export const EQUIPMENT_SETS: Record<EquipmentSetId, EquipmentSetMeta> = {
  StormSet: {
    id: 'StormSet',
    nameEn: 'Storm Set',
    nameThai: 'เซ็ตพายุอัสนี',
    requiredPieces: 4,
    bonusLabelThai: '4 ชิ้น: ดาเมจอัลติ +25%',
    bonusLabelEn: '4-Pc: +25% Ultimate DMG',
    accentHex: '#38BDF8',
    ultDmgPct: 0.25,
  },
  SwiftSet: {
    id: 'SwiftSet',
    nameEn: 'Swift Set',
    nameThai: 'เซ็ตวายุไร้เงา',
    requiredPieces: 4,
    bonusLabelThai: '4 ชิ้น: ความเร็ว +15% SPD',
    bonusLabelEn: '4-Pc: +15% SPD',
    accentHex: '#10B981',
    spdPct: 0.15,
  },
  VanguardSet: {
    id: 'VanguardSet',
    nameEn: 'Vanguard Set',
    nameThai: 'เซ็ตปราการเหล็ก',
    requiredPieces: 4,
    bonusLabelThai: '4 ชิ้น: พลังป้องกัน +25% DEF',
    bonusLabelEn: '4-Pc: +25% DEF',
    accentHex: '#6366F1',
    defPct: 0.25,
  },
  FurySet: {
    id: 'FurySet',
    nameEn: 'Fury Set',
    nameThai: 'เซ็ตพิโรธโลหิต',
    requiredPieces: 4,
    bonusLabelThai: '4 ชิ้น: พลังโจมตี +20% ATK',
    bonusLabelEn: '4-Pc: +20% ATK',
    accentHex: '#F97316',
    atkPct: 0.2,
  },
};

export const ALL_EQUIPMENT_SET_IDS: EquipmentSetId[] = [
  'StormSet',
  'SwiftSet',
  'VanguardSet',
  'FurySet',
];

export const EQUIPMENT_STAT_META: Record<
  EquipmentStatKey,
  { labelThai: string; shortLabel: string; isPercent: boolean }
> = {
  hp: { labelThai: 'HP', shortLabel: 'HP', isPercent: false },
  hpPct: { labelThai: 'HP%', shortLabel: 'HP%', isPercent: true },
  atk: { labelThai: 'ATK', shortLabel: 'ATK', isPercent: false },
  atkPct: { labelThai: 'ATK%', shortLabel: 'ATK%', isPercent: true },
  def: { labelThai: 'DEF', shortLabel: 'DEF', isPercent: false },
  defPct: { labelThai: 'DEF%', shortLabel: 'DEF%', isPercent: true },
  spd: { labelThai: 'SPD', shortLabel: 'SPD', isPercent: false },
  critRate: { labelThai: 'CRIT%', shortLabel: 'CRIT%', isPercent: true },
  critDmg: { labelThai: 'CRIT DMG', shortLabel: 'CDMG', isPercent: true },
  ultDmgPct: { labelThai: 'ULT DMG', shortLabel: 'ULT%', isPercent: true },
};

export function formatEquipmentStatRoll(roll: EquipmentStatRoll): string {
  const meta = EQUIPMENT_STAT_META[roll.stat];
  if (!meta) return '';
  if (meta.isPercent) {
    return `${meta.shortLabel} +${(roll.value * 100).toFixed(1).replace(/\.0$/, '')}%`;
  }
  return `${meta.shortLabel} +${Math.round(roll.value).toLocaleString()}`;
}

const RARITY_STAT_MULT: Record<EquipmentRarity, number> = {
  R: 1.0,
  SR: 1.35,
  SSR: 1.8,
  UR: 2.35,
};

const RARITY_INITIAL_SUBSTATS: Record<EquipmentRarity, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4,
};

const BASE_MAIN_STAT_VALUES: Record<EquipmentStatKey, number> = {
  hp: 420,
  hpPct: 0.08,
  atk: 95,
  atkPct: 0.08,
  def: 52,
  defPct: 0.08,
  spd: 8,
  critRate: 0.06,
  critDmg: 0.12,
  ultDmgPct: 0.09,
};

const BASE_SUBSTAT_VALUES: Record<EquipmentStatKey, number> = {
  hp: 150,
  hpPct: 0.032,
  atk: 34,
  atkPct: 0.032,
  def: 20,
  defPct: 0.032,
  spd: 3,
  critRate: 0.025,
  critDmg: 0.055,
  ultDmgPct: 0.035,
};

const SUBSTAT_POOL: EquipmentStatKey[] = [
  'atk',
  'atkPct',
  'hp',
  'hpPct',
  'def',
  'defPct',
  'spd',
  'critRate',
  'critDmg',
  'ultDmgPct',
];

const SET_ITEM_NAMES_THAI: Record<EquipmentSetId, Record<EquipmentSlot, string>> = {
  StormSet: {
    Weapon: 'ดาบสายฟ้าพายุ',
    Armor: 'เกราะพายุอัสนี',
    Helmet: 'มงกุฎอสนีบาต',
    Boots: 'รองเท้าอัสนีบาต',
    Accessory1: 'แหวนแกนพายุ',
    Accessory2: 'จี้สายฟ้าสวรรค์',
  },
  SwiftSet: {
    Weapon: 'มีดสั้นวายุไร้เงา',
    Armor: 'ชุดคลุมสายลม',
    Helmet: 'หน้ากากวายุ',
    Boots: 'รองเท้าก้าวพริบตา',
    Accessory1: 'แหวนสายลมคลั่ง',
    Accessory2: 'ขนนกวายุเร่งสปีด',
  },
  VanguardSet: {
    Weapon: 'หอกปราการเหล็ก',
    Armor: 'เกราะหนักปราการ',
    Helmet: 'หมวกอัศวินเหล็ก',
    Boots: 'รองเท้าป้อมปราการ',
    Accessory1: 'ตราพิทักษ์โลหะ',
    Accessory2: 'โล่จิ๋วกันกระแทก',
  },
  FurySet: {
    Weapon: 'ดาบใหญ่พิโรธโลหิต',
    Armor: 'เกราะนักรบคลั่ง',
    Helmet: 'เขาอสูรพิโรธ',
    Boots: 'รองเท้าศึกโลหิต',
    Accessory1: 'แหวนคลั่งสงคราม',
    Accessory2: 'เขี้ยวพิโรธสีชาด',
  },
};

function roundStatValue(stat: EquipmentStatKey, value: number): number {
  const isPct = EQUIPMENT_STAT_META[stat].isPercent;
  if (isPct) {
    return Number(value.toFixed(4));
  }
  return Math.max(1, Math.round(value));
}

function makeRoll(stat: EquipmentStatKey, rarity: EquipmentRarity, isMain: boolean): EquipmentStatRoll {
  const base = isMain ? BASE_MAIN_STAT_VALUES[stat] : BASE_SUBSTAT_VALUES[stat];
  const variance = 0.9 + Math.random() * 0.2;
  const val = base * RARITY_STAT_MULT[rarity] * variance;
  return { stat, value: roundStatValue(stat, val) };
}

export interface AggregatedEquipmentBonuses {
  hpFlat: number;
  hpPct: number;
  atkFlat: number;
  atkPct: number;
  defFlat: number;
  defPct: number;
  spdFlat: number;
  spdPct: number;
  critRate: number;
  critDmg: number;
  ultDmgPct: number;
  pieceCounts: Record<EquipmentSetId, number>;
  activeSetIds: EquipmentSetId[];
}

export const EquipmentManager = {
  /** Create a starter bundle of 6-slot RPG gear so players can equip & activate a 4-piece set immediately */
  createStarterEquipment(): EquipmentData[] {
    return [
      {
        id: 'eq_starter_fury_wpn',
        name: 'Fury Greatsword',
        nameThai: SET_ITEM_NAMES_THAI.FurySet.Weapon,
        slot: 'Weapon',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'atk', value: 180 },
        substats: [
          { stat: 'critRate', value: 0.045 },
          { stat: 'atkPct', value: 0.06 },
          { stat: 'spd', value: 4 },
        ],
        setId: 'FurySet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_fury_arm',
        name: 'Fury Plate',
        nameThai: SET_ITEM_NAMES_THAI.FurySet.Armor,
        slot: 'Armor',
        rarity: 'SR',
        level: 0,
        mainStat: { stat: 'def', value: 78 },
        substats: [
          { stat: 'hpPct', value: 0.05 },
          { stat: 'atk', value: 46 },
        ],
        setId: 'FurySet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_fury_hlm',
        name: 'Fury Helm',
        nameThai: SET_ITEM_NAMES_THAI.FurySet.Helmet,
        slot: 'Helmet',
        rarity: 'SR',
        level: 0,
        mainStat: { stat: 'hp', value: 620 },
        substats: [
          { stat: 'critDmg', value: 0.08 },
          { stat: 'atkPct', value: 0.045 },
        ],
        setId: 'FurySet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_fury_bts',
        name: 'Fury Warboots',
        nameThai: SET_ITEM_NAMES_THAI.FurySet.Boots,
        slot: 'Boots',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'spd', value: 14 },
        substats: [
          { stat: 'atkPct', value: 0.06 },
          { stat: 'critRate', value: 0.04 },
          { stat: 'hp', value: 260 },
        ],
        setId: 'FurySet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_storm_ac1',
        name: 'Storm Core Ring',
        nameThai: SET_ITEM_NAMES_THAI.StormSet.Accessory1,
        slot: 'Accessory1',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'critRate', value: 0.11 },
        substats: [
          { stat: 'ultDmgPct', value: 0.07 },
          { stat: 'atk', value: 58 },
          { stat: 'critDmg', value: 0.1 },
        ],
        setId: 'StormSet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_storm_ac2',
        name: 'Storm Pendant',
        nameThai: SET_ITEM_NAMES_THAI.StormSet.Accessory2,
        slot: 'Accessory2',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'critDmg', value: 0.22 },
        substats: [
          { stat: 'ultDmgPct', value: 0.08 },
          { stat: 'spd', value: 5 },
          { stat: 'atkPct', value: 0.05 },
        ],
        setId: 'StormSet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_swift_bts',
        name: 'Swift Gale Boots',
        nameThai: SET_ITEM_NAMES_THAI.SwiftSet.Boots,
        slot: 'Boots',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'spd', value: 16 },
        substats: [
          { stat: 'critRate', value: 0.05 },
          { stat: 'hpPct', value: 0.06 },
        ],
        setId: 'SwiftSet',
        equippedHeroId: null,
      },
      {
        id: 'eq_starter_vanguard_arm',
        name: 'Vanguard Fortress Armor',
        nameThai: SET_ITEM_NAMES_THAI.VanguardSet.Armor,
        slot: 'Armor',
        rarity: 'SSR',
        level: 0,
        mainStat: { stat: 'defPct', value: 0.15 },
        substats: [
          { stat: 'hpPct', value: 0.07 },
          { stat: 'def', value: 42 },
          { stat: 'spd', value: 4 },
        ],
        setId: 'VanguardSet',
        equippedHeroId: null,
      },
    ];
  },

  /** Generate a new random 6-slot equipment item (for forging or drops) */
  generateEquipmentItem(
    slot?: EquipmentSlot,
    rarity?: EquipmentRarity,
    setId?: EquipmentSetId
  ): EquipmentData {
    const resolvedSlot =
      slot ?? ALL_EQUIPMENT_SLOTS[Math.floor(Math.random() * ALL_EQUIPMENT_SLOTS.length)];
    const resolvedSet =
      setId ?? ALL_EQUIPMENT_SET_IDS[Math.floor(Math.random() * ALL_EQUIPMENT_SET_IDS.length)];

    let resolvedRarity: EquipmentRarity = rarity ?? 'SR';
    if (!rarity) {
      const roll = Math.random();
      resolvedRarity = roll < 0.1 ? 'UR' : roll < 0.38 ? 'SSR' : roll < 0.8 ? 'SR' : 'R';
    }

    const slotMeta = EQUIPMENT_SLOT_META[resolvedSlot];
    const mainKey =
      slotMeta.defaultMainStats[Math.floor(Math.random() * slotMeta.defaultMainStats.length)];
    const mainStat = makeRoll(mainKey, resolvedRarity, true);

    const subCount = RARITY_INITIAL_SUBSTATS[resolvedRarity];
    const availableSubs = SUBSTAT_POOL.filter((k) => k !== mainKey);
    const substats: EquipmentStatRoll[] = [];
    for (let i = 0; i < subCount && availableSubs.length > 0; i++) {
      const pickIdx = Math.floor(Math.random() * availableSubs.length);
      const subKey = availableSubs.splice(pickIdx, 1)[0];
      substats.push(makeRoll(subKey, resolvedRarity, false));
    }

    const uid = `eq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    return {
      id: uid,
      name: `${EQUIPMENT_SETS[resolvedSet].nameEn} ${slotMeta.labelEn}`,
      nameThai: SET_ITEM_NAMES_THAI[resolvedSet][resolvedSlot],
      slot: resolvedSlot,
      rarity: resolvedRarity,
      level: 0,
      mainStat,
      substats,
      setId: resolvedSet,
      equippedHeroId: null,
    };
  },

  /** Get all 6 slots mapped for a given hero */
  getEquippedForHero(
    inventory: EquipmentData[] | undefined,
    heroId: string
  ): Record<EquipmentSlot, EquipmentData | null> {
    const map: Record<EquipmentSlot, EquipmentData | null> = {
      Weapon: null,
      Armor: null,
      Helmet: null,
      Boots: null,
      Accessory1: null,
      Accessory2: null,
    };
    if (!Array.isArray(inventory)) return map;
    for (const item of inventory) {
      if (item && item.equippedHeroId === heroId && map[item.slot] === null) {
        map[item.slot] = item;
      }
    }
    return map;
  },

  /** Get the effective main stat value after enhancement level scaling (+12% per +1 level) */
  getScaledMainStat(item: EquipmentData): EquipmentStatRoll {
    const lv = Math.max(0, Math.min(MAX_EQUIPMENT_LEVEL, Math.floor(item.level || 0)));
    const mult = 1 + lv * 0.12;
    return {
      stat: item.mainStat.stat,
      value: roundStatValue(item.mainStat.stat, item.mainStat.value * mult),
    };
  },

  /** Compute combined flat/percent stat bonuses + 4-piece Set Bonuses for a hero's equipped 6-slot items */
  computeEquipmentBonuses(
    equippedSlots: Record<EquipmentSlot, EquipmentData | null>
  ): AggregatedEquipmentBonuses {
    const out: AggregatedEquipmentBonuses = {
      hpFlat: 0,
      hpPct: 0,
      atkFlat: 0,
      atkPct: 0,
      defFlat: 0,
      defPct: 0,
      spdFlat: 0,
      spdPct: 0,
      critRate: 0,
      critDmg: 0,
      ultDmgPct: 0,
      pieceCounts: {
        StormSet: 0,
        SwiftSet: 0,
        VanguardSet: 0,
        FurySet: 0,
      },
      activeSetIds: [],
    };

    const addRoll = (roll: EquipmentStatRoll) => {
      switch (roll.stat) {
        case 'hp':
          out.hpFlat += roll.value;
          break;
        case 'hpPct':
          out.hpPct += roll.value;
          break;
        case 'atk':
          out.atkFlat += roll.value;
          break;
        case 'atkPct':
          out.atkPct += roll.value;
          break;
        case 'def':
          out.defFlat += roll.value;
          break;
        case 'defPct':
          out.defPct += roll.value;
          break;
        case 'spd':
          out.spdFlat += roll.value;
          break;
        case 'critRate':
          out.critRate += roll.value;
          break;
        case 'critDmg':
          out.critDmg += roll.value;
          break;
        case 'ultDmgPct':
          out.ultDmgPct += roll.value;
          break;
      }
    };

    for (const slot of ALL_EQUIPMENT_SLOTS) {
      const item = equippedSlots[slot];
      if (!item) continue;
      addRoll(this.getScaledMainStat(item));
      for (const sub of item.substats) {
        addRoll(sub);
      }
      if (out.pieceCounts[item.setId] !== undefined) {
        out.pieceCounts[item.setId] += 1;
      }
    }

    // Apply 4-Piece Set Bonuses strictly per MASTER_SPEC.md
    for (const setId of ALL_EQUIPMENT_SET_IDS) {
      if (out.pieceCounts[setId] >= 4) {
        out.activeSetIds.push(setId);
        const setMeta = EQUIPMENT_SETS[setId];
        if (setMeta.atkPct) out.atkPct += setMeta.atkPct;
        if (setMeta.defPct) out.defPct += setMeta.defPct;
        if (setMeta.spdPct) out.spdPct += setMeta.spdPct;
        if (setMeta.ultDmgPct) out.ultDmgPct += setMeta.ultDmgPct;
      }
    }

    return out;
  },

  /** Equip an item onto heroId (automatically unequipping any previous item in that same slot on that hero) */
  equipItem(inventory: EquipmentData[], itemId: string, heroId: string): EquipmentData[] {
    const target = inventory.find((it) => it.id === itemId);
    if (!target) return inventory;
    return inventory.map((it) => {
      if (it.id === itemId) {
        return { ...it, equippedHeroId: heroId };
      }
      if (it.equippedHeroId === heroId && it.slot === target.slot) {
        return { ...it, equippedHeroId: null };
      }
      return it;
    });
  },

  /** Unequip an item back to inventory */
  unequipItem(inventory: EquipmentData[], itemId: string): EquipmentData[] {
    return inventory.map((it) => (it.id === itemId ? { ...it, equippedHeroId: null } : it));
  },

  /** Gold cost to upgrade an equipment piece by +1 level */
  getUpgradeCost(item: EquipmentData): number {
    const rarityMult =
      item.rarity === 'UR' ? 1.8 : item.rarity === 'SSR' ? 1.4 : item.rarity === 'SR' ? 1.15 : 1.0;
    return Math.floor(180 * rarityMult * Math.pow(1.26, item.level));
  },

  /** Enhance an equipment item by +1 level (up to +15; every +3 levels adds or boosts a substat) */
  upgradeItem(item: EquipmentData): EquipmentData {
    if (item.level >= MAX_EQUIPMENT_LEVEL) return item;
    const nextLevel = item.level + 1;
    let nextSubstats = item.substats.map((s) => ({ ...s }));

    if (nextLevel % 3 === 0) {
      if (nextSubstats.length < 4) {
        const used = new Set<EquipmentStatKey>([
          item.mainStat.stat,
          ...nextSubstats.map((s) => s.stat),
        ]);
        const candidates = SUBSTAT_POOL.filter((k) => !used.has(k));
        if (candidates.length > 0) {
          const picked = candidates[Math.floor(Math.random() * candidates.length)];
          nextSubstats.push(makeRoll(picked, item.rarity, false));
        }
      } else if (nextSubstats.length > 0) {
        const idx = Math.floor(Math.random() * nextSubstats.length);
        const existing = nextSubstats[idx];
        const boost = makeRoll(existing.stat, item.rarity, false);
        nextSubstats[idx] = {
          stat: existing.stat,
          value: roundStatValue(existing.stat, existing.value + boost.value * 0.75),
        };
      }
    }

    return {
      ...item,
      level: nextLevel,
      substats: nextSubstats,
    };
  },

  /** Sanitize persisted 6-slot equipment inventory from localStorage / Supabase without losing valid items */
  normalizeEquipmentInventory(
    raw: unknown,
    validHeroIds: Set<string>
  ): EquipmentData[] {
    if (!Array.isArray(raw)) {
      return this.createStarterEquipment();
    }
    const validSlots = new Set<string>(ALL_EQUIPMENT_SLOTS);
    const validSets = new Set<string>(ALL_EQUIPMENT_SET_IDS);
    const validRarities = new Set<string>(['R', 'SR', 'SSR', 'UR']);
    const validStats = new Set<string>(Object.keys(EQUIPMENT_STAT_META));
    const seenIds = new Set<string>();
    const occupiedHeroSlot = new Set<string>();
    const out: EquipmentData[] = [];

    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<EquipmentData>;
      if (!obj.slot || !validSlots.has(obj.slot)) continue;
      if (!obj.setId || !validSets.has(obj.setId)) continue;
      const rarity: EquipmentRarity =
        obj.rarity && validRarities.has(obj.rarity) ? obj.rarity : 'SR';
      if (!obj.mainStat || !validStats.has(obj.mainStat.stat)) continue;

      let id =
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `eq_${Math.random().toString(36).slice(2, 9)}`;
      while (seenIds.has(id)) {
        id = `${id}_${Math.random().toString(36).slice(2, 4)}`;
      }
      seenIds.add(id);

      let equippedHeroId: string | null =
        typeof obj.equippedHeroId === 'string' && validHeroIds.has(obj.equippedHeroId)
          ? obj.equippedHeroId
          : null;
      if (equippedHeroId) {
        const slotKey = `${equippedHeroId}:${obj.slot}`;
        if (occupiedHeroSlot.has(slotKey)) {
          equippedHeroId = null;
        } else {
          occupiedHeroSlot.add(slotKey);
        }
      }

      const substats: EquipmentStatRoll[] = Array.isArray(obj.substats)
        ? obj.substats
            .filter(
              (s): s is EquipmentStatRoll =>
                Boolean(s) &&
                typeof s.stat === 'string' &&
                validStats.has(s.stat) &&
                Number.isFinite(Number(s.value)) &&
                Number(s.value) > 0
            )
            .slice(0, 4)
            .map((s) => ({ stat: s.stat, value: Number(s.value) }))
        : [];

      out.push({
        id,
        name:
          typeof obj.name === 'string' && obj.name.trim()
            ? obj.name
            : `${EQUIPMENT_SETS[obj.setId].nameEn} ${EQUIPMENT_SLOT_META[obj.slot].labelEn}`,
        nameThai:
          typeof obj.nameThai === 'string' && obj.nameThai.trim()
            ? obj.nameThai
            : SET_ITEM_NAMES_THAI[obj.setId][obj.slot],
        slot: obj.slot,
        rarity,
        level: Math.max(0, Math.min(MAX_EQUIPMENT_LEVEL, Math.floor(Number(obj.level) || 0))),
        mainStat: {
          stat: obj.mainStat.stat,
          value: Math.max(0.001, Number(obj.mainStat.value) || 1),
        },
        substats,
        setId: obj.setId,
        equippedHeroId,
      });
    }

    return out;
  },
};
