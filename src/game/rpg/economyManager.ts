// Phase 5: Unified EconomyManager — Centralized Currencies, Hero/Skill/Equipment Upgrades,
// Star Awakening (Hero Shards + Universal Shards), Daily Gold/Material Shop, and Mileage Shop.

import {
  ELEMENT_INFO,
  HEROES,
  MAX_HERO_STARS,
  getHeroLevelUpGoldCost,
  getLocalDateKey,
  getStarUpgradeRequirement,
  incrementQuestMetrics,
  rollInitialRareTrait,
  type PlayerProfile,
} from '../data';
import {
  MAX_SKILL_LEVEL,
  getSkillUpgradeCost,
  normalizeHeroSkillLevels,
} from './characterDatabase';
import {
  EquipmentManager,
  FORGE_EQUIPMENT_GOLD_COST,
  MAX_EQUIPMENT_LEVEL,
} from './equipmentManager';
import type {
  DailyShopItem,
  EconomyCurrencyKey,
  EquipmentData,
  EquipmentSlot,
  HeroSkillSlotKey,
  MileageShopItem,
} from './types';

export interface CurrencyMeta {
  key: EconomyCurrencyKey;
  labelThai: string;
  shortThai: string;
  accentHex: string;
  descriptionThai: string;
}

export const CURRENCY_META: Record<EconomyCurrencyKey, CurrencyMeta> = {
  gold: {
    key: 'gold',
    labelThai: 'ทอง (Gold)',
    shortThai: 'ทอง',
    accentHex: '#FBBF24',
    descriptionThai: 'ใช้อัปเลเวลฮีโร่ อัปสกิล ตีบวกอุปกรณ์ และซื้อของร้านค้ารายวัน',
  },
  gems: {
    key: 'gems',
    labelThai: 'เพชร (Gems)',
    shortThai: 'เพชร',
    accentHex: '#38BDF8',
    descriptionThai: 'ใช้สุ่มกาชา ซื้อตั๋ว/กุญแจ และไอเทมพิเศษ',
  },
  summonTickets: {
    key: 'summonTickets',
    labelThai: 'ตั๋วอัญเชิญ (Summon Tickets)',
    shortThai: 'ตั๋วสุ่ม',
    accentHex: '#A78BFA',
    descriptionThai: 'ใช้สุ่มตู้ถาวร (Standard) และตู้เรทอัพ (Rate-Up) แทนเพชร',
  },
  limitedTickets: {
    key: 'limitedTickets',
    labelThai: 'ตั๋วลิมิเต็ด (Limited Tickets)',
    shortThai: 'ตั๋วลิมิเต็ด',
    accentHex: '#F43F5E',
    descriptionThai: 'ใช้สุ่มตู้ลิมิเต็ดพิเศษ (Special / Limited) แทนเพชร',
  },
  heroShards: {
    key: 'heroShards',
    labelThai: 'เศษฮีโร่สากล (Hero Shards)',
    shortThai: 'เศษฮีโร่',
    accentHex: '#F59E0B',
    descriptionThai: 'ใช้เสริมเศษฮีโร่ทุกตัวเพื่ออัปดาว (★) 1★–6★',
  },
  skillMaterials: {
    key: 'skillMaterials',
    labelThai: 'ตำราอัปสกิล (Skill Materials)',
    shortThai: 'ตำราสกิล',
    accentHex: '#2DD4BF',
    descriptionThai: 'ใช้อัปเลเวลสกิลทั้ง 5 ช่องของฮีโร่',
  },
  equipmentMaterials: {
    key: 'equipmentMaterials',
    labelThai: 'แร่ตีบวกอุปกรณ์ (Gear Materials)',
    shortThai: 'แร่อุปกรณ์',
    accentHex: '#60A5FA',
    descriptionThai: 'ใช้ตีเหล็กและตีบวกอุปกรณ์ 6 ช่อง (+0 → +15)',
  },
  arenaMedals: {
    key: 'arenaMedals',
    labelThai: 'เหรียญอารีน่า (Arena Medals)',
    shortThai: 'เหรียญอารีน่า',
    accentHex: '#FB7185',
    descriptionThai: 'รางวัลจากการท้าประลองและบอสแรงก์',
  },
  eventTokens: {
    key: 'eventTokens',
    labelThai: 'โทเคนกิจกรรม (Event Tokens)',
    shortThai: 'โทเคน',
    accentHex: '#C084FC',
    descriptionThai: 'สะสมจากกิจกรรมพิเศษและหอคอยไร้สิ้นสุด',
  },
  mileage: {
    key: 'mileage',
    labelThai: 'แต้มไมล์เลจ (Mileage)',
    shortThai: 'ไมล์เลจ',
    accentHex: '#FDE047',
    descriptionThai: 'รับ +1 ต่อการสุ่มกาชาทุกครั้ง ไม่มีวันหมดอายุ ใช้แลกฮีโร่ UR/SSR และอุปกรณ์ระดับสูง',
  },
};

