import React, { useState, useCallback, useEffect } from 'react';
import {
  X,
  Sparkles,
  Check,
  Recycle,
  Sword,
  Zap,
  Gift,
  CheckCircle2,
  Clock,
  Crown,
  RefreshCw,
  User,
  UserCheck,
  Info,
  Lock,
  ArrowRight,
  Pencil,
  LogIn,
  Wifi,
  WifiOff,
  Award,
} from 'lucide-react';
import {
  GUEST_DISPLAY_NAME,
  isSupabaseConfigured,
  type CloudPlayerSession,
  type LeaderboardEntry,
  type LeaderboardSortBy,
} from '../lib/supabase';
import {
  HEROES,
  HERO_LIST,
  GACHA_BANNER_RATES,
  ITEM_ICON_URLS,
  UI_ICON_URLS,
  RARITY_INFO,
  ELEMENT_INFO,
  GEAR_TEMPLATES,
  GEAR_SLOT_TYPE_INFO,
  GEAR_RARITY_INFO,
  GEAR_SETS,
  MAX_GEAR_LEVEL,
  GEAR_LIMIT_BREAK_LEVEL,
  UR_PITY_THRESHOLD,
  SSR_PITY_THRESHOLD,
  DAILY_QUESTS,
  ONLINE_DAILY_QUESTS,
  REPEATABLE_LOOP_QUESTS,
  STORY_MILESTONE_QUESTS,
  SEVEN_DAY_LOGIN_REWARDS,
  canClaimDailyLogin,
  refreshQuestResets,
  getQuestTabClaimableCounts,
  getRepeatableQuestMetrics,
  isStoryMilestoneUnlockedByClear,
  claimAllReadyQuests,
  calculateHeroStats,
  getFeaturedRateUpUrHero,
  getGachaPoolByRarity,
  getGearStats,
  getGearScore,
  getGearEnhanceCostGems,
  getGearEnhanceSuccessRate,
  getGearLimitBreakReq,
  countGearDuplicates,
  getGearOwnerHeroId,
  EVO_KEY_MAX,
  syncEvoKeyRegen,
  getNextEvoKeyCountdownMs,
  formatCountdownHHMMSS,
  formatStoryChapterStageLabel,
  resolvePlayerAvatarHeroId,
  type PlayerProfile,
  type GearSlotType,
  type GearInstance,
  type GameMode,
  type ElementType,
  type RarityType,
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
import { UnitDetailsModal } from './UnitDetailsModal';

const GACHA_ALTAR_BG = '/src/assets/images/gacha_astral_altar_1796804545294.jpg';
const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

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
  unlockedAllHeroes?: boolean;
  newlyUnlockedCount?: number;
  unlockedHeroId?: string;
  isDuplicate?: boolean;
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
  currentInfiniteWave: number;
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
  onRestartInfiniteWave1: () => void;
  onStartStoryStage: (chapter: number, stage: number) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onStartLightEvoDungeon: () => boolean;
  onStartGearDungeon: (tier: number) => boolean;
  onSweepStoryStage: (chapter: number, stage: number) => boolean;
  onSweepLightEvoDungeon: () => boolean;
  onSweepGearDungeon: (tier: number) => boolean;
  onBuyEvoKey: () => boolean;
  onEvolveHero: (recipeId: string) => {
    ok: boolean;
    heroId?: string;
    isDuplicate?: boolean;
    message?: string;
  };
  onResetSave: () => void;
  onClaimQuest: (category: QuestCategory, questId: string) => void;
  onClaimAllQuests: () => void;
  onRedeemCode: (rawCode: string) => RedeemCodeResult;
  onClaimLoginDay: () => LoginClaimResult | null;
  onClaimEventLelouch: () => { ok: boolean; isDuplicate: boolean };
  onClaimEventGokuAwake: () => { ok: boolean; message?: string };
  authSession: CloudPlayerSession | null;
  leaderboardEntries: LeaderboardEntry[];
  leaderboardLoading: boolean;
  leaderboardSource: 'online' | 'offline';
  leaderboardSortBy: LeaderboardSortBy;
  leaderboardTotalCount: number;
  leaderboardError?: string | null;
  onChangeLeaderboardSort: (sortBy: LeaderboardSortBy) => void;
  onRefreshLeaderboard: () => void;
  onUpdatePlayerName: (newName: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenAuthModal: () => void;
  onGoogleLogin: () => void;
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
  currentInfiniteWave,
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
  onRestartInfiniteWave1,
  onStartStoryStage,
  onStartElementalRaid,
  onStartLightEvoDungeon,
  onStartGearDungeon,
  onSweepStoryStage,
  onSweepLightEvoDungeon,
  onSweepGearDungeon,
  onBuyEvoKey,
  onEvolveHero,
  onResetSave,
  onClaimQuest,
  onClaimAllQuests,
  onRedeemCode,
  onClaimLoginDay,
  onClaimEventLelouch,
  onClaimEventGokuAwake,
  authSession,
  leaderboardEntries,
  leaderboardLoading,
  leaderboardSource,
  leaderboardSortBy,
  leaderboardTotalCount,
  leaderboardError,
  onChangeLeaderboardSort,
  onRefreshLeaderboard,
  onUpdatePlayerName,
  onOpenAuthModal,
  onGoogleLogin,
}) => {
  const [selectedTraitHeroId, setSelectedTraitHeroId] = useState<string>(
    () => profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'GoldenWarrior'
  );
  const [activeEventId, setActiveEventId] = useState<'goku_awake' | 'lelouch'>('goku_awake');
  const [isEditingPlayerName, setIsEditingPlayerName] = useState(false);
  const [playerNameDraft, setPlayerNameDraft] = useState('');
  const [playerNameError, setPlayerNameError] = useState<string | null>(null);
  const [savingPlayerName, setSavingPlayerName] = useState(false);
  const [slotFilter, setSlotFilter] = useState<'All' | GearSlotType | 'Items'>('All');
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
  const [questTab, setQuestTab] = useState<QuestCategory>('repeatable');
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<RedeemCodeResult | null>(null);
  const [ssrCelebration, setSsrCelebration] = useState<{
    heroId: string;
    isDuplicate: boolean;
  } | null>(null);
  const [secretCelebration, setSecretCelebration] = useState<{
    isDuplicate: boolean;
  } | null>(null);
  const [heroCodeCelebration, setHeroCodeCelebration] = useState<{
    heroId: string;
    isDuplicate: boolean;
  } | null>(null);
  const [pendingStealConfirm, setPendingStealConfirm] = useState<{
    gearUid: string;
    gearName: string;
    ownerHeroId: string;
    ownerName: string;
    targetHeroId: string;
    targetName: string;
  } | null>(null);
  const [adminUnlockCelebration, setAdminUnlockCelebration] = useState<{
    totalHeroes: number;
    newlyUnlockedCount: number;
  } | null>(null);
  const [bannerNowMs, setBannerNowMs] = useState<number>(() => Date.now());
  const [showGachaRateInfo, setShowGachaRateInfo] = useState<boolean>(false);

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

  const handleSummonClick = (count: 1 | 10) => {
    const res = onSummon(count, summonBanner);
    if (res && res.length > 0) {
      setLastPulls(null);
      setPendingCutscenePulls(res);
    }
  };

  const requestEquipGear = (gear: GearInstance, targetHeroId: string) => {
    const ownerHeroId = getGearOwnerHeroId(gear, profile.ownedHeroes);
    const tpl = GEAR_TEMPLATES[gear.templateId];
    if (ownerHeroId && ownerHeroId !== targetHeroId) {
      soundFX.playUiClick();
      setPendingStealConfirm({
        gearUid: gear.uid,
        gearName: tpl?.nameThai ?? 'อุปกรณ์',
        ownerHeroId,
        ownerName: HEROES[ownerHeroId]?.nameThai ?? ownerHeroId,
        targetHeroId,
        targetName: HEROES[targetHeroId]?.nameThai ?? targetHeroId,
      });
      return;
    }
    onEquipGear(gear.uid, targetHeroId);
  };

  return (
    <>
      {pendingCutscenePulls && (
        <GachaCutscene pulls={pendingCutscenePulls} onComplete={handleCutsceneFinish} />
      )}

      {activeTab === 'Heroes' && (
        <UnitDetailsModal
          profile={profile}
          selectedHeroId={selectedTraitHeroId}
          onSelectHeroId={setSelectedTraitHeroId}
          onClose={onClose}
          onAutoEquipBestTeam={onAutoEquipBestTeam}
          onAutoEquipBestGear={onAutoEquipBestGear}
          onToggleHeroInSquad={onToggleHeroInSquad}
          onRerollTrait={onRerollTrait}
          onUpgradeHeroStar={onUpgradeHeroStar}
          onLevelUpHero={onLevelUpHero}
          onBreakthroughHero={onBreakthroughHero}
          onRequestEquipGear={requestEquipGear}
          onUnequipGear={onUnequipGear}
          onTriggerEnhanceGear={handleTriggerEnhance}
          onLimitBreakGear={onLimitBreakGear}
          onEvolveHero={onEvolveHero}
          onBuyEvoKey={onBuyEvoKey}
          onOpenEvoDungeon={() => onSwitchTab?.('Modes')}
          shakingGearUid={shakingGearUid}
          enhanceFeedback={enhanceFeedback}
        />
      )}

      {activeTab !== 'Play' && activeTab !== 'Heroes' && (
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
                    activeTab === 'Bag'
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
                  {activeTab === 'Bag' && 'กระเป๋าอุปกรณ์ & ไอเทม'}
                  {activeTab === 'Summon' && 'แท่นอัญเชิญจันทราทมิฬ'}
                  {activeTab === 'Modes' && 'เลือกโหมดด่าน & บอสเรด'}
                  {activeTab === 'Quests' && 'ภารกิจรายวัน & รายสัปดาห์'}
                  {activeTab === 'Redeem' && 'แลกรหัสรับของรางวัล'}
                  {activeTab === 'Login7' && 'รางวัลล็อกอิน 7 วัน'}
                  {activeTab === 'Leaderboard' && 'ลีดเดอร์บอร์ดจัดอันดับ Wave'}
                  {activeTab === 'Events' && 'อีเวนท์พิเศษ (EVENTS)'}
                </h2>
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
                  <div className="flex flex-wrap items-center gap-2">
                    {leaderboardSource === 'online' && isSupabaseConfigured ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/55 bg-emerald-950/70 px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.28)] tabular-nums">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                        <span>ออนไลน์ (ONLINE)</span>
                        <span className="text-emerald-200/75">· {leaderboardTotalCount.toLocaleString()} ผู้เล่น</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-950/60 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-amber-200">
                        <WifiOff className="h-3 w-3 text-amber-300" />
                        <span>ไม่ได้เชื่อมต่อ Supabase</span>
                      </span>
                    )}
                  </div>
                )}
                {activeTab === 'Events' && (
                  <span className="font-mono text-[11px] font-bold text-cyan-200">
                    ภารกิจพิเศษ & รางวัลระดับ SECRET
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
              {/* ================= BAG / COMPACT MULTI-COLUMN INVENTORY TAB ================= */}
              {activeTab === 'Bag' && (() => {
                const filteredBagGear = profile.gearInventory
                  .filter((g) => {
                    if (slotFilter === 'Items') return false;
                    const tpl = GEAR_TEMPLATES[g.templateId];
                    return tpl && (slotFilter === 'All' || tpl.slotType === slotFilter);
                  })
                  .sort((a, b) => getGearScore(b) - getGearScore(a));

                const inspectedGear =
                  filteredBagGear.find((g) => g.uid === selectedBagGearUid) ??
                  filteredBagGear[0] ??
                  null;
                const inspectedTpl = inspectedGear
                  ? GEAR_TEMPLATES[inspectedGear.templateId]
                  : null;

                const syncedBagEvo = syncEvoKeyRegen(profile, Date.now());
                const bagKeyCountdown = getNextEvoKeyCountdownMs(syncedBagEvo, Date.now());

                const bagMaterials: {
                  id: string;
                  nameThai: string;
                  qty: number;
                  qtyLabel?: string;
                  rarity: 'R' | 'SR' | 'SSR' | 'UR';
                  subtitle: string;
                  iconUrl: string;
                  targetTab?: GameTab;
                  actionLabel?: string;
                }[] = [
                  {
                    id: 'mat_awake_stone',
                    nameThai: 'Awake Stone (หินปลุกพลัง)',
                    qty: profile.awakeStones ?? 0,
                    rarity: 'UR',
                    subtitle: 'อีโว GOKU (UI) SECRET (ใช้ 1)',
                    iconUrl: ITEM_ICON_URLS.awakeStone,
                    targetTab: 'Heroes',
                    actionLabel: 'ไปอีโว',
                  },
                  {
                    id: 'mat_goku_evo_stone',
                    nameThai: 'หินอีโวโกคู',
                    qty: profile.gokuEvoStones ?? 0,
                    rarity: 'UR',
                    subtitle: 'อีโว โกคู (God) UR (ใช้ 1,000)',
                    iconUrl: ITEM_ICON_URLS.gokuEvoStone,
                    targetTab: 'Heroes',
                    actionLabel: 'ไปอีโว',
                  },
                  {
                    id: 'mat_evo_key',
                    nameThai: 'กุญแจดันเจี้ยน',
                    qty: syncedBagEvo.evoKeys,
                    qtyLabel: `${syncedBagEvo.evoKeys}/${EVO_KEY_MAX}`,
                    rarity: 'SSR',
                    subtitle:
                      syncedBagEvo.evoKeys >= EVO_KEY_MAX
                        ? 'เต็มแล้ว · ใช้ลงดันอีโว & ฟาร์มอุปกรณ์'
                        : `รีในอีก ${formatCountdownHHMMSS(bagKeyCountdown)}`,
                    iconUrl: ITEM_ICON_URLS.evoKey,
                    targetTab: 'Modes',
                    actionLabel: 'ไปดันเจี้ยน',
                  },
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
                            { id: 'offense', label: 'ช่องโจมตี' },
                            { id: 'tank', label: 'ช่องป้องกัน' },
                            { id: 'accessory', label: 'ช่องของตกแต่ง' },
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
                      const ownerHeroId = getGearOwnerHeroId(inspectedGear, profile.ownedHeroes);
                      const ownerName = ownerHeroId
                        ? HEROES[ownerHeroId]?.nameThai ?? ownerHeroId
                        : null;
                      const fb =
                        enhanceFeedback?.uid === inspectedGear.uid ? enhanceFeedback : null;
                      const targetHeroId =
                        selectedTraitHeroId && profile.ownedHeroes[selectedTraitHeroId]
                          ? selectedTraitHeroId
                          : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0];
                      const isWornByTarget = ownerHeroId === targetHeroId;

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
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`truncate font-display text-xs font-bold ${rInfo.textClass}`}
                                >
                                  {inspectedTpl.nameThai}
                                </span>
                                <span className="rounded border border-[#E6C786]/40 bg-[#090D18] px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                  +{inspectedGear.level}
                                  {inspectedGear.limitBroken ? ' LB' : ''}
                                </span>
                                {ownerHeroId && (
                                  <span
                                    className={`inline-flex max-w-full items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold ${
                                      isWornByTarget
                                        ? 'border-emerald-400/60 bg-emerald-950/85 text-emerald-200'
                                        : 'border-amber-400/55 bg-amber-950/85 text-amber-200'
                                    }`}
                                  >
                                    <HeroPortraitFrame
                                      heroId={ownerHeroId}
                                      size={14}
                                      showRarityTag={false}
                                    />
                                    <span className="truncate">
                                      {isWornByTarget
                                        ? 'กำลังสวมใส่'
                                        : `สวมใส่โดย: ${ownerName}`}
                                    </span>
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
                                  if (isWornByTarget) {
                                    onUnequipGear(inspectedGear.uid);
                                  } else {
                                    requestEquipGear(inspectedGear, targetHeroId);
                                  }
                                }}
                                className="rounded border border-sky-400/50 bg-sky-950/60 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-900/70"
                              >
                                {isWornByTarget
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
                                {mat.qtyLabel ?? `x${mat.qty.toLocaleString()}`}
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
                                  onSwitchTab?.(mat.targetTab ?? 'Heroes');
                                }}
                                className="w-full rounded border border-[#E6C786]/45 bg-[#1B223C] py-0.5 text-[10px] font-semibold text-[#FFF2CC] hover:border-[#E6C786]"
                              >
                                {mat.actionLabel ?? 'ใช้'}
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
                          const ownerHeroId = getGearOwnerHeroId(gear, profile.ownedHeroes);
                          const ownerName = ownerHeroId
                            ? HEROES[ownerHeroId]?.nameThai ?? ownerHeroId
                            : null;
                          const isShaking = shakingGearUid === gear.uid;
                          const targetHeroId =
                            selectedTraitHeroId && profile.ownedHeroes[selectedTraitHeroId]
                              ? selectedTraitHeroId
                              : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0];
                          const isWornByTarget = ownerHeroId === targetHeroId;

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
                              key={gear.instanceId || gear.uid}
                              onClick={() => setSelectedBagGearUid(gear.uid)}
                              className={`relative flex cursor-pointer flex-col items-center justify-between gap-1 rounded-lg border p-1.5 text-center transition-all ${
                                isSelected
                                  ? 'border-[#FFF2CC] bg-[#1D2442] ring-1 ring-[#E6C786]/70'
                                  : `${rarity.borderClass} bg-[#111629] hover:bg-[#171E36]`
                              } ${rarityGlow} ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                              title={`${tpl.nameThai} +${gear.level} · ${formatGearStatSummary(gear)}${ownerName ? ` · สวมใส่โดย: ${ownerName}` : ''}`}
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

                              {/* Equipped Owner Pill Badge / Slot indicator */}
                              {ownerHeroId ? (
                                <div
                                  className={`inline-flex max-w-full items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold ${
                                    isWornByTarget
                                      ? 'border-emerald-400/60 bg-emerald-950/85 text-emerald-200'
                                      : 'border-amber-400/55 bg-amber-950/85 text-amber-200'
                                  }`}
                                >
                                  <HeroPortraitFrame
                                    heroId={ownerHeroId}
                                    size={13}
                                    showRarityTag={false}
                                  />
                                  <span className="truncate">
                                    {isWornByTarget
                                      ? 'กำลังสวมใส่'
                                      : `สวมใส่โดย: ${ownerName}`}
                                  </span>
                                </div>
                              ) : (
                                <div className="w-full truncate text-[9px] text-slate-400">
                                  {GEAR_SLOT_TYPE_INFO[tpl.slotType].shortThai}
                                </div>
                              )}

                              {/* Slim Action Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBagGearUid(gear.uid);
                                  if (needsLB) {
                                    onLimitBreakGear(gear.uid);
                                  } else if (ownerHeroId) {
                                    if (!isAtMax) handleTriggerEnhance(gear.uid);
                                    else onUnequipGear(gear.uid);
                                  } else if (targetHeroId) {
                                    requestEquipGear(gear, targetHeroId);
                                  }
                                }}
                                className={`w-full rounded border py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                  needsLB
                                    ? 'border-amber-400/70 bg-amber-600/35 text-amber-100'
                                    : ownerHeroId
                                      ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                                      : 'border-[#E6C786]/60 bg-amber-600/25 text-[#FFF2CC] hover:bg-amber-600/40'
                                }`}
                              >
                                {needsLB
                                  ? 'ปลดลิมิต'
                                  : ownerHeroId
                                    ? isAtMax
                                      ? 'ถอด'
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
                            <span className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-white shadow whitespace-nowrap">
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
                          <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
                            <span className="text-fuchsia-300">UR {limRates.UR}% (อัปเรท 75%)</span>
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
                              NORMAL BANNER · {HERO_LIST.filter((h) => !h.gachaExcluded && h.rarity !== 'SECRET').length} GACHA HEROES
                            </span>
                          </div>
                          <h3 className="mt-0.5 truncate font-display text-base font-bold text-white sm:text-lg">
                            ตู้ปกติ: อัญเชิญรวมฮีโร่อนิเมะ {HERO_LIST.filter((h) => !h.gachaExcluded && h.rarity !== 'SECRET').length} ตัว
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
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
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
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setShowGachaRateInfo(true);
                        }}
                        className="flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap shrink-0"
                      >
                        <Info className="h-3 w-3" />
                        อัตราการสุ่ม
                      </button>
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
                  </div>

                  {showGachaRateInfo && (
                    <div
                      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
                      onClick={() => setShowGachaRateInfo(false)}
                    >
                      <div
                        className="w-full max-w-md rounded-2xl border border-amber-400/45 bg-slate-950/95 p-4 shadow-[0_0_40px_rgba(0,0,0,0.85)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                          <div className="flex items-center gap-2">
                            <Info className="h-4 w-4 text-amber-300" />
                            <h4 className="font-display text-sm font-bold text-amber-100">
                              อัตราการสุ่มกาชา (Gacha Drop Rates)
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowGachaRateInfo(false)}
                            className="rounded-lg border border-white/10 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="space-y-2">
                          {(
                            [
                              {
                                rarity: 'UR' as RarityType,
                                rate: stdRates.UR,
                                count: getGachaPoolByRarity('UR').length,
                                note: 'การันตีทุก 150 โรล · ตู้ลิมิเต็ดตัวเด่น 75% / อื่นๆ 25%',
                                barClass: 'from-rose-500 via-fuchsia-500 to-amber-400',
                              },
                              {
                                rarity: 'SSR' as RarityType,
                                rate: stdRates.SSR,
                                count: getGachaPoolByRarity('SSR').length,
                                note: 'การันตีทุก 50 โรล · รวม จักรพรรดินีเพลิงสุริยัน ออโรร่า',
                                barClass: 'from-amber-500 to-yellow-300',
                              },
                              {
                                rarity: 'SR' as RarityType,
                                rate: stdRates.SR,
                                count: getGachaPoolByRarity('SR').length,
                                note: 'การันตี SR+ อย่างน้อย 1 ตัว เมื่อสุ่ม x10',
                                barClass: 'from-purple-500 to-fuchsia-400',
                              },
                              {
                                rarity: 'R' as RarityType,
                                rate: stdRates.R,
                                count: getGachaPoolByRarity('R').length,
                                note: 'ฮีโร่เริ่มต้นหลากหลายอาชีพครบทั้ง 6 คลาส',
                                barClass: 'from-sky-500 to-cyan-300',
                              },
                            ] as const
                          ).map((row) => (
                            <div
                              key={row.rarity}
                              className="rounded-xl border border-white/10 bg-slate-900/80 p-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <RarityBadge rarity={row.rarity} compact />
                                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                                    ({row.count} ตัวในตู้)
                                  </span>
                                </div>
                                <span className="font-mono text-sm font-black text-white tabular-nums">
                                  {row.rate}%
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-950">
                                <div
                                  className={`h-full rounded-full bg-gradient-to-r ${row.barClass}`}
                                  style={{ width: `${Math.max(4, row.rate)}%` }}
                                />
                              </div>
                              <div className="mt-1 text-[10.5px] text-slate-400">{row.note}</div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/25 p-2.5 text-[10.5px] leading-relaxed text-rose-200/90">
                          <strong>หมายเหตุตัวละครพิเศษ:</strong> ฮีโร่ระดับ{' '}
                          <span className="font-bold text-rose-300">SECRET (ลูลูช วิทาเนีย)</span>{' '}
                          รับได้จากกิจกรรมพิเศษเท่านั้น และ{' '}
                          <span className="font-bold text-amber-300">โกคู (God) UR</span>{' '}
                          รับได้จากระบบวิวัฒนาการ (Evolution) หรือโค้ด <span className="font-mono font-bold">GOD</span>{' '}
                          เท่านั้น (ไม่อยู่ในตู้สุ่มกาชา)
                        </div>
                      </div>
                    </div>
                  )}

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
                  currentInfiniteWave={currentInfiniteWave}
                  totalSquadCP={totalSquadCP}
                  onSwitchMode={onSwitchMode}
                  onRestartInfiniteWave1={onRestartInfiniteWave1}
                  onStartStoryStage={onStartStoryStage}
                  onStartElementalRaid={onStartElementalRaid}
                  onStartLightEvoDungeon={onStartLightEvoDungeon}
                  onStartGearDungeon={onStartGearDungeon}
                  onSweepStoryStage={onSweepStoryStage}
                  onSweepLightEvoDungeon={onSweepLightEvoDungeon}
                  onSweepGearDungeon={onSweepGearDungeon}
                  onBuyEvoKey={onBuyEvoKey}
                  onResetSave={onResetSave}
                  onClose={onClose}
                />
              )}

              {/* ================= OVERHAULED QUESTS TAB (REPEATABLE / MILESTONES / DAILY) ================= */}
              {activeTab === 'Quests' && (() => {
                const freshProfile = refreshQuestResets(profile);
                const tabCounts = getQuestTabClaimableCounts(freshProfile);
                const rep = getRepeatableQuestMetrics(freshProfile);
                const claimAllPreview = claimAllReadyQuests(freshProfile);
                const onlineSecs = Math.max(0, Math.floor(freshProfile.onlineSecondsToday ?? 0));

                const formatCompactDmg = (val: number): string => {
                  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
                  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
                  if (val >= 1_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
                  return val.toLocaleString();
                };

                const formatMMSS = (sec: number): string => {
                  const s = Math.max(0, Math.floor(sec));
                  const hh = Math.floor(s / 3600);
                  const mm = Math.floor((s % 3600) / 60);
                  const ss = s % 60;
                  if (hh > 0) {
                    return `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
                  }
                  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
                };

                const claimedMilestones = freshProfile.quests.milestoneClaimedIds ?? [];
                const claimedOnline = freshProfile.quests.onlineDailyClaimedIds ?? [];

                const dmgProgressClamped = Math.min(rep.damageTierSpec.target, rep.totalDamage);
                const dmgPct = Math.min(
                  100,
                  Math.round((dmgProgressClamped / Math.max(1, rep.damageTierSpec.target)) * 100)
                );

                return (
                  <div className="space-y-3">
                    {/* Header: 3 Quest Category Tabs + Prominent Claim All CTA */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setQuestTab('repeatable');
                          }}
                          className={`gui-float-btn relative flex items-center gap-1.5 border-b-2 bg-transparent pb-1 text-xs font-bold whitespace-nowrap shadow-none ${
                            questTab === 'repeatable'
                              ? 'border-amber-400 text-amber-200'
                              : 'border-transparent text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-amber-300" />
                          <span>เควสต่อเนื่อง</span>
                          {tabCounts.repeatable > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                              {tabCounts.repeatable}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setQuestTab('milestones');
                          }}
                          className={`gui-float-btn relative flex items-center gap-1.5 border-b-2 bg-transparent pb-1 text-xs font-bold whitespace-nowrap shadow-none ${
                            questTab === 'milestones'
                              ? 'border-amber-400 text-amber-200'
                              : 'border-transparent text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <Award className="h-3.5 w-3.5 text-sky-300" />
                          <span>เควสความสำเร็จ</span>
                          {tabCounts.milestones > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                              {tabCounts.milestones}
                            </span>
                          )}
                        </button>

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
                          {tabCounts.daily > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                              {tabCounts.daily}
                            </span>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <ChamferButton
                          variant="confirm"
                          shimmer={claimAllPreview.claimedCount > 0}
                          disabled={claimAllPreview.claimedCount <= 0}
                          innerClassName="px-3 py-1 text-[11px] whitespace-nowrap"
                          onClick={() => {
                            soundFX.playConfirmChime();
                            onClaimAllQuests();
                          }}
                        >
                          <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                          <span>
                            {claimAllPreview.gemsGained > 0
                              ? `รับทั้งหมด (+${claimAllPreview.gemsGained.toLocaleString()} เพชร)`
                              : 'รับทั้งหมด'}
                          </span>
                        </ChamferButton>
                      </div>
                    </div>

                    {/* ==================== TAB 1: REPEATABLE QUESTS (เควสต่อเนื่อง) ==================== */}
                    {questTab === 'repeatable' && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-[#0D1120] px-2.5 py-1.5 text-[11px] text-slate-300">
                          <span className="flex items-center gap-1.5 font-bold text-amber-200">
                            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                            ทำซ้ำได้เรื่อยๆ รับเพชรได้ตลอดไม่มีขีดจำกัด (ขั้นต่ำ 50 เพชร/รอบ)
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                            ดาเมจรวม {formatCompactDmg(rep.totalDamage)} · ดันเจี้ยน {rep.dungeonClears.toLocaleString()} · สังหาร {rep.totalKills.toLocaleString()}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {/* Card 1: นักรบผู้บ้าคลั่ง (Cumulative Damage Scaling Loop) */}
                          {(() => {
                            const canClaim = rep.readyDamageTiers > 0;
                            const tierNum = (freshProfile.quests.damageTierClaimed ?? 0) + 1;
                            return (
                              <div
                                className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                                  canClaim
                                    ? 'border-[#E6C786] bg-gradient-to-br from-[#231D3A] via-[#171C34] to-[#111528] shadow-[0_0_14px_rgba(230,199,134,0.25)]'
                                    : 'border-slate-800 bg-[#12182C]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                                        นักรบผู้บ้าคลั่ง
                                      </span>
                                      <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                                        ขั้น {tierNum}
                                      </span>
                                      {rep.readyDamageTiers > 1 && (
                                        <span className="rounded bg-rose-600/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                          +{rep.readyDamageTiers} ขั้นพร้อมรับ!
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-slate-400">
                                      ทำดาเมจรวมทุกการต่อสู้ถึง {formatCompactDmg(rep.damageTierSpec.target)} (ปรับเป้าอัตโนมัติ)
                                    </div>
                                    <div className="mt-1.5 flex items-center gap-2">
                                      <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                                        <div
                                          className={`h-full transition-all duration-200 ${
                                            canClaim
                                              ? 'bg-gradient-to-r from-amber-500 to-[#FFF2CC]'
                                              : 'bg-gradient-to-r from-rose-500 to-orange-400'
                                          }`}
                                          style={{ width: `${dmgPct}%` }}
                                        />
                                      </div>
                                      <span className="shrink-0 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                                        {formatCompactDmg(dmgProgressClamped)}/{formatCompactDmg(rep.damageTierSpec.target)}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                    <span className="inline-flex items-center gap-1 text-sky-200">
                                      <CurrencyKitIcon kind="gem" size={14} />+{rep.damageTierSpec.rewardGems}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-end">
                                  {canClaim ? (
                                    <ChamferButton
                                      variant="confirm"
                                      shimmer
                                      innerClassName="px-3 py-1 text-xs"
                                      onClick={() => {
                                        soundFX.playConfirmChime();
                                        onClaimQuest('repeatable', 'repeatable_damage');
                                      }}
                                    >
                                      <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                      <span>รับรางวัล (+{rep.damageTierSpec.rewardGems})</span>
                                    </ChamferButton>
                                  ) : (
                                    <span className="rounded-md border border-slate-700/80 bg-[#0D1120] px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                                      กำลังสะสมดาเมจ ({dmgPct}%)
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Cards 2–4: นักล่าดันเจี้ยน / ผู้พิชิตศัตรู / นักสุ่มผู้มั่งคั่ง */}
                          {REPEATABLE_LOOP_QUESTS.map((rq) => {
                            const totalVal =
                              rq.id === 'repeatable_dungeon'
                                ? rep.dungeonClears
                                : rq.id === 'repeatable_kills'
                                  ? rep.totalKills
                                  : rep.totalPulls;
                            const claimedLoops =
                              rq.id === 'repeatable_dungeon'
                                ? (freshProfile.quests.dungeonLoopClaimed ?? 0)
                                : rq.id === 'repeatable_kills'
                                  ? (freshProfile.quests.killsLoopClaimed ?? 0)
                                  : (freshProfile.quests.summonsLoopClaimed ?? 0);
                            const readyLoops =
                              rq.id === 'repeatable_dungeon'
                                ? rep.readyDungeonLoops
                                : rq.id === 'repeatable_kills'
                                  ? rep.readyKillLoops
                                  : rep.readySummonLoops;

                            const currentInCycle = Math.max(0, totalVal - claimedLoops * rq.stepTarget);
                            const clamped = Math.min(rq.stepTarget, currentInCycle);
                            const pct = Math.min(
                              100,
                              Math.round((clamped / Math.max(1, rq.stepTarget)) * 100)
                            );
                            const canClaim = readyLoops > 0;
                            const totalClaimGems = Math.max(1, readyLoops) * rq.rewardGems;

                            return (
                              <div
                                key={rq.id}
                                className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                                  canClaim
                                    ? 'border-[#E6C786] bg-gradient-to-br from-[#231D3A] via-[#171C34] to-[#111528] shadow-[0_0_14px_rgba(230,199,134,0.25)]'
                                    : 'border-slate-800 bg-[#12182C]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                                        {rq.titleThai}
                                      </span>
                                      <span className="rounded border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-200">
                                        รับแล้ว {claimedLoops} รอบ
                                      </span>
                                      {readyLoops > 1 && (
                                        <span className="rounded bg-rose-600/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                          พร้อมรับ ×{readyLoops} รอบ!
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-slate-400">
                                      {rq.subtitleThai}
                                    </div>
                                    <div className="mt-1.5 flex items-center gap-2">
                                      <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                                        <div
                                          className={`h-full transition-all duration-200 ${
                                            canClaim
                                              ? 'bg-gradient-to-r from-amber-500 to-[#FFF2CC]'
                                              : 'bg-gradient-to-r from-sky-600 to-cyan-400'
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                      <span className="shrink-0 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                                        {clamped.toLocaleString()}/{rq.stepTarget.toLocaleString()}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                    <span className="inline-flex items-center gap-1 text-sky-200">
                                      <CurrencyKitIcon kind="gem" size={14} />+{rq.rewardGems}/รอบ
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                    สะสมทั้งหมด {totalVal.toLocaleString()}
                                  </span>
                                  {canClaim ? (
                                    <ChamferButton
                                      variant="confirm"
                                      shimmer
                                      innerClassName="px-3 py-1 text-xs"
                                      onClick={() => {
                                        soundFX.playConfirmChime();
                                        onClaimQuest('repeatable', rq.id);
                                      }}
                                    >
                                      <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                      <span>
                                        รับรางวัล (+{totalClaimGems.toLocaleString()})
                                      </span>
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
                    )}

                    {/* ==================== TAB 2: STORY MILESTONES (เควสความสำเร็จ) ==================== */}
                    {questTab === 'milestones' && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-400/25 bg-[#0D1120] px-2.5 py-1.5 text-[11px] text-slate-300">
                          <span className="flex items-center gap-1.5 font-bold text-sky-200">
                            <Crown className="h-3.5 w-3.5 text-amber-300" />
                            ภารกิจความสำเร็จ: พิชิตบอสด่านสตอรี่บทที่ 1 ถึง 10 ครั้งแรก
                          </span>
                          <span className="font-mono text-[10px] text-emerald-300 tabular-nums">
                            รับแล้ว {claimedMilestones.length}/{STORY_MILESTONE_QUESTS.length} บท
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {STORY_MILESTONE_QUESTS.map((ms) => {
                            const unlocked = isStoryMilestoneUnlockedByClear(freshProfile, ms.chapter);
                            const isClaimed = claimedMilestones.includes(ms.id);
                            const canClaim = unlocked && !isClaimed;
                            const pct = unlocked ? 100 : 0;

                            return (
                              <div
                                key={ms.id}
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
                                    <div className="flex items-center gap-1.5">
                                      <span className="rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                                        {ms.stageId}
                                      </span>
                                      <span className="truncate font-display text-xs font-bold text-[#FFF2CC] sm:text-sm">
                                        {ms.titleThai}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                      {ms.subtitleThai}
                                    </div>
                                    <div className="mt-1.5 flex items-center gap-2">
                                      <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                                        <div
                                          className={`h-full transition-all duration-200 ${
                                            isClaimed
                                              ? 'bg-emerald-500'
                                              : canClaim
                                                ? 'bg-gradient-to-r from-amber-500 to-[#FFF2CC]'
                                                : 'bg-slate-700'
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                      <span className="shrink-0 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                                        {unlocked ? '1/1' : '0/1'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                    <span className="inline-flex items-center gap-1 text-sky-200">
                                      <CurrencyKitIcon kind="gem" size={14} />+{ms.rewardGems}
                                    </span>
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
                                        onClaimQuest('milestones', ms.id);
                                      }}
                                    >
                                      <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                      <span>รับรางวัล</span>
                                    </ChamferButton>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#0D1120] px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                                      <Lock className="h-3 w-3" />
                                      ยังไม่ผ่านด่าน {ms.stageId}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* ==================== TAB 3: DAILY QUESTS & ONLINE TIMER (เควสรายวัน) ==================== */}
                    {questTab === 'daily' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-[#0D1120] px-2.5 py-1.5 text-[11px]">
                          <span className="flex items-center gap-1.5 font-bold text-emerald-300">
                            <Clock className="h-3.5 w-3.5 text-amber-300" />
                            <span>เวลาออนไลน์วันนี้:</span>
                            <span className="font-mono text-xs text-white tabular-nums">
                              {formatMMSS(onlineSecs)}
                            </span>
                          </span>
                          <span className="text-[10.5px] text-slate-400">
                            รีเซ็ตอัตโนมัติทุกวันเวลา 00:00 น. · ทุกภารกิจแจกขั้นต่ำ 50 เพชร!
                          </span>
                        </div>

                        {/* Section A: Online Daily Tiered Quests (5 / 15 / 30 / 60 min) */}
                        <div className="space-y-1.5">
                          <div className="font-display text-[11px] font-bold text-amber-200">
                            ออนไลน์ต่อเนื่องประจำวัน (5 / 15 / 30 / 60 นาที)
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {ONLINE_DAILY_QUESTS.map((oq) => {
                              const clampedSec = Math.min(oq.targetSeconds, onlineSecs);
                              const pct = Math.min(
                                100,
                                Math.round((clampedSec / Math.max(1, oq.targetSeconds)) * 100)
                              );
                              const isClaimed = claimedOnline.includes(oq.id);
                              const canClaim = onlineSecs >= oq.targetSeconds && !isClaimed;

                              return (
                                <div
                                  key={oq.id}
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
                                        {oq.titleThai}
                                      </div>
                                      <div className="mt-1 flex items-center gap-2">
                                        <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                                          <div
                                            className={`h-full transition-all duration-200 ${
                                              isClaimed
                                                ? 'bg-emerald-500'
                                                : canClaim
                                                  ? 'bg-gradient-to-r from-amber-500 to-[#FFF2CC]'
                                                  : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                            }`}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                        <span className="shrink-0 font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                                          {formatMMSS(clampedSec)}/{formatMMSS(oq.targetSeconds)}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                      <span className="inline-flex items-center gap-1 text-sky-200">
                                        <CurrencyKitIcon kind="gem" size={14} />+{oq.rewardGems}
                                      </span>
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
                                          onClaimQuest('daily', oq.id);
                                        }}
                                      >
                                        <Gift className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                        <span>รับรางวัล</span>
                                      </ChamferButton>
                                    ) : (
                                      <span className="rounded-md border border-slate-700/80 bg-[#0D1120] px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                                        กำลังออนไลน์ ({pct}%)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Section B: Daily Action Quests (ALL >= 50 Gems) */}
                        <div className="space-y-1.5">
                          <div className="font-display text-[11px] font-bold text-sky-200">
                            ภารกิจประจำวัน
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {DAILY_QUESTS.map((q) => {
                              const rawVal = freshProfile.quests.dailyProgress[q.metric] ?? 0;
                              const clamped = Math.min(q.target, rawVal);
                              const pct = Math.min(
                                100,
                                Math.round((clamped / Math.max(1, q.target)) * 100)
                              );
                              const isClaimed = freshProfile.quests.dailyClaimedIds.includes(q.id);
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

                                    <div className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border border-[#E6C786]/30 bg-[#0A0E1B] px-2 py-1 font-mono text-[11px] font-bold tabular-nums">
                                      <span className="inline-flex items-center gap-1 text-sky-200">
                                        <CurrencyKitIcon kind="gem" size={14} />+{q.rewardGems.toLocaleString()}
                                      </span>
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
                                          onClaimQuest('daily', q.id);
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
                      </div>
                    )}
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
                          if (res.unlockedAllHeroes) {
                            soundFX.playWaveClear();
                            setAdminUnlockCelebration({
                              totalHeroes: HERO_LIST.length,
                              newlyUnlockedCount: res.newlyUnlockedCount ?? 0,
                            });
                          } else if (res.unlockedHeroId) {
                            const unlockedRarity = HEROES[res.unlockedHeroId]?.rarity ?? 'UR';
                            soundFX.playSummonShatter(unlockedRarity);
                            soundFX.playWaveClear();
                            setHeroCodeCelebration({
                              heroId: res.unlockedHeroId,
                              isDuplicate: Boolean(res.isDuplicate),
                            });
                          } else {
                            soundFX.playConfirmChime();
                          }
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

              {/* ==================== LIVE ONLINE LEADERBOARD TAB ==================== */}
              {activeTab === 'Leaderboard' && (() => {
                const isLoggedIn = Boolean(authSession?.id);
                const myDisplayName =
                  profile.playerName?.trim() || authSession?.username?.trim() || GUEST_DISPLAY_NAME;
                const myAvatarHeroId = resolvePlayerAvatarHeroId(profile);
                const myHighestInfWave = Math.max(1, profile.highestInfiniteWave || 1);
                const myStoryLabel = `${profile.maxStoryChapter || 1}-${profile.maxStoryStage || 1}`;
                const myRankIdx = isLoggedIn
                  ? leaderboardEntries.findIndex(
                      (entry) => entry.isCurrentPlayer || entry.userId === authSession?.id
                    )
                  : -1;
                const myRankLabel = myRankIdx >= 0 ? `#${myRankIdx + 1}` : '-';

                const formatCompactCP = (cp: number): string => {
                  if (cp >= 1_000_000) return `${(cp / 1_000_000).toFixed(2)}M`;
                  if (cp >= 10_000) return `${(cp / 1_000).toFixed(1)}K`;
                  return cp.toLocaleString();
                };

                const submitPlayerNameEdit = async () => {
                  setPlayerNameError(null);
                  setSavingPlayerName(true);
                  try {
                    const res = await onUpdatePlayerName(playerNameDraft);
                    if (!res.ok) {
                      setPlayerNameError(res.error ?? 'ไม่สามารถเปลี่ยนชื่อได้');
                      return;
                    }
                    soundFX.playConfirmChime();
                    setIsEditingPlayerName(false);
                  } finally {
                    setSavingPlayerName(false);
                  }
                };

                return (
                  <div className="space-y-2.5">
                    {/* Guest Prompt Banner when not signed in */}
                    {!isLoggedIn && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/55 bg-gradient-to-r from-amber-950/65 via-[#1A1632] to-slate-900/90 px-3 py-2.5 shadow-[0_0_18px_rgba(245,158,11,0.16)]">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15">
                            <LogIn className="h-4 w-4 text-amber-300" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-xs font-extrabold text-amber-200 sm:text-sm">
                              กรุณาล็อกอิน Google เพื่อบันทึกอันดับออนไลน์
                            </p>
                            <p className="text-[10.5px] text-slate-300">
                              ผู้เล่น Guest สามารถดูอันดับ Top 50 แบบเรียลไทม์ได้ แต่ต้องเข้าสู่ระบบเพื่อบันทึกสถิติขึ้นตารางอันดับ
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {isSupabaseConfigured && (
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                onGoogleLogin();
                              }}
                              className="ui-spring-btn flex items-center gap-1.5 rounded-lg border border-white/25 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-slate-900 shadow hover:bg-slate-100"
                            >
                              <span>ล็อกอิน Google</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              onOpenAuthModal();
                            }}
                            className="ui-spring-btn rounded-lg border border-[#E6C786]/65 bg-[#1B223D] px-2.5 py-1.5 text-[11px] font-bold text-[#FFF2CC] hover:border-[#E6C786]"
                          >
                            เข้าสู่ระบบ
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Current Player Profile Summary + Online Status + Edit Name */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6C786]/40 bg-gradient-to-r from-[#1A1D35] via-[#13182B] to-[#111526] px-3 py-2.5">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E6C786]/50 bg-[#0A0E1B]">
                          <PixelHeroSprite
                            heroId={myAvatarHeroId}
                            size={44}
                            facing="right"
                            animated
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          {isEditingPlayerName ? (
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <input
                                  type="text"
                                  maxLength={20}
                                  value={playerNameDraft}
                                  onChange={(e) => setPlayerNameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') void submitPlayerNameEdit();
                                    if (e.key === 'Escape') {
                                      setIsEditingPlayerName(false);
                                      setPlayerNameError(null);
                                    }
                                  }}
                                  placeholder="กรอกชื่อผู้เล่น (2-20 ตัวอักษร)"
                                  autoFocus
                                  className="w-44 rounded-lg border border-[#E6C786]/65 bg-[#090D18] px-2.5 py-1 text-xs font-bold text-white outline-none focus:border-[#E6C786] sm:w-56 select-text"
                                />
                                <button
                                  type="button"
                                  disabled={savingPlayerName}
                                  onClick={() => void submitPlayerNameEdit()}
                                  className="ui-spring-btn rounded-lg border border-emerald-400/60 bg-emerald-600/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                                >
                                  {savingPlayerName ? 'กำลังบันทึก...' : 'บันทึก'}
                                </button>
                                <button
                                  type="button"
                                  disabled={savingPlayerName}
                                  onClick={() => {
                                    setIsEditingPlayerName(false);
                                    setPlayerNameError(null);
                                  }}
                                  className="rounded-lg border border-slate-600 bg-slate-800/80 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                              {playerNameError && (
                                <p className="text-[10.5px] font-semibold text-rose-300">
                                  {playerNameError}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isLoggedIn ? (
                                <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                              ) : (
                                <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              )}
                              <span className="truncate font-display text-xs font-extrabold text-[#FFF2CC] sm:text-sm">
                                {myDisplayName}
                              </span>
                              {isLoggedIn && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPlayerNameDraft(myDisplayName);
                                    setPlayerNameError(null);
                                    setIsEditingPlayerName(true);
                                  }}
                                  className="ui-spring-btn inline-flex items-center gap-1 rounded-md border border-[#E6C786]/45 bg-[#1B223D] px-2 py-0.5 text-[10px] font-bold text-[#E6C786] hover:border-[#E6C786] hover:text-[#FFF2CC]"
                                >
                                  <Pencil className="h-2.5 w-2.5" />
                                  <span>เปลี่ยนชื่อผู้เล่น</span>
                                </button>
                              )}
                            </div>
                          )}

                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10.5px] text-slate-300 tabular-nums">
                            <span>
                              อันดับ <strong className="text-[#E6C786]">{myRankLabel}</strong>
                            </span>
                            <span className="text-[#E6C786]/35">·</span>
                            <span>
                              Wave สูงสุด <strong className="text-sky-200">{myHighestInfWave.toLocaleString()}</strong>
                            </span>
                            <span className="text-[#E6C786]/35">·</span>
                            <span>
                              เนื้อเรื่อง <strong className="text-amber-200">ด่าน {myStoryLabel}</strong>
                            </span>
                            <span className="text-[#E6C786]/35">·</span>
                            <span title={totalSquadCP.toLocaleString()}>
                              พลังรบ <strong className="text-emerald-300">{formatCompactCP(totalSquadCP)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {leaderboardSource === 'online' && isSupabaseConfigured && (
                          <span className="hidden items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-950/60 px-2 py-1 font-mono text-[10px] font-bold text-emerald-300 sm:inline-flex">
                            <Wifi className="h-3 w-3" />
                            <span>LIVE</span>
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={leaderboardLoading}
                          onClick={() => {
                            soundFX.playUiClick();
                            onRefreshLeaderboard();
                          }}
                          className="ui-spring-btn flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E6C786]/55 bg-[#182038] px-2.5 py-1.5 text-[11px] font-bold text-[#FFF2CC] hover:border-[#E6C786] disabled:opacity-55"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 text-[#E6C786] ${leaderboardLoading ? 'animate-spin' : ''}`}
                          />
                          <span>{leaderboardLoading ? 'กำลังโหลด...' : 'รีเฟรชอันดับ'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Sort Tabs: คลื่นสูงสุด (highest_wave DESC) vs พลังรบสูงสุด (squad_power DESC) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onChangeLeaderboardSort('highest_wave');
                          }}
                          className={`ui-spring-btn flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                            leaderboardSortBy === 'highest_wave'
                              ? 'ui-gold-bevel text-[#FFF2CC]'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5 text-amber-300" />
                          <span>คลื่นสูงสุด (Infinite Wave)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onChangeLeaderboardSort('squad_power');
                          }}
                          className={`ui-spring-btn flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                            leaderboardSortBy === 'squad_power'
                              ? 'ui-gold-bevel text-[#FFF2CC]'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <Sword className="h-3.5 w-3.5 text-emerald-300" />
                          <span>พลังรบสูงสุด (Squad Power)</span>
                        </button>
                      </div>

                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        แสดง Top 50 จากผู้เล่นทั้งหมด {leaderboardTotalCount.toLocaleString()} คน
                      </span>
                    </div>

                    {leaderboardError && (
                      <div className="rounded-lg border border-rose-500/45 bg-rose-950/45 px-3 py-2 text-[11px] text-rose-200">
                        ไม่สามารถโหลดข้อมูลจาก Supabase: {leaderboardError}
                      </div>
                    )}

                    {/* Top 50 Ranked List */}
                    <div className="overflow-hidden rounded-xl border border-[#E6C786]/25 bg-[#0C1020]">
                      <div className="grid grid-cols-[54px_1fr_82px_74px_92px] items-center gap-1 border-b border-[#E6C786]/20 bg-[#12182D] px-3 py-2 font-mono text-[10px] font-bold text-slate-400">
                        <span>อันดับ</span>
                        <span>ผู้เล่น</span>
                        <span className="text-right">คลื่นสูงสุด</span>
                        <span className="hidden text-right sm:block">เนื้อเรื่อง</span>
                        <span className="text-right">พลังรบ</span>
                      </div>

                      {leaderboardLoading && leaderboardEntries.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                          กำลังดึงข้อมูลอันดับผู้เล่นออนไลน์จาก Supabase...
                        </div>
                      ) : leaderboardEntries.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                          ยังไม่มีข้อมูลอันดับออนไลน์ — ล็อกอินแล้วเคลียร์ด่านเพื่อขึ้นเป็นอันดับ #1!
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-800/75">
                          {leaderboardEntries.map((entry, idx) => {
                            const rank = idx + 1;
                            const isMe = Boolean(
                              entry.isCurrentPlayer || (authSession?.id && entry.userId === authSession.id)
                            );
                            const safeAvatarId = HEROES[entry.avatarHeroId]
                              ? entry.avatarHeroId
                              : 'GoldenWarrior';
                            const storyLabel = formatStoryChapterStageLabel(entry.highestChapter);
                            const rowBg =
                              rank === 1
                                ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/6 to-transparent'
                                : rank === 2
                                  ? 'bg-gradient-to-r from-slate-300/16 via-slate-400/5 to-transparent'
                                  : rank === 3
                                    ? 'bg-gradient-to-r from-orange-500/18 via-orange-500/5 to-transparent'
                                    : isMe
                                      ? 'bg-sky-500/12'
                                      : 'hover:bg-slate-800/35';

                            return (
                              <div
                                key={`${entry.userId}-${idx}`}
                                className={`grid grid-cols-[54px_1fr_82px_74px_92px] items-center gap-1 px-3 py-2 text-xs transition-colors ${rowBg} ${
                                  isMe ? 'ring-1 ring-inset ring-sky-400/45' : ''
                                }`}
                              >
                                {/* Rank Medal (#1 / #2 / #3 / #N) */}
                                <div className="flex items-center gap-1 font-mono font-bold tabular-nums">
                                  {rank === 1 ? (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.35)]">
                                      <Crown className="h-3.5 w-3.5 text-amber-300" />
                                      <span>#1</span>
                                    </span>
                                  ) : rank === 2 ? (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-300/45 bg-slate-400/15 px-1.5 py-0.5 text-[11px] text-slate-100">
                                      <Award className="h-3.5 w-3.5 text-slate-200" />
                                      <span>#2</span>
                                    </span>
                                  ) : rank === 3 ? (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-orange-400/45 bg-orange-500/15 px-1.5 py-0.5 text-[11px] text-orange-200">
                                      <Award className="h-3.5 w-3.5 text-orange-300" />
                                      <span>#3</span>
                                    </span>
                                  ) : (
                                    <span className="pl-1 text-[11px] text-slate-400">#{rank}</span>
                                  )}
                                </div>

                                {/* Pixel Avatar + Player Name */}
                                <div className="flex min-w-0 items-center gap-2 pr-1">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-slate-950/90">
                                    <PixelHeroSprite
                                      heroId={safeAvatarId}
                                      size={34}
                                      facing="right"
                                      animated={rank <= 3 || isMe}
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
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
                                        {entry.playerName || 'ผู้กล้า'}
                                      </span>
                                      {isMe && (
                                        <span className="shrink-0 rounded bg-sky-500/20 px-1 py-0.5 font-mono text-[9.5px] font-bold text-sky-300">
                                          คุณ
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 sm:hidden">
                                      <span>ด่าน {storyLabel}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Highest Infinite Wave */}
                                <div className="text-right font-mono text-xs font-bold tabular-nums">
                                  <span
                                    className={
                                      leaderboardSortBy === 'highest_wave'
                                        ? rank === 1
                                          ? 'text-amber-300'
                                          : 'text-sky-200'
                                        : 'text-slate-300'
                                    }
                                  >
                                    Wave {entry.highestWave.toLocaleString()}
                                  </span>
                                </div>

                                {/* Highest Story Stage */}
                                <div className="hidden text-right font-mono text-[11px] font-bold text-amber-200/90 tabular-nums sm:block">
                                  ด่าน {storyLabel}
                                </div>

                                {/* Formatted Squad Power */}
                                <div
                                  title={entry.squadPower.toLocaleString()}
                                  className="text-right font-mono text-xs font-bold tabular-nums"
                                >
                                  <span
                                    className={
                                      leaderboardSortBy === 'squad_power'
                                        ? rank === 1
                                          ? 'text-amber-300'
                                          : 'text-emerald-300'
                                        : 'text-emerald-200/90'
                                    }
                                  >
                                    {formatCompactCP(entry.squadPower)}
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

              {/* ================= SPECIAL EVENTS HUB (TWO-PANE LEFT SIDEBAR) ================= */}
              {activeTab === 'Events' && (() => {
                const lelouch = HEROES.LelouchViBritannia;
                const gokuGod = HEROES.GokuGod;
                const gokuUi = HEROES.GokuUI;
                const lelouchClaimed = Boolean(profile.eventLelouchClaimed);
                const ownedLelouch = profile.ownedHeroes.LelouchViBritannia;
                const hasGokuGod = Boolean(profile.ownedHeroes.GokuGod);
                const gokuAwakeClaimed = Boolean(profile.eventGokuAwakeClaimed);
                const canClaimGokuAwake = hasGokuGod && !gokuAwakeClaimed;
                const totalKills = profile.totalEnemiesKilled ?? 0;

                return (
                  <div className="mx-auto flex max-w-5xl flex-col gap-3 md:flex-row md:items-stretch">
                    {/* Left Navigation Sidebar (w-1/3 on Landscape/Desktop) */}
                    <aside className="flex w-full shrink-0 flex-row gap-2 overflow-x-auto pb-1 md:w-1/3 md:max-w-[270px] md:flex-col md:overflow-visible md:pb-0">
                      {/* Category 1: อีเวนท์ GOKU */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('goku_awake');
                        }}
                        className={`ui-spring-btn relative flex min-w-[205px] flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all md:min-w-0 md:flex-none ${
                          activeEventId === 'goku_awake'
                            ? 'border-cyan-300/85 bg-gradient-to-r from-cyan-950/75 via-slate-900/90 to-indigo-950/65 shadow-[0_0_20px_rgba(56,189,248,0.28)]'
                            : 'border-white/12 bg-slate-900/70 hover:border-cyan-400/45 hover:bg-slate-900/90'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-cyan-300/45 bg-slate-950/85">
                          <img
                            src={ITEM_ICON_URLS.awakeStone}
                            alt="Awake Stone"
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          {canClaimGokuAwake && (
                            <span className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
                              !
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-xs font-extrabold text-cyan-100">
                              อีเวนท์ GOKU
                            </span>
                            {gokuAwakeClaimed && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-slate-300">
                            รับฟรี Awake Stone ×1
                          </p>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              gokuAwakeClaimed
                                ? 'bg-emerald-950/70 text-emerald-300'
                                : canClaimGokuAwake
                                  ? 'bg-rose-600/35 text-rose-200'
                                  : 'bg-slate-800/85 text-slate-400'
                            }`}
                          >
                            {gokuAwakeClaimed
                              ? 'รับรางวัลแล้ว'
                              : canClaimGokuAwake
                                ? 'พร้อมกดรับรางวัล!'
                                : 'เงื่อนไข: มี GOKU (God)'}
                          </span>
                        </div>
                      </button>

                      {/* Category 2: อีเวนท์: จักรพรรดิกบฏ (ลูลูช) */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('lelouch');
                        }}
                        className={`ui-spring-btn relative flex min-w-[205px] flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all md:min-w-0 md:flex-none ${
                          activeEventId === 'lelouch'
                            ? 'border-rose-400/85 bg-gradient-to-r from-rose-950/75 via-purple-950/65 to-slate-900/90 shadow-[0_0_20px_rgba(244,63,94,0.28)]'
                            : 'border-white/12 bg-slate-900/70 hover:border-rose-400/45 hover:bg-slate-900/90'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-400/45 bg-slate-950/85">
                          <PixelUiIcon src={UI_ICON_URLS.event} alt="ลูลูช" size={30} />
                          {!lelouchClaimed && (
                            <span className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
                              !
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-xs font-extrabold text-rose-100">
                              อีเวนท์: จักรพรรดิกบฏ (ลูลูช)
                            </span>
                            {lelouchClaimed && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-slate-300">
                            แจกฟรี ลูลูช วิทาเนีย SECRET
                          </p>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              lelouchClaimed
                                ? 'bg-emerald-950/70 text-emerald-300'
                                : 'bg-rose-600/35 text-rose-200'
                            }`}
                          >
                            {lelouchClaimed ? 'รับแล้ว' : 'กดรับฟรีได้ทันที!'}
                          </span>
                        </div>
                      </button>
                    </aside>

                    {/* Right Detail & Reward Pane (w-2/3 on Landscape/Desktop) */}
                    <section className="min-w-0 flex-1">
                      {activeEventId === 'goku_awake' ? (
                        <div
                          className="relative overflow-hidden rounded-2xl border border-cyan-300/55 bg-slate-950/92 p-3.5 shadow-[0_0_32px_rgba(56,189,248,0.22),0_0_20px_rgba(129,140,248,0.18)] sm:p-4"
                          style={{
                            backgroundImage:
                              'radial-gradient(circle at 18% 25%, rgba(56,189,248,0.22), transparent 52%), radial-gradient(circle at 84% 28%, rgba(167,139,250,0.22), transparent 54%), radial-gradient(circle at 50% 95%, rgba(255,255,255,0.08), transparent 55%)',
                          }}
                        >
                          {/* Header Banner */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                            <div>
                              <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-cyan-950/60 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                                <span>Ultra Instinct Awakening Event</span>
                              </div>
                              <h3 className="mt-1 bg-gradient-to-r from-white via-cyan-200 to-indigo-200 bg-clip-text font-display text-base font-black text-transparent sm:text-lg">
                                อีเวนท์ GOKU — ปลุกพลังสู่ร่างอัตนิยม SECRET!
                              </h3>
                            </div>
                            <span className="rounded-lg border border-cyan-400/35 bg-slate-900/80 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 tabular-nums">
                              Awake Stone ที่มี: {(profile.awakeStones ?? 0).toLocaleString()}
                            </span>
                          </div>

                          {/* Visual Showcase Strip: Goku (God) -> Awake Stone -> GOKU (UI) */}
                          <div className="mt-3 grid grid-cols-1 items-center gap-2.5 rounded-xl border border-cyan-300/25 bg-slate-900/65 p-3 sm:grid-cols-[1fr_auto_1fr]">
                            {/* Left: Required Hero Goku (God) */}
                            <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-gradient-to-b from-rose-950/45 to-slate-950/85 p-2.5">
                              <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-lg border border-rose-400/35 bg-slate-950/80">
                                <PixelHeroSprite
                                  heroId="GokuGod"
                                  size={68}
                                  facing="right"
                                  animated
                                />
                              </div>
                              <div className="min-w-0">
                                <RarityBadge rarity="UR" />
                                <div className="mt-1 truncate font-display text-xs font-extrabold text-amber-100">
                                  {gokuGod?.nameThai ?? 'โกคู (God)'}
                                </div>
                                <div
                                  className={`mt-0.5 font-mono text-[10px] font-bold ${
                                    hasGokuGod ? 'text-emerald-300' : 'text-slate-400'
                                  }`}
                                >
                                  {hasGokuGod ? 'ปลดล็อกแล้ว ✓' : 'ยังไม่ได้ครอบครอง'}
                                </div>
                              </div>
                            </div>

                            {/* Center: Glowing Awake Stone Crystal */}
                            <div className="flex flex-col items-center justify-center gap-1 px-1">
                              <div className="flex items-center gap-1.5">
                                <ArrowRight className="hidden h-4 w-4 text-cyan-300/80 sm:block" />
                                <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-cyan-300/75 bg-gradient-to-b from-cyan-950/80 via-slate-900 to-indigo-950/85 shadow-[0_0_24px_rgba(56,189,248,0.45)]">
                                  <img
                                    src={ITEM_ICON_URLS.awakeStone}
                                    alt="Awake Stone"
                                    referrerPolicy="no-referrer"
                                    className="h-12 w-12 object-contain drop-shadow-[0_0_10px_rgba(125,211,252,0.9)]"
                                    style={{ imageRendering: 'pixelated' }}
                                  />
                                  <span className="absolute -right-1.5 -bottom-1.5 rounded-md border border-cyan-200/80 bg-cyan-600 px-1.5 py-0.5 font-mono text-[10px] font-black text-white shadow">
                                    ×1
                                  </span>
                                </div>
                                <ArrowRight className="hidden h-4 w-4 text-cyan-300/80 sm:block" />
                              </div>
                              <span className="font-mono text-[10px] font-extrabold tracking-wide text-cyan-200">
                                Awake Stone
                              </span>
                            </div>

                            {/* Right: Evolution Destination GOKU (UI) SECRET */}
                            <div className="flex items-center gap-2.5 rounded-xl border border-cyan-300/45 bg-gradient-to-b from-indigo-950/55 via-slate-900/90 to-slate-950/90 p-2.5 shadow-[inset_0_0_18px_rgba(56,189,248,0.16)]">
                              <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-lg border border-cyan-300/45 bg-slate-950/80">
                                <PixelHeroSprite
                                  heroId="GokuUI"
                                  size={68}
                                  facing="right"
                                  animated
                                />
                              </div>
                              <div className="min-w-0">
                                <RarityBadge rarity="SECRET" />
                                <div className="mt-1 truncate bg-gradient-to-r from-white via-cyan-200 to-indigo-200 bg-clip-text font-display text-xs font-black text-transparent">
                                  {gokuUi?.nameThai ?? 'GOKU (UI)'}
                                </div>
                                <div className="mt-0.5 text-[10px] font-semibold text-cyan-200/85">
                                  อีโวขั้น 2 เท่านั้น
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Mission & Reward Breakdown */}
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="rounded-xl border border-white/12 bg-slate-900/75 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                                  ภารกิจอีเวนท์ (MISSION)
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                    hasGokuGod
                                      ? 'border border-emerald-400/45 bg-emerald-950/70 text-emerald-300'
                                      : 'border border-amber-400/35 bg-amber-950/50 text-amber-200'
                                  }`}
                                >
                                  {hasGokuGod ? 'สำเร็จ 1 / 1' : 'คืบหน้า 0 / 1'}
                                </span>
                              </div>
                              <p className="mt-1.5 font-display text-xs font-bold text-white">
                                ได้รับตัวละคร GOKU (God)
                              </p>
                              <p className="mt-0.5 text-[10px] leading-relaxed text-slate-300">
                                ปลดล็อก <span className="font-bold text-amber-200">โกคู (God) ระดับ UR</span>{' '}
                                จากระบบวิวัฒนาการ เพื่อรับหินปลุกพลังฟรีทันที 1 ชิ้นต่อบัญชี
                              </p>
                            </div>

                            <div className="rounded-xl border border-cyan-400/35 bg-cyan-950/25 p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold tracking-wide text-cyan-200/85 uppercase">
                                  ของรางวัล (REWARD)
                                </span>
                                <span className="font-mono text-[10px] font-bold text-cyan-200 tabular-nums">
                                  คิลสะสม {Math.min(totalKills, 500).toLocaleString()}/500
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <img
                                  src={ITEM_ICON_URLS.awakeStone}
                                  alt="Awake Stone"
                                  referrerPolicy="no-referrer"
                                  className="h-7 w-7 shrink-0 object-contain"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                                <div>
                                  <div className="font-display text-xs font-extrabold text-cyan-100">
                                    Awake Stone ×1
                                  </div>
                                  <div className="text-[10px] text-slate-300">
                                    วัตถุดิบหลักสำหรับอีโวเป็น GOKU (UI) SECRET
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Action CTA Row */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {gokuAwakeClaimed ? (
                              <>
                                <button
                                  type="button"
                                  disabled
                                  className="flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/45 px-4 py-2.5 font-display text-xs font-bold text-emerald-300 opacity-90 sm:text-sm"
                                >
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                                  <span>รับรางวัลแล้ว (Claimed)</span>
                                </button>
                                {onSwitchTab && (
                                  <ChamferButton
                                    variant="confirm"
                                    innerClassName="px-3.5 py-2 text-xs"
                                    onClick={() => {
                                      soundFX.playUiClick();
                                      onSwitchTab('Heroes');
                                    }}
                                  >
                                    <span>ไปหน้าอีโว GOKU (UI)</span>
                                  </ChamferButton>
                                )}
                              </>
                            ) : canClaimGokuAwake ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = onClaimEventGokuAwake();
                                  if (res.ok) {
                                    soundFX.playWaveClear();
                                  }
                                }}
                                className="ui-spring-btn relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl border border-cyan-200/85 px-4 py-2.5 font-display text-xs font-black tracking-wide text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.55)] transition-all hover:brightness-110 sm:text-sm"
                                style={{
                                  background:
                                    'linear-gradient(135deg, #E0F2FE 0%, #67E8F9 45%, #818CF8 100%)',
                                }}
                              >
                                <Sparkles className="h-4 w-4 shrink-0 text-slate-950" />
                                <span>กดรับรางวัล (Awake Stone ×1)</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled
                                  className="flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-4 py-2.5 font-display text-xs font-bold text-slate-400 sm:text-sm"
                                >
                                  <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                                  <span>ยังไม่สำเร็จ (ต้องมี โกคู (God) ก่อน)</span>
                                </button>
                                {onSwitchTab && (
                                  <ChamferButton
                                    variant="confirm"
                                    innerClassName="px-3.5 py-2 text-xs"
                                    onClick={() => {
                                      soundFX.playUiClick();
                                      onSwitchTab('Heroes');
                                    }}
                                  >
                                    <span>ไปอีโว โกคู (God)</span>
                                  </ChamferButton>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="relative overflow-hidden rounded-2xl border border-rose-500/65 bg-slate-950/90 p-3 shadow-[0_0_32px_rgba(244,63,94,0.26),0_0_24px_rgba(126,34,206,0.22)] sm:p-4"
                          style={{
                            backgroundImage:
                              'radial-gradient(circle at 18% 35%, rgba(225,29,72,0.28), transparent 52%), radial-gradient(circle at 82% 24%, rgba(126,34,206,0.28), transparent 52%), radial-gradient(circle at 50% 90%, rgba(245,158,11,0.12), transparent 55%)',
                          }}
                        >
                          <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[200px_1fr] lg:gap-4">
                            {/* Left Showcase: Animated Pixel Sprite & SECRET Imperial Aura */}
                            <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-xl border border-rose-500/55 bg-gradient-to-b from-[#2E071B]/95 via-[#180A26]/95 to-slate-950/95 p-3 text-center shadow-[inset_0_0_24px_rgba(244,63,94,0.22)]">
                              <div className="flex w-full items-center justify-between gap-1.5">
                                <RarityBadge rarity="SECRET" />
                                <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/45 bg-purple-950/70 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                                  <GlowingElementOrb element="Dark" size={14} />
                                  <span>ธาตุมืด</span>
                                </span>
                              </div>

                              <div className="relative my-2 flex h-[116px] w-full items-center justify-center">
                                <div
                                  className="pointer-events-none absolute h-24 w-24 animate-pulse rounded-full"
                                  style={{
                                    background:
                                      'radial-gradient(circle, rgba(244,63,94,0.45) 0%, rgba(168,85,247,0.28) 48%, transparent 74%)',
                                  }}
                                />
                                <PixelHeroSprite
                                  heroId="LelouchViBritannia"
                                  size={104}
                                  facing="right"
                                  animated
                                />
                              </div>

                              <div className="w-full space-y-0.5">
                                <h3 className="bg-gradient-to-r from-rose-200 via-amber-200 to-purple-200 bg-clip-text font-display text-sm font-black text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                                  {lelouch.nameThai}
                                </h3>
                                <p className="text-[10px] font-semibold text-rose-200/85">
                                  {lelouch.titleThai}
                                </p>
                                <div className="pt-0.5 text-[10px] font-bold text-amber-200/90">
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
                                    เฉพาะอีเวนท์ · ไม่มีในตู้กาชา
                                  </span>
                                </div>

                                <div>
                                  <h4 className="font-display text-sm font-extrabold text-[#FFF2CC] sm:text-base">
                                    อีเวนท์: จักรพรรดิกบฏ (ลูลูช) — รับฟรีระดับ SECRET!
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
                                      {Math.floor(lelouch.baseHP * RARITY_INFO.SECRET.baseStatMult).toLocaleString()}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-2 py-1.5 text-center">
                                    <div className="text-[9px] font-bold text-rose-200/80">ATK พื้นฐาน</div>
                                    <div className="font-mono text-xs font-extrabold text-rose-300 tabular-nums">
                                      {Math.floor(lelouch.baseATK * RARITY_INFO.SECRET.baseStatMult).toLocaleString()}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-white/10 bg-slate-900/75 px-2 py-1.5 text-center">
                                    <div className="text-[9px] font-bold text-slate-400">DEF / SPD</div>
                                    <div className="font-mono text-xs font-extrabold text-sky-300 tabular-nums">
                                      {Math.floor(lelouch.baseDEF * RARITY_INFO.SECRET.baseStatMult)}/{lelouch.baseSPD}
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
                                {!lelouchClaimed ? (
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
                      )}
                    </section>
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

      {/* Confirmation Prompt before moving equipment worn by another hero */}
      {pendingStealConfirm && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-amber-400/70 bg-gradient-to-b from-[#171C34] to-[#0B0F1E] p-4 shadow-[0_0_32px_rgba(251,191,36,0.3)]">
            <div className="flex items-center justify-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <HeroPortraitFrame heroId={pendingStealConfirm.ownerHeroId} size={46} showRarityTag={false} />
                <span className="max-w-[90px] truncate text-[10px] font-bold text-amber-200">
                  {pendingStealConfirm.ownerName}
                </span>
              </div>
              <span className="font-mono text-sm font-black text-amber-400">➜</span>
              <div className="flex flex-col items-center gap-1">
                <HeroPortraitFrame heroId={pendingStealConfirm.targetHeroId} size={46} showRarityTag={false} />
                <span className="max-w-[90px] truncate text-[10px] font-bold text-emerald-300">
                  {pendingStealConfirm.targetName}
                </span>
              </div>
            </div>

            <div className="mt-3 text-center">
              <div className="font-display text-xs font-bold text-[#FFF2CC]">
                ยืนยันการย้ายอุปกรณ์ ({pendingStealConfirm.gearName})
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                อุปกรณ์นี้ถูกสวมใส่โดย{' '}
                <span className="font-bold text-amber-300">{pendingStealConfirm.ownerName}</span>{' '}
                ต้องการถอดมาใส่ให้ตัวนี้หรือไม่?
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <ChamferButton
                variant="cancel"
                className="w-full"
                innerClassName="w-full py-1.5 text-xs"
                onClick={() => {
                  soundFX.playUiClick();
                  setPendingStealConfirm(null);
                }}
              >
                <span>ยกเลิก</span>
              </ChamferButton>
              <ChamferButton
                variant="confirm"
                shimmer
                className="w-full"
                innerClassName="w-full py-1.5 text-xs"
                onClick={() => {
                  const confirmData = pendingStealConfirm;
                  setPendingStealConfirm(null);
                  onEquipGear(confirmData.gearUid, confirmData.targetHeroId);
                }}
              >
                <span>ถอดมาสวมใส่</span>
              </ChamferButton>
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Admin All-Hero Unlock Popup */}
      {adminUnlockCelebration && (
        <div
          className="fixed inset-0 z-[72] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-[#231942] via-[#12172F] to-[#080B16] p-4 shadow-[0_0_50px_rgba(251,191,36,0.45)]">
            <button
              type="button"
              onClick={() => setAdminUnlockCelebration(null)}
              className="absolute top-3 right-3 rounded-lg border border-white/15 bg-slate-900/80 p-1 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-2.5 text-center">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-500/20 px-3 py-0.5 font-mono text-[10px] font-black tracking-wider text-amber-200 uppercase">
                <Crown className="h-3.5 w-3.5 text-amber-300" />
                ADMIN UNLOCK ALL HEROES
              </span>

              <h3 className="bg-gradient-to-r from-amber-200 via-rose-200 to-cyan-200 bg-clip-text font-display text-lg font-black text-transparent">
                ปลดล็อกฮีโร่ทั้งหมดในเกมสำเร็จ!
              </h3>

              <p className="text-xs text-slate-200">
                ปลดล็อกครบทั้ง <span className="font-mono font-bold text-amber-300">{adminUnlockCelebration.totalHeroes}</span> ตัว
                (R / SR / SSR / UR / SECRET รวมถึง ลูลูช วิทาเนีย และ หลิน เยว่ซิน)
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 py-1">
                {['LelouchViBritannia', 'LinYuexin', 'CurseKingSukuna', 'ShadowMonarch', 'SlimeMonarch'].map(
                  (hid) => (
                    <HeroPortraitFrame key={hid} heroId={hid} size={44} showRarityTag />
                  )
                )}
              </div>

              <div className="mt-1 flex w-full gap-2">
                <ChamferButton
                  variant="confirm"
                  shimmer
                  className="w-full"
                  innerClassName="w-full py-2 text-xs"
                  onClick={() => {
                    soundFX.playConfirmChime();
                    setAdminUnlockCelebration(null);
                  }}
                >
                  <span>รับทราบ!</span>
                </ChamferButton>
                {onSwitchTab && (
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-2 text-xs"
                    onClick={() => {
                      soundFX.playUiClick();
                      setAdminUnlockCelebration(null);
                      onSwitchTab('Heroes');
                    }}
                  >
                    <span>ดูฮีโร่ทั้งหมด</span>
                  </ChamferButton>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Exclusive Hero Redeem Code Reveal Overlay (e.g. code GOD -> Goku God UR, code UI -> GOKU (UI) SECRET) */}
      {heroCodeCelebration && HEROES[heroCodeCelebration.heroId] && (() => {
        const hero = HEROES[heroCodeCelebration.heroId];
        const elem = ELEMENT_INFO[hero.element];
        const isSecretUi = hero.id === 'GokuUI' || hero.rarity === 'SECRET';
        return (
          <div
            className="fixed inset-0 z-[76] flex items-center justify-center bg-[#090410]/92 p-3 backdrop-blur-md"
            style={{
              backgroundImage: isSecretUi
                ? 'radial-gradient(circle at 50% 45%, rgba(125,211,252,0.34), rgba(99,102,241,0.28) 44%, rgba(6,8,18,0.96) 78%)'
                : 'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.34), rgba(225,29,72,0.3) 44%, rgba(6,6,14,0.95) 78%)',
            }}
            role="dialog"
            aria-modal="true"
          >
            <div
              className={`relative w-full max-w-sm overflow-hidden rounded-2xl border-2 p-4 text-center ${
                isSecretUi
                  ? 'border-cyan-200 bg-gradient-to-b from-[#0E1E3A] via-[#131838] to-slate-950 shadow-[0_0_52px_rgba(56,189,248,0.5),0_0_28px_rgba(129,140,248,0.55)]'
                  : 'border-amber-300 bg-gradient-to-b from-[#3A0C1E] via-[#1B0E26] to-slate-950 shadow-[0_0_52px_rgba(251,191,36,0.5),0_0_28px_rgba(244,63,94,0.65)]'
              }`}
            >
              <div className="flex flex-col items-center gap-2.5">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-display text-xs font-extrabold ${
                    isSecretUi
                      ? 'border-cyan-300/80 bg-cyan-500/20 text-cyan-100'
                      : 'border-amber-300/80 bg-amber-500/20 text-amber-200'
                  }`}
                >
                  <Sparkles className={`h-3.5 w-3.5 ${isSecretUi ? 'text-cyan-200' : 'text-amber-300'}`} />
                  <span>ปลดล็อกฮีโร่ {hero.rarity} พิเศษจากโค้ดสำเร็จ!</span>
                </div>

                <div className="mt-1 flex items-center justify-center">
                  <div
                    className={`flex h-28 w-28 items-center justify-center rounded-2xl border-2 bg-slate-950/85 ${
                      isSecretUi
                        ? 'border-cyan-300 shadow-[0_0_24px_rgba(56,189,248,0.65)]'
                        : 'border-amber-300 shadow-[0_0_24px_rgba(244,63,94,0.65)]'
                    }`}
                  >
                    <PixelHeroSprite
                      heroId={hero.id}
                      size={98}
                      facing="right"
                      attacking
                      isUltimate
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1.5">
                    <RarityBadge rarity={hero.rarity} />
                    <h3
                      className={`bg-clip-text font-display text-lg font-black text-transparent ${
                        isSecretUi
                          ? 'bg-gradient-to-r from-white via-cyan-200 to-indigo-200'
                          : 'bg-gradient-to-r from-amber-200 via-rose-200 to-yellow-100'
                      }`}
                    >
                      {hero.nameThai}
                    </h3>
                  </div>
                  <div className={`text-[11px] font-semibold ${isSecretUi ? 'text-cyan-200/90' : 'text-rose-200/90'}`}>
                    {hero.titleThai} · ธาตุ{elem.nameThai}
                  </div>
                  <div className={`text-[11px] ${isSecretUi ? 'text-indigo-200/90' : 'text-amber-200/90'}`}>
                    อัลติเมท: {hero.ultimateNameThai}
                  </div>
                  <div className="pt-1 font-mono text-xs font-bold text-emerald-300">
                    {heroCodeCelebration.isDuplicate
                      ? `ได้รับชิ้นส่วน ${hero.nameThai} +20 ชิ้น สำหรับอัปดาว!`
                      : `เข้าร่วมทีมของคุณแล้ว! (${hero.rarity} พิเศษ · ไม่มีในตู้กาชา)`}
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
                      setHeroCodeCelebration(null);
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
                        setSelectedTraitHeroId(hero.id);
                        setHeroCodeCelebration(null);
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

