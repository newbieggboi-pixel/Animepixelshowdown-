import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Package,
  ShoppingBag,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { HEROES, RARITY_INFO, type PlayerProfile } from '../game/data';
import { HeroPortraitFrame, RarityBadge } from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  DAILY_SHOP_CATALOG,
  EQUIPMENT_SETS,
  EconomyManager,
  HERO_CHARACTER_DATA,
  MILEAGE_SHOP_CATALOG,
  RPG_CLASS_META,
  type DailyShopItem,
  type MileageShopItem,
} from '../game/rpg';
import { ChamferButton, CurrencyKitIcon } from './ModernUiKit';

export interface ShopModalProps {
  profile: PlayerProfile;
  onBuyDailyShopItem: (itemId: string) => void;
  onExchangeMileageItem: (itemId: string) => void;
  onPreviewHero?: (heroId: string) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  onBuyDailyShopItem,
  onExchangeMileageItem,
  onPreviewHero,
}) => {
  const [shopTab, setShopTab] = useState<'mileage' | 'daily'>('mileage');

  const syncedProfile = useMemo(
    () => EconomyManager.syncDailyShopReset(profile, new Date()),
    [profile]
  );

  const walletCards = [
    {
      label: 'ไมล์เลจ',
      value: syncedProfile.mileage ?? 0,
      colorClass: 'text-yellow-300 border-yellow-400/45 bg-yellow-950/35',
    },
    {
      label: 'ตั๋วสุ่ม',
      value: syncedProfile.summonTickets ?? 0,
      colorClass: 'text-violet-200 border-violet-400/40 bg-violet-950/35',
    },
    {
      label: 'เศษฮีโร่สากล',
      value: syncedProfile.heroShards ?? 0,
      colorClass: 'text-amber-200 border-amber-400/40 bg-amber-950/35',
    },
    {
      label: 'ตำราสกิล',
      value: syncedProfile.skillMaterials ?? syncedProfile.enhancementStones ?? 0,
      colorClass: 'text-teal-200 border-teal-400/40 bg-teal-950/35',
    },
    {
      label: 'แร่อุปกรณ์',
      value: syncedProfile.equipmentMaterials ?? 0,
      colorClass: 'text-sky-200 border-sky-400/40 bg-sky-950/35',
    },
  ];

  const renderRewardIcon = (item: DailyShopItem) => {
    switch (item.rewardCurrency) {
      case 'summonTickets':
        return <Ticket className="h-5 w-5 text-violet-300" />;
      case 'skillMaterials':
        return <Sparkles className="h-5 w-5 text-teal-300" />;
      case 'equipmentMaterials':
        return <Package className="h-5 w-5 text-sky-300" />;
      case 'heroShards':
        return <CurrencyKitIcon kind="shard" size={20} />;
    }
  };

  const renderMileagePreview = (item: MileageShopItem) => {
    if (item.kind === 'hero' && item.heroId && HEROES[item.heroId]) {
      return <HeroPortraitFrame heroId={item.heroId} size={52} showRarityTag />;
    }
    if (item.kind === 'shards') {
      return (
        <div className="flex h-[52px] w-[52px] items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/40">
          <CurrencyKitIcon kind="shard" size={30} />
        </div>
      );
    }
    return (
      <div className="flex h-[52px] w-[52px] items-center justify-center rounded-xl border border-fuchsia-400/55 bg-fuchsia-950/45">
        <Package className="h-6 w-6 text-fuchsia-300" />
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Compact Wallet Summary Strip */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {walletCards.map((w) => (
          <div
            key={w.label}
            className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${w.colorClass}`}
          >
            <span className="text-[10.5px] font-bold opacity-90">{w.label}</span>
            <span className="font-mono text-xs font-black tabular-nums">
              {w.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>

      {/* Sub-Tabs: Mileage Shop vs Daily Gold/Material Shop */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[#E6C786]/30 bg-[#0A0E1A] p-1 sm:w-auto sm:inline-grid">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setShopTab('mileage');
            }}
            className={`ui-spring-btn flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold transition-all ${
              shopTab === 'mileage'
                ? 'ui-gold-bevel text-[#FFF2CC] shadow-[0_0_14px_rgba(230,199,134,0.28)]'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
            <span>ร้านแลกไมล์เลจ (Mileage)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setShopTab('daily');
            }}
            className={`ui-spring-btn flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold transition-all ${
              shopTab === 'daily'
                ? 'ui-gold-bevel text-[#FFF2CC] shadow-[0_0_14px_rgba(230,199,134,0.28)]'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-sky-300" />
            <span>ร้านค้ารายวัน (Daily)</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
          {shopTab === 'mileage' ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
              <span>ได้ +1 แต้มทุกครั้งที่สุ่มกาชา · แต้มไมล์เลจไม่มีวันหมดอายุ</span>
            </>
          ) : (
            <>
              <Clock className="h-3.5 w-3.5 text-sky-300" />
              <span>รีเซ็ตโควต้าทุกวันเวลา 00:00 น. ({syncedProfile.shopDailyDateKey})</span>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: MILEAGE EXCHANGE SHOP */}
      {shopTab === 'mileage' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {MILEAGE_SHOP_CATALOG.map((item) => {
            const curMileage = syncedProfile.mileage ?? 0;
            const canAfford = curMileage >= item.mileageCost;
            const isOwnedHero = Boolean(item.heroId && syncedProfile.ownedHeroes[item.heroId]);
            const heroDef = item.heroId ? HEROES[item.heroId] : null;
            const charData = item.heroId ? HERO_CHARACTER_DATA[item.heroId] : null;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/12 bg-[#0F1528]/90 p-3 transition hover:border-amber-300/45"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0">{renderMileagePreview(item)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {heroDef && <RarityBadge rarity={heroDef.rarity} compact />}
                      <h4 className="truncate font-display text-xs font-extrabold text-white sm:text-sm">
                        {item.nameThai}
                      </h4>
                    </div>
                    {charData && (
                      <div className="mt-0.5 text-[10px] font-semibold text-slate-300">
                        {RPG_CLASS_META[charData.rpgClass].labelThai} · {charData.role}
                        {isOwnedHero && (
                          <span className="ml-1.5 inline-flex items-center gap-0.5 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>มีแล้ว (ได้เศษอัปดาว)</span>
                          </span>
                        )}
                      </div>
                    )}
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300/90">
                      {item.subtitleThai}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-yellow-300 tabular-nums">
                      {item.mileageCost} ไมล์เลจ
                    </span>
                    {item.heroId && onPreviewHero && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          onPreviewHero(item.heroId!);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-[10.5px] font-bold text-slate-200 hover:border-amber-300/60 hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5 text-sky-300" />
                        <span>ดูสกิล</span>
                      </button>
                    )}
                  </div>

                  <ChamferButton
                    variant="confirm"
                    disabled={!canAfford}
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onExchangeMileageItem(item.id);
                    }}
                    innerClassName="min-h-[40px] px-3.5 py-1 text-xs"
                  >
                    {canAfford ? 'แลกทันที' : `ขาด ${item.mileageCost - curMileage}`}
                  </ChamferButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: DAILY GOLD / GEM MATERIAL SHOP */}
      {shopTab === 'daily' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DAILY_SHOP_CATALOG.map((item) => {
            const bought = EconomyManager.getDailyShopPurchasedCount(syncedProfile, item.id);
            const soldOut = bought >= item.dailyLimit;
            const balance = EconomyManager.getBalance(syncedProfile, item.currency);
            const canAfford = !soldOut && balance >= item.price;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/12 bg-[#0F1528]/90 p-3 transition hover:border-sky-300/45"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80"
                    style={{ boxShadow: `inset 0 0 14px ${item.accentHex}28` }}
                  >
                    {renderRewardIcon(item)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="truncate font-display text-xs font-extrabold text-white">
                        {item.nameThai}
                      </h4>
                      {item.badgeThai && (
                        <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-amber-200">
                          {item.badgeThai}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">
                      {item.subtitleThai}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1 font-mono text-xs font-black tabular-nums">
                      <CurrencyKitIcon
                        kind={item.currency === 'gold' ? 'gold' : 'gem'}
                        size={14}
                      />
                      <span className={item.currency === 'gold' ? 'text-amber-200' : 'text-sky-200'}>
                        {item.price.toLocaleString()} {item.currency === 'gold' ? 'ทอง' : 'เพชร'}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                      วันนี้: {bought}/{item.dailyLimit} ครั้ง
                    </div>
                  </div>

                  <ChamferButton
                    variant="confirm"
                    disabled={!canAfford}
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onBuyDailyShopItem(item.id);
                    }}
                    innerClassName="min-h-[40px] px-3.5 py-1 text-xs"
                  >
                    {soldOut ? 'หมดแล้ววันนี้' : 'ซื้อ'}
                  </ChamferButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Helpful RPG Set Reference Footer */}
      <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-[10.5px] text-slate-400">
        <span className="font-bold text-slate-200">เซ็ตอุปกรณ์ในกล่อง UR:</span>{' '}
        {Object.values(EQUIPMENT_SETS)
          .map((s) => `${s.nameThai} (${s.bonusLabelThai})`)
          .join(' · ')}
      </div>
    </div>
  );
};