export const FORGE_EQUIPMENT_MATERIAL_COST = 4;

export const DAILY_SHOP_CATALOG: DailyShopItem[] = [
  {
    id: 'daily_summon_ticket_gold',
    nameThai: 'ตั๋วอัญเชิญมาตรฐาน ×1',
    subtitleThai: 'ใช้สุ่มตู้ถาวรหรือตู้เรทอัพได้ทันที',
    currency: 'gold',
    price: 5000,
    dailyLimit: 3,
    rewardCurrency: 'summonTickets',
    rewardQty: 1,
    badgeThai: 'ยอดนิยม',
    accentHex: '#A78BFA',
  },
  {
    id: 'daily_summon_ticket_gem',
    nameThai: 'แพ็คตั๋วอัญเชิญ ×3',
    subtitleThai: 'ประหยัด 20% จากราคาสุ่มปกติ (450 → 360 เพชร)',
    currency: 'gems',
    price: 360,
    dailyLimit: 2,
    rewardCurrency: 'summonTickets',
    rewardQty: 3,
    badgeThai: 'ลด 20%',
    accentHex: '#38BDF8',
  },
  {
    id: 'daily_skill_materials',
    nameThai: 'ตำราอัปสกิล ×10',
    subtitleThai: 'วัตถุดิบอัปเลเวลชุดสกิล 5 ช่อง',
    currency: 'gold',
    price: 2400,
    dailyLimit: 5,
    rewardCurrency: 'skillMaterials',
    rewardQty: 10,
    accentHex: '#2DD4BF',
  },
  {
    id: 'daily_equipment_materials',
    nameThai: 'แร่ตีบวกอุปกรณ์ ×12',
    subtitleThai: 'ใช้ตีเหล็กและตีบวกอุปกรณ์ 6 ช่อง (+1 → +15)',
    currency: 'gold',
    price: 2400,
    dailyLimit: 5,
    rewardCurrency: 'equipmentMaterials',
    rewardQty: 12,
    accentHex: '#60A5FA',
  },
  {
    id: 'daily_universal_shards',
    nameThai: 'เศษฮีโร่สากล ×10',
    subtitleThai: 'ใช้เสริมเศษฮีโร่ตัวใดก็ได้เพื่ออัปดาว ★',
    currency: 'gold',
    price: 6000,
    dailyLimit: 2,
    rewardCurrency: 'heroShards',
    rewardQty: 10,
    badgeThai: 'อัปดาว',
    accentHex: '#F59E0B',
  },
];

