// Phase 5: GachaManager — Data-Driven 3-Banner System (Standard, Rate-Up, Special/Limited),
// Hard & Soft Pity, Permanent Mileage (+1/pull), 50-Pull Summon History, & Duplicate-to-Shard Conversion.

import {
  GACHA_BANNER_RATES,
  HEROES,
  HERO_DUPLICATE_SHARDS,
  HERO_LIST,
  LIMITED_BANNER_HERO_ID,
  MAX_HERO_STARS,
  RARITY_INFO,
  SSR_PITY_THRESHOLD,
  SUMMON_COST_SINGLE,
  SUMMON_COST_TEN,
  UR_PITY_THRESHOLD,
  formatBannerCountdownThai,
  getAllUrHeroes,
  getFeaturedRateUpUrHero,
  getGachaPoolByRarity,
  incrementQuestMetrics,
  rollInitialRareTrait,
  type ElementType,
  type PlayerProfile,
  type RarityType,
} from '../data';
import type { BannerData, BannerType, SummonHistoryEntry } from './types';

export interface GachaPullOutcomeItem {
  heroId: string;
  nameThai: string;
  rarity: RarityType;
  element?: ElementType;
  isNew: boolean;
  keptAsCopy: boolean;
  wasSalvaged: boolean;
  shardsGained: number;
  universalShardsGained: number;
  soulShardsGained: number;
  starFragmentsGained: number;
}

export interface PullCostPreview {
  useTicket: boolean;
  ticketCurrency: 'summonTickets' | 'limitedTickets';
  ticketHave: number;
  gemCost: number;
  canAfford: boolean;
  costLabelThai: string;
}

export type GachaExecuteResult =
  | {
      ok: true;
      nextProfile: PlayerProfile;
      results: GachaPullOutcomeItem[];
      bannerData: BannerData;
      spentTextThai: string;
      mileageEarned: number;
    }
  | { ok: false; errorThai: string };

const UNIVERSAL_SHARD_BONUS_ON_DUPE: Record<RarityType, number> = {
  R: 1,
  SR: 2,
  SSR: 5,
  UR: 10,
  SECRET: 15,
};

