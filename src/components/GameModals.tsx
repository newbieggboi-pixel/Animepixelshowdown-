import React, { useState, useCallback, useEffect } from 'react';
import {
  X,
  Sparkles,
  ArrowUpCircle,
  Check,
  Dices,
  Star,
  Recycle,
  LockOpen,
  Gem,
  Sword,
  Zap,
  Gift,
  CheckCircle2,
  Clock,
  Crown,
  RefreshCw,
  User,
  UserCheck,
} from 'lucide-react';
import {
  GUEST_DISPLAY_NAME,
  resolveLeaderboardIdentity,
  type CloudPlayerSession,
  type LeaderboardEntry,
} from '../lib/supabase';
import {
  HEROES,
  HERO_LIST,
  GACHA_BANNER_RATES,
  ITEM_ICON_URLS,
  UI_ICON_URLS,
  RARITY_INFO,
  ELEMENT_INFO,
  GEAR_SLOTS,
  GEAR_TEMPLATES,
  GEAR_SLOT_INFO,
  GEAR_RARITY_INFO,
  GEAR_SETS,
  GEAR_SET_LIST,
  MAX_GEAR_LEVEL,
  GEAR_LIMIT_BREAK_LEVEL,
  TRAITS,
  TRAIT_LIST,
  TRAIT_RARITY_INFO,
  UR_PITY_THRESHOLD,
  SSR_PITY_THRESHOLD,
  MAX_HERO_STARS,
  DAILY_QUESTS,
  WEEKLY_QUESTS,
  SEVEN_DAY_LOGIN_REWARDS,
  canClaimDailyLogin,
  refreshQuestResets,
  calculateHeroStats,
  getFeaturedRateUpUrHero,
  getStarUpgradeRequirement,
  getHeroLevelUpGoldCost,
  getBreakthroughRequirement,
  getGearStats,
  getGearScore,
  getGearEnhanceCostGems,
  getGearEnhanceSuccessRate,
  getGearLimitBreakReq,
  countGearDuplicates,
  getHeroGearSetStatus,
  type PlayerProfile,
  type GearSlot,
  type GearInstance,
  type GameMode,
  type ElementType,
  type RarityType,
  type TraitRarity,
  type QuestCategory,
} from '../game/data';
import { HeroPortraitFrame, PixelHeroSprite, RarityBadge } from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  ChamferButton,
  ChamferedModalFrame,
  CurrencyKitIcon,
  GlowingElementOrb,
  ItemSheetIcon,
  PixelUiIcon,
  SummonTicketIcon,
} from './ModernUiKit';
import { GachaCutscene } from './GachaCutscene';
import { ModeSelectionModal } from './ModeSelectionModal';

const GACHA_ALTAR_BG = '/src/assets/images/gacha_astral_altar_1796804545294.jpg';
const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
const TRAIT_RARITY_ORDER: TraitRarity[] = ['Common', 'Rare', 'Epic', 'Mythic'];

export interface SummonPullResult {
  heroId: string;
  nameThai: string;
  rarity: RarityType;
  element?: ElementType;
  isNew: boolean;
  keptAsCopy: boolean;
  wasSalvaged: boolean;
  shardsGained: number;
  soulShardsGained: number;
  starFragmentsGained: number;
}

export interface RedeemCodeResult {
  ok: boolean;
  message: string;
}

export interface LoginClaimResult {
  day: number;
  rewardText: string;
  ssrHeroId?: string;
  isDuplicate?: boolean;
}

export type GameTab =
  | 'Play'
  | 'Heroes'
  | 'Bag'
  | 'Summon'
  | 'Modes'
  | 'Quests'
  | 'Redeem'
  | 'Login7'
  | 'Leaderboard'
  | 'Events';
type HeroSubTab = 'roster' | 'gear' | 'traits' | 'stars';

function formatGearStatSummary(gear: GearInstance): string {
  const s = getGearStats(gear);
  const parts: string[] = [];
  if (s.atk > 0) parts.push(`ATK +${s.atk}`);
  if (s.atkPct > 0) parts.push(`ATK +${Math.round(s.atkPct * 100)}%`);
  if (s.critRateAdd > 0) parts.push(`Crit +${(s.critRateAdd * 100).toFixed(1)}%`);
  if (s.hp > 0) parts.push(`HP +${s.hp}`);
  if (s.hpPct > 0) parts.push(`HP +${Math.round(s.hpPct * 100)}%`);
  if (s.def > 0) parts.push(`DEF +${s.def}`);
  if (s.energyGainPct > 0) parts.push(`Energy +${Math.round(s.energyGainPct * 100)}%`);
  if (s.spdPct > 0) parts.push(`ASPD +${Math.round(s.spdPct * 100)}%`);
  if (s.critDmgAdd > 0) parts.push(`Crit DMG +${Math.round(s.critDmgAdd * 100)}%`);
  return parts.join(' · ') || 'ไม่มีค่าสถานะเพิ่มเติม';
}