export const MILEAGE_SHOP_CATALOG: MileageShopItem[] = [
  {
    id: 'mileage_hero_fenghuang',
    kind: 'hero',
    nameThai: 'เฟิ่งหวง (Fenghuang · UR Limited)',
    subtitleThai: 'จักรพรรดินีฟีนิกซ์ธาตุไฟ — หากมีแล้วรับ +10 เศษตัวละคร + 10 เศษสากล',
    mileageCost: 160,
    heroId: 'Fenghuang',
    accentHex: '#F43F5E',
  },
  {
    id: 'mileage_hero_linyuexin',
    kind: 'hero',
    nameThai: 'หลิน เยว่ซิน (Lin Yuexin · UR)',
    subtitleThai: 'จอมยุทธ์กระบี่บุปผาจันทรา — ดาเมจเจาะเกราะ & สกิลหมู่',
    mileageCost: 150,
    heroId: 'LinYuexin',
    accentHex: '#2DD4BF',
  },
  {
    id: 'mileage_hero_astraea',
    kind: 'hero',
    nameThai: 'อัสเตรีย (Astraea · UR)',
    subtitleThai: 'เทพธิดาแสงพิพากษา — ฮีลทีม ล้างดีบัฟ และดาเมจแสง',
    mileageCost: 150,
    heroId: 'AstraeaGoddess',
    accentHex: '#FBBF24',
  },
  {
    id: 'mileage_hero_aurelia',
    kind: 'hero',
    nameThai: 'ออโรร่า (Aurelia · SSR)',
    subtitleThai: 'จักรพรรดินีสุริยคราส — แปะเผาไหม้ต่อเนื่อง & ซัพพอร์ตทีมไฟ',
    mileageCost: 80,
    heroId: 'AureliaEmpress',
    accentHex: '#F97316',
  },
  {
    id: 'mileage_shards_20',
    kind: 'shards',
    nameThai: 'เศษฮีโร่สากล ×20',
    subtitleThai: 'นำไปเติมดาว ★ ให้ฮีโร่ตัวโปรดระดับ R–SECRET ได้ทันที',
    mileageCost: 30,
    heroShardsQty: 20,
    accentHex: '#F59E0B',
  },
  {
    id: 'mileage_ur_equipment',
    kind: 'equipment',
    nameThai: 'กล่องอุปกรณ์ 6 ช่องระดับ UR (สุ่มเซ็ต)',
    subtitleThai: 'การันตีอุปกรณ์ระดับ UR พร้อม 4 สเตตัสรองสำหรับโหมด RPG',
    mileageCost: 45,
    equipmentRarity: 'UR',
    accentHex: '#A855F7',
  },
];

export type TransactionResult<T = Record<string, unknown>> =
  | ({ ok: true; nextProfile: PlayerProfile; messageThai: string } & T)
  | { ok: false; errorThai: string };