export const GachaManager = {
  getAllBanners(profile: PlayerProfile, nowMs: number = Date.now()): BannerData[] {
    const countdown = formatBannerCountdownThai(profile.limitedBannerEndTimestamp, nowMs);
    const hourly = getFeaturedRateUpUrHero(nowMs);
    const stdUr = getAllUrHeroes();
    const stdPoolIds = HERO_LIST.filter(
      (h) => !h.gachaExcluded && !h.limitedExclusive && h.rarity !== 'SECRET'
    ).map((h) => h.id);

    const limitedBanner: BannerData = {
      id: 'banner_limited_fenghuang',
      type: 'limited',
      nameEn: 'SPECIAL / LIMITED',
      nameThai: 'ตู้ลิมิเต็ด: จักรพรรดินีฟีนิกซ์',
      subtitleThai: 'เฟิ่งหวง (Limited UR) · ใช้ตั๋วลิมิเต็ดหรือเพชร (50/50 การันตีรอบถัดไป)',
      ticketCurrency: 'limitedTickets',
      gemCostSingle: SUMMON_COST_SINGLE,
      gemCostTen: SUMMON_COST_TEN,
      featuredHeroIds: [LIMITED_BANNER_HERO_ID],
      rates: {
        R: GACHA_BANNER_RATES.limited.R,
        SR: GACHA_BANNER_RATES.limited.SR,
        SSR: GACHA_BANNER_RATES.limited.SSR,
        UR: GACHA_BANNER_RATES.limited.UR,
      },
      hardPityLimit: UR_PITY_THRESHOLD,
      softPityStart: 65,
      ssrPityLimit: SSR_PITY_THRESHOLD,
      mileagePerPull: 1,
      heroPoolIds: [LIMITED_BANNER_HERO_ID, ...stdPoolIds],
      countdownEndMs: profile.limitedBannerEndTimestamp,
      countdownLabelThai: countdown.badgeText,
      isActive: countdown.isActive,
    };

    const standardBanner: BannerData = {
      id: 'banner_standard_permanent',
      type: 'standard',
      nameEn: 'STANDARD SUMMON',
      nameThai: 'ตู้ถาวร: รวมฮีโร่ UR / SSR ทั่วไป',
      subtitleThai: 'รวมฮีโร่ถาวรทุกธาตุ · ใช้ตั๋วอัญเชิญมาตรฐานหรือเพชร',
      ticketCurrency: 'summonTickets',
      gemCostSingle: SUMMON_COST_SINGLE,
      gemCostTen: SUMMON_COST_TEN,
      featuredHeroIds: stdUr.slice(0, 5).map((h) => h.id),
      rates: {
        R: GACHA_BANNER_RATES.standard.R,
        SR: GACHA_BANNER_RATES.standard.SR,
        SSR: GACHA_BANNER_RATES.standard.SSR,
        UR: GACHA_BANNER_RATES.standard.UR,
      },
      hardPityLimit: UR_PITY_THRESHOLD,
      softPityStart: 65,
      ssrPityLimit: SSR_PITY_THRESHOLD,
      mileagePerPull: 1,
      heroPoolIds: stdPoolIds,
      isActive: true,
    };

    const rateUpBanner: BannerData = {
      id: 'banner_rateup_hourly',
      type: 'rateup',
      nameEn: 'RATE-UP SUMMON',
      nameThai: `ตู้เรทอัพ UR: ${hourly.hero.nameThai}`,
      subtitleThai: 'เรทอัพ UR หมุนเวียนทุก 1 ชั่วโมง · ใช้ตั๋วอัญเชิญมาตรฐานหรือเพชร',
      ticketCurrency: 'summonTickets',
      gemCostSingle: SUMMON_COST_SINGLE,
      gemCostTen: SUMMON_COST_TEN,
      featuredHeroIds: [hourly.hero.id, hourly.nextHero.id],
      rates: {
        R: GACHA_BANNER_RATES.rateup.R,
        SR: GACHA_BANNER_RATES.rateup.SR,
        SSR: GACHA_BANNER_RATES.rateup.SSR,
        UR: GACHA_BANNER_RATES.rateup.UR,
      },
      hardPityLimit: UR_PITY_THRESHOLD,
      softPityStart: 65,
      ssrPityLimit: SSR_PITY_THRESHOLD,
      mileagePerPull: 1,
      heroPoolIds: stdPoolIds,
      countdownLabelThai: `เปลี่ยนตัวในอีก ${hourly.countdownMMSS}`,
      isActive: true,
    };

    return [limitedBanner, standardBanner, rateUpBanner];
  },

  getBannerByType(
    profile: PlayerProfile,
    bannerType: BannerType,
    nowMs: number = Date.now()
  ): BannerData {
    const all = GachaManager.getAllBanners(profile, nowMs);
    return all.find((b) => b.type === bannerType) ?? all[0];
  },

  getPullCostInfo(
    profile: PlayerProfile,
    bannerType: BannerType,
    count: 1 | 10
  ): PullCostPreview {
    const ticketCurrency: 'summonTickets' | 'limitedTickets' =
      bannerType === 'limited' ? 'limitedTickets' : 'summonTickets';
    const ticketHave =
      ticketCurrency === 'limitedTickets'
        ? Math.max(0, profile.limitedTickets ?? 0)
        : Math.max(0, profile.summonTickets ?? 0);
    const gemCost = count === 10 ? SUMMON_COST_TEN : SUMMON_COST_SINGLE;
    const useTicket = ticketHave >= count;
    const canAfford = useTicket || (profile.gems ?? 0) >= gemCost;
    const ticketName =
      ticketCurrency === 'limitedTickets' ? 'ตั๋วลิมิเต็ด' : 'ตั๋วอัญเชิญ';
    return {
      useTicket,
      ticketCurrency,
      ticketHave,
      gemCost,
      canAfford,
      costLabelThai: useTicket
        ? `ใช้${ticketName} ×${count}`
        : `${gemCost.toLocaleString()} เพชร`,
    };
  },

  executeSummon(
    profile: PlayerProfile,
    bannerType: BannerType,
    count: 1 | 10,
    nowMs: number = Date.now()
  ): GachaExecuteResult {
    const bannerData = GachaManager.getBannerByType(profile, bannerType, nowMs);
    if (bannerType === 'limited' && !bannerData.isActive) {
      return {
        ok: false,
        errorThai: 'ตู้ลิมิเต็ดเฟิ่งหวงสิ้นสุดลงแล้ว กรุณาเลือกตู้ถาวรหรือตู้เรทอัพ',
      };
    }

    const costInfo = GachaManager.getPullCostInfo(profile, bannerType, count);
    if (!costInfo.canAfford) {
      const ticketLabel =
        costInfo.ticketCurrency === 'limitedTickets' ? 'ตั๋วลิมิเต็ด' : 'ตั๋วอัญเชิญ';
      return {
        ok: false,
        errorThai: `${ticketLabel}และเพชรไม่เพียงพอ (ต้องการตั๋ว ${count} ใบ หรือ ${costInfo.gemCost.toLocaleString()} เพชร)`,
      };
    }

    let ssrPity = profile.pityCount ?? 0;
    let urPity = profile.urPityCount ?? 0;
    let limitedGuaranteeNextUr = Boolean(profile.limitedGuaranteeNextUr);
    let rateUpGuaranteeNextUr = Boolean(profile.rateUpGuaranteeNextUr);
    let totalPulls = profile.totalPulls ?? 0;
    let soulShards = profile.soulShards ?? 0;
    let starFragments = profile.starFragments ?? 0;
    let universalHeroShards = profile.heroShards ?? 0;
    const autoSalvage = Boolean(profile.settings?.autoSalvageRSR);
    const nextOwned = { ...profile.ownedHeroes };
    const results: GachaPullOutcomeItem[] = [];
    const newHistoryEntries: SummonHistoryEntry[] = [];
    let gotSRPlus = false;

    const bannerRates = bannerData.rates;
    const limitedHero = HEROES[LIMITED_BANNER_HERO_ID];
    const standardUrPool = getGachaPoolByRarity('UR');
    const hourlyRateUp = getFeaturedRateUpUrHero(nowMs);
    const featuredHourlyUr = hourlyRateUp.hero;
    const offBannerHourlyUrPool = standardUrPool.filter((h) => h.id !== featuredHourlyUr.id);

    const rollRarity = (
      forceSR: boolean,
      hitSSRPity: boolean,
      hitURPity: boolean,
      currentUrPity: number
    ): RarityType => {
      if (hitURPity) return 'UR';
      // Soft pity ramps UR chance cleanly from pull 65 onward toward 80 hard pity
      const softUrBonus =
        currentUrPity >= bannerData.softPityStart
          ? (currentUrPity - bannerData.softPityStart + 1) * 5
          : 0;
      const effectiveUrRate = Math.min(100, bannerRates.UR + softUrBonus);

      if (hitSSRPity) return Math.random() * 100 <= Math.max(12, effectiveUrRate) ? 'UR' : 'SSR';

      if (forceSR) {
        const srPlusTotal = effectiveUrRate + bannerRates.SSR + bannerRates.SR;
        const r = Math.random() * srPlusTotal;
        if (r <= effectiveUrRate) return 'UR';
        if (r <= effectiveUrRate + bannerRates.SSR) return 'SSR';
        return 'SR';
      }

      const r = Math.random() * 100;
      if (r <= effectiveUrRate) return 'UR';
      if (r <= effectiveUrRate + bannerRates.SSR) return 'SSR';
      if (r <= effectiveUrRate + bannerRates.SSR + bannerRates.SR) return 'SR';
      return 'R';
    };

    for (let i = 0; i < count; i++) {
      ssrPity += 1;
      urPity += 1;
      totalPulls += 1;
      const hitURPity = urPity >= UR_PITY_THRESHOLD;
      const hitSSRPity = ssrPity >= SSR_PITY_THRESHOLD;
      const forceSR = count === 10 && i === 9 && !gotSRPlus;
      const rarity = rollRarity(forceSR, hitSSRPity, hitURPity, urPity);

      if (rarity === 'UR') {
        urPity = 0;
        ssrPity = 0;
        gotSRPlus = true;
      } else if (rarity === 'SSR') {
        ssrPity = 0;
        gotSRPlus = true;
      } else if (rarity === 'SR') {
        gotSRPlus = true;
      }

      let picked = HERO_LIST[0];
      if (rarity === 'UR' && bannerType === 'limited' && limitedHero) {
        if (
          limitedGuaranteeNextUr ||
          Math.random() < GACHA_BANNER_RATES.limited.featuredUrShare ||
          standardUrPool.length === 0
        ) {
          picked = limitedHero;
          limitedGuaranteeNextUr = false;
        } else {
          picked =
            standardUrPool[Math.floor(Math.random() * standardUrPool.length)] ?? limitedHero;
          limitedGuaranteeNextUr = true;
        }
      } else if (rarity === 'UR' && bannerType === 'rateup' && featuredHourlyUr) {
        if (
          rateUpGuaranteeNextUr ||
          Math.random() < GACHA_BANNER_RATES.rateup.featuredUrShare ||
          offBannerHourlyUrPool.length === 0
        ) {
          picked = featuredHourlyUr;
          rateUpGuaranteeNextUr = false;
        } else {
          picked =
            offBannerHourlyUrPool[Math.floor(Math.random() * offBannerHourlyUrPool.length)] ??
            featuredHourlyUr;
          rateUpGuaranteeNextUr = true;
        }
      } else {
        let pool = getGachaPoolByRarity(rarity);
        if (pool.length === 0) {
          pool = getGachaPoolByRarity('SR');
        }
        picked = pool[Math.floor(Math.random() * pool.length)] ?? HERO_LIST[0];
      }

      const resolvedRarity: RarityType = picked.rarity;
      const existing = nextOwned[picked.id];
      const rInfo = RARITY_INFO[resolvedRarity];

      if (!existing) {
        const rolledTrait = rollInitialRareTrait();
        nextOwned[picked.id] = {
          id: picked.id,
          level: Math.min(20, Math.max(1, profile.level)),
          levelCap: 20,
          stars: 0,
          copies: 0,
          shards: 0,
          traitId: rolledTrait.id,
          equippedDamageId: null,
          equippedTankId: null,
          equippedAccessoryId: null,
          skillLevels: { basic: 1, active1: 1, active2: 1, ultimate: 1, passive: 1 },
        };
        results.push({
          heroId: picked.id,
          nameThai: picked.nameThai,
          rarity: resolvedRarity,
          element: picked.element,
          isNew: true,
          keptAsCopy: false,
          wasSalvaged: false,
          shardsGained: 0,
          universalShardsGained: 0,
          soulShardsGained: 0,
          starFragmentsGained: 0,
        });
        newHistoryEntries.push({
          id: `sum-${nowMs}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowMs,
          bannerType,
          bannerNameThai: bannerData.nameThai,
          heroId: picked.id,
          rarity: resolvedRarity,
          isNew: true,
          shardsGained: 0,
        });
      } else {
        const isMaxStar = existing.stars >= MAX_HERO_STARS;
        const gainedHeroShards = HERO_DUPLICATE_SHARDS;
        const universalBonus = UNIVERSAL_SHARD_BONUS_ON_DUPE[resolvedRarity] ?? 2;
        universalHeroShards += universalBonus;
        nextOwned[picked.id] = {
          ...existing,
          shards: (existing.shards ?? 0) + gainedHeroShards,
        };
        const bonusSoul =
          isMaxStar || (autoSalvage && (resolvedRarity === 'R' || resolvedRarity === 'SR'))
            ? rInfo.salvageSoulShards
            : 0;
        const bonusFrag =
          isMaxStar || (autoSalvage && (resolvedRarity === 'R' || resolvedRarity === 'SR'))
            ? rInfo.salvageStarFragments
            : 0;
        soulShards += bonusSoul;
        starFragments += bonusFrag;

        results.push({
          heroId: picked.id,
          nameThai: picked.nameThai,
          rarity: resolvedRarity,
          element: picked.element,
          isNew: false,
          keptAsCopy: true,
          wasSalvaged: false,
          shardsGained: gainedHeroShards,
          universalShardsGained: universalBonus,
          soulShardsGained: bonusSoul,
          starFragmentsGained: bonusFrag,
        });
        newHistoryEntries.push({
          id: `sum-${nowMs}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowMs,
          bannerType,
          bannerNameThai: bannerData.nameThai,
          heroId: picked.id,
          rarity: resolvedRarity,
          isNew: false,
          shardsGained: gainedHeroShards,
        });
      }
    }

    const mileageEarned = count * bannerData.mileagePerPull;
    const prevHistory = Array.isArray(profile.summonHistory) ? profile.summonHistory : [];
    const nextHistory = [...newHistoryEntries.reverse(), ...prevHistory].slice(0, 50);

    const nextProfile = incrementQuestMetrics(
      {
        ...profile,
        gems: costInfo.useTicket ? profile.gems : Math.max(0, profile.gems - costInfo.gemCost),
        limitedTickets:
          costInfo.useTicket && costInfo.ticketCurrency === 'limitedTickets'
            ? Math.max(0, (profile.limitedTickets ?? 0) - count)
            : (profile.limitedTickets ?? 0),
        summonTickets:
          costInfo.useTicket && costInfo.ticketCurrency === 'summonTickets'
            ? Math.max(0, (profile.summonTickets ?? 0) - count)
            : (profile.summonTickets ?? 0),
        heroShards: universalHeroShards,
        mileage: Math.max(0, (profile.mileage ?? 0) + mileageEarned),
        summonHistory: nextHistory,
        pityCount: ssrPity,
        urPityCount: urPity,
        limitedGuaranteeNextUr,
        rateUpGuaranteeNextUr,
        totalPulls,
        soulShards,
        starFragments,
        ownedHeroes: nextOwned,
      },
      { summons: count }
    );

    return {
      ok: true,
      nextProfile,
      results,
      bannerData,
      spentTextThai: costInfo.costLabelThai,
      mileageEarned,
    };
  },
};
