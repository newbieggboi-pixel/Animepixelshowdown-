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
  Shield,
  Package,
  BookOpen,
  ShoppingBag,
  History,
  Eye,
  Ticket,
} from 'lucide-react';
import {
  GUEST_DISPLAY_NAME,
  isSupabaseConfigured,
  type CloudPlayerSession,
  type LeaderboardEntry,
  type LeaderboardSortBy,
  type WorldBossSnapshot,
} from '../lib/supabase';
import {
  useLanguage,
  getHeroDisplayName,
} from '../i18n';
import {
  HEROES,
  HERO_LIST,
  GACHA_BANNER_RATES,
  ITEM_ICON_URLS,
  UI_ICON_URLS,
  RARITY_INFO,
  RARITY_ORDER,
  ELEMENT_INFO,
  GEAR_TEMPLATES,
  GEAR_SLOT_TYPE_INFO,
  GEAR_RARITY_INFO,
  GEAR_SETS,
  MAX_GEAR_LEVEL,
  GEAR_LIMIT_BREAK_LEVEL,
  UR_PITY_THRESHOLD,
  SSR_PITY_THRESHOLD,
  SUMMON_COST_SINGLE,
  SUMMON_COST_TEN,
  LIMITED_BANNER_HERO_ID,
  LIMITED_BANNER_ART_URL,
  HERO_ROLE_INFO,
  getFeaturedRateUpUrHero,
  formatBannerCountdownThai,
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
  calculateSquadCombatPower,
  getAllUrHeroes,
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
  AFK_MAX_SECONDS,
  AFK_QUICK_FARM_GEM_COST,
  AFK_QUICK_FARM_MAX_DAILY,
  computeAfkAccumulatedPreview,
  formatAfkDurationLongThai,
  LIMITED_TICKET_LOGIN_REWARDS,
  LIMITED_TICKET_LOGIN_TOTAL,
  canClaimLimitedLoginEvent,
  WORLD_BOSS_CONFIG,
  COLLECTION_REWARD_GEMS,
  getUnclaimedCollectionHeroIds,
  type GachaBannerType,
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
import { DiagonalCutInOverlay } from './DiagonalCutInOverlay';
import { ShopModal } from './ShopModal';
import {
  CURRENCY_META,
  GachaManager,
  HERO_CHARACTER_DATA,
  RPG_CLASS_META,
  type BossRaidId,
  type DifficultyTier,
  type EquipmentSlot,
  type TeamPreset,
} from '../game/rpg';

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

export interface LimitedLoginClaimResult {
  day: number;
  tickets: number;
  totalTicketsNow: number;
  isGrandDay: boolean;
}

export interface AfkClaimSummaryResult {
  kind: 'claim' | 'quick2h';
  elapsedSeconds: number;
  gold: number;
  exp: number;
  gems: number;
  levelUps: number;
  bonusLevelGems: number;
  gokuEvoStones: number;
  droppedGearTemplateIds: string[];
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
  | 'Events'
  | 'Collection'
  | 'Shop'
  | 'AFK';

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

const EQUIP_SLOT_LABEL_THAI: Record<GearSlotType, string> = {
  offense: 'ของดาเมจ',
  tank: 'ของแทงค์',
  accessory: 'เครื่องประดับ',
};

function computeHeroEquipStatDiff(
  profile: PlayerProfile,
  heroId: string,
  gear: GearInstance
): {
  deltaAtk: number;
  deltaHp: number;
  deltaDef: number;
  currentSlotGear: GearInstance | null;
} {
  const owned = profile.ownedHeroes[heroId];
  const tpl = GEAR_TEMPLATES[gear.templateId];
  if (!owned || !tpl) {
    return { deltaAtk: 0, deltaHp: 0, deltaDef: 0, currentSlotGear: null };
  }
  const slotField =
    tpl.slotType === 'offense'
      ? 'equippedDamageId'
      : tpl.slotType === 'tank'
        ? 'equippedTankId'
        : 'equippedAccessoryId';
  const currentSlotUid = owned[slotField];
  const currentSlotGear =
    (currentSlotUid
      ? profile.gearInventory.find(
          (g) => g.uid === currentSlotUid || g.instanceId === currentSlotUid
        )
      : profile.gearInventory.find(
          (g) =>
            g.equippedHeroId === heroId &&
            GEAR_TEMPLATES[g.templateId]?.slotType === tpl.slotType
        )) ?? null;

  const before = calculateHeroStats(owned, profile.gearInventory);
  const simInventory = profile.gearInventory.map((g) => {
    if (g.uid === gear.uid) {
      return { ...g, equippedHeroId: heroId };
    }
    if (
      g.equippedHeroId === heroId &&
      GEAR_TEMPLATES[g.templateId]?.slotType === tpl.slotType
    ) {
      return { ...g, equippedHeroId: null };
    }
    return g;
  });
  const simOwned = {
    ...owned,
    [slotField]: gear.uid,
  };
  const after = calculateHeroStats(simOwned, simInventory);
  return {
    deltaAtk: after.atk - before.atk,
    deltaHp: after.hp - before.hp,
    deltaDef: after.def - before.def,
    currentSlotGear,
  };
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
  currentDifficulty: DifficultyTier;
  currentBossRaidId: BossRaidId;
  currentElementDungeonElement: ElementType;
  onAutoEquipBestTeam: () => void;
  onAutoEquipBestGear: (heroId: string) => void;
  onOpenHeroDetail?: (heroId: string) => void;
  onEquipRpgEquipment?: (itemId: string, heroId: string) => void;
  onUnequipRpgEquipment?: (itemId: string) => void;
  onUpgradeRpgEquipment?: (itemId: string) => void;
  onForgeRpgEquipment?: (slot: EquipmentSlot) => void;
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
  onSummon: (count: 1 | 10, banner: GachaBannerType) => SummonPullResult[] | null;
  requestedSummonBanner?: GachaBannerType;
  onSwitchMode: (mode: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>) => void;
  onRestartInfiniteWave1: () => void;
  onStartStoryStage: (chapter: number, stage: number, difficulty?: DifficultyTier) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onStartLightEvoDungeon: () => boolean;
  onStartGearDungeon: (tier: number) => boolean;
  onSweepStoryStage: (
    chapter: number,
    stage: number,
    difficulty?: DifficultyTier,
    count?: 1 | 5
  ) => boolean;
  onSweepLightEvoDungeon: () => boolean;
  onSweepGearDungeon: (tier: number) => boolean;
  onStartBossRaid: (bossId: BossRaidId, difficulty: DifficultyTier) => void;
  onStartElementDungeon: (element: ElementType, difficulty: DifficultyTier) => void;
  onSweepElementDungeon: (
    element: ElementType,
    difficulty: DifficultyTier,
    count: 1 | 5
  ) => boolean;
  onBuyEvoKey: () => boolean;
  onEvolveHero: (recipeId: string) => {
    ok: boolean;
    heroId?: string;
    isDuplicate?: boolean;
    message?: string;
  };
  onResetSave: () => void;
  onReplayOpeningStory?: () => void;
  onClaimQuest: (category: QuestCategory, questId: string) => void;
  onClaimAllQuests: () => void;
  onRedeemCode: (rawCode: string) => RedeemCodeResult;
  onClaimLoginDay: () => LoginClaimResult | null;
  onClaimLimitedLoginDay: () => LimitedLoginClaimResult | null;
  onClaimEventLelouch: () => { ok: boolean; isDuplicate: boolean };
  onClaimEventGokuAwake: () => { ok: boolean; message?: string };
  worldBossSnap: WorldBossSnapshot | null;
  worldBossLoading: boolean;
  onRefreshWorldBoss: () => void;
  onStartWorldBoss: () => void;
  onClaimWorldBossKillReward: () => Promise<{ ok: boolean; message?: string }>;
  onJumpToLimitedBanner: () => void;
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
  onClaimAfkRewards: () => AfkClaimSummaryResult | null;
  onQuickAfkFarm: () => AfkClaimSummaryResult | null;
  onClaimCollectionHero: (heroId: string) => number;
  onClaimAllCollection: () => { count: number; totalGems: number };
  onBuyDailyShopItem: (itemId: string) => void;
  onExchangeMileageItem: (itemId: string) => void;
  teamPresets?: TeamPreset[];
  onSaveTeamPreset?: (slotIdx: number) => void;
  onApplyTeamPreset?: (presetId: string) => void;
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
  currentDifficulty,
  currentBossRaidId,
  currentElementDungeonElement,
  onAutoEquipBestTeam,
  onAutoEquipBestGear,
  onOpenHeroDetail,
  onEquipRpgEquipment,
  onUnequipRpgEquipment,
  onUpgradeRpgEquipment,
  onForgeRpgEquipment,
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
  requestedSummonBanner,
  onSwitchMode,
  onRestartInfiniteWave1,
  onStartStoryStage,
  onStartElementalRaid,
  onStartLightEvoDungeon,
  onStartGearDungeon,
  onSweepStoryStage,
  onSweepLightEvoDungeon,
  onSweepGearDungeon,
  onStartBossRaid,
  onStartElementDungeon,
  onSweepElementDungeon,
  onBuyEvoKey,
  onEvolveHero,
  onResetSave,
  onReplayOpeningStory,
  onClaimQuest,
  onClaimAllQuests,
  onRedeemCode,
  onClaimLoginDay,
  onClaimLimitedLoginDay,
  onClaimEventLelouch,
  onClaimEventGokuAwake,
  worldBossSnap,
  worldBossLoading,
  onRefreshWorldBoss,
  onStartWorldBoss,
  onClaimWorldBossKillReward,
  onJumpToLimitedBanner,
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
  onClaimAfkRewards,
  onQuickAfkFarm,
  onClaimCollectionHero,
  onClaimAllCollection,
  onBuyDailyShopItem,
  onExchangeMileageItem,
  teamPresets,
  onSaveTeamPreset,
  onApplyTeamPreset,
}) => {
  const { lang, L } = useLanguage();
  const [selectedTraitHeroId, setSelectedTraitHeroId] = useState<string>(
    () => profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'kaelth'
  );
  const [activeEventId, setActiveEventId] = useState<
    'limited_login' | 'world_boss' | 'goku_awake' | 'lelouch'
  >('limited_login');
  const [limitedLoginPopup, setLimitedLoginPopup] = useState<LimitedLoginClaimResult | null>(null);
  const [eventNowMs, setEventNowMs] = useState<number>(() => Date.now());
  const [claimingWorldBossChest, setClaimingWorldBossChest] = useState(false);
  const [isEditingPlayerName, setIsEditingPlayerName] = useState(false);
  const [playerNameDraft, setPlayerNameDraft] = useState('');
  const [playerNameError, setPlayerNameError] = useState<string | null>(null);
  const [savingPlayerName, setSavingPlayerName] = useState(false);
  const [bagPrimaryTab, setBagPrimaryTab] = useState<'equipment' | 'items'>('equipment');
  const [equipSlotFilter, setEquipSlotFilter] = useState<'All' | GearSlotType>('All');
  const [selectedBagGearUid, setSelectedBagGearUid] = useState<string | null>(null);
  const [equipPickerGearUid, setEquipPickerGearUid] = useState<string | null>(null);
  const [cutInRevealHeroId, setCutInRevealHeroId] = useState<string | null>(null);
  const [collectionRarityFilter, setCollectionRarityFilter] = useState<'ALL' | RarityType>('ALL');
  const [summonBanner, setSummonBanner] = useState<GachaBannerType>(
    requestedSummonBanner ?? 'limited'
  );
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
  const [afkNowMs, setAfkNowMs] = useState<number>(() => Date.now());
  const [lastAfkResult, setLastAfkResult] = useState<AfkClaimSummaryResult | null>(null);
  const [showGachaRateInfo, setShowGachaRateInfo] = useState<boolean>(false);
  const [showSummonHistory, setShowSummonHistory] = useState<boolean>(false);
  const [previewGachaHeroId, setPreviewGachaHeroId] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'Summon') return;
    if (requestedSummonBanner) {
      setSummonBanner(requestedSummonBanner);
    }
    setBannerNowMs(Date.now());
    const id = window.setInterval(() => {
      setBannerNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab, requestedSummonBanner]);

  useEffect(() => {
    if (activeTab !== 'AFK') {
      setLastAfkResult(null);
      return;
    }
    setAfkNowMs(Date.now());
    const id = window.setInterval(() => {
      setAfkNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'Events') return;
    setEventNowMs(Date.now());
    const id = window.setInterval(() => {
      const now = Date.now();
      setEventNowMs(now);
      const respawnIso = worldBossSnap?.boss.respawnAt;
      if (
        worldBossSnap &&
        worldBossSnap.boss.currentHp <= 0 &&
        respawnIso &&
        now >= new Date(respawnIso).getTime()
      ) {
        onRefreshWorldBoss();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab, worldBossSnap, onRefreshWorldBoss]);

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

  const totalSquadCP = calculateSquadCombatPower(profile);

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
          onOpenHeroDetail={onOpenHeroDetail}
          onEquipRpgEquipment={onEquipRpgEquipment}
          onUnequipRpgEquipment={onUnequipRpgEquipment}
          onUpgradeRpgEquipment={onUpgradeRpgEquipment}
          onForgeRpgEquipment={onForgeRpgEquipment}
          teamPresets={teamPresets}
          onSaveTeamPreset={onSaveTeamPreset}
          onApplyTeamPreset={onApplyTeamPreset}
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
                {activeTab === 'Collection' ? (
                  <BookOpen className="h-5 w-5 text-amber-300" />
                ) : activeTab === 'Shop' ? (
                  <ShoppingBag className="h-5 w-5 text-amber-300" />
                ) : (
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
                )}
                <h2 className="gui-float-text font-display text-xs font-bold tracking-wide text-[#FFF2CC] sm:text-sm">
                  {activeTab === 'Bag' && L('กระเป๋าอุปกรณ์ & ไอเทม', 'Bag & Equipment')}
                  {activeTab === 'Summon' && L('แท่นอัญเชิญจันทราทมิฬ', 'Eclipse Summon Altar')}
                  {activeTab === 'Modes' && L('เลือกโหมดด่าน & บอสเรด', 'Battle Modes & Boss Raid')}
                  {activeTab === 'Quests' && L('ภารกิจรายวัน & รายสัปดาห์', 'Daily & Weekly Quests')}
                  {activeTab === 'Redeem' && L('แลกรหัสรับของรางวัล', 'Redeem Gift Code')}
                  {activeTab === 'Login7' && L('รางวัลล็อกอิน 7 วัน', '7-Day Login Rewards')}
                  {activeTab === 'Leaderboard' && L('ลีดเดอร์บอร์ดจัดอันดับ Wave', 'Global Leaderboard')}
                  {activeTab === 'Events' && L('อีเวนท์พิเศษ (EVENTS)', 'Special Events')}
                  {activeTab === 'Collection' && L('คอลเล็กชันฮีโร่ (HERO COLLECTION)', 'Hero Collection Codex')}
                  {activeTab === 'Shop' && L('ร้านค้าไมล์เลจ & สินค้ารายวัน', 'Mileage & Daily Shop')}
                </h2>
                {activeTab === 'Bag' && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
                    <span>{profile.gearInventory.length} {L('ชิ้น', 'items')}</span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={14} />
                      {profile.gems.toLocaleString()}
                    </span>
                  </span>
                )}
                {activeTab === 'Summon' && (
                  <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-purple-200 tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-950/55 px-1.5 py-0.5 text-violet-200">
                      <Ticket className="h-3.5 w-3.5 text-violet-300" />
                      <span>{L('ตั๋วสุ่ม', 'Tickets')} {(profile.summonTickets ?? 0).toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/50 bg-rose-950/55 px-1.5 py-0.5 text-rose-200">
                      <img
                        src={ITEM_ICON_URLS.limitedTicket}
                        alt={L('ตั๋วลิมิเต็ด', 'Limited Tickets')}
                        referrerPolicy="no-referrer"
                        className="h-4 w-4 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span>{L('ตั๋วลิมิเต็ด', 'Limited')} {(profile.limitedTickets ?? 0).toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={14} />
                      {profile.gems.toLocaleString()}
                    </span>
                    <span className="text-[#E6C786]/40">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        onSwitchTab?.('Shop');
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-yellow-400/50 bg-yellow-950/45 px-1.5 py-0.5 text-yellow-200 hover:bg-yellow-900/55"
                      title={L('ไปร้านค้าแลกไมล์เลจ', 'Open Mileage Shop')}
                    >
                      <ShoppingBag className="h-3 w-3 text-yellow-300" />
                      <span>{L('ไมล์', 'Mileage')} {(profile.mileage ?? 0).toLocaleString()}</span>
                    </button>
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
                    {L('รายวัน 00:00 · สัปดาห์ จันทร์ 00:00', 'Daily 00:00 · Weekly Mon 00:00')}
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
                    {L(
                      `เช็คอินแล้ว ${profile.loginDayCount}/7 วัน · รีเซ็ต 00:00 น.`,
                      `Checked in ${profile.loginDayCount}/7 days · Resets 00:00`
                    )}
                  </span>
                )}
                {activeTab === 'Leaderboard' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {leaderboardSource === 'online' && isSupabaseConfigured ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/55 bg-emerald-950/70 px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.28)] tabular-nums">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                        <span>{L('ออนไลน์ (ONLINE)', 'ONLINE')}</span>
                        <span className="text-emerald-200/75">
                          · {leaderboardTotalCount.toLocaleString()} {L('ผู้เล่น', 'players')}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-950/60 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-amber-200">
                        <WifiOff className="h-3 w-3 text-amber-300" />
                        <span>{L('ไม่ได้เชื่อมต่อ Supabase', 'Supabase Disconnected')}</span>
                      </span>
                    )}
                  </div>
                )}
                {activeTab === 'Events' && (
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-rose-200 tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/45 bg-rose-950/55 px-2 py-0.5">
                      <img
                        src={ITEM_ICON_URLS.limitedTicket}
                        alt={L('ตั๋วลิมิเต็ด', 'Limited Tickets')}
                        referrerPolicy="no-referrer"
                        className="h-4 w-4 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span>
                        {L(
                          `ตั๋วลิมิเต็ด ${(profile.limitedTickets ?? 0).toLocaleString()} ใบ`,
                          `Limited Tickets: ${(profile.limitedTickets ?? 0).toLocaleString()}`
                        )}
                      </span>
                    </span>
                  </span>
                )}
                {activeTab === 'Collection' && (() => {
                  const ownedCount = HERO_LIST.filter((h) => Boolean(profile.ownedHeroes[h.id])).length;
                  return (
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                      <span>
                        {L(
                          `สะสมแล้ว ${ownedCount} / ${HERO_LIST.length} ตัว`,
                          `Collected ${ownedCount} / ${HERO_LIST.length}`
                        )}
                      </span>
                      <span className="text-[#E6C786]/40">·</span>
                      <span className="inline-flex items-center gap-1 text-sky-200">
                        <CurrencyKitIcon kind="gem" size={14} />
                        {profile.gems.toLocaleString()}
                      </span>
                    </span>
                  );
                })()}
                {activeTab === 'Shop' && (
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-yellow-200 tabular-nums">
                    <span>{L('ไมล์เลจ', 'Mileage')} {(profile.mileage ?? 0).toLocaleString()}</span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span className="inline-flex items-center gap-1 text-[#FFF2CC]">
                      <CurrencyKitIcon kind="gold" size={14} />
                      {profile.gold.toLocaleString()}
                    </span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={14} />
                      {profile.gems.toLocaleString()}
                    </span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playModalClose();
                  onClose();
                }}
                aria-label={L('ปิดหน้าต่าง', 'Close')}
                className="gui-float-btn flex items-center gap-1 border-none bg-transparent px-1.5 py-0.5 text-xs font-bold text-slate-300 shadow-none hover:text-amber-200"
              >
                <X className="h-4 w-4 text-amber-300" />
                <span className="gui-float-text">{L('ปิด', 'Close')}</span>
              </button>
            </div>

            {/* Compact Scrollable Modal Body */}
            <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3.5">
              {/* ================= BAG / TWO-TIER EQUIPMENT & MATERIALS INVENTORY TAB ================= */}
              {activeTab === 'Bag' && (() => {
                const filteredBagGear = profile.gearInventory
                  .filter((g) => {
                    if (bagPrimaryTab !== 'equipment') return false;
                    const tpl = GEAR_TEMPLATES[g.templateId];
                    return tpl && (equipSlotFilter === 'All' || tpl.slotType === equipSlotFilter);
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
                    id: 'mat_summon_ticket',
                    nameThai: CURRENCY_META.summonTickets.labelThai,
                    qty: profile.summonTickets ?? 0,
                    rarity: 'SSR',
                    subtitle: CURRENCY_META.summonTickets.descriptionThai,
                    iconUrl: ITEM_ICON_URLS.limitedTicket,
                    targetTab: 'Summon',
                    actionLabel: 'ไปสุ่มฮีโร่',
                  },
                  {
                    id: 'mat_limited_ticket',
                    nameThai: CURRENCY_META.limitedTickets.labelThai,
                    qty: profile.limitedTickets ?? 0,
                    rarity: 'UR',
                    subtitle: 'ใช้สุ่มตู้ลิมิเต็ด Fenghuang แทนเพชร (1 ใบ/สุ่ม)',
                    iconUrl: ITEM_ICON_URLS.limitedTicket,
                    targetTab: 'Summon',
                    actionLabel: 'ไปสุ่มตู้ลิมิเต็ด',
                  },
                  {
                    id: 'mat_mileage',
                    nameThai: CURRENCY_META.mileage.labelThai,
                    qty: profile.mileage ?? 0,
                    rarity: 'UR',
                    subtitle: CURRENCY_META.mileage.descriptionThai,
                    iconUrl: ITEM_ICON_URLS.starFragment,
                    targetTab: 'Shop',
                    actionLabel: 'ไปร้านไมล์เลจ',
                  },
                  {
                    id: 'mat_universal_shard',
                    nameThai: CURRENCY_META.heroShards.labelThai,
                    qty: profile.heroShards ?? 0,
                    rarity: 'SSR',
                    subtitle: CURRENCY_META.heroShards.descriptionThai,
                    iconUrl: ITEM_ICON_URLS.soulShard,
                    targetTab: 'Heroes',
                    actionLabel: 'ไปอัปดาวฮีโร่',
                  },
                  {
                    id: 'mat_skill_mat',
                    nameThai: CURRENCY_META.skillMaterials.labelThai,
                    qty: profile.skillMaterials ?? profile.enhancementStones ?? 0,
                    rarity: 'SR',
                    subtitle: CURRENCY_META.skillMaterials.descriptionThai,
                    iconUrl: ITEM_ICON_URLS.enhanceStone,
                    targetTab: 'Heroes',
                    actionLabel: 'ไปอัปสกิล',
                  },
                  {
                    id: 'mat_equip_mat',
                    nameThai: CURRENCY_META.equipmentMaterials.labelThai,
                    qty: profile.equipmentMaterials ?? 0,
                    rarity: 'SR',
                    subtitle: CURRENCY_META.equipmentMaterials.descriptionThai,
                    iconUrl: ITEM_ICON_URLS.enhanceStone,
                    targetTab: 'Heroes',
                    actionLabel: 'ไปตีบวก/หลอม',
                  },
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

                const equipCounts = {
                  All: profile.gearInventory.length,
                  offense: profile.gearInventory.filter(
                    (g) => GEAR_TEMPLATES[g.templateId]?.slotType === 'offense'
                  ).length,
                  tank: profile.gearInventory.filter(
                    (g) => GEAR_TEMPLATES[g.templateId]?.slotType === 'tank'
                  ).length,
                  accessory: profile.gearInventory.filter(
                    (g) => GEAR_TEMPLATES[g.templateId]?.slotType === 'accessory'
                  ).length,
                };

                return (
                  <div className="space-y-2.5">
                    {/* Tier 1: Primary Top Tabs (อุปกรณ์สวมใส่ vs ไอเทม & วัตถุดิบ) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[#E6C786]/35 bg-[#0A0E1A] p-1 sm:w-auto sm:inline-grid">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setBagPrimaryTab('equipment');
                          }}
                          className={`ui-spring-btn flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold transition-all ${
                            bagPrimaryTab === 'equipment'
                              ? 'ui-gold-bevel text-[#FFF2CC] shadow-[0_0_14px_rgba(230,199,134,0.28)]'
                              : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                          }`}
                        >
                          <Sword className="h-3.5 w-3.5" />
                          <span>อุปกรณ์สวมใส่</span>
                          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-amber-200">
                            {equipCounts.All}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setBagPrimaryTab('items');
                          }}
                          className={`ui-spring-btn flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold transition-all ${
                            bagPrimaryTab === 'items'
                              ? 'ui-gold-bevel text-[#FFF2CC] shadow-[0_0_14px_rgba(230,199,134,0.28)]'
                              : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                          }`}
                        >
                          <Package className="h-3.5 w-3.5" />
                          <span>ไอเทม & วัตถุดิบ</span>
                          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-sky-200">
                            {bagMaterials.length}
                          </span>
                        </button>
                      </div>

                      <span className="hidden text-[11px] text-slate-400 lg:inline">
                        {bagPrimaryTab === 'equipment'
                          ? 'แตะ "สวมใส่" เพื่อเลือกฮีโร่และเทียบค่าพลังทันที · ตีบวก +0→+10 ด้วยเพชร'
                          : 'รวมหินอีโว, Awake Stone, กุญแจดันเจี้ยน และวัตถุดิบทั้งหมด'}
                      </span>
                    </div>

                    {/* Tier 2: Secondary Filters inside อุปกรณ์สวมใส่ (ทั้งหมด / ของดาเมจ / ของแทงค์ / เครื่องประดับ) */}
                    {bagPrimaryTab === 'equipment' && (
                      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-lg border border-white/10 bg-[#0D1222] p-1">
                        {(
                          [
                            { id: 'All', label: 'ทั้งหมด', icon: null },
                            { id: 'offense', label: 'ของดาเมจ', icon: Sword },
                            { id: 'tank', label: 'ของแทงค์', icon: Shield },
                            { id: 'accessory', label: 'เครื่องประดับ', icon: Sparkles },
                          ] as const
                        ).map((f) => {
                          const IconComp = f.icon;
                          const active = equipSlotFilter === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setEquipSlotFilter(f.id);
                              }}
                              className={`ui-spring-btn inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-all ${
                                active
                                  ? 'border-amber-300/80 bg-amber-500/20 text-[#FFF2CC] shadow-[0_0_10px_rgba(251,191,36,0.2)]'
                                  : 'border-transparent bg-slate-900/70 text-slate-400 hover:border-white/15 hover:text-slate-100'
                              }`}
                            >
                              {IconComp && <IconComp className="h-3 w-3 shrink-0" />}
                              <span>{f.label}</span>
                              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                                ({equipCounts[f.id]})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Compact Selected Equipment Detail & Quick Action Bar (No element badges!) */}
                    {bagPrimaryTab === 'equipment' && inspectedGear && inspectedTpl && (() => {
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

                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6C786]/45 bg-[#12172B] px-3 py-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <ItemSheetIcon
                              slice={inspectedTpl.iconSlice}
                              iconUrl={inspectedTpl.iconUrl}
                              rarity={inspectedTpl.rarity}
                              size={44}
                              alt={inspectedTpl.nameThai}
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`truncate font-display text-xs font-extrabold ${rInfo.textClass}`}
                                >
                                  {inspectedTpl.nameThai}
                                </span>
                                <span className="rounded border border-[#E6C786]/40 bg-[#090D18] px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                  +{inspectedGear.level}
                                  {inspectedGear.limitBroken ? ' LB' : ''}
                                </span>
                                <span className="rounded border border-white/15 bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-300">
                                  {EQUIP_SLOT_LABEL_THAI[inspectedTpl.slotType]}
                                </span>
                                {ownerHeroId && (
                                  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-400/60 bg-emerald-950/85 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-200">
                                    <HeroPortraitFrame
                                      heroId={ownerHeroId}
                                      size={15}
                                      showRarityTag={false}
                                    />
                                    <span className="truncate">
                                      สวมใส่โดย: {ownerName}
                                    </span>
                                  </span>
                                )}
                              </div>
                              <div className="truncate font-mono text-[10.5px] text-amber-200 tabular-nums">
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

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setEquipPickerGearUid(inspectedGear.uid);
                              }}
                              className="rounded-lg border border-sky-400/70 bg-sky-600/25 px-2.5 py-1 text-[10.5px] font-extrabold text-sky-100 hover:bg-sky-500/35"
                            >
                              {ownerHeroId ? 'เปลี่ยนผู้สวมใส่' : 'สวมใส่'}
                            </button>
                            {ownerHeroId && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.playUiClick();
                                  onUnequipGear(inspectedGear.uid);
                                }}
                                className="rounded-lg border border-rose-400/50 bg-rose-950/60 px-2 py-1 text-[10.5px] font-bold text-rose-200 hover:bg-rose-900/70"
                              >
                                ถอดออก
                              </button>
                            )}
                            {needsLB ? (
                              <button
                                type="button"
                                disabled={dupesOwned < dupesReq}
                                onClick={() => onLimitBreakGear(inspectedGear.uid)}
                                className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold tabular-nums ${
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
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-bold tabular-nums ${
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

                    {/* Dense Multi-Column Inventory Grid (Equipment vs Items & Materials) */}
                    {bagPrimaryTab === 'items' ? (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                        {bagMaterials.map((mat) => {
                          const rInfo = GEAR_RARITY_INFO[mat.rarity];
                          return (
                            <div
                              key={mat.id}
                              className={`relative flex flex-col items-center justify-between gap-1 rounded-xl border bg-[#111629] p-2 text-center ${rInfo.borderClass}`}
                            >
                              <span className="pointer-events-none absolute top-1 right-1 rounded bg-[#090D18]/90 px-1.5 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                {mat.qtyLabel ?? `x${mat.qty.toLocaleString()}`}
                              </span>
                              <div className="mt-2.5 flex h-11 w-11 items-center justify-center">
                                <ItemSheetIcon
                                  iconUrl={mat.iconUrl}
                                  rarity={mat.rarity}
                                  size={42}
                                  alt={mat.nameThai}
                                />
                              </div>
                              <div className={`w-full truncate text-[11px] font-bold ${rInfo.textClass}`}>
                                {mat.nameThai}
                              </div>
                              <div className="w-full truncate text-[9.5px] text-slate-400">
                                {mat.subtitle}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.playUiClick();
                                  onSwitchTab?.(mat.targetTab ?? 'Heroes');
                                }}
                                className="w-full rounded-md border border-[#E6C786]/45 bg-[#1B223C] py-1 text-[10px] font-semibold text-[#FFF2CC] hover:border-[#E6C786]"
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
                          ลงดันเจี้ยนฟาร์มอุปกรณ์ หรือไต่หอคอยไร้สิ้นสุดเพื่อดรอปอุปกรณ์ระดับ R–UR!
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                        {filteredBagGear.map((gear) => {
                          const tpl = GEAR_TEMPLATES[gear.templateId];
                          if (!tpl) return null;
                          const rarity = GEAR_RARITY_INFO[tpl.rarity];
                          const isSelected = inspectedGear?.uid === gear.uid;
                          const ownerHeroId = getGearOwnerHeroId(gear, profile.ownedHeroes);
                          const ownerName = ownerHeroId
                            ? HEROES[ownerHeroId]?.nameThai ?? ownerHeroId
                            : null;
                          const isShaking = shakingGearUid === gear.uid;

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
                              className={`relative flex cursor-pointer flex-col items-center justify-between gap-1 rounded-xl border p-2 text-center transition-all ${
                                isSelected
                                  ? 'border-[#FFF2CC] bg-[#1D2442] ring-1 ring-[#E6C786]/70'
                                  : `${rarity.borderClass} bg-[#111629] hover:bg-[#171E36]`
                              } ${rarityGlow} ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                              title={`${tpl.nameThai} +${gear.level} · ${formatGearStatSummary(gear)}${ownerName ? ` · สวมใส่โดย: ${ownerName}` : ''}`}
                            >
                              {/* Rarity tag & Level badge (NO element icons on equipment!) */}
                              <span
                                className={`pointer-events-none absolute top-1 left-1.5 font-mono text-[9.5px] font-black leading-none ${rarity.textClass}`}
                              >
                                {tpl.rarity}
                              </span>
                              <span className="pointer-events-none absolute top-0.5 right-1 rounded bg-[#090D18]/90 px-1 font-mono text-[10px] font-bold text-[#FFF2CC] tabular-nums">
                                +{gear.level}
                                {gear.limitBroken ? '★' : ''}
                              </span>

                              {/* Compact 42x42 Equipment Sprite */}
                              <div className="mt-2.5 flex h-11 w-11 items-center justify-center">
                                <ItemSheetIcon
                                  slice={tpl.iconSlice}
                                  iconUrl={tpl.iconUrl}
                                  rarity={tpl.rarity}
                                  size={42}
                                  alt={tpl.nameThai}
                                />
                              </div>

                              {/* 1-Line Truncated Equipment Name */}
                              <div
                                className={`w-full truncate font-display text-[11px] font-bold leading-tight ${rarity.textClass}`}
                              >
                                {tpl.nameThai}
                              </div>

                              {/* Equipped Owner Avatar + "สวมใส่โดย: [ชื่อฮีโร่]" OR Slot Type */}
                              {ownerHeroId ? (
                                <div className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-400/55 bg-emerald-950/85 px-1.5 py-0.5 text-[8.5px] font-bold text-emerald-200">
                                  <HeroPortraitFrame
                                    heroId={ownerHeroId}
                                    size={14}
                                    showRarityTag={false}
                                  />
                                  <span className="truncate">
                                    สวมใส่โดย: {ownerName}
                                  </span>
                                </div>
                              ) : (
                                <div className="w-full truncate text-[9.5px] font-semibold text-slate-400">
                                  {EQUIP_SLOT_LABEL_THAI[tpl.slotType]}
                                </div>
                              )}

                              {/* Equip / Re-assign Hero Picker Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  soundFX.playUiClick();
                                  setSelectedBagGearUid(gear.uid);
                                  setEquipPickerGearUid(gear.uid);
                                }}
                                className={`w-full rounded-md border py-1 text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                                  ownerHeroId
                                    ? 'border-sky-400/55 bg-sky-950/65 text-sky-100 hover:bg-sky-900/75'
                                    : 'border-[#E6C786]/65 bg-amber-600/25 text-[#FFF2CC] hover:bg-amber-600/45'
                                }`}
                              >
                                สวมใส่
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ================= SUMMON / PREMIUM WIDESCREEN GACHA BANNER SHOWCASE ================= */}
              {activeTab === 'Summon' && (() => {
                const limitedHero = HEROES[LIMITED_BANNER_HERO_ID];
                const countdown = formatBannerCountdownThai(
                  profile.limitedBannerEndTimestamp,
                  bannerNowMs
                );
                const standardUrHeroes = getAllUrHeroes();
                const hourlyBanner = getFeaturedRateUpUrHero(bannerNowMs);
                const featuredHourlyHero = hourlyBanner.hero;
                const nextHourlyHero = hourlyBanner.nextHero;
                const featuredRoleInfo = HERO_ROLE_INFO[featuredHourlyHero.role];
                const nextRoleInfo = HERO_ROLE_INFO[nextHourlyHero.role];
                const stdRates = GACHA_BANNER_RATES.standard;
                const limRates = GACHA_BANNER_RATES.limited;
                const bannerSpecs = GachaManager.getAllBanners(profile, bannerNowMs);
                const activeBannerSpec =
                  bannerSpecs.find((b) => b.type === summonBanner) ?? bannerSpecs[0];
                const pull1Cost = GachaManager.getPullCostInfo(profile, summonBanner, 1);
                const pull10Cost = GachaManager.getPullCostInfo(profile, summonBanner, 10);
                const isLimitedClosed = summonBanner === 'limited' && !countdown.isActive;
                const sharedPityPct = Math.min(
                  100,
                  (profile.urPityCount / UR_PITY_THRESHOLD) * 100
                );
                const summonHistoryList = profile.summonHistory ?? [];

                return (
                <div className="space-y-3">
                  {/* Widescreen Split Layout: Left Vertical Banner Tabs + Right Main Banner Showcase */}
                  <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
                    {/* LEFT VERTICAL BANNER TABS */}
                    <aside className="flex shrink-0 flex-row gap-2 overflow-x-auto pb-1 md:w-[228px] md:flex-col md:overflow-visible md:pb-0">
                      {/* Tab 1: LIMITED — Fenghuang */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setSummonBanner('limited');
                        }}
                        className={`group relative flex min-w-[205px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          summonBanner === 'limited'
                            ? 'border-rose-400 bg-gradient-to-r from-[#3F0F24] via-[#26112B] to-[#1A1328] text-white shadow-[0_0_20px_rgba(244,63,94,0.42)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-rose-400/50 hover:bg-[#1A162C]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <HeroPortraitFrame heroId="Fenghuang" size={42} showRarityTag={false} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9.5px] font-black tracking-wider text-rose-300">
                              LIMITED
                            </span>
                            <span className="text-white/25">·</span>
                            <span className="font-mono text-[9.5px] font-bold text-amber-300 tabular-nums">
                              {countdown.isActive ? `${countdown.days}d ${String(countdown.hours).padStart(2, '0')}h` : L('หมดเวลา', 'Ended')}
                            </span>
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            {L('เฟิ่งหวง (Fenghuang)', 'Fenghuang')}
                          </div>
                          <div className="truncate text-[10px] text-rose-200/80">
                            {L('ตู้ลิมิเต็ดจักรพรรดินีฟีนิกซ์', 'Limited Phoenix Empress')}
                          </div>
                        </div>
                      </button>

                      {/* Tab 2: STANDARD — Permanent Banner */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setSummonBanner('standard');
                        }}
                        className={`group relative flex min-w-[205px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          summonBanner === 'standard'
                            ? 'border-amber-400 bg-gradient-to-r from-[#2D2114] via-[#1C1D35] to-[#13182B] text-white shadow-[0_0_18px_rgba(251,191,36,0.34)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-amber-400/50 hover:bg-[#181B30]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <HeroPortraitFrame heroId="LinYuexin" size={42} showRarityTag={false} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-[9.5px] font-black tracking-wider text-amber-300">
                            STANDARD
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            {L('ตู้ถาวร (Permanent)', 'Standard Summon')}
                          </div>
                          <div className="truncate text-[10px] text-slate-300/80">
                            {L('รวมฮีโร่ UR / SSR ทั่วไป', 'Permanent UR / SSR Pool')}
                          </div>
                        </div>
                      </button>

                      {/* Tab 3: RATE UP — Hourly Rotating UR Banner */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setSummonBanner('rateup');
                        }}
                        className={`group relative flex min-w-[205px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          summonBanner === 'rateup'
                            ? 'border-cyan-400 bg-gradient-to-r from-[#122645] via-[#1B1D46] to-[#111932] text-white shadow-[0_0_18px_rgba(56,189,248,0.38)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-cyan-400/50 hover:bg-[#171E38]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <HeroPortraitFrame heroId={featuredHourlyHero.id} size={42} showRarityTag={false} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9.5px] font-black tracking-wider text-cyan-300">
                              RATE UP
                            </span>
                            <span className="text-white/25">·</span>
                            <span className="font-mono text-[9.5px] font-bold text-amber-300 tabular-nums">
                              {hourlyBanner.countdownMMSS}
                            </span>
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            {L('ตู้เรทอัพ UR หมุนเวียน', 'Rotating UR Rate-Up')}
                          </div>
                          <div className="truncate text-[10px] text-cyan-200/85">
                            {getHeroDisplayName(featuredHourlyHero, lang)}
                          </div>
                        </div>
                      </button>

                      {/* Compact Shared Pity Summary Card on Desktop Sidebar */}
                      <div className="hidden flex-1 flex-col justify-end rounded-xl border border-white/10 bg-[#0C1020]/90 p-2.5 md:flex">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                          <span>{L('นับการันตีร่วมกัน', 'Shared UR Pity')}</span>
                          <span className="font-mono text-amber-300 tabular-nums">
                            {profile.urPityCount} / {UR_PITY_THRESHOLD}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-950">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-200 transition-all duration-300"
                            style={{ width: `${sharedPityPct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 text-[10px] leading-snug text-slate-400">
                          {L(
                            <>ทุกตู้สุ่มแชร์จำนวนการันตี UR ที่ <strong className="text-amber-200">{UR_PITY_THRESHOLD} สุ่ม</strong> ร่วมกัน</>,
                            <>All banners share hard UR pity at <strong className="text-amber-200">{UR_PITY_THRESHOLD} pulls</strong>.</>
                          )}
                        </div>
                        {summonBanner === 'limited' && (
                          <div className="mt-1.5 border-t border-white/10 pt-1.5 text-[10px] font-semibold text-rose-200">
                            {profile.limitedGuaranteeNextUr
                              ? L('การันตีหน้าตู้: UR ถัดไปได้เฟิ่งหวง 100%!', 'Guaranteed: Next UR is 100% Fenghuang!')
                              : L('หน้าตู้ 50/50 · หากหลุดเรท UR ถัดไปการันตีเฟิ่งหวง', '50/50 Featured · Next UR guaranteed if off-banner')}
                          </div>
                        )}
                        {summonBanner === 'rateup' && (
                          <div className="mt-1.5 border-t border-white/10 pt-1.5 text-[10px] font-semibold text-cyan-200">
                            {profile.rateUpGuaranteeNextUr
                              ? L(
                                  `การันตีหน้าตู้: UR ถัดไปได้ ${featuredHourlyHero.nameThai} 100%!`,
                                  `Guaranteed: Next UR is 100% ${getHeroDisplayName(featuredHourlyHero, lang)}!`
                                )
                              : L('หน้าตู้ 50/50 · หากหลุดเรท UR ถัดไปการันตีตัวหน้าตู้', '50/50 Featured · Next UR guaranteed if off-banner')}
                          </div>
                        )}
                      </div>
                    </aside>

                    {/* RIGHT MAIN WIDESCREEN BANNER SHOWCASE + BOTTOM ACTION BAR */}
                    <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                      {/* Main Widescreen Artwork Panel */}
                      {summonBanner === 'limited' ? (
                        <div className="relative min-h-[235px] overflow-hidden rounded-2xl border-2 border-rose-400/75 bg-[#0A0812] shadow-[0_12px_36px_rgba(225,29,72,0.28)] sm:min-h-[285px]">
                          <img
                            src={LIMITED_BANNER_ART_URL}
                            alt="ตู้ลิมิเต็ด Fenghuang จักรพรรดินีฟีนิกซ์"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover object-[60%_24%]"
                          />
                          {/* Measured contrast scrims so artwork shines while overlays stay crisp & legible */}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08060E] via-[#08060E]/35 to-[#08060E]/45" />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09060F]/85 via-transparent to-transparent" />

                          {/* Top Bar Overlays: Rarity Badge + Live 7-Day Countdown */}
                          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-3">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/80 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 px-2.5 py-0.5 font-mono text-[11px] font-black tracking-wider text-white shadow-[0_0_16px_rgba(244,63,94,0.65)]">
                                UR (Limited)
                              </span>
                              <span className="text-xs font-bold text-amber-100 drop-shadow">
                                ธาตุไฟ · นักดาบฟีนิกซ์
                              </span>
                            </div>

                            <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-300/65 bg-black/75 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 backdrop-blur-sm tabular-nums">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                              <span>{countdown.badgeText}</span>
                            </div>
                          </div>

                          {/* Bottom-Left Hero Identity + Bottom-Right Shared Pity Bar */}
                          <div className="relative z-10 mt-14 flex flex-col justify-between gap-3 p-3 sm:mt-24 sm:flex-row sm:items-end sm:p-4">
                            <div className="min-w-0 max-w-md space-y-1">
                              <div className="font-mono text-[10px] font-bold tracking-widest text-rose-300">
                                LIMITED EXCLUSIVE BANNER · 50% RATE-UP
                              </div>
                              <h3 className="font-display text-xl font-black tracking-wide text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] sm:text-2xl">
                                {limitedHero?.nameThai ?? 'เฟิ่งหวง (Fenghuang)'}
                              </h3>
                              <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-200/95 drop-shadow">
                                จักรพรรดินีฟีนิกซ์สุดเอ็กซ์คลูซีฟ — มาพร้อมสไปรต์พิกเซล 16 เฟรมและเอฟเฟกต์เพลิงฟีนิกซ์ 20 เฟรม (รับได้เฉพาะตู้ลิมิเต็ด 7 วันนี้เท่านั้น!)
                              </p>
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span className="text-[10.5px] font-semibold text-amber-200">
                                  ท่าไม้ตาย: {limitedHero?.ultimateNameThai}
                                </span>
                                <span aria-hidden="true" className="text-white/30">·</span>
                                <span className={profile.limitedGuaranteeNextUr ? 'text-[10.5px] font-semibold text-emerald-300' : 'text-[10.5px] font-semibold text-rose-200'}>
                                  {profile.limitedGuaranteeNextUr
                                    ? 'การันตีเฟิ่งหวง 100% รอบ UR ถัดไป'
                                    : 'โอกาสหน้าตู้ 50% (การันตีเมื่อหลุดเรท)'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPreviewGachaHeroId(LIMITED_BANNER_HERO_ID);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300/60 bg-black/65 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-500/25"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>ดูสกิล &amp; สเตตัส</span>
                                </button>
                              </div>
                            </div>

                            {/* Shared Pity Counter Overlay */}
                            <div className="w-full shrink-0 rounded-xl border border-amber-300/35 bg-[#090814]/85 p-2.5 backdrop-blur-md sm:w-64">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-100 tabular-nums">
                                <span>นับการันตีร่วมกัน</span>
                                <span className="font-mono text-rose-300">
                                  {profile.urPityCount} / {UR_PITY_THRESHOLD} สุ่ม การันตี UR
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-950">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-200 transition-all duration-300"
                                  style={{ width: `${sharedPityPct}%` }}
                                />
                              </div>
                              <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-slate-300 tabular-nums">
                                <span>SSR การันตี: {profile.pityCount}/{SSR_PITY_THRESHOLD}</span>
                                <span>UR {limRates.UR}% · SSR {limRates.SSR}%</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : summonBanner === 'standard' ? (
                        <div className="relative min-h-[235px] overflow-hidden rounded-2xl border-2 border-amber-400/65 bg-[#0C1020] sm:min-h-[285px]">
                          <img
                            src={GACHA_ALTAR_BG}
                            alt="ตู้ถาวร Standard Banner"
                            referrerPolicy="no-referrer"
                            className="pixelated absolute inset-0 h-full w-full object-cover opacity-55"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B18] via-[#0B1022]/60 to-[#080B18]/45" />

                          <div className="relative z-10 flex h-full flex-col justify-between gap-3 p-3.5 sm:p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="rounded-md border border-amber-300/70 bg-amber-600/80 px-2.5 py-0.5 font-mono text-[11px] font-black text-white">
                                  STANDARD
                                </span>
                                <span className="text-xs font-semibold text-amber-100">
                                  ตู้ถาวร · ฮีโร่ {HERO_LIST.filter((h) => !h.gachaExcluded && !h.limitedExclusive && h.rarity !== 'SECRET').length} ตัว
                                </span>
                              </div>
                              <span className="font-mono text-[10.5px] font-bold text-slate-200 tabular-nums">
                                R {stdRates.R}% · SR {stdRates.SR}% · SSR {stdRates.SSR}% · UR {stdRates.UR}%
                              </span>
                            </div>

                            {/* Featured Permanent UR Lineup */}
                            <div className="my-auto flex flex-wrap items-center justify-center gap-2.5 py-2">
                              {standardUrHeroes.slice(0, 5).map((h) => (
                                <button
                                  key={h.id}
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPreviewGachaHeroId(h.id);
                                  }}
                                  className="group flex flex-col items-center rounded-xl border border-amber-400/30 bg-[#0D1328]/85 px-2.5 py-2 backdrop-blur-xs transition hover:border-amber-300/80 hover:bg-[#171E3D]"
                                  title={`ดูสกิลและค่าสเตตัส ${h.nameThai}`}
                                >
                                  <PixelHeroSprite heroId={h.id} size={56} facing="right" animated />
                                  <span className="mt-1 max-w-[82px] truncate font-display text-[10px] font-bold text-amber-100">
                                    {h.nameThai}
                                  </span>
                                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] text-amber-300/85 group-hover:text-amber-200">
                                    <Eye className="h-2.5 w-2.5" />
                                    <span>ดูสกิล</span>
                                  </span>
                                </button>
                              ))}
                            </div>

                            <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
                              <div className="min-w-0">
                                <h3 className="font-display text-lg font-black text-white sm:text-xl">
                                  ตู้ถาวร: รวมฮีโร่ UR / SSR ทั่วไป
                                </h3>
                                <p className="text-[11px] text-slate-300">
                                  สะสมฮีโร่ระดับ UR และ SSR ประจำตู้หลักทั้งหมด (ไม่รวมตัวละครลิมิเต็ดเฟิ่งหวง)
                                </p>
                              </div>
                              <div className="w-full shrink-0 rounded-xl border border-amber-300/35 bg-[#090C19]/85 p-2.5 sm:w-64">
                                <div className="flex items-center justify-between text-[11px] font-bold text-amber-100 tabular-nums">
                                  <span>นับการันตีร่วมกัน</span>
                                  <span className="font-mono text-amber-300">
                                    {profile.urPityCount} / {UR_PITY_THRESHOLD} สุ่ม การันตี UR
                                  </span>
                                </div>
                                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-950">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-all duration-300"
                                    style={{ width: `${sharedPityPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="relative min-h-[235px] overflow-hidden rounded-2xl border-2 border-cyan-400/75 bg-[#090F22] shadow-[0_12px_36px_rgba(14,165,233,0.22)] sm:min-h-[285px]">
                          <img
                            src={GACHA_ALTAR_BG}
                            alt="ตู้เรทอัพ UR หมุนเวียนทุก 1 ชั่วโมง"
                            referrerPolicy="no-referrer"
                            className="pixelated absolute inset-0 h-full w-full object-cover opacity-45"
                          />
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: `linear-gradient(125deg, rgba(8,14,34,0.94) 0%, ${featuredHourlyHero.accentHex}30 52%, rgba(8,13,28,0.92) 100%)`,
                            }}
                          />

                          <div className="relative z-10 flex h-full flex-col justify-between gap-3 p-3.5 sm:p-4">
                            {/* Top Bar: RATE UP Badge + Live Hourly Countdown Timer */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="rounded-md border border-cyan-300/80 bg-gradient-to-r from-cyan-600 via-sky-500 to-indigo-600 px-2.5 py-0.5 font-mono text-[11px] font-black text-white shadow-[0_0_14px_rgba(56,189,248,0.55)]">
                                  RATE UP • 50%
                                </span>
                                <span className="text-xs font-bold text-cyan-100">
                                  ตู้เรทอัพ UR หมุนเวียนทุก 1 ชั่วโมง
                                </span>
                              </div>

                              <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-300/70 bg-black/75 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 backdrop-blur-sm tabular-nums">
                                <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                                <span>เปลี่ยนตัวในอีก {hourlyBanner.countdownMMSS}</span>
                              </div>
                            </div>

                            {/* Center Spotlight: Zoomed Crisp Pixel-Art Featured UR + Next Up Preview */}
                            <div className="my-auto grid grid-cols-1 items-center gap-3 py-1 sm:grid-cols-12">
                              {/* Featured Hourly UR Hero */}
                              <div className="flex items-center gap-3.5 sm:col-span-8">
                                <div
                                  className="relative flex h-[116px] w-[116px] shrink-0 items-center justify-center rounded-2xl border-2 bg-[#070D1D]/85 shadow-[0_0_28px_rgba(56,189,248,0.28)] sm:h-[132px] sm:w-[132px]"
                                  style={{
                                    borderColor: `${featuredHourlyHero.accentHex}CC`,
                                    boxShadow: `0 0 28px ${featuredHourlyHero.accentHex}45`,
                                  }}
                                >
                                  <div
                                    className="pointer-events-none absolute inset-2 rounded-xl opacity-35 blur-md"
                                    style={{ background: featuredHourlyHero.accentHex }}
                                  />
                                  <div className="relative z-10 [image-rendering:pixelated]">
                                    <PixelHeroSprite
                                      heroId={featuredHourlyHero.id}
                                      size={112}
                                      facing="right"
                                      animated
                                    />
                                  </div>
                                </div>

                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-200">
                                    <RarityBadge rarity={featuredHourlyHero.rarity} compact />
                                    <span className="inline-flex items-center gap-1 text-amber-100">
                                      <GlowingElementOrb element={featuredHourlyHero.element} size={14} />
                                      <span>ธาตุ{ELEMENT_INFO[featuredHourlyHero.element].nameThai}</span>
                                    </span>
                                    <span aria-hidden="true" className="text-white/30">·</span>
                                    <span style={{ color: featuredRoleInfo?.colorHex ?? '#93C5FD' }}>
                                      {featuredRoleInfo?.nameThai ?? featuredHourlyHero.roleThai}
                                    </span>
                                  </div>
                                  <h3 className="truncate font-display text-xl font-black tracking-wide text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] sm:text-2xl">
                                    {featuredHourlyHero.nameThai}
                                  </h3>
                                  <div className="truncate text-[11px] font-medium text-cyan-100/90">
                                    {featuredHourlyHero.titleThai}
                                  </div>
                                  <div className="truncate text-[10.5px] font-semibold text-amber-200">
                                    ท่าไม้ตาย: {featuredHourlyHero.ultimateNameThai}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10.5px] font-semibold">
                                    <span
                                      className={
                                        profile.rateUpGuaranteeNextUr
                                          ? 'text-emerald-300'
                                          : 'text-cyan-200'
                                      }
                                    >
                                      {profile.rateUpGuaranteeNextUr
                                        ? `การันตีหน้าตู้: UR ถัดไปได้ ${featuredHourlyHero.nameThai} 100%!`
                                        : 'โอกาสหน้าตู้ 50% เมื่อได้ UR (หลุดเรทการันตี 100% รอบถัดไป)'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        soundFX.playUiClick();
                                        setPreviewGachaHeroId(featuredHourlyHero.id);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-300/60 bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/20"
                                    >
                                      <Eye className="h-3 w-3" />
                                      <span>ดูสกิล &amp; สเตตัส</span>
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Next Up Hourly Rotation Preview Badge */}
                              <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#080D1D]/85 p-2.5 backdrop-blur-sm sm:col-span-4 sm:flex-col sm:items-start sm:gap-2">
                                <div className="flex w-full items-center justify-between gap-2 text-[10px] font-black tracking-wider text-slate-300">
                                  <span className="font-mono text-amber-300">NEXT UP</span>
                                  <span className="font-mono text-slate-400 tabular-nums">
                                    รอบถัดไป ({hourlyBanner.rotationIndex + 1}/{hourlyBanner.allUrHeroes.length})
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPreviewGachaHeroId(nextHourlyHero.id);
                                  }}
                                  className="flex min-w-0 w-full items-center gap-2.5 text-left hover:opacity-90"
                                  title={`ดูสกิล ${nextHourlyHero.nameThai}`}
                                >
                                  <div className="shrink-0 [image-rendering:pixelated]">
                                    <HeroPortraitFrame
                                      heroId={nextHourlyHero.id}
                                      size={44}
                                      showRarityTag={false}
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate font-display text-xs font-extrabold text-white">
                                      {nextHourlyHero.nameThai}
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-300">
                                      <GlowingElementOrb element={nextHourlyHero.element} size={12} />
                                      <span className="truncate">
                                        {nextRoleInfo?.nameThai ?? nextHourlyHero.roleThai}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              </div>
                            </div>

                            {/* Bottom Info & Shared 80-Pull UR Pity Bar */}
                            <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
                              <div className="min-w-0">
                                <p className="text-[11px] text-slate-200/90">
                                  สลับฮีโร่ UR หน้าตู้จากรายชื่อตู้ถาวรอัตโนมัติทุกชั่วโมงตรงตามเวลา UTC · แชร์การันตี UR ร่วมกับตู้ลิมิเต็ดและตู้ถาวร
                                </p>
                              </div>
                              <div className="w-full shrink-0 rounded-xl border border-cyan-300/40 bg-[#080D1C]/88 p-2.5 sm:w-64">
                                <div className="flex items-center justify-between text-[11px] font-bold text-cyan-100 tabular-nums">
                                  <span>นับการันตีร่วมกัน</span>
                                  <span className="font-mono text-amber-300">
                                    {profile.urPityCount} / {UR_PITY_THRESHOLD} สุ่ม การันตี UR
                                  </span>
                                </div>
                                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-950">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 transition-all duration-300"
                                    style={{ width: `${sharedPityPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Bottom Action Buttons Row: Ticket (Standard/RateUp -> Summon Ticket, Limited -> Limited Ticket) or Gems */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <ChamferButton
                            variant="cancel"
                            disabled={!pull1Cost.canAfford || isLimitedClosed}
                            className="w-full"
                            innerClassName="w-full justify-between px-3 py-2.5 text-left"
                            onClick={() => {
                              soundFX.playConfirmChime();
                              handleSummonClick(1);
                            }}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {pull1Cost.useTicket ? (
                                pull1Cost.ticketCurrency === 'limitedTickets' ? (
                                  <img
                                    src={ITEM_ICON_URLS.limitedTicket}
                                    alt="ตั๋วลิมิเต็ด"
                                    referrerPolicy="no-referrer"
                                    className="h-6 w-6 shrink-0 object-contain"
                                    style={{ imageRendering: 'pixelated' }}
                                  />
                                ) : (
                                  <Ticket className="h-5 w-5 shrink-0 text-violet-300" />
                                )
                              ) : (
                                <SummonTicketIcon size={24} />
                              )}
                              <div className="min-w-0">
                                <div className="truncate font-display text-xs font-extrabold text-[#FFF2CC] sm:text-sm">
                                  {L('อัญเชิญ 1 ครั้ง', 'Summon x1')}
                                </div>
                                <div className="truncate text-[10px] font-normal text-slate-300">
                                  {L(`${pull1Cost.costLabelThai} · +1 ไมล์`, `${pull1Cost.useTicket ? '1 Ticket' : `${SUMMON_COST_SINGLE} Gems`} · +1 Mileage`)}
                                </div>
                              </div>
                            </div>
                            {pull1Cost.useTicket ? (
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-xs font-black tabular-nums ${
                                  pull1Cost.ticketCurrency === 'limitedTickets'
                                    ? 'border-rose-400/60 bg-rose-600/30 text-rose-100'
                                    : 'border-violet-400/60 bg-violet-600/30 text-violet-100'
                                }`}
                              >
                                {L('×1 ใบ', '×1')}
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-black text-[#E6C786] tabular-nums">
                                <CurrencyKitIcon kind="gem" size={14} />
                                {SUMMON_COST_SINGLE}
                              </span>
                            )}
                          </ChamferButton>
                        </div>

                        <div className="sm:col-span-5">
                          <ChamferButton
                            variant="confirm"
                            shimmer={pull10Cost.canAfford && !isLimitedClosed}
                            disabled={!pull10Cost.canAfford || isLimitedClosed}
                            className="w-full"
                            innerClassName="w-full justify-between px-3 py-2.5 text-left"
                            onClick={() => {
                              soundFX.playConfirmChime();
                              handleSummonClick(10);
                            }}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {pull10Cost.useTicket ? (
                                pull10Cost.ticketCurrency === 'limitedTickets' ? (
                                  <img
                                    src={ITEM_ICON_URLS.limitedTicket}
                                    alt={L('ตั๋วลิมิเต็ด', 'Limited Tickets')}
                                    referrerPolicy="no-referrer"
                                    className="h-6 w-6 shrink-0 object-contain"
                                    style={{ imageRendering: 'pixelated' }}
                                  />
                                ) : (
                                  <Ticket className="h-5 w-5 shrink-0 text-violet-200" />
                                )
                              ) : (
                                <SummonTicketIcon size={24} />
                              )}
                              <div className="min-w-0">
                                <div className="truncate font-display text-xs font-extrabold text-[#FFF2CC] sm:text-sm">
                                  {L('อัญเชิญ 10 ครั้ง', 'Summon x10')}
                                </div>
                                <div className="truncate text-[10px] font-normal text-amber-100/90">
                                  {L(
                                    `${pull10Cost.costLabelThai} · การันตี SR+ · +10 ไมล์`,
                                    `${pull10Cost.useTicket ? '10 Tickets' : `${SUMMON_COST_TEN.toLocaleString()} Gems`} · SR+ Guaranteed · +10 Mileage`
                                  )}
                                </div>
                              </div>
                            </div>
                            {pull10Cost.useTicket ? (
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-xs font-black tabular-nums ${
                                  pull10Cost.ticketCurrency === 'limitedTickets'
                                    ? 'border-amber-300/75 bg-rose-600/45 text-amber-100'
                                    : 'border-violet-300/75 bg-violet-600/45 text-violet-100'
                                }`}
                              >
                                {L('×10 ใบ', '×10')}
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-black text-[#FFF2CC] tabular-nums">
                                <CurrencyKitIcon kind="gem" size={14} />
                                {SUMMON_COST_TEN.toLocaleString()}
                              </span>
                            )}
                          </ChamferButton>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 sm:col-span-3 sm:grid-cols-1">
                          <div className="col-span-2 grid grid-cols-2 gap-1.5 sm:col-span-1">
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setShowGachaRateInfo(true);
                              }}
                              className="flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10.5px] font-bold text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                            >
                              <Info className="h-3.5 w-3.5 shrink-0" />
                              <span>{L('เรต / พูล', 'Rates')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playUiClick();
                                setShowSummonHistory(true);
                              }}
                              className="flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2 py-1 text-[10.5px] font-bold text-sky-200 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
                            >
                              <History className="h-3.5 w-3.5 shrink-0" />
                              <span>{L('ประวัติ', 'History')} ({summonHistoryList.length})</span>
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={onToggleAutoSalvage}
                            className={`flex min-h-[30px] items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${
                              profile.settings.autoSalvageRSR
                                ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200'
                                : 'border-slate-700 bg-[#151A2E] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <Recycle className="h-3 w-3 shrink-0" />
                            <span>
                              {L(
                                `ย่อย R/SR: ${profile.settings.autoSalvageRSR ? 'เปิด' : 'ปิด'}`,
                                `Auto-Salvage: ${profile.settings.autoSalvageRSR ? 'ON' : 'OFF'}`
                              )}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Mileage, Shards & Pity Metadata Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[10.5px] text-slate-300 tabular-nums">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              onSwitchTab?.('Shop');
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-yellow-400/45 bg-yellow-950/35 px-2 py-0.5 text-yellow-200 hover:bg-yellow-900/45"
                          >
                            <ShoppingBag className="h-3 w-3 text-yellow-300" />
                            <span>
                              ไมล์เลจ <strong className="text-yellow-100">{(profile.mileage ?? 0).toLocaleString()}</strong> · แลกตัวละคร
                            </span>
                          </button>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span>
                            เศษสากล <strong className="text-amber-300">{(profile.heroShards ?? 0).toLocaleString()}</strong>
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span>
                            สุ่มสะสม <strong className="text-white">{profile.totalPulls.toLocaleString()}</strong>
                          </span>
                        </div>
                        <span className="text-slate-400">
                          ซอฟต์พิตี้ {activeBannerSpec.softPityStart}+ · การันตี UR {UR_PITY_THRESHOLD} สุ่ม
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rate Info & Banner Details Modal */}
                  {showGachaRateInfo && (
                    <div
                      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
                      onClick={() => setShowGachaRateInfo(false)}
                    >
                      <div
                        className="max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-400/45 bg-slate-950/95 p-4 shadow-[0_0_40px_rgba(0,0,0,0.85)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                          <div className="flex items-center gap-2">
                            <Info className="h-4 w-4 text-amber-300" />
                            <h4 className="font-display text-sm font-bold text-amber-100">
                              อัตราการสุ่ม & รายละเอียดตู้กาชา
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
                                count:
                                  summonBanner === 'limited'
                                    ? getGachaPoolByRarity('UR').length + 1
                                    : getGachaPoolByRarity('UR').length,
                                note: `การันตี UR ร่วมกันทุกตู้ครบ ${UR_PITY_THRESHOLD} สุ่ม · ตู้ลิมิเต็ดเฟิ่งหวงโอกาสหน้าตู้ 50% (หลุดเรทการันตี 100% ใน UR ถัดไป)`,
                                barClass: 'from-rose-500 via-fuchsia-500 to-amber-400',
                              },
                              {
                                rarity: 'SSR' as RarityType,
                                rate: stdRates.SSR,
                                count: getGachaPoolByRarity('SSR').length,
                                note: `การันตี SSR ทุก ${SSR_PITY_THRESHOLD} สุ่ม · รวม จักรพรรดินีเพลิงสุริยัน ออโรร่า`,
                                barClass: 'from-amber-500 to-yellow-300',
                              },
                              {
                                rarity: 'SR' as RarityType,
                                rate: stdRates.SR,
                                count: getGachaPoolByRarity('SR').length,
                                note: 'การันตี SR+ อย่างน้อย 1 ตัว เมื่อสุ่มอัญเชิญ 10 ครั้ง',
                                barClass: 'from-purple-500 to-fuchsia-400',
                              },
                              {
                                rarity: 'R' as RarityType,
                                rate: stdRates.R,
                                count: getGachaPoolByRarity('R').length,
                                note: 'ฮีโร่เริ่มต้นครบทั้ง 6 คลาสและ 5 ธาตุ',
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

                        <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-950/25 p-2.5 text-[10.5px] leading-relaxed text-rose-100/90">
                          <strong>กฎตู้ลิมิเต็ด, ซอฟต์พิตี้ &amp; ไมล์เลจ:</strong>{' '}
                          ทุกการสุ่ม 1 ครั้งรับ <span className="font-bold text-yellow-300">+1 แต้มไมล์เลจ (ไม่มีวันหมดอายุ)</span> สำหรับแลกฮีโร่ในร้านค้า · ซอฟต์พิตี้เรท UR เริ่มเพิ่มตั้งแต่สุ่มที่ {activeBannerSpec.softPityStart} และ{' '}
                          <span className="font-bold text-amber-300">การันตี UR 100% ที่ {UR_PITY_THRESHOLD} สุ่ม</span> · หน้าตู้ 50/50 หากหลุดเรท UR ถัดไปการันตีตัวหน้าตู้ 100%!
                        </div>

                        <div className="mt-3">
                          <div className="mb-1.5 text-[11px] font-bold text-slate-300">
                            รายชื่อฮีโร่ UR ในตู้ (คลิกเพื่อดูสกิล &amp; สเตตัส)
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(summonBanner === 'limited'
                              ? [HEROES[LIMITED_BANNER_HERO_ID], ...standardUrHeroes]
                              : standardUrHeroes
                            )
                              .filter(Boolean)
                              .map((h) => (
                                <button
                                  key={h.id}
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPreviewGachaHeroId(h.id);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-slate-900/90 px-2 py-1 text-[10.5px] font-bold text-amber-100 hover:border-amber-300"
                                >
                                  <Eye className="h-3 w-3 text-amber-300" />
                                  <span>{h.nameThai}</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summon History Modal (Last 50 Pulls) */}
                  {showSummonHistory && (
                    <div
                      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
                      onClick={() => setShowSummonHistory(false)}
                    >
                      <div
                        className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-sky-400/45 bg-slate-950/95 p-4 shadow-[0_0_40px_rgba(0,0,0,0.85)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="mb-3 flex shrink-0 items-center justify-between border-b border-white/10 pb-2">
                          <div className="flex items-center gap-2">
                            <History className="h-4 w-4 text-sky-300" />
                            <h4 className="font-display text-sm font-bold text-sky-100">
                              ประวัติการสุ่มล่าสุด ({summonHistoryList.length}/50 ครั้ง)
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSummonHistory(false)}
                            className="rounded-lg border border-white/10 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {summonHistoryList.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-400">
                            <History className="mb-2 h-7 w-7 text-slate-600" />
                            <p>ยังไม่มีประวัติการสุ่มในบัญชีนี้</p>
                          </div>
                        ) : (
                          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                            {summonHistoryList.map((entry) => {
                              const rInfo = RARITY_INFO[entry.rarity];
                              const d = new Date(entry.timestamp);
                              const timeLabel = `${d.toLocaleDateString('th-TH', {
                                day: '2-digit',
                                month: '2-digit',
                              })} ${d.toLocaleTimeString('th-TH', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`;
                              return (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onClick={() => {
                                    soundFX.playUiClick();
                                    setPreviewGachaHeroId(entry.heroId);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-left hover:border-amber-400/50"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <HeroPortraitFrame heroId={entry.heroId} size={32} showRarityTag={false} />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <RarityBadge rarity={entry.rarity} compact />
                                        <span className={`truncate font-display text-xs font-bold ${rInfo.textClass}`}>
                                          {HEROES[entry.heroId]?.nameThai ?? entry.heroId}
                                        </span>
                                        {entry.isNew ? (
                                          <span className="rounded bg-emerald-500/20 px-1 font-mono text-[9px] font-bold text-emerald-300">
                                            NEW
                                          </span>
                                        ) : (
                                          <span className="rounded bg-amber-500/20 px-1 font-mono text-[9px] font-bold text-amber-200">
                                            +{entry.shardsGained} เศษ
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-0.5 text-[10px] text-slate-400">
                                        {entry.bannerType === 'limited'
                                          ? 'ตู้ลิมิเต็ด'
                                          : entry.bannerType === 'rateup'
                                            ? 'ตู้เรทอัพ'
                                            : 'ตู้ถาวร'}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                                    {timeLabel}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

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
                  currentDifficulty={currentDifficulty}
                  currentBossRaidId={currentBossRaidId}
                  currentElementDungeonElement={currentElementDungeonElement}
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
                  onStartBossRaid={onStartBossRaid}
                  onStartElementDungeon={onStartElementDungeon}
                  onSweepElementDungeon={onSweepElementDungeon}
                  onBuyEvoKey={onBuyEvoKey}
                  onResetSave={onResetSave}
                  onReplayOpeningStory={onReplayOpeningStory}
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
                            const unlockedHero = HEROES[res.unlockedHeroId];
                            if (
                              unlockedHero &&
                              (unlockedHero.rarity === 'UR' || unlockedHero.rarity === 'SECRET')
                            ) {
                              setCutInRevealHeroId(res.unlockedHeroId);
                            }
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

              {/* ================= EVENT CENTER (WIDESCREEN LEFT VERTICAL TABS LIKE GACHA MODAL) ================= */}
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

                // 7-Day Limited Ticket Login Event status
                const loginEventClaimedDays = profile.loginEventDay ?? 0;
                const canClaimLimitedToday = canClaimLimitedLoginEvent(profile);
                const limitedEventComplete =
                  loginEventClaimedDays >= LIMITED_TICKET_LOGIN_REWARDS.length;
                const nextLimitedDayDef =
                  LIMITED_TICKET_LOGIN_REWARDS[
                    Math.min(loginEventClaimedDays, LIMITED_TICKET_LOGIN_REWARDS.length - 1)
                  ];

                // Synchronized Global World Boss status
                const wb = worldBossSnap?.boss ?? {
                  id: WORLD_BOSS_CONFIG.id,
                  bossName: WORLD_BOSS_CONFIG.nameThai,
                  currentHp: WORLD_BOSS_CONFIG.defaultMaxHp,
                  maxHp: WORLD_BOSS_CONFIG.defaultMaxHp,
                  respawnAt: null,
                  cycleId: 'cycle_0',
                  updatedAt: new Date().toISOString(),
                  source: 'local' as const,
                };
                const wbLeaderboard = worldBossSnap?.leaderboard ?? [];
                const wbPlayerDamage = Math.max(
                  worldBossSnap?.playerEntry?.totalDamage ?? 0,
                  profile.worldBossLocalCycleId === wb.cycleId
                    ? (profile.worldBossLocalDamage ?? 0)
                    : 0
                );
                const wbAlive = wb.currentHp > 0;
                const wbHpPct = Math.max(
                  0,
                  Math.min(100, (wb.currentHp / Math.max(1, wb.maxHp)) * 100)
                );
                const wbRespawnMs =
                  !wbAlive && wb.respawnAt
                    ? Math.max(0, new Date(wb.respawnAt).getTime() - eventNowMs)
                    : 0;
                const wbAlreadyClaimedKill =
                  profile.worldBossClaimedCycleId === wb.cycleId ||
                  Boolean(worldBossSnap?.playerEntry?.claimedKillReward);
                const wbCanClaimKill = !wbAlive && wbPlayerDamage > 0 && !wbAlreadyClaimedKill;

                return (
                  <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-stretch">
                    {/* LEFT VERTICAL EVENT TABS (Matching Gacha Banner Sidebar Style) */}
                    <aside className="flex shrink-0 gap-2 overflow-x-auto pb-1 md:w-[244px] md:flex-col md:overflow-visible md:pb-0">
                      {/* Tab 1: 7-Day Limited Summon Ticket Login Event */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('limited_login');
                        }}
                        className={`group relative flex min-w-[215px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          activeEventId === 'limited_login'
                            ? 'border-rose-400 bg-gradient-to-r from-[#3B0F1F] via-[#2B1228] to-[#161024] text-white shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-rose-400/50 hover:bg-[#1B1329]'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-400/55 bg-slate-950/90">
                          <img
                            src={ITEM_ICON_URLS.limitedTicket}
                            alt="ตั๋วสุ่มลิมิเต็ด"
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          {canClaimLimitedToday && (
                            <span className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
                              !
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9px] font-black tracking-wider text-rose-300 uppercase">
                              7-DAY LOGIN
                            </span>
                            <span className="font-mono text-[9px] font-bold text-amber-300 tabular-nums">
                              {loginEventClaimedDays}/7
                            </span>
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            ล็อกอิน 7 วันแจกสุ่มลิมิเต็ด x10
                          </div>
                          <div className="truncate text-[10px] text-rose-200/85">
                            {limitedEventComplete
                              ? 'รับครบ 10 ใบแล้ว ✓'
                              : canClaimLimitedToday
                                ? `วันนี้รับฟรี ×${nextLimitedDayDef?.tickets ?? 1} ใบ!`
                                : 'รับวันนี้แล้ว · กลับมาพรุ่งนี้'}
                          </div>
                        </div>
                      </button>

                      {/* Tab 2: Global World Boss Raid */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('world_boss');
                        }}
                        className={`group relative flex min-w-[215px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          activeEventId === 'world_boss'
                            ? 'border-fuchsia-400 bg-gradient-to-r from-[#2D0D42] via-[#211038] to-[#120E24] text-white shadow-[0_0_20px_rgba(192,38,211,0.42)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-fuchsia-400/50 hover:bg-[#1B1230]'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-fuchsia-400/55 bg-slate-950/90">
                          <div
                            role="img"
                            aria-label="บอสโลก"
                            className="h-10 w-10 bg-no-repeat"
                            style={{
                              backgroundImage: `url(${WORLD_BOSS_CONFIG.spriteUrl})`,
                              backgroundSize: '400% 400%',
                              backgroundPosition: '0% 0%',
                              imageRendering: 'pixelated',
                            }}
                          />
                          {wbCanClaimKill && (
                            <span className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
                              !
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9px] font-black tracking-wider text-fuchsia-300 uppercase">
                              WORLD BOSS
                            </span>
                            <span className="font-mono text-[9px] font-bold text-amber-300 tabular-nums">
                              {wbAlive ? `${wbHpPct.toFixed(0)}% HP` : 'ถูกปราบ'}
                            </span>
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            บอสโลก (World Boss)
                          </div>
                          <div className="truncate text-[10px] text-fuchsia-200/85">
                            {wbCanClaimKill
                              ? 'รับรางวัลปราบบอสได้แล้ว!'
                              : wbAlive
                                ? 'ตีร่วมกันทั้งเซิร์ฟเวอร์'
                                : `เกิดใหม่ใน ${formatCountdownHHMMSS(wbRespawnMs)}`}
                          </div>
                        </div>
                      </button>

                      {/* Tab 3: อีเวนท์ GOKU */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('goku_awake');
                        }}
                        className={`group relative flex min-w-[215px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          activeEventId === 'goku_awake'
                            ? 'border-cyan-400 bg-gradient-to-r from-[#0E2B42] via-[#131F3D] to-[#11152A] text-white shadow-[0_0_20px_rgba(56,189,248,0.36)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-cyan-400/50 hover:bg-[#141F36]'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-cyan-300/50 bg-slate-950/90">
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
                            <span className="font-mono text-[9px] font-black tracking-wider text-cyan-300 uppercase">
                              AWAKENING
                            </span>
                            {gokuAwakeClaimed && (
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                            )}
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            อีเวนท์ GOKU
                          </div>
                          <div className="truncate text-[10px] text-cyan-200/80">
                            {gokuAwakeClaimed
                              ? 'รับ Awake Stone แล้ว ✓'
                              : canClaimGokuAwake
                                ? 'พร้อมกดรับ Awake Stone!'
                                : 'เงื่อนไข: มี GOKU (God)'}
                          </div>
                        </div>
                      </button>

                      {/* Tab 4: จักรพรรดิกบฏ (ลูลูช) */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setActiveEventId('lelouch');
                        }}
                        className={`group relative flex min-w-[215px] items-center gap-2.5 overflow-hidden rounded-xl border-2 px-2.5 py-2 text-left transition-all md:min-w-0 ${
                          activeEventId === 'lelouch'
                            ? 'border-amber-400 bg-gradient-to-r from-[#331024] via-[#241135] to-[#131224] text-white shadow-[0_0_20px_rgba(251,191,36,0.34)]'
                            : 'border-white/10 bg-[#111526]/90 text-slate-300 hover:border-amber-400/50 hover:bg-[#1E142C]'
                        }`}
                      >
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-400/50 bg-slate-950/90">
                          <HeroPortraitFrame heroId="LelouchViBritannia" size={38} showRarityTag={false} />
                          {!lelouchClaimed && (
                            <span className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
                              !
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[9px] font-black tracking-wider text-amber-300 uppercase">
                              SECRET FREE
                            </span>
                            {lelouchClaimed && (
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                            )}
                          </div>
                          <div className="truncate font-display text-xs font-extrabold text-white">
                            จักรพรรดิกบฏ (ลูลูช)
                          </div>
                          <div className="truncate text-[10px] text-amber-200/80">
                            {lelouchClaimed ? 'รับลูลูชแล้ว ✓' : 'แจกฟรี ลูลูช SECRET!'}
                          </div>
                        </div>
                      </button>
                    </aside>

                    {/* RIGHT MAIN EVENT CONTENT SHOWCASE */}
                    <section className="min-w-0 flex-1">
                      {activeEventId === 'limited_login' ? (
                        <div
                          className="relative overflow-hidden rounded-2xl border-2 border-rose-400/65 bg-slate-950/95 p-3.5 shadow-[0_12px_40px_rgba(225,29,72,0.28)] sm:p-4"
                          style={{
                            backgroundImage:
                              'radial-gradient(circle at 85% 15%, rgba(244,63,94,0.26), transparent 50%), radial-gradient(circle at 15% 85%, rgba(245,158,11,0.18), transparent 52%)',
                          }}
                        >
                          {/* Top Showcase Header */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                            <div className="flex items-center gap-3">
                              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-amber-300/70 bg-gradient-to-b from-rose-950/90 to-slate-950 shadow-[0_0_20px_rgba(244,63,94,0.4)]">
                                <img
                                  src={ITEM_ICON_URLS.limitedTicket}
                                  alt="ตั๋วอัญเชิญลิมิเต็ด"
                                  referrerPolicy="no-referrer"
                                  className="h-11 w-11 object-contain"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              </div>
                              <div>
                                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black tracking-wider text-rose-300 uppercase">
                                  <span>LIMITED SUMMON TICKET CHECK-IN</span>
                                  <span className="text-white/30">·</span>
                                  <span className="text-amber-300">
                                    รวมทั้งหมด {LIMITED_TICKET_LOGIN_TOTAL} ใบ
                                  </span>
                                </div>
                                <h3 className="mt-0.5 font-display text-base font-black text-[#FFF2CC] sm:text-lg">
                                  กิจกรรมล็อกอิน 7 วัน แจกตั๋วสุ่มลิมิเต็ด ×10!
                                </h3>
                                <p className="text-[11px] text-slate-300">
                                  เช็คอินสะสมครบ 7 วัน รับฟรีตั๋วอัญเชิญลิมิเต็ดรวม 10 ใบ ใช้สุ่มตู้ลิมิเต็ด{' '}
                                  <strong className="text-rose-300">เฟิ่งหวง (Fenghuang UR)</strong> แทนเพชรได้ทันที
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="rounded-xl border border-rose-400/45 bg-rose-950/45 px-3 py-1.5 text-right">
                                <div className="text-[9.5px] font-bold text-rose-200/80">ตั๋วลิมิเต็ดที่มี</div>
                                <div className="font-mono text-base font-black text-amber-200 tabular-nums">
                                  {(profile.limitedTickets ?? 0).toLocaleString()} ใบ
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.playUiClick();
                                  onJumpToLimitedBanner();
                                }}
                                className="rounded-xl border border-amber-300/65 bg-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/30"
                              >
                                ไปตู้เฟิ่งหวง →
                              </button>
                            </div>
                          </div>

                          {/* 7-Day Reward Track Grid */}
                          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                            {LIMITED_TICKET_LOGIN_REWARDS.map((reward) => {
                              const isClaimed = loginEventClaimedDays >= reward.day;
                              const isTodayTarget =
                                !isClaimed &&
                                reward.day === loginEventClaimedDays + 1 &&
                                canClaimLimitedToday;
                              const isGrand = Boolean(reward.highlight);

                              return (
                                <div
                                  key={reward.day}
                                  className={`relative flex flex-col items-center justify-between rounded-xl border-2 p-2.5 text-center transition-all ${
                                    isClaimed
                                      ? 'border-emerald-400/45 bg-emerald-950/25 opacity-80'
                                      : isTodayTarget
                                        ? 'border-amber-300 bg-gradient-to-b from-rose-900/65 via-[#281028] to-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.35)]'
                                        : isGrand
                                          ? 'border-amber-400/60 bg-gradient-to-b from-amber-950/45 via-rose-950/35 to-slate-950'
                                          : 'border-white/12 bg-slate-900/70'
                                  }`}
                                >
                                  <div className="flex w-full items-center justify-between text-[10px] font-black">
                                    <span className={isGrand ? 'text-amber-300' : 'text-slate-300'}>
                                      วันที่ {reward.day}
                                    </span>
                                    {isClaimed && (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                    )}
                                  </div>

                                  <div className="relative my-2 flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-slate-950/80">
                                    <img
                                      src={ITEM_ICON_URLS.limitedTicket}
                                      alt={`วันที่ ${reward.day}`}
                                      referrerPolicy="no-referrer"
                                      className={`h-10 w-10 object-contain ${isClaimed ? 'grayscale-[40%]' : ''}`}
                                      style={{ imageRendering: 'pixelated' }}
                                    />
                                    <span
                                      className={`absolute -right-1.5 -bottom-1.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-black shadow ${
                                        isGrand
                                          ? 'border border-amber-200 bg-gradient-to-r from-amber-500 to-rose-500 text-white'
                                          : 'border border-rose-300/70 bg-rose-600 text-white'
                                      }`}
                                    >
                                      ×{reward.tickets}
                                    </span>
                                  </div>

                                  <div className="text-[10px] font-bold text-slate-200">
                                    {isGrand ? 'รางวัลใหญ่ ×4!' : 'ตั๋วลิมิเต็ด'}
                                  </div>
                                  <div className="mt-1 font-mono text-[9px] font-bold">
                                    {isClaimed ? (
                                      <span className="text-emerald-300">รับแล้ว ✓</span>
                                    ) : isTodayTarget ? (
                                      <span className="animate-pulse text-amber-300">กดรับได้เลย!</span>
                                    ) : (
                                      <span className="text-slate-500">รอเช็คอิน</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Claim Action Row */}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-3">
                            <div className="text-xs text-slate-300">
                              ความคืบหน้าสะสม:{' '}
                              <strong className="font-mono text-amber-300 tabular-nums">
                                {loginEventClaimedDays} / 7 วัน
                              </strong>{' '}
                              <span className="text-slate-400">
                                (รับได้วันละ 1 ครั้ง รีเซ็ต 00:00 น.)
                              </span>
                            </div>

                            {limitedEventComplete ? (
                              <button
                                type="button"
                                disabled
                                className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/50 px-5 py-2.5 text-xs font-extrabold text-emerald-300"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                <span>รับตั๋วครบทั้ง 7 วัน (10 ใบ) แล้ว</span>
                              </button>
                            ) : canClaimLimitedToday ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = onClaimLimitedLoginDay();
                                  if (res) {
                                    setLimitedLoginPopup(res);
                                  }
                                }}
                                className="ui-spring-btn inline-flex items-center gap-2 rounded-xl border-2 border-amber-200/85 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-500 px-5 py-2.5 font-display text-xs font-black text-white shadow-[0_0_24px_rgba(244,63,94,0.5)] transition hover:brightness-110 sm:text-sm"
                              >
                                <Gift className="h-4 w-4" />
                                <span>
                                  กดรับรางวัล วันที่ {loginEventClaimedDays + 1} (ตั๋วลิมิเต็ด ×
                                  {nextLimitedDayDef?.tickets ?? 1})
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-5 py-2.5 text-xs font-bold text-slate-400"
                              >
                                <Clock className="h-4 w-4" />
                                <span>รับรางวัลของวันนี้แล้ว · กลับมาพรุ่งนี้</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : activeEventId === 'world_boss' ? (
                        <div className="space-y-3">
                          {/* Apocalyptic Global World Boss Hero Card */}
                          <div className="relative overflow-hidden rounded-2xl border-2 border-fuchsia-400/75 bg-[#0C0616] shadow-[0_14px_44px_rgba(147,51,234,0.35)]">
                            <img
                              src={WORLD_BOSS_CONFIG.bannerUrl}
                              alt="บอสโลก"
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 h-full w-full object-cover opacity-55"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0516]/95 via-[#130824]/78 to-[#0B0516]/92" />

                            <div className="relative z-10 grid grid-cols-1 items-center gap-3 p-3.5 sm:grid-cols-[1fr_185px] sm:p-4">
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded border border-rose-400/70 bg-rose-600/35 px-2 py-0.5 font-mono text-[9.5px] font-black tracking-wider text-rose-100 uppercase">
                                    GLOBAL WORLD BOSS
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                                      wb.source === 'online'
                                        ? 'border-emerald-400/55 bg-emerald-950/70 text-emerald-300'
                                        : 'border-amber-400/50 bg-amber-950/65 text-amber-200'
                                    }`}
                                  >
                                    {wb.source === 'online' ? (
                                      <>
                                        <Wifi className="h-3 w-3" />
                                        <span>ซิงค์ทั้งเซิร์ฟเวอร์</span>
                                      </>
                                    ) : (
                                      <>
                                        <WifiOff className="h-3 w-3" />
                                        <span>โหมดจำลองในเครื่อง</span>
                                      </>
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundFX.playUiClick();
                                      onRefreshWorldBoss();
                                    }}
                                    disabled={worldBossLoading}
                                    className="inline-flex items-center gap-1 rounded border border-white/20 bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-slate-200 transition hover:border-fuchsia-400/60 hover:text-white"
                                  >
                                    <RefreshCw
                                      className={`h-3 w-3 ${worldBossLoading ? 'animate-spin' : ''}`}
                                    />
                                    <span>รีเฟรช</span>
                                  </button>
                                </div>

                                <div>
                                  <h3 className="bg-gradient-to-r from-fuchsia-200 via-rose-200 to-amber-200 bg-clip-text font-display text-lg font-black text-transparent sm:text-xl">
                                    {wb.bossName}
                                  </h3>
                                  <p className="text-[11px] text-slate-300">
                                    {WORLD_BOSS_CONFIG.subtitleThai} · รอบละ 60 วินาที
                                  </p>
                                </div>

                                {/* Global Shared HP Bar */}
                                <div className="rounded-xl border border-fuchsia-400/45 bg-slate-950/80 p-2.5">
                                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold tabular-nums">
                                    <span className="text-fuchsia-200">
                                      HP รวมทั้งเซิร์ฟเวอร์
                                    </span>
                                    <span className={wbAlive ? 'text-rose-200' : 'text-emerald-300'}>
                                      {wb.currentHp.toLocaleString()} / {wb.maxHp.toLocaleString()} (
                                      {wbHpPct.toFixed(2)}%)
                                    </span>
                                  </div>
                                  <div className="h-3.5 w-full overflow-hidden rounded-full border border-fuchsia-500/45 bg-[#090311]">
                                    <div
                                      className="h-full bg-gradient-to-r from-purple-700 via-fuchsia-500 to-rose-500 transition-all duration-300"
                                      style={{ width: `${wbHpPct}%` }}
                                    />
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                                    <span className="text-slate-300">
                                      ดาเมจสะสมของคุณรอบนี้:{' '}
                                      <strong className="font-mono text-amber-300 tabular-nums">
                                        {wbPlayerDamage.toLocaleString()}
                                      </strong>
                                    </span>
                                    {!wbAlive && (
                                      <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums">
                                        <Clock className="h-3 w-3" />
                                        บอสเกิดใหม่ในอีก {formatCountdownHHMMSS(wbRespawnMs)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Challenge OR Respawn / Kill Reward Action Row */}
                                <div className="flex flex-wrap items-center gap-2">
                                  {wbAlive ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        soundFX.playConfirmChime();
                                        onStartWorldBoss();
                                      }}
                                      className="ui-spring-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-fuchsia-300/85 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-rose-600 px-4 py-2.5 font-display text-xs font-black text-white shadow-[0_0_26px_rgba(217,70,239,0.5)] transition hover:brightness-110 sm:text-sm"
                                    >
                                      <Sword className="h-4 w-4" />
                                      <span>เข้าท้าทายบอสโลก (60 วินาที)</span>
                                    </button>
                                  ) : (
                                    <>
                                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-950/55 px-3 py-2 font-mono text-xs font-extrabold text-amber-200 tabular-nums">
                                        <Clock className="h-4 w-4 text-amber-300" />
                                        <span>บอสเกิดใหม่ในอีก {formatCountdownHHMMSS(wbRespawnMs)}</span>
                                      </div>

                                      {wbAlreadyClaimedKill ? (
                                        <button
                                          type="button"
                                          disabled
                                          className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-950/50 px-4 py-2.5 text-xs font-extrabold text-emerald-300"
                                        >
                                          <CheckCircle2 className="h-4 w-4" />
                                          <span>รับรางวัลปราบบอสโลกแล้ว ✓</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={!wbCanClaimKill || claimingWorldBossChest}
                                          onClick={async () => {
                                            setClaimingWorldBossChest(true);
                                            try {
                                              await onClaimWorldBossKillReward();
                                            } finally {
                                              setClaimingWorldBossChest(false);
                                            }
                                          }}
                                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 font-display text-xs font-black transition sm:text-sm ${
                                            wbCanClaimKill
                                              ? 'border-amber-200 bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 shadow-[0_0_26px_rgba(251,191,36,0.55)] hover:brightness-110'
                                              : 'cursor-not-allowed border-white/15 bg-slate-900/80 text-slate-400'
                                          }`}
                                        >
                                          <Gift className="h-4 w-4" />
                                          <span>
                                            {wbCanClaimKill
                                              ? 'รับรางวัลปราบบอสโลก!'
                                              : 'ต้องเข้าร่วมตีบอสก่อน'}
                                          </span>
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Right Boss Animated 4-Frame Pixel Dragon Preview */}
                              <div className="relative flex flex-col items-center justify-center rounded-xl border border-fuchsia-400/40 bg-slate-950/65 p-2.5">
                                <div
                                  className="pointer-events-none absolute h-32 w-32 animate-pulse rounded-full"
                                  style={{
                                    background:
                                      'radial-gradient(circle, rgba(244,63,94,0.38) 0%, rgba(147,51,234,0.28) 52%, transparent 76%)',
                                  }}
                                />
                                <div
                                  role="img"
                                  aria-label={wb.bossName}
                                  className={`relative z-10 h-36 w-36 bg-no-repeat drop-shadow-[0_0_18px_rgba(217,70,239,0.65)] ${
                                    wbAlive ? '' : 'opacity-45 grayscale'
                                  }`}
                                  style={{
                                    backgroundImage: `url(${WORLD_BOSS_CONFIG.spriteUrl})`,
                                    backgroundSize: '400% 400%',
                                    backgroundPosition: `${((Math.floor(eventNowMs / 1000) % 4) * 100) / 3}% 0%`,
                                    imageRendering: 'pixelated',
                                  }}
                                />
                                <span className="mt-1 font-mono text-[9.5px] font-bold text-fuchsia-200">
                                  ขนาดยักษ์ 2.5× · ธาตุมืด · คลั่งทุก 15 วิ
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Reward Breakdown + Top Damage Leaderboard Grid */}
                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            {/* Rewards Preview */}
                            <div className="space-y-2 rounded-xl border border-white/12 bg-slate-900/80 p-3">
                              <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-amber-200">
                                <Gift className="h-4 w-4 text-amber-300" />
                                <span>ของรางวัลบอสโลก</span>
                              </div>

                              <div className="rounded-lg border border-cyan-400/35 bg-cyan-950/25 p-2.5">
                                <div className="flex items-center justify-between text-xs font-bold text-cyan-200">
                                  <span>1. รางวัลเข้าร่วมต่อรอบ (รับทันที)</span>
                                  <span className="inline-flex items-center gap-1 font-mono text-cyan-100">
                                    <CurrencyKitIcon kind="gem" size={14} />
                                    100 – 300 เพชร
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[10.5px] text-slate-300">
                                  คำนวณตามดาเมจที่ทำได้ภายใน 60 วินาที ยิ่งทำดาเมจสูงยิ่งได้รับเพชรเยอะขึ้นทันทีหลังจบรอบ
                                </p>
                              </div>

                              <div className="rounded-lg border border-amber-400/45 bg-amber-950/25 p-2.5">
                                <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                                  <span>2. กล่องรางวัลปราบบอสโลก (HP = 0)</span>
                                  <span className="inline-flex items-center gap-1 font-mono text-amber-100">
                                    <CurrencyKitIcon kind="gem" size={14} />
                                    500 – 1,500 เพชร
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[10.5px] text-slate-200">
                                  + <strong className="text-rose-300">กล่องสุ่มฮีโร่ระดับ SSR – UR Limited</strong>{' '}
                                  (มีโอกาสได้รับ <strong className="text-amber-200">เฟิ่งหวง UR Limited</strong>!)
                                  บอสจะเกิดใหม่ทุก 12 ชั่วโมงหลังถูกปราบ
                                </p>
                              </div>
                            </div>

                            {/* Live Top Damage Contributors Leaderboard */}
                            <div className="rounded-xl border border-white/12 bg-slate-900/80 p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-fuchsia-200">
                                  <Award className="h-4 w-4 text-amber-300" />
                                  <span>อันดับผู้ทำดาเมจสูงสุด (รอบนี้)</span>
                                </div>
                                <span className="font-mono text-[10px] text-slate-400">
                                  Top {wbLeaderboard.length}
                                </span>
                              </div>

                              {wbLeaderboard.length === 0 ? (
                                <div className="rounded-lg border border-dashed border-white/15 bg-slate-950/60 px-3 py-5 text-center text-xs text-slate-400">
                                  ยังไม่มีผู้ท้าทายในรอบนี้ — กดเข้าท้าทายเพื่อขึ้นเป็นอันดับ 1!
                                </div>
                              ) : (
                                <div className="max-h-[152px] space-y-1.5 overflow-y-auto pr-1">
                                  {wbLeaderboard.slice(0, 10).map((entry, idx) => (
                                    <div
                                      key={entry.userId}
                                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                                        entry.isCurrentPlayer
                                          ? 'border-amber-400/60 bg-amber-950/35'
                                          : 'border-white/8 bg-slate-950/70'
                                      }`}
                                    >
                                      <div className="flex min-w-0 items-center gap-2">
                                        <span
                                          className={`w-5 text-center font-mono text-[11px] font-black ${
                                            idx === 0
                                              ? 'text-amber-300'
                                              : idx === 1
                                                ? 'text-slate-200'
                                                : idx === 2
                                                  ? 'text-orange-300'
                                                  : 'text-slate-400'
                                          }`}
                                        >
                                          #{idx + 1}
                                        </span>
                                        <HeroPortraitFrame
                                          heroId={entry.avatarHeroId}
                                          size={26}
                                          showRarityTag={false}
                                          showRoleBadge={false}
                                        />
                                        <span className="truncate font-bold text-white">
                                          {entry.playerName}
                                          {entry.isCurrentPlayer && (
                                            <span className="ml-1 text-[10px] text-amber-300">
                                              (คุณ)
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                      <span className="shrink-0 font-mono text-[11px] font-extrabold text-fuchsia-200 tabular-nums">
                                        {entry.totalDamage.toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : activeEventId === 'goku_awake' ? (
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
                                        setCutInRevealHeroId('LelouchViBritannia');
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

              {/* ================= HERO COLLECTION ALBUM TAB ================= */}
              {activeTab === 'Collection' && (() => {
                const rarityTiers: RarityType[] = ['SECRET', 'UR', 'SSR', 'SR', 'R'];
                const claimedSet = new Set(profile.claimedCollectionIds ?? []);
                const unclaimedIds = getUnclaimedCollectionHeroIds(profile);
                const totalUnclaimedGems = unclaimedIds.reduce((sum, id) => {
                  const h = HEROES[id];
                  return sum + (h ? COLLECTION_REWARD_GEMS[h.rarity] : 0);
                }, 0);
                const totalOwnedCount = HERO_LIST.filter((h) =>
                  Boolean(profile.ownedHeroes[h.id])
                ).length;
                const completionPct =
                  HERO_LIST.length > 0 ? Math.round((totalOwnedCount / HERO_LIST.length) * 100) : 0;

                const visibleTiers =
                  collectionRarityFilter === 'ALL' ? rarityTiers : [collectionRarityFilter];

                return (
                  <div className="space-y-3 pb-4">
                    {/* Top Summary & Claim-All Bar */}
                    <div className="flex flex-col gap-2.5 rounded-xl border border-[#E6C786]/35 bg-gradient-to-r from-[#171E38] via-[#12172C] to-[#1A1330] p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-black text-[#FFF2CC]">
                            สมุดภาพฮีโร่ทั้งหมดในเกม
                          </span>
                          <span className="rounded border border-amber-400/45 bg-amber-950/60 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-200 tabular-nums">
                            สะสมแล้ว {totalOwnedCount} / {HERO_LIST.length} ตัว ({completionPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full max-w-md overflow-hidden rounded bg-slate-950/90 ring-1 ring-white/10">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all duration-300"
                            style={{ width: `${completionPct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-300">
                          ปลดล็อกฮีโร่ใหม่เพื่อรับเพชรฟรีรายตัว (R +50 · SR +100 · SSR +200 · UR +500 · SECRET +800)
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={unclaimedIds.length === 0}
                          onClick={() => {
                            if (unclaimedIds.length === 0) return;
                            onClaimAllCollection();
                          }}
                          className={`ui-spring-btn relative flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-display text-xs font-black transition ${
                            unclaimedIds.length > 0
                              ? 'border-amber-200 bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.45)] hover:brightness-110'
                              : 'cursor-not-allowed border-white/15 bg-slate-900/80 text-slate-500'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {unclaimedIds.length > 0
                              ? `รับเพชรทั้งหมด (+${totalUnclaimedGems.toLocaleString()})`
                              : 'รับรางวัลครบแล้ว ✓'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Rarity Filter Bar */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['ALL', ...rarityTiers] as const).map((tier) => {
                        const isActive = collectionRarityFilter === tier;
                        const tierHeroes =
                          tier === 'ALL'
                            ? HERO_LIST
                            : HERO_LIST.filter((h) => h.rarity === tier);
                        const tierUnclaimed = tierHeroes.filter(
                          (h) => Boolean(profile.ownedHeroes[h.id]) && !claimedSet.has(h.id)
                        ).length;
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setCollectionRarityFilter(tier);
                            }}
                            className={`relative flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                              isActive
                                ? 'border-amber-300 bg-amber-500/20 text-[#FFF2CC] shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                                : 'border-white/15 bg-slate-950/75 text-slate-300 hover:border-amber-300/50 hover:text-white'
                            }`}
                          >
                            <span>{tier === 'ALL' ? 'ทั้งหมด' : tier}</span>
                            <span className="text-[10px] text-slate-400 tabular-nums">
                              ({tierHeroes.length})
                            </span>
                            {tierUnclaimed > 0 && (
                              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-black text-white">
                                {tierUnclaimed}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Grouped Rarity Sections */}
                    <div className="space-y-4">
                      {visibleTiers.map((rarity) => {
                        const tierHeroes = HERO_LIST.filter((h) => h.rarity === rarity);
                        if (tierHeroes.length === 0) return null;
                        const tierOwned = tierHeroes.filter((h) =>
                          Boolean(profile.ownedHeroes[h.id])
                        ).length;
                        const gemReward = COLLECTION_REWARD_GEMS[rarity];
                        const rInfo = RARITY_INFO[rarity];

                        return (
                          <section
                            key={rarity}
                            className="rounded-xl border border-white/10 bg-slate-950/55 p-2.5 sm:p-3"
                          >
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                              <div className="flex items-center gap-2">
                                <RarityBadge rarity={rarity} />
                                <span className={`font-display text-xs font-extrabold ${rInfo.textClass}`}>
                                  ระดับ {rarity}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                  ({tierOwned} / {tierHeroes.length})
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 rounded border border-sky-400/35 bg-sky-950/45 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
                                <CurrencyKitIcon kind="gem" size={13} />
                                +{gemReward.toLocaleString()} เพชร / ตัว
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                              {tierHeroes.map((hero) => {
                                const ownedData = profile.ownedHeroes[hero.id];
                                const isUnlocked = Boolean(ownedData);
                                const isClaimed = claimedSet.has(hero.id);
                                const isClaimable = isUnlocked && !isClaimed;
                                const elemInfo = ELEMENT_INFO[hero.element];

                                return (
                                  <div
                                    key={hero.id}
                                    className={`relative flex flex-col justify-between rounded-xl border p-2 transition ${
                                      isClaimable
                                        ? 'border-amber-300/85 bg-gradient-to-b from-[#292014] via-[#191628] to-[#0E1120] shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                                        : isUnlocked
                                          ? 'border-white/15 bg-gradient-to-b from-[#161D35] to-[#0D1120]'
                                          : 'border-white/8 bg-[#090C16]/85 opacity-80'
                                    }`}
                                  >
                                    {isClaimable && (
                                      <span className="pointer-events-none absolute -top-1 -right-1 h-3 w-3 animate-pulse rounded-full bg-rose-500 ring-2 ring-slate-950" />
                                    )}

                                    {/* Portrait + Rarity/Element row */}
                                    <div className="flex flex-col items-center text-center">
                                      <div className="flex w-full items-center justify-between gap-1 text-[9.5px]">
                                        <span
                                          className={`font-mono font-bold ${
                                            isUnlocked ? 'text-slate-300' : 'text-slate-500'
                                          }`}
                                        >
                                          {elemInfo.nameThai}
                                        </span>
                                        {isUnlocked && ownedData ? (
                                          <span className="font-mono font-bold text-amber-300 tabular-nums">
                                            Lv.{ownedData.level}
                                          </span>
                                        ) : (
                                          <Lock className="h-3 w-3 text-slate-500" />
                                        )}
                                      </div>

                                      <div className="relative my-1.5 flex h-[72px] w-[72px] items-center justify-center">
                                        <div
                                          className={
                                            isUnlocked
                                              ? ''
                                              : 'brightness-0 contrast-200 opacity-45 grayscale select-none'
                                          }
                                        >
                                          <HeroPortraitFrame heroId={hero.id} size={66} />
                                        </div>
                                      </div>

                                      <div
                                        className={`line-clamp-1 w-full font-display text-[11.5px] font-bold ${
                                          isUnlocked ? 'text-[#FFF2CC]' : 'text-slate-500'
                                        }`}
                                        title={hero.nameThai}
                                      >
                                        {hero.nameThai}
                                      </div>
                                      <div className="line-clamp-1 w-full text-[9.5px] text-slate-400">
                                        {hero.titleThai}
                                      </div>
                                    </div>

                                    {/* Claim / Status Footer */}
                                    <div className="mt-2">
                                      {isClaimable ? (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onClaimCollectionHero(hero.id);
                                          }}
                                          className="ui-spring-btn flex w-full items-center justify-center gap-1 rounded-lg border border-amber-200 bg-gradient-to-r from-amber-500 to-emerald-400 px-2 py-1 font-mono text-[10.5px] font-black text-slate-950 shadow hover:brightness-110"
                                        >
                                          <CurrencyKitIcon kind="gem" size={12} />
                                          <span>รับ +{gemReward} เพชร</span>
                                        </button>
                                      ) : isUnlocked ? (
                                        <div className="flex w-full items-center justify-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2 py-1 font-mono text-[10px] font-bold text-emerald-300">
                                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                                          <span>รับรางวัลแล้ว</span>
                                        </div>
                                      ) : (
                                        <div className="flex w-full items-center justify-center gap-1 rounded-lg border border-white/10 bg-slate-900/75 px-2 py-1 font-mono text-[10px] font-bold text-slate-500">
                                          <Lock className="h-3 w-3 shrink-0" />
                                          <span>ยังไม่ครอบครอง</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* ================= SHOP TAB (MILEAGE EXCHANGE & DAILY GOLD SHOP) ================= */}
              {activeTab === 'Shop' && (
                <ShopModal
                  profile={profile}
                  onBuyDailyShopItem={onBuyDailyShopItem}
                  onExchangeMileageItem={onExchangeMileageItem}
                  onPreviewHero={(heroId) => setPreviewGachaHeroId(heroId)}
                />
              )}
            </div>
          </ChamferedModalFrame>
        </div>
      )}

      {/* Gacha / Shop Hero 5-Slot Skill & Stat Preview Modal */}
      {previewGachaHeroId && HEROES[previewGachaHeroId] && (() => {
        const legacyHero = HEROES[previewGachaHeroId];
        const rpgHero = HERO_CHARACTER_DATA[previewGachaHeroId];
        const rInfo = RARITY_INFO[legacyHero.rarity];
        const classMeta = rpgHero ? RPG_CLASS_META[rpgHero.rpgClass] : null;
        const baseSkills = rpgHero
          ? [
              { label: 'โจมตีปกติ', data: rpgHero.skills.basicAttack, tone: 'border-slate-500/40 bg-slate-900/75 text-slate-200' },
              { label: 'สกิล 1', data: rpgHero.skills.activeSkill1, tone: 'border-sky-400/45 bg-sky-950/35 text-sky-200' },
              { label: 'สกิล 2', data: rpgHero.skills.activeSkill2, tone: 'border-violet-400/45 bg-violet-950/35 text-violet-200' },
              { label: 'อัลติเมท', data: rpgHero.skills.ultimate, tone: 'border-amber-400/60 bg-amber-950/40 text-amber-200' },
              { label: 'ติดตัว (Passive)', data: rpgHero.skills.passive, tone: 'border-emerald-400/45 bg-emerald-950/35 text-emerald-200' },
            ]
          : [];

        return (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
            onClick={() => setPreviewGachaHeroId(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-amber-400/55 bg-[#090E1E] p-4 shadow-[0_0_48px_rgba(0,0,0,0.9)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`shrink-0 overflow-hidden rounded-xl border border-amber-400/50 bg-slate-950/90 ${legacyHero.heroInfoPortraitUrl ? 'h-[74px] w-[74px]' : 'p-1.5'}`}>
                    <PixelHeroSprite
                      heroId={legacyHero.id}
                      size={74}
                      facing="right"
                      animated={!legacyHero.heroInfoPortraitUrl}
                      portraitSlot="heroInfo"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <RarityBadge rarity={legacyHero.rarity} compact />
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-200">
                        <GlowingElementOrb element={legacyHero.element} size={13} />
                        ธาตุ{ELEMENT_INFO[legacyHero.element].nameThai}
                      </span>
                      <span className="rounded border border-white/15 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                        {classMeta?.labelThai ?? legacyHero.roleThai}
                      </span>
                    </div>
                    <h3 className={`mt-1 truncate font-display text-lg font-black ${rInfo.textClass}`}>
                      {legacyHero.nameThai}
                    </h3>
                    <div className="text-[11px] text-slate-300">{legacyHero.titleThai}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewGachaHeroId(null)}
                  className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pt-3">
                {legacyHero.heroInfoPortraitUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-purple-400/40 bg-slate-950 shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
                    <img
                      src={legacyHero.heroInfoPortraitUrl}
                      alt={legacyHero.nameThai}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="block h-52 w-full object-cover object-top select-none sm:h-60"
                      style={{ objectPosition: legacyHero.heroInfoObjectPosition ?? '50% 12%' }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"
                    />
                    {legacyHero.loreThai && (
                      <div className="absolute inset-x-0 bottom-0 px-3 py-2 text-[11px] italic text-purple-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                        &ldquo;{legacyHero.loreThai}&rdquo;
                      </div>
                    )}
                  </div>
                ) : legacyHero.loreThai ? (
                  <div className="rounded-xl border border-purple-400/30 bg-slate-950/80 px-3 py-2 text-[11px] italic text-purple-100">
                    &ldquo;{legacyHero.loreThai}&rdquo;
                  </div>
                ) : null}
                {rpgHero && (
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {[
                      { k: 'HP', v: rpgHero.stats.hp },
                      { k: 'ATK', v: rpgHero.stats.atk },
                      { k: 'DEF', v: rpgHero.stats.def },
                      { k: 'SPD', v: rpgHero.stats.spd },
                      { k: 'CRIT', v: `${Math.round(rpgHero.stats.critRate * 100)}%` },
                      { k: 'CDMG', v: `${Math.round(rpgHero.stats.critDmg * 100)}%` },
                    ].map((st) => (
                      <div key={st.k} className="rounded-xl border border-white/10 bg-slate-950/75 px-2 py-1.5 text-center">
                        <div className="font-mono text-[9.5px] font-bold text-slate-400">{st.k}</div>
                        <div className="font-mono text-xs font-black text-amber-200 tabular-nums">
                          {typeof st.v === 'number' ? st.v.toLocaleString() : st.v}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="font-display text-xs font-bold text-[#FFF2CC]">
                    ชุดสกิล 5 ช่อง (ตัวอย่าง Lv.1)
                  </div>
                  {baseSkills.length > 0 ? (
                    baseSkills.map((sk) => {
                      const mult = 'multiplier' in sk.data ? sk.data.multiplier : 0;
                      const cd = 'cooldown' in sk.data ? (sk.data.cooldown ?? 0) : 0;
                      const eng = 'energyCost' in sk.data ? (sk.data.energyCost ?? 0) : 0;
                      return (
                        <div key={sk.label} className={`rounded-xl border px-3 py-2 ${sk.tone}`}>
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-black/45 px-1.5 py-0.5 font-mono text-[9.5px] font-bold">
                                {sk.label}
                              </span>
                              <span className="font-display text-xs font-bold text-white">
                                {sk.data.nameThai}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-amber-200">
                              {mult > 0 ? `${mult.toFixed(2)}x` : 'บัพ/ติดตัว'}
                              {cd > 0 ? ` · CD ${cd}` : ''}
                              {eng > 0 ? ` · ENG ${eng}` : ''}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-300">
                            {sk.data.descriptionThai}
                          </p>
                        </div>
                      );
                    })
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-slate-900/75 p-3 text-xs text-slate-300">
                      <div className="font-bold text-amber-200">{legacyHero.ultimateNameThai}</div>
                      <p className="mt-1">{legacyHero.ultimateDescThai}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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

      {/* Offline & Active AFK Rewards Chest Modal */}
      {activeTab === 'AFK' && (() => {
        const preview = computeAfkAccumulatedPreview(profile, afkNowMs);
        const capPct = Math.min(100, Math.round((preview.elapsedSeconds / AFK_MAX_SECONDS) * 100));
        const quickUsedToday = Math.max(0, profile.quickAfkCountToday ?? 0);
        const quickRemaining = Math.max(0, AFK_QUICK_FARM_MAX_DAILY - quickUsedToday);
        const canClaimChest = preview.elapsedSeconds >= 60;
        const canQuickFarm = quickRemaining > 0 && profile.gems >= AFK_QUICK_FARM_GEM_COST;

        return (
          <div className="fixed inset-0 z-55 flex items-center justify-center bg-[#040712]/82 p-2.5 sm:p-4 backdrop-blur-sm">
            <ChamferedModalFrame
              className="flex max-h-[90dvh] w-full max-w-lg flex-col"
              surfaceClassName="overflow-y-auto p-3.5 sm:p-4"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-500/25 via-amber-900/35 to-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.35)]">
                    <Gift className="h-6 w-6 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                      OFFLINE IDLE CHEST · สูงสุด 12 ชม.
                    </div>
                    <h2 className="truncate font-display text-base font-black text-[#FFF2CC] sm:text-lg">
                      หีบฟาร์ม AFK (สรุปรางวัลฟาร์ม)
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playModalClose();
                    onClose();
                  }}
                  aria-label="ปิดหน้าต่างหีบฟาร์ม AFK"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900/80 text-slate-300 hover:border-amber-300/60 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Elapsed Timer & Stage Basis */}
              <div className="mt-3 rounded-xl border border-amber-400/35 bg-slate-950/75 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-amber-300" />
                    <span>เวลาที่สะสม:</span>
                    <span className="font-mono text-amber-200 tabular-nums">
                      {formatAfkDurationLongThai(preview.elapsedSeconds)}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                      preview.capped
                        ? 'border-amber-300/80 bg-amber-500/25 text-amber-200 animate-pulse'
                        : 'border-sky-400/45 bg-sky-950/55 text-sky-200'
                    }`}
                  >
                    {preview.capped ? 'เต็ม 12 ชม. MAX!' : `อ้างอิงด่าน ${preview.rates.stageLabel}`}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-white/10 bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all duration-500"
                    style={{ width: `${capPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>ปลดล็อกด่าน {preview.rates.stageLabel} (เพิ่มผลผลิตอัตโนมัติเมื่อผ่านด่านใหม่)</span>
                  <span className="tabular-nums">{capPct}% / 12h</span>
                </div>
              </div>

              {/* Yield Rates */}
              <div className="mt-2.5 rounded-xl border border-white/10 bg-slate-900/65 p-2.5">
                <div className="mb-1.5 text-[10.5px] font-bold text-slate-300">
                  อัตราการผลิตฟาร์มปัจจุบัน:
                </div>
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] font-bold">
                  <div className="rounded-lg border border-amber-400/25 bg-slate-950/80 px-2 py-1.5 text-center">
                    <div className="text-[9.5px] text-slate-400">ทอง / นาที</div>
                    <div className="text-amber-200 tabular-nums">
                      +{preview.rates.goldPerMin.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-400/25 bg-slate-950/80 px-2 py-1.5 text-center">
                    <div className="text-[9.5px] text-slate-400">EXP / นาที</div>
                    <div className="text-emerald-300 tabular-nums">
                      +{preview.rates.expPerMin.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-400/25 bg-slate-950/80 px-2 py-1.5 text-center">
                    <div className="text-[9.5px] text-slate-400">เพชร / ชม.</div>
                    <div className="text-sky-200 tabular-nums">
                      +{preview.rates.gemsPerHour.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-amber-200/90">
                  <span>
                    • สุ่มอุปกรณ์ (R–UR) โอกาส {Math.round(preview.rates.gearChancePerRoll * 100)}% ทุก 30 นาที
                  </span>
                  <span>
                    • หินอีโวโกคู +{preview.rates.evoStonesPerDrop} ชิ้น ({Math.round(preview.rates.evoStoneChancePerRoll * 100)}%)
                  </span>
                </div>
              </div>

              {/* Accumulated Rewards Ready to Claim */}
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                <div className="rounded-lg border border-[#E6C786]/35 bg-[#12172A] p-2">
                  <div className="flex items-center gap-1 text-[10px] text-slate-300">
                    <CurrencyKitIcon kind="gold" size={14} />
                    <span>ทองสะสม</span>
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-black text-[#E6C786] tabular-nums">
                    +{preview.gold.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-400/30 bg-[#12172A] p-2">
                  <div className="text-[10px] text-slate-300">EXP ทีม</div>
                  <div className="mt-0.5 font-mono text-sm font-black text-emerald-300 tabular-nums">
                    +{preview.exp.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-sky-400/35 bg-[#12172A] p-2">
                  <div className="flex items-center gap-1 text-[10px] text-slate-300">
                    <CurrencyKitIcon kind="gem" size={14} />
                    <span>เพชรสะสม</span>
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-black text-sky-200 tabular-nums">
                    +{preview.gems.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-purple-400/35 bg-[#12172A] p-2">
                  <div className="flex items-center gap-1 text-[10px] text-slate-300">
                    <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                    <span>สุ่มโบนัส</span>
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-black text-purple-200 tabular-nums">
                    {preview.lootRolls} รอบ
                  </div>
                </div>
              </div>

              {/* Claimed / Quick-Farm Result Showcase */}
              {lastAfkResult && (
                <div className="mt-2.5 rounded-xl border border-emerald-400/60 bg-emerald-950/35 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-emerald-200">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      {lastAfkResult.kind === 'quick2h'
                        ? 'ฟาร์มด่วน 2 ชม. สำเร็จ!'
                        : 'รับรางวัลหีบ AFK สำเร็จ!'}
                    </span>
                    {lastAfkResult.levelUps > 0 && (
                      <span className="rounded-full border border-amber-300/70 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                        UP +{lastAfkResult.levelUps} LV · +{lastAfkResult.bonusLevelGems} เพชร!
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10.5px] font-bold">
                    <span className="rounded bg-slate-950/80 px-2 py-0.5 text-amber-200">
                      +{lastAfkResult.gold.toLocaleString()} ทอง
                    </span>
                    <span className="rounded bg-slate-950/80 px-2 py-0.5 text-emerald-300">
                      +{lastAfkResult.exp.toLocaleString()} EXP
                    </span>
                    {lastAfkResult.gems > 0 && (
                      <span className="rounded bg-slate-950/80 px-2 py-0.5 text-sky-200">
                        +{lastAfkResult.gems.toLocaleString()} เพชร
                      </span>
                    )}
                    {lastAfkResult.gokuEvoStones > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-950/80 px-2 py-0.5 text-amber-200">
                        <PixelUiIcon src={UI_ICON_URLS.evoStoneGoku} alt="หินอีโวโกคู" size={14} />
                        +{lastAfkResult.gokuEvoStones} หินอีโวโกคู
                      </span>
                    )}
                  </div>
                  {lastAfkResult.droppedGearTemplateIds.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="text-[10px] font-bold text-sky-200">
                        อุปกรณ์ที่ดรอปเข้ากระเป๋า ({lastAfkResult.droppedGearTemplateIds.length} ชิ้น):
                      </div>
                      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                        {lastAfkResult.droppedGearTemplateIds.map((tplId, idx) => {
                          const tpl = GEAR_TEMPLATES[tplId];
                          if (!tpl) return null;
                          const gRarity = GEAR_RARITY_INFO[tpl.rarity];
                          return (
                            <div
                              key={`${tplId}-${idx}`}
                              className={`flex items-center gap-1.5 rounded-lg border bg-slate-950/85 px-2 py-1 ${gRarity.borderClass}`}
                            >
                              <ItemSheetIcon
                                slice={tpl.iconSlice}
                                iconUrl={tpl.iconUrl}
                                rarity={tpl.rarity}
                                size={26}
                                alt={tpl.nameThai}
                              />
                              <span className={`truncate font-display text-[10.5px] font-bold ${gRarity.textClass}`}>
                                [{tpl.rarity}] {tpl.nameThai}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ChamferButton
                  variant="confirm"
                  shimmer={canClaimChest}
                  disabled={!canClaimChest}
                  className="w-full"
                  innerClassName="w-full py-2 px-3 text-xs"
                  onClick={() => {
                    const res = onClaimAfkRewards();
                    if (res) {
                      setLastAfkResult(res);
                      setAfkNowMs(Date.now());
                    }
                  }}
                >
                  <Gift className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {canClaimChest ? 'รับรางวัล AFK' : 'สะสมครบ 1 นาทีก่อนรับ'}
                  </span>
                </ChamferButton>

                <ChamferButton
                  variant="cancel"
                  disabled={!canQuickFarm}
                  className="w-full"
                  innerClassName="w-full py-2 px-3 text-xs text-sky-200"
                  onClick={() => {
                    const res = onQuickAfkFarm();
                    if (res) {
                      setLastAfkResult(res);
                    }
                  }}
                >
                  <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                  <span className="truncate">
                    ฟาร์มด่วน 2 ชม. ({AFK_QUICK_FARM_GEM_COST} เพชร · {quickRemaining}/{AFK_QUICK_FARM_MAX_DAILY})
                  </span>
                </ChamferButton>
              </div>
            </ChamferedModalFrame>
          </div>
        );
      })()}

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
      {/* ==================== HERO EQUIPMENT PICKER MODAL ("เลือกตัวละครที่จะสวมใส่อุปกรณ์นี้") ==================== */}
      {equipPickerGearUid && (() => {
        const targetGear = profile.gearInventory.find((g) => g.uid === equipPickerGearUid);
        const targetTpl = targetGear ? GEAR_TEMPLATES[targetGear.templateId] : null;
        if (!targetGear || !targetTpl) return null;

        const rInfo = GEAR_RARITY_INFO[targetTpl.rarity];
        const currentOwnerId = getGearOwnerHeroId(targetGear, profile.ownedHeroes);
        const currentOwnerName = currentOwnerId
          ? HEROES[currentOwnerId]?.nameThai ?? currentOwnerId
          : null;

        const ownedHeroesSorted = Object.entries(profile.ownedHeroes)
          .filter(([heroId]) => Boolean(HEROES[heroId]))
          .sort(([aId, a], [bId, b]) => {
            const aInSquad = profile.equippedSquad.includes(aId) ? 1 : 0;
            const bInSquad = profile.equippedSquad.includes(bId) ? 1 : 0;
            if (aInSquad !== bInSquad) return bInSquad - aInSquad;
            const aRarity = RARITY_ORDER[HEROES[aId].rarity] ?? 0;
            const bRarity = RARITY_ORDER[HEROES[bId].rarity] ?? 0;
            if (aRarity !== bRarity) return bRarity - aRarity;
            return b.level - a.level;
          });

        const renderDeltaBadge = (label: string, delta: number) => {
          const sign = delta > 0 ? `+${delta.toLocaleString()}` : delta.toLocaleString();
          const cls =
            delta > 0
              ? 'border-emerald-400/50 bg-emerald-950/75 text-emerald-300'
              : delta < 0
                ? 'border-rose-400/50 bg-rose-950/75 text-rose-300'
                : 'border-white/10 bg-slate-900/70 text-slate-400';
          return (
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${cls}`}
            >
              {label} {sign}
            </span>
          );
        };

        return (
          <div
            className="fixed inset-0 z-[74] flex items-center justify-center bg-black/82 p-2.5 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            onClick={() => setEquipPickerGearUid(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#E6C786]/65 bg-gradient-to-b from-[#161D36] via-[#0F1426] to-[#080B16] shadow-[0_18px_50px_rgba(0,0,0,0.85)]"
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-slate-950/85 px-4 py-3">
                <div>
                  <h3 className="font-display text-sm font-black text-[#FFF2CC] sm:text-base">
                    เลือกตัวละครที่จะสวมใส่อุปกรณ์นี้
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    เปรียบเทียบค่าพลัง (+ATK / +HP / +DEF) ก่อนยืนยันสวมใส่ได้ทันที
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEquipPickerGearUid(null)}
                  className="rounded-lg border border-white/15 bg-slate-900 p-1.5 text-slate-300 hover:border-[#E6C786]/60 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Selected Equipment Banner (No element icon!) */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#10162A] px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ItemSheetIcon
                    slice={targetTpl.iconSlice}
                    iconUrl={targetTpl.iconUrl}
                    rarity={targetTpl.rarity}
                    size={44}
                    alt={targetTpl.nameThai}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`font-display text-sm font-extrabold ${rInfo.textClass}`}>
                        [{targetTpl.rarity}] {targetTpl.nameThai}
                      </span>
                      <span className="rounded border border-[#E6C786]/45 bg-slate-950 px-1.5 font-mono text-[10px] font-bold text-[#FFF2CC]">
                        +{targetGear.level}
                        {targetGear.limitBroken ? ' LB' : ''}
                      </span>
                      <span className="rounded border border-white/15 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                        {EQUIP_SLOT_LABEL_THAI[targetTpl.slotType]}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                      {formatGearStatSummary(targetGear)}
                    </div>
                  </div>
                </div>

                {currentOwnerId && (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/55 bg-amber-950/75 px-2.5 py-1 text-[10.5px] font-bold text-amber-200">
                    <HeroPortraitFrame heroId={currentOwnerId} size={18} showRarityTag={false} />
                    <span>สวมใส่โดย: {currentOwnerName}</span>
                  </div>
                )}
              </div>

              {/* Owned Heroes List with Current Slot Gear + Live Stat Diff Preview */}
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                {ownedHeroesSorted.map(([heroId, owned]) => {
                  const def = HEROES[heroId];
                  if (!def) return null;
                  const inSquad = profile.equippedSquad.includes(heroId);
                  const isCurrentOwner = currentOwnerId === heroId;
                  const { deltaAtk, deltaHp, deltaDef, currentSlotGear } =
                    computeHeroEquipStatDiff(profile, heroId, targetGear);
                  const currentSlotTpl = currentSlotGear
                    ? GEAR_TEMPLATES[currentSlotGear.templateId]
                    : null;

                  return (
                    <div
                      key={heroId}
                      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-all ${
                        isCurrentOwner
                          ? 'border-emerald-400/65 bg-emerald-950/25'
                          : 'border-white/12 bg-[#12182D]/90 hover:border-[#E6C786]/50'
                      }`}
                    >
                      {/* Left: Hero Pixel Avatar + Name + Current Slot Item */}
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="relative shrink-0">
                          <HeroPortraitFrame heroId={def.id} size={46} showRarityTag />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-display text-xs font-extrabold text-white sm:text-sm">
                              {def.nameThai}
                            </span>
                            <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                              Lv.{owned.level}
                            </span>
                            {inSquad && (
                              <span className="rounded-full border border-sky-400/50 bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">
                                อยู่ในทีม
                              </span>
                            )}
                          </div>

                          {/* Current gear in this slot */}
                          <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-slate-300">
                            <span className="text-slate-400">
                              {EQUIP_SLOT_LABEL_THAI[targetTpl.slotType]}ปัจจุบัน:
                            </span>
                            {currentSlotGear && currentSlotTpl ? (
                              <span
                                className={`inline-flex items-center gap-1 truncate font-bold ${
                                  GEAR_RARITY_INFO[currentSlotTpl.rarity].textClass
                                }`}
                              >
                                <ItemSheetIcon
                                  slice={currentSlotTpl.iconSlice}
                                  iconUrl={currentSlotTpl.iconUrl}
                                  rarity={currentSlotTpl.rarity}
                                  size={16}
                                  alt={currentSlotTpl.nameThai}
                                />
                                <span className="truncate">
                                  {currentSlotTpl.nameThai} +{currentSlotGear.level}
                                </span>
                              </span>
                            ) : (
                              <span className="font-semibold text-slate-500">ว่าง</span>
                            )}
                          </div>

                          {/* Live Stat Diff Preview (+ATK / +HP / +DEF) */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {isCurrentOwner ? (
                              <span className="rounded border border-emerald-400/50 bg-emerald-950/75 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                                กำลังสวมใส่อุปกรณ์ชิ้นนี้อยู่
                              </span>
                            ) : (
                              <>
                                {renderDeltaBadge('ATK', deltaAtk)}
                                {renderDeltaBadge('HP', deltaHp)}
                                {renderDeltaBadge('DEF', deltaDef)}
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Confirm Equip / Unequip Action */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isCurrentOwner ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              onUnequipGear(targetGear.uid);
                              setEquipPickerGearUid(null);
                            }}
                            className="rounded-lg border border-rose-400/60 bg-rose-950/70 px-3 py-1.5 text-xs font-extrabold text-rose-200 hover:bg-rose-900/75"
                          >
                            ถอดออก
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playConfirmChime();
                              onEquipGear(targetGear.uid, heroId);
                              setEquipPickerGearUid(null);
                            }}
                            className="ui-spring-btn ui-gold-bevel rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold text-[#FFF2CC]"
                          >
                            {currentOwnerId ? 'ย้ายมาสวมใส่' : 'สวมใส่'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Celebratory 7-Day Limited Summon Ticket Claim Popup */}
      {limitedLoginPopup && (
        <div
          className="fixed inset-0 z-[76] flex items-center justify-center bg-black/82 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLimitedLoginPopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-amber-300/85 bg-gradient-to-b from-[#330D20] via-[#1A0D24] to-[#0D0A1A] p-5 text-center text-white shadow-[0_24px_65px_rgba(244,63,94,0.45)]"
          >
            <div className="font-mono text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
              {limitedLoginPopup.isGrandDay ? 'DAY 7 GRAND BONUS!' : `DAY ${limitedLoginPopup.day} CHECK-IN`}
            </div>
            <h3 className="mt-1 font-display text-lg font-black text-[#FFF2CC]">
              รับตั๋วอัญเชิญลิมิเต็ดสำเร็จ!
            </h3>

            <div className="my-4 flex flex-col items-center justify-center">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-rose-400/75 bg-gradient-to-b from-rose-950/90 to-slate-950 shadow-[0_0_32px_rgba(244,63,94,0.5)]">
                <img
                  src={ITEM_ICON_URLS.limitedTicket}
                  alt="ตั๋วอัญเชิญลิมิเต็ด"
                  referrerPolicy="no-referrer"
                  className="h-18 w-18 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
                <span className="absolute -right-2 -bottom-2 rounded-lg border border-amber-200 bg-gradient-to-r from-rose-600 to-amber-500 px-2 py-0.5 font-mono text-sm font-black text-white shadow-lg">
                  +{limitedLoginPopup.tickets}
                </span>
              </div>
              <div className="mt-3 text-xs font-bold text-rose-200">
                ตั๋วอัญเชิญลิมิเต็ด ×{limitedLoginPopup.tickets} ใบ
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-300 tabular-nums">
                คงเหลือทั้งหมด: <strong className="text-amber-300">{limitedLoginPopup.totalTicketsNow.toLocaleString()} ใบ</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFX.playConfirmChime();
                  setLimitedLoginPopup(null);
                  onJumpToLimitedBanner();
                }}
                className="rounded-xl border border-amber-300/80 bg-gradient-to-r from-rose-600 to-amber-500 px-3 py-2 text-xs font-black text-white shadow transition hover:brightness-110"
              >
                ไปสุ่มเฟิ่งหวงเลย!
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setLimitedLoginPopup(null);
                }}
                className="rounded-xl border border-white/20 bg-slate-800/90 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diagonal Split-Screen Anime Cut-In Reveal for Event / Redeem Code UR & SECRET Heroes */}
      {cutInRevealHeroId && HEROES[cutInRevealHeroId] && (
        <DiagonalCutInOverlay
          heroId={cutInRevealHeroId}
          mode="gacha"
          onComplete={() => setCutInRevealHeroId(null)}
        />
      )}
    </>
  );
};