export const EconomyManager = {
  getBalance(profile: PlayerProfile, key: EconomyCurrencyKey): number {
    switch (key) {
      case 'gold':
        return Math.max(0, profile.gold ?? 0);
      case 'gems':
        return Math.max(0, profile.gems ?? 0);
      case 'summonTickets':
        return Math.max(0, profile.summonTickets ?? 0);
      case 'limitedTickets':
        return Math.max(0, profile.limitedTickets ?? 0);
      case 'heroShards':
        return Math.max(0, profile.heroShards ?? 0);
      case 'skillMaterials':
        return Math.max(0, profile.skillMaterials ?? profile.enhancementStones ?? 0);
      case 'equipmentMaterials':
        return Math.max(0, profile.equipmentMaterials ?? 0);
      case 'arenaMedals':
        return Math.max(0, profile.arenaMedals ?? 0);
      case 'eventTokens':
        return Math.max(0, profile.eventTokens ?? 0);
      case 'mileage':
        return Math.max(0, profile.mileage ?? 0);
    }
  },

  canAfford(profile: PlayerProfile, costs: Partial<Record<EconomyCurrencyKey, number>>): boolean {
    for (const [k, amt] of Object.entries(costs) as [EconomyCurrencyKey, number][]) {
      if ((amt ?? 0) > 0 && EconomyManager.getBalance(profile, k) < (amt ?? 0)) {
        return false;
      }
    }
    return true;
  },

  spend(profile: PlayerProfile, costs: Partial<Record<EconomyCurrencyKey, number>>): PlayerProfile {
    const nextSkillMat = Math.max(
      0,
      EconomyManager.getBalance(profile, 'skillMaterials') - (costs.skillMaterials ?? 0)
    );
    return {
      ...profile,
      gold: Math.max(0, (profile.gold ?? 0) - (costs.gold ?? 0)),
      gems: Math.max(0, (profile.gems ?? 0) - (costs.gems ?? 0)),
      summonTickets: Math.max(0, (profile.summonTickets ?? 0) - (costs.summonTickets ?? 0)),
      limitedTickets: Math.max(0, (profile.limitedTickets ?? 0) - (costs.limitedTickets ?? 0)),
      heroShards: Math.max(0, (profile.heroShards ?? 0) - (costs.heroShards ?? 0)),
      skillMaterials: nextSkillMat,
      enhancementStones: nextSkillMat,
      equipmentMaterials: Math.max(
        0,
        (profile.equipmentMaterials ?? 0) - (costs.equipmentMaterials ?? 0)
      ),
      arenaMedals: Math.max(0, (profile.arenaMedals ?? 0) - (costs.arenaMedals ?? 0)),
      eventTokens: Math.max(0, (profile.eventTokens ?? 0) - (costs.eventTokens ?? 0)),
      mileage: Math.max(0, (profile.mileage ?? 0) - (costs.mileage ?? 0)),
    };
  },

  grant(profile: PlayerProfile, gains: Partial<Record<EconomyCurrencyKey, number>>): PlayerProfile {
    const nextSkillMat = Math.max(
      0,
      EconomyManager.getBalance(profile, 'skillMaterials') + (gains.skillMaterials ?? 0)
    );
    return {
      ...profile,
      gold: Math.max(0, (profile.gold ?? 0) + (gains.gold ?? 0)),
      gems: Math.max(0, (profile.gems ?? 0) + (gains.gems ?? 0)),
      summonTickets: Math.max(0, (profile.summonTickets ?? 0) + (gains.summonTickets ?? 0)),
      limitedTickets: Math.max(0, (profile.limitedTickets ?? 0) + (gains.limitedTickets ?? 0)),
      heroShards: Math.max(0, (profile.heroShards ?? 0) + (gains.heroShards ?? 0)),
      skillMaterials: nextSkillMat,
      enhancementStones: nextSkillMat,
      equipmentMaterials: Math.max(
        0,
        (profile.equipmentMaterials ?? 0) + (gains.equipmentMaterials ?? 0)
      ),
      arenaMedals: Math.max(0, (profile.arenaMedals ?? 0) + (gains.arenaMedals ?? 0)),
      eventTokens: Math.max(0, (profile.eventTokens ?? 0) + (gains.eventTokens ?? 0)),
      mileage: Math.max(0, (profile.mileage ?? 0) + (gains.mileage ?? 0)),
    };
  },

  getSkillUpgradeCost(currentLevel: number): { gold: number; skillMaterials: number } {
    const base = getSkillUpgradeCost(currentLevel);
    return {
      gold: base.gold,
      skillMaterials: base.stones,
    };
  },

  getEquipmentUpgradeCost(item: EquipmentData): { gold: number; equipmentMaterials: number } {
    return {
      gold: EquipmentManager.getUpgradeCost(item),
      equipmentMaterials: 1 + Math.floor(Math.max(0, item.level) / 3),
    };
  },

  getEquipmentForgeCost(): { gold: number; equipmentMaterials: number } {
    return {
      gold: FORGE_EQUIPMENT_GOLD_COST,
      equipmentMaterials: FORGE_EQUIPMENT_MATERIAL_COST,
    };
  },

  upgradeHeroLevel(profile: PlayerProfile, heroId: string): TransactionResult {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) {
      return { ok: false, errorThai: 'ไม่พบฮีโร่นี้ในทีมของคุณ' };
    }
    if (owned.level >= owned.levelCap) {
      return {
        ok: false,
        errorThai: `ติดเพดาน Lv.${owned.levelCap}! กรุณากดปลดลิมิตด้วย${ELEMENT_INFO[def.element].stoneNameThai}`,
      };
    }
    const goldCost = getHeroLevelUpGoldCost(owned.level);
    if (!EconomyManager.canAfford(profile, { gold: goldCost })) {
      return { ok: false, errorThai: `ทองไม่พอ (ต้องการ ${goldCost.toLocaleString()} ทอง)` };
    }
    const spent = EconomyManager.spend(profile, { gold: goldCost });
    const nextProfile = incrementQuestMetrics(
      {
        ...spent,
        ownedHeroes: {
          ...spent.ownedHeroes,
          [heroId]: { ...owned, level: owned.level + 1 },
        },
      },
      { anyUpgrades: 1, heroUpgrades: 1 }
    );
    return {
      ok: true,
      nextProfile,
      messageThai: `อัปเลเวล ${def.nameThai} เป็น Lv.${owned.level + 1} สำเร็จ!`,
    };
  },

  upgradeHeroSkill(
    profile: PlayerProfile,
    heroId: string,
    skillSlot: HeroSkillSlotKey
  ): TransactionResult {
    const owned = profile.ownedHeroes[heroId];
    if (!owned) {
      return { ok: false, errorThai: 'ไม่พบฮีโร่นี้ในบัญชีของคุณ' };
    }
    const levels = normalizeHeroSkillLevels(owned.skillLevels);
    const curLv = levels[skillSlot];
    if (curLv >= MAX_SKILL_LEVEL) {
      return { ok: false, errorThai: `สกิลถึงเลเวลสูงสุด Lv.${MAX_SKILL_LEVEL} แล้ว` };
    }
    const cost = EconomyManager.getSkillUpgradeCost(curLv);
    if (EconomyManager.getBalance(profile, 'gold') < cost.gold) {
      return { ok: false, errorThai: `ทองไม่พอ (ต้องการ ${cost.gold.toLocaleString()} ทอง)` };
    }
    if (EconomyManager.getBalance(profile, 'skillMaterials') < cost.skillMaterials) {
      return {
        ok: false,
        errorThai: `ตำราอัปสกิลไม่พอ (ต้องการ ${cost.skillMaterials} ชิ้น — ฟาร์มจากด่านหรือซื้อในร้านค้า)`,
      };
    }

    const spent = EconomyManager.spend(profile, {
      gold: cost.gold,
      skillMaterials: cost.skillMaterials,
    });
    const nextLevels = { ...levels, [skillSlot]: curLv + 1 };
    const nextProfile = incrementQuestMetrics(
      {
        ...spent,
        ownedHeroes: {
          ...spent.ownedHeroes,
          [heroId]: {
            ...owned,
            skillLevels: nextLevels,
          },
        },
      },
      { anyUpgrades: 1 }
    );
    return {
      ok: true,
      nextProfile,
      messageThai: `อัปสกิล ${HEROES[heroId]?.nameThai ?? heroId} เป็น Lv.${curLv + 1} แล้ว!`,
    };
  },

  upgradeEquipment(
    profile: PlayerProfile,
    itemId: string
  ): TransactionResult<{ upgradedItem: EquipmentData }> {
    const inv = profile.rpgEquipmentInventory ?? [];
    const target = inv.find((it) => it.id === itemId);
    if (!target) {
      return { ok: false, errorThai: 'ไม่พบอุปกรณ์ชิ้นนี้ในกระเป๋า' };
    }
    if (target.level >= MAX_EQUIPMENT_LEVEL) {
      return { ok: false, errorThai: `อุปกรณ์ตีบวกสูงสุด +${MAX_EQUIPMENT_LEVEL} แล้ว` };
    }
    const cost = EconomyManager.getEquipmentUpgradeCost(target);
    if (EconomyManager.getBalance(profile, 'gold') < cost.gold) {
      return { ok: false, errorThai: `ทองไม่พอ (ต้องการ ${cost.gold.toLocaleString()} ทอง)` };
    }
    if (EconomyManager.getBalance(profile, 'equipmentMaterials') < cost.equipmentMaterials) {
      return {
        ok: false,
        errorThai: `แร่ตีบวกอุปกรณ์ไม่พอ (ต้องการ ${cost.equipmentMaterials} ชิ้น — ลงดันเจี้ยนหรือซื้อในร้านค้า)`,
      };
    }

    const spent = EconomyManager.spend(profile, {
      gold: cost.gold,
      equipmentMaterials: cost.equipmentMaterials,
    });
    const upgradedItem = EquipmentManager.upgradeItem(target);
    const nextProfile = incrementQuestMetrics(
      {
        ...spent,
        rpgEquipmentInventory: inv.map((it) => (it.id === itemId ? upgradedItem : it)),
      },
      { anyUpgrades: 1 }
    );
    return {
      ok: true,
      nextProfile,
      upgradedItem,
      messageThai: `ตีบวก ${upgradedItem.nameThai} เป็น +${upgradedItem.level} สำเร็จ!`,
    };
  },

  forgeEquipment(
    profile: PlayerProfile,
    slot: EquipmentSlot
  ): TransactionResult<{ createdItem: EquipmentData }> {
    const cost = EconomyManager.getEquipmentForgeCost();
    if (EconomyManager.getBalance(profile, 'gold') < cost.gold) {
      return { ok: false, errorThai: `ทองไม่พอ (ต้องการ ${cost.gold.toLocaleString()} ทอง)` };
    }
    if (EconomyManager.getBalance(profile, 'equipmentMaterials') < cost.equipmentMaterials) {
      return {
        ok: false,
        errorThai: `แร่ตีบวกอุปกรณ์ไม่พอ (ต้องการ ${cost.equipmentMaterials} ชิ้น)`,
      };
    }
    const createdItem = EquipmentManager.generateEquipmentItem(slot);
    const spent = EconomyManager.spend(profile, {
      gold: cost.gold,
      equipmentMaterials: cost.equipmentMaterials,
    });
    const nextProfile: PlayerProfile = {
      ...spent,
      rpgEquipmentInventory: [createdItem, ...(spent.rpgEquipmentInventory ?? [])],
    };
    return {
      ok: true,
      nextProfile,
      createdItem,
      messageThai: `ตีเหล็กได้ [${createdItem.rarity}] ${createdItem.nameThai}!`,
    };
  },

  /**
   * Star Awakening (0★ -> 6★):
   * Consumes hero-specific shards first, and uses universal `profile.heroShards` to cover any remainder.
   */
  upgradeHeroStar(profile: PlayerProfile, heroId: string): TransactionResult<{ nextStar: number }> {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) {
      return { ok: false, errorThai: 'ไม่พบฮีโร่นี้' };
    }
    const req = getStarUpgradeRequirement(owned.stars, def.rarity);
    if (!req) {
      return { ok: false, errorThai: `ฮีโร่ตัวนี้อัปดาวถึงระดับสูงสุด ${MAX_HERO_STARS}★ แล้ว!` };
    }
    const specificShards = Math.max(0, owned.shards ?? 0);
    const universalShards = Math.max(0, profile.heroShards ?? 0);
    const totalAvailableShards = specificShards + universalShards;
    if (totalAvailableShards < req.shardsNeeded) {
      return {
        ok: false,
        errorThai: `เศษฮีโร่ไม่พอ (ต้องการ ${req.shardsNeeded} · มีเฉพาะตัว ${specificShards} + สากล ${universalShards})`,
      };
    }
    if (EconomyManager.getBalance(profile, 'gold') < req.goldCost) {
      return { ok: false, errorThai: `ทองไม่พอ (ต้องการ ${req.goldCost.toLocaleString()} ทอง)` };
    }

    const useSpecific = Math.min(specificShards, req.shardsNeeded);
    const useUniversal = Math.max(0, req.shardsNeeded - useSpecific);
    const spent = EconomyManager.spend(profile, {
      gold: req.goldCost,
      heroShards: useUniversal,
    });
    const nextProfile = incrementQuestMetrics(
      {
        ...spent,
        ownedHeroes: {
          ...spent.ownedHeroes,
          [heroId]: {
            ...owned,
            stars: req.nextStar,
            shards: specificShards - useSpecific,
          },
        },
      },
      { anyUpgrades: 1, heroUpgrades: 1 }
    );
    return {
      ok: true,
      nextProfile,
      nextStar: req.nextStar,
      messageThai: `อัปดาว ${def.nameThai} ขึ้นสู่ ${'★'.repeat(req.nextStar)} สำเร็จ!${
        useUniversal > 0 ? ` (ใช้เศษสากลเสริม ${useUniversal})` : ''
      }`,
    };
  },

  syncDailyShopReset(profile: PlayerProfile, now: Date = new Date()): PlayerProfile {
    const todayKey = getLocalDateKey(now);
    if (profile.shopDailyDateKey === todayKey) return profile;
    return {
      ...profile,
      shopDailyDateKey: todayKey,
      shopDailyPurchased: {},
    };
  },

  getDailyShopPurchasedCount(
    profile: PlayerProfile,
    itemId: string,
    now: Date = new Date()
  ): number {
    const synced = EconomyManager.syncDailyShopReset(profile, now);
    return Math.max(0, synced.shopDailyPurchased?.[itemId] ?? 0);
  },

  buyDailyShopItem(
    profile: PlayerProfile,
    itemId: string,
    now: Date = new Date()
  ): TransactionResult<{ item: DailyShopItem }> {
    const item = DAILY_SHOP_CATALOG.find((it) => it.id === itemId);
    if (!item) {
      return { ok: false, errorThai: 'ไม่พบสินค้านี้ในร้านค้ารายวัน' };
    }
    const synced = EconomyManager.syncDailyShopReset(profile, now);
    const bought = synced.shopDailyPurchased?.[item.id] ?? 0;
    if (bought >= item.dailyLimit) {
      return { ok: false, errorThai: 'ซื้อสินค้านี้ครบโควต้าประจำวันนี้แล้ว (รีเซ็ต 00:00 น.)' };
    }
    if (!EconomyManager.canAfford(synced, { [item.currency]: item.price })) {
      return {
        ok: false,
        errorThai: `${item.currency === 'gold' ? 'ทอง' : 'เพชร'}ไม่พอ (ต้องการ ${item.price.toLocaleString()})`,
      };
    }

    const spent = EconomyManager.spend(synced, { [item.currency]: item.price });
    const granted = EconomyManager.grant(spent, {
      [item.rewardCurrency]: item.rewardQty,
    });
    const nextProfile: PlayerProfile = {
      ...granted,
      shopDailyPurchased: {
        ...(granted.shopDailyPurchased ?? {}),
        [item.id]: bought + 1,
      },
    };
    return {
      ok: true,
      nextProfile,
      item,
      messageThai: `ซื้อ ${item.nameThai} สำเร็จ!`,
    };
  },

  exchangeMileageItem(
    profile: PlayerProfile,
    itemId: string
  ): TransactionResult<{ item: MileageShopItem; createdEquipment?: EquipmentData }> {
    const item = MILEAGE_SHOP_CATALOG.find((it) => it.id === itemId);
    if (!item) {
      return { ok: false, errorThai: 'ไม่พบรายการแลกไมล์เลจนี้' };
    }
    if (EconomyManager.getBalance(profile, 'mileage') < item.mileageCost) {
      return {
        ok: false,
        errorThai: `แต้มไมล์เลจไม่พอ (ต้องการ ${item.mileageCost} · มี ${EconomyManager.getBalance(profile, 'mileage')})`,
      };
    }

    let next = EconomyManager.spend(profile, { mileage: item.mileageCost });
    let createdEquipment: EquipmentData | undefined;

    if (item.kind === 'shards') {
      const qty = item.heroShardsQty ?? 20;
      next = EconomyManager.grant(next, { heroShards: qty });
      return {
        ok: true,
        nextProfile: next,
        item,
        messageThai: `แลก ${item.nameThai} สำเร็จ!`,
      };
    }

    if (item.kind === 'equipment') {
      createdEquipment = EquipmentManager.generateEquipmentItem(
        undefined,
        item.equipmentRarity ?? 'UR',
        item.equipmentSetId
      );
      next = {
        ...next,
        rpgEquipmentInventory: [createdEquipment, ...(next.rpgEquipmentInventory ?? [])],
      };
      return {
        ok: true,
        nextProfile: next,
        item,
        createdEquipment,
        messageThai: `แลกรับอุปกรณ์ [${createdEquipment.rarity}] ${createdEquipment.nameThai} สำเร็จ!`,
      };
    }

    if (item.kind === 'hero' && item.heroId && HEROES[item.heroId]) {
      const heroDef = HEROES[item.heroId];
      const existing = next.ownedHeroes[item.heroId];
      if (!existing) {
        const trait = rollInitialRareTrait();
        next = {
          ...next,
          ownedHeroes: {
            ...next.ownedHeroes,
            [item.heroId]: {
              id: item.heroId,
              level: Math.min(20, Math.max(1, next.level)),
              levelCap: 20,
              stars: 0,
              copies: 0,
              shards: 0,
              traitId: trait.id,
              equippedDamageId: null,
              equippedTankId: null,
              equippedAccessoryId: null,
              skillLevels: { basic: 1, active1: 1, active2: 1, ultimate: 1, passive: 1 },
            },
          },
        };
        return {
          ok: true,
          nextProfile: next,
          item,
          messageThai: `แลกฮีโร่ใหม่ ${heroDef.nameThai} สำเร็จ!`,
        };
      } else {
        next = EconomyManager.grant(
          {
            ...next,
            ownedHeroes: {
              ...next.ownedHeroes,
              [item.heroId]: {
                ...existing,
                shards: (existing.shards ?? 0) + 10,
              },
            },
          },
          { heroShards: 10 }
        );
        return {
          ok: true,
          nextProfile: next,
          item,
          messageThai: `แลก ${heroDef.nameThai} (ซ้ำ) -> รับ +10 เศษตัวละคร & +10 เศษฮีโร่สากล!`,
        };
      }
    }

    return { ok: false, errorThai: 'ไม่สามารถทำรายการแลกเปลี่ยนได้' };
  },
};