interface GameModalsProps {
  activeTab: GameTab;
  onClose: () => void;
  onSwitchTab?: (tab: GameTab) => void;
  profile: PlayerProfile;
  currentMode: GameMode;
  currentRaidElement: ElementType;
  currentRaidWave: number;
  currentStoryChapter: number;
  currentStoryStage: number;
  onAutoEquipBestTeam: () => void;
  onAutoEquipBestGear: (heroId: string) => void;
  onToggleHeroInSquad: (heroId: string) => void;
  onRerollTrait: (heroId: string) => void;
  onUpgradeHeroStar: (heroId: string) => void;
  onSalvageHeroCopy: (heroId: string) => void;
  onLevelUpHero: (heroId: string) => void;
  onBreakthroughHero: (heroId: string) => void;
  onToggleAutoSalvage: () => void;
  onEquipGear: (gearUid: string, heroId: string) => void;
  onUnequipGear: (gearUid: string) => void;
  onEnhanceGear: (gearUid: string) => boolean;
  onLimitBreakGear: (gearUid: string) => void;
  onSummon: (count: 1 | 10, banner: 'limited' | 'standard') => SummonPullResult[] | null;
  onSwitchMode: (mode: Exclude<GameMode, 'ElementalRaid'>) => void;
  onStartStoryStage: (chapter: number, stage: number) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onResetSave: () => void;
  onClaimQuest: (category: QuestCategory, questId: string) => void;
  onRedeemCode: (rawCode: string) => RedeemCodeResult;
  onClaimLoginDay: () => LoginClaimResult | null;
  onClaimEventLelouch: () => { ok: boolean; isDuplicate: boolean };
  authSession: CloudPlayerSession | null;
  leaderboardEntries: LeaderboardEntry[];
  leaderboardLoading: boolean;
  leaderboardSource: 'cloud' | 'local';
  onRefreshLeaderboard: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeTab,
  onClose,
  onSwitchTab,
  profile,
  currentMode,
  currentRaidElement,
  currentRaidWave,
  currentStoryChapter,
  currentStoryStage,
  onAutoEquipBestTeam,
  onAutoEquipBestGear,
  onToggleHeroInSquad,
  onRerollTrait,
  onUpgradeHeroStar,
  onSalvageHeroCopy,
  onLevelUpHero,
  onBreakthroughHero,
  onToggleAutoSalvage,
  onEquipGear,
  onUnequipGear,
  onEnhanceGear,
  onLimitBreakGear,
  onSummon,
  onSwitchMode,
  onStartStoryStage,
  onStartElementalRaid,
  onResetSave,
  onClaimQuest,
  onRedeemCode,
  onClaimLoginDay,
  onClaimEventLelouch,
  authSession,
  leaderboardEntries,
  leaderboardLoading,
  leaderboardSource,
  onRefreshLeaderboard,
}) => {
  const [heroSubTab, setHeroSubTab] = useState<HeroSubTab>('roster');
  const [selectedTraitHeroId, setSelectedTraitHeroId] = useState<string>(
    () => profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'GoldenWarrior'
  );
  const [slotFilter, setSlotFilter] = useState<'All' | GearSlot | 'Items'>('All');
  const [selectedBagGearUid, setSelectedBagGearUid] = useState<string | null>(null);
  const [summonBanner, setSummonBanner] = useState<'limited' | 'standard'>('limited');
  const [pendingCutscenePulls, setPendingCutscenePulls] = useState<SummonPullResult[] | null>(null);
  const [lastPulls, setLastPulls] = useState<SummonPullResult[] | null>(null);
  const [shakingGearUid, setShakingGearUid] = useState<string | null>(null);
  const [enhanceFeedback, setEnhanceFeedback] = useState<{
    uid: string;
    ok: boolean;
    msg: string;
  } | null>(null);
  const [questTab, setQuestTab] = useState<QuestCategory>('daily');
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<RedeemCodeResult | null>(null);
  const [ssrCelebration, setSsrCelebration] = useState<{
    heroId: string;
    isDuplicate: boolean;
  } | null>(null);
  const [secretCelebration, setSecretCelebration] = useState<{
    isDuplicate: boolean;
  } | null>(null);
  const [bannerNowMs, setBannerNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (activeTab !== 'Summon') return;
    setBannerNowMs(Date.now());
    const id = window.setInterval(() => {
      setBannerNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  useEffect(() => {
    if (!profile.ownedHeroes[selectedTraitHeroId]) {
      const firstOwned = profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0];
      if (firstOwned) setSelectedTraitHeroId(firstOwned);
    }
  }, [profile.ownedHeroes, profile.equippedSquad, selectedTraitHeroId]);

  const handleCutsceneFinish = useCallback(() => {
    setLastPulls(pendingCutscenePulls);
    setPendingCutscenePulls(null);
  }, [pendingCutscenePulls]);

  const handleTriggerEnhance = useCallback(
    (gearUid: string) => {
      const ok = onEnhanceGear(gearUid);
      if (!ok) {
        setShakingGearUid(gearUid);
        setEnhanceFeedback({ uid: gearUid, ok: false, msg: 'ตีบวกพลาด! อุปกรณ์ไม่เสียหาย' });
        window.setTimeout(() => {
          setShakingGearUid((prev) => (prev === gearUid ? null : prev));
        }, 520);
      } else {
        setEnhanceFeedback({ uid: gearUid, ok: true, msg: 'เสริมพลังสำเร็จ!' });
      }
      window.setTimeout(() => {
        setEnhanceFeedback((prev) => (prev?.uid === gearUid ? null : prev));
      }, 1500);
    },
    [onEnhanceGear]
  );

  if (activeTab === 'Play' && !pendingCutscenePulls) return null;

  const totalSquadCP = profile.equippedSquad.reduce((sum, heroId) => {
    const owned = profile.ownedHeroes[heroId];
    return owned ? sum + calculateHeroStats(owned, profile.gearInventory).combatPower : sum;
  }, 0);

  const ownedHeroList = HERO_LIST.filter((h) => Boolean(profile.ownedHeroes[h.id])).sort((a, b) => {
    const cpA = calculateHeroStats(profile.ownedHeroes[a.id], profile.gearInventory).combatPower;
    const cpB = calculateHeroStats(profile.ownedHeroes[b.id], profile.gearInventory).combatPower;
    return cpB - cpA;
  });

  const readyToStarUpCount = ownedHeroList.reduce((acc, hero) => {
    const owned = profile.ownedHeroes[hero.id];
    const req = owned ? getStarUpgradeRequirement(owned.stars, hero.rarity) : null;
    if (req && (owned.shards ?? 0) >= req.shardsNeeded && profile.gold >= req.goldCost) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const handleSummonClick = (count: 1 | 10) => {
    const res = onSummon(count, summonBanner);
    if (res && res.length > 0) {
      setLastPulls(null);
      setPendingCutscenePulls(res);
    }
  };

  const selectedTraitOwned = profile.ownedHeroes[selectedTraitHeroId];
  const selectedTraitDef = HEROES[selectedTraitHeroId];
  const selectedTrait = selectedTraitOwned?.traitId ? TRAITS[selectedTraitOwned.traitId] : null;
  const selectedTraitStats = selectedTraitOwned
    ? calculateHeroStats(selectedTraitOwned, profile.gearInventory)
    : null;
  const selectedHeroGearSetStatus = selectedTraitOwned
    ? getHeroGearSetStatus(selectedTraitOwned.id, profile.gearInventory)
    : null;

  return (
    <>
      {pendingCutscenePulls && (
        <GachaCutscene pulls={pendingCutscenePulls} onComplete={handleCutsceneFinish} />
      )}

      {activeTab !== 'Play' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080F]/86 p-2 sm:p-3 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <ChamferedModalFrame
            key={activeTab}
            className="flex max-h-[85dvh] w-full max-w-5xl flex-col"
          >
            {/* Sleek Minimal Pixel Modal Header */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/90 px-3 py-2 sm:px-4 sm:py-2.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <PixelUiIcon
                  src={
                    activeTab === 'Heroes'
                      ? UI_ICON_URLS.heroes
                      : activeTab === 'Bag'
                        ? UI_ICON_URLS.bag
                        : activeTab === 'Summon'
                          ? UI_ICON_URLS.summon
                          : activeTab === 'Modes'
                            ? UI_ICON_URLS.stage
                            : activeTab === 'Quests'
                              ? UI_ICON_URLS.quest
                              : activeTab === 'Redeem'
                                ? UI_ICON_URLS.redeem
                                : activeTab === 'Login7'
                                  ? UI_ICON_URLS.login7
                                  : activeTab === 'Events'
                                    ? UI_ICON_URLS.event
                                    : UI_ICON_URLS.rank
                  }
                  alt={activeTab}
                  size={24}
                />
                <h2 className="gui-float-text font-display text-xs font-bold tracking-wide text-[#FFF2CC] sm:text-sm">
                  {activeTab === 'Heroes' && 'ทำเนียบฮีโร่ · นิสัย · อัปดาว'}
                  {activeTab === 'Bag' && 'กระเป๋าอุปกรณ์ & ไอเทม'}
                  {activeTab === 'Summon' && 'แท่นอัญเชิญจันทราทมิฬ'}
                  {activeTab === 'Modes' && 'เลือกโหมดด่าน & บอสเรด'}
                  {activeTab === 'Quests' && 'ภารกิจรายวัน & รายสัปดาห์'}
                  {activeTab === 'Redeem' && 'แลกรหัสรับของรางวัล'}
                  {activeTab === 'Login7' && 'รางวัลล็อกอิน 7 วัน'}
                  {activeTab === 'Leaderboard' && 'ลีดเดอร์บอร์ดจัดอันดับ Wave'}
                  {activeTab === 'Events' && 'อีเว้นท์พิเศษ: จักรพรรดิกบฏ'}
                </h2>
                {activeTab === 'Heroes' && (
                  <span className="font-mono text-[11px] text-[#E6C786] tabular-nums">
                    CP {totalSquadCP.toLocaleString()} · {Object.keys(profile.ownedHeroes).length}/{HERO_LIST.length}
                  </span>
                )}
                {activeTab === 'Bag' && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
                    <span>{profile.gearInventory.length} ชิ้น</span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={14} />
                      {profile.gems.toLocaleString()}
                    </span>
                  </span>
                )}
                {activeTab === 'Summon' && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-purple-200 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={14} />
                      {profile.gems.toLocaleString()}
                    </span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span>
                      UR {profile.urPityCount}/{UR_PITY_THRESHOLD}
                    </span>
                  </span>
                )}
                {activeTab === 'Modes' && (
                  <span className="font-mono text-[11px] text-[#E6C786] tabular-nums">
                    CP {totalSquadCP.toLocaleString()}
                  </span>
                )}
                {activeTab === 'Quests' && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                    <Clock className="h-3 w-3 text-[#E6C786]" />
                    รายวัน 00:00 · สัปดาห์ จันทร์ 00:00
                  </span>
                )}
                {activeTab === 'Redeem' && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-sky-200 tabular-nums">
                    <CurrencyKitIcon kind="gem" size={14} />
                    {profile.gems.toLocaleString()}
                    <span className="text-[#E6C786]/40">·</span>
                    <CurrencyKitIcon kind="gold" size={14} />
                    <span className="text-[#FFF2CC]">{profile.gold.toLocaleString()}</span>
                  </span>
                )}
                {activeTab === 'Login7' && (
                  <span className="font-mono text-[11px] text-[#E6C786] tabular-nums">
                    เช็คอินแล้ว {profile.loginDayCount}/7 วัน · รีเซ็ต 00:00 น.
                  </span>
                )}
                {activeTab === 'Leaderboard' && (
                  <span className="font-mono text-[11px] text-[#E6C786] tabular-nums">
                    Top 50 · สถิติของคุณ Wave {profile.highestWave}
                  </span>
                )}
                {activeTab === 'Events' && (
                  <span className="font-mono text-[11px] font-bold text-rose-300">
                    Event Exclusive · แจกฟรีระดับ SECRET
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playModalClose();
                  onClose();
                }}
                aria-label="ปิดหน้าต่าง"
                className="gui-float-btn flex items-center gap-1 border-none bg-transparent px-1.5 py-0.5 text-xs font-bold text-slate-300 shadow-none hover:text-amber-200"
              >
                <X className="h-4 w-4 text-amber-300" />
                <span className="gui-float-text">ปิด</span>
              </button>
            </div>

            {/* Compact Scrollable Modal Body */}
            <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3.5">
              {/* ================= HEROES TAB ================= */}
              {activeTab === 'Heroes' && (
                <div className="space-y-2.5">
                  {/* Slim Hairline Sub-Navigation & Auto-Equip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                    <div className="no-scrollbar flex items-center gap-3 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('roster');
                        }}
                        className={`gui-float-btn flex items-center gap-1 border-b-2 bg-transparent pb-1 text-[11px] font-bold whitespace-nowrap shadow-none ${
                          heroSubTab === 'roster'
                            ? 'border-amber-400 text-amber-200'
                            : 'border-transparent text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <LockOpen className="h-3 w-3" />
                        จัดทีม &amp; อัปเลเวล
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('gear');
                        }}
                        className={`gui-float-btn flex items-center gap-1 border-b-2 bg-transparent pb-1 text-[11px] font-bold whitespace-nowrap shadow-none ${
                          heroSubTab === 'gear'
                            ? 'border-amber-400 text-amber-200'
                            : 'border-transparent text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Sword className="h-3 w-3" />
                        อุปกรณ์ (Gear)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('traits');
                        }}
                        className={`gui-float-btn flex items-center gap-1 border-b-2 bg-transparent pb-1 text-[11px] font-bold whitespace-nowrap shadow-none ${
                          heroSubTab === 'traits'
                            ? 'border-amber-400 text-amber-200'
                            : 'border-transparent text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Dices className="h-3 w-3" />
                        นิสัย ({profile.traitTokens})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('stars');
                        }}
                        className={`gui-float-btn flex items-center gap-1 border-b-2 bg-transparent pb-1 text-[11px] font-bold whitespace-nowrap shadow-none ${
                          heroSubTab === 'stars'
                            ? 'border-amber-400 text-amber-200'
                            : 'border-transparent text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Star className="h-3 w-3 text-amber-300" />
                        อัปดาว{readyToStarUpCount > 0 ? ` (${readyToStarUpCount})` : ''}
                      </button>
                    </div>

                    <ChamferButton
                      variant="confirm"
                      shimmer
                      innerClassName="px-3 py-1 text-[11px]"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        onAutoEquipBestTeam();
                      }}
                    >
                      <Sparkles className="h-3 w-3 text-[#FFF2CC]" />
                      <span>จัดทีมดีสุด</span>
                    </ChamferButton>
                  </div>

                  {/* ---------- SUB-TAB 1: COMPACT MULTI-COLUMN HERO ROSTER ---------- */}
                  {heroSubTab === 'roster' && (
                    <div className="space-y-2.5">
                      {/* Slim Elemental Stones & Gold Bar */}
                      <div className="no-scrollbar flex items-center justify-between gap-2 overflow-x-auto rounded-lg border border-[#E6C786]/25 bg-[#0D1120] px-2.5 py-1.5 text-[11px]">
                        <span className="shrink-0 font-semibold text-[#E6C786]">หินธาตุ:</span>
                        <div className="flex items-center gap-2.5 font-mono tabular-nums">
                          {ALL_ELEMENTS.map((el) => (
                            <span
                              key={el}
                              className={`inline-flex items-center gap-1 ${ELEMENT_INFO[el].textClass} whitespace-nowrap`}
                            >
                              <GlowingElementOrb element={el} size={14} />
                              <strong>{profile.elementalStones[el] ?? 0}</strong>
                            </span>
                          ))}
                          <span className="text-[#E6C786]/35">|</span>
                          <span className="inline-flex items-center gap-1 text-[#FFF2CC] whitespace-nowrap">
                            <CurrencyKitIcon kind="gold" size={14} />
                            <strong>{profile.gold.toLocaleString()}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Compact 3 / 4 / 5 Column Hero Roster Grid */}
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                        {HERO_LIST.slice()
                          .sort((a, b) => {
                            const ownedA = profile.ownedHeroes[a.id] ? 1 : 0;
                            const ownedB = profile.ownedHeroes[b.id] ? 1 : 0;
                            if (ownedA !== ownedB) return ownedB - ownedA;
                            const cpA = profile.ownedHeroes[a.id]
                              ? calculateHeroStats(profile.ownedHeroes[a.id], profile.gearInventory)
                                  .combatPower
                              : a.baseATK * 3;
                            const cpB = profile.ownedHeroes[b.id]
                              ? calculateHeroStats(profile.ownedHeroes[b.id], profile.gearInventory)
                                  .combatPower
                              : b.baseATK * 3;
                            return cpB - cpA;
                          })
                          .map((hero, heroIdx) => {
                            const owned = profile.ownedHeroes[hero.id];
                            const inSquad = profile.equippedSquad.includes(hero.id);
                            const rarity = RARITY_INFO[hero.rarity];
                            const elem = ELEMENT_INFO[hero.element];
                            const stats = owned
                              ? calculateHeroStats(owned, profile.gearInventory)
                              : null;
                            const equippedCount = profile.gearInventory.filter(
                              (g) => g.equippedHeroId === hero.id
                            ).length;

                            const lvCost = owned ? getHeroLevelUpGoldCost(owned.level) : 0;
                            const btReq = owned
                              ? getBreakthroughRequirement(owned.levelCap, hero.element)
                              : null;
                            const isAtCap = owned ? owned.level >= owned.levelCap : false;
                            const ownedElemStones = profile.elementalStones[hero.element] ?? 0;
                            const canBreakthrough = Boolean(
                              btReq &&
                                isAtCap &&
                                profile.gold >= btReq.goldCost &&
                                ownedElemStones >= btReq.stonesCost
                            );
                            const starReq = owned
                              ? getStarUpgradeRequirement(owned.stars, hero.rarity)
                              : null;
                            const heroShards = owned?.shards ?? 0;
                            const canStarUp = Boolean(
                              starReq &&
                                heroShards >= starReq.shardsNeeded &&
                                profile.gold >= starReq.goldCost
                            );
                            const starCount = owned
                              ? Math.max(0, Math.min(MAX_HERO_STARS, owned.stars))
                              : 0;

                            return (
                              <div
                                key={hero.id}
                                style={{ '--stagger-i': Math.min(heroIdx, 8) } as React.CSSProperties}
                                className={`ui-card-stagger relative flex flex-col justify-between gap-1.5 rounded-xl border p-2 backdrop-blur-md transition-all ${
                                  inSquad
                                    ? hero.rarity === 'SECRET'
                                      ? 'border-rose-500 bg-gradient-to-b from-rose-950/85 via-purple-950/85 to-slate-950/95 shadow-[0_0_18px_rgba(244,63,94,0.38)]'
                                      : hero.rarity === 'UR'
                                        ? 'border-amber-400/70 bg-gradient-to-b from-purple-950/75 via-slate-900/90 to-slate-950/95 shadow-[0_0_14px_rgba(251,191,36,0.22)]'
                                        : 'border-amber-400/50 bg-slate-900/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                                    : owned
                                      ? hero.rarity === 'SECRET'
                                        ? 'border-rose-500/75 bg-gradient-to-b from-rose-950/55 via-purple-950/55 to-slate-950/90 hover:border-rose-400'
                                        : 'border-white/10 bg-slate-900/65 hover:border-amber-400/35'
                                      : 'border-white/5 bg-slate-950/70 opacity-55'
                                }`}
                              >
                                {/* Top: Sprite + Compact Identity */}
                                <div className="flex flex-col items-center text-center">
                                  <div className="flex w-full items-center justify-between gap-1">
                                    <RarityBadge rarity={hero.rarity} compact />
                                    {owned ? (
                                      <span className="font-mono text-[10px] font-bold text-slate-200 tabular-nums whitespace-nowrap">
                                        Lv.{owned.level}
                                      </span>
                                    ) : (
                                      <span className="font-mono text-[9px] text-slate-500">ล็อก</span>
                                    )}
                                  </div>

                                  <div className="my-1">
                                    <HeroPortraitFrame heroId={hero.id} size={44} showRarityTag={false} />
                                  </div>

                                  {/* Glowing Golden Stars (0★..5★) */}
                                  {owned && (
                                    <div
                                      className="mb-0.5 flex items-center justify-center gap-0.5 font-mono text-[10px] leading-none"
                                      title={`ระดับดาว ${starCount}/${MAX_HERO_STARS} (+${starCount * 15}% พลัง & อัลติ)`}
                                    >
                                      {Array.from({ length: MAX_HERO_STARS }).map((_, sIdx) => (
                                        <span
                                          key={sIdx}
                                          className={
                                            sIdx < starCount ? 'star-glow-gold' : 'text-slate-700'
                                          }
                                        >
                                          ★
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  <h3
                                    className={`w-full truncate font-display text-[11px] font-bold leading-tight ${rarity.textClass}`}
                                    title={hero.nameThai}
                                  >
                                    {hero.nameThai}
                                  </h3>

                                  {stats ? (
                                    <div className="mt-0.5 w-full space-y-0.5 font-mono text-[9px] tabular-nums">
                                      <div className="flex items-center justify-center gap-1.5 text-slate-200">
                                        <span className="text-rose-300">ATK {stats.atk}</span>
                                        <span className="text-slate-600">·</span>
                                        <span className="text-emerald-300">HP {stats.hp}</span>
                                      </div>
                                      <div className="truncate text-[9px] text-slate-400">
                                        CP {stats.combatPower.toLocaleString()} · เกียร์ {equippedCount}/3
                                      </div>
                                      <div className="truncate text-[9px] text-amber-200/85">
                                        ชิ้นส่วน {heroShards}
                                        {starReq ? `/${starReq.shardsNeeded}` : ' · MAX 5★'}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="mt-0.5 truncate text-[9px] text-slate-500">
                                      สุ่มจากแท่นอัญเชิญ
                                    </div>
                                  )}
                                </div>

                                {/* Compact Action Buttons */}
                                {owned && (
                                  <div className="space-y-1 border-t border-white/10 pt-1.5">
                                    {!isAtCap ? (
                                      <button
                                        type="button"
                                        disabled={profile.gold < lvCost}
                                        onClick={() => onLevelUpHero(hero.id)}
                                        className={`ui-spring-btn flex w-full items-center justify-center gap-1 rounded-lg border py-0.5 font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${
                                          profile.gold >= lvCost
                                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35'
                                            : 'cursor-not-allowed border-white/5 bg-slate-950/60 text-slate-500'
                                        }`}
                                      >
                                        <ArrowUpCircle className="h-3 w-3 shrink-0" />
                                        <span className="truncate">อัป +1 ({lvCost})</span>
                                      </button>
                                    ) : btReq ? (
                                      <button
                                        type="button"
                                        onClick={() => onBreakthroughHero(hero.id)}
                                        className={`ui-spring-btn flex w-full items-center justify-center gap-1 rounded-lg border py-0.5 font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${
                                          canBreakthrough
                                            ? 'border-amber-400 bg-amber-500/30 text-amber-100'
                                            : 'border-white/10 bg-slate-900 text-slate-300'
                                        }`}
                                        title={`ปลดลิมิต Lv.${btReq.toCap} (${btReq.goldCost} ทอง + ${ownedElemStones}/${btReq.stonesCost} หิน${elem.nameThai})`}
                                      >
                                        <LockOpen className="h-3 w-3 shrink-0" />
                                        <span className="truncate">ปลด Lv.{btReq.toCap}</span>
                                      </button>
                                    ) : (
                                      <div className="py-0.5 text-center font-mono text-[9px] font-bold text-amber-300">
                                        MAX Lv.80
                                      </div>
                                    )}

                                    {/* Inline Star-Up Button (อัปดาว) */}
                                    {starReq ? (
                                      <button
                                        type="button"
                                        onClick={() => onUpgradeHeroStar(hero.id)}
                                        title={`อัปดาว ★${starReq.nextStar} (ใช้ ${starReq.shardsNeeded} ชิ้นส่วน + ${starReq.goldCost.toLocaleString()} ทอง · เพิ่มพลังและอัลติ +15%)`}
                                        className={`ui-spring-btn flex w-full items-center justify-center gap-1 rounded-lg border py-0.5 font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${
                                          canStarUp
                                            ? 'border-amber-300/85 bg-gradient-to-r from-amber-600/70 to-yellow-500/55 text-amber-50 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                                            : 'border-white/10 bg-slate-950/70 text-slate-400 hover:border-amber-400/35 hover:text-amber-200'
                                        }`}
                                      >
                                        <Star className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                                        <span className="truncate">
                                          อัปดาว ★{starReq.nextStar} ({heroShards}/{starReq.shardsNeeded})
                                        </span>
                                      </button>
                                    ) : (
                                      <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 py-0.5 text-center font-mono text-[9px] font-bold text-amber-300">
                                        ★★★★★ MAX
                                      </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          soundFX.playUiClick();
                                          setSelectedTraitHeroId(hero.id);
                                          setHeroSubTab('gear');
                                        }}
                                        className="ui-spring-btn flex items-center justify-center gap-0.5 rounded-lg border border-sky-400/35 bg-sky-950/50 py-0.5 text-[10px] font-semibold text-sky-200 hover:border-sky-400"
                                        title="จัดการอุปกรณ์สวมใส่ 3 ช่อง"
                                      >
                                        <Sword className="h-2.5 w-2.5 shrink-0" />
                                        <span>เกียร์</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          soundFX.playUiClick();
                                          onToggleHeroInSquad(hero.id);
                                        }}
                                        className={`ui-spring-btn flex items-center justify-center gap-0.5 rounded-lg border py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                          inSquad
                                            ? 'border-emerald-400/65 bg-emerald-600/25 text-emerald-200 hover:border-rose-400 hover:bg-rose-600/35 hover:text-white'
                                            : 'border-white/15 bg-slate-800/80 text-slate-200 hover:border-emerald-400 hover:bg-emerald-600 hover:text-white'
                                        }`}
                                      >
                                        {inSquad ? (
                                          <>
                                            <Check className="h-2.5 w-2.5 shrink-0" />
                                            <span>ในทีม</span>
                                          </>
                                        ) : (
                                          <span>ลงทีม</span>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* ---------- SUB-TAB 2: COMPACT 3-SLOT HERO EQUIPMENT ---------- */}
                  {heroSubTab === 'gear' && (
                    <div className="space-y-2.5">
                      {/* Hero Selector Strip */}
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                        {ownedHeroList.map((hero) => {
                          const isSelected = hero.id === selectedTraitHeroId;
                          const setStat = getHeroGearSetStatus(hero.id, profile.gearInventory);
                          const eqCount = Object.keys(setStat.slotMap).length;
                          return (
                            <button
                              key={hero.id}
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setSelectedTraitHeroId(hero.id);
                              }}
                              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-left transition-colors ${
                                isSelected
                                  ? 'border-[#E6C786] bg-[#232A4B]'
                                  : 'border-slate-800 bg-[#181E34] hover:border-slate-600'
                              }`}
                            >
                              <HeroPortraitFrame heroId={hero.id} size={32} showRarityTag={false} />
                              <div>
                                <div
                                  className={`font-display text-[11px] font-bold whitespace-nowrap ${
                                    RARITY_INFO[hero.rarity].textClass
                                  }`}
                                >
                                  {hero.nameThai}
                                </div>
                                <div className="font-mono text-[10px] text-slate-300 tabular-nums whitespace-nowrap">
                                  เกียร์ {eqCount}/3
                                  {setStat.activeSet ? ' · เซ็ท 3/3' : ''}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {selectedTraitDef &&
                        selectedTraitOwned &&
                        selectedTraitStats &&
                        selectedHeroGearSetStatus && (
                          <>
                            {/* Compact Selected Hero Stat Summary & Auto-Equip Button */}
                            <div className="rounded-lg border border-[#E6C786]/65 bg-[#12172B] px-2.5 py-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <HeroPortraitFrame heroId={selectedTraitDef.id} size={42} showRarityTag={false} />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <h3
                                        className={`truncate font-display text-sm font-bold ${
                                          RARITY_INFO[selectedTraitDef.rarity].textClass
                                        }`}
                                      >
                                        {selectedTraitDef.nameThai}
                                      </h3>
                                      <span className="font-mono text-[11px] font-bold text-[#E6C786] tabular-nums">
                                        CP {selectedTraitStats.combatPower.toLocaleString()}
                                      </span>
                                    </div>
                                    <p className="truncate font-mono text-[10px] text-slate-300 tabular-nums">
                                      ATK {selectedTraitStats.atk} · HP {selectedTraitStats.hp} · DEF{' '}
                                      {selectedTraitStats.def} · Crit{' '}
                                      {(selectedTraitStats.critRate * 100).toFixed(1)}%
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-[#0A0E1C] px-2 py-0.5 font-mono text-[11px] text-sky-200 tabular-nums">
                                    <CurrencyKitIcon kind="gem" size={13} />
                                    {profile.gems.toLocaleString()}
                                  </span>
                                  <ChamferButton
                                    variant="confirm"
                                    shimmer
                                    innerClassName="px-2.5 py-1 text-[11px]"
                                    onClick={() => onAutoEquipBestGear(selectedTraitDef.id)}
                                  >
                                    <Sparkles className="h-3 w-3 text-[#FFF2CC]" />
                                    <span>สวมดีสุด</span>
                                  </ChamferButton>
                                </div>
                              </div>
                            </div>

                            {/* 3 Dedicated Equipment Slots: Weapon, Armor, Relic */}
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              {GEAR_SLOTS.map((slot) => {
                                const slotInfo = GEAR_SLOT_INFO[slot];
                                const gear = selectedHeroGearSetStatus.slotMap[slot] ?? null;
                                const tpl = gear ? GEAR_TEMPLATES[gear.templateId] : null;
                                const rarity = tpl ? GEAR_RARITY_INFO[tpl.rarity] : null;
                                const isAtMax = gear ? gear.level >= MAX_GEAR_LEVEL : false;
                                const needsLB = gear
                                  ? gear.level === GEAR_LIMIT_BREAK_LEVEL && !gear.limitBroken
                                  : false;
                                const enhanceCost = gear ? getGearEnhanceCostGems(gear) : 0;
                                const enhanceRate = gear ? getGearEnhanceSuccessRate(gear) : 0;
                                const dupesOwned = gear
                                  ? countGearDuplicates(gear, profile.gearInventory)
                                  : 0;
                                const dupesReq = tpl ? getGearLimitBreakReq(tpl.rarity) : 0;
                                const isShaking = gear && shakingGearUid === gear.uid;
                                const fb = gear && enhanceFeedback?.uid === gear.uid ? enhanceFeedback : null;

                                return (
                                  <div
                                    key={slot}
                                    className={`rounded-lg border bg-[#111629] ${
                                      tpl?.rarity === 'UR' || tpl?.rarity === 'SSR'
                                        ? 'border-[#E6C786]/75'
                                        : 'border-slate-800'
                                    } ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                                  >
                                    <div className="flex h-full flex-col justify-between gap-2 p-2">
                                      <div className="flex items-center justify-between border-b border-[#E6C786]/18 pb-1">
                                        <span className="font-display text-[11px] font-bold text-[#FFF2CC]">
                                          {slotInfo.nameThai}
                                        </span>
                                        <span className="font-mono text-[9px] text-slate-400">
                                          {slotInfo.focusThai}
                                        </span>
                                      </div>

                                      {gear && tpl && rarity ? (
                                        <>
                                          <div className="flex items-start gap-2">
                                            <ItemSheetIcon
                                              slice={tpl.iconSlice}
                                              iconUrl={tpl.iconUrl}
                                              rarity={tpl.rarity}
                                              size={42}
                                              alt={tpl.nameThai}
                                            />
                                            <div className="min-w-0 flex-1">
                                              <div className="flex items-center justify-between gap-1">
                                                <span
                                                  className={`truncate font-display text-xs font-bold ${rarity.textClass}`}
                                                >
                                                  {tpl.nameThai}
                                                </span>
                                                <span className="shrink-0 rounded border border-[#E6C786]/45 bg-[#090D18] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#FFF2CC] tabular-nums">
                                                  +{gear.level}
                                                </span>
                                              </div>
                                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                                <span className={`font-bold ${rarity.textClass}`}>
                                                  [{tpl.rarity}]
                                                </span>
                                                <span className="text-slate-300">
                                                  {GEAR_SETS[tpl.setId]?.nameThai}
                                                </span>
                                                {gear.limitBroken && (
                                                  <span className="font-bold text-emerald-300">
                                                    · ปลดลิมิตแล้ว
                                                  </span>
                                                )}
                                              </div>
                                              <p className="mt-1 font-mono text-[11px] text-amber-200 tabular-nums">
                                                {formatGearStatSummary(gear)}
                                              </p>
                                            </div>
                                          </div>

                                          {fb && (
                                            <div
                                              className={`rounded px-2 py-1 text-center font-mono text-[11px] font-bold ${
                                                fb.ok
                                                  ? 'bg-emerald-500/20 text-emerald-300'
                                                  : 'bg-rose-500/20 text-rose-300'
                                              }`}
                                            >
                                              {fb.msg}
                                            </div>
                                          )}

                                          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2">
                                            {needsLB ? (
                                              <ChamferButton
                                                variant="confirm"
                                                shimmer={dupesOwned >= dupesReq}
                                                disabled={dupesOwned < dupesReq}
                                                className="flex-1"
                                                innerClassName="w-full px-2.5 py-1.5 font-mono text-[11px] tabular-nums"
                                                onClick={() => onLimitBreakGear(gear.uid)}
                                              >
                                                <LockOpen className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                                <span>
                                                  ปลดลิมิต ({dupesOwned}/{dupesReq} ซ้ำ)
                                                </span>
                                              </ChamferButton>
                                            ) : (
                                              <ChamferButton
                                                variant="confirm"
                                                disabled={isAtMax || profile.gems < enhanceCost}
                                                className="flex-1"
                                                innerClassName="w-full px-2.5 py-1.5 font-mono text-[11px] tabular-nums"
                                                onClick={() => handleTriggerEnhance(gear.uid)}
                                              >
                                                <Gem className="h-3.5 w-3.5 text-sky-300" />
                                                <span>
                                                  {isAtMax
                                                    ? 'สูงสุด +10'
                                                    : `+${gear.level + 1} (${enhanceRate}% · ${enhanceCost} เพชร)`}
                                                </span>
                                              </ChamferButton>
                                            )}

                                            <button
                                              type="button"
                                              onClick={() => onUnequipGear(gear.uid)}
                                              className="ui-spring-btn rounded border border-slate-700 bg-[#0D111E] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-rose-400 hover:text-rose-200"
                                            >
                                              ถอด
                                            </button>
                                          </div>
                                        </>
                                      ) : (
                                        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-700/70 bg-[#0A0D18]/70 py-6 text-center">
                                          <span className="text-xs font-semibold text-slate-400">
                                            ยังไม่ได้สวมใส่{slotInfo.shortThai}
                                          </span>
                                          <span className="mt-0.5 text-[10px] text-slate-500">
                                            เลือกสวมใส่จากคลังด้านล่าง
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* 3-Piece Gear Set Bonus Card */}
                            <div
                              className={`rounded-xl border p-3.5 ${
                                selectedHeroGearSetStatus.activeSet
                                  ? 'border-[#E6C786] bg-gradient-to-r from-[#241D14]/90 via-[#171A2F] to-[#121628] shadow-[0_0_20px_rgba(230,199,134,0.22)]'
                                  : 'border-slate-800 bg-[#0F1322]'
                              }`}
                            >
                              {selectedHeroGearSetStatus.activeSet ? (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <Zap className="h-4 w-4 text-[#E6C786]" />
                                      <span className="font-display text-sm font-bold text-[#FFF2CC]">
                                        เอฟเฟกต์เซ็ท 3/3 ทำงาน: {selectedHeroGearSetStatus.activeSet.nameThai}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-xs text-amber-200">
                                      <strong>{selectedHeroGearSetStatus.activeSet.bonusDescThai}</strong>
                                      {' · '}
                                      {selectedHeroGearSetStatus.activeSet.passiveNameThai}:{' '}
                                      {selectedHeroGearSetStatus.activeSet.passiveDescThai}
                                    </p>
                                  </div>
                                  <span className="rounded border border-[#E6C786]/70 bg-[#E6C786]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FFF2CC]">
                                    ACTIVE 3/3
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-display text-xs font-bold text-slate-200">
                                      สวมใส่อุปกรณ์เซ็ทเดียวกันครบ 3 ชิ้น (อาวุธ + เกราะ + เครื่องประดับ) เพื่อเปิดใช้สกิลเซ็ทพิเศษ
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {GEAR_SET_LIST.map((setDef) => {
                                      const count = selectedHeroGearSetStatus.setCounts[setDef.id] ?? 0;
                                      const rInfo = GEAR_RARITY_INFO[setDef.rarity];
                                      return (
                                        <div
                                          key={setDef.id}
                                          className="rounded-lg border border-slate-800 bg-[#14192C] p-2 text-[11px]"
                                        >
                                          <div className="flex items-center justify-between gap-1 font-bold">
                                            <span className={rInfo.textClass}>
                                              [{setDef.rarity}] {setDef.nameThai}
                                            </span>
                                            <span className="font-mono text-slate-300 tabular-nums">
                                              {count}/3
                                            </span>
                                          </div>
                                          <div className="mt-0.5 text-amber-200/90">{setDef.bonusDescThai}</div>
                                          <div className="mt-0.5 text-slate-400">{setDef.passiveDescThai}</div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Compact Multi-Column Equippable Inventory Strip for Selected Hero */}
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <h4 className="font-display text-xs font-bold text-[#FFF2CC]">
                                  คลังอุปกรณ์ ({profile.gearInventory.length} ชิ้น)
                                </h4>
                                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-0.5">
                                  {(['All', 'Weapon', 'Armor', 'Relic'] as const).map((slot) => (
                                    <button
                                      key={slot}
                                      type="button"
                                      onClick={() => {
                                        soundFX.playUiClick();
                                        setSlotFilter(slot);
                                      }}
                                      className={`ui-spring-btn rounded px-2 py-1 text-xs font-semibold whitespace-nowrap ${
                                        slotFilter === slot
                                          ? 'ui-gold-bevel text-[#FFF2CC]'
                                          : 'text-slate-400 hover:text-slate-100'
                                      }`}
                                    >
                                      {slot === 'All' ? 'ทั้งหมด' : GEAR_SLOT_INFO[slot].shortThai}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
                                {profile.gearInventory
                                  .filter((g) => {
                                    const tpl = GEAR_TEMPLATES[g.templateId];
                                    return (
                                      tpl &&
                                      (slotFilter === 'All' ||
                                        slotFilter === 'Items' ||
                                        tpl.slot === slotFilter)
                                    );
                                  })
                                  .sort((a, b) => getGearScore(b) - getGearScore(a))
                                  .map((gear) => {
                                    const tpl = GEAR_TEMPLATES[gear.templateId];
                                    if (!tpl) return null;
                                    const rarity = GEAR_RARITY_INFO[tpl.rarity];
                                    const isEquippedByThisHero =
                                      gear.equippedHeroId === selectedTraitDef.id;
                                    const ownerName = gear.equippedHeroId
                                      ? HEROES[gear.equippedHeroId]?.nameThai
                                      : null;
                                    const isShaking = shakingGearUid === gear.uid;

                                    return (
                                      <div
                                        key={gear.uid}
                                        className={`relative flex flex-col items-center justify-between gap-1 rounded-lg border p-1.5 text-center ${
                                          isEquippedByThisHero
                                            ? 'border-[#E6C786] bg-[#1C2138] shadow-[0_0_10px_rgba(230,199,134,0.3)]'
                                            : `${rarity.borderClass} bg-[#111629]`
                                        } ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                                        title={`${tpl.nameThai} +${gear.level} · ${formatGearStatSummary(gear)}`}
                                      >
                                        <span className="pointer-events-none absolute top-1 left-1 font-mono text-[9px] font-bold text-slate-300">
                                          {tpl.rarity}
                                        </span>
                                        <span className="pointer-events-none absolute top-1 right-1 rounded bg-[#090D18]/90 px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                          +{gear.level}
                                        </span>

                                        <div className="mt-2.5 flex h-10 w-10 items-center justify-center">
                                          <ItemSheetIcon
                                            slice={tpl.iconSlice}
                                            iconUrl={tpl.iconUrl}
                                            rarity={tpl.rarity}
                                            size={40}
                                            alt={tpl.nameThai}
                                          />
                                        </div>

                                        <div
                                          className={`w-full truncate font-display text-[11px] font-bold leading-tight ${rarity.textClass}`}
                                        >
                                          {tpl.nameThai}
                                        </div>
                                        <div className="w-full truncate font-mono text-[9px] text-slate-300 tabular-nums">
                                          {ownerName ? `ใส่: ${ownerName}` : formatGearStatSummary(gear)}
                                        </div>

                                        {isEquippedByThisHero ? (
                                          <button
                                            type="button"
                                            onClick={() => onUnequipGear(gear.uid)}
                                            className="w-full rounded border border-slate-600 bg-slate-800 py-0.5 text-[10px] font-semibold text-slate-200 hover:border-rose-400 hover:text-rose-200"
                                          >
                                            ถอด
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onEquipGear(gear.uid, selectedTraitDef.id)
                                            }
                                            className="w-full rounded border border-[#E6C786]/65 bg-amber-600/30 py-0.5 text-[10px] font-bold text-[#FFF2CC] hover:bg-amber-600/45"
                                          >
                                            สวมใส่
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          </>
                        )}
                    </div>
                  )}

                  {/* ---------- SUB-TAB 2: COMPACT HERO TRAIT REROLL ---------- */}
                  {heroSubTab === 'traits' && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-500/40 bg-[#0F1322] px-3 py-2">
                        <div className="font-display text-xs font-bold text-white">
                          หินสุ่มนิสัยคงเหลือ:{' '}
                          <span className="font-mono text-amber-300 tabular-nums">
                            {profile.traitTokens.toLocaleString()} ชิ้น
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          ฟาร์มเพิ่มได้จากบอสเรดธาตุและคลื่นบอส
                        </p>
                      </div>

                      {/* Select Owned Hero Strip */}
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                        {ownedHeroList.map((hero) => {
                          const owned = profile.ownedHeroes[hero.id];
                          const hTrait = owned?.traitId ? TRAITS[owned.traitId] : null;
                          const isSelected = hero.id === selectedTraitHeroId;
                          return (
                            <button
                              key={hero.id}
                              type="button"
                              onClick={() => setSelectedTraitHeroId(hero.id)}
                              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-left transition-colors ${
                                isSelected
                                  ? 'border-amber-400 bg-[#232A4B]'
                                  : 'border-slate-800 bg-[#181E34] hover:border-slate-600'
                              }`}
                            >
                              <HeroPortraitFrame heroId={hero.id} size={32} showRarityTag={false} />
                              <div>
                                <div
                                  className={`font-display text-[11px] font-bold whitespace-nowrap ${
                                    RARITY_INFO[hero.rarity].textClass
                                  }`}
                                >
                                  {hero.nameThai}
                                </div>
                                <div
                                  className={`text-[10px] whitespace-nowrap ${
                                    hTrait
                                      ? TRAIT_RARITY_INFO[hTrait.rarity].textClass
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {hTrait ? hTrait.nameThai : 'ไม่มีนิสัย'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Compact Trait Reroll Panel */}
                      {selectedTraitDef && selectedTraitOwned && selectedTraitStats && (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                          <div className="flex flex-col items-center justify-between gap-2.5 rounded-xl border border-slate-700 bg-[#181E34] p-3 text-center sm:col-span-2">
                            <div className="flex items-center gap-2.5 text-left sm:flex-col sm:text-center">
                              <HeroPortraitFrame heroId={selectedTraitDef.id} size={56} />
                              <div>
                                <h3
                                  className={`font-display text-sm font-bold ${
                                    RARITY_INFO[selectedTraitDef.rarity].textClass
                                  }`}
                                >
                                  {selectedTraitDef.nameThai}
                                </h3>
                                <p className="font-mono text-[10px] text-slate-300 tabular-nums">
                                  ★{selectedTraitOwned.stars} · Lv.{selectedTraitOwned.level}/
                                  {selectedTraitOwned.levelCap} · CP{' '}
                                  {selectedTraitStats.combatPower.toLocaleString()}
                                </p>
                              </div>
                            </div>

                            <div
                              className={`w-full rounded-lg border bg-[#0F1322] p-2.5 ${
                                selectedTrait
                                  ? TRAIT_RARITY_INFO[selectedTrait.rarity].borderClass
                                  : 'border-slate-700'
                              }`}
                            >
                              <div className="text-[10px] font-semibold text-slate-400">
                                นิสัยปัจจุบัน (
                                {selectedTrait
                                  ? TRAIT_RARITY_INFO[selectedTrait.rarity].nameThai
                                  : '-'}
                                )
                              </div>
                              <div
                                className={`mt-0.5 font-display text-base font-bold ${
                                  selectedTrait
                                    ? TRAIT_RARITY_INFO[selectedTrait.rarity].textClass
                                    : 'text-slate-200'
                                }`}
                              >
                                {selectedTrait ? selectedTrait.nameThai : 'ยังไม่ได้สุ่ม'}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] font-semibold text-amber-200">
                                {selectedTrait ? selectedTrait.descThai : '-'}
                              </div>
                            </div>

                            <ChamferButton
                              variant="confirm"
                              shimmer={profile.traitTokens >= 1}
                              disabled={profile.traitTokens < 1}
                              className="w-full"
                              innerClassName="w-full py-1.5 text-xs"
                              onClick={() => onRerollTrait(selectedTraitDef.id)}
                            >
                              <Dices className="h-3.5 w-3.5 text-[#FFF2CC]" />
                              <span>สุ่มนิสัยใหม่ (1 หิน)</span>
                            </ChamferButton>
                          </div>

                          {/* Compact Trait Probability Reference Table */}
                          <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0F1322] p-2.5 sm:col-span-3">
                            <h4 className="font-display text-xs font-bold text-slate-100">
                              อัตราการออกและรายการนิสัย
                            </h4>
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {TRAIT_RARITY_ORDER.map((tier) => {
                                const tInfo = TRAIT_RARITY_INFO[tier];
                                const tierTraits = TRAIT_LIST.filter((t) => t.rarity === tier);
                                return (
                                  <div
                                    key={tier}
                                    className="rounded-lg border border-slate-800/90 bg-[#151B2F] p-2"
                                  >
                                    <div className="flex items-center justify-between text-[11px] font-bold">
                                      <span className={tInfo.textClass}>
                                        {tInfo.nameThai} ({tier})
                                      </span>
                                      <span className="font-mono text-slate-300 tabular-nums">
                                        {tInfo.ratePct}%
                                      </span>
                                    </div>
                                    <div className="mt-1 space-y-0.5">
                                      {tierTraits.map((tr) => (
                                        <div
                                          key={tr.id}
                                          className="flex items-center justify-between gap-1 text-[10px]"
                                        >
                                          <span className="truncate font-semibold text-slate-100">
                                            {tr.nameThai}
                                          </span>
                                          <span className="shrink-0 font-mono text-[10px] text-amber-300">
                                            {tr.descThai}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ---------- SUB-TAB 3: HERO STAR-UP PROGRESSION (0★ -> 5★) ---------- */}
                  {heroSubTab === 'stars' && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/20 bg-slate-900/75 px-3 py-2 backdrop-blur-sm">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-200">
                          <span className="inline-flex items-center gap-1 font-display font-bold text-amber-200">
                            <Star className="h-3.5 w-3.5 text-amber-400" />
                            อัปดาว 0★ → 5★
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-300">
                            เพิ่ม <strong className="text-emerald-300">+15% HP / ATK / DEF & สกิลไม้ตาย</strong> ต่อดาว · ตัวซ้ำแปลงเป็นชิ้นส่วน <strong className="text-amber-300">+10</strong> อัตโนมัติ
                          </span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                          <CurrencyKitIcon kind="gold" size={14} />
                          <span>{profile.gold.toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                        {ownedHeroList.map((hero) => {
                          const owned = profile.ownedHeroes[hero.id];
                          const rInfo = RARITY_INFO[hero.rarity];
                          const req = getStarUpgradeRequirement(owned.stars, hero.rarity);
                          const curShards = owned.shards ?? 0;
                          const canUpgrade = Boolean(
                            req &&
                              curShards >= req.shardsNeeded &&
                              profile.gold >= req.goldCost
                          );
                          const starCount = Math.max(0, Math.min(MAX_HERO_STARS, owned.stars));
                          const shardPct = req
                            ? Math.min(100, Math.round((curShards / Math.max(1, req.shardsNeeded)) * 100))
                            : 100;

                          return (
                            <div
                              key={hero.id}
                              className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 backdrop-blur-sm transition-all ${
                                canUpgrade
                                  ? 'border-amber-400/70 bg-gradient-to-b from-amber-950/35 to-slate-900/90 shadow-[0_0_16px_rgba(251,191,36,0.16)]'
                                  : 'border-white/10 bg-slate-900/75'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <HeroPortraitFrame heroId={hero.id} size={42} showRarityTag={false} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1">
                                    <RarityBadge rarity={hero.rarity} compact />
                                    <h3
                                      className={`truncate font-display text-xs font-bold ${rInfo.textClass}`}
                                    >
                                      {hero.nameThai}
                                    </h3>
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-0.5 font-mono text-xs leading-none">
                                    {Array.from({ length: MAX_HERO_STARS }).map((_, sIdx) => (
                                      <span
                                        key={sIdx}
                                        className={
                                          sIdx < starCount ? 'star-glow-gold' : 'text-slate-700'
                                        }
                                      >
                                        ★
                                      </span>
                                    ))}
                                  </div>
                                  <div className="mt-1 font-mono text-[10px] text-emerald-300 tabular-nums">
                                    โบนัสดาว: +{starCount * 15}%
                                    {req ? (
                                      <span className="text-amber-300"> → +{req.nextStar * 15}%</span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              {/* Shard Progress Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                                  <span className="text-slate-300">
                                    ชิ้นส่วน:{' '}
                                    <strong className={req && curShards >= req.shardsNeeded ? 'text-emerald-300' : 'text-sky-300'}>
                                      {curShards}
                                    </strong>
                                    {req ? `/${req.shardsNeeded}` : ' (MAX)'}
                                  </span>
                                  {req && (
                                    <span
                                      className={
                                        profile.gold >= req.goldCost ? 'text-amber-200' : 'text-rose-300'
                                      }
                                    >
                                      {req.goldCost.toLocaleString()} ทอง
                                    </span>
                                  )}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950">
                                  <div
                                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-all duration-200"
                                    style={{ width: `${shardPct}%` }}
                                  />
                                </div>
                              </div>

                              <div className="border-t border-white/10 pt-1.5">
                                {req ? (
                                  <button
                                    type="button"
                                    disabled={!canUpgrade}
                                    onClick={() => onUpgradeHeroStar(hero.id)}
                                    className={`ui-spring-btn flex w-full items-center justify-center gap-1 rounded-lg border py-1 font-display text-[11px] font-bold whitespace-nowrap ${
                                      canUpgrade
                                        ? 'border-amber-300/85 bg-gradient-to-r from-amber-600/80 to-yellow-500/65 text-amber-50 shadow-[0_0_12px_rgba(251,191,36,0.3)] hover:brightness-110'
                                        : 'cursor-not-allowed border-white/10 bg-slate-950/70 text-slate-500'
                                    }`}
                                  >
                                    <Star className="h-3 w-3 text-amber-300" />
                                    <span>อัปดาว ★{req.nextStar}</span>
                                  </button>
                                ) : (
                                  <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 py-1 text-center font-mono text-[10px] font-bold text-amber-300">
                                    ★★★★★ MAX STAR
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= BAG / COMPACT MULTI-COLUMN INVENTORY TAB ================= */}
              {activeTab === 'Bag' && (() => {
                const filteredBagGear = profile.gearInventory
                  .filter((g) => {
                    if (slotFilter === 'Items') return false;
                    const tpl = GEAR_TEMPLATES[g.templateId];
                    return tpl && (slotFilter === 'All' || tpl.slot === slotFilter);
                  })
                  .sort((a, b) => getGearScore(b) - getGearScore(a));

                const inspectedGear =
                  filteredBagGear.find((g) => g.uid === selectedBagGearUid) ??
                  filteredBagGear[0] ??
                  null;
                const inspectedTpl = inspectedGear
                  ? GEAR_TEMPLATES[inspectedGear.templateId]
                  : null;

                const bagMaterials: {
                  id: string;
                  nameThai: string;
                  qty: number;
                  rarity: 'R' | 'SR' | 'SSR' | 'UR';
                  subtitle: string;
                  iconUrl: string;
                }[] = [
                  {
                    id: 'mat_enhance',
                    nameThai: 'หินตีบวกพื้นฐาน',
                    qty: profile.enhancementStones ?? 0,
                    rarity: 'R',
                    subtitle: 'ฟาร์มจากด่านเนื้อเรื่อง',
                    iconUrl: ITEM_ICON_URLS.enhanceStone,
                  },
                  {
                    id: 'mat_trait',
                    nameThai: 'หินสุ่มนิสัย',
                    qty: profile.traitTokens,
                    rarity: 'UR',
                    subtitle: 'ใช้สุ่มนิสัยฮีโร่',
                    iconUrl: ITEM_ICON_URLS.traitToken,
                  },
                  {
                    id: 'mat_star',
                    nameThai: 'เศษดาว',
                    qty: profile.starFragments,
                    rarity: 'SSR',
                    subtitle: 'ใช้อัปดาว 1★–6★',
                    iconUrl: ITEM_ICON_URLS.starFragment,
                  },
                  {
                    id: 'mat_soul',
                    nameThai: 'เศษวิญญาณ',
                    qty: profile.soulShards,
                    rarity: 'SSR',
                    subtitle: 'ได้จากการย่อยตัวซ้ำ',
                    iconUrl: ITEM_ICON_URLS.soulShard,
                  },
                  ...ALL_ELEMENTS.map((el) => ({
                    id: `mat_stone_${el}`,
                    nameThai: ELEMENT_INFO[el].stoneNameThai,
                    qty: profile.elementalStones[el] ?? 0,
                    rarity: 'SR' as const,
                    subtitle: `ปลดลิมิตธาตุ${ELEMENT_INFO[el].nameThai}`,
                    iconUrl: ITEM_ICON_URLS[el],
                  })),
                ];

                return (
                  <div className="space-y-2.5">
                    {/* Single Slim Horizontal Category Filter Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-0.5">
                        {(
                          [
                            { id: 'All', label: 'ทั้งหมด' },
                            { id: 'Weapon', label: 'อาวุธ' },
                            { id: 'Armor', label: 'ชุดเกราะ' },
                            { id: 'Relic', label: 'เครื่องประดับ' },
                            { id: 'Items', label: 'ไอเทม' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setSlotFilter(tab.id);
                            }}
                            className={`ui-spring-btn rounded px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                              slotFilter === tab.id
                                ? 'ui-gold-bevel text-[#FFF2CC]'
                                : 'text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <span className="hidden text-[11px] text-slate-400 sm:inline">
                        แตะไอเทมเพื่อดูรายละเอียด · ตีบวก +0→+10 ด้วยเพชร
                      </span>
                    </div>

                    {/* Compact Selected Item Detail & Quick Action Bar (Gear only) */}
                    {slotFilter !== 'Items' && inspectedGear && inspectedTpl && (() => {
                      const rInfo = GEAR_RARITY_INFO[inspectedTpl.rarity];
                      const setDef = GEAR_SETS[inspectedTpl.setId];
                      const costGems = getGearEnhanceCostGems(inspectedGear);
                      const rate = getGearEnhanceSuccessRate(inspectedGear);
                      const isAtMax = inspectedGear.level >= MAX_GEAR_LEVEL;
                      const needsLB =
                        inspectedGear.level === GEAR_LIMIT_BREAK_LEVEL &&
                        !inspectedGear.limitBroken;
                      const dupesOwned = countGearDuplicates(inspectedGear, profile.gearInventory);
                      const dupesReq = getGearLimitBreakReq(inspectedTpl.rarity);
                      const canAffordGems = profile.gems >= costGems && !isAtMax && !needsLB;
                      const ownerName = inspectedGear.equippedHeroId
                        ? HEROES[inspectedGear.equippedHeroId]?.nameThai
                        : null;
                      const fb =
                        enhanceFeedback?.uid === inspectedGear.uid ? enhanceFeedback : null;
                      const targetHeroId =
                        selectedTraitHeroId && profile.ownedHeroes[selectedTraitHeroId]
                          ? selectedTraitHeroId
                          : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0];

                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6C786]/45 bg-[#12172B] px-2.5 py-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <ItemSheetIcon
                              slice={inspectedTpl.iconSlice}
                              iconUrl={inspectedTpl.iconUrl}
                              rarity={inspectedTpl.rarity}
                              size={40}
                              alt={inspectedTpl.nameThai}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`truncate font-display text-xs font-bold ${rInfo.textClass}`}
                                >
                                  {inspectedTpl.nameThai}
                                </span>
                                <span className="rounded border border-[#E6C786]/40 bg-[#090D18] px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                  +{inspectedGear.level}
                                  {inspectedGear.limitBroken ? ' LB' : ''}
                                </span>
                                {ownerName && (
                                  <span className="truncate text-[10px] text-emerald-300">
                                    ({ownerName})
                                  </span>
                                )}
                              </div>
                              <div className="truncate font-mono text-[10px] text-amber-200 tabular-nums">
                                {formatGearStatSummary(inspectedGear)}
                                {setDef ? ` · ${setDef.nameThai}` : ''}
                              </div>
                              {fb && (
                                <div
                                  className={`font-mono text-[10px] font-bold ${
                                    fb.ok ? 'text-emerald-300' : 'text-rose-300'
                                  }`}
                                >
                                  {fb.msg}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {targetHeroId && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (inspectedGear.equippedHeroId === targetHeroId) {
                                    onUnequipGear(inspectedGear.uid);
                                  } else {
                                    onEquipGear(inspectedGear.uid, targetHeroId);
                                  }
                                }}
                                className="rounded border border-sky-400/50 bg-sky-950/60 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-900/70"
                              >
                                {inspectedGear.equippedHeroId === targetHeroId
                                  ? 'ถอดออก'
                                  : `สวมให้ ${HEROES[targetHeroId]?.nameThai.slice(0, 8) ?? 'ทีม'}`}
                              </button>
                            )}
                            {needsLB ? (
                              <button
                                type="button"
                                disabled={dupesOwned < dupesReq}
                                onClick={() => onLimitBreakGear(inspectedGear.uid)}
                                className={`rounded border px-2 py-1 font-mono text-[10px] font-bold tabular-nums ${
                                  dupesOwned >= dupesReq
                                    ? 'border-amber-400 bg-amber-600/35 text-[#FFF2CC]'
                                    : 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500'
                                }`}
                              >
                                ปลดลิมิต ({dupesOwned}/{dupesReq})
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAffordGems}
                                onClick={() => handleTriggerEnhance(inspectedGear.uid)}
                                className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] font-bold tabular-nums ${
                                  canAffordGems
                                    ? 'border-[#E6C786]/70 bg-amber-600/30 text-[#FFF2CC] hover:bg-amber-600/45'
                                    : 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500'
                                }`}
                              >
                                <CurrencyKitIcon kind="gem" size={12} />
                                {isAtMax
                                  ? 'MAX +10'
                                  : `+${inspectedGear.level + 1} (${rate}% · ${costGems})`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Dense Multi-Column Inventory Grid (4 / 5 / 6 Columns) */}
                    {slotFilter === 'Items' ? (
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
                        {bagMaterials.map((mat) => {
                          const rInfo = GEAR_RARITY_INFO[mat.rarity];
                          return (
                            <div
                              key={mat.id}
                              className={`relative flex flex-col items-center justify-between gap-1 rounded-lg border bg-[#111629] p-1.5 text-center ${rInfo.borderClass}`}
                            >
                              <span className="pointer-events-none absolute top-1 right-1 rounded bg-[#090D18]/90 px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                x{mat.qty.toLocaleString()}
                              </span>
                              <div className="mt-2.5 flex h-10 w-10 items-center justify-center">
                                <ItemSheetIcon
                                  iconUrl={mat.iconUrl}
                                  rarity={mat.rarity}
                                  size={40}
                                  alt={mat.nameThai}
                                />
                              </div>
                              <div className={`w-full truncate text-[11px] font-bold ${rInfo.textClass}`}>
                                {mat.nameThai}
                              </div>
                              <div className="w-full truncate text-[9px] text-slate-400">
                                {mat.subtitle}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.playUiClick();
                                  setHeroSubTab(
                                    mat.id === 'mat_trait'
                                      ? 'traits'
                                      : mat.id === 'mat_star' || mat.id === 'mat_soul'
                                        ? 'stars'
                                        : mat.id === 'mat_enhance'
                                          ? 'gear'
                                          : 'roster'
                                  );
                                  onSwitchTab?.('Heroes');
                                }}
                                className="w-full rounded border border-[#E6C786]/45 bg-[#1B223C] py-0.5 text-[10px] font-semibold text-[#FFF2CC] hover:border-[#E6C786]"
                              >
                                ใช้
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : filteredBagGear.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E6C786]/30 bg-[#0F1426]/80 px-4 py-8 text-center">
                        <Sword className="h-7 w-7 text-slate-500" />
                        <div className="mt-2 font-display text-xs font-bold text-[#FFF2CC]">
                          ยังไม่มีอุปกรณ์ในหมวดนี้
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          ไต่หอคอยไร้สิ้นสุด (Infinite Tower) เพื่อดรอปอุปกรณ์ N–UR และเพิ่มพลังรบให้ทีม!
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
                        {filteredBagGear.map((gear) => {
                          const tpl = GEAR_TEMPLATES[gear.templateId];
                          if (!tpl) return null;
                          const rarity = GEAR_RARITY_INFO[tpl.rarity];
                          const isSelected = inspectedGear?.uid === gear.uid;
                          const isAtMax = gear.level >= MAX_GEAR_LEVEL;
                          const needsLB =
                            gear.level === GEAR_LIMIT_BREAK_LEVEL && !gear.limitBroken;
                          const ownerName = gear.equippedHeroId
                            ? HEROES[gear.equippedHeroId]?.nameThai
                            : null;
                          const isShaking = shakingGearUid === gear.uid;
                          const targetHeroId =
                            selectedTraitHeroId && profile.ownedHeroes[selectedTraitHeroId]
                              ? selectedTraitHeroId
                              : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0];

                          const rarityGlow =
                            tpl.rarity === 'UR'
                              ? 'shadow-[0_0_10px_rgba(244,114,182,0.35)]'
                              : tpl.rarity === 'SSR'
                                ? 'shadow-[0_0_9px_rgba(251,191,36,0.3)]'
                                : tpl.rarity === 'SR'
                                  ? 'shadow-[0_0_7px_rgba(192,132,252,0.22)]'
                                  : '';

                          return (
                            <div
                              key={gear.uid}
                              onClick={() => setSelectedBagGearUid(gear.uid)}
                              className={`relative flex cursor-pointer flex-col items-center justify-between gap-1 rounded-lg border p-1.5 text-center transition-all ${
                                isSelected
                                  ? 'border-[#FFF2CC] bg-[#1D2442] ring-1 ring-[#E6C786]/70'
                                  : `${rarity.borderClass} bg-[#111629] hover:bg-[#171E36]`
                              } ${rarityGlow} ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                              title={`${tpl.nameThai} +${gear.level} · ${formatGearStatSummary(gear)}`}
                            >
                              {/* Rarity tag & Level badge */}
                              <span
                                className={`pointer-events-none absolute top-1 left-1 font-mono text-[9px] font-black leading-none ${rarity.textClass}`}
                              >
                                {tpl.rarity}
                              </span>
                              <span className="pointer-events-none absolute top-0.5 right-1 rounded bg-[#090D18]/90 px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                +{gear.level}
                                {gear.limitBroken ? '★' : ''}
                              </span>

                              {/* Compact 40x40 Item Sprite */}
                              <div className="mt-2.5 flex h-10 w-10 items-center justify-center">
                                <ItemSheetIcon
                                  slice={tpl.iconSlice}
                                  iconUrl={tpl.iconUrl}
                                  rarity={tpl.rarity}
                                  size={40}
                                  alt={tpl.nameThai}
                                />
                              </div>

                              {/* 1-Line Truncated Name */}
                              <div
                                className={`w-full truncate font-display text-[11px] font-bold leading-tight ${rarity.textClass}`}
                              >
                                {tpl.nameThai}
                              </div>

                              {/* Equipped / Slot indicator */}
                              <div className="w-full truncate text-[9px] text-slate-400">
                                {ownerName ? (
                                  <span className="text-emerald-300">{ownerName}</span>
                                ) : (
                                  GEAR_SLOT_INFO[tpl.slot].shortThai
                                )}
                              </div>

                              {/* Slim Action Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBagGearUid(gear.uid);
                                  if (needsLB) {
                                    onLimitBreakGear(gear.uid);
                                  } else if (gear.equippedHeroId) {
                                    if (!isAtMax) handleTriggerEnhance(gear.uid);
                                    else onUnequipGear(gear.uid);
                                  } else if (targetHeroId) {
                                    onEquipGear(gear.uid, targetHeroId);
                                  }
                                }}
                                className={`w-full rounded border py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                  needsLB
                                    ? 'border-amber-400/70 bg-amber-600/35 text-amber-100'
                                    : gear.equippedHeroId
                                      ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                                      : 'border-[#E6C786]/60 bg-amber-600/25 text-[#FFF2CC] hover:bg-amber-600/40'
                                }`}
                              >
                                {needsLB
                                  ? 'ปลดลิมิต'
                                  : gear.equippedHeroId
                                    ? isAtMax
                                      ? 'สวมอยู่'
                                      : 'ตีบวก'
                                    : 'สวมใส่'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ================= SUMMON / DUAL GACHA BANNERS (NORMAL + HOURLY UR RATE-UP) ================= */}
              {activeTab === 'Summon' && (() => {
                const { hero: featuredUr, remainingSec, allUrHeroes } =
                  getFeaturedRateUpUrHero(bannerNowMs);
                const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
                const secs = String(remainingSec % 60).padStart(2, '0');
                const featuredElem = ELEMENT_INFO[featuredUr.element];
                const nextUrIdx =
                  (allUrHeroes.findIndex((h) => h.id === featuredUr.id) + 1) %
                  Math.max(1, allUrHeroes.length);
                const nextUrHero = allUrHeroes[nextUrIdx];
                const stdRates = GACHA_BANNER_RATES.standard;
                const limRates = GACHA_BANNER_RATES.limited;

                return (
                <div className="space-y-2.5">
                  {/* Dual Banner Tabs: Normal Banner vs Limited Hourly UR Rate-Up */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSummonBanner('standard');
                      }}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-left transition-all ${
                        summonBanner === 'standard'
                          ? 'border-amber-400 bg-gradient-to-r from-[#222848] to-[#171C36] text-white shadow-[0_0_12px_rgba(245,158,11,0.28)]'
                          : 'border-slate-800 bg-[#12172A] text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs font-bold">
                          ตู้ปกติ (Normal Banner)
                        </div>
                        <div className="truncate font-mono text-[10px] text-slate-300/85">
                          R {stdRates.R}% · SR {stdRates.SR}% · SSR {stdRates.SSR}% · UR {stdRates.UR}%
                        </div>
                      </div>
                      <RarityBadge rarity="SSR" compact />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSummonBanner('limited');
                      }}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-left transition-all ${
                        summonBanner === 'limited'
                          ? 'border-fuchsia-400 bg-gradient-to-r from-[#341242] via-[#24163F] to-[#1A1A36] text-white shadow-[0_0_16px_rgba(244,63,94,0.34)]'
                          : 'border-slate-800 bg-[#12172A] text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs font-bold text-fuchsia-100">
                          ตู้อัปเรท UR ลิมิเต็ด (รีทุก 1 ชม.)
                        </div>
                        <div className="flex items-center gap-1 truncate font-mono text-[10px] text-rose-200/90 tabular-nums">
                          <Clock className="h-3 w-3 shrink-0 text-amber-300" />
                          <span>เปลี่ยนตัวใน {mins}:{secs}</span>
                        </div>
                      </div>
                      <RarityBadge rarity="UR" compact />
                    </button>
                  </div>

                  {/* Active Banner Showcase */}
                  {summonBanner === 'limited' ? (
                    <div className="relative overflow-hidden rounded-xl border-2 border-fuchsia-400/75 bg-[#0D1020]">
                      <img
                        src={GACHA_ALTAR_BG}
                        alt="ตู้อัปเรท UR ลิมิเต็ด"
                        referrerPolicy="no-referrer"
                        className="pixelated absolute inset-0 h-full w-full object-cover opacity-55"
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: `linear-gradient(95deg, rgba(11,14,23,0.92) 0%, rgba(22,12,38,0.78) 48%, ${featuredUr.accentHex}33 100%)`,
                        }}
                      />

                      <div className="relative z-10 grid grid-cols-1 items-center gap-2.5 p-2.5 sm:grid-cols-12 sm:p-3">
                        {/* Animated Featured UR Hero Sprite Showcase */}
                        <div className="flex items-center gap-3 sm:col-span-7">
                          <div
                            className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border-2 bg-[#0A0D1A]/85 sm:h-28 sm:w-28"
                            style={{
                              borderColor: featuredUr.accentHex,
                              boxShadow: `0 0 22px ${featuredUr.accentHex}66`,
                            }}
                          >
                            <PixelHeroSprite
                              heroId={featuredUr.id}
                              size={88}
                              facing="right"
                              animated
                            />
                            <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-white shadow whitespace-nowrap">
                              RATE-UP 75%
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <RarityBadge rarity="UR" compact />
                              <GlowingElementOrb element={featuredUr.element} size={16} />
                              <span className={`font-mono text-[10px] font-bold ${featuredElem.textClass}`}>
                                ธาตุ{featuredElem.nameThai}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded border border-amber-400/60 bg-amber-950/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                <Clock className="h-3 w-3 text-amber-300" />
                                เปลี่ยนตัวใน {mins}:{secs}
                              </span>
                            </div>

                            <h3 className="truncate font-display text-base font-bold text-white drop-shadow sm:text-lg">
                              {featuredUr.nameThai}
                            </h3>
                            <div className="truncate text-[10px] font-semibold text-fuchsia-200">
                              {featuredUr.titleThai}
                            </div>

                            {/* Ultimate Skill Preview */}
                            <div className="rounded-lg border border-fuchsia-400/35 bg-[#0A0E1B]/80 px-2 py-1">
                              <div className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
                                <Sparkles className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  อัลติเมท: {featuredUr.ultimateNameThai}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-slate-300">
                                {featuredUr.ultimateDescThai}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Right: Boosted UR Rate Breakdown & Pity Gauges */}
                        <div className="space-y-1.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B]/80 p-2 sm:col-span-5">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-fuchsia-300">UR 3.5% (อัปเรท 75%)</span>
                            <span className="text-slate-300">UR อื่น 25%</span>
                          </div>
                          <div className="font-mono text-[9.5px] text-slate-300 tabular-nums">
                            R {limRates.R}% · SR {limRates.SR}% · SSR {limRates.SSR}% · UR {limRates.UR}%
                          </div>

                          <div>
                            <div className="flex justify-between font-mono text-[10px] font-bold text-rose-300 tabular-nums">
                              <span>UR Pity (การันตี UR)</span>
                              <span>
                                {profile.urPityCount}/{UR_PITY_THRESHOLD}
                              </span>
                            </div>
                            <div className="mt-0.5 h-2 overflow-hidden rounded-xs border border-rose-500/50 bg-slate-950/90">
                              <div
                                className="h-full bg-gradient-to-r from-rose-500 via-fuchsia-400 to-purple-400"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (profile.urPityCount / UR_PITY_THRESHOLD) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between font-mono text-[10px] text-amber-200 tabular-nums">
                              <span>SSR Pity</span>
                              <span>
                                {profile.pityCount}/{SSR_PITY_THRESHOLD}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-950/90">
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (profile.pityCount / SSR_PITY_THRESHOLD) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          {nextUrHero && (
                            <div className="truncate border-t border-slate-800 pt-1 text-[9.5px] text-slate-400">
                              ชั่วโมงถัดไป:{' '}
                              <strong className="text-fuchsia-200">{nextUrHero.nameThai}</strong>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative overflow-hidden rounded-xl border-2 border-amber-400/60 bg-[#0D1020]">
                      <img
                        src={GACHA_ALTAR_BG}
                        alt="ตู้ปกติ"
                        referrerPolicy="no-referrer"
                        className="pixelated h-28 w-full object-cover opacity-70 sm:h-32"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-[#0B0E17]/70 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-2.5 sm:p-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <RarityBadge rarity="SSR" compact />
                            <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                              NORMAL BANNER · ALL {HERO_LIST.length} HEROES
                            </span>
                          </div>
                          <h3 className="mt-0.5 truncate font-display text-base font-bold text-white sm:text-lg">
                            ตู้ปกติ: อัญเชิญรวมฮีโร่อนิเมะครบ {HERO_LIST.length} ตัว
                          </h3>
                          <p className="font-mono text-[10px] text-slate-200 sm:text-xs">
                            R {stdRates.R}% · SR {stdRates.SR}% · SSR {stdRates.SSR}% · UR {stdRates.UR}% · การันตี UR ครบ 150
                          </p>
                        </div>

                        <div className="w-44 space-y-1 sm:w-56">
                          <div>
                            <div className="flex justify-between font-mono text-[10px] font-bold text-rose-300 tabular-nums">
                              <span>UR Pity</span>
                              <span>
                                {profile.urPityCount}/{UR_PITY_THRESHOLD}
                              </span>
                            </div>
                            <div className="mt-0.5 h-2 overflow-hidden rounded-xs border border-rose-500/50 bg-slate-950/90">
                              <div
                                className="h-full bg-gradient-to-r from-rose-500 via-fuchsia-400 to-purple-400"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (profile.urPityCount / UR_PITY_THRESHOLD) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between font-mono text-[10px] text-amber-200 tabular-nums">
                              <span>SSR Pity</span>
                              <span>
                                {profile.pityCount}/{SSR_PITY_THRESHOLD}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-950/90">
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (profile.pityCount / SSR_PITY_THRESHOLD) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Rotating UR Pool Strip */}
                  <div className="rounded-lg border border-fuchsia-500/35 bg-[#121327] p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate font-display text-[11px] font-bold text-fuchsia-200">
                        {summonBanner === 'limited'
                          ? `ตารางหมุนเวียน UR ทุก 1 ชั่วโมง (${allUrHeroes.length} ตัว — ตัวเด่นโอกาสออก 75% เมื่อได้ UR)`
                          : `รวมพลฮีโร่ UR ในตู้ปกติ (${allUrHeroes.length} ตัว — อัลติเมท 5.5x AoE)`}
                      </span>
                      <RarityBadge rarity="UR" compact />
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                      {allUrHeroes.map((urHero) => {
                        const isFeaturedNow =
                          summonBanner === 'limited' && urHero.id === featuredUr.id;
                        return (
                          <div
                            key={urHero.id}
                            className={`relative flex items-center gap-1.5 rounded border p-1 transition-all ${
                              isFeaturedNow
                                ? 'border-amber-300 bg-gradient-to-br from-[#3B1339] to-[#1D163A] shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                                : 'border-fuchsia-500/35 bg-[#1B1733] opacity-85'
                            }`}
                          >
                            {isFeaturedNow && (
                              <span className="pointer-events-none absolute -top-1.5 -left-1 z-20 rounded-xs bg-gradient-to-r from-rose-500 to-amber-500 px-1 py-[1px] font-mono text-[8px] font-black text-white">
                                UP 75%
                              </span>
                            )}
                            <HeroPortraitFrame heroId={urHero.id} size={32} showRarityTag={false} />
                            <div className="min-w-0">
                              <div className="truncate font-display text-[10px] font-bold text-fuchsia-100">
                                {urHero.nameThai}
                              </div>
                              <div className="truncate text-[9px] text-rose-300">
                                {urHero.ultimateNameThai}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Auto-Salvage & Summon CTA Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0F1322] px-3 py-1.5">
                    <div className="font-mono text-[11px] text-slate-300 tabular-nums">
                      เศษดาว <strong className="text-amber-300">{profile.starFragments.toLocaleString()}</strong>
                      <span className="mx-1.5 text-slate-600">·</span>
                      เศษวิญญาณ{' '}
                      <strong className="text-purple-300">{profile.soulShards.toLocaleString()}</strong>
                      <span className="mx-1.5 text-slate-600">·</span>
                      สุ่ม <strong className="text-slate-100">{profile.totalPulls}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleAutoSalvage}
                      className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        profile.settings.autoSalvageRSR
                          ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200'
                          : 'border-slate-700 bg-[#181E34] text-slate-300'
                      }`}
                    >
                      <Recycle className="h-3 w-3" />
                      ย่อยซ้ำ R/SR: {profile.settings.autoSalvageRSR ? 'เปิด' : 'ปิด'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <ChamferButton
                      variant="cancel"
                      disabled={profile.gems < 100}
                      className="w-full"
                      innerClassName="w-full justify-between px-3 py-2 text-left"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        handleSummonClick(1);
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <SummonTicketIcon size={24} />
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                            อัญเชิญ 1 ครั้ง
                          </div>
                          <div className="truncate text-[10px] font-normal text-slate-300">
                            สุ่ม 1 ตัวพร้อมคัตซีน
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-[#E6C786] tabular-nums">
                        <CurrencyKitIcon kind="gem" size={14} />
                        100
                      </span>
                    </ChamferButton>

                    <ChamferButton
                      variant="confirm"
                      shimmer={profile.gems >= 900}
                      disabled={profile.gems < 900}
                      className="w-full"
                      innerClassName="w-full justify-between px-3 py-2 text-left"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        handleSummonClick(10);
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <SummonTicketIcon size={24} />
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                            อัญเชิญ 10 ครั้ง (-10%)
                          </div>
                          <div className="truncate text-[10px] font-normal text-amber-100/90">
                            การันตี SR+ อย่างน้อย 1 ตัว
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-[#FFF2CC] tabular-nums">
                        <CurrencyKitIcon kind="gem" size={14} />
                        900
                      </span>
                    </ChamferButton>
                  </div>

                  {lastPulls && lastPulls.length > 0 && (
                    <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-xs font-semibold text-slate-200">
                          ผลการอัญเชิญล่าสุด ({lastPulls.length} ตัว)
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setPendingCutscenePulls(lastPulls);
                          }}
                          className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-display text-[10px] font-bold text-amber-200 hover:bg-amber-500/25"
                        >
                          เล่นอนิเมชั่นซ้ำ
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {lastPulls.map((item, idx) => {
                          const rInfo = RARITY_INFO[item.rarity];
                          return (
                            <div
                              key={`${item.heroId}-${idx}`}
                              className={`flex flex-col items-center rounded-xl border bg-slate-900/80 p-1.5 text-center ${rInfo.borderClass}`}
                            >
                              <HeroPortraitFrame heroId={item.heroId} size={38} showRarityTag={false} />
                              <div className="mt-1">
                                <RarityBadge rarity={item.rarity} compact />
                              </div>
                              <div className="mt-0.5 w-full truncate text-[10px] font-semibold text-slate-100">
                                {item.nameThai}
                              </div>
                              <div className="w-full truncate font-mono text-[9px] font-semibold">
                                {item.isNew ? (
                                  <span className="text-emerald-300">NEW!</span>
                                ) : (
                                  <span className="text-amber-300">
                                    ชิ้นส่วน +{item.shardsGained || 10}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* ================= MODES & ELEMENTAL RAIDS TAB (ILLUSTRATED SHOWCASE) ================= */}
              {activeTab === 'Modes' && (
                <ModeSelectionModal
                  profile={profile}
                  currentMode={currentMode}
                  currentRaidElement={currentRaidElement}
                  currentRaidWave={currentRaidWave}
                  currentStoryChapter={currentStoryChapter}
                  currentStoryStage={currentStoryStage}
                  totalSquadCP={totalSquadCP}
                  onSwitchMode={onSwitchMode}
                  onStartStoryStage={onStartStoryStage}
                  onStartElementalRaid={onStartElementalRaid}
                  onResetSave={onResetSave}
                  onClose={onClose}
                />
              )}

              {/* ================= DAILY & WEEKLY QUESTS TAB ================= */}
              {activeTab === 'Quests' && (() => {
                const freshProfile = refreshQuestResets(profile);
                const dailyClaimable = DAILY_QUESTS.filter(
                  (q) =>
                    (freshProfile.quests.dailyProgress[q.metric] ?? 0) >= q.target &&
                    !freshProfile.quests.dailyClaimedIds.includes(q.id)
                ).length;
                const weeklyClaimable = WEEKLY_QUESTS.filter(
                  (q) =>
                    (freshProfile.quests.weeklyProgress[q.metric] ?? 0) >= q.target &&
                    !freshProfile.quests.weeklyClaimedIds.includes(q.id)
                ).length;

                const activeList = questTab === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
                const progressMap =
                  questTab === 'daily'
                    ? freshProfile.quests.dailyProgress
                    : freshProfile.quests.weeklyProgress;
                const claimedIds =
                  questTab === 'daily'
                    ? freshProfile.quests.dailyClaimedIds
                    : freshProfile.quests.weeklyClaimedIds;

                return (
                  <div className="space-y-2.5">
                    {/* Sub-tabs: Daily / Weekly (Clean Hairline Tabs) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setQuestTab('daily');
                          }}
                          className={`gui-float-btn relative flex items-center gap-1.5 border-b-2 bg-transparent pb-1 text-xs font-bold whitespace-nowrap shadow-none ${
                            questTab === 'daily'
                              ? 'border-amber-400 text-amber-200'
                              : 'border-transparent text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <PixelUiIcon src={UI_ICON_URLS.quest} alt="เควสรายวัน" size={16} />
                          <span>เควสรายวัน</span>
                          {dailyClaimable > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                              {dailyClaimable}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setQuestTab('weekly');
                          }}
                          className={`gui-float-btn relative flex items-center gap-1.5 border-b-2 bg-transparent pb-1 text-xs font-bold whitespace-nowrap shadow-none ${
                            questTab === 'weekly'
                              ? 'border-amber-400 text-amber-200'
                              : 'border-transparent text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5 text-amber-300" />
                          <span>เควสสัปดาห์</span>
                          {weeklyClaimable > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                              {weeklyClaimable}
                            </span>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3 text-[#E6C786]" />
                        <span>
                          {questTab === 'daily'
                            ? 'รีเซ็ตอัตโนมัติทุกวันเวลา 00:00 น.'
                            : 'รีเซ็ตอัตโนมัติทุกวันจันทร์เวลา 00:00 น.'}
                        </span>
                      </div>
                    </div>

                    {/* Compact 2-column Quest Cards */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {activeList.map((q) => {
                        const rawVal = progressMap[q.metric] ?? 0;
                        const clamped = Math.min(q.target, rawVal);
                        const pct = Math.min(100, Math.round((clamped / Math.max(1, q.target)) * 100));
                        const isClaimed = claimedIds.includes(q.id);
                        const canClaim = rawVal >= q.target && !isClaimed;

                        return (
                          <div
                            key={q.id}
                            className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                              canClaim
                                ? 'border-[#E6C786] bg-gradient-to-br from-[#231D3A] via-[#171C34] to-[#111528] shadow-[0_0_14px_rgba(230,199,134,0.22)]'
                                : isClaimed
                                  ? 'border-emerald-500/30 bg-[#0E1524]/80 opacity-80'
                                  : 'border-slate-800 bg-[#12182C]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                                  {q.titleThai}
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                  <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                                    <div
                                      className={`h-full transition-all duration-200 ${
                                        isClaimed
                                          ? 'bg-emerald-500'
                                          : canClaim
                                            ? 'bg-gradient-to-r from-amber-500 to-[#FFF2CC]'
                                            : 'bg-gradient-to-r from-sky-600 to-sky-400'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="shrink-0 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                                    {clamped}/{q.target}
                                  </span>
                                </div>
                              </div>

                              {/* Reward Pill */}
                              <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                {q.rewardGems ? (
                                  <span className="inline-flex items-center gap-1 text-sky-200">
                                    <CurrencyKitIcon kind="gem" size={14} />+{q.rewardGems.toLocaleString()}
                                  </span>
                                ) : null}
                                {q.rewardGold ? (
                                  <span className="inline-flex items-center gap-1 text-[#FFF2CC]">
                                    <CurrencyKitIcon kind="gold" size={14} />+{q.rewardGold.toLocaleString()}
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex items-center justify-end">
                              {isClaimed ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  รับรางวัลแล้ว
                                </span>
                              ) : canClaim ? (
                                <ChamferButton
                                  variant="confirm"
                                  shimmer
                                  innerClassName="px-3 py-1 text-xs"
                                  onClick={() => {
                                    soundFX.playConfirmChime();
                                    onClaimQuest(q.category, q.id);
                                  }}
                                >
                                  <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                  <span>รับรางวัล</span>
                                </ChamferButton>
                              ) : (
                                <span className="rounded-md border border-slate-700/80 bg-[#0D1120] px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                                  กำลังดำเนินการ ({pct}%)
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* ================= REDEEM CODE TAB ================= */}
              {activeTab === 'Redeem' && (
                <div className="mx-auto max-w-lg space-y-3 py-1">
                  <div className="rounded-xl border border-[#E6C786]/35 bg-gradient-to-br from-[#171C35] to-[#0E1324] p-3.5">
                    <div className="flex items-center gap-2.5">
                      <PixelUiIcon src={UI_ICON_URLS.redeem} alt="แลกโค้ด" size={32} />
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#FFF2CC]">
                          ใส่รหัสแลกรับของรางวัล (Redeem Code)
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          พิมพ์โค้ดกิจกรรมเพื่อรับเพชรและทองทันที (ไม่แยกตัวพิมพ์เล็ก-ใหญ่)
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = onRedeemCode(redeemInput);
                        setRedeemFeedback(res);
                        if (res.ok) {
                          soundFX.playConfirmChime();
                          setRedeemInput('');
                        } else {
                          soundFX.playUiClick();
                        }
                      }}
                      className="mt-3 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={redeemInput}
                        onChange={(e) => {
                          setRedeemInput(e.target.value);
                          if (redeemFeedback) setRedeemFeedback(null);
                        }}
                        placeholder="กรอกรหัส เช่น welcome"
                        maxLength={32}
                        className="min-w-0 flex-1 rounded-lg border border-[#E6C786]/40 bg-[#090C16] px-3 py-2 font-mono text-xs font-bold text-[#FFF2CC] placeholder-slate-500 outline-none focus:border-[#E6C786]"
                      />
                      <button
                        type="submit"
                        disabled={!redeemInput.trim()}
                        className="ui-spring-btn shrink-0 rounded-lg border border-[#E6C786] bg-gradient-to-b from-amber-500/85 to-amber-700/90 px-4 py-2 font-display text-xs font-bold text-[#FFF2CC] shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        แลกรับรางวัล
                      </button>
                    </form>

                    {redeemFeedback && (
                      <div
                        className={`mt-2.5 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                          redeemFeedback.ok
                            ? 'border-emerald-400/60 bg-emerald-950/55 text-emerald-200'
                            : 'border-rose-400/60 bg-rose-950/55 text-rose-200'
                        }`}
                      >
                        {redeemFeedback.ok ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                        ) : (
                          <X className="h-4 w-4 shrink-0 text-rose-300" />
                        )}
                        <span>{redeemFeedback.message}</span>
                      </div>
                    )}
                  </div>

                  {profile.redeemedCodes.length > 0 && (
                    <div className="rounded-xl border border-slate-800 bg-[#0F1426] p-3">
                      <div className="text-[11px] font-semibold text-slate-400">
                        รหัสที่แลกรับไปแล้ว ({profile.redeemedCodes.length})
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {profile.redeemedCodes.map((code) => (
                          <span
                            key={code}
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-950/35 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-200 uppercase"
                          >
                            <Check className="h-3 w-3" />
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= 7-DAY LOGIN REWARD TAB ================= */}
              {activeTab === 'Login7' && (() => {
                const claimableToday = canClaimDailyLogin(profile);
                const nextDayNumber = profile.loginDayCount + 1;
                const allClaimed = profile.loginDayCount >= SEVEN_DAY_LOGIN_REWARDS.length;

                const triggerClaimToday = () => {
                  const res = onClaimLoginDay();
                  if (!res) return;
                  soundFX.playConfirmChime();
                  if (res.ssrHeroId) {
                    setSsrCelebration({
                      heroId: res.ssrHeroId,
                      isDuplicate: Boolean(res.isDuplicate),
                    });
                  }
                };

                return (
                  <div className="space-y-2.5">
                    {/* Top Action Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6C786]/35 bg-[#0F1426] px-3 py-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                          <PixelUiIcon src={UI_ICON_URLS.login7} alt="ล็อกอิน 7 วัน" size={22} />
                          <span>เช็คอินรับรางวัลต่อเนื่อง 7 วัน</span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {allClaimed
                            ? 'ยินดีด้วย! คุณรับรางวัลล็อกอินครบทั้ง 7 วันเรียบร้อยแล้ว'
                            : claimableToday
                              ? `วันนี้รับได้: วันที่ ${nextDayNumber} · รีเซ็ตสิทธิ์วันถัดไปเวลา 00:00 น.`
                              : 'รับรางวัลของวันนี้ไปแล้ว · วันถัดไปจะปลดล็อกหลัง 00:00 น.'}
                        </p>
                      </div>

                      {claimableToday && !allClaimed && (
                        <ChamferButton
                          variant="confirm"
                          shimmer
                          innerClassName="px-3.5 py-1.5 text-xs"
                          onClick={triggerClaimToday}
                        >
                          <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                          <span>รับรางวัลวันที่ {nextDayNumber}</span>
                        </ChamferButton>
                      )}
                    </div>

                    {/* 7 Daily Reward Cards (Day 7 Highlight Span) */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {SEVEN_DAY_LOGIN_REWARDS.map((reward) => {
                        const isClaimed = profile.loginDayCount >= reward.day;
                        const isTodayClaimable = claimableToday && reward.day === nextDayNumber;
                        const isDay7 = reward.day === 7;

                        return (
                          <button
                            key={reward.day}
                            type="button"
                            disabled={!isTodayClaimable}
                            onClick={() => {
                              if (isTodayClaimable) triggerClaimToday();
                            }}
                            className={`relative flex flex-col items-center justify-between gap-1.5 rounded-xl border p-2.5 text-center transition-all ${
                              isDay7 ? 'col-span-2' : ''
                            } ${
                              isTodayClaimable
                                ? isDay7
                                  ? 'cursor-pointer border-[#FFF2CC] bg-gradient-to-br from-[#42235C] via-[#2B1D48] to-[#1A1633] shadow-[0_0_20px_rgba(245,158,11,0.42)] ring-1 ring-amber-400/80 hover:brightness-110'
                                  : 'cursor-pointer border-[#E6C786] bg-gradient-to-br from-[#272044] to-[#131932] shadow-[0_0_16px_rgba(230,199,134,0.3)] hover:brightness-110'
                                : isClaimed
                                  ? 'cursor-default border-emerald-500/40 bg-[#0E1826]/90 opacity-80'
                                  : isDay7
                                    ? 'cursor-default border-amber-400/50 bg-gradient-to-br from-[#29173B]/90 to-[#14172C]'
                                    : 'cursor-default border-slate-800 bg-[#12172A]'
                            }`}
                          >
                            {/* Day header badge */}
                            <div className="flex w-full items-center justify-between gap-1">
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  isDay7
                                    ? 'bg-amber-500/30 text-amber-200'
                                    : isTodayClaimable
                                      ? 'bg-[#E6C786]/25 text-[#FFF2CC]'
                                      : 'bg-slate-800/80 text-slate-300'
                                }`}
                              >
                                วันที่ {reward.day}
                              </span>
                              {isClaimed && (
                                <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold text-emerald-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  รับแล้ว
                                </span>
                              )}
                              {isTodayClaimable && (
                                <span className="animate-pulse rounded bg-rose-600 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                  กดรับ!
                                </span>
                              )}
                              {!isClaimed && !isTodayClaimable && isDay7 && (
                                <RarityBadge rarity="SSR" compact />
                              )}
                            </div>

                            {/* Reward Visual */}
                            <div className="flex flex-col items-center justify-center py-0.5">
                              {reward.type === 'gems' && (
                                <CurrencyKitIcon kind="gem" size={30} />
                              )}
                              {reward.type === 'gold' && (
                                <CurrencyKitIcon kind="gold" size={30} />
                              )}
                              {reward.type === 'ssr_hero' && (
                                <div className="flex items-center gap-2">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/80 bg-gradient-to-br from-amber-500/35 to-purple-700/45 shadow-[0_0_14px_rgba(251,191,36,0.4)]">
                                    <Sparkles className="h-5 w-5 text-amber-200" />
                                  </div>
                                  <div className="text-left">
                                    <div className="flex items-center gap-1">
                                      <RarityBadge rarity="SSR" compact />
                                      <span className="font-display text-xs font-bold text-amber-200">
                                        ฮีโร่ SSR ฟรี!
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-amber-100/80">
                                      {reward.sublabelThai}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Reward Label */}
                            <div className="w-full">
                              <div
                                className={`truncate font-display text-xs font-bold ${
                                  isDay7
                                    ? 'text-amber-200'
                                    : reward.type === 'gems'
                                      ? 'text-sky-200'
                                      : 'text-[#FFF2CC]'
                                }`}
                              >
                                {reward.labelThai}
                              </div>
                              {!isDay7 && reward.sublabelThai && (
                                <div className="truncate text-[10px] text-slate-400">
                                  {reward.sublabelThai}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* ==================== LEADERBOARD TAB ==================== */}
              {activeTab === 'Leaderboard' && (() => {
                const identity = resolveLeaderboardIdentity(authSession);
                const myRankIdx = leaderboardEntries.findIndex(
                  (entry) => entry.isCurrentPlayer || entry.userId === identity.userId
                );
                const myRankLabel = myRankIdx >= 0 ? `#${myRankIdx + 1}` : '-';

                return (
                  <div className="space-y-2.5">
                    {/* Compact Personal Summary + Refresh Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6C786]/40 bg-gradient-to-r from-[#1A1D35] via-[#13182B] to-[#111526] px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PixelUiIcon src={UI_ICON_URLS.rank} alt="อันดับ" size={34} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {identity.isGuest ? (
                              <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                            )}
                            <span className="truncate font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                              {identity.username || GUEST_DISPLAY_NAME}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {identity.isGuest ? '(Guest)' : '(บัญชีคลาวด์)'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-slate-300 tabular-nums">
                            <span>
                              อันดับปัจจุบัน <strong className="text-[#E6C786]">{myRankLabel}</strong>
                            </span>
                            <span className="text-[#E6C786]/35">·</span>
                            <span>
                              สูงสุด <strong className="text-sky-200">Wave {profile.highestWave}</strong>
                            </span>
                            <span className="text-[#E6C786]/35">·</span>
                            <span className="text-slate-400">
                              {leaderboardSource === 'cloud'
                                ? 'ซิงค์อันดับออนไลน์ (Top 50)'
                                : 'โหมดออฟไลน์ (แสดงสถิติในเครื่อง)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={leaderboardLoading}
                        onClick={onRefreshLeaderboard}
                        className="ui-spring-btn flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E6C786]/55 bg-[#182038] px-2.5 py-1.5 text-[11px] font-bold text-[#FFF2CC] hover:border-[#E6C786] disabled:opacity-55"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 text-[#E6C786] ${leaderboardLoading ? 'animate-spin' : ''}`}
                        />
                        <span>{leaderboardLoading ? 'กำลังโหลด...' : 'รีเฟรช'}</span>
                      </button>
                    </div>

                    {/* Top 50 Ranked List */}
                    <div className="overflow-hidden rounded-xl border border-[#E6C786]/25 bg-[#0C1020]">
                      <div className="grid grid-cols-[54px_1fr_92px] items-center border-b border-[#E6C786]/20 bg-[#12182D] px-3 py-1.5 font-mono text-[10px] font-bold text-slate-400">
                        <span>อันดับ</span>
                        <span>ผู้เล่น</span>
                        <span className="text-right">คลื่นสูงสุด</span>
                      </div>

                      {leaderboardLoading && leaderboardEntries.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          กำลังดึงข้อมูลอันดับผู้เล่น...
                        </div>
                      ) : leaderboardEntries.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          ยังไม่มีข้อมูลอันดับ — เริ่มต่อสู้เพื่อสร้างสถิติ Wave แรกของคุณ!
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-800/75">
                          {leaderboardEntries.map((entry, idx) => {
                            const rank = idx + 1;
                            const isMe = Boolean(entry.isCurrentPlayer || entry.userId === identity.userId);
                            const rowBg =
                              rank === 1
                                ? 'bg-gradient-to-r from-amber-500/18 via-amber-500/6 to-transparent'
                                : rank === 2
                                  ? 'bg-gradient-to-r from-slate-300/14 via-slate-400/5 to-transparent'
                                  : rank === 3
                                    ? 'bg-gradient-to-r from-orange-500/16 via-orange-500/5 to-transparent'
                                    : isMe
                                      ? 'bg-sky-500/10'
                                      : 'hover:bg-slate-800/35';

                            return (
                              <div
                                key={`${entry.userId}-${idx}`}
                                className={`grid grid-cols-[54px_1fr_92px] items-center px-3 py-2 text-xs transition-colors ${rowBg} ${
                                  isMe ? 'ring-1 ring-inset ring-sky-400/40' : ''
                                }`}
                              >
                                {/* Rank + Gold/Silver/Bronze Crown for Top 3 */}
                                <div className="flex items-center gap-1.5 font-mono font-bold tabular-nums">
                                  {rank === 1 ? (
                                    <span className="inline-flex items-center gap-1 text-amber-300">
                                      <Crown className="h-4 w-4 fill-amber-300/30 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]" />
                                      <span>1</span>
                                    </span>
                                  ) : rank === 2 ? (
                                    <span className="inline-flex items-center gap-1 text-slate-200">
                                      <Crown className="h-4 w-4 fill-slate-300/25 text-slate-200 drop-shadow-[0_0_5px_rgba(226,232,240,0.5)]" />
                                      <span>2</span>
                                    </span>
                                  ) : rank === 3 ? (
                                    <span className="inline-flex items-center gap-1 text-orange-300">
                                      <Crown className="h-4 w-4 fill-orange-400/25 text-orange-400 drop-shadow-[0_0_5px_rgba(251,146,60,0.55)]" />
                                      <span>3</span>
                                    </span>
                                  ) : (
                                    <span className="pl-1 text-[11px] text-slate-400">#{rank}</span>
                                  )}
                                </div>

                                {/* Player Name */}
                                <div className="flex min-w-0 items-center gap-1.5 pr-2">
                                  <span
                                    className={`truncate font-display text-xs font-bold sm:text-sm ${
                                      rank === 1
                                        ? 'text-amber-200'
                                        : rank === 2
                                          ? 'text-slate-100'
                                          : rank === 3
                                            ? 'text-orange-200'
                                            : isMe
                                              ? 'text-sky-200'
                                              : 'text-slate-200'
                                    }`}
                                  >
                                    {entry.username || GUEST_DISPLAY_NAME}
                                  </span>
                                  {isMe && (
                                    <span className="shrink-0 font-mono text-[10px] font-bold text-sky-300">
                                      (คุณ)
                                    </span>
                                  )}
                                </div>

                                {/* Wave X Right-Aligned */}
                                <div className="text-right font-mono text-xs font-bold tabular-nums sm:text-sm">
                                  <span
                                    className={
                                      rank === 1
                                        ? 'text-amber-300'
                                        : rank === 2
                                          ? 'text-slate-100'
                                          : rank === 3
                                            ? 'text-orange-300'
                                            : 'text-[#FFF2CC]'
                                    }
                                  >
                                    Wave {entry.highestWave.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* ================= SPECIAL EVENT TAB (SECRET LELOUCH) ================= */}
              {activeTab === 'Events' && (() => {
                const lelouch = HEROES.LelouchViBritannia;
                const claimed = Boolean(profile.eventLelouchClaimed);
                const ownedLelouch = profile.ownedHeroes.LelouchViBritannia;

                return (
                  <div className="mx-auto max-w-4xl">
                    <div
                      className="relative overflow-hidden rounded-2xl border border-rose-500/65 bg-slate-950/90 p-3 shadow-[0_0_32px_rgba(244,63,94,0.26),0_0_24px_rgba(126,34,206,0.22)] sm:p-4"
                      style={{
                        backgroundImage:
                          'radial-gradient(circle at 18% 35%, rgba(225,29,72,0.28), transparent 52%), radial-gradient(circle at 82% 24%, rgba(126,34,206,0.28), transparent 52%), radial-gradient(circle at 50% 90%, rgba(245,158,11,0.12), transparent 55%)',
                      }}
                    >
                      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[230px_1fr] md:gap-4">
                        {/* Left Showcase: Animated Pixel Sprite & SECRET Imperial Aura */}
                        <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-xl border border-rose-500/55 bg-gradient-to-b from-[#2E071B]/95 via-[#180A26]/95 to-slate-950/95 p-3 text-center shadow-[inset_0_0_24px_rgba(244,63,94,0.22)]">
                          <div className="flex w-full items-center justify-between gap-1.5">
                            <RarityBadge rarity="SECRET" />
                            <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/45 bg-purple-950/70 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                              <GlowingElementOrb element="Dark" size={14} />
                              <span>ธาตุมืด</span>
                            </span>
                          </div>

                          <div className="relative my-2 flex h-[126px] w-full items-center justify-center">
                            <div
                              className="pointer-events-none absolute h-28 w-28 animate-pulse rounded-full"
                              style={{
                                background:
                                  'radial-gradient(circle, rgba(244,63,94,0.45) 0%, rgba(168,85,247,0.28) 48%, transparent 74%)',
                              }}
                            />
                            <PixelHeroSprite
                              heroId="LelouchViBritannia"
                              size={114}
                              facing="right"
                              animated
                            />
                          </div>

                          <div className="w-full space-y-0.5">
                            <h3 className="bg-gradient-to-r from-rose-200 via-amber-200 to-purple-200 bg-clip-text font-display text-base font-black text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                              {lelouch.nameThai}
                            </h3>
                            <p className="text-[11px] font-semibold text-rose-200/85">
                              {lelouch.titleThai}
                            </p>
                            <div className="pt-1 text-[10px] font-bold text-amber-200/90">
                              {lelouch.roleThai}
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Event Info, Stats, Ultimate Breakdown & Claim CTA */}
                        <div className="flex flex-col justify-between gap-2.5">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/55 bg-rose-950/65 px-2.5 py-0.5 text-[10px] font-bold text-rose-200">
                                <Crown className="h-3.5 w-3.5 text-amber-300" />
                                <span>Special Event: Emperor of Rebellion</span>
                              </div>
                              <span className="font-mono text-[10px] font-bold text-amber-300">
                                เฉพาะอีเว้นท์ · ไม่มีในตู้กาชา
                              </span>
                            </div>

                            <div>
                              <h4 className="font-display text-sm font-extrabold text-[#FFF2CC] sm:text-base">
                                อีเว้นท์พิเศษ: จักรพรรดิกบฏ — รับฟรีฮีโร่ระดับ SECRET!
                              </h4>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                                ปลดล็อก <span className="font-bold text-rose-300">ลูลูช วิทาเนีย</span> ระดับสูงสุด{' '}
                                <span className="font-bold text-amber-300">SECRET</span> ฟรีทันที!
                                จอมวางแผนสายยิงไกลพลังจิตที่มีค่าสถานะพื้นฐานเหนือกว่าฮีโร่ระดับ UR
                              </p>
                            </div>

                            {/* Superior Base Stats Grid */}
                            <div className="grid grid-cols-4 gap-1.5">
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 px-2 py-1.5 text-center">
                                <div className="text-[9px] font-bold text-slate-400">HP พื้นฐาน</div>
                                <div className="font-mono text-xs font-extrabold text-emerald-300 tabular-nums">
                                  {lelouch.baseHP.toLocaleString()}
                                </div>
                              </div>
                              <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-2 py-1.5 text-center">
                                <div className="text-[9px] font-bold text-rose-200/80">ATK พื้นฐาน</div>
                                <div className="font-mono text-xs font-extrabold text-rose-300 tabular-nums">
                                  {lelouch.baseATK.toLocaleString()}
                                </div>
                              </div>
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 px-2 py-1.5 text-center">
                                <div className="text-[9px] font-bold text-slate-400">DEF / SPD</div>
                                <div className="font-mono text-xs font-extrabold text-sky-300 tabular-nums">
                                  {lelouch.baseDEF}/{lelouch.baseSPD}
                                </div>
                              </div>
                              <div className="rounded-lg border border-amber-400/30 bg-amber-950/25 px-2 py-1.5 text-center">
                                <div className="text-[9px] font-bold text-amber-200/80">CRIT / DMG</div>
                                <div className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                                  {Math.round(lelouch.critRate * 100)}%/{Math.round(lelouch.critDamage * 100)}%
                                </div>
                              </div>
                            </div>

                            {/* Signature Ultimate Skill Preview */}
                            <div className="rounded-xl border border-rose-500/45 bg-gradient-to-r from-rose-950/45 via-purple-950/40 to-slate-900/70 p-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5">
                                  <Zap className="h-3.5 w-3.5 text-amber-300" />
                                  <span className="font-display text-xs font-extrabold text-amber-200">
                                    {lelouch.ultimateNameThai}
                                  </span>
                                </div>
                                <span className="rounded bg-rose-600/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                                  650% AoE · เจาะเกราะ 35%
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] leading-snug text-slate-200">
                                {lelouch.ultimateDescThai}
                              </p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-bold">
                                <span className="rounded-md border border-rose-400/40 bg-rose-950/60 px-2 py-0.5 text-rose-200">
                                  สตั๊นศัตรูทั้งสนาม 2.2 วิ
                                </span>
                                <span className="rounded-md border border-amber-400/40 bg-amber-950/50 px-2 py-0.5 text-amber-200">
                                  บัฟทีม ATK +35% · Crit DMG +45% (6 วิ)
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Claim Action Bar */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {!claimed ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = onClaimEventLelouch();
                                  if (res.ok) {
                                    soundFX.playSummonShatter('SECRET');
                                    soundFX.playWaveClear();
                                    setSecretCelebration({ isDuplicate: res.isDuplicate });
                                  }
                                }}
                                className="ui-spring-btn relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl border border-amber-300/80 px-4 py-2.5 font-display text-xs font-black tracking-wide text-amber-50 shadow-[0_0_24px_rgba(244,63,94,0.55),0_0_14px_rgba(168,85,247,0.45)] transition-all hover:brightness-110 sm:text-sm"
                                style={{
                                  background:
                                    'linear-gradient(135deg, #9F1239 0%, #E11D48 35%, #7E22CE 72%, #D97706 100%)',
                                }}
                              >
                                <Sparkles className="h-4 w-4 shrink-0 text-amber-200" />
                                <span>กดรับฟรี! (Claim Free SECRET Hero)</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled
                                  className="flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/45 px-4 py-2 font-display text-xs font-bold text-emerald-300 opacity-90 sm:text-sm"
                                >
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                                  <span>รับแล้ว (Claimed)</span>
                                </button>
                                {onSwitchTab && ownedLelouch && (
                                  <ChamferButton
                                    variant="confirm"
                                    innerClassName="px-3.5 py-2 text-xs"
                                    onClick={() => {
                                      soundFX.playUiClick();
                                      onSwitchTab('Heroes');
                                    }}
                                  >
                                    <span>ไปจัดทีมในหน้าฮีโร่</span>
                                  </ChamferButton>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </ChamferedModalFrame>
        </div>
      )}

      {/* Day 7 Free Random SSR Hero Celebration Popup */}
      {ssrCelebration && HEROES[ssrCelebration.heroId] && (() => {
        const hero = HEROES[ssrCelebration.heroId];
        const elem = ELEMENT_INFO[hero.element];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
          >
            <ChamferedModalFrame className="w-full max-w-sm p-4 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 bg-amber-500/20 px-3 py-0.5 font-display text-xs font-bold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>รางวัลล็อกอินวันที่ 7 · ฮีโร่ SSR ฟรี!</span>
                </div>

                <div className="mt-1 rounded-2xl border-2 border-amber-400/85 bg-gradient-to-b from-[#2A1B45] to-[#11152A] p-3 shadow-[0_0_28px_rgba(245,158,11,0.4)]">
                  <HeroPortraitFrame heroId={hero.id} size={76} showRarityTag={false} />
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center justify-center gap-1.5">
                    <RarityBadge rarity={hero.rarity} />
                    <h3 className="font-display text-lg font-bold text-amber-200">
                      {hero.nameThai}
                    </h3>
                  </div>
                  <div className="text-xs text-slate-300">
                    {hero.titleThai} · ธาตุ{elem.nameThai} · ท่าไม้ตาย: {hero.ultimateNameThai}
                  </div>
                  <div className="pt-1 font-mono text-xs font-bold text-emerald-300">
                    {ssrCelebration.isDuplicate
                      ? 'มีฮีโร่นี้อยู่แล้ว · ได้รับร่างซ้ำ +1 สำหรับอัปดาว!'
                      : 'เข้าร่วมทีมของคุณแล้ว! (Lv.1 · ★1)'}
                  </div>
                </div>

                <div className="mt-2 flex w-full gap-2">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-2 text-xs"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      setSsrCelebration(null);
                    }}
                  >
                    <span>ยอดเยี่ยม!</span>
                  </ChamferButton>
                  {onSwitchTab && (
                    <ChamferButton
                      variant="cancel"
                      className="w-full"
                      innerClassName="w-full py-2 text-xs"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSsrCelebration(null);
                        onSwitchTab('Heroes');
                      }}
                    >
                      <span>จัดทีมเลย</span>
                    </ChamferButton>
                  )}
                </div>
              </div>
            </ChamferedModalFrame>
          </div>
        );
      })()}

      {/* SECRET Event Free Claim Celebration Reveal Overlay */}
      {secretCelebration && (() => {
        const hero = HEROES.LelouchViBritannia;
        const elem = ELEMENT_INFO[hero.element];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#09030E]/90 p-3 backdrop-blur-md"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 45%, rgba(244,63,94,0.34), rgba(126,34,206,0.22) 45%, rgba(4,4,12,0.94) 78%)',
            }}
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-rose-500 bg-gradient-to-b from-[#2B0619] via-[#150822] to-slate-950 p-4 text-center shadow-[0_0_42px_rgba(244,63,94,0.65),0_0_24px_rgba(168,85,247,0.55)]">
              <div className="flex flex-col items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/75 bg-gradient-to-r from-rose-900/80 via-purple-900/80 to-amber-900/70 px-3 py-0.5 font-display text-xs font-extrabold text-amber-200 shadow-[0_0_16px_rgba(244,63,94,0.5)]">
                  <Crown className="h-3.5 w-3.5 text-amber-300" />
                  <span>ปลดล็อกฮีโร่ระดับ SECRET สำเร็จ!</span>
                </div>

                <div className="relative mt-1 flex h-[126px] w-[126px] items-center justify-center rounded-2xl border-2 border-rose-400/90 bg-gradient-to-b from-rose-950/90 via-purple-950/85 to-slate-950 p-2 shadow-[0_0_32px_rgba(244,63,94,0.6)]">
                  <PixelHeroSprite
                    heroId="LelouchViBritannia"
                    size={108}
                    facing="right"
                    attacking
                    isUltimate
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1.5">
                    <RarityBadge rarity="SECRET" />
                    <h3 className="bg-gradient-to-r from-rose-200 via-amber-200 to-purple-200 bg-clip-text font-display text-lg font-black text-transparent">
                      {hero.nameThai}
                    </h3>
                  </div>
                  <div className="text-[11px] font-semibold text-rose-200/90">
                    {hero.titleThai} · ธาตุ{elem.nameThai}
                  </div>
                  <div className="text-[11px] text-amber-200/90">
                    อัลติเมท: {hero.ultimateNameThai}
                  </div>
                  <div className="pt-1 font-mono text-xs font-bold text-emerald-300">
                    {secretCelebration.isDuplicate
                      ? 'ได้รับชิ้นส่วน ลูลูช วิทาเนีย +20 ชิ้น สำหรับอัปดาว!'
                      : 'เข้าร่วมกองทัพของคุณแล้ว! (Lv.1 · SECRET)'}
                  </div>
                </div>

                <div className="mt-2 flex w-full gap-2">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-2 text-xs"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      setSecretCelebration(null);
                    }}
                  >
                    <span>ยอดเยี่ยม!</span>
                  </ChamferButton>
                  {onSwitchTab && (
                    <ChamferButton
                      variant="cancel"
                      className="w-full"
                      innerClassName="w-full py-2 text-xs"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSecretCelebration(null);
                        onSwitchTab('Heroes');
                      }}
                    >
                      <span>จัดทีมเลย</span>
                    </ChamferButton>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};

