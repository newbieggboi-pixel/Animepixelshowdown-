import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  FastForward,
  Bot,
  Flag,
  Crown,
  AlertTriangle,
  Upload,
  SlidersHorizontal,
  RotateCcw,
  X,
  Shield,
  ChevronRight,
  RefreshCw,
  Maximize2,
  Minimize2,
  Wrench,
  Code2,
  BookOpen,
  Archive,
  User,
  UserCheck,
  Repeat,
  SkipForward,
  Sparkles,
  CheckCircle2,
  Gift,
  Clock,
  Moon,
  Unlock,
  ChevronsRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Clapperboard,
  Megaphone,
  Swords,
  Zap,
  Star,
  ShoppingBag,
  Cloud,
  CloudOff,
  Loader2,
  Lock,
  Settings,
  Activity,
} from 'lucide-react';
import {
  LanguageToggleButton,
  getHeroDisplayName,
  useLanguage,
} from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { AuthModal } from './AuthModal';
import { HeroDetailModal } from './HeroDetailModal';
import { BattleInfoModal } from './BattleInfoModal';
import { HeroUnlockModal } from './HeroUnlockModal';
import { CelestialPortraitRing, SkillIcon, StatusEffectIcon } from './RpgGameIcons';
import { UpdateLogModal, UPDATE_LOG_HIDE_TODAY_KEY } from './UpdateLogModal';
import { OpeningStoryCutscene } from './OpeningStoryCutscene';
import { FirstBattleTutorialOverlay } from './FirstBattleTutorialOverlay';
import type { Session } from '@supabase/supabase-js';
import {
  checkSupabaseOAuthUrlError,
  extractUsernameFromUser,
  fetchLiveLeaderboard,
  fetchWorldBossStateAndBoard,
  isSupabaseConfigured,
  markWorldBossRewardClaimed,
  signInWithGoogleOAuth,
  submitWorldBossDamage,
  subscribeWorldBossRealtime,
  supabase,
  upsertLeaderboardRecord,
  type CloudPlayerSession,
  type LeaderboardEntry,
  type LeaderboardSortBy,
  type WorldBossSnapshot,
} from '../lib/supabase';
import { CloudSaveService } from '../lib/cloudSaveService';
import {
  BOSS_TEMPLATES,
  HEROES,
  HERO_LIST,
  GACHA_BANNER_RATES,
  ITEM_ICON_URLS,
  UI_ICON_URLS,
  RARITY_INFO,
  ELEMENT_INFO,
  GAME_MODES,
  GEAR_TEMPLATES,
  GEAR_RARITY_INFO,
  TRAITS,
  ELEMENTAL_RAID_BOSSES,
  UR_PITY_THRESHOLD,
  SSR_PITY_THRESHOLD,
  SUMMON_COST_SINGLE,
  SUMMON_COST_TEN,
  LIMITED_BANNER_HERO_ID,
  getFeaturedRateUpUrHero,
  MAX_HERO_STARS,
  HERO_DUPLICATE_SHARDS,
  STORY_CHAPTER_COUNT,
  STORY_STAGES_PER_CHAPTER,
  getStoryChapter,
  getStoryStageId,
  getStoryStageIndex,
  getNextStoryStage,
  getStoryFirstClearGems,
  resolveStageBackground,
  computeTeamSynergies,
  ONLINE_DAILY_QUESTS,
  REDEEM_CODES,
  SEVEN_DAY_LOGIN_REWARDS,
  getLocalDateKey,
  refreshQuestResets,
  incrementQuestMetrics,
  getClaimableQuestCount,
  claimQuestById,
  claimAllReadyQuests,
  canClaimDailyLogin,
  rollInitialRareTrait,
  rollRandomTrait,
  getStarUpgradeRequirement,
  getHeroLevelUpGoldCost,
  getBreakthroughRequirement,
  MAX_GEAR_LEVEL,
  GEAR_LIMIT_BREAK_LEVEL,
  getGearEnhanceCostGems,
  getGearEnhanceSuccessRate,
  getGearLimitBreakReq,
  rollWaveGearDrop,
  rollGearDungeonDrops,
  computeStoryStageSweepRewards,
  getGearDungeonTierDef,
  GEAR_DUNGEON_WAVES,
  getRaidBossWaveLoot,
  autoEquipBestTeam,
  autoEquipBestGearForHero,
  getGearOwnerHeroId,
  syncHeroEquipmentLinks,
  getExpNeeded,
  createStarterProfile,
  EVO_KEY_MAX,
  EVO_KEY_GEM_COST,
  EVO_DUNGEON_STONE_REWARD,
  EVO_DUNGEON_WAVES,
  EVOLUTION_RECIPES,
  syncEvoKeyRegen,
  getGachaPoolByRarity,
  calculateSquadCombatPower,
  resolvePlayerAvatarHeroId,
  AFK_HUD_BADGE_MIN_SECONDS,
  AFK_OFFLINE_POPUP_MIN_SECONDS,
  AFK_QUICK_FARM_GEM_COST,
  AFK_QUICK_FARM_MAX_DAILY,
  AFK_QUICK_FARM_SECONDS,
  computeAfkAccumulatedPreview,
  formatAfkDurationShortThai,
  rollAfkBonusLoot,
  LIMITED_TICKET_LOGIN_REWARDS,
  canClaimLimitedLoginEvent,
  WORLD_BOSS_CONFIG,
  calculateWorldBossParticipationGems,
  calculateWorldBossKillChestGems,
  rollWorldBossKillChestHero,
  COLLECTION_REWARD_GEMS,
  getUnclaimedCollectionHeroIds,
  isAutoAndSpeedUnlocked,
  type GachaBannerType,
  type PlayerProfile,
  type OwnedHeroData,
  type GameMode,
  type ElementType,
  type RarityType,
  type QuestCategory,
} from '../game/data';
import { soundEngine, soundFX } from '../game/soundEngine';
import {
  HeroPortraitFrame,
  PixelEnemySprite,
  PixelHeroSprite,
  RarityBadge,
  ElementCrest,
  RoleEmblem,
  BossIdlePreview,
} from '../game/pixelSprites';
import {
  DEFAULT_PREVIEW_GRID,
  REF_SHEET_HEIGHT,
  REF_SHEET_WIDTH,
  ROBLOX_PRESET_GRID,
  SPRITE_COL,
  spriteSheetManager,
  useSpriteSheetStore,
  type SpriteFrameCol,
} from '../game/spriteSheet';
import {
  bossSpriteSheetManager,
  useBossSpriteStore,
} from '../game/bossSpriteSheet';
import {
  MAX_SKILL_QUEUE_SIZE,
  applyFormationToWorld,
  buildHeroCombatUnits,
  dequeueHeroSkill,
  enqueueHeroSkill,
  spawnWaveEnemies,
  spawnStoryStageEnemies,
  spawnElementalRaidEnemies,
  spawnElementDungeonEnemies,
  spawnLightEvoDungeonEnemies,
  spawnGearDungeonEnemies,
  createCombatWorld,
  resetBattleStats,
  stepCombatWorld,
  submitManualTurnAction,
  syncHeroCombatStatsInPlace,
  triggerBattleStartPassives,
  triggerHeroUltimate,
  triggerPartyStageRun,
  type CombatTurnPhase,
  type CombatUnit,
  type CombatWorldState,
  type HeroBattleStats,
  type ManualTurnActionType,
  type QueuedSkillEntry,
  type UltimateCutInCallbackPayload,
  type BossWarningCallbackPayload,
  type WorldBossFinishPayload,
} from '../game/combatEngine';
import {
  ALL_FORMATION_IDS,
  BossMechanicManager,
  DIFFICULTY_CONFIGS,
  EQUIPMENT_SETS,
  EQUIPMENT_SLOT_META,
  EconomyManager,
  EquipmentManager,
  FORGE_EQUIPMENT_GOLD_COST,
  FORMATION_CONFIGS,
  GachaManager,
  HERO_CHARACTER_DATA,
  MAX_SKILL_LEVEL,
  RewardManager,
  RPG_CLASS_META,
  STATUS_EFFECT_META,
  StatusEffectManager,
  buildAdventureStageData,
  getAdventureStageKey,
  getBossRaidDefinition,
  getElementDungeonDefinition,
  getSkillUpgradeCost,
  getTowerFloorConfig,
  normalizeFormationId,
  normalizeHeroSkillLevels,
  type ActiveStatusEffect,
  type BossActiveIndicator,
  type BossRaidId,
  type CloudSaveStatus,
  type DifficultyTier,
  type EquipmentData,
  type EquipmentSlot,
  type FormationId,
  type FormationRow,
  type HeroSkillSlotKey,
  type TeamPreset,
  type TowerModifierSpec,
  type TurnOrderEntry,
} from '../game/rpg';
import { BattlefieldCanvas } from './BattlefieldCanvas';
import {
  GameModals,
  type GameTab,
  type SummonPullResult,
  type RedeemCodeResult,
  type LoginClaimResult,
  type LimitedLoginClaimResult,
  type AfkClaimSummaryResult,
} from './GameModals';
import { UltimateVfxOverlay, type ActiveUltimateScene } from './UltimateVfxOverlay';
import {
  uiKitTextureManager,
  useUiKitTexture,
} from '../game/uiKitTexture';
import {
  itemSheetRegistry,
  useItemSheetTexture,
} from '../game/itemSheetTexture';
import {
  ChamferButton,
  ChamferedModalFrame,
  CosmicSummonButton,
  CurrencyKitIcon,
  GlowingElementOrb,
  ItemKitIcon,
  ItemSheetIcon,
  PixelUiIcon,
  UltimateReadyBar,
  WingedVictoryBanner,
} from './ModernUiKit';

function formatCompactHp(n: number): string {
  const val = Math.max(0, Math.round(n));
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  if (val >= 10_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return val.toLocaleString();
}

function hasClearedStoryStage1_1(profile: PlayerProfile): boolean {
  if ((profile.clearedStoryStages ?? []).includes('1-1')) return true;
  if ((profile.adventureFirstCleared ?? []).some((key) => key.startsWith('1-1:'))) return true;
  if ((profile.maxStoryChapter ?? 1) > 1) return true;
  if ((profile.maxStoryStage ?? 1) > 1) return true;
  return false;
}

function getStageTrialHeroIds(
  profile: PlayerProfile,
  battleMode: GameMode,
  chapter: number,
  stage: number
): string[] {
  if (battleMode === 'Campaign' && chapter === 1 && stage === 1 && !profile.ownedHeroes.lunaria) {
    return ['lunaria'];
  }
  return [];
}

function grantLunariaToProfile(prev: PlayerProfile): {
  profile: PlayerProfile;
  granted: boolean;
  autoDeployed: boolean;
} {
  if (prev.ownedHeroes.lunaria || !HEROES.lunaria) {
    return { profile: prev, granted: false, autoDeployed: false };
  }
  const initialLevel = Math.max(1, Math.min(40, prev.level || 1));
  const initialLevelCap: 20 | 40 | 60 | 80 = initialLevel > 20 ? 40 : 20;
  const nextOwnedHeroes: typeof prev.ownedHeroes = {
    ...prev.ownedHeroes,
    lunaria: {
      id: 'lunaria',
      level: initialLevel,
      levelCap: initialLevelCap,
      stars: 0,
      copies: 0,
      shards: 0,
      traitId: null,
      equippedDamageId: null,
      equippedTankId: null,
      equippedAccessoryId: null,
      skillLevels: { basic: 1, active1: 1, active2: 1, ultimate: 1, passive: 1 },
    },
  };
  const canAutoDeploy =
    prev.equippedSquad.length < 5 && !prev.equippedSquad.includes('lunaria');
  const nextEquippedSquad = canAutoDeploy
    ? [...prev.equippedSquad, 'lunaria']
    : prev.equippedSquad;
  const nextTeamPresets =
    canAutoDeploy && Array.isArray(prev.teamPresets) && prev.teamPresets.length > 0
      ? prev.teamPresets.map((preset, idx) =>
          idx === 0 && preset.heroIds.length < 5 && !preset.heroIds.includes('lunaria')
            ? { ...preset, heroIds: [...preset.heroIds, 'lunaria'] }
            : preset
        )
      : prev.teamPresets;

  return {
    profile: {
      ...prev,
      ownedHeroes: nextOwnedHeroes,
      equippedSquad: nextEquippedSquad,
      teamPresets: nextTeamPresets,
    },
    granted: true,
    autoDeployed: canAutoDeploy,
  };
}

interface SquadHudSnapshot {
  slotIndex: number;
  unitId: string;
  heroId: string;
  isTrialGuest?: boolean;
  hp: number;
  maxHP: number;
  energy: number;
  activeSkillCooldown: number;
  activeSkill2Cooldown: number;
  basicAttackNameThai: string;
  activeSkillNameThai: string;
  activeSkill2NameThai: string;
  ultimateNameThai: string;
  formationRow: FormationRow;
  isStunned: boolean;
  isActiveTurn: boolean;
  activeStatuses: ActiveStatusEffect[];
}

interface BossHudSnapshot {
  element: ElementType;
  nameThai: string;
  titleThai: string;
  subtitleThai?: string;
  wave: number;
  enrageTier: number;
  hp: number;
  maxHP: number;
  shieldHp: number;
  maxShieldHp: number;
  bossGauge: number;
  squadDebuffs: string[];
  indicators?: BossActiveIndicator[];
  bossUnitId?: string;
}

interface RaidVictoryLootState {
  element: ElementType;
  bossNameThai: string;
  raidNameThai: string;
  wave: number;
  stones: number;
  gems: number;
  gold: number;
  traitTokens: number;
  starFragments: number;
  droppedGearTemplateId: string | null;
}

interface EvoDungeonVictoryState {
  gold: number;
  exp: number;
  stones: number;
  keysLeft: number;
  totalStones: number;
}

interface GearDungeonVictoryState {
  tier: number;
  titleThai: string;
  gold: number;
  exp: number;
  enhanceStones: number;
  droppedGearTemplateIds: string[];
  keysLeft: number;
}

interface PveVictoryModalState {
  mode: 'BossRaid' | 'ElementDungeon';
  titleThai: string;
  subtitleThai: string;
  difficulty: DifficultyTier;
  bossRaidId?: BossRaidId;
  elementDungeonElement?: ElementType;
  gold: number;
  gems: number;
  exp: number;
  enhanceStones: number;
  limitedTickets: number;
  elementalStoneElement?: ElementType;
  elementalStoneCount?: number;
  droppedRpgEquipment: EquipmentData[];
  isFirstClear?: boolean;
}

interface SweepRewardSummaryState {
  kind: 'story' | 'lightEvo' | 'gearDungeon' | 'elementDungeon';
  titleThai: string;
  subtitleThai: string;
  gold: number;
  exp: number;
  enhanceStones: number;
  gems?: number;
  gokuEvoStones?: number;
  elementalStones?: number;
  elementalType?: ElementType;
  droppedGearTemplateIds?: string[];
  droppedRpgEquipment?: EquipmentData[];
  keysLeft?: number;
  chapter?: number;
  stage?: number;
  difficulty?: DifficultyTier;
  sweepCount?: 1 | 5;
  tier?: number;
}

interface StoryOutcomeModalState {
  kind: 'victory' | 'defeat';
  chapter: number;
  stage: number;
  difficulty: DifficultyTier;
  nextChapter: number;
  nextStage: number;
  isFinalCleared: boolean;
  stageId: string;
  chapterTitleThai: string;
  isChapterBoss: boolean;
  gold: number;
  gems: number;
  exp: number;
  enhanceStones: number;
  elementalStones: number;
  element: ElementType;
  isFirstClear: boolean;
  starsEarned?: 1 | 2 | 3;
  limitedTickets?: number;
  droppedRpgEquipment?: EquipmentData[];
  autoCountdownKind: 'next' | 'repeat' | null;
}

interface DefeatSummaryModalState {
  mode: GameMode;
  titleThai: string;
  subtitleThai: string;
  noteThai: string;
  retryLabelThai: string;
  wave: number;
  gearTier?: number;
  raidElement?: ElementType;
  difficulty?: DifficultyTier;
  bossRaidId?: BossRaidId;
  elementDungeonElement?: ElementType;
}

const BOSS_ELEMENTS_ORDER: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

function formatHmsClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export interface PlayableGameProps {
  onOpenRobloxCode?: () => void;
  onOpenGuide?: () => void;
  onExportZip?: () => void;
  exportingZip?: boolean;
  initialSession?: CloudPlayerSession | null;
  initialProfile?: PlayerProfile | null;
  onReturnToTitle?: () => void;
}

export const PlayableGame: React.FC<PlayableGameProps> = ({
  onOpenRobloxCode,
  onOpenGuide,
  onExportZip,
  exportingZip = false,
  initialSession = null,
  initialProfile = null,
  onReturnToTitle,
}) => {
  const { lang, setLang, L } = useLanguage();
  const langRef = useRef(lang);
  langRef.current = lang;
  const [profile, setProfile] = useState<PlayerProfile>(
    () => initialProfile ?? createStarterProfile()
  );
  const autoSpeedUnlocked = isAutoAndSpeedUnlocked(profile);
  const [mode, setMode] = useState<GameMode>('Campaign');
  const [storyChapter, setStoryChapter] = useState<number>(() => profile.maxStoryChapter || 1);
  const [storyStage, setStoryStage] = useState<number>(() => profile.maxStoryStage || 1);
  const [storyDifficulty, setStoryDifficulty] = useState<DifficultyTier>('Normal');
  const [bossRaidId, setBossRaidId] = useState<BossRaidId>('Dragon');
  const [elementDungeonEl, setElementDungeonEl] = useState<ElementType>('Fire');
  const [gearDungeonTier, setGearDungeonTier] = useState<number>(1);
  const [currentInfiniteWave, setCurrentInfiniteWave] = useState<number>(() =>
    Math.max(1, profile.currentInfiniteWave || 1)
  );
  const [raidElement, setRaidElement] = useState<ElementType>('Fire');
  const [wave, setWave] = useState<number>(() =>
    getStoryStageIndex(profile.maxStoryChapter || 1, profile.maxStoryStage || 1)
  );
  const [isPaused, setIsPaused] = useState(false);
  const [battleInfoOpen, setBattleInfoOpen] = useState(false);
  const battleInfoWasPausedRef = useRef(false);
  const [battleInfoSnapshot, setBattleInfoSnapshot] = useState<{
    allies: CombatUnit[];
    enemies: CombatUnit[];
  }>({ allies: [], enemies: [] });
  const [activeTab, setActiveTab] = useState<GameTab>('Play');
  const [requestedSummonBanner, setRequestedSummonBanner] = useState<GachaBannerType>('limited');
  const [updateLogOpen, setUpdateLogOpen] = useState<boolean>(() => {
    try {
      const hiddenDate = localStorage.getItem(UPDATE_LOG_HIDE_TODAY_KEY);
      return hiddenDate !== getLocalDateKey();
    } catch {
      return true;
    }
  });
  const [muted, setMuted] = useState(false);
  const [authSession, setAuthSession] = useState<CloudPlayerSession | null>(
    () => initialSession
  );
  const [authSessionReady, setAuthSessionReady] = useState<boolean>(
    () => Boolean(initialSession) || !isSupabaseConfigured
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudSaveStatus, setCloudSaveStatus] = useState<CloudSaveStatus>(
    () => CloudSaveService.getStatus().status
  );
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardSource, setLeaderboardSource] = useState<'online' | 'offline'>(() =>
    isSupabaseConfigured ? 'online' : 'offline'
  );
  const [leaderboardSortBy, setLeaderboardSortBy] = useState<LeaderboardSortBy>('highest_wave');
  const [leaderboardTotalCount, setLeaderboardTotalCount] = useState<number>(0);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [devDrawerOpen, setDevDrawerOpen] = useState(false);
  const [spritePanelOpen, setSpritePanelOpen] = useState(false);
  const [previewRowHeroId, setPreviewRowHeroId] = useState<string>('kaelth');
  const [dateKeyTick, setDateKeyTick] = useState<string>(() => getLocalDateKey());
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(orientation: landscape)').matches
      : true
  );
  const [isShortLandscape, setIsShortLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(orientation: landscape) and (max-height: 550px)').matches
      : false
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const spriteUploadInputRef = useRef<HTMLInputElement | null>(null);
  const uiKitUploadInputRef = useRef<HTMLInputElement | null>(null);
  const itemSheetUploadInputRef = useRef<HTMLInputElement | null>(null);
  const bossUploadInputRef = useRef<HTMLInputElement | null>(null);
  const bossUploadTargetElementRef = useRef<ElementType>('Fire');
  const spriteSnap = useSpriteSheetStore();
  const uiKitSnap = useUiKitTexture();
  const itemSheetSnap = useItemSheetTexture();
  const bossSnap = useBossSpriteStore();

  // Authoritative 60 FPS collision-synced combat world ref
  const worldRef = useRef<CombatWorldState | null>(null);
  if (!worldRef.current) {
    worldRef.current = createCombatWorld(
      profile,
      getStoryStageIndex(profile.maxStoryChapter || 1, profile.maxStoryStage || 1),
      'Campaign',
      'Fire',
      'Normal',
      profile.maxStoryChapter || 1,
      profile.maxStoryStage || 1
    );
  }

  // Lightweight HUD snapshot for Bottom Character Bar + Right-Side Turn Action Panel (synced ~15Hz)
  const [squadHud, setSquadHud] = useState<SquadHudSnapshot[]>(() =>
    (worldRef.current?.heroes ?? []).map((h) => ({
      slotIndex: h.slotIndex,
      unitId: h.unitId,
      heroId: h.heroId ?? 'GoldenWarrior',
      isTrialGuest: h.isTrialGuest,
      hp: h.hp,
      maxHP: h.maxHP,
      energy: h.energy,
      activeSkillCooldown: h.activeSkillCooldown ?? 0,
      activeSkill2Cooldown: h.activeSkill2Cooldown ?? 0,
      basicAttackNameThai: h.characterData?.skills.basicAttack.nameThai ?? 'โจมตีพื้นฐาน',
      activeSkillNameThai: h.characterData?.skills.activeSkill1?.nameThai ?? 'สกิล 1',
      activeSkill2NameThai: h.characterData?.skills.activeSkill2?.nameThai ?? 'สกิล 2',
      ultimateNameThai: h.ultimateNameThai || h.characterData?.skills.ultimate.nameThai || 'อัลติเมท',
      formationRow: h.formationRow ?? 'FRONT',
      isStunned: StatusEffectManager.hasStatus(h, 'STUN') || h.stunTimer > 0,
      isActiveTurn: worldRef.current?.activeTurnUnitId === h.unitId,
      activeStatuses: (h.activeStatuses ?? []).map((s) => ({ ...s })),
    }))
  );
  const [turnOrderHud, setTurnOrderHud] = useState<TurnOrderEntry[]>(
    () => worldRef.current?.turnOrderPreview ?? []
  );
  const [skillQueueHud, setSkillQueueHud] = useState<QueuedSkillEntry[]>(
    () => worldRef.current?.skillQueue ?? []
  );
  const [activeTurnUnitIdHud, setActiveTurnUnitIdHud] = useState<string | null>(
    () => worldRef.current?.activeTurnUnitId ?? null
  );
  const [turnPhaseHud, setTurnPhaseHud] = useState<CombatTurnPhase>(
    () => worldRef.current?.turnPhase ?? 'IDLE'
  );
  const [heroDetailHeroId, setHeroDetailHeroId] = useState<string | null>(null);
  const [extraBattleControlsOpen, setExtraBattleControlsOpen] = useState<boolean>(false);
  const [battleTurnCountHud, setBattleTurnCountHud] = useState<number>(1);
  const [isCastingSkillHud, setIsCastingSkillHud] = useState<boolean>(false);
  const [leftMenuCollapsed, setLeftMenuCollapsed] = useState<boolean>(false);
  const lastTrackedTurnUnitRef = useRef<string | null>(null);
  const lastTrackedTurnPhaseRef = useRef<CombatTurnPhase>('IDLE');
  const battleTurnCounterRef = useRef<number>(1);

  // Live Top-Center Boss HUD snapshot & Infinite Tower Modifiers
  const [bossHud, setBossHud] = useState<BossHudSnapshot | null>(null);
  const [activeTowerMods, setActiveTowerMods] = useState<TowerModifierSpec[]>([]);
  const [bossWarning, setBossWarning] = useState<{
    id: number;
    element: ElementType;
    bossNameThai: string;
    skillNameThai: string;
  } | null>(null);
  const [raidVictoryLoot, setRaidVictoryLoot] = useState<RaidVictoryLootState | null>(null);
  const [evoDungeonVictory, setEvoDungeonVictory] = useState<EvoDungeonVictoryState | null>(null);
  const [gearDungeonVictory, setGearDungeonVictory] = useState<GearDungeonVictoryState | null>(null);
  const [pveVictoryModal, setPveVictoryModal] = useState<PveVictoryModalState | null>(null);
  const [storyOutcomeModal, setStoryOutcomeModal] = useState<StoryOutcomeModalState | null>(null);
  const [heroUnlockModal, setHeroUnlockModal] = useState<{
    heroId: string;
    autoDeployed: boolean;
  } | null>(null);
  const [openingStoryOpen, setOpeningStoryOpen] = useState<boolean>(() => {
    const startProf = initialProfile ?? createStarterProfile();
    return (startProf.maxStoryChapter || 1) === 1 && (startProf.maxStoryStage || 1) === 1;
  });
  const [firstBattleTutorialOpen, setFirstBattleTutorialOpen] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<number>(0);
  const openingStoryPendingTutorialRef = useRef<boolean>(
    ((initialProfile ?? createStarterProfile()).maxStoryChapter || 1) === 1 &&
      ((initialProfile ?? createStarterProfile()).maxStoryStage || 1) === 1
  );
  const [defeatSummaryModal, setDefeatSummaryModal] = useState<DefeatSummaryModalState | null>(null);
  const [sweepSummary, setSweepSummary] = useState<SweepRewardSummaryState | null>(null);
  const [worldBossSnap, setWorldBossSnap] = useState<WorldBossSnapshot | null>(null);
  const [worldBossLoading, setWorldBossLoading] = useState(false);
  const [worldBossHud, setWorldBossHud] = useState<{
    timeLeft: number;
    damageDealt: number;
    hp: number;
    maxHp: number;
    enrageStacks: number;
  } | null>(null);
  const [worldBossResultModal, setWorldBossResultModal] = useState<{
    damageDealt: number;
    gemsEarned: number;
    bossDefeated: boolean;
    squadWiped: boolean;
    updatedCurrentHp: number;
    maxHp: number;
    totalAccumulatedDamage: number;
  } | null>(null);
  const [worldBossKillChestModal, setWorldBossKillChestModal] = useState<{
    gemsEarned: number;
    heroId: string;
    isNew: boolean;
    shardsGained: number;
  } | null>(null);
  const [battleLogOpen, setBattleLogOpen] = useState(false);
  const [synergyPopoverOpen, setSynergyPopoverOpen] = useState(false);
  const [battleStatsSnap, setBattleStatsSnap] = useState<HeroBattleStats[]>([]);
  const [afkNowMs, setAfkNowMs] = useState<number>(() => Date.now());
  const [activeAfkMode, setActiveAfkMode] = useState(false);
  const [wakeLockStatus, setWakeLockStatus] = useState<'idle' | 'active' | 'unsupported'>('idle');
  const [oledDimmerOpen, setOledDimmerOpen] = useState(false);
  const [afkSessionSeconds, setAfkSessionSeconds] = useState(0);
  const [afkSessionGold, setAfkSessionGold] = useState(0);
  const [afkSessionGems, setAfkSessionGems] = useState(0);
  const [oledSlidePct, setOledSlidePct] = useState(0);
  const [oledDragging, setOledDragging] = useState(false);
  const [rightSquadOpen, setRightSquadOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [bottomSkillDockOpen, setBottomSkillDockOpen] = useState<boolean>(true);

  const [waveBanner, setWaveBanner] = useState<{
    id: number;
    wave: number;
    isBoss: boolean;
    titleOverride?: string;
    subtitleOverride?: string;
  } | null>(() => {
    const ch = profile.maxStoryChapter || 1;
    const st = profile.maxStoryStage || 1;
    const chDef = getStoryChapter(ch);
    return {
      id: 1,
      wave: getStoryStageIndex(ch, st),
      isBoss: st === STORY_STAGES_PER_CHAPTER,
      titleOverride: `ด่าน ${ch}-${st}`,
      subtitleOverride: chDef.titleThai,
    };
  });
  const [ultScene, setUltScene] = useState<ActiveUltimateScene | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [towerGearDrop, setTowerGearDrop] = useState<{
    id: number;
    templateId: string;
    floor: number;
  } | null>(null);

  const profileRef = useRef(profile);
  const waveRef = useRef(wave);
  const modeRef = useRef(mode);
  const storyChapterRef = useRef(storyChapter);
  const storyStageRef = useRef(storyStage);
  const storyDifficultyRef = useRef(storyDifficulty);
  const bossRaidIdRef = useRef(bossRaidId);
  const elementDungeonElRef = useRef(elementDungeonEl);
  const gearDungeonTierRef = useRef(gearDungeonTier);
  const currentInfiniteWaveRef = useRef(currentInfiniteWave);
  const raidElementRef = useRef(raidElement);
  const pausedRef = useRef(isPaused);
  const raidVictoryOpenRef = useRef(false);
  const evoDungeonVictoryOpenRef = useRef(false);
  const gearDungeonVictoryOpenRef = useRef(false);
  const pveVictoryOpenRef = useRef(false);
  const storyOutcomeOpenRef = useRef(false);
  const heroUnlockOpenRef = useRef(false);
  const lunariaRetroCheckedRef = useRef(false);
  const defeatSummaryOpenRef = useRef(false);
  const worldBossResultOpenRef = useRef(false);
  const autoStageTimerRef = useRef<number | null>(null);
  const fxIdRef = useRef(10);
  const authSessionRef = useRef<CloudPlayerSession | null>(null);
  const guestSessionUidRef = useRef<string>(
    `session_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );
  const skipNextCloudDebounceRef = useRef(false);
  const activeTabRef = useRef<GameTab>(activeTab);
  const activeAfkModeRef = useRef(activeAfkMode);
  const wakeLockSentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const welcomeAfkShownRef = useRef(false);
  const oledTrackRef = useRef<HTMLDivElement | null>(null);
  const oledSlideActiveRef = useRef(false);

  const clearAutoStageTimer = useCallback(() => {
    if (autoStageTimerRef.current !== null) {
      window.clearTimeout(autoStageTimerRef.current);
      autoStageTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAutoStageTimer();
    };
  }, [clearAutoStageTimer]);

  profileRef.current = profile;
  waveRef.current = wave;
  modeRef.current = mode;
  storyDifficultyRef.current = storyDifficulty;
  bossRaidIdRef.current = bossRaidId;
  elementDungeonElRef.current = elementDungeonEl;
  gearDungeonTierRef.current = gearDungeonTier;
  currentInfiniteWaveRef.current = currentInfiniteWave;
  raidElementRef.current = raidElement;
  pausedRef.current = isPaused;
  raidVictoryOpenRef.current = raidVictoryLoot !== null;
  evoDungeonVictoryOpenRef.current = evoDungeonVictory !== null;
  gearDungeonVictoryOpenRef.current = gearDungeonVictory !== null;
  pveVictoryOpenRef.current = pveVictoryModal !== null;
  storyOutcomeOpenRef.current = storyOutcomeModal !== null;
  heroUnlockOpenRef.current = heroUnlockModal !== null;
  const openingStoryOpenRef = useRef(openingStoryOpen);
  openingStoryOpenRef.current = openingStoryOpen;
  const firstBattleTutorialOpenRef = useRef(firstBattleTutorialOpen);
  firstBattleTutorialOpenRef.current = firstBattleTutorialOpen;
  defeatSummaryOpenRef.current = defeatSummaryModal !== null;
  worldBossResultOpenRef.current = worldBossResultModal !== null;
  authSessionRef.current = authSession;
  activeTabRef.current = activeTab;
  activeAfkModeRef.current = activeAfkMode;

  const getEffectivePlayerId = useCallback(() => {
    return authSessionRef.current?.id ?? guestSessionUidRef.current;
  }, []);

  const refreshWorldBoss = useCallback(
    async (silent = true) => {
      if (!silent) setWorldBossLoading(true);
      try {
        const snap = await fetchWorldBossStateAndBoard(getEffectivePlayerId());
        setWorldBossSnap(snap);
        return snap;
      } finally {
        if (!silent) setWorldBossLoading(false);
      }
    },
    [getEffectivePlayerId]
  );

  // Sync Global World Boss on mount, via Realtime, and periodic polling when Events/WorldBoss is active
  useEffect(() => {
    void refreshWorldBoss(true);
    const unsub = subscribeWorldBossRealtime(() => {
      void refreshWorldBoss(true);
    });
    return () => {
      unsub();
    };
  }, [refreshWorldBoss]);

  useEffect(() => {
    if (activeTab !== 'Events' && mode !== 'WorldBoss') return;
    void refreshWorldBoss(false);
    const id = window.setInterval(() => {
      void refreshWorldBoss(true);
    }, 15000);
    return () => window.clearInterval(id);
  }, [activeTab, mode, refreshWorldBoss]);

  useEffect(() => {
    return CloudSaveService.subscribe((nextStatus, syncedAt) => {
      setCloudSaveStatus(nextStatus);
      setCloudSyncing(nextStatus === 'saving' || nextStatus === 'loading');
      if (syncedAt !== null) {
        setLastCloudSyncAt(syncedAt);
      }
    });
  }, []);

  const saveToCloudNow = useCallback(
    async (profileToSave: PlayerProfile, silent = true) => {
      const activeSession = authSessionRef.current;
      if (!activeSession || !isSupabaseConfigured) return;

      const res = await CloudSaveService.saveNow(activeSession, profileToSave);
      if (res.ok) {
        if (!silent) {
          setToast('บันทึกเซฟขึ้นคลาวด์สำเร็จ!');
          window.setTimeout(() => {
            setToast((prev) => (prev === 'บันทึกเซฟขึ้นคลาวด์สำเร็จ!' ? null : prev));
          }, 2500);
        }
      } else if (!silent) {
        setToast('ซิงค์คลาวด์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
        window.setTimeout(() => {
          setToast((prev) =>
            prev === 'ซิงค์คลาวด์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง' ? null : prev
          );
        }, 3000);
      }
    },
    []
  );

  const syncLeaderboardRecord = useCallback(
    async (profileOverride?: PlayerProfile, sessionOverride?: CloudPlayerSession | null) => {
      const activeSession =
        sessionOverride !== undefined ? sessionOverride : authSessionRef.current;
      if (!activeSession?.id || !isSupabaseConfigured) return;

      const targetProfile = profileOverride ?? profileRef.current;
      const displayName =
        targetProfile.playerName?.trim() || activeSession.username.trim() || 'Player';
      const avatarHeroId = resolvePlayerAvatarHeroId(targetProfile);
      const highestInfWave = Math.max(1, targetProfile.highestInfiniteWave || 1);
      const highestChapterIdx = getStoryStageIndex(
        targetProfile.maxStoryChapter || 1,
        targetProfile.maxStoryStage || 1
      );
      const squadPower = calculateSquadCombatPower(targetProfile);

      await upsertLeaderboardRecord({
        userId: activeSession.id,
        playerName: displayName,
        avatarHeroId,
        highestWave: highestInfWave,
        highestChapter: highestChapterIdx,
        squadPower,
      });
    },
    []
  );

  const refreshLeaderboard = useCallback(
    async (sortOverride?: LeaderboardSortBy) => {
      const activeSort = sortOverride ?? leaderboardSortBy;
      const activeSession = authSessionRef.current;
      setLeaderboardLoading(true);
      setLeaderboardError(null);
      try {
        // Only logged-in players sync their personal record to public.leaderboard
        if (activeSession?.id && isSupabaseConfigured) {
          await syncLeaderboardRecord(profileRef.current, activeSession);
        }
        const res = await fetchLiveLeaderboard({
          sortBy: activeSort,
          currentUserId: activeSession?.id ?? null,
        });
        setLeaderboardEntries(res.entries);
        setLeaderboardTotalCount(res.totalCount);
        setLeaderboardSource(res.source);
        setLeaderboardError(res.error ?? null);
      } finally {
        setLeaderboardLoading(false);
      }
    },
    [leaderboardSortBy, syncLeaderboardRecord]
  );

  useEffect(() => {
    if (activeTab === 'Leaderboard') {
      void refreshLeaderboard();
    }
  }, [activeTab, refreshLeaderboard]);

  // Auto-upsert public.leaderboard whenever a logged-in player's Squad Power, Avatar, Name, Infinite Wave, or Story Stage changes
  const currentSquadPower = calculateSquadCombatPower(profile);
  const currentAvatarHeroId = resolvePlayerAvatarHeroId(profile);
  const currentHighestChapterIdx = getStoryStageIndex(
    profile.maxStoryChapter || 1,
    profile.maxStoryStage || 1
  );
  const currentHighestInfWave = Math.max(1, profile.highestInfiniteWave || 1);
  const currentLeaderboardName =
    profile.playerName?.trim() || authSession?.username?.trim() || '';

  useEffect(() => {
    if (!authSession?.id || !isSupabaseConfigured) return;
    const timer = window.setTimeout(() => {
      void syncLeaderboardRecord(profileRef.current, authSession);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    authSession,
    currentSquadPower,
    currentAvatarHeroId,
    currentHighestChapterIdx,
    currentHighestInfWave,
    currentLeaderboardName,
    syncLeaderboardRecord,
  ]);

  // Periodically sync offline/online Evolution Key regeneration (+1 every 2 hours, cap 10/10)
  useEffect(() => {
    const syncKeys = () => {
      const cur = profileRef.current;
      const synced = syncEvoKeyRegen(cur, Date.now());
      if (
        synced.evoKeys !== cur.evoKeys ||
        synced.lastEvoKeyTimestamp !== cur.lastEvoKeyTimestamp
      ) {
        profileRef.current = synced;
        setProfile(synced);
      }
    };
    syncKeys();
    const intervalId = window.setInterval(syncKeys, 15000);
    window.addEventListener('focus', syncKeys);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncKeys();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncKeys);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Strictly Cloud-Only Auto-Save (1.2s debounce via CloudSaveService; zero LocalStorage saves)
  useEffect(() => {
    if (!authSession || !isSupabaseConfigured) return;
    if (skipNextCloudDebounceRef.current) {
      skipNextCloudDebounceRef.current = false;
      return;
    }
    CloudSaveService.scheduleSave(authSession, profile, 1200);
  }, [profile, authSession]);

  // Restore existing Supabase session on load, listen to all auth state changes, & hydrate cloud save
  useEffect(() => {
    const oauthErr = checkSupabaseOAuthUrlError();
    if (oauthErr) {
      showToast(oauthErr.split('\n')[0] || 'ล็อกอิน Google ไม่สำเร็จ');
    }

    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      setAuthSessionReady(true);
      return;
    }
    let cancelled = false;
    let lastHydratedUserId: string | null = null;

    const applyAuthenticatedSession = async (session: Session | null, forceHydrate = false) => {
      if (cancelled) return;
      if (!session?.user) {
        lastHydratedUserId = null;
        CloudSaveService.markSignedOut();
        setAuthSession(null);
        authSessionRef.current = null;
        setAuthSessionReady(true);
        return;
      }

      const user = session.user;
      const username = extractUsernameFromUser(user);
      const nextSession: CloudPlayerSession = { id: user.id, username };
      setAuthSession(nextSession);
      authSessionRef.current = nextSession;
      setAuthSessionReady(true);

      if (!forceHydrate && lastHydratedUserId === user.id) return;
      lastHydratedUserId = user.id;

      try {
        const cloudRes = await CloudSaveService.load(user.id);
        if (cancelled) return;

        const resolvedUsername = cloudRes.username ?? username;
        const finalSession: CloudPlayerSession =
          resolvedUsername !== nextSession.username
            ? { id: user.id, username: resolvedUsername }
            : nextSession;

        if (finalSession !== nextSession) {
          setAuthSession(finalSession);
          authSessionRef.current = finalSession;
        }

        if (cloudRes.profile) {
          let loadedProfile = cloudRes.profile;
          let retroLunariaUnlock: { autoDeployed: boolean } | null = null;
          if (hasClearedStoryStage1_1(loadedProfile) && !loadedProfile.ownedHeroes.lunaria) {
            const grantRes = grantLunariaToProfile(loadedProfile);
            if (grantRes.granted) {
              loadedProfile = grantRes.profile;
              retroLunariaUnlock = { autoDeployed: grantRes.autoDeployed };
            }
          }
          skipNextCloudDebounceRef.current = true;
          setProfile(loadedProfile);
          profileRef.current = loadedProfile;
          if (loadedProfile.settings?.language === 'th' || loadedProfile.settings?.language === 'en') {
            setLang(loadedProfile.settings.language);
          }
          const restoredInf = Math.max(1, loadedProfile.currentInfiniteWave || 1);
          setCurrentInfiniteWave(restoredInf);
          currentInfiniteWaveRef.current = restoredInf;
          const restoredCh = loadedProfile.maxStoryChapter || 1;
          const restoredSt = loadedProfile.maxStoryStage || 1;
          setStoryChapter(restoredCh);
          storyChapterRef.current = restoredCh;
          setStoryStage(restoredSt);
          storyStageRef.current = restoredSt;
          if (worldRef.current) {
            const trialHeroIds = getStageTrialHeroIds(
              loadedProfile,
              modeRef.current,
              restoredCh,
              restoredSt
            );
            worldRef.current.heroes = buildHeroCombatUnits(loadedProfile, { trialHeroIds });
            triggerBattleStartPassives(worldRef.current);
          }
          if (retroLunariaUnlock) {
            lunariaRetroCheckedRef.current = true;
            void CloudSaveService.saveNow(finalSession, loadedProfile);
            setHeroUnlockModal({
              heroId: 'lunaria',
              autoDeployed: retroLunariaUnlock.autoDeployed,
            });
          }
          const isLandingStage1_1 =
            modeRef.current === 'Campaign' && restoredCh === 1 && restoredSt === 1;
          openingStoryPendingTutorialRef.current = isLandingStage1_1;
          setFirstBattleTutorialOpen(false);
          setTutorialStep(0);
          setOpeningStoryOpen(isLandingStage1_1);
          if (!welcomeAfkShownRef.current) {
            const awaySec = Math.floor(
              (Date.now() - (loadedProfile.lastAfkClaimTimestamp || Date.now())) / 1000
            );
            const closedSec = Math.floor(
              (Date.now() - (loadedProfile.lastSavedTimestamp || Date.now())) / 1000
            );
            if (awaySec >= AFK_OFFLINE_POPUP_MIN_SECONDS || closedSec >= AFK_OFFLINE_POPUP_MIN_SECONDS) {
              welcomeAfkShownRef.current = true;
              setAfkNowMs(Date.now());
              setActiveTab('AFK');
            }
          }
          void syncLeaderboardRecord(loadedProfile, finalSession);
        } else if (!cloudRes.error) {
          await CloudSaveService.saveNow(finalSession, profileRef.current);
          void syncLeaderboardRecord(profileRef.current, finalSession);
        }
      } catch {
        // Safely continue with active session even if cloud save fetch transiently fails
      }
    };

    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      if (_event === 'SIGNED_OUT') {
        void applyAuthenticatedSession(null);
        return;
      }
      if (session?.user) {
        const isFreshSignIn = _event === 'SIGNED_IN';
        void applyAuthenticatedSession(session, isFreshSignIn);
      }
    });

    const initSession = async () => {
      try {
        CloudSaveService.markLoading();
        const { data, error } = await client.auth.getSession();
        if (error) {
          console.error('Supabase getSession error:', error);
        }
        if (cancelled) return;

        if (data.session?.user) {
          await applyAuthenticatedSession(data.session, true);
          return;
        }

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const code = params.get('code');
          if (code) {
            const { data: exchanged, error: exchangeErr } =
              await client.auth.exchangeCodeForSession(code);
            if (exchangeErr) {
              CloudSaveService.markSignedOut();
              setAuthSessionReady(true);
              showToast(`แลก Session ล็อกอิน Google ไม่สำเร็จ: ${exchangeErr.message}`);
              return;
            }
            if (!cancelled && exchanged.session?.user) {
              try {
                window.history.replaceState(null, '', window.location.pathname);
              } catch {
                // Ignore history errors
              }
              await applyAuthenticatedSession(exchanged.session, true);
              return;
            }
          }
        }

        CloudSaveService.markSignedOut();
        setAuthSessionReady(true);
      } catch {
        CloudSaveService.markSignedOut();
        setAuthSessionReady(true);
      }
    };

    void initSession();

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, [syncLeaderboardRecord]);

  // Unlock Web Audio cleanly on first mobile tap / interaction, play global button click SFX, & sync mute state
  useEffect(() => {
    const unlock = () => soundEngine.unlockAudio();
    const handleGlobalButtonClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.getAttribute('data-mute-toggle') === 'true') return;
      soundEngine.unlockAudio();
      soundEngine.playButtonClick();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    document.addEventListener('click', handleGlobalButtonClick, true);
    const unsub = soundEngine.subscribe(() => setMuted(soundEngine.muted));
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('click', handleGlobalButtonClick, true);
      unsub();
    };
  }, []);

  // Auto-check 00:00 local midnight / Monday 00:00 resets for Daily/Weekly Quests & 7-Day Login
  useEffect(() => {
    const checkPeriodResets = () => {
      const todayKey = getLocalDateKey();
      setDateKeyTick((prev) => (prev === todayKey ? prev : todayKey));
      setProfile((prev) => {
        const refreshed = refreshQuestResets(prev);
        if (refreshed !== prev) {
          profileRef.current = refreshed;
        }
        return refreshed;
      });
    };
    const intervalId = window.setInterval(checkPeriodResets, 30000);
    window.addEventListener('focus', checkPeriodResets);
    document.addEventListener('visibilitychange', checkPeriodResets);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkPeriodResets);
      document.removeEventListener('visibilitychange', checkPeriodResets);
    };
  }, []);

  // Track live daily online seconds + AFK ticker + flush lastSavedTimestamp on page hide/unload
  useEffect(() => {
    const initialCur = profileRef.current;
    if (!welcomeAfkShownRef.current) {
      const nowInit = Date.now();
      const afkSec = Math.floor((nowInit - (initialCur.lastAfkClaimTimestamp || nowInit)) / 1000);
      const offlineSec = Math.floor((nowInit - (initialCur.lastSavedTimestamp || nowInit)) / 1000);
      if (afkSec >= AFK_OFFLINE_POPUP_MIN_SECONDS || offlineSec >= AFK_OFFLINE_POPUP_MIN_SECONDS) {
        welcomeAfkShownRef.current = true;
        setAfkNowMs(nowInit);
        setActiveTab('AFK');
      }
    }

    const flushSaveOnHide = () => {
      if (document.visibilityState === 'hidden') {
        void CloudSaveService.flushPending();
      } else if (document.visibilityState === 'visible') {
        setAfkNowMs(Date.now());
      }
    };
    const flushOnPageHide = () => {
      void CloudSaveService.flushPending();
    };
    document.addEventListener('visibilitychange', flushSaveOnHide);
    window.addEventListener('pagehide', flushOnPageHide);

    let pendingSecs = 0;
    let afkTickCount = 0;
    const intervalId = window.setInterval(() => {
      afkTickCount += 1;
      if (activeAfkModeRef.current) {
        setAfkSessionSeconds((prev) => prev + 1);
        setAfkNowMs(Date.now());
      } else if (afkTickCount % 15 === 0) {
        setAfkNowMs(Date.now());
      }

      if (document.visibilityState !== 'visible') return;
      pendingSecs += 1;
      const cur = refreshQuestResets(profileRef.current);
      const nextSecs = (cur.onlineSecondsToday ?? 0) + 1;
      const crossedMilestone = ONLINE_DAILY_QUESTS.some(
        (oq) => (cur.onlineSecondsToday ?? 0) < oq.targetSeconds && nextSecs >= oq.targetSeconds
      );
      const nextProfile: PlayerProfile = {
        ...cur,
        onlineSecondsToday: nextSecs,
      };
      profileRef.current = nextProfile;

      if (activeTabRef.current === 'Quests' || crossedMilestone || pendingSecs >= 10) {
        pendingSecs = 0;
        setProfile((prev) => {
          const freshPrev = refreshQuestResets(prev);
          const mergedSecs = Math.max(nextSecs, (freshPrev.onlineSecondsToday ?? 0) + 1);
          const merged: PlayerProfile = {
            ...freshPrev,
            onlineSecondsToday: mergedSecs,
          };
          profileRef.current = merged;
          return merged;
        });
      }
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', flushSaveOnHide);
      window.removeEventListener('pagehide', flushOnPageHide);
    };
  }, []);

  // Track mobile/desktop landscape orientation, short-height landscape (<=550px), and fullscreen status
  useEffect(() => {
    const mqLandscape = window.matchMedia('(orientation: landscape)');
    const mqShort = window.matchMedia('(orientation: landscape) and (max-height: 550px)');
    const updateMedia = () => {
      setIsLandscape(mqLandscape.matches);
      setIsShortLandscape(mqShort.matches);
    };
    const updateFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    updateMedia();
    updateFs();
    mqLandscape.addEventListener('change', updateMedia);
    mqShort.addEventListener('change', updateMedia);
    window.addEventListener('resize', updateMedia);
    document.addEventListener('fullscreenchange', updateFs);
    document.addEventListener('webkitfullscreenchange', updateFs);
    return () => {
      mqLandscape.removeEventListener('change', updateMedia);
      mqShort.removeEventListener('change', updateMedia);
      window.removeEventListener('resize', updateMedia);
      document.removeEventListener('fullscreenchange', updateFs);
      document.removeEventListener('webkitfullscreenchange', updateFs);
    };
  }, []);

  // Dynamically switch multi-track BGM: Boss Fight -> Infinite/Tower -> Normal Stage
  useEffect(() => {
    const isStoryBoss = mode === 'Campaign' && storyStage === STORY_STAGES_PER_CHAPTER;
    const bossActive =
      mode === 'ElementalRaid' ||
      mode === 'WorldBoss' ||
      isStoryBoss ||
      (mode !== 'Campaign' && wave % 5 === 0) ||
      bossHud !== null;
    if (bossActive) {
      soundEngine.setBgmTrack('boss');
    } else if (mode === 'Endless' || mode === 'InfiniteTower') {
      soundEngine.setBgmTrack('infinite');
    } else {
      soundEngine.setBgmTrack('normal');
    }
  }, [mode, wave, storyStage, bossHud]);

  const syncSquadHudNow = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    setSquadHud(
      world.heroes.map((h) => ({
        slotIndex: h.slotIndex,
        unitId: h.unitId,
        heroId: h.heroId ?? 'GoldenWarrior',
        isTrialGuest: h.isTrialGuest,
        hp: h.hp,
        maxHP: h.maxHP,
        energy: h.energy,
        activeSkillCooldown: h.activeSkillCooldown ?? 0,
        activeSkill2Cooldown: h.activeSkill2Cooldown ?? 0,
        basicAttackNameThai: h.characterData?.skills.basicAttack.nameThai ?? 'โจมตีพื้นฐาน',
        activeSkillNameThai: h.characterData?.skills.activeSkill1?.nameThai ?? 'สกิล 1',
        activeSkill2NameThai: h.characterData?.skills.activeSkill2?.nameThai ?? 'สกิล 2',
        ultimateNameThai: h.ultimateNameThai || h.characterData?.skills.ultimate.nameThai || 'อัลติเมท',
        formationRow: h.formationRow ?? 'FRONT',
        isStunned: StatusEffectManager.hasStatus(h, 'STUN') || h.stunTimer > 0,
        isActiveTurn: world.activeTurnUnitId === h.unitId,
        activeStatuses: (h.activeStatuses ?? []).map((s) => ({ ...s })),
      }))
    );
    setTurnOrderHud([...(world.turnOrderPreview ?? [])]);
    setSkillQueueHud([...(world.skillQueue ?? [])]);
    setActiveTurnUnitIdHud(world.activeTurnUnitId ?? null);
    setTurnPhaseHud(world.turnPhase);
    setIsCastingSkillHud(
      Boolean(
        world.activeActionIsQueuedSkill ||
          world.heroes.some((h) => h.isUltimateStrike)
      )
    );
    if (
      world.waveElapsed < 0.18 &&
      (world.heroTurnActionsCount ?? 0) === 0 &&
      world.turnPhase === 'IDLE'
    ) {
      battleTurnCounterRef.current = 1;
      lastTrackedTurnUnitRef.current = null;
    } else if (
      world.activeTurnUnitId &&
      (world.turnPhase === 'TURN_START' ||
        world.turnPhase === 'AWAITING_INPUT' ||
        world.turnPhase === 'EXECUTING_ACTION') &&
      (world.activeTurnUnitId !== lastTrackedTurnUnitRef.current ||
        lastTrackedTurnPhaseRef.current === 'NEXT_TURN' ||
        lastTrackedTurnPhaseRef.current === 'TURN_END' ||
        lastTrackedTurnPhaseRef.current === 'IDLE')
    ) {
      if (lastTrackedTurnUnitRef.current !== null) {
        battleTurnCounterRef.current += 1;
      }
      lastTrackedTurnUnitRef.current = world.activeTurnUnitId;
    }
    lastTrackedTurnPhaseRef.current = world.turnPhase;
    setBattleTurnCountHud(battleTurnCounterRef.current);

    setBattleStatsSnap(
      world.heroes
        .filter((h): h is typeof h & { heroId: string } => Boolean(h.heroId))
        .map((h) => {
          const entry = world.battleStats[h.heroId];
          return entry
            ? { ...entry }
            : { heroId: h.heroId, damageDealt: 0, damageTaken: 0, healingDone: 0 };
        })
    );

    setActiveTowerMods(world.mode === 'InfiniteTower' ? [...(world.towerModifiers ?? [])] : []);

    if (world.mode === 'WorldBoss') {
      const wbUnit = world.enemies.find((e) => e.isWorldBoss);
      setWorldBossHud({
        timeLeft: Math.max(0, world.worldBossTimeLeft),
        damageDealt: Math.floor(world.worldBossDamageDealt),
        hp: Math.max(0, Math.floor(wbUnit?.hp ?? 0)),
        maxHp: Math.max(1, Math.floor(wbUnit?.maxHP ?? world.worldBossMaxHp)),
        enrageStacks: Math.max(0, Math.floor(wbUnit?.bossEnrageTier ?? 0)),
      });
      setBossHud(null);
      return;
    }
    setWorldBossHud(null);

    const bossUnit =
      world.enemies.find(
        (e) => (e.isElementalRaidBoss || (e.isBoss && !e.isWorldBoss)) && e.hp > 0
      ) ??
      world.enemies.find((e) => e.isElementalRaidBoss || (e.isBoss && !e.isWorldBoss));
    if (bossUnit) {
      const debuffSet = new Set<string>();
      for (const h of world.heroes) {
        if (h.hp <= 0) continue;
        if (h.burnTimer > 0) debuffSet.add('เผาไหม้');
        if (h.slowTimer > 0) debuffSet.add('ลดความเร็ว');
        if (h.blindTimer > 0) debuffSet.add('ตาบอด');
        if (h.silenceTimer > 0) debuffSet.add('ใบ้');
        if (h.defBreakTimer > 0) debuffSet.add('เกราะแตก');
        if (h.antiHealTimer > 0) debuffSet.add('ตัดฮีล');
      }
      const isElRaid = Boolean(bossUnit.isElementalRaidBoss && bossUnit.bossElement);
      const bDef =
        isElRaid && bossUnit.bossElement ? ELEMENTAL_RAID_BOSSES[bossUnit.bossElement] : null;
      const mechTitle = bossUnit.characterData?.bossMechanics?.[0]?.nameThai ?? '';
      setBossHud({
        element: bossUnit.bossElement ?? bossUnit.element,
        nameThai: bDef ? bDef.bossNameThai : bossUnit.nameThai,
        titleThai: bDef ? bDef.bossTitleThai : mechTitle,
        subtitleThai: mechTitle,
        wave: bossUnit.bossWave > 0 ? bossUnit.bossWave : waveRef.current,
        enrageTier: bossUnit.bossEnrageTier,
        hp: Math.max(0, Math.round(bossUnit.hp)),
        maxHP: Math.max(1, Math.round(bossUnit.maxHP)),
        shieldHp: Math.max(0, Math.round(bossUnit.shieldHp)),
        maxShieldHp: Math.max(0, Math.round(bossUnit.maxShieldHp)),
        bossGauge: Math.max(0, Math.min(100, Math.round(bossUnit.bossGauge))),
        squadDebuffs: Array.from(debuffSet),
        indicators: BossMechanicManager.getActiveBossIndicators(bossUnit),
        bossUnitId: bossUnit.unitId,
      });
    } else {
      setBossHud(null);
    }
  }, []);

  const triggerWaveBanner = useCallback(
    (
      waveNum: number,
      opts?: { isBoss?: boolean; titleOverride?: string; subtitleOverride?: string }
    ) => {
      const isBoss = opts?.isBoss ?? waveNum % 5 === 0;
      const id = fxIdRef.current++;
      setWaveBanner({
        id,
        wave: waveNum,
        isBoss,
        titleOverride: opts?.titleOverride,
        subtitleOverride: opts?.subtitleOverride,
      });
      soundFX.playWaveBanner(isBoss);
      window.setTimeout(() => {
        setWaveBanner((prev) => (prev && prev.id === id ? null : prev));
      }, 1850);
    },
    []
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      setWaveBanner((prev) => (prev && prev.id === 1 ? null : prev));
    }, 1850);
    return () => window.clearTimeout(t);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const showCutInBanner = useCallback((payload: UltimateCutInCallbackPayload) => {
    const sceneId = fxIdRef.current++;
    setUltScene({
      id: sceneId,
      ...payload,
    });
    window.setTimeout(() => {
      setUltScene((prev) => (prev && prev.id === sceneId ? null : prev));
    }, 860);
  }, []);

  const showBossWarningBanner = useCallback((payload: BossWarningCallbackPayload) => {
    const warnId = fxIdRef.current++;
    setBossWarning({
      id: warnId,
      ...payload,
    });
    window.setTimeout(() => {
      setBossWarning((prev) => (prev && prev.id === warnId ? null : prev));
    }, 1500);
  }, []);

  const handleTurnActionButton = useCallback(
    (slotIndex: number, actionType: ManualTurnActionType) => {
      const world = worldRef.current;
      if (!world) return;
      const targetHero = world.heroes.find((h) => h.slotIndex === slotIndex);
      if (!targetHero || targetHero.hp <= 0) return;

      // If it is currently this hero's manual input window, execute immediately!
      if (world.turnPhase === 'AWAITING_INPUT' && world.activeTurnUnitId === targetHero.unitId) {
        if (submitManualTurnAction(world, actionType, showCutInBanner)) {
          soundFX.playConfirmChime();
          syncSquadHudNow();
          return;
        }
      }

      // Otherwise, allow enqueueing Ultimate / Active Skill 2 / Active Skill 1 into the 3-slot Skill Queue!
      if (actionType === 'ULTIMATE') {
        if (triggerHeroUltimate(world, slotIndex, showCutInBanner, true)) {
          soundFX.playConfirmChime();
          syncSquadHudNow();
        }
      } else if (actionType === 'ACTIVE_2' || actionType === 'ACTIVE_1') {
        if (enqueueHeroSkill(world, slotIndex, actionType, false)) {
          soundFX.playConfirmChime();
          syncSquadHudNow();
        }
      }
    },
    [showCutInBanner, syncSquadHudNow]
  );

  const castUltimate = useCallback(
    (slotIndex: number) => {
      handleTurnActionButton(slotIndex, 'ULTIMATE');
    },
    [handleTurnActionButton]
  );

  const handleRemoveQueuedSkill = useCallback(
    (queueId: string) => {
      const world = worldRef.current;
      if (!world) return;
      if (dequeueHeroSkill(world, queueId)) {
        soundFX.playUiClick();
        syncSquadHudNow();
      }
    },
    [syncSquadHudNow]
  );

  const handleToggleBattleSpeed = useCallback(() => {
    soundFX.playUiClick();
    if (!isAutoAndSpeedUnlocked(profileRef.current)) {
      showToast(
        langRef.current === 'en'
          ? 'Unlocks after clearing Story Stage 3-6'
          : 'ปลดล็อกเมื่อผ่านด่านสตอรี่ 3-6'
      );
      return;
    }
    setProfile((prev) => {
      const nextSpeed: 1 | 2 = prev.settings.speed === 1 ? 2 : 1;
      const updated: PlayerProfile = {
        ...prev,
        settings: { ...prev.settings, speed: nextSpeed },
      };
      profileRef.current = updated;
      return updated;
    });
  }, [showToast]);

  const handleToggleAutoBattle = useCallback(() => {
    soundFX.playUiClick();
    if (!isAutoAndSpeedUnlocked(profileRef.current)) {
      showToast(
        langRef.current === 'en'
          ? 'Unlocks after clearing Story Stage 3-6'
          : 'ปลดล็อกเมื่อผ่านด่านสตอรี่ 3-6'
      );
      return;
    }
    setProfile((prev) => {
      const updated: PlayerProfile = {
        ...prev,
        settings: { ...prev.settings, autoBattle: !prev.settings.autoBattle },
      };
      profileRef.current = updated;
      return updated;
    });
  }, [showToast]);

  const handleSelectFormation = useCallback(
    (nextFormation: FormationId) => {
      soundFX.playUiClick();
      const normalized = normalizeFormationId(nextFormation);
      setProfile((prev) => {
        const updated: PlayerProfile = {
          ...prev,
          settings: { ...prev.settings, formation: normalized },
        };
        profileRef.current = updated;
        return updated;
      });
      if (worldRef.current) {
        applyFormationToWorld(worldRef.current, normalized);
        syncSquadHudNow();
      }
      const cfg = FORMATION_CONFIGS[normalized];
      showToast(
        langRef.current === 'en'
          ? `Formation ${cfg.label}`
          : `จัดทัพ ${cfg.label} · ${cfg.shortDescThai}`
      );
    },
    [showToast, syncSquadHudNow]
  );

  const handleOpenBattleInfo = useCallback(() => {
    const world = worldRef.current;
    setBattleInfoSnapshot({
      allies: world
        ? world.heroes.map((h) => ({ ...h, activeStatuses: [...(h.activeStatuses ?? [])] }))
        : [],
      enemies: world
        ? world.enemies.map((e) => ({ ...e, activeStatuses: [...(e.activeStatuses ?? [])] }))
        : [],
    });
    battleInfoWasPausedRef.current = pausedRef.current;
    setIsPaused(true);
    setBattleInfoOpen(true);
  }, []);

  const handleCloseBattleInfo = useCallback(() => {
    setBattleInfoOpen(false);
    setIsPaused(battleInfoWasPausedRef.current);
  }, []);

  // Keyboard hotkeys 1-5 for manual Ultimate Skill activation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        activeTab !== 'Play' ||
        isPaused ||
        battleInfoOpen ||
        openingStoryOpen ||
        firstBattleTutorialOpen ||
        authModalOpen ||
        devDrawerOpen ||
        oledDimmerOpen
      )
        return;
      if (
        raidVictoryLoot ||
        evoDungeonVictory ||
        gearDungeonVictory ||
        pveVictoryModal ||
        storyOutcomeModal ||
        defeatSummaryModal ||
        sweepSummary
      ) {
        return;
      }
      const tgt = e.target as HTMLElement | null;
      if (
        tgt &&
        (tgt.tagName === 'INPUT' ||
          tgt.tagName === 'TEXTAREA' ||
          tgt.tagName === 'SELECT' ||
          tgt.isContentEditable)
      ) {
        return;
      }
      if (e.key >= '1' && e.key <= '5') {
        const slotIdx = Number(e.key) - 1;
        castUltimate(slotIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    isPaused,
    battleInfoOpen,
    openingStoryOpen,
    firstBattleTutorialOpen,
    authModalOpen,
    devDrawerOpen,
    oledDimmerOpen,
    raidVictoryLoot,
    evoDungeonVictory,
    gearDungeonVictory,
    pveVictoryModal,
    storyOutcomeModal,
    defeatSummaryModal,
    sweepSummary,
    castUltimate,
  ]);

  // Wave / Elemental Raid Cleared Handler
  const handleWaveWin = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    const clearedWave = waveRef.current;
    const curMode = modeRef.current;
    soundFX.playWaveClear();

    // Clear all residual mid-air projectiles/ultimates before spawning next wave
    world.projectiles = [];
    world.massiveUlts = [];
    world.smokeSparks = [];
    world.slashes = [];
    world.ultDimTimer = 0;
    world.waveElapsed = 0;

    // Flush any remaining combat damage into quest metric before calculating wave rewards
    const pendingWinDmg = Math.max(0, Math.floor(world.questDamageBuffer || 0));
    if (pendingWinDmg > 0) {
      world.questDamageBuffer -= pendingWinDmg;
    }

    if (curMode === 'WorldBoss') {
      return;
    }

    if (curMode === 'ElementalRaid') {
      const rElem = raidElementRef.current;
      const raidBoss = ELEMENTAL_RAID_BOSSES[rElem];
      const loot = getRaidBossWaveLoot(rElem, clearedWave);
      const bonusEnhanceStones = 2 + Math.floor(clearedWave / 5);

      const prevProfile = profileRef.current;
      const updatedRaidProfile = incrementQuestMetrics(
        {
          ...prevProfile,
          gold: prevProfile.gold + loot.gold,
          gems: prevProfile.gems + loot.gems,
          enhancementStones: (prevProfile.enhancementStones ?? 0) + bonusEnhanceStones,
          traitTokens: prevProfile.traitTokens + loot.traitTokens,
          starFragments: prevProfile.starFragments + loot.starFragments,
          totalDamageDealt: (prevProfile.totalDamageDealt ?? 0) + pendingWinDmg,
          dungeonClearsCount: (prevProfile.dungeonClearsCount ?? 0) + 1,
          elementalStones: {
            ...prevProfile.elementalStones,
            [rElem]: (prevProfile.elementalStones[rElem] ?? 0) + loot.stones,
          },
        },
        { wavesCleared: 1 }
      );
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updatedRaidProfile;
      setProfile(updatedRaidProfile);
      void saveToCloudNow(updatedRaidProfile, true);
      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + loot.gold);
        setAfkSessionGems((prev) => prev + loot.gems);
      }

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
      }

      setRaidVictoryLoot({
        element: rElem,
        bossNameThai: raidBoss.bossNameThai,
        raidNameThai: raidBoss.raidNameThai,
        wave: clearedWave,
        stones: loot.stones,
        gems: loot.gems,
        gold: loot.gold,
        traitTokens: loot.traitTokens,
        starFragments: loot.starFragments,
        droppedGearTemplateId: null,
      });

      showToast(
        `พิชิต ${raidBoss.bossNameThai} Wave ${clearedWave}! +${loot.stones} ${ELEMENT_INFO[rElem].stoneNameThai} · +${loot.gems} เพชร`
      );
      syncSquadHudNow();
      return;
    }

    // ==================== LIGHT EVOLUTION DUNGEON (3 WAVES · KEY DEDUCTED ONLY ON WAVE 3 VICTORY) ====================
    if (curMode === 'LightEvoDungeon') {
      if (clearedWave < EVO_DUNGEON_WAVES) {
        const nextWave = clearedWave + 1;
        const isBossNext = nextWave === EVO_DUNGEON_WAVES;
        waveRef.current = nextWave;
        setWave(nextWave);
        triggerWaveBanner(nextWave, {
          isBoss: isBossNext,
          titleOverride: `ดันอีโวธาตุแสง · เวฟ ${nextWave}/${EVO_DUNGEON_WAVES}`,
          subtitleOverride: isBossNext
            ? 'BOSS · จ้าวแห่งแสงสวรรค์ (ผู้พิทักษ์หินอีโว)'
            : 'ฝ่ากองทัพเทพแห่งแสงเพื่อชิงหินอีโวโกคู ×40',
        });

        world.afterimages = [];
        for (const h of world.heroes) {
          h.hp =
            h.hp > 0
              ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25))
              : Math.floor(h.maxHP * 0.45);
          h.x = h.homeX;
          h.y = h.homeY;
          h.state = 'IDLE';
          h.stateTimer = 0;
          h.stateDuration = 0;
          h.isUltimateStrike = false;
          h.rangedRecoilX = 0;
          h.pendingAction = null;
          h.archangelReviveUsed = false;
          h.invulnTimer = 0;
          h.shieldHp = 0;
          h.maxShieldHp = 0;
          h.aspdStacks = 0;
        }
        world.enemies = spawnLightEvoDungeonEnemies(nextWave);
        triggerPartyStageRun(world, 0.92);
        syncSquadHudNow();
        return;
      }

      // Wave 3 Victory! Deduct 1 Evolution Key ONLY upon clearing the full dungeon
      const nowMs = Date.now();
      const refreshed = syncEvoKeyRegen(profileRef.current, nowMs);
      const wasFullKeys = refreshed.evoKeys >= EVO_KEY_MAX;
      const nextKeys = Math.max(0, refreshed.evoKeys - 1);
      const nextKeyTs =
        nextKeys >= EVO_KEY_MAX
          ? null
          : wasFullKeys
            ? nowMs
            : (refreshed.lastEvoKeyTimestamp ?? nowMs);

      const goldReward = 650;
      const expReward = 180;
      const stonesReward = EVO_DUNGEON_STONE_REWARD;

      let nextExp = refreshed.exp + expReward;
      let nextLevel = refreshed.level;
      let bonusGems = 0;
      const nextOwned = { ...refreshed.ownedHeroes };
      while (nextExp >= getExpNeeded(nextLevel)) {
        nextExp -= getExpNeeded(nextLevel);
        nextLevel += 1;
        bonusGems += 50;
        for (const key of Object.keys(nextOwned)) {
          const curH = nextOwned[key];
          nextOwned[key] = {
            ...curH,
            level: Math.min(curH.levelCap, Math.max(curH.level, nextLevel)),
          };
        }
      }

      const nextTotalStones = (refreshed.gokuEvoStones ?? 0) + stonesReward;
      const updatedEvoProfile = incrementQuestMetrics(
        {
          ...refreshed,
          gold: refreshed.gold + goldReward,
          gems: refreshed.gems + bonusGems,
          level: nextLevel,
          exp: nextExp,
          ownedHeroes: nextOwned,
          gokuEvoStones: nextTotalStones,
          totalDamageDealt: (refreshed.totalDamageDealt ?? 0) + pendingWinDmg,
          dungeonClearsCount: (refreshed.dungeonClearsCount ?? 0) + 1,
          clearedLightEvoDungeon: true,
          evoKeys: nextKeys,
          lastEvoKeyTimestamp: nextKeyTs,
        },
        { wavesCleared: 1 }
      );

      const outOfKeysDuringAutoRepeat =
        Boolean(refreshed.settings.autoRepeatStage) && nextKeys <= 0;
      const finalizedEvoProfile: PlayerProfile = outOfKeysDuringAutoRepeat
        ? {
            ...updatedEvoProfile,
            settings: { ...updatedEvoProfile.settings, autoRepeatStage: false },
          }
        : updatedEvoProfile;

      skipNextCloudDebounceRef.current = true;
      profileRef.current = finalizedEvoProfile;
      setProfile(finalizedEvoProfile);
      void saveToCloudNow(finalizedEvoProfile, true);
      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + goldReward);
        if (bonusGems > 0) setAfkSessionGems((prev) => prev + bonusGems);
      }

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
      }

      setEvoDungeonVictory({
        gold: goldReward,
        exp: expReward,
        stones: stonesReward,
        keysLeft: nextKeys,
        totalStones: nextTotalStones,
      });

      if (outOfKeysDuringAutoRepeat) {
        showToast('กุญแจหมดแล้ว หยุดเล่นซ้ำอัตโนมัติ');
      } else {
        showToast(
          `พิชิตดันอีโวธาตุแสง! +${stonesReward} หินอีโวโกคู · +${goldReward} ทอง (กุญแจคงเหลือ ${nextKeys}/${EVO_KEY_MAX})`
        );
      }
      syncSquadHudNow();
      return;
    }

    // ==================== EQUIPMENT FARMING DUNGEON (3 WAVES · KEY DEDUCTED ONLY ON WAVE 3 VICTORY) ====================
    if (curMode === 'GearDungeon') {
      const curTier = gearDungeonTierRef.current;
      const tierDef = getGearDungeonTierDef(curTier);
      if (clearedWave < GEAR_DUNGEON_WAVES) {
        const nextWave = clearedWave + 1;
        const isBossNext = nextWave === GEAR_DUNGEON_WAVES;
        waveRef.current = nextWave;
        setWave(nextWave);
        triggerWaveBanner(nextWave, {
          isBoss: isBossNext,
          titleOverride: `คลังแสงโบราณ ระดับ ${tierDef.tier} · เวฟ ${nextWave}/${GEAR_DUNGEON_WAVES}`,
          subtitleOverride: isBossNext
            ? `BOSS · ${tierDef.bossNameThai}`
            : `ดรอปอุปกรณ์ ${tierDef.rarityLabel} · แพ้ไม่เสียกุญแจ`,
        });

        world.afterimages = [];
        for (const h of world.heroes) {
          h.hp =
            h.hp > 0
              ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25))
              : Math.floor(h.maxHP * 0.45);
          h.x = h.homeX;
          h.y = h.homeY;
          h.state = 'IDLE';
          h.stateTimer = 0;
          h.stateDuration = 0;
          h.isUltimateStrike = false;
          h.rangedRecoilX = 0;
          h.pendingAction = null;
          h.archangelReviveUsed = false;
          h.invulnTimer = 0;
          h.shieldHp = 0;
          h.maxShieldHp = 0;
          h.aspdStacks = 0;
        }
        world.enemies = spawnGearDungeonEnemies(curTier, nextWave);
        triggerPartyStageRun(world, 0.92);
        syncSquadHudNow();
        return;
      }

      // Wave 3 Victory! Deduct 1 Shared Dungeon Key ONLY upon clearing the full dungeon
      const nowMs = Date.now();
      const refreshed = syncEvoKeyRegen(profileRef.current, nowMs);
      const wasFullKeys = refreshed.evoKeys >= EVO_KEY_MAX;
      const nextKeys = Math.max(0, refreshed.evoKeys - 1);
      const nextKeyTs =
        nextKeys >= EVO_KEY_MAX
          ? null
          : wasFullKeys
            ? nowMs
            : (refreshed.lastEvoKeyTimestamp ?? nowMs);

      const droppedTplIds = rollGearDungeonDrops(curTier);
      const newGearItems = droppedTplIds.map((tplId, idx) => {
        const uid = `gd-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        return {
          uid,
          instanceId: uid,
          templateId: tplId,
          level: 0,
          limitBroken: false,
          equippedHeroId: null,
        };
      });

      let nextExp = refreshed.exp + tierDef.expReward;
      let nextLevel = refreshed.level;
      let bonusGems = 0;
      const nextOwned = { ...refreshed.ownedHeroes };
      while (nextExp >= getExpNeeded(nextLevel)) {
        nextExp -= getExpNeeded(nextLevel);
        nextLevel += 1;
        bonusGems += 50;
        for (const key of Object.keys(nextOwned)) {
          const curH = nextOwned[key];
          nextOwned[key] = {
            ...curH,
            level: Math.min(curH.levelCap, Math.max(curH.level, nextLevel)),
          };
        }
      }

      const prevClearedTiers = refreshed.clearedGearDungeonTiers ?? [];
      const nextClearedTiers = prevClearedTiers.includes(tierDef.tier)
        ? prevClearedTiers
        : [...prevClearedTiers, tierDef.tier].sort((a, b) => a - b);

      const updatedGearProfile = incrementQuestMetrics(
        {
          ...refreshed,
          gold: refreshed.gold + tierDef.goldReward,
          gems: refreshed.gems + bonusGems,
          level: nextLevel,
          exp: nextExp,
          enhancementStones: (refreshed.enhancementStones ?? 0) + tierDef.enhanceStonesReward,
          totalDamageDealt: (refreshed.totalDamageDealt ?? 0) + pendingWinDmg,
          dungeonClearsCount: (refreshed.dungeonClearsCount ?? 0) + 1,
          ownedHeroes: nextOwned,
          gearInventory: [...refreshed.gearInventory, ...newGearItems],
          clearedGearDungeonTiers: nextClearedTiers,
          evoKeys: nextKeys,
          lastEvoKeyTimestamp: nextKeyTs,
        },
        { wavesCleared: 1 }
      );

      const outOfKeysDuringAutoRepeat =
        Boolean(refreshed.settings.autoRepeatStage) && nextKeys <= 0;
      const finalizedGearProfile: PlayerProfile = outOfKeysDuringAutoRepeat
        ? {
            ...updatedGearProfile,
            settings: { ...updatedGearProfile.settings, autoRepeatStage: false },
          }
        : updatedGearProfile;

      skipNextCloudDebounceRef.current = true;
      profileRef.current = finalizedGearProfile;
      setProfile(finalizedGearProfile);
      void saveToCloudNow(finalizedGearProfile, true);
      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + tierDef.goldReward);
        if (bonusGems > 0) setAfkSessionGems((prev) => prev + bonusGems);
      }

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
      }

      setGearDungeonVictory({
        tier: tierDef.tier,
        titleThai: tierDef.titleThai,
        gold: tierDef.goldReward,
        exp: tierDef.expReward,
        enhanceStones: tierDef.enhanceStonesReward,
        droppedGearTemplateIds: droppedTplIds,
        keysLeft: nextKeys,
      });

      if (outOfKeysDuringAutoRepeat) {
        showToast('กุญแจหมดแล้ว หยุดเล่นซ้ำอัตโนมัติ');
      } else {
        const firstItemName = GEAR_TEMPLATES[droppedTplIds[0]]?.nameThai ?? 'อุปกรณ์';
        showToast(
          `พิชิตคลังแสง ระดับ ${tierDef.tier}! ได้รับ ${firstItemName}${droppedTplIds.length > 1 ? ` (+อีก ${droppedTplIds.length - 1})` : ''} · กุญแจ ${nextKeys}/${EVO_KEY_MAX}`
        );
      }
      syncSquadHudNow();
      return;
    }

    // ==================== PHASE 4: BOSS RAID VICTORY ====================
    if (curMode === 'BossRaid') {
      const curBossId = world.bossRaidId ?? bossRaidIdRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const bossDef = getBossRaidDefinition(curBossId);
      const prevProfile = profileRef.current;
      const tierRank: Record<DifficultyTier, number> = { Normal: 1, Hard: 2, Nightmare: 3 };
      const prevBest = prevProfile.bossRaidBestTiers?.[curBossId];
      const isFirstClearTier = !prevBest || tierRank[curDiff] > tierRank[prevBest];
      const bundle = RewardManager.computeBossRaidVictory({
        bossRaidId: curBossId,
        difficulty: curDiff,
        isFirstClearTier,
      });
      const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(
        {
          ...prevProfile,
          totalDamageDealt: (prevProfile.totalDamageDealt ?? 0) + pendingWinDmg,
        },
        bundle,
        {
          recordDungeonClear: true,
          clearedBossRaid: { id: curBossId, difficulty: curDiff },
        }
      );
      const updatedBossProfile = incrementQuestMetrics(nextProfile, { wavesCleared: 1 });
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updatedBossProfile;
      setProfile(updatedBossProfile);
      void saveToCloudNow(updatedBossProfile, true);
      void syncLeaderboardRecord(updatedBossProfile);

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
      }

      setPveVictoryModal({
        mode: 'BossRaid',
        titleThai: `พิชิต ${bossDef.nameThai} สำเร็จ!`,
        subtitleThai: `Boss Raid · ระดับ ${DIFFICULTY_CONFIGS[curDiff].shortThai}`,
        difficulty: curDiff,
        bossRaidId: curBossId,
        gold: bundle.gold,
        gems: bundle.gems + levelUpBonusGems,
        exp: bundle.accountExp,
        enhanceStones: bundle.enhancementStones,
        limitedTickets: bundle.limitedTickets,
        elementalStoneElement: bossDef.element,
        elementalStoneCount: bundle.elementalStones[bossDef.element] ?? 0,
        droppedRpgEquipment: bundle.equipmentDrops,
        isFirstClear: isFirstClearTier,
      });
      showToast(
        `พิชิต ${bossDef.nameThai}! +${(bundle.gems + levelUpBonusGems).toLocaleString()} เพชร · +${bundle.gold.toLocaleString()} ทอง`
      );
      syncSquadHudNow();
      return;
    }

    // ==================== PHASE 4: ELEMENT DUNGEON (3 WAVES + SWEEP UNLOCK) ====================
    if (curMode === 'ElementDungeon') {
      const curEl = world.elementDungeonElement ?? elementDungeonElRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const dgDef = getElementDungeonDefinition(curEl);
      if (clearedWave < 3) {
        const nextWave = clearedWave + 1;
        const isBossNext = nextWave === 3;
        waveRef.current = nextWave;
        setWave(nextWave);
        triggerWaveBanner(nextWave, {
          isBoss: isBossNext,
          titleOverride: `${dgDef.nameThai} · เวฟ ${nextWave}/3`,
          subtitleOverride: isBossNext
            ? `BOSS · ${dgDef.bossNameThai}`
            : `ระดับ ${DIFFICULTY_CONFIGS[curDiff].shortThai} · ชนะครบ 3 เวฟรับหินธาตุ`,
        });

        world.afterimages = [];
        for (const h of world.heroes) {
          h.hp =
            h.hp > 0
              ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25))
              : Math.floor(h.maxHP * 0.45);
          h.x = h.homeX;
          h.y = h.homeY;
          h.state = 'IDLE';
          h.stateTimer = 0;
          h.stateDuration = 0;
          h.isUltimateStrike = false;
          h.rangedRecoilX = 0;
          h.pendingAction = null;
          h.archangelReviveUsed = false;
          h.invulnTimer = 0;
          h.shieldHp = 0;
          h.maxShieldHp = 0;
          h.aspdStacks = 0;
        }
        world.enemies = spawnElementDungeonEnemies(curEl, nextWave, curDiff);
        triggerBattleStartPassives(world);
        triggerPartyStageRun(world, 0.92);
        resetBattleStats(world);
        syncSquadHudNow();
        return;
      }

      const prevProfile = profileRef.current;
      const clearKey = `${curEl}:${curDiff}`;
      const isFirstClearTier = !(prevProfile.clearedElementDungeons ?? []).includes(clearKey);
      const bundle = RewardManager.computeElementDungeonRewards({
        element: curEl,
        difficulty: curDiff,
        count: 1,
        isFirstClearTier,
      });
      const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(
        {
          ...prevProfile,
          totalDamageDealt: (prevProfile.totalDamageDealt ?? 0) + pendingWinDmg,
        },
        bundle,
        {
          recordDungeonClear: true,
          clearedElementDungeon: { element: curEl, difficulty: curDiff },
        }
      );
      const updatedElProfile = incrementQuestMetrics(nextProfile, { wavesCleared: 1 });
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updatedElProfile;
      setProfile(updatedElProfile);
      void saveToCloudNow(updatedElProfile, true);
      void syncLeaderboardRecord(updatedElProfile);

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
      }

      setPveVictoryModal({
        mode: 'ElementDungeon',
        titleThai: `พิชิต ${dgDef.nameThai} สำเร็จ!`,
        subtitleThai: `ดันเจี้ยนธาตุ${ELEMENT_INFO[curEl].nameThai} · ${DIFFICULTY_CONFIGS[curDiff].shortThai} (ปลดล็อกกวาดล้างแล้ว)`,
        difficulty: curDiff,
        elementDungeonElement: curEl,
        gold: bundle.gold,
        gems: bundle.gems + levelUpBonusGems,
        exp: bundle.accountExp,
        enhanceStones: bundle.enhancementStones,
        limitedTickets: bundle.limitedTickets,
        elementalStoneElement: curEl,
        elementalStoneCount: bundle.elementalStones[curEl] ?? 0,
        droppedRpgEquipment: bundle.equipmentDrops,
        isFirstClear: isFirstClearTier,
      });
      showToast(
        `พิชิต ${dgDef.nameThai}! +${bundle.elementalStones[curEl] ?? 0} ${ELEMENT_INFO[curEl].stoneNameThai} · +${(bundle.gems + levelUpBonusGems).toLocaleString()} เพชร`
      );
      syncSquadHudNow();
      return;
    }

    // ==================== STORY / ADVENTURE PROGRESSION (CHAPTERS 1-1 ~ 10-6 · 3★ + DIFFICULTY) ====================
    if (curMode === 'Campaign') {
      const curCh = storyChapterRef.current;
      const curSt = storyStageRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const stageId = getStoryStageId(curCh, curSt);
      const stageIdx = getStoryStageIndex(curCh, curSt);
      const chDef = getStoryChapter(curCh);
      const stageData = buildAdventureStageData(curCh, curSt, curDiff);
      const isChapterBoss = curSt === STORY_STAGES_PER_CHAPTER;
      const prevProfile = profileRef.current;
      const stageKey = getAdventureStageKey(curCh, curSt, curDiff);
      const isFirstClear =
        !(prevProfile.adventureFirstCleared ?? []).includes(stageKey) &&
        !(curDiff === 'Normal' && (prevProfile.clearedStoryStages ?? []).includes(stageId));

      const starsEarned = RewardManager.computeAdventureStars({
        heroDeathsThisBattle: world.heroDeathsThisBattle ?? 0,
        heroTurnActionsCount: world.heroTurnActionsCount ?? 1,
        turnLimit: stageData.turnLimit,
      });

      const bundle = RewardManager.computeAdventureVictory({
        chapter: curCh,
        stage: curSt,
        difficulty: curDiff,
        isFirstClear,
        starsEarned,
      });

      const bonusTraitTokens = isChapterBoss ? 1 : 0;
      const nextPos = getNextStoryStage(curCh, curSt);
      const nextIdx = getStoryStageIndex(nextPos.chapter, nextPos.stage);
      const prevMaxIdx = getStoryStageIndex(
        prevProfile.maxStoryChapter || 1,
        prevProfile.maxStoryStage || 1
      );
      const unlockedMaxCh =
        curDiff === 'Normal' && nextIdx > prevMaxIdx
          ? nextPos.chapter
          : (prevProfile.maxStoryChapter || 1);
      const unlockedMaxSt =
        curDiff === 'Normal' && nextIdx > prevMaxIdx
          ? nextPos.stage
          : (prevProfile.maxStoryStage || 1);
      const prevCleared = prevProfile.clearedStoryStages ?? [];
      const nextClearedStages =
        curDiff === 'Normal' && !prevCleared.includes(stageId)
          ? [...prevCleared, stageId]
          : prevCleared;

      const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(
        prevProfile,
        bundle,
        {
          extraClearedStoryStageKey: {
            chapter: curCh,
            stage: curSt,
            difficulty: curDiff,
            starsEarned,
          },
        }
      );

      const nextOwned = { ...nextProfile.ownedHeroes };
      if (nextProfile.level > prevProfile.level) {
        for (const key of Object.keys(nextOwned)) {
          const cur = nextOwned[key];
          nextOwned[key] = {
            ...cur,
            level: Math.min(cur.levelCap, Math.max(cur.level, nextProfile.level)),
          };
        }
      }

      const nextHighestWave = Math.max(prevProfile.highestWave, stageIdx);
      const totalGemsAwarded = bundle.gems + levelUpBonusGems;

      const baseStoryProfile = incrementQuestMetrics(
        {
          ...nextProfile,
          traitTokens: nextProfile.traitTokens + bonusTraitTokens,
          totalDamageDealt: (nextProfile.totalDamageDealt ?? 0) + pendingWinDmg,
          highestWave: nextHighestWave,
          campaignStage: Math.max(prevProfile.campaignStage, nextIdx),
          maxStoryChapter: unlockedMaxCh,
          maxStoryStage: unlockedMaxSt,
          clearedStoryStages: nextClearedStages,
          ownedHeroes: nextOwned,
        },
        { wavesCleared: 1 }
      );

      // Stage 1-1 First-Time / Retroactive Clear Unlock: Grant Lunaria permanently + auto-deploy if slot open
      let updatedStoryProfile = baseStoryProfile;
      let newlyUnlockedLunaria: { autoDeployed: boolean } | null = null;
      if (
        (stageId === '1-1' || hasClearedStoryStage1_1(baseStoryProfile)) &&
        !baseStoryProfile.ownedHeroes.lunaria
      ) {
        const grantRes = grantLunariaToProfile(baseStoryProfile);
        if (grantRes.granted) {
          updatedStoryProfile = grantRes.profile;
          newlyUnlockedLunaria = { autoDeployed: grantRes.autoDeployed };
          lunariaRetroCheckedRef.current = true;
        }
      }

      const wasAutoSpeedUnlocked = isAutoAndSpeedUnlocked(prevProfile);
      const nowAutoSpeedUnlocked = isAutoAndSpeedUnlocked(updatedStoryProfile);

      skipNextCloudDebounceRef.current = true;
      profileRef.current = updatedStoryProfile;
      setProfile(updatedStoryProfile);
      void saveToCloudNow(updatedStoryProfile, true);
      void syncLeaderboardRecord(updatedStoryProfile);
      if (newlyUnlockedLunaria) {
        soundFX.playVictoryFanfare();
        setHeroUnlockModal({
          heroId: 'lunaria',
          autoDeployed: newlyUnlockedLunaria.autoDeployed,
        });
      }
      if (!wasAutoSpeedUnlocked && nowAutoSpeedUnlocked) {
        showToast(
          langRef.current === 'en'
            ? 'AUTO Skill & 2x Speed permanently unlocked!'
            : 'ปลดล็อกโหมด AUTO และความเร็ว 2x ถาวรแล้ว!'
        );
      }
      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + bundle.gold);
        if (totalGemsAwarded > 0) setAfkSessionGems((prev) => prev + totalGemsAwarded);
      }

      const elStonesGained = bundle.elementalStones[chDef.element] ?? 0;
      const firstClearTag =
        isFirstClear && totalGemsAwarded > 0
          ? ` · เพชรผ่านครั้งแรก +${totalGemsAwarded}!`
          : totalGemsAwarded > 0
            ? ` · +${totalGemsAwarded} เพชร`
            : '';
      const bossNote =
        elStonesGained > 0
          ? ` · +${elStonesGained} ${ELEMENT_INFO[chDef.element].stoneNameThai}`
          : '';
      showToast(
        `ผ่านด่าน ${stageId} (${starsEarned}★)! +${bundle.gold.toLocaleString()} ทอง${firstClearTag}${bossNote}`
      );

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
        h.aspdStacks = 0;
      }

      const autoCountdownKind: 'next' | 'repeat' | null = newlyUnlockedLunaria
        ? null
        : updatedStoryProfile.settings.autoRepeatStage
          ? 'repeat'
          : updatedStoryProfile.settings.autoNextStage && !nextPos.isFinalCleared
            ? 'next'
            : null;

      setStoryOutcomeModal({
        kind: 'victory',
        chapter: curCh,
        stage: curSt,
        difficulty: curDiff,
        nextChapter: nextPos.chapter,
        nextStage: nextPos.stage,
        isFinalCleared: nextPos.isFinalCleared,
        stageId,
        chapterTitleThai: chDef.titleThai,
        isChapterBoss,
        gold: bundle.gold,
        gems: totalGemsAwarded,
        exp: bundle.accountExp,
        enhanceStones: bundle.enhancementStones,
        elementalStones: elStonesGained,
        element: chDef.element,
        isFirstClear,
        starsEarned,
        limitedTickets: bundle.limitedTickets,
        droppedRpgEquipment: bundle.equipmentDrops,
        autoCountdownKind,
      });

      syncSquadHudNow();
      return;
    }

    // ==================== INFINITE TOWER (FLOORS 1-30+ · 6-SLOT EQUIPMENT DROPS & FLOOR MODIFIERS) ====================
    if (curMode === 'InfiniteTower') {
      const prevProfile = profileRef.current;
      const isBossFloor = clearedWave % 5 === 0;
      const bundle = RewardManager.computeTowerVictory(clearedWave);
      const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(
        prevProfile,
        bundle
      );

      const nextOwned = { ...nextProfile.ownedHeroes };
      if (nextProfile.level > prevProfile.level) {
        for (const key of Object.keys(nextOwned)) {
          const cur = nextOwned[key];
          nextOwned[key] = {
            ...cur,
            level: Math.min(cur.levelCap, Math.max(cur.level, nextProfile.level)),
          };
        }
      }

      const nextFloor = clearedWave + 1;
      const nextHighestWave = Math.max(prevProfile.highestWave, clearedWave);
      const updatedTowerProfile = incrementQuestMetrics(
        {
          ...nextProfile,
          traitTokens: prevProfile.traitTokens + (isBossFloor ? 1 : 0),
          totalDamageDealt: (prevProfile.totalDamageDealt ?? 0) + pendingWinDmg,
          highestWave: nextHighestWave,
          towerFloor: Math.max(prevProfile.towerFloor ?? 1, nextFloor),
          highestTowerFloor: Math.max(prevProfile.highestTowerFloor ?? 1, clearedWave),
          ownedHeroes: nextOwned,
        },
        { wavesCleared: 1 }
      );

      skipNextCloudDebounceRef.current = true;
      profileRef.current = updatedTowerProfile;
      setProfile(updatedTowerProfile);
      void saveToCloudNow(updatedTowerProfile, true);
      void syncLeaderboardRecord(updatedTowerProfile);

      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + bundle.gold);
        if (bundle.gems + levelUpBonusGems > 0) {
          setAfkSessionGems((prev) => prev + bundle.gems + levelUpBonusGems);
        }
      }

      const equipNote =
        bundle.equipmentDrops.length > 0
          ? ` · ดรอป [${bundle.equipmentDrops[0].rarity}] ${bundle.equipmentDrops[0].nameThai}`
          : '';
      const ticketNote =
        bundle.limitedTickets > 0 ? ` · ตั๋วลิมิเต็ด +${bundle.limitedTickets}` : '';
      showToast(
        `ผ่านหอคอยชั้น ${clearedWave}! +${bundle.gold.toLocaleString()} ทอง · +${(bundle.gems + levelUpBonusGems).toLocaleString()} เพชร${ticketNote}${equipNote}`
      );

      const nextFloorCfg = getTowerFloorConfig(nextFloor);
      waveRef.current = nextFloor;
      setWave(nextFloor);
      triggerWaveBanner(nextFloor, {
        isBoss: nextFloorCfg.isBossFloor,
        titleOverride: nextFloorCfg.isBossFloor
          ? `TOWER BOSS · ชั้น ${nextFloor}`
          : `TOWER ชั้น ${nextFloor}`,
        subtitleOverride:
          nextFloorCfg.modifiers.length > 0
            ? nextFloorCfg.modifiers.map((m) => m.nameThai).join(' · ')
            : nextFloorCfg.titleThai,
      });

      world.afterimages = [];
      for (const h of world.heroes) {
        h.hp = h.hp > 0 ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25)) : Math.floor(h.maxHP * 0.45);
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'IDLE';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
        h.aspdStacks = 0;
        h.activeStatuses = [];
        h.activeSkillCooldown = 0;
        h.activeSkill2Cooldown = 0;
        h.turnInProgress = false;
      }
      world.heroDeathsThisBattle = 0;
      world.heroTurnActionsCount = 0;
      world.towerModifiers = nextFloorCfg.modifiers;
      world.enemies = spawnWaveEnemies(nextFloor, 'InfiniteTower');
      triggerBattleStartPassives(world);
      triggerPartyStageRun(world, 0.92);
      resetBattleStats(world);
      syncSquadHudNow();
      return;
    }

    const prevProfile = profileRef.current;
    const isInfiniteMode = curMode === 'Endless';
    const prevRewardedInfWave = prevProfile.highestInfiniteRewardedWave ?? 0;
    const isNewInfiniteMilestone = !isInfiniteMode || clearedWave > prevRewardedInfWave;

    const isBoss = clearedWave % 5 === 0;
    const modeInfo = GAME_MODES[curMode];
    const goldReward = Math.floor((95 + clearedWave * 35) * (isBoss ? 2.5 : 1) * modeInfo.goldMult);
    // In Infinite Mode, grant Gems ONLY when clearedWave > highestInfiniteRewardedWave
    const gemReward = isNewInfiniteMilestone
      ? isBoss
        ? 35 + modeInfo.gemBonus
        : clearedWave % 2 === 0
          ? 10
          : 0
      : 0;
    const expReward = Math.floor((38 + clearedWave * 14) * (isBoss ? 2 : 1));
    const enhanceStonesGained =
      curMode === 'Dungeon'
        ? isBoss
          ? 5
          : 2
        : curMode === 'Endless'
          ? isNewInfiniteMilestone
            ? isBoss
              ? 3
              : 1
            : 0
          : 0;

    const allElems: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
    const bonusStoneElem = allElems[clearedWave % allElems.length];
    const bonusStones = isBoss && isNewInfiniteMilestone ? 3 : 0;
    const bonusTraitTokens = isBoss && isNewInfiniteMilestone ? 1 : 0;

    let nextExp = prevProfile.exp + expReward;
    let nextLevel = prevProfile.level;
    let bonusGems = 0;
    const nextOwned = { ...prevProfile.ownedHeroes };

    while (nextExp >= getExpNeeded(nextLevel)) {
      nextExp -= getExpNeeded(nextLevel);
      nextLevel += 1;
      bonusGems += 50;
      for (const key of Object.keys(nextOwned)) {
        const cur = nextOwned[key];
        nextOwned[key] = {
          ...cur,
          level: Math.min(cur.levelCap, Math.max(cur.level, nextLevel)),
        };
      }
    }

    const nextWave = clearedWave + 1;
    const nextHighestWave = Math.max(prevProfile.highestWave, clearedWave);
    const beatPersonalBestWave = nextHighestWave > prevProfile.highestWave;
    const nextCurrentInfiniteWave = isInfiniteMode
      ? nextWave
      : Math.max(1, prevProfile.currentInfiniteWave ?? 1);
    const nextHighestInfiniteWave = isInfiniteMode
      ? Math.max(prevProfile.highestInfiniteWave ?? 1, clearedWave)
      : Math.max(1, prevProfile.highestInfiniteWave ?? 1);
    const nextHighestInfiniteRewardedWave =
      isInfiniteMode && clearedWave > prevRewardedInfWave
        ? clearedWave
        : prevRewardedInfWave;

    const updatedWaveProfile = incrementQuestMetrics(
      {
        ...prevProfile,
        gold: prevProfile.gold + goldReward,
        gems: prevProfile.gems + gemReward + bonusGems,
        level: nextLevel,
        exp: nextExp,
        enhancementStones: (prevProfile.enhancementStones ?? 0) + enhanceStonesGained,
        traitTokens: prevProfile.traitTokens + bonusTraitTokens,
        totalDamageDealt: (prevProfile.totalDamageDealt ?? 0) + pendingWinDmg,
        dungeonClearsCount:
          (prevProfile.dungeonClearsCount ?? 0) + (curMode === 'Dungeon' ? 1 : 0),
        elementalStones:
          bonusStones > 0
            ? {
                ...prevProfile.elementalStones,
                [bonusStoneElem]: (prevProfile.elementalStones[bonusStoneElem] ?? 0) + bonusStones,
              }
            : prevProfile.elementalStones,
        highestWave: nextHighestWave,
        currentInfiniteWave: nextCurrentInfiniteWave,
        highestInfiniteWave: nextHighestInfiniteWave,
        highestInfiniteRewardedWave: nextHighestInfiniteRewardedWave,
        campaignStage: prevProfile.campaignStage,
        ownedHeroes: nextOwned,
      },
      { wavesCleared: 1 }
    );
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updatedWaveProfile;
    setProfile(updatedWaveProfile);
    void saveToCloudNow(updatedWaveProfile, true);
    if (activeAfkModeRef.current) {
      setAfkSessionGold((prev) => prev + goldReward);
      if (gemReward + bonusGems > 0) setAfkSessionGems((prev) => prev + gemReward + bonusGems);
    }
    if (isInfiniteMode) {
      currentInfiniteWaveRef.current = nextCurrentInfiniteWave;
      setCurrentInfiniteWave(nextCurrentInfiniteWave);
      void syncLeaderboardRecord(updatedWaveProfile);
    } else if (beatPersonalBestWave) {
      void syncLeaderboardRecord(updatedWaveProfile);
    }

    const dropNote = enhanceStonesGained > 0 ? ` · +${enhanceStonesGained} หินตีบวก` : '';
    const gemNote = gemReward > 0 ? ` · +${gemReward} เพชร` : '';
    const bossNote = bonusStones > 0
      ? ` · +${bonusStones} ${ELEMENT_INFO[bonusStoneElem].stoneNameThai} · +1 หินสุ่มนิสัย`
      : '';
    const replayNote = isInfiniteMode && !isNewInfiniteMilestone ? ' (เล่นซ้ำ · ไม่รับเพชรซ้ำ)' : '';
    showToast(
      `ผ่านคลื่น ${clearedWave}! +${goldReward.toLocaleString()} ทอง · +${expReward} EXP${gemNote}${bossNote}${dropNote}${replayNote}`
    );

    waveRef.current = nextWave;
    setWave(nextWave);
    triggerWaveBanner(nextWave);

    world.afterimages = [];
    for (const h of world.heroes) {
      h.hp = h.hp > 0 ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25)) : Math.floor(h.maxHP * 0.45);
      h.x = h.homeX;
      h.y = h.homeY;
      h.state = 'IDLE';
      h.stateTimer = 0;
      h.stateDuration = 0;
      h.isUltimateStrike = false;
      h.rangedRecoilX = 0;
      h.pendingAction = null;
      h.archangelReviveUsed = false;
      h.invulnTimer = 0;
      h.shieldHp = 0;
      h.maxShieldHp = 0;
      h.aspdStacks = 0;
      h.activeStatuses = [];
      h.activeSkillCooldown = 0;
      h.activeSkill2Cooldown = 0;
      h.turnInProgress = false;
    }
    world.enemies = spawnWaveEnemies(nextWave, curMode);
    triggerBattleStartPassives(world);
    triggerPartyStageRun(world, 0.92);
    resetBattleStats(world);
    syncSquadHudNow();
  }, [saveToCloudNow, showToast, syncLeaderboardRecord, syncSquadHudNow, triggerWaveBanner]);

  const handleWaveLose = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    clearAutoStageTimer();
    const curProfile = profileRef.current;
    const curMode = modeRef.current;

    world.projectiles = [];
    world.massiveUlts = [];
    world.smokeSparks = [];
    world.slashes = [];
    world.ultDimTimer = 0;

    // Pause/stop Auto-Next & Auto-Repeat cleanly on defeat
    const hadAutoStage = Boolean(
      curProfile.settings.autoNextStage || curProfile.settings.autoRepeatStage
    );
    let activeProfile = curProfile;
    if (
      hadAutoStage &&
      (curMode === 'Campaign' ||
        curMode === 'ElementalRaid' ||
        curMode === 'LightEvoDungeon' ||
        curMode === 'GearDungeon')
    ) {
      activeProfile = {
        ...curProfile,
        settings: {
          ...curProfile.settings,
          autoNextStage: false,
          autoRepeatStage: false,
        },
      };
      profileRef.current = activeProfile;
      setProfile(activeProfile);
    }

    if (curMode === 'WorldBoss') {
      return;
    }

    if (curMode === 'ElementalRaid') {
      const rElem = raidElementRef.current;
      const raidBoss = ELEMENTAL_RAID_BOSSES[rElem];
      showToast(
        hadAutoStage
          ? `พ่ายแพ้ต่อ ${raidBoss.bossNameThai} Wave ${waveRef.current} — หยุดระบบอัตโนมัติชั่วคราว`
          : `พ่ายแพ้ต่อ ${raidBoss.bossNameThai} Wave ${waveRef.current}`
      );
      setDefeatSummaryModal({
        mode: 'ElementalRaid',
        titleThai: `พ่ายแพ้ · ${raidBoss.bossNameThai}`,
        subtitleThai: `${raidBoss.raidNameThai} · Wave ${waveRef.current}`,
        noteThai: hadAutoStage
          ? 'ระบบเล่นอัตโนมัติหยุดทำงานชั่วคราวเมื่อพ่ายแพ้ — อัปเกรดทีมหรือลองท้าทายใหม่อีกครั้ง'
          : 'ลองจัดทีมชนะทางธาตุ หรืออัปเกรดอุปกรณ์ก่อนท้าทายใหม่อีกครั้ง',
        retryLabelThai: `ท้าทาย Wave ${waveRef.current} ใหม่`,
        wave: waveRef.current,
        raidElement: rElem,
      });
      syncSquadHudNow();
      return;
    }

    if (curMode === 'LightEvoDungeon') {
      // NEVER deduct Evolution Keys on defeat!
      showToast(
        hadAutoStage
          ? 'พ่ายแพ้ในดันอีโวธาตุแสง — ไม่เสียกุญแจ! หยุดเล่นซ้ำอัตโนมัติ'
          : 'พ่ายแพ้ในดันอีโวธาตุแสง — ไม่เสียกุญแจดันเจี้ยน!'
      );
      setDefeatSummaryModal({
        mode: 'LightEvoDungeon',
        titleThai: 'พ่ายแพ้ · ดันอีโวธาตุแสง',
        subtitleThai: `ล้มเหลวที่เวฟ ${waveRef.current}/${EVO_DUNGEON_WAVES}`,
        noteThai: 'แพ้ไม่เสียกุญแจดันเจี้ยน! ปรับทีมหรืออัปเกรดฮีโร่แล้วลองใหม่ได้ทันที',
        retryLabelThai: 'เริ่มเวฟ 1 ใหม่',
        wave: 1,
      });
      syncSquadHudNow();
      return;
    }

    if (curMode === 'GearDungeon') {
      // NEVER deduct Dungeon Keys on defeat!
      const curTier = gearDungeonTierRef.current;
      showToast(
        hadAutoStage
          ? `พ่ายแพ้ในคลังแสงโบราณ ระดับ ${curTier} — ไม่เสียกุญแจ! หยุดเล่นซ้ำอัตโนมัติ`
          : `พ่ายแพ้ในคลังแสงโบราณ ระดับ ${curTier} — ไม่เสียกุญแจดันเจี้ยน!`
      );
      setDefeatSummaryModal({
        mode: 'GearDungeon',
        titleThai: `พ่ายแพ้ · คลังแสงโบราณ ระดับ ${curTier}`,
        subtitleThai: `ล้มเหลวที่เวฟ ${waveRef.current}/${GEAR_DUNGEON_WAVES}`,
        noteThai: 'แพ้ไม่เสียกุญแจดันเจี้ยน! ลองปรับทีมหรือลองระดับที่เหมาะสมก่อนได้',
        retryLabelThai: 'เริ่มเวฟ 1 ใหม่',
        wave: 1,
        gearTier: curTier,
      });
      syncSquadHudNow();
      return;
    }

    if (curMode === 'BossRaid') {
      const curBossId = world.bossRaidId ?? bossRaidIdRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const bossDef = getBossRaidDefinition(curBossId);
      showToast(`พ่ายแพ้ต่อ ${bossDef.nameThai} (${DIFFICULTY_CONFIGS[curDiff].shortThai})`);
      setDefeatSummaryModal({
        mode: 'BossRaid',
        titleThai: `พ่ายแพ้ · ${bossDef.nameThai}`,
        subtitleThai: `Boss Raid · ระดับ ${DIFFICULTY_CONFIGS[curDiff].shortThai}`,
        noteThai: bossDef.mechanics[0]?.counterTipThai ?? 'ปรับกลยุทธ์และจัดทีมแก้ทางกลไกบอสแล้วลองใหม่',
        retryLabelThai: 'ท้าทายบอสใหม่',
        wave: 1,
        difficulty: curDiff,
        bossRaidId: curBossId,
      });
      syncSquadHudNow();
      return;
    }

    if (curMode === 'ElementDungeon') {
      const curEl = world.elementDungeonElement ?? elementDungeonElRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const dgDef = getElementDungeonDefinition(curEl);
      showToast(`พ่ายแพ้ใน ${dgDef.nameThai} (เวฟ ${waveRef.current}/3)`);
      setDefeatSummaryModal({
        mode: 'ElementDungeon',
        titleThai: `พ่ายแพ้ · ${dgDef.nameThai}`,
        subtitleThai: `เวฟ ${waveRef.current}/3 · ${DIFFICULTY_CONFIGS[curDiff].shortThai}`,
        noteThai: dgDef.advantageTipThai,
        retryLabelThai: 'เริ่มเวฟ 1 ใหม่',
        wave: 1,
        difficulty: curDiff,
        elementDungeonElement: curEl,
      });
      syncSquadHudNow();
      return;
    }

    if (curMode === 'Campaign') {
      const curCh = storyChapterRef.current;
      const curSt = storyStageRef.current;
      const curDiff = world.difficultyTier ?? storyDifficultyRef.current;
      const chDef = getStoryChapter(curCh);
      const stageId = getStoryStageId(curCh, curSt);
      const nextPos = getNextStoryStage(curCh, curSt);
      showToast(
        hadAutoStage
          ? `พ่ายแพ้ที่ด่าน ${stageId} — หยุดระบบด่านอัตโนมัติชั่วคราว`
          : `พ่ายแพ้ที่ด่าน ${stageId}`
      );
      setStoryOutcomeModal({
        kind: 'defeat',
        chapter: curCh,
        stage: curSt,
        difficulty: curDiff,
        nextChapter: nextPos.chapter,
        nextStage: nextPos.stage,
        isFinalCleared: nextPos.isFinalCleared,
        stageId,
        chapterTitleThai: chDef.titleThai,
        isChapterBoss: curSt === STORY_STAGES_PER_CHAPTER,
        gold: 0,
        gems: 0,
        exp: 0,
        enhanceStones: 0,
        elementalStones: 0,
        element: chDef.element,
        isFirstClear: false,
        autoCountdownKind: null,
      });
      syncSquadHudNow();
      return;
    }

    const retryWave = curMode === 'Endless' ? waveRef.current : Math.max(1, waveRef.current - 1);
    showToast(
      curMode === 'Endless'
        ? `พ่ายแพ้ที่คลื่น ${waveRef.current} — ฟื้นฟูทีมและลองคลื่น ${retryWave} ใหม่! (หากติดด่าน สามารถกดเริ่มใหม่ Wave 1 ได้)`
        : `พ่ายแพ้ที่คลื่น ${waveRef.current} — ฟื้นฟูทีมและเริ่มคลื่น ${retryWave} ใหม่!`
    );
    waveRef.current = retryWave;
    setWave(retryWave);
    triggerWaveBanner(retryWave);
    world.heroes = buildHeroCombatUnits(activeProfile);
    world.enemies = spawnWaveEnemies(retryWave, curMode);
    triggerBattleStartPassives(world);
    resetBattleStats(world);
    syncSquadHudNow();
  }, [clearAutoStageTimer, showToast, syncSquadHudNow, triggerWaveBanner]);

  const handleEnemyKilled = useCallback((isBoss: boolean) => {
    setProfile((prev) => {
      const nextWithQuests = incrementQuestMetrics(
        prev,
        isBoss ? { enemiesKilled: 1, bossesKilled: 1 } : { enemiesKilled: 1 }
      );
      const next: PlayerProfile = {
        ...nextWithQuests,
        totalEnemiesKilled: (prev.totalEnemiesKilled ?? 0) + 1,
      };
      profileRef.current = next;
      return next;
    });
  }, []);

  // Unified 60 FPS Combat Simulation + Parallax Scrolling Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let questDamageFlushAccum = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (
        !pausedRef.current &&
        !raidVictoryOpenRef.current &&
        !evoDungeonVictoryOpenRef.current &&
        !gearDungeonVictoryOpenRef.current &&
        !pveVictoryOpenRef.current &&
        !storyOutcomeOpenRef.current &&
        !heroUnlockOpenRef.current &&
        !openingStoryOpenRef.current &&
        !firstBattleTutorialOpenRef.current &&
        !defeatSummaryOpenRef.current &&
        !worldBossResultOpenRef.current &&
        worldRef.current
      ) {
        const curProfile = profileRef.current;
        const unlocked = isAutoAndSpeedUnlocked(curProfile);
        const speed = unlocked ? curProfile.settings.speed : 1;
        const scaledDt = rawDt * speed;

        stepCombatWorld(worldRef.current, {
          dt: scaledDt,
          autoBattle: unlocked ? curProfile.settings.autoBattle : false,
          onCutIn: showCutInBanner,
          onBossWarning: showBossWarningBanner,
          onEnemyKilled: handleEnemyKilled,
          onWaveWin: handleWaveWin,
          onWaveLose: handleWaveLose,
          onWorldBossFinish: (res) => {
            void worldBossFinishRef.current(res);
          },
        });

        hudSyncAccum += rawDt;
        if (hudSyncAccum >= 0.065) {
          hudSyncAccum = 0;
          syncSquadHudNow();
        }

        questDamageFlushAccum += rawDt;
        if (questDamageFlushAccum >= 1.0 && worldRef.current.questDamageBuffer >= 1) {
          questDamageFlushAccum = 0;
          const dmgDelta = Math.floor(worldRef.current.questDamageBuffer);
          if (dmgDelta > 0) {
            worldRef.current.questDamageBuffer -= dmgDelta;
            setProfile((prev) => {
              const next: PlayerProfile = {
                ...prev,
                totalDamageDealt: (prev.totalDamageDealt ?? 0) + dmgDelta,
              };
              profileRef.current = next;
              return next;
            });
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    handleEnemyKilled,
    handleWaveLose,
    handleWaveWin,
    showBossWarningBanner,
    showCutInBanner,
    syncSquadHudNow,
  ]);

  // Retroactive safety check: if an existing logged-in/initial save already cleared Stage 1-1 without Lunaria, unlock her immediately
  useEffect(() => {
    if (!authSessionReady || lunariaRetroCheckedRef.current) return;
    if (hasClearedStoryStage1_1(profile) && !profile.ownedHeroes.lunaria) {
      const grantRes = grantLunariaToProfile(profile);
      if (grantRes.granted) {
        lunariaRetroCheckedRef.current = true;
        skipNextCloudDebounceRef.current = true;
        profileRef.current = grantRes.profile;
        setProfile(grantRes.profile);
        if (authSessionRef.current) {
          void CloudSaveService.saveNow(authSessionRef.current, grantRes.profile);
        }
        if (worldRef.current) {
          worldRef.current.heroes = buildHeroCombatUnits(grantRes.profile);
          triggerBattleStartPassives(worldRef.current);
          syncSquadHudNow();
        }
        setHeroUnlockModal({
          heroId: 'lunaria',
          autoDeployed: grantRes.autoDeployed,
        });
      }
    }
  }, [authSessionReady, profile, syncSquadHudNow]);

  const rebuildSquadInArena = (updatedProfile: PlayerProfile) => {
    if (!worldRef.current) return;
    const trialHeroIds = getStageTrialHeroIds(
      updatedProfile,
      modeRef.current,
      storyChapterRef.current,
      storyStageRef.current
    );
    worldRef.current.heroes = buildHeroCombatUnits(updatedProfile, { trialHeroIds });
    triggerBattleStartPassives(worldRef.current);
    worldRef.current.projectiles = [];
    worldRef.current.massiveUlts = [];
    worldRef.current.smokeSparks = [];
    worldRef.current.ultDimTimer = 0;
    resetBattleStats(worldRef.current);
    syncSquadHudNow();
  };

  const handleAutoEquipBestTeam = () => {
    const { bestSquad, updatedInventory, updatedOwnedHeroes, totalCP } = autoEquipBestTeam(
      profile.ownedHeroes,
      profile.gearInventory
    );
    const updated: PlayerProfile = {
      ...profile,
      equippedSquad: bestSquad,
      ownedHeroes: updatedOwnedHeroes,
      gearInventory: updatedInventory,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`จัดตัวที่ดีที่สุดสำเร็จ! พลังรบทีมรวม ${totalCP.toLocaleString()} CP`);
  };

  const handleAutoEquipBestGear = (heroId: string) => {
    const { updatedInventory, updatedOwnedHeroes, changedCount } = autoEquipBestGearForHero(
      heroId,
      profile.gearInventory,
      false,
      profile.ownedHeroes
    );
    const updated: PlayerProfile = {
      ...profile,
      ownedHeroes: updatedOwnedHeroes ?? profile.ownedHeroes,
      gearInventory: updatedInventory,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(
      changedCount > 0
        ? `ใส่อุปกรณ์อัตโนมัติให้ ${HEROES[heroId]?.nameThai} แล้ว (${changedCount} ชิ้น)`
        : 'สวมใส่อุปกรณ์ที่ดีที่สุดที่มีอยู่แล้ว (ไม่ดึงของจากตัวอื่น)'
    );
  };

  const handleToggleHeroInSquad = (heroId: string) => {
    const exists = profile.equippedSquad.includes(heroId);
    let nextSquad = [...profile.equippedSquad];
    if (exists) {
      if (nextSquad.length <= 1) {
        showToast('ต้องมีฮีโร่อย่างน้อย 1 ตัวในทีมรบ');
        return;
      }
      nextSquad = nextSquad.filter((id) => id !== heroId);
    } else {
      if (nextSquad.length < 5) nextSquad.push(heroId);
      else nextSquad[4] = heroId;
    }
    const updated: PlayerProfile = { ...profile, equippedSquad: nextSquad };
    setProfile(updated);
    rebuildSquadInArena(updated);
    showToast('อัปเดตทีมรบเรียบร้อยแล้ว (สูงสุด 5 ตัว)');
  };

  // ==================== Phase 3: Unified Hero Detail Handlers (5-Slot Skill Upgrade + 6-Slot Equipment) ====================
  const applyProfileWithLiveCombatSync = useCallback(
    (updated: PlayerProfile) => {
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      if (worldRef.current) {
        syncHeroCombatStatsInPlace(worldRef.current, updated);
        syncSquadHudNow();
      }
    },
    [saveToCloudNow, syncSquadHudNow]
  );

  const handleUpgradeHeroSkill = useCallback(
    (heroId: string, skillSlot: HeroSkillSlotKey) => {
      const cur = profileRef.current;
      const res = EconomyManager.upgradeHeroSkill(cur, heroId, skillSlot);
      if (!res.ok) {
        showToast(res.errorThai);
        return;
      }
      applyProfileWithLiveCombatSync(res.nextProfile);
      soundFX.playUpgrade();
      showToast(res.messageThai);
    },
    [applyProfileWithLiveCombatSync, showToast]
  );

  const handleEquipRpgEquipment = useCallback(
    (itemId: string, heroId: string) => {
      const cur = profileRef.current;
      const inv = cur.rpgEquipmentInventory ?? [];
      const nextInv = EquipmentManager.equipItem(inv, itemId, heroId);
      const updated: PlayerProfile = {
        ...cur,
        rpgEquipmentInventory: nextInv,
      };
      applyProfileWithLiveCombatSync(updated);
      showToast(`สวมใส่อุปกรณ์ให้ ${HEROES[heroId]?.nameThai ?? heroId} เรียบร้อย`);
    },
    [applyProfileWithLiveCombatSync, showToast]
  );

  const handleUnequipRpgEquipment = useCallback(
    (itemId: string) => {
      const cur = profileRef.current;
      const inv = cur.rpgEquipmentInventory ?? [];
      const nextInv = EquipmentManager.unequipItem(inv, itemId);
      const updated: PlayerProfile = {
        ...cur,
        rpgEquipmentInventory: nextInv,
      };
      applyProfileWithLiveCombatSync(updated);
      showToast('ถอดอุปกรณ์เรียบร้อยแล้ว');
    },
    [applyProfileWithLiveCombatSync, showToast]
  );

  const handleUpgradeRpgEquipment = useCallback(
    (itemId: string) => {
      const cur = profileRef.current;
      const res = EconomyManager.upgradeEquipment(cur, itemId);
      if (!res.ok) {
        showToast(res.errorThai);
        return;
      }
      applyProfileWithLiveCombatSync(res.nextProfile);
      soundFX.playUpgrade();
      showToast(res.messageThai);
    },
    [applyProfileWithLiveCombatSync, showToast]
  );

  const handleForgeRpgEquipment = useCallback(
    (slot: EquipmentSlot) => {
      const cur = profileRef.current;
      const res = EconomyManager.forgeEquipment(cur, slot);
      if (!res.ok) {
        showToast(res.errorThai);
        return;
      }
      applyProfileWithLiveCombatSync(res.nextProfile);
      soundFX.playUpgrade();
      showToast(res.messageThai);
    },
    [applyProfileWithLiveCombatSync, showToast]
  );

  const handleEquipGear = (gearUid: string, heroId: string) => {
    const target = profile.gearInventory.find(
      (g) => g.uid === gearUid || g.instanceId === gearUid
    );
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    const heroDef = HEROES[heroId];
    const targetHero = profile.ownedHeroes[heroId];
    if (!target || !tpl || !heroDef || !targetHero) return;

    const prevOwnerId = getGearOwnerHeroId(target, profile.ownedHeroes);

    const nextInv = profile.gearInventory.map((g) => {
      if (g.uid === target.uid) {
        return { ...g, instanceId: g.instanceId || g.uid, equippedHeroId: heroId };
      }
      const gTpl = GEAR_TEMPLATES[g.templateId];
      if (g.equippedHeroId === heroId && gTpl && gTpl.slotType === tpl.slotType) {
        return { ...g, equippedHeroId: null };
      }
      return g;
    });

    const nextOwned: Record<string, OwnedHeroData> = { ...profile.ownedHeroes };
    const matchesTarget = (id?: string | null) =>
      Boolean(id && (id === target.uid || (target.instanceId && id === target.instanceId)));

    if (prevOwnerId && prevOwnerId !== heroId && nextOwned[prevOwnerId]) {
      const prevOwner = nextOwned[prevOwnerId];
      nextOwned[prevOwnerId] = {
        ...prevOwner,
        equippedDamageId: matchesTarget(prevOwner.equippedDamageId) ? null : prevOwner.equippedDamageId,
        equippedTankId: matchesTarget(prevOwner.equippedTankId) ? null : prevOwner.equippedTankId,
        equippedAccessoryId: matchesTarget(prevOwner.equippedAccessoryId)
          ? null
          : prevOwner.equippedAccessoryId,
      };
    }

    nextOwned[heroId] = {
      ...targetHero,
      equippedDamageId:
        tpl.slotType === 'offense' ? target.uid : targetHero.equippedDamageId ?? null,
      equippedTankId:
        tpl.slotType === 'tank' ? target.uid : targetHero.equippedTankId ?? null,
      equippedAccessoryId:
        tpl.slotType === 'accessory' ? target.uid : targetHero.equippedAccessoryId ?? null,
    };

    const synced = syncHeroEquipmentLinks(nextOwned, nextInv);
    const updated: PlayerProfile = {
      ...profile,
      ownedHeroes: synced.ownedHeroes,
      gearInventory: synced.gearInventory,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(
      prevOwnerId && prevOwnerId !== heroId && HEROES[prevOwnerId]
        ? `ถอด ${tpl.nameThai} จาก ${HEROES[prevOwnerId].nameThai} มาใส่ให้ ${heroDef.nameThai} แล้ว`
        : `สวมใส่ ${tpl.nameThai} ให้ ${heroDef.nameThai} แล้ว`
    );
  };

  const handleUnequipGear = (gearUid: string) => {
    const target = profile.gearInventory.find(
      (g) => g.uid === gearUid || g.instanceId === gearUid
    );
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl) return;
    const ownerId = getGearOwnerHeroId(target, profile.ownedHeroes);
    if (!ownerId) return;

    const nextInv = profile.gearInventory.map((g) =>
      g.uid === target.uid ? { ...g, equippedHeroId: null } : g
    );
    const nextOwned: Record<string, OwnedHeroData> = { ...profile.ownedHeroes };
    const matchesTarget = (id?: string | null) =>
      Boolean(id && (id === target.uid || (target.instanceId && id === target.instanceId)));

    if (nextOwned[ownerId]) {
      const owner = nextOwned[ownerId];
      nextOwned[ownerId] = {
        ...owner,
        equippedDamageId: matchesTarget(owner.equippedDamageId) ? null : owner.equippedDamageId,
        equippedTankId: matchesTarget(owner.equippedTankId) ? null : owner.equippedTankId,
        equippedAccessoryId: matchesTarget(owner.equippedAccessoryId)
          ? null
          : owner.equippedAccessoryId,
      };
    }
    const synced = syncHeroEquipmentLinks(nextOwned, nextInv);
    const updated: PlayerProfile = {
      ...profile,
      ownedHeroes: synced.ownedHeroes,
      gearInventory: synced.gearInventory,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUiClick();
    showToast(`ถอด ${tpl.nameThai} ออกจากฮีโร่แล้ว`);
  };

  const handleEnhanceGear = (gearUid: string): boolean => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl || target.level >= MAX_GEAR_LEVEL) return false;

    if (target.level === GEAR_LIMIT_BREAK_LEVEL && !target.limitBroken) {
      showToast('ติดเพดาน +5! กรุณากดปลดลิมิตด้วยอุปกรณ์ซ้ำก่อนตีบวกต่อ');
      return false;
    }

    const cost = getGearEnhanceCostGems(target);
    if (profile.gems < cost) {
      showToast(`เพชรไม่พอ (ต้องการ ${cost.toLocaleString()} เพชร)`);
      return false;
    }

    const rate = getGearEnhanceSuccessRate(target);
    const succeeded = Math.random() * 100 <= rate;

    if (succeeded) {
      const nextLv = target.level + 1;
      const nextInv = profile.gearInventory.map((g) =>
        g.uid === gearUid ? { ...g, level: nextLv } : g
      );
      const updated = incrementQuestMetrics(
        {
          ...profile,
          gems: profile.gems - cost,
          gearInventory: nextInv,
        },
        { anyUpgrades: 1 }
      );
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      rebuildSquadInArena(updated);
      soundFX.playEnhanceSuccess();
      showToast(`เสริมพลัง ${tpl.nameThai} เป็น +${nextLv} สำเร็จ! (-${cost} เพชร)`);
      return true;
    }

    // Fail: deduct Gems, play metallic clang, keep gear intact without downgrade
    const updated: PlayerProfile = {
      ...profile,
      gems: profile.gems - cost,
    };
    skipNextCloudDebounceRef.current = true;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playEnhanceFail();
    showToast(`ตีบวกไม่สำเร็จ (-${cost} เพชร) แต่อุปกรณ์ปลอดภัย!`);
    return false;
  };

  const handleLimitBreakGear = (gearUid: string) => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid || g.instanceId === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl || target.limitBroken || target.level < GEAR_LIMIT_BREAK_LEVEL) return;

    const reqDupes = getGearLimitBreakReq(tpl.rarity);
    const unusedDupes = profile.gearInventory.filter(
      (g) =>
        g.uid !== target.uid &&
        g.templateId === target.templateId &&
        getGearOwnerHeroId(g, profile.ownedHeroes) === null
    );
    if (unusedDupes.length < reqDupes) {
      showToast(
        `อุปกรณ์ซ้ำไม่พอ (ต้องการ ${reqDupes} ชิ้นที่ไม่ได้สวมใส่ มีอยู่ ${unusedDupes.length} ชิ้น)`
      );
      return;
    }

    const consumedUids = new Set(unusedDupes.slice(0, reqDupes).map((d) => d.uid));
    const nextInv = profile.gearInventory
      .filter((g) => !consumedUids.has(g.uid))
      .map((g) => (g.uid === target.uid ? { ...g, limitBroken: true } : g));

    const synced = syncHeroEquipmentLinks(profile.ownedHeroes, nextInv);
    const updated = incrementQuestMetrics(
      {
        ...profile,
        ownedHeroes: synced.ownedHeroes,
        gearInventory: synced.gearInventory,
      },
      { anyUpgrades: 1 }
    );
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playLimitBreak();
    showToast(`ปลดลิมิต ${tpl.nameThai} สำเร็จ! (ใช้ซ้ำ ${reqDupes} ชิ้น · ตีบวกต่อได้ถึง +10)`);
  };

  const handleSummon = (
    count: 1 | 10,
    bannerType: GachaBannerType = 'limited'
  ): SummonPullResult[] | null => {
    const res = GachaManager.executeSummon(profile, bannerType, count, Date.now());
    if (!res.ok) {
      showToast(res.errorThai);
      return null;
    }
    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.nextProfile;
    setProfile(res.nextProfile);
    void saveToCloudNow(res.nextProfile, true);
    rebuildSquadInArena(res.nextProfile);
    showToast(`${res.spentTextThai} · รับ +${res.mileageEarned} แต้มไมล์เลจ`);
    return res.results;
  };

  const handleRerollTrait = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    if (!owned) return;
    if (profile.traitTokens < 1) {
      showToast('หินสุ่มนิสัยไม่พอ — ลงโหมดเรดธาตุหรือปราบบอสเพื่อรับเพิ่ม!');
      return;
    }
    const rolled = rollRandomTrait();
    const updated = incrementQuestMetrics(
      {
        ...profile,
        traitTokens: profile.traitTokens - 1,
        ownedHeroes: {
          ...profile.ownedHeroes,
          [heroId]: { ...owned, traitId: rolled.id },
        },
      },
      { anyUpgrades: 1, heroUpgrades: 1 }
    );
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(
      `${HEROES[heroId]?.nameThai} ได้รับนิสัยใหม่: [${rolled.nameThai}] (${rolled.descThai})`
    );
  };

  const handleUpgradeHeroStar = (heroId: string) => {
    const res = EconomyManager.upgradeHeroStar(profile, heroId);
    if (!res.ok) {
      showToast(res.errorThai);
      return;
    }
    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.nextProfile;
    setProfile(res.nextProfile);
    void saveToCloudNow(res.nextProfile, true);
    rebuildSquadInArena(res.nextProfile);
    soundFX.playUpgrade();
    showToast(res.messageThai);
  };

  const handleSalvageHeroCopy = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def || owned.copies < 1) return;
    const rInfo = RARITY_INFO[def.rarity];
    const updated: PlayerProfile = {
      ...profile,
      soulShards: profile.soulShards + rInfo.salvageSoulShards,
      starFragments: profile.starFragments + rInfo.salvageStarFragments,
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: { ...owned, copies: owned.copies - 1 },
      },
    };
    setProfile(updated);
    soundFX.playUpgrade();
    showToast(
      `ย่อยร่างซ้ำ ${def.nameThai} สำเร็จ! +${rInfo.salvageSoulShards} เศษวิญญาณ · +${rInfo.salvageStarFragments} เศษดาว`
    );
  };

  const handleLevelUpHero = (heroId: string) => {
    const res = EconomyManager.upgradeHeroLevel(profile, heroId);
    if (!res.ok) {
      showToast(res.errorThai);
      return;
    }
    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.nextProfile;
    setProfile(res.nextProfile);
    void saveToCloudNow(res.nextProfile, true);
    rebuildSquadInArena(res.nextProfile);
    soundFX.playUpgrade();
    showToast(res.messageThai);
  };

  const handleBuyDailyShopItem = (itemId: string) => {
    const cur = profileRef.current;
    const res = EconomyManager.buyDailyShopItem(cur, itemId, new Date());
    if (!res.ok) {
      showToast(res.errorThai);
      return;
    }
    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.nextProfile;
    setProfile(res.nextProfile);
    void saveToCloudNow(res.nextProfile, true);
    soundFX.playUpgrade();
    showToast(res.messageThai);
  };

  const handleExchangeMileageItem = (itemId: string) => {
    const cur = profileRef.current;
    const res = EconomyManager.exchangeMileageItem(cur, itemId);
    if (!res.ok) {
      showToast(res.errorThai);
      return;
    }
    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.nextProfile;
    setProfile(res.nextProfile);
    void saveToCloudNow(res.nextProfile, true);
    rebuildSquadInArena(res.nextProfile);
    soundFX.playConfirmChime();
    showToast(res.messageThai);
  };

  const handleSaveTeamPreset = (slotIdx: number) => {
    const cur = profileRef.current;
    const presetId = `preset_${slotIdx + 1}`;
    const existing = (cur.teamPresets ?? []).filter((p) => p.id !== presetId);
    const nextPreset: TeamPreset = {
      id: presetId,
      name: `ทีม ${slotIdx + 1}`,
      heroIds: [...cur.equippedSquad],
      formation: cur.settings.formation ?? '2-3',
    };
    const updated: PlayerProfile = {
      ...cur,
      teamPresets: [...existing, nextPreset].sort((a, b) => a.id.localeCompare(b.id)),
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();
    showToast(`บันทึกทีมปัจจุบันลงช่อง T${slotIdx + 1} แล้ว`);
  };

  const handleApplyTeamPreset = (presetId: string) => {
    const cur = profileRef.current;
    const preset = (cur.teamPresets ?? []).find((p) => p.id === presetId);
    if (!preset) return;
    const validIds = preset.heroIds.filter((id) => Boolean(cur.ownedHeroes[id])).slice(0, 5);
    if (validIds.length === 0) {
      showToast('ไม่พบฮีโร่ในพรีเซ็ตนี้');
      return;
    }
    const nextFormation = preset.formation ?? cur.settings.formation ?? '2-3';
    const updated: PlayerProfile = {
      ...cur,
      equippedSquad: validIds,
      settings: {
        ...cur.settings,
        formation: nextFormation,
      },
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`สลับใช้พรีเซ็ต ${preset.name} (${validIds.length} ตัว) แล้ว`);
  };

  const handleBreakthroughHero = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) return;
    const req = getBreakthroughRequirement(owned.levelCap, def.element);
    if (!req) {
      showToast('ปลดลิมิตเลเวลถึงเพดานสูงสุด Lv.80 แล้ว!');
      return;
    }
    if (owned.level < owned.levelCap) {
      showToast(`ต้องอัปเลเวลให้ถึง Lv.${owned.levelCap} ก่อนจึงจะปลดลิมิตได้`);
      return;
    }
    const ownedStones = profile.elementalStones[def.element] ?? 0;
    if (ownedStones < req.stonesCost) {
      showToast(
        `${req.stoneNameThai}ไม่พอ (ต้องการ ${req.stonesCost} ชิ้น มีอยู่ ${ownedStones} ชิ้น — ลงโหมดเรดธาตุเพื่อฟาร์ม!)`
      );
      return;
    }
    if (profile.gold < req.goldCost) {
      showToast(`ทองไม่พอ (ต้องการ ${req.goldCost.toLocaleString()} ทอง)`);
      return;
    }
    const updated = incrementQuestMetrics(
      {
        ...profile,
        gold: profile.gold - req.goldCost,
        elementalStones: {
          ...profile.elementalStones,
          [def.element]: ownedStones - req.stonesCost,
        },
        ownedHeroes: {
          ...profile.ownedHeroes,
          [heroId]: { ...owned, levelCap: req.toCap },
        },
      },
      { anyUpgrades: 1, heroUpgrades: 1 }
    );
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    rebuildSquadInArena(updated);
    soundFX.playWaveClear();
    showToast(`ปลดลิมิต ${def.nameThai} สำเร็จ! ขยายเพดานเลเวลเป็น Lv.${req.toCap}`);
  };

  const handleToggleAutoSalvage = () => {
    const nextVal = !profile.settings.autoSalvageRSR;
    setProfile((prev) => ({
      ...prev,
      settings: { ...prev.settings, autoSalvageRSR: nextVal },
    }));
    showToast(
      nextVal
        ? 'เปิดระบบย่อยตัวซ้ำ R/SR อัตโนมัติ (เก็บไว้ 1 ร่างซ้ำ ที่เหลือย่อยเป็นเศษดาว)'
        : 'ปิดระบบย่อยตัวซ้ำ R/SR อัตโนมัติแล้ว'
    );
  };

  const handleToggleAutoNextStage = useCallback(() => {
    soundFX.playUiClick();
    const cur = profileRef.current;
    const nextVal = !cur.settings.autoNextStage;
    const updated: PlayerProfile = {
      ...cur,
      settings: {
        ...cur.settings,
        autoNextStage: nextVal,
        autoRepeatStage: nextVal ? false : cur.settings.autoRepeatStage,
      },
    };
    if (!nextVal) {
      clearAutoStageTimer();
    }
    profileRef.current = updated;
    setProfile(updated);
    setStoryOutcomeModal((prev) =>
      prev && prev.kind === 'victory'
        ? {
            ...prev,
            autoCountdownKind:
              nextVal && !prev.isFinalCleared
                ? 'next'
                : updated.settings.autoRepeatStage
                  ? 'repeat'
                  : null,
          }
        : prev
    );
    showToast(
      nextVal
        ? 'เปิดด่านถัดไปอัตโนมัติ (ปิดเล่นซ้ำอัตโนมัติ)'
        : 'ปิดด่านถัดไปอัตโนมัติแล้ว'
    );
  }, [clearAutoStageTimer, showToast]);

  const handleToggleAutoRepeatStage = useCallback(() => {
    soundFX.playUiClick();
    const cur = profileRef.current;
    const nextVal = !cur.settings.autoRepeatStage;
    const updated: PlayerProfile = {
      ...cur,
      settings: {
        ...cur.settings,
        autoRepeatStage: nextVal,
        autoNextStage: nextVal ? false : cur.settings.autoNextStage,
      },
    };
    if (!nextVal) {
      clearAutoStageTimer();
    }
    profileRef.current = updated;
    setProfile(updated);
    setStoryOutcomeModal((prev) =>
      prev && prev.kind === 'victory'
        ? {
            ...prev,
            autoCountdownKind: nextVal
              ? 'repeat'
              : updated.settings.autoNextStage && !prev.isFinalCleared
                ? 'next'
                : null,
          }
        : prev
    );
    showToast(
      nextVal
        ? 'เปิดเล่นซ้ำด่านนี้อัตโนมัติ (ปิดด่านถัดไปอัตโนมัติ)'
        : 'ปิดเล่นซ้ำด่านนี้อัตโนมัติแล้ว'
    );
  }, [clearAutoStageTimer, showToast]);

  // ==================== IDLE / AFK CHEST & SCREEN WAKE LOCK HANDLERS ====================
  const releaseScreenWakeLock = useCallback(async () => {
    const sentinel = wakeLockSentinelRef.current;
    wakeLockSentinelRef.current = null;
    if (sentinel) {
      try {
        if (!sentinel.released) {
          await sentinel.release();
        }
      } catch {
        // Ignore release errors
      }
    }
    setWakeLockStatus('idle');
  }, []);

  const requestScreenWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {
          request: (type: 'screen') => Promise<WakeLockSentinelLike>;
        };
      };
      if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
        setWakeLockStatus('unsupported');
        return false;
      }
      if (wakeLockSentinelRef.current && !wakeLockSentinelRef.current.released) {
        setWakeLockStatus('active');
        return true;
      }
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockSentinelRef.current = sentinel;
      setWakeLockStatus('active');
      sentinel.addEventListener?.('release', () => {
        if (wakeLockSentinelRef.current === sentinel) {
          wakeLockSentinelRef.current = null;
        }
        if (!activeAfkModeRef.current) {
          setWakeLockStatus('idle');
        }
      });
      return true;
    } catch {
      setWakeLockStatus('unsupported');
      return false;
    }
  }, []);

  useEffect(() => {
    const onWakeVisibility = () => {
      if (document.visibilityState === 'visible' && activeAfkModeRef.current) {
        void requestScreenWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onWakeVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onWakeVisibility);
      void releaseScreenWakeLock();
    };
  }, [requestScreenWakeLock, releaseScreenWakeLock]);

  const handleToggleActiveAfkMode = useCallback(() => {
    soundFX.playUiClick();
    if (!activeAfkModeRef.current) {
      setActiveAfkMode(true);
      activeAfkModeRef.current = true;
      setAfkSessionSeconds(0);
      setAfkSessionGold(0);
      setAfkSessionGems(0);

      const cur = profileRef.current;
      const unlocked = isAutoAndSpeedUnlocked(cur);
      const shouldEnableAutoNext = !cur.settings.autoNextStage && !cur.settings.autoRepeatStage;
      if ((unlocked && !cur.settings.autoBattle) || shouldEnableAutoNext) {
        const updated: PlayerProfile = {
          ...cur,
          settings: {
            ...cur.settings,
            autoBattle: unlocked ? true : false,
            autoNextStage: shouldEnableAutoNext ? true : cur.settings.autoNextStage,
          },
        };
        profileRef.current = updated;
        setProfile(updated);
      }

      void requestScreenWakeLock().then((ok) => {
        showToast(
          ok
            ? 'เปิดโหมด AFK จอค้าง (Wake Lock + Auto Skill/Stage) แล้ว!'
            : 'เปิดโหมดฟาร์ม AFK ต่อเนื่อง (Auto Skill/Stage) แล้ว!'
        );
      });
    } else {
      setActiveAfkMode(false);
      activeAfkModeRef.current = false;
      setOledDimmerOpen(false);
      void releaseScreenWakeLock();
      showToast('ปิดโหมด AFK จอค้างแล้ว');
    }
  }, [releaseScreenWakeLock, requestScreenWakeLock, showToast]);

  const applyAfkGrant = useCallback(
    (kind: 'claim' | 'quick2h'): AfkClaimSummaryResult | null => {
      const nowMs = Date.now();
      const cur = refreshQuestResets(profileRef.current, new Date(nowMs));

      if (kind === 'quick2h') {
        const usedToday = Math.max(0, cur.quickAfkCountToday ?? 0);
        if (usedToday >= AFK_QUICK_FARM_MAX_DAILY) {
          showToast(`ใช้ฟาร์มด่วน 2 ชม. ครบ ${AFK_QUICK_FARM_MAX_DAILY} ครั้งของวันนี้แล้ว!`);
          return null;
        }
        if (cur.gems < AFK_QUICK_FARM_GEM_COST) {
          showToast(`เพชรไม่พอ (ต้องการ ${AFK_QUICK_FARM_GEM_COST} เพชร)`);
          return null;
        }
      }

      const preview = computeAfkAccumulatedPreview(
        cur,
        nowMs,
        kind === 'quick2h' ? AFK_QUICK_FARM_SECONDS : undefined
      );
      if (kind === 'claim' && preview.elapsedSeconds < 60) {
        showToast('ต้องสะสมเวลา AFK อย่างน้อย 1 นาทีจึงจะรับได้');
        return null;
      }

      const bonusLoot = rollAfkBonusLoot(preview.rates.stageIndex, preview.lootRolls);
      const newGearItems = bonusLoot.droppedGearTemplateIds.map((tplId, idx) => {
        const uid = `afk-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        return {
          uid,
          instanceId: uid,
          templateId: tplId,
          level: 0,
          limitBroken: false,
          equippedHeroId: null,
        };
      });

      let nextExp = cur.exp + preview.exp;
      let nextLevel = cur.level;
      let levelUps = 0;
      let bonusLevelGems = 0;
      const nextOwned = { ...cur.ownedHeroes };

      while (nextExp >= getExpNeeded(nextLevel)) {
        nextExp -= getExpNeeded(nextLevel);
        nextLevel += 1;
        levelUps += 1;
        bonusLevelGems += 50;
        for (const key of Object.keys(nextOwned)) {
          const hero = nextOwned[key];
          nextOwned[key] = {
            ...hero,
            level: Math.min(hero.levelCap, Math.max(hero.level, nextLevel)),
          };
        }
      }

      const gemDelta =
        preview.gems +
        bonusLevelGems -
        (kind === 'quick2h' ? AFK_QUICK_FARM_GEM_COST : 0);

      const updated: PlayerProfile = {
        ...cur,
        gold: cur.gold + preview.gold,
        gems: Math.max(0, cur.gems + gemDelta),
        level: nextLevel,
        exp: nextExp,
        ownedHeroes: nextOwned,
        gokuEvoStones: (cur.gokuEvoStones ?? 0) + bonusLoot.gokuEvoStones,
        gearInventory: [...cur.gearInventory, ...newGearItems],
        lastAfkClaimTimestamp: kind === 'claim' ? nowMs : cur.lastAfkClaimTimestamp,
        lastSavedTimestamp: nowMs,
        quickAfkCountToday:
          kind === 'quick2h' ? Math.max(0, cur.quickAfkCountToday ?? 0) + 1 : (cur.quickAfkCountToday ?? 0),
        quickAfkDateKey: getLocalDateKey(new Date(nowMs)),
      };

      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      setAfkNowMs(nowMs);

      if (levelUps > 0) {
        rebuildSquadInArena(updated);
      }
      if (activeAfkModeRef.current) {
        setAfkSessionGold((prev) => prev + preview.gold);
        const netPositiveGems = preview.gems + bonusLevelGems;
        if (netPositiveGems > 0) {
          setAfkSessionGems((prev) => prev + netPositiveGems);
        }
      }

      soundFX.playWaveClear();
      const stoneNote =
        bonusLoot.gokuEvoStones > 0 ? ` · +${bonusLoot.gokuEvoStones} หินอีโวโกคู` : '';
      const gearNote =
        newGearItems.length > 0 ? ` · +${newGearItems.length} อุปกรณ์` : '';
      showToast(
        `${kind === 'quick2h' ? 'ฟาร์มด่วน 2 ชม.' : 'รับหีบ AFK'} สำเร็จ! +${preview.gold.toLocaleString()} ทอง · +${preview.gems + bonusLevelGems} เพชร${stoneNote}${gearNote}`
      );

      return {
        kind,
        elapsedSeconds: preview.elapsedSeconds,
        gold: preview.gold,
        exp: preview.exp,
        gems: preview.gems,
        levelUps,
        bonusLevelGems,
        gokuEvoStones: bonusLoot.gokuEvoStones,
        droppedGearTemplateIds: bonusLoot.droppedGearTemplateIds,
      };
    },
    [rebuildSquadInArena, saveToCloudNow, showToast]
  );

  const handleClaimAfkRewards = useCallback(
    () => applyAfkGrant('claim'),
    [applyAfkGrant]
  );

  const handleQuickAfkFarm = useCallback(
    () => applyAfkGrant('quick2h'),
    [applyAfkGrant]
  );

  const handleStartStoryStage = (
    chapter: number,
    stage: number,
    difficulty: DifficultyTier = storyDifficultyRef.current
  ) => {
    clearAutoStageTimer();
    const ch = Math.max(1, Math.min(STORY_CHAPTER_COUNT, Math.floor(chapter) || 1));
    const st = Math.max(1, Math.min(STORY_STAGES_PER_CHAPTER, Math.floor(stage) || 1));
    const diff: DifficultyTier = difficulty ?? 'Normal';
    const stageIdx = getStoryStageIndex(ch, st);
    const chDef = getStoryChapter(ch);
    const isChBoss = st === STORY_STAGES_PER_CHAPTER;

    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setPveVictoryModal(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setMode('Campaign');
    modeRef.current = 'Campaign';
    setStoryChapter(ch);
    storyChapterRef.current = ch;
    setStoryStage(st);
    storyStageRef.current = st;
    setStoryDifficulty(diff);
    storyDifficultyRef.current = diff;
    setWave(stageIdx);
    waveRef.current = stageIdx;

    const isEnteringStage1_1 = ch === 1 && st === 1;
    if (!isEnteringStage1_1) {
      openingStoryPendingTutorialRef.current = false;
      setOpeningStoryOpen(false);
      setFirstBattleTutorialOpen(false);
      triggerWaveBanner(stageIdx, {
        isBoss: isChBoss,
        titleOverride: `ด่าน ${ch}-${st} (${DIFFICULTY_CONFIGS[diff].shortThai})`,
        subtitleOverride: isChBoss ? `BOSS · ${chDef.bossNameThai}` : chDef.titleThai,
      });
    }
    worldRef.current = createCombatWorld(
      profileRef.current,
      stageIdx,
      'Campaign',
      raidElement,
      'Normal',
      ch,
      st,
      1,
      undefined,
      { difficultyTier: diff }
    );
    syncSquadHudNow();
    if (isEnteringStage1_1) {
      setActiveTab('Play');
      setBottomSkillDockOpen(true);
      setFirstBattleTutorialOpen(false);
      setTutorialStep(0);
      openingStoryPendingTutorialRef.current = true;
      setOpeningStoryOpen(true);
    }
    showToast(`เข้าสู่ด่าน ${ch}-${st} (${DIFFICULTY_CONFIGS[diff].shortThai}) · ${chDef.titleThai}`);
  };

  const handleBuyEvoKey = (): boolean => {
    const nowMs = Date.now();
    const cur = syncEvoKeyRegen(profileRef.current, nowMs);
    if (cur.evoKeys >= EVO_KEY_MAX) {
      showToast(`กุญแจอีโวเต็มแล้ว (${EVO_KEY_MAX}/${EVO_KEY_MAX})`);
      return false;
    }
    if (cur.gems < EVO_KEY_GEM_COST) {
      showToast(`เพชรไม่เพียงพอ (ต้องการ ${EVO_KEY_GEM_COST} เพชร)`);
      return false;
    }
    const nextKeys = Math.min(EVO_KEY_MAX, cur.evoKeys + 1);
    const nextTs = nextKeys >= EVO_KEY_MAX ? null : cur.lastEvoKeyTimestamp;
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems - EVO_KEY_GEM_COST,
      evoKeys: nextKeys,
      lastEvoKeyTimestamp: nextTs,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();
    showToast(`ซื้อกุญแจอีโว +1 ดอก สำเร็จ! (คงเหลือ ${nextKeys}/${EVO_KEY_MAX})`);
    return true;
  };

  const handleStartLightEvoDungeon = (): boolean => {
    clearAutoStageTimer();
    const nowMs = Date.now();
    const cur = syncEvoKeyRegen(profileRef.current, nowMs);
    if (
      cur.evoKeys !== profileRef.current.evoKeys ||
      cur.lastEvoKeyTimestamp !== profileRef.current.lastEvoKeyTimestamp
    ) {
      profileRef.current = cur;
      setProfile(cur);
    }
    if (cur.evoKeys <= 0) {
      showToast('กุญแจอีโวไม่พอ (0/10) — ซื้อเพิ่ม 150 เพชร หรือรอรีเจนทุก 2 ชั่วโมง');
      return false;
    }

    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setMode('LightEvoDungeon');
    modeRef.current = 'LightEvoDungeon';
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1, {
      isBoss: false,
      titleOverride: `ดันอีโวธาตุแสง · เวฟ 1/${EVO_DUNGEON_WAVES}`,
      subtitleOverride: `ชนะครบ 3 เวฟ รับหินอีโวโกคู ×${EVO_DUNGEON_STONE_REWARD} (แพ้ไม่เสียกุญแจ)`,
    });
    worldRef.current = createCombatWorld(cur, 1, 'LightEvoDungeon', raidElement, 'Normal');
    syncSquadHudNow();
    showToast('เข้าสู่ดันอีโวธาตุแสง! (หักกุญแจเฉพาะตอนชนะเวฟ 3 เท่านั้น)');
    return true;
  };

  const handleStartGearDungeon = (tier: number): boolean => {
    clearAutoStageTimer();
    const safeTier = Math.max(1, Math.min(4, Math.floor(tier) || 1));
    const tierDef = getGearDungeonTierDef(safeTier);
    const nowMs = Date.now();
    const cur = syncEvoKeyRegen(profileRef.current, nowMs);
    if (
      cur.evoKeys !== profileRef.current.evoKeys ||
      cur.lastEvoKeyTimestamp !== profileRef.current.lastEvoKeyTimestamp
    ) {
      profileRef.current = cur;
      setProfile(cur);
    }
    if (cur.evoKeys <= 0) {
      showToast('กุญแจดันเจี้ยนไม่พอ (0/10) — ซื้อเพิ่ม 150 เพชร หรือรอรีเจนทุก 2 ชั่วโมง');
      return false;
    }

    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setGearDungeonTier(safeTier);
    gearDungeonTierRef.current = safeTier;
    setMode('GearDungeon');
    modeRef.current = 'GearDungeon';
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1, {
      isBoss: false,
      titleOverride: `คลังแสงโบราณ ระดับ ${tierDef.tier} · เวฟ 1/${GEAR_DUNGEON_WAVES}`,
      subtitleOverride: `ชนะครบ 3 เวฟ ดรอปอุปกรณ์ ${tierDef.rarityLabel} (แพ้ไม่เสียกุญแจ)`,
    });
    worldRef.current = createCombatWorld(
      cur,
      1,
      'GearDungeon',
      raidElement,
      'Normal',
      1,
      1,
      safeTier
    );
    syncSquadHudNow();
    showToast(`เข้าสู่ ${tierDef.titleThai}! (หักกุญแจเฉพาะตอนชนะเวฟ 3 เท่านั้น)`);
    return true;
  };

  const handleSweepStoryStage = (
    chapter: number,
    stage: number,
    difficulty: DifficultyTier = storyDifficultyRef.current,
    count: 1 | 5 = 1
  ): boolean => {
    const cur = profileRef.current;
    const stageId = getStoryStageId(chapter, stage);
    const stageKey = getAdventureStageKey(chapter, stage, difficulty);
    const stars = cur.adventureStars?.[stageKey] ?? 0;
    if (stars < 3) {
      showToast(`ต้องเคลียร์ด่าน ${stageId} (${DIFFICULTY_CONFIGS[difficulty].shortThai}) 3★ ก่อนจึงจะกวาดล้างได้`);
      return false;
    }

    const bundle = RewardManager.computeAdventureSweep({ chapter, stage, difficulty, count });
    const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(cur, bundle);
    const nextOwned = { ...nextProfile.ownedHeroes };
    if (nextProfile.level > cur.level) {
      for (const key of Object.keys(nextOwned)) {
        const curH = nextOwned[key];
        nextOwned[key] = {
          ...curH,
          level: Math.min(curH.levelCap, Math.max(curH.level, nextProfile.level)),
        };
      }
    }

    const updated = incrementQuestMetrics(
      {
        ...nextProfile,
        ownedHeroes: nextOwned,
      },
      { wavesCleared: count }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();

    const chDef = getStoryChapter(chapter);
    setSweepSummary({
      kind: 'story',
      titleThai: `กวาดล้างด่าน ${stageId} (${DIFFICULTY_CONFIGS[difficulty].shortThai}) x${count} สำเร็จ!`,
      subtitleThai: chDef.titleThai,
      gold: bundle.gold,
      gems: bundle.gems + levelUpBonusGems,
      exp: bundle.accountExp,
      enhanceStones: bundle.enhancementStones,
      elementalStones: bundle.elementalStones[chDef.element] ?? 0,
      elementalType: chDef.element,
      droppedRpgEquipment: bundle.equipmentDrops,
      chapter,
      stage,
      difficulty,
      sweepCount: count,
    });
    return true;
  };

  const handleStartBossRaid = (targetBossId: BossRaidId, difficulty: DifficultyTier) => {
    clearAutoStageTimer();
    const bossDef = getBossRaidDefinition(targetBossId);
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setPveVictoryModal(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setBossRaidId(targetBossId);
    bossRaidIdRef.current = targetBossId;
    setStoryDifficulty(difficulty);
    storyDifficultyRef.current = difficulty;
    setMode('BossRaid');
    modeRef.current = 'BossRaid';
    setWave(1);
    waveRef.current = 1;

    triggerWaveBanner(1, {
      isBoss: true,
      titleOverride: `BOSS RAID · ${DIFFICULTY_CONFIGS[difficulty].shortThai}`,
      subtitleOverride: `${bossDef.nameThai} · ${bossDef.mechanics[0]?.nameThai ?? ''}`,
    });
    worldRef.current = createCombatWorld(
      profileRef.current,
      1,
      'BossRaid',
      bossDef.element,
      'Normal',
      1,
      1,
      1,
      undefined,
      { difficultyTier: difficulty, bossRaidId: targetBossId }
    );
    syncSquadHudNow();
    showToast(`เข้าท้าทาย ${bossDef.nameThai} (${DIFFICULTY_CONFIGS[difficulty].shortThai})!`);
  };

  const handleStartElementDungeon = (element: ElementType, difficulty: DifficultyTier) => {
    clearAutoStageTimer();
    const dgDef = getElementDungeonDefinition(element);
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setPveVictoryModal(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setElementDungeonEl(element);
    elementDungeonElRef.current = element;
    setStoryDifficulty(difficulty);
    storyDifficultyRef.current = difficulty;
    setMode('ElementDungeon');
    modeRef.current = 'ElementDungeon';
    setWave(1);
    waveRef.current = 1;

    triggerWaveBanner(1, {
      isBoss: false,
      titleOverride: `${dgDef.nameThai} · เวฟ 1/3`,
      subtitleOverride: `ระดับ ${DIFFICULTY_CONFIGS[difficulty].shortThai} · ชนะครบ 3 เวฟรับหินธาตุ`,
    });
    worldRef.current = createCombatWorld(
      profileRef.current,
      1,
      'ElementDungeon',
      element,
      'Normal',
      1,
      1,
      1,
      undefined,
      { difficultyTier: difficulty, elementDungeonElement: element }
    );
    syncSquadHudNow();
    showToast(`เข้าสู่ ${dgDef.nameThai} (${DIFFICULTY_CONFIGS[difficulty].shortThai})!`);
  };

  const handleSweepElementDungeon = (
    element: ElementType,
    difficulty: DifficultyTier,
    count: 1 | 5 = 1
  ): boolean => {
    const cur = profileRef.current;
    const clearKey = `${element}:${difficulty}`;
    if (!(cur.clearedElementDungeons ?? []).includes(clearKey)) {
      showToast(`ต้องพิชิตดันเจี้ยนธาตุ${ELEMENT_INFO[element].nameThai} (${DIFFICULTY_CONFIGS[difficulty].shortThai}) 1 ครั้งก่อน`);
      return false;
    }

    const dgDef = getElementDungeonDefinition(element);
    const bundle = RewardManager.computeElementDungeonRewards({
      element,
      difficulty,
      count,
      isFirstClearTier: false,
    });
    const { nextProfile, levelUpBonusGems } = RewardManager.applyRewardsToProfile(cur, bundle, {
      recordDungeonClear: true,
    });
    const nextOwned = { ...nextProfile.ownedHeroes };
    if (nextProfile.level > cur.level) {
      for (const key of Object.keys(nextOwned)) {
        const curH = nextOwned[key];
        nextOwned[key] = {
          ...curH,
          level: Math.min(curH.levelCap, Math.max(curH.level, nextProfile.level)),
        };
      }
    }

    const updated = incrementQuestMetrics(
      {
        ...nextProfile,
        ownedHeroes: nextOwned,
      },
      { wavesCleared: count }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();

    setSweepSummary({
      kind: 'elementDungeon',
      titleThai: `กวาดล้าง ${dgDef.nameThai} x${count} สำเร็จ!`,
      subtitleThai: `ดันเจี้ยนธาตุ${ELEMENT_INFO[element].nameThai} · ${DIFFICULTY_CONFIGS[difficulty].shortThai}`,
      gold: bundle.gold,
      gems: bundle.gems + levelUpBonusGems,
      exp: bundle.accountExp,
      enhanceStones: bundle.enhancementStones,
      elementalStones: bundle.elementalStones[element] ?? 0,
      elementalType: element,
      droppedRpgEquipment: bundle.equipmentDrops,
      difficulty,
      sweepCount: count,
    });
    return true;
  };

  const handleSweepLightEvoDungeon = (): boolean => {
    const nowMs = Date.now();
    const cur = syncEvoKeyRegen(profileRef.current, nowMs);
    if (!cur.clearedLightEvoDungeon) {
      showToast('ต้องผ่านดันอีโวธาตุแสง เวฟ 3/3 อย่างน้อย 1 ครั้งก่อนจึงจะกวาดล้างได้');
      return false;
    }
    if (cur.evoKeys <= 0) {
      showToast('กุญแจดันเจี้ยนไม่พอ (0/10) — ซื้อเพิ่ม 150 เพชร หรือรอรีเจนทุก 2 ชั่วโมง');
      return false;
    }

    const wasFullKeys = cur.evoKeys >= EVO_KEY_MAX;
    const nextKeys = Math.max(0, cur.evoKeys - 1);
    const nextKeyTs =
      nextKeys >= EVO_KEY_MAX
        ? null
        : wasFullKeys
          ? nowMs
          : (cur.lastEvoKeyTimestamp ?? nowMs);

    const goldReward = 650;
    const expReward = 180;
    const stonesReward = EVO_DUNGEON_STONE_REWARD;

    let nextExp = cur.exp + expReward;
    let nextLevel = cur.level;
    let bonusGems = 0;
    const nextOwned = { ...cur.ownedHeroes };
    while (nextExp >= getExpNeeded(nextLevel)) {
      nextExp -= getExpNeeded(nextLevel);
      nextLevel += 1;
      bonusGems += 50;
      for (const key of Object.keys(nextOwned)) {
        const curH = nextOwned[key];
        nextOwned[key] = {
          ...curH,
          level: Math.min(curH.levelCap, Math.max(curH.level, nextLevel)),
        };
      }
    }

    const updated = incrementQuestMetrics(
      {
        ...cur,
        gold: cur.gold + goldReward,
        gems: cur.gems + bonusGems,
        level: nextLevel,
        exp: nextExp,
        ownedHeroes: nextOwned,
        gokuEvoStones: (cur.gokuEvoStones ?? 0) + stonesReward,
        dungeonClearsCount: (cur.dungeonClearsCount ?? 0) + 1,
        evoKeys: nextKeys,
        lastEvoKeyTimestamp: nextKeyTs,
      },
      { wavesCleared: 1 }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();

    setSweepSummary({
      kind: 'lightEvo',
      titleThai: 'กวาดล้างดันอีโวธาตุแสงสำเร็จ!',
      subtitleThai: `ใช้กุญแจดันเจี้ยน 1 ดอก · คงเหลือ ${nextKeys}/${EVO_KEY_MAX}`,
      gold: goldReward,
      exp: expReward,
      enhanceStones: 0,
      gokuEvoStones: stonesReward,
      keysLeft: nextKeys,
    });
    return true;
  };

  const handleSweepGearDungeon = (tier: number): boolean => {
    const safeTier = Math.max(1, Math.min(4, Math.floor(tier) || 1));
    const tierDef = getGearDungeonTierDef(safeTier);
    const nowMs = Date.now();
    const cur = syncEvoKeyRegen(profileRef.current, nowMs);
    if (!(cur.clearedGearDungeonTiers ?? []).includes(safeTier)) {
      showToast(`ต้องผ่าน ${tierDef.titleThai} อย่างน้อย 1 ครั้งก่อนจึงจะกวาดล้างได้`);
      return false;
    }
    if (cur.evoKeys <= 0) {
      showToast('กุญแจดันเจี้ยนไม่พอ (0/10) — ซื้อเพิ่ม 150 เพชร หรือรอรีเจนทุก 2 ชั่วโมง');
      return false;
    }

    const wasFullKeys = cur.evoKeys >= EVO_KEY_MAX;
    const nextKeys = Math.max(0, cur.evoKeys - 1);
    const nextKeyTs =
      nextKeys >= EVO_KEY_MAX
        ? null
        : wasFullKeys
          ? nowMs
          : (cur.lastEvoKeyTimestamp ?? nowMs);

    const droppedTplIds = rollGearDungeonDrops(safeTier);
    const newGearItems = droppedTplIds.map((tplId, idx) => {
      const uid = `gds-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      return {
        uid,
        instanceId: uid,
        templateId: tplId,
        level: 0,
        limitBroken: false,
        equippedHeroId: null,
      };
    });

    let nextExp = cur.exp + tierDef.expReward;
    let nextLevel = cur.level;
    let bonusGems = 0;
    const nextOwned = { ...cur.ownedHeroes };
    while (nextExp >= getExpNeeded(nextLevel)) {
      nextExp -= getExpNeeded(nextLevel);
      nextLevel += 1;
      bonusGems += 50;
      for (const key of Object.keys(nextOwned)) {
        const curH = nextOwned[key];
        nextOwned[key] = {
          ...curH,
          level: Math.min(curH.levelCap, Math.max(curH.level, nextLevel)),
        };
      }
    }

    const updated = incrementQuestMetrics(
      {
        ...cur,
        gold: cur.gold + tierDef.goldReward,
        gems: cur.gems + bonusGems,
        level: nextLevel,
        exp: nextExp,
        enhancementStones: (cur.enhancementStones ?? 0) + tierDef.enhanceStonesReward,
        dungeonClearsCount: (cur.dungeonClearsCount ?? 0) + 1,
        ownedHeroes: nextOwned,
        gearInventory: [...cur.gearInventory, ...newGearItems],
        evoKeys: nextKeys,
        lastEvoKeyTimestamp: nextKeyTs,
      },
      { wavesCleared: 1 }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playConfirmChime();

    setSweepSummary({
      kind: 'gearDungeon',
      titleThai: `กวาดล้าง ${tierDef.titleThai} สำเร็จ!`,
      subtitleThai: `ใช้กุญแจดันเจี้ยน 1 ดอก · คงเหลือ ${nextKeys}/${EVO_KEY_MAX}`,
      gold: tierDef.goldReward,
      exp: tierDef.expReward,
      enhanceStones: tierDef.enhanceStonesReward,
      droppedGearTemplateIds: droppedTplIds,
      keysLeft: nextKeys,
      tier: safeTier,
    });
    return true;
  };

  const handleEvolveHero = (
    recipeId: string
  ): { ok: boolean; heroId?: string; isDuplicate?: boolean; message?: string } => {
    const recipe = EVOLUTION_RECIPES[recipeId];
    if (!recipe) {
      return { ok: false, message: 'ไม่พบสูตรวิวัฒนาการนี้' };
    }
    const cur = profileRef.current;
    if (!cur.ownedHeroes[recipe.baseHeroId]) {
      const baseName = HEROES[recipe.baseHeroId]?.nameThai ?? recipe.baseHeroId;
      const msg = `ต้องมีฮีโร่ต้นทาง ${baseName} ก่อนจึงจะวิวัฒนาการได้`;
      showToast(msg);
      return { ok: false, message: msg };
    }
    if (recipe.stonesCost > 0 && (cur.gokuEvoStones ?? 0) < recipe.stonesCost) {
      const msg = `หินอีโวโกคูไม่พอ (ต้องการ ${recipe.stonesCost.toLocaleString()} ชิ้น)`;
      showToast(msg);
      return { ok: false, message: msg };
    }
    const awakeCost = recipe.awakeStonesCost ?? 0;
    if (awakeCost > 0 && (cur.awakeStones ?? 0) < awakeCost) {
      const msg = `Awake Stone ไม่พอ (ต้องการ ${awakeCost.toLocaleString()} ชิ้น · รับฟรีได้จากอีเวนท์ GOKU)`;
      showToast(msg);
      return { ok: false, message: msg };
    }
    const killsReq = recipe.killsRequired ?? 0;
    if (killsReq > 0 && (cur.totalEnemiesKilled ?? 0) < killsReq) {
      const msg = `คิลศัตรูยังไม่ครบ (${(cur.totalEnemiesKilled ?? 0).toLocaleString()} / ${killsReq.toLocaleString()} ตัว)`;
      showToast(msg);
      return { ok: false, message: msg };
    }
    if (cur.gems < recipe.gemsCost) {
      const msg = `เพชรไม่พอ (ต้องการ ${recipe.gemsCost.toLocaleString()} เพชร)`;
      showToast(msg);
      return { ok: false, message: msg };
    }

    const targetDef = HEROES[recipe.targetHeroId];
    if (!targetDef) {
      return { ok: false, message: 'ไม่พบข้อมูลฮีโร่ปลายทาง' };
    }

    const existing = cur.ownedHeroes[recipe.targetHeroId];
    const isDuplicate = Boolean(existing);
    const nextOwned = { ...cur.ownedHeroes };

    if (existing) {
      nextOwned[recipe.targetHeroId] = {
        ...existing,
        shards: (existing.shards ?? 0) + 20,
      };
    } else {
      nextOwned[recipe.targetHeroId] = {
        id: recipe.targetHeroId,
        level: Math.min(20, Math.max(1, cur.level)),
        levelCap: 20,
        stars: 0,
        copies: 0,
        shards: 0,
        traitId: rollInitialRareTrait().id,
        equippedDamageId: null,
        equippedTankId: null,
        equippedAccessoryId: null,
      };
    }

    const updated = incrementQuestMetrics(
      {
        ...cur,
        gems: cur.gems - recipe.gemsCost,
        gokuEvoStones: Math.max(0, (cur.gokuEvoStones ?? 0) - recipe.stonesCost),
        awakeStones: Math.max(0, (cur.awakeStones ?? 0) - awakeCost),
        ownedHeroes: nextOwned,
      },
      { anyUpgrades: 1, heroUpgrades: 1 }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playWaveClear();

    const rarityLabel = targetDef.rarity === 'SECRET' ? 'SECRET' : targetDef.rarity;
    const msg = isDuplicate
      ? `วิวัฒนาการสำเร็จ! ได้รับชิ้นส่วน ${targetDef.nameThai} (${rarityLabel}) +20 ชิ้น!`
      : `วิวัฒนาการสำเร็จ! ปลดล็อกฮีโร่ ${rarityLabel} พิเศษ ${targetDef.nameThai} แล้ว!`;
    showToast(msg);
    return { ok: true, heroId: recipe.targetHeroId, isDuplicate, message: msg };
  };

  const handleSwitchMode = (nextMode: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>) => {
    clearAutoStageTimer();
    setWorldBossResultModal(null);
    if (nextMode === 'Campaign') {
      handleStartStoryStage(
        profile.maxStoryChapter || 1,
        profile.maxStoryStage || 1,
        storyDifficultyRef.current
      );
      return;
    }
    if (nextMode === 'BossRaid') {
      handleStartBossRaid(bossRaidIdRef.current, storyDifficultyRef.current);
      return;
    }
    if (nextMode === 'ElementDungeon') {
      handleStartElementDungeon(elementDungeonElRef.current, storyDifficultyRef.current);
      return;
    }
    if (nextMode === 'LightEvoDungeon') {
      handleStartLightEvoDungeon();
      return;
    }
    if (nextMode === 'GearDungeon') {
      handleStartGearDungeon(gearDungeonTierRef.current || 1);
      return;
    }
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setPveVictoryModal(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setMode(nextMode);
    modeRef.current = nextMode;

    const resumeWave =
      nextMode === 'Endless'
        ? Math.max(1, currentInfiniteWaveRef.current || profileRef.current.currentInfiniteWave || 1)
        : nextMode === 'InfiniteTower'
          ? Math.max(1, profileRef.current.towerFloor || 1)
          : 1;

    setWave(resumeWave);
    waveRef.current = resumeWave;
    triggerWaveBanner(resumeWave);
    worldRef.current = createCombatWorld(
      profileRef.current,
      resumeWave,
      nextMode,
      raidElement,
      'Normal'
    );
    syncSquadHudNow();
    showToast(
      nextMode === 'Endless' && resumeWave > 1
        ? `กลับมาลุยโหมดอินฟินิตต่อที่ Wave ${resumeWave}!`
        : nextMode === 'InfiniteTower' && resumeFloorNote(resumeWave)
          ? `เข้าสู่หอคอยไร้สิ้นสุด ชั้น ${resumeWave}!`
          : `เปลี่ยนโหมดเป็น: ${GAME_MODES[nextMode].nameThai}`
    );
  };

  const resumeFloorNote = (w: number) => w > 1;

  const handleRestartInfiniteFromWave1 = () => {
    clearAutoStageTimer();
    const cur = profileRef.current;
    const updated: PlayerProfile = {
      ...cur,
      currentInfiniteWave: 1,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    setCurrentInfiniteWave(1);
    currentInfiniteWaveRef.current = 1;
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setMode('Endless');
    modeRef.current = 'Endless';
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1);
    worldRef.current = createCombatWorld(updated, 1, 'Endless', raidElement, 'Normal');
    syncSquadHudNow();
    showToast('เริ่มโหมดอินฟินิตใหม่จาก Wave 1 (ด่านที่เคยผ่านแล้วจะได้รับเฉพาะทองและ EXP ไม่รับเพชรซ้ำ)');
  };

  const handleStartElementalRaid = (element: ElementType, targetWave: number) => {
    clearAutoStageTimer();
    const safeWave = Math.max(1, Math.min(200, Math.floor(targetWave)));
    const enrageTier = Math.floor(safeWave / 5);
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setMode('ElementalRaid');
    modeRef.current = 'ElementalRaid';
    setRaidElement(element);
    raidElementRef.current = element;
    setWave(safeWave);
    waveRef.current = safeWave;

    const raidBoss = ELEMENTAL_RAID_BOSSES[element];
    triggerWaveBanner(safeWave, {
      isBoss: true,
      titleOverride: `RAID WAVE ${safeWave}`,
      subtitleOverride: `${raidBoss.bossNameThai}${enrageTier > 0 ? ` · Enrage Lv.${enrageTier}` : ''}`,
    });
    worldRef.current = createCombatWorld(
      profileRef.current,
      safeWave,
      'ElementalRaid',
      element,
      'Normal'
    );
    syncSquadHudNow();
    showToast(`เข้าท้าทาย ${raidBoss.bossNameThai} (Wave ${safeWave})!`);
  };

  const handleStartWorldBoss = async () => {
    clearAutoStageTimer();
    const snap = (await refreshWorldBoss(false)) ?? worldBossSnap;
    const boss = snap?.boss;
    if (!boss || boss.currentHp <= 0) {
      showToast('บอสโลกถูกปราบไปแล้ว! รอบอสเกิดใหม่หรือรับรางวัลปราบบอสโลก');
      setActiveTab('Events');
      return;
    }

    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setGearDungeonVictory(null);
    setStoryOutcomeModal(null);
    setDefeatSummaryModal(null);
    setWorldBossResultModal(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setMode('WorldBoss');
    modeRef.current = 'WorldBoss';
    setActiveTab('Play');

    triggerWaveBanner(1, {
      isBoss: true,
      titleOverride: 'WORLD BOSS RAID',
      subtitleOverride: `${WORLD_BOSS_CONFIG.nameThai} · โจมตีสุดกำลัง 60 วินาที!`,
    });
    worldRef.current = createCombatWorld(
      profileRef.current,
      1,
      'WorldBoss',
      'Dark',
      'Normal',
      storyChapterRef.current,
      storyStageRef.current,
      gearDungeonTierRef.current,
      { currentHp: boss.currentHp, maxHp: boss.maxHp }
    );
    syncSquadHudNow();
    showToast(`เข้าท้าทายบอสโลก ${WORLD_BOSS_CONFIG.nameThai} (60 วินาที)!`);
  };

  const handleWorldBossFinish = async (res: WorldBossFinishPayload) => {
    const cur = profileRef.current;
    const dmg = Math.max(1, Math.round(res.damageDealt));
    const gemsEarned = calculateWorldBossParticipationGems(dmg);
    const activeCycleId = worldBossSnap?.boss.cycleId ?? 'active';
    const prevCycleDmg =
      cur.worldBossLocalCycleId === activeCycleId ? (cur.worldBossLocalDamage ?? 0) : 0;

    const updatedProfile = incrementQuestMetrics(
      {
        ...cur,
        gems: cur.gems + gemsEarned,
        totalDamageDealt: (cur.totalDamageDealt ?? 0) + dmg,
        worldBossLocalCycleId: activeCycleId,
        worldBossLocalDamage: prevCycleDmg + dmg,
      },
      { enemiesKilled: res.bossDefeated ? 1 : 0 }
    );

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updatedProfile;
    setProfile(updatedProfile);
    void saveToCloudNow(updatedProfile, true);

    const playerKey = getEffectivePlayerId();
    const displayName =
      updatedProfile.playerName?.trim() || authSessionRef.current?.username?.trim() || 'ผู้กล้า';
    const avatarHeroId = resolvePlayerAvatarHeroId(updatedProfile);

    // Immediately reflect deducted HP and cumulative damage in React state before awaiting Supabase
    setWorldBossSnap((prev) => {
      if (!prev) return prev;
      const nextHp = Math.max(0, prev.boss.currentHp - dmg);
      const nextRespawn =
        nextHp === 0
          ? prev.boss.respawnAt ??
            new Date(Date.now() + WORLD_BOSS_CONFIG.respawnDurationMs).toISOString()
          : prev.boss.respawnAt;
      const prevPlayerTotal = prev.playerEntry?.totalDamage ?? prevCycleDmg;
      const updatedEntry = {
        userId: playerKey,
        playerName: displayName,
        avatarHeroId,
        totalDamage: prevPlayerTotal + dmg,
        claimedKillReward: prev.playerEntry?.claimedKillReward ?? false,
        updatedAt: new Date().toISOString(),
        isCurrentPlayer: true,
      };
      const mergedBoard = [
        ...prev.leaderboard.filter((e) => e.userId !== playerKey),
        updatedEntry,
      ]
        .sort((a, b) => b.totalDamage - a.totalDamage)
        .slice(0, 20);
      return {
        boss: {
          ...prev.boss,
          currentHp: nextHp,
          respawnAt: nextRespawn,
          cycleId: nextRespawn ?? 'active',
        },
        leaderboard: mergedBoard,
        playerEntry: updatedEntry,
      };
    });

    const nextSnap = await submitWorldBossDamage({
      userId: playerKey,
      playerName: displayName,
      avatarHeroId,
      damageDealt: dmg,
    });
    setWorldBossSnap(nextSnap);

    const updatedCurrentHp = nextSnap.boss.currentHp;
    const bossNowDefeated = res.bossDefeated || updatedCurrentHp <= 0;
    if (bossNowDefeated) {
      soundFX.playVictoryFanfare();
    } else {
      soundFX.playWaveClear();
    }

    setWorldBossResultModal({
      damageDealt: dmg,
      gemsEarned,
      bossDefeated: bossNowDefeated,
      squadWiped: res.squadWiped,
      updatedCurrentHp,
      maxHp: nextSnap.boss.maxHp,
      totalAccumulatedDamage:
        nextSnap.playerEntry?.totalDamage ?? prevCycleDmg + dmg,
    });
  };

  const worldBossFinishRef = useRef(handleWorldBossFinish);
  worldBossFinishRef.current = handleWorldBossFinish;

  const starterActionsRef = useRef({
    startStory: handleStartStoryStage,
    startEvo: handleStartLightEvoDungeon,
    startGear: handleStartGearDungeon,
    startRaid: handleStartElementalRaid,
  });
  starterActionsRef.current = {
    startStory: handleStartStoryStage,
    startEvo: handleStartLightEvoDungeon,
    startGear: handleStartGearDungeon,
    startRaid: handleStartElementalRaid,
  };

  // 1.5-second Auto-Next Stage / Auto-Repeat Stage Victory Countdown Loop
  useEffect(() => {
    clearAutoStageTimer();
    if (activeTab !== 'Play') return;
    const autoNext = Boolean(profile.settings.autoNextStage);
    const autoRepeat = Boolean(profile.settings.autoRepeatStage);
    if (!autoNext && !autoRepeat) return;

    if (storyOutcomeModal && storyOutcomeModal.kind === 'victory') {
      if (autoRepeat) {
        autoStageTimerRef.current = window.setTimeout(() => {
          starterActionsRef.current.startStory(
            storyOutcomeModal.chapter,
            storyOutcomeModal.stage,
            storyOutcomeModal.difficulty
          );
        }, 1500);
      } else if (autoNext && !storyOutcomeModal.isFinalCleared) {
        autoStageTimerRef.current = window.setTimeout(() => {
          starterActionsRef.current.startStory(
            storyOutcomeModal.nextChapter,
            storyOutcomeModal.nextStage,
            storyOutcomeModal.difficulty
          );
        }, 1500);
      }
      return;
    }

    if (evoDungeonVictory && autoRepeat && evoDungeonVictory.keysLeft > 0) {
      autoStageTimerRef.current = window.setTimeout(() => {
        const ok = starterActionsRef.current.startEvo();
        if (!ok) {
          setEvoDungeonVictory(null);
        }
      }, 1500);
      return;
    }

    if (gearDungeonVictory && autoRepeat && gearDungeonVictory.keysLeft > 0) {
      autoStageTimerRef.current = window.setTimeout(() => {
        const ok = starterActionsRef.current.startGear(gearDungeonVictory.tier);
        if (!ok) {
          setGearDungeonVictory(null);
        }
      }, 1500);
      return;
    }

    if (raidVictoryLoot) {
      if (autoRepeat) {
        autoStageTimerRef.current = window.setTimeout(() => {
          starterActionsRef.current.startRaid(raidVictoryLoot.element, raidVictoryLoot.wave);
        }, 1500);
      } else if (autoNext) {
        autoStageTimerRef.current = window.setTimeout(() => {
          starterActionsRef.current.startRaid(
            raidVictoryLoot.element,
            raidVictoryLoot.wave + 1
          );
        }, 1500);
      }
    }
  }, [
    activeTab,
    storyOutcomeModal,
    evoDungeonVictory,
    gearDungeonVictory,
    raidVictoryLoot,
    profile.settings.autoNextStage,
    profile.settings.autoRepeatStage,
    clearAutoStageTimer,
  ]);

  const handleClaimQuest = (category: QuestCategory, questId: string) => {
    const res = claimQuestById(profileRef.current, category, questId);
    if (!res) return;

    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.updated;
    setProfile(res.updated);
    void saveToCloudNow(res.updated, true);

    const rewardParts: string[] = [];
    if (res.gemsGained) rewardParts.push(`+${res.gemsGained.toLocaleString()} เพชร`);
    if (res.goldGained) rewardParts.push(`+${res.goldGained.toLocaleString()} ทอง`);
    showToast(`รับรางวัล ${res.summaryLabel} สำเร็จ! ${rewardParts.join(' · ')}`);
  };

  const handleClaimAllQuests = () => {
    const res = claimAllReadyQuests(profileRef.current);
    if (res.claimedCount <= 0) {
      showToast('ยังไม่มีภารกิจที่พร้อมรับรางวัลในขณะนี้');
      return;
    }

    skipNextCloudDebounceRef.current = true;
    profileRef.current = res.updated;
    setProfile(res.updated);
    void saveToCloudNow(res.updated, true);

    const rewardParts: string[] = [];
    if (res.gemsGained) rewardParts.push(`+${res.gemsGained.toLocaleString()} เพชร`);
    if (res.goldGained) rewardParts.push(`+${res.goldGained.toLocaleString()} ทอง`);
    showToast(`รับรางวัลทั้งหมด (${res.claimedCount} รายการ) สำเร็จ! ${rewardParts.join(' · ')}`);
  };

  const handleRedeemCode = (rawCode: string): RedeemCodeResult => {
    const normalized = rawCode.trim().toLowerCase();
    if (!normalized) {
      return { ok: false, message: 'รหัสไม่ถูกต้อง' };
    }
    const cur = profileRef.current;
    if (cur.redeemedCodes.includes(normalized)) {
      return { ok: false, message: 'คุณใช้รหัสนี้ไปแล้ว' };
    }

    if (normalized === 'admin') {
      const nextOwned: Record<string, OwnedHeroData> = { ...cur.ownedHeroes };
      let newlyUnlockedCount = 0;
      let duplicateShardsCount = 0;

      for (const hero of HERO_LIST) {
        // Strictly exclude GOKU (UI) from all redeem codes (Evolution-only SECRET hero)
        if (hero.id === 'GokuUI') continue;
        const existing = nextOwned[hero.id];
        if (existing) {
          duplicateShardsCount += 1;
          nextOwned[hero.id] = {
            ...existing,
            shards: (existing.shards ?? 0) + 20,
          };
        } else {
          newlyUnlockedCount += 1;
          nextOwned[hero.id] = {
            id: hero.id,
            level: 1,
            levelCap: 20,
            stars: 0,
            copies: 0,
            shards: 0,
            traitId: rollInitialRareTrait().id,
            equippedDamageId: null,
            equippedTankId: null,
            equippedAccessoryId: null,
          };
        }
      }

      const updated: PlayerProfile = {
        ...cur,
        ownedHeroes: nextOwned,
        redeemedCodes: [...cur.redeemedCodes, 'admin'],
      };
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      soundFX.playWaveClear();

      const summary = `ปลดล็อกฮีโร่ทั้งหมดในเกมสำเร็จ! (เพิ่มฮีโร่ใหม่ ${newlyUnlockedCount} ตัว${duplicateShardsCount > 0 ? ` · ฮีโร่ที่มีอยู่แล้ว ${duplicateShardsCount} ตัว รับ +20 ชิ้นส่วน` : ''})`;
      showToast('ปลดล็อกฮีโร่ทั้งหมดในเกมสำเร็จ!');
      return {
        ok: true,
        message: summary,
        unlockedAllHeroes: true,
        newlyUnlockedCount,
      };
    }

    const def = REDEEM_CODES[normalized];
    if (!def) {
      return { ok: false, message: 'รหัสไม่ถูกต้อง' };
    }

    if (def.unlockHeroId && HEROES[def.unlockHeroId]) {
      const targetHero = HEROES[def.unlockHeroId];
      const existing = cur.ownedHeroes[def.unlockHeroId];
      const isDuplicate = Boolean(existing);
      const nextOwned = { ...cur.ownedHeroes };

      if (existing) {
        nextOwned[def.unlockHeroId] = {
          ...existing,
          shards: (existing.shards ?? 0) + 20,
        };
      } else {
        nextOwned[def.unlockHeroId] = {
          id: def.unlockHeroId,
          level: Math.min(20, Math.max(1, cur.level)),
          levelCap: 20,
          stars: 0,
          copies: 0,
          shards: 0,
          traitId: rollInitialRareTrait().id,
          equippedDamageId: null,
          equippedTankId: null,
          equippedAccessoryId: null,
        };
      }

      const updated: PlayerProfile = {
        ...cur,
        gems: cur.gems + def.gems,
        gold: cur.gold + def.gold,
        ownedHeroes: nextOwned,
        redeemedCodes: [...cur.redeemedCodes, normalized],
      };
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      soundFX.playWaveClear();

      const summary = isDuplicate
        ? `แลกรหัสสำเร็จ! ได้รับชิ้นส่วน ${targetHero.nameThai} (${targetHero.rarity}) +20 ชิ้น!`
        : `แลกรหัสสำเร็จ! ปลดล็อกฮีโร่พิเศษ ${targetHero.nameThai} (${targetHero.rarity}) เข้าทีมแล้ว!`;
      showToast(summary);
      return {
        ok: true,
        message: summary,
        unlockedHeroId: def.unlockHeroId,
        isDuplicate,
      };
    }

    if (def.evoKeys && def.evoKeys > 0) {
      const nextKeys = Math.min(999, Math.max(0, cur.evoKeys) + def.evoKeys);
      const updated: PlayerProfile = {
        ...cur,
        gems: cur.gems + def.gems,
        gold: cur.gold + def.gold,
        evoKeys: nextKeys,
        lastEvoKeyTimestamp: nextKeys >= EVO_KEY_MAX ? null : cur.lastEvoKeyTimestamp,
        redeemedCodes: [...cur.redeemedCodes, normalized],
      };
      skipNextCloudDebounceRef.current = true;
      profileRef.current = updated;
      setProfile(updated);
      void saveToCloudNow(updated, true);
      soundFX.playWaveClear();

      const summary = `แลกโค้ดสำเร็จ! ได้รับ กุญแจดันเจี้ยน ×${def.evoKeys}`;
      showToast(summary);
      return { ok: true, message: summary };
    }

    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + def.gems,
      gold: cur.gold + def.gold,
      redeemedCodes: [...cur.redeemedCodes, normalized],
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    const summary = `แลกรับของรางวัลสำเร็จ! (+${def.gems.toLocaleString()} เพชร · +${def.gold.toLocaleString()} ทอง)`;
    showToast(summary);
    return { ok: true, message: summary };
  };

  const handleClaimCollectionHero = (heroId: string): number => {
    const cur = profileRef.current;
    const hero = HEROES[heroId];
    if (!hero || !cur.ownedHeroes[heroId]) return 0;
    const claimed = cur.claimedCollectionIds ?? [];
    if (claimed.includes(heroId)) return 0;

    const rewardGems = COLLECTION_REWARD_GEMS[hero.rarity];
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + rewardGems,
      claimedCollectionIds: [...claimed, heroId],
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playWaveClear();
    showToast(`รับรางวัลคอลเล็กชัน ${hero.nameThai} สำเร็จ! +${rewardGems.toLocaleString()} เพชร`);
    return rewardGems;
  };

  const handleClaimAllCollection = (): { count: number; totalGems: number } => {
    const cur = profileRef.current;
    const unclaimedIds = getUnclaimedCollectionHeroIds(cur);
    if (unclaimedIds.length === 0) return { count: 0, totalGems: 0 };

    const totalGems = unclaimedIds.reduce((sum, id) => {
      const h = HEROES[id];
      return sum + (h ? COLLECTION_REWARD_GEMS[h.rarity] : 0);
    }, 0);
    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + totalGems,
      claimedCollectionIds: [...(cur.claimedCollectionIds ?? []), ...unclaimedIds],
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);
    soundFX.playWaveClear();
    showToast(
      `รับเพชรคอลเล็กชันทั้งหมด ${unclaimedIds.length} ตัวสำเร็จ! +${totalGems.toLocaleString()} เพชร`
    );
    return { count: unclaimedIds.length, totalGems };
  };

  const handleClaimLoginDay = (): LoginClaimResult | null => {
    const cur = profileRef.current;
    if (!canClaimDailyLogin(cur)) return null;

    const nextDay = cur.loginDayCount + 1;
    const reward = SEVEN_DAY_LOGIN_REWARDS[nextDay - 1];
    if (!reward) return null;

    const todayKey = getLocalDateKey();
    let updated: PlayerProfile = {
      ...cur,
      loginDayCount: nextDay,
      lastLoginClaimDate: todayKey,
    };
    let ssrHeroId: string | undefined;
    let isDuplicate = false;
    let rewardText = reward.labelThai;

    if (reward.type === 'gems') {
      updated = { ...updated, gems: cur.gems + reward.amount };
      showToast(`เช็คอินวันที่ ${nextDay} สำเร็จ! +${reward.amount.toLocaleString()} เพชร`);
    } else if (reward.type === 'gold') {
      updated = { ...updated, gold: cur.gold + reward.amount };
      showToast(`เช็คอินวันที่ ${nextDay} สำเร็จ! +${reward.amount.toLocaleString()} ทอง`);
    } else if (reward.type === 'ssr_hero') {
      const ssrPool = HERO_LIST.filter((h) => h.rarity === 'SSR');
      const unownedSSR = ssrPool.filter((h) => !cur.ownedHeroes[h.id]);
      const pickPool = unownedSSR.length > 0 ? unownedSSR : ssrPool;
      const picked = pickPool[Math.floor(Math.random() * pickPool.length)] ?? ssrPool[0];
      if (picked) {
        ssrHeroId = picked.id;
        const existing = cur.ownedHeroes[picked.id];
        const nextOwned = { ...cur.ownedHeroes };
        if (existing) {
          isDuplicate = true;
          nextOwned[picked.id] = {
            ...existing,
            shards: (existing.shards ?? 0) + HERO_DUPLICATE_SHARDS,
          };
        } else {
          nextOwned[picked.id] = {
            id: picked.id,
            level: 1,
            levelCap: 20,
            stars: 0,
            copies: 0,
            shards: 0,
            traitId: rollInitialRareTrait().id,
            equippedDamageId: null,
            equippedTankId: null,
            equippedAccessoryId: null,
          };
        }
        updated = { ...updated, ownedHeroes: nextOwned };
        rewardText = `${picked.nameThai} (SSR)`;
        showToast(`เช็คอินวันที่ 7 สำเร็จ! ได้รับฮีโร่ SSR ฟรี: ${picked.nameThai}!`);
      }
    }

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    return {
      day: nextDay,
      rewardText,
      ssrHeroId,
      isDuplicate,
    };
  };

  const handleClaimEventLelouch = (): { ok: boolean; isDuplicate: boolean } => {
    const cur = profileRef.current;
    if (cur.eventLelouchClaimed) {
      return { ok: false, isDuplicate: false };
    }

    const existing = cur.ownedHeroes.LelouchViBritannia;
    const isDuplicate = Boolean(existing);
    const nextOwned = { ...cur.ownedHeroes };

    if (existing) {
      nextOwned.LelouchViBritannia = {
        ...existing,
        shards: (existing.shards ?? 0) + 20,
      };
    } else {
      nextOwned.LelouchViBritannia = {
        id: 'LelouchViBritannia',
        level: 1,
        levelCap: 20,
        stars: 0,
        copies: 0,
        shards: 0,
        traitId: rollInitialRareTrait().id,
        equippedDamageId: null,
        equippedTankId: null,
        equippedAccessoryId: null,
      };
    }

    const updated: PlayerProfile = {
      ...cur,
      eventLelouchClaimed: true,
      ownedHeroes: nextOwned,
    };

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    showToast(
      isDuplicate
        ? 'รับรางวัลอีเว้นท์สำเร็จ! ได้รับชิ้นส่วน ลูลูช วิทาเนีย (SECRET) +20 ชิ้น!'
        : 'รับฟรีสำเร็จ! ลูลูช วิทาเนีย (SECRET) เข้าร่วมทีมของคุณแล้ว!'
    );
    return { ok: true, isDuplicate };
  };

  const handleClaimEventGokuAwake = (): { ok: boolean; message?: string } => {
    const cur = profileRef.current;
    if (cur.eventGokuAwakeClaimed) {
      return { ok: false, message: 'คุณรับรางวัลอีเวนท์ GOKU ไปแล้ว' };
    }
    if (!cur.ownedHeroes.GokuGod) {
      const msg = 'ต้องปลดล็อก โกคู (God) ก่อนจึงจะรับ Awake Stone ได้';
      showToast(msg);
      return { ok: false, message: msg };
    }

    const updated: PlayerProfile = {
      ...cur,
      awakeStones: (cur.awakeStones ?? 0) + 1,
      eventGokuAwakeClaimed: true,
    };

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    const msg = 'รับรางวัลอีเวนท์ GOKU สำเร็จ! ได้รับ Awake Stone ×1!';
    showToast(msg);
    return { ok: true, message: msg };
  };

  const handleClaimLimitedLoginDay = (): LimitedLoginClaimResult | null => {
    const cur = profileRef.current;
    if (!canClaimLimitedLoginEvent(cur)) {
      showToast(
        (cur.loginEventDay ?? 0) >= LIMITED_TICKET_LOGIN_REWARDS.length
          ? 'คุณรับตั๋วอัญเชิญลิมิเต็ดครบทั้ง 7 วัน (10 ใบ) แล้ว!'
          : 'คุณรับตั๋วอัญเชิญลิมิเต็ดของวันนี้ไปแล้ว กลับมาใหม่พรุ่งนี้!'
      );
      return null;
    }

    const nextDay = (cur.loginEventDay ?? 0) + 1;
    const reward = LIMITED_TICKET_LOGIN_REWARDS[nextDay - 1];
    if (!reward) return null;

    const todayKey = getLocalDateKey();
    const totalTicketsNow = (cur.limitedTickets ?? 0) + reward.tickets;
    const updated: PlayerProfile = {
      ...cur,
      limitedTickets: totalTicketsNow,
      loginEventDay: nextDay,
      lastLoginEventClaimDate: todayKey,
    };

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    soundFX.playWaveClear();
    showToast(`รับตั๋วอัญเชิญลิมิเต็ด วันที่ ${nextDay} สำเร็จ! (+${reward.tickets} ใบ)`);
    return {
      day: nextDay,
      tickets: reward.tickets,
      totalTicketsNow,
      isGrandDay: Boolean(reward.highlight),
    };
  };

  const handleClaimWorldBossKillReward = async (): Promise<{ ok: boolean; message?: string }> => {
    const snap = worldBossSnap ?? (await refreshWorldBoss(false));
    if (!snap || snap.boss.currentHp > 0) {
      const msg = 'บอสโลกยังไม่ถูกปราบ ร่วมมือกันโจมตีให้ HP เหลือ 0 ก่อน!';
      showToast(msg);
      return { ok: false, message: msg };
    }

    const cur = profileRef.current;
    const cycleId = snap.boss.cycleId;
    const alreadyClaimed =
      cur.worldBossClaimedCycleId === cycleId || Boolean(snap.playerEntry?.claimedKillReward);
    if (alreadyClaimed) {
      const msg = 'คุณรับรางวัลปราบบอสโลกรอบนี้ไปแล้ว รอบอสเกิดใหม่ในรอบถัดไป';
      showToast(msg);
      return { ok: false, message: msg };
    }

    const playerDmg = Math.max(
      snap.playerEntry?.totalDamage ?? 0,
      cur.worldBossLocalCycleId === cycleId ? (cur.worldBossLocalDamage ?? 0) : 0
    );
    if (playerDmg <= 0) {
      const msg = 'ต้องเข้าร่วมโจมตีบอสโลกอย่างน้อย 1 ครั้งจึงจะรับรางวัลปราบบอสได้';
      showToast(msg);
      return { ok: false, message: msg };
    }

    const gemsEarned = calculateWorldBossKillChestGems(playerDmg);
    const rolledHero = rollWorldBossKillChestHero();
    const existing = cur.ownedHeroes[rolledHero.id];
    const nextOwned = { ...cur.ownedHeroes };
    let isNew = false;
    let shardsGained = 0;

    if (!existing) {
      isNew = true;
      const rolledTrait = rollInitialRareTrait();
      nextOwned[rolledHero.id] = {
        id: rolledHero.id,
        level: Math.min(20, Math.max(1, cur.level)),
        levelCap: 20,
        stars: 0,
        copies: 0,
        shards: 0,
        traitId: rolledTrait.id,
        equippedDamageId: null,
        equippedTankId: null,
        equippedAccessoryId: null,
      };
    } else {
      shardsGained = HERO_DUPLICATE_SHARDS;
      nextOwned[rolledHero.id] = {
        ...existing,
        shards: (existing.shards ?? 0) + shardsGained,
      };
    }

    const updated: PlayerProfile = {
      ...cur,
      gems: cur.gems + gemsEarned,
      ownedHeroes: nextOwned,
      worldBossClaimedCycleId: cycleId,
    };

    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);
    void saveToCloudNow(updated, true);

    await markWorldBossRewardClaimed(getEffectivePlayerId());
    void refreshWorldBoss(true);

    soundFX.playVictoryFanfare();
    setWorldBossKillChestModal({
      gemsEarned,
      heroId: rolledHero.id,
      isNew,
      shardsGained,
    });
    showToast(
      `รับรางวัลปราบบอสโลกสำเร็จ! +${gemsEarned.toLocaleString()} เพชร และ ${rolledHero.nameThai} (${rolledHero.rarity})!`
    );
    return { ok: true };
  };

  const handleResetSave = () => {
    const fresh = createStarterProfile();
    skipNextCloudDebounceRef.current = true;
    profileRef.current = fresh;
    setProfile(fresh);
    setCurrentInfiniteWave(1);
    currentInfiniteWaveRef.current = 1;
    void saveToCloudNow(fresh, true);
    setRaidVictoryLoot(null);
    setEvoDungeonVictory(null);
    setBossWarning(null);
    setMode('Campaign');
    modeRef.current = 'Campaign';
    setStoryChapter(1);
    storyChapterRef.current = 1;
    setStoryStage(1);
    storyStageRef.current = 1;
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1, {
      isBoss: false,
      titleOverride: 'ด่าน 1-1',
      subtitleOverride: getStoryChapter(1).titleThai,
    });
    worldRef.current = createCombatWorld(fresh, 1, 'Campaign', 'Fire', 'Normal', 1, 1);
    syncSquadHudNow();
    setActiveTab('Play');
    setBottomSkillDockOpen(true);
    setFirstBattleTutorialOpen(false);
    setTutorialStep(0);
    openingStoryPendingTutorialRef.current = true;
    setOpeningStoryOpen(true);
    showToast('รีเซ็ตเซฟเรียบร้อย! เริ่มใหม่จากด่าน 1-1 · Lv.1 · 100 เพชร · 100 ทอง');
  };

  const handleAuthSuccess = (
    nextSession: CloudPlayerSession,
    loadedProfile: PlayerProfile | null,
    authMode: 'login' | 'register'
  ) => {
    setAuthSession(nextSession);
    authSessionRef.current = nextSession;
    setLastCloudSyncAt(Date.now());

    if (loadedProfile) {
      skipNextCloudDebounceRef.current = true;
      setProfile(loadedProfile);
      profileRef.current = loadedProfile;
      const loadedInf = Math.max(1, loadedProfile.currentInfiniteWave || 1);
      setCurrentInfiniteWave(loadedInf);
      currentInfiniteWaveRef.current = loadedInf;
      if (authMode === 'register') {
        setRaidVictoryLoot(null);
        setBossWarning(null);
        setMode('Campaign');
        modeRef.current = 'Campaign';
        setStoryChapter(1);
        storyChapterRef.current = 1;
        setStoryStage(1);
        storyStageRef.current = 1;
        setWave(1);
        waveRef.current = 1;
        worldRef.current = createCombatWorld(loadedProfile, 1, 'Campaign', 'Fire', 'Normal', 1, 1);
        syncSquadHudNow();
        setActiveTab('Play');
        setBottomSkillDockOpen(true);
        setFirstBattleTutorialOpen(false);
        setTutorialStep(0);
        openingStoryPendingTutorialRef.current = true;
        setOpeningStoryOpen(true);
        showToast(`สมัครบัญชี ${nextSession.username} สำเร็จ! เริ่มต้นด่าน 1-1 แล้ว`);
      } else {
        const ch = loadedProfile.maxStoryChapter || 1;
        const st = loadedProfile.maxStoryStage || 1;
        setStoryChapter(ch);
        storyChapterRef.current = ch;
        setStoryStage(st);
        storyStageRef.current = st;
        if (modeRef.current === 'Endless') {
          setWave(loadedInf);
          waveRef.current = loadedInf;
          worldRef.current = createCombatWorld(loadedProfile, loadedInf, 'Endless', raidElement, 'Normal');
          syncSquadHudNow();
        } else {
          rebuildSquadInArena(loadedProfile);
        }
        const shouldLaunch1_1Intro =
          modeRef.current === 'Campaign' && ch === 1 && st === 1;
        openingStoryPendingTutorialRef.current = shouldLaunch1_1Intro;
        setFirstBattleTutorialOpen(false);
        setTutorialStep(0);
        setOpeningStoryOpen(shouldLaunch1_1Intro);
        showToast(`เข้าสู่ระบบ ${nextSession.username} สำเร็จ! โหลดเซฟจากคลาวด์แล้ว`);
        const nowLogin = Date.now();
        const awaySec = Math.floor(
          (nowLogin - (loadedProfile.lastAfkClaimTimestamp || nowLogin)) / 1000
        );
        const closedSec = Math.floor(
          (nowLogin - (loadedProfile.lastSavedTimestamp || nowLogin)) / 1000
        );
        if (awaySec >= AFK_OFFLINE_POPUP_MIN_SECONDS || closedSec >= AFK_OFFLINE_POPUP_MIN_SECONDS) {
          welcomeAfkShownRef.current = true;
          setAfkNowMs(nowLogin);
          setActiveTab('AFK');
        }
      }
    } else if (authMode === 'register') {
      showToast(`สมัครบัญชี ${nextSession.username} สำเร็จ! บันทึกเซฟขึ้นคลาวด์แล้ว`);
    } else {
      showToast(`เข้าสู่ระบบ ${nextSession.username} สำเร็จ! ซิงค์เซฟปัจจุบันขึ้นคลาวด์แล้ว`);
    }
    if (loadedProfile) {
      void syncLeaderboardRecord(loadedProfile, nextSession);
    } else {
      void syncLeaderboardRecord(profileRef.current, nextSession);
    }
  };

  const handleUpdatePlayerName = async (
    rawName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanName = rawName.trim();
    if (cleanName.length < 2 || cleanName.length > 20) {
      return { ok: false, error: 'ชื่อผู้เล่นต้องมีความยาว 2–20 ตัวอักษร' };
    }
    const cur = profileRef.current;
    const updated: PlayerProfile = {
      ...cur,
      playerName: cleanName,
    };
    skipNextCloudDebounceRef.current = true;
    profileRef.current = updated;
    setProfile(updated);

    const activeSession = authSessionRef.current;
    if (activeSession) {
      const nextSess: CloudPlayerSession = { ...activeSession, username: cleanName };
      setAuthSession(nextSess);
      authSessionRef.current = nextSess;
      if (isSupabaseConfigured) {
        await CloudSaveService.saveNow(nextSess, updated);
        await syncLeaderboardRecord(updated, nextSess);
        await refreshLeaderboard();
      }
    }
    showToast(`เปลี่ยนชื่อผู้เล่นเป็น "${cleanName}" สำเร็จ!`);
    return { ok: true };
  };

  const handleTriggerGoogleLogin = async () => {
    if (!isSupabaseConfigured) {
      setAuthModalOpen(true);
      return;
    }
    const res = await signInWithGoogleOAuth();
    if (!res.ok) {
      setAuthModalOpen(true);
    }
  };

  const handleLogout = async () => {
    if (authSessionRef.current && isSupabaseConfigured) {
      await CloudSaveService.saveNow(authSessionRef.current, profileRef.current);
    }
    CloudSaveService.markSignedOut();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthSession(null);
    authSessionRef.current = null;
    if (onReturnToTitle) {
      onReturnToTitle();
      return;
    }
    const fresh = createStarterProfile();
    profileRef.current = fresh;
    setProfile(fresh);
    worldRef.current = createCombatWorld(fresh, 1, 'Campaign', 'Fire', 'Normal', 1, 1);
    syncSquadHudNow();
    showToast('ออกจากระบบคลาวด์แล้ว');
  };

  const handleManualCloudSync = async () => {
    await saveToCloudNow(profileRef.current, false);
  };

  const isRaidMode = mode === 'ElementalRaid';
  const isStoryMode = mode === 'Campaign';
  const isEvoDungeonMode = mode === 'LightEvoDungeon';
  const isGearDungeonMode = mode === 'GearDungeon';
  const activeStoryChapterDef = getStoryChapter(storyChapter);
  const activeGearDungeonTierDef = getGearDungeonTierDef(gearDungeonTier);
  const isBossWave =
    isRaidMode ||
    (isEvoDungeonMode
      ? wave >= EVO_DUNGEON_WAVES
      : isGearDungeonMode
        ? wave >= GEAR_DUNGEON_WAVES
        : isStoryMode
          ? storyStage === STORY_STAGES_PER_CHAPTER
          : wave % 5 === 0);
  const activeBossElement: ElementType | null = isRaidMode
    ? raidElement
    : isEvoDungeonMode
      ? 'Light'
      : isGearDungeonMode
        ? activeGearDungeonTierDef.bossElement
        : isStoryMode
          ? activeStoryChapterDef.element
          : bossHud?.element ??
            (isBossWave
              ? worldRef.current?.enemies.find((e) => e.isBoss)?.element ??
                BOSS_TEMPLATES[Math.max(0, Math.floor(wave / 5) - 1) % BOSS_TEMPLATES.length]?.element ??
                'Dark'
              : null);
  const stageBg = resolveStageBackground({
    mode,
    isBossWave,
    bossElement: activeBossElement,
    storyChapter,
  });
  const bossIn = isBossWave
    ? 0
    : isEvoDungeonMode
      ? Math.max(0, EVO_DUNGEON_WAVES - wave)
      : isStoryMode
        ? Math.max(0, STORY_STAGES_PER_CHAPTER - storyStage)
        : 5 - (wave % 5);
  const expNeeded = getExpNeeded(profile.level);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, expNeeded)) * 100));
  const summonBadge = Math.floor(profile.gems / SUMMON_COST_SINGLE);
  const unequippedGearBadge = profile.gearInventory.filter(
    (g) => getGearOwnerHeroId(g, profile.ownedHeroes) === null
  ).length;
  const raidEnrageTier = Math.floor(wave / 5);
  const nowForBadges = dateKeyTick ? new Date() : new Date();
  const claimableQuestCount = getClaimableQuestCount(profile, nowForBadges);
  const canClaimLoginToday = canClaimDailyLogin(profile, nowForBadges);
  const teamSynergy = computeTeamSynergies(profile.equippedSquad);
  const afkHudPreview = computeAfkAccumulatedPreview(profile, afkNowMs);
  const hasAfkChestBadge = afkHudPreview.elapsedSeconds >= AFK_HUD_BADGE_MIN_SECONDS;
  const afkChestShortLabel = formatAfkDurationShortThai(afkHudPreview.elapsedSeconds);

  const handleToggleFullscreenLandscape = async () => {
    soundFX.playUiClick();
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (!activeFs) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
        const orient = screen.orientation as
          | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
          | undefined;
        if (orient && typeof orient.lock === 'function') {
          try {
            await orient.lock('landscape');
          } catch {
            // Desktop browsers or iOS Safari may disallow programmatic orientation lock
          }
        }
        showToast('เปิดโหมดเต็มจอแนวนอนแล้ว');
      } else {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        const orient = screen.orientation as
          | (ScreenOrientation & { unlock?: () => void })
          | undefined;
        if (orient && typeof orient.unlock === 'function') {
          try {
            orient.unlock();
          } catch {
            // Ignore unlock errors
          }
        }
        showToast('ออกจากโหมดเต็มจอแล้ว');
      }
    } catch {
      showToast('ไม่สามารถเปิดเต็มจออัตโนมัติได้ กรุณาหมุนเครื่องเป็นแนวนอน');
    }
  };

  const sidebarItems: { key: GameTab; label: string; iconUrl: string; badge?: number }[] = [
    { key: 'Play', label: L('เล่น', 'Battle'), iconUrl: UI_ICON_URLS.battle },
    { key: 'Heroes', label: L('ฮีโร่', 'Heroes'), iconUrl: UI_ICON_URLS.heroes },
    {
      key: 'Bag',
      label: L('กระเป๋า', 'Bag'),
      iconUrl: UI_ICON_URLS.bag,
      badge: unequippedGearBadge,
    },
    ...(isLandscape
      ? []
      : [{ key: 'Summon' as GameTab, label: L('อัญเชิญ', 'Summon'), iconUrl: UI_ICON_URLS.summon, badge: summonBadge }]),
    { key: 'Modes', label: L('โหมดด่าน', 'Modes'), iconUrl: UI_ICON_URLS.stage },
  ];

  const renderSquadCard = (slot: number, compactLandscapeCard: boolean) => {
    const heroId = profile.equippedSquad[slot];
    const owned = heroId ? profile.ownedHeroes[heroId] : null;
    const def = heroId ? HEROES[heroId] : null;
    const liveUnit = squadHud.find((h) => h.slotIndex === slot);

    if (!owned || !def || !liveUnit) {
      return (
        <button
          key={slot}
          type="button"
          onClick={() => {
            soundFX.playModalOpen();
            setActiveTab('Heroes');
          }}
          className={`ui-spring-btn flex min-h-0 items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-900/45 text-xs text-slate-400 backdrop-blur-sm transition-colors hover:border-amber-400/50 hover:bg-slate-900/75 hover:text-amber-100 ${
            compactLandscapeCard ? 'h-full px-2 py-1 text-[11px]' : 'p-3'
          }`}
        >
          + เพิ่มฮีโร่ช่องที่ {slot + 1}
        </button>
      );
    }

    const hpPct = Math.max(0, Math.min(100, (liveUnit.hp / Math.max(1, liveUnit.maxHP)) * 100));
    const enPct = Math.max(0, Math.min(100, liveUnit.energy));
    const ultReady = enPct >= 100 && liveUnit.hp > 0;
    const isSecret = def.rarity === 'SECRET';
    const isUR = def.rarity === 'UR' || isSecret;
    const rInfo = RARITY_INFO[def.rarity];
    const elem = ELEMENT_INFO[def.element];
    const starCount = Math.max(0, Math.min(MAX_HERO_STARS, owned.stars ?? 0));

    if (compactLandscapeCard) {
      return (
        <button
          key={slot}
          type="button"
          onClick={() => {
            if (ultReady) {
              soundFX.playConfirmChime();
              castUltimate(slot);
            }
          }}
          className={`ui-spring-btn min-h-0 h-full w-full overflow-hidden rounded-xl border text-left backdrop-blur-md transition-all ${
            ultReady
              ? isSecret
                ? 'cursor-pointer border-rose-500 bg-gradient-to-br from-rose-950/95 via-purple-950/90 to-slate-950/95 shadow-[0_0_20px_rgba(244,63,94,0.52)]'
                : isUR
                  ? 'cursor-pointer border-amber-300/80 bg-gradient-to-br from-purple-950/90 via-slate-900/90 to-slate-950/95 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                  : 'cursor-pointer border-amber-400/70 bg-gradient-to-br from-slate-900/90 to-slate-950/95 shadow-[0_0_14px_rgba(251,191,36,0.22)]'
              : isSecret
                ? 'cursor-default border-rose-500/55 bg-gradient-to-br from-rose-950/50 via-purple-950/45 to-slate-950/85 shadow-[inset_0_1px_0_rgba(253,164,175,0.22)]'
                : 'cursor-default border-white/10 bg-slate-900/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          }`}
        >
          <div className="relative flex h-full w-full items-center gap-1.5 overflow-hidden px-1.5 pr-2 py-1">
            <div className="shrink-0">
              <HeroPortraitFrame
                heroId={def.id}
                size={isShortLandscape ? 30 : 36}
                facing="right"
                frameCol={SPRITE_COL.IDLE}
                showRarityTag={false}
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 overflow-hidden">
              {/* Row 1: Rarity + Non-clipping Hero Name + Guaranteed-Visible Level */}
              <div className="flex min-w-0 items-center justify-between gap-1">
                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
                  <RarityBadge rarity={def.rarity} compact />
                  <span
                    className={`min-w-0 flex-1 truncate font-display text-[11px] font-bold leading-tight ${rInfo.textClass}`}
                    title={def.nameThai}
                  >
                    {def.nameThai}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-200 tabular-nums whitespace-nowrap">
                  Lv.{owned.level}
                </span>
              </div>

              {/* Row 2: Pixel-Art Element + Role Icons + Trait + Glowing Golden Stars */}
              <div className="flex min-w-0 items-center justify-between gap-1 text-[9px] leading-none text-slate-400">
                <span className="flex min-w-0 flex-1 items-center gap-1 truncate">
                  <GlowingElementOrb element={def.element} size={12} />
                  <RoleEmblem role={def.role} size={12} />
                  {!isShortLandscape && owned.traitId && TRAITS[owned.traitId] ? (
                    <span className="truncate">{TRAITS[owned.traitId].nameThai}</span>
                  ) : null}
                </span>
                <span
                  className={`shrink-0 font-mono text-[10px] leading-none tracking-tighter whitespace-nowrap ${
                    starCount > 0 ? 'star-glow-gold' : 'text-slate-600'
                  }`}
                  title={`${starCount}/${MAX_HERO_STARS} ดาว`}
                >
                  {starCount > 0 ? '★'.repeat(starCount) : '☆0'}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950/90">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {ultReady ? (
                <div
                  className={`flex h-3.5 items-center justify-center rounded-full border text-[9px] font-bold tracking-wide whitespace-nowrap ${
                    isSecret
                      ? 'border-rose-300/90 bg-gradient-to-r from-rose-700 via-purple-700 to-amber-500 text-amber-50'
                      : isUR
                        ? 'border-amber-200/80 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500 text-white'
                        : 'border-amber-400/75 bg-gradient-to-r from-amber-700/90 to-amber-500/85 text-amber-50'
                  }`}
                >
                  {isSecret ? 'GEASS พร้อมใช้!' : isUR ? 'ULT พร้อมใช้!' : 'สกิลพร้อม!'}
                </div>
              ) : (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/90">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isSecret
                        ? 'bg-gradient-to-r from-rose-600 via-purple-500 to-amber-400'
                        : isUR
                          ? 'bg-gradient-to-r from-purple-500 to-fuchsia-400'
                          : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                    }`}
                    style={{ width: `${enPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </button>
      );
    }

    // Portrait stacked hero card (luxury dark-glass with glowing golden stars)
    return (
      <button
        key={slot}
        type="button"
        onClick={() => {
          if (ultReady) {
            soundFX.playConfirmChime();
            castUltimate(slot);
          }
        }}
        className={`ui-spring-btn text-left ${ultReady ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div
          className={`ui-chamfer-card h-full w-full ${
            ultReady ? 'shadow-[0_0_20px_rgba(251,191,36,0.32)]' : ''
          }`}
        >
          <div
            className={`ui-chamfer-card-inner relative flex h-full items-center gap-2 p-2 ${
              ultReady && isUR
                ? 'bg-gradient-to-br from-purple-950/90 via-slate-900/95 to-slate-950'
                : ''
            }`}
          >
            <div className="shrink-0">
              <HeroPortraitFrame heroId={def.id} size={46} facing="right" frameCol={SPRITE_COL.IDLE} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center justify-between gap-1">
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <RoleEmblem role={def.role} size={16} />
                  <RarityBadge rarity={def.rarity} compact />
                  <span
                    className={`truncate font-display text-xs font-bold sm:text-sm ${rInfo.textClass}`}
                    title={def.nameThai}
                  >
                    {def.nameThai}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-mono text-[11px] tracking-tighter whitespace-nowrap ${
                    starCount > 0 ? 'star-glow-gold' : 'text-slate-600'
                  }`}
                >
                  {starCount > 0 ? '★'.repeat(starCount) : '☆0'}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-slate-300">
                <span className="flex items-center gap-1 truncate">
                  <GlowingElementOrb element={def.element} size={14} />
                  <span>
                    Lv.{owned.level}/{owned.levelCap}
                    {owned.traitId && TRAITS[owned.traitId] ? ` · ${TRAITS[owned.traitId].nameThai}` : ''}
                  </span>
                </span>
              </div>

              <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-white/10 bg-slate-950">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {ultReady ? (
                <UltimateReadyBar
                  className="mt-1"
                  isUR={isUR}
                  label={isUR ? 'ULTIMATE READY' : rInfo.readyLabelThai}
                />
              ) : (
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isUR ? 'bg-gradient-to-r from-purple-500 to-fuchsia-400' : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                    }`}
                    style={{ width: `${enPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="safe-landscape-pad relative flex h-dvh w-screen flex-col overflow-hidden bg-slate-950 select-none portrait:h-full portrait:w-full">
      {/* ==================== 1. FRAMELESS FLOATING PIXEL TOP HUD (Reserved 48px Safe Area) ==================== */}
      <div
        className="pointer-events-none absolute top-0 right-0 left-0 z-30 flex h-12 flex-nowrap items-center justify-between gap-2 overflow-x-auto no-scrollbar border-none bg-gradient-to-b from-black/70 via-black/30 to-transparent px-2.5 py-1 shadow-none sm:px-3.5"
      >
        {/* Left Cluster: Level + EXP Bar & Wave Counter (100% Frameless Floating Text) */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-3">
          {/* Level & Slim EXP Bar */}
          <div className="flex shrink-0 items-center gap-1.5">
            <Crown
              className={`shrink-0 text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)] ${
                isShortLandscape ? 'h-4 w-4' : 'h-4.5 w-4.5'
              }`}
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="gui-float-text font-pixel-retro text-[11px] font-bold text-amber-200 whitespace-nowrap sm:text-xs">
                  LV.{profile.level}
                </span>
                <span className="gui-float-text hidden font-mono text-[10px] font-bold text-slate-200 tabular-nums whitespace-nowrap md:inline">
                  {profile.exp}/{expNeeded}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-14 overflow-hidden rounded-full bg-black/70 sm:w-20">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-all duration-200"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Stage / Wave Counter (Story 1-1~6-6, Infinite, Tower, Raid, Evo Dungeon) */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            {isStoryMode && (
              <GlowingElementOrb element={activeStoryChapterDef.element} size={isShortLandscape ? 16 : 19} />
            )}
            {isRaidMode && (
              <GlowingElementOrb element={raidElement} size={isShortLandscape ? 16 : 19} />
            )}
            {isEvoDungeonMode && (
              <GlowingElementOrb element="Light" size={isShortLandscape ? 16 : 19} />
            )}
            {isGearDungeonMode && (
              <GlowingElementOrb element={activeGearDungeonTierDef.bossElement} size={isShortLandscape ? 16 : 19} />
            )}
            <span
              className={`gui-float-text font-pixel-retro text-[11px] font-bold tracking-wide tabular-nums sm:text-xs ${
                isBossWave ? 'text-rose-300' : 'text-[#FFF2CC]'
              }`}
            >
              {isStoryMode
                ? L(`ด่าน ${storyChapter}-${storyStage}`, `STAGE ${storyChapter}-${storyStage}`)
                : isRaidMode
                  ? `RAID W.${wave}`
                  : isEvoDungeonMode
                    ? L(`ดันอีโวแสง ${wave}/${EVO_DUNGEON_WAVES}`, `EVO ${wave}/${EVO_DUNGEON_WAVES}`)
                    : isGearDungeonMode
                      ? L(`คลังแสง Lv.${gearDungeonTier} · ${wave}/${GEAR_DUNGEON_WAVES}`, `ARMORY Lv.${gearDungeonTier} · ${wave}/${GEAR_DUNGEON_WAVES}`)
                      : mode === 'InfiniteTower'
                        ? L(`หอคอย ชั้น ${wave}`, `TOWER FL.${wave}`)
                        : `WAVE ${wave}`}
            </span>
            <span
              className={`gui-float-text flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                isBossWave ? 'text-rose-300' : 'text-amber-200/90'
              }`}
            >
              {isBossWave && <AlertTriangle className="h-3 w-3 shrink-0 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />}
              {isStoryMode
                ? isBossWave
                  ? L(`BOSS · ${activeStoryChapterDef.titleThai}`, `BOSS · CH.${storyChapter}`)
                  : L(activeStoryChapterDef.titleThai, `Chapter ${storyChapter}`)
                : isRaidMode
                  ? raidEnrageTier > 0
                    ? `Enrage ${raidEnrageTier}`
                    : L(ELEMENTAL_RAID_BOSSES[raidElement].bossNameThai, `${raidElement} Raid Boss`)
                  : isEvoDungeonMode
                    ? isBossWave
                      ? L('BOSS แสงสวรรค์ · +40 หินอีโว', 'LIGHT BOSS · +40 Evo Stones')
                      : L(`แพ้ไม่เสียกุญแจ (${profile.evoKeys}/${EVO_KEY_MAX})`, `No key lost on defeat (${profile.evoKeys}/${EVO_KEY_MAX})`)
                    : isGearDungeonMode
                      ? isBossWave
                        ? L(`BOSS · ดรอป ${activeGearDungeonTierDef.rarityLabel}`, `BOSS · Drops ${activeGearDungeonTierDef.rarityLabel}`)
                        : L(`แพ้ไม่เสียกุญแจ (${profile.evoKeys}/${EVO_KEY_MAX})`, `No key lost on defeat (${profile.evoKeys}/${EVO_KEY_MAX})`)
                      : isBossWave
                        ? L('คลื่นบอส!', 'BOSS WAVE!')
                        : L(`บอสอีก ${bossIn}`, `Boss in ${bossIn}`)}
            </span>
            {mode === 'Endless' && wave > 1 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  handleRestartInfiniteFromWave1();
                }}
                title={L('เริ่มโหมดอินฟินิตใหม่จาก Wave 1 (ไม่รับเพชรซ้ำในเวฟที่ผ่านแล้ว)', 'Restart Endless from Wave 1')}
                className="gui-float-btn rounded border border-sky-400/40 bg-slate-950/75 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-200 hover:border-amber-400 hover:text-amber-200"
              >
                ↻ W.1
              </button>
            )}

            {/* Compact Glowing Team Synergy HUD Badge */}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSynergyPopoverOpen((prev) => !prev);
              }}
              title={L('ดูบัพสายสัมพันธ์ทีมและเรโซแนนซ์ธาตุที่ทำงานอยู่', 'Inspect active team synergies & resonance')}
              className={`gui-float-btn inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap transition-all ${
                teamSynergy.allActive.length > 0
                  ? 'border-emerald-300/80 bg-emerald-950/80 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                  : 'border-white/20 bg-slate-950/65 text-slate-300 hover:border-emerald-400/50'
              }`}
            >
              <Sparkles className="h-3 w-3 text-emerald-300" />
              <span>{L('บัพทีม', 'Synergy')}</span>
              <span className="rounded-full bg-black/50 px-1 font-mono text-[9.5px] text-amber-200 tabular-nums">
                {teamSynergy.allActive.length}
              </span>
            </button>
          </div>
        </div>

        {/* Right Cluster: Minimal Essentials (Gems, Gold, Pause, Fullscreen, Profile) */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Currencies (Frameless Pixel Icons + Crisp Floating Numbers) */}
          <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] font-bold tabular-nums sm:text-xs">
            <span className="gui-float-text flex items-center gap-1 text-sky-200 whitespace-nowrap">
              <PixelUiIcon src={UI_ICON_URLS.gem} alt="เพชร" size={isShortLandscape ? 18 : 21} />
              {profile.gems.toLocaleString()}
            </span>
            <span className="gui-float-text flex items-center gap-1 text-amber-200 whitespace-nowrap">
              <PixelUiIcon src={UI_ICON_URLS.gold} alt="ทอง" size={isShortLandscape ? 18 : 21} />
              {profile.gold.toLocaleString()}
            </span>
            <span
              className="gui-float-text hidden items-center gap-1 text-purple-200 whitespace-nowrap xl:flex"
              title="เศษดาว (Star Fragments)"
            >
              <CurrencyKitIcon kind="shard" size={16} />
              {profile.starFragments.toLocaleString()}
            </span>
          </div>

          {/* Pause / Play (Frameless Floating Control) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setIsPaused((p) => !p);
            }}
            title={isPaused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
            aria-label={isPaused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
            className={`gui-float-btn flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0.5 shadow-none ${
              isPaused ? 'text-amber-300' : 'text-slate-100'
            }`}
          >
            {isPaused ? (
              <Play className="h-4 w-4 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
            ) : (
              <Pause className="h-4 w-4 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
            )}
            <span className="gui-float-text hidden text-[11px] font-bold whitespace-nowrap lg:inline">
              {isPaused ? L('เล่นต่อ', 'Resume') : L('หยุด', 'Pause')}
            </span>
          </button>

          {/* Compact OLED Battery-Saver Dimmer Quick Button when Active AFK is ON */}
          {activeAfkMode && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setOledSlidePct(0);
                setOledDimmerOpen(true);
              }}
              title={L('เปิดโหมดประหยัดจอ OLED (พักหน้าจอดำขณะฟาร์ม AFK)', 'Enable OLED Battery Saver')}
              className="gui-float-btn flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0.5 text-[10.5px] font-bold text-indigo-200 whitespace-nowrap shadow-none hover:text-amber-200"
            >
              <Moon className="h-3.5 w-3.5 text-indigo-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
              <span className="gui-float-text hidden sm:inline">OLED</span>
            </button>
          )}

          {/* Fullscreen Landscape Lock Button (Frameless) */}
          <button
            type="button"
            onClick={handleToggleFullscreenLandscape}
            title={L('เต็มจอแนวนอน', 'Fullscreen Landscape')}
            aria-label={L('เต็มจอแนวนอน', 'Fullscreen Landscape')}
            className={`gui-float-btn flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0.5 text-[11px] font-bold whitespace-nowrap shadow-none ${
              isFullscreen ? 'text-emerald-300' : 'text-amber-200'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
            ) : (
              <Maximize2 className="h-4 w-4 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
            )}
            <span className="gui-float-text hidden xl:inline">
              {isFullscreen ? L('ออกเต็มจอ', 'Exit Full') : L('เต็มจอ', 'Full')}
            </span>
          </button>

          {/* Subtle Cloud Save Status Indicator */}
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => {
                if (authSession) {
                  void handleManualCloudSync();
                } else {
                  setAuthModalOpen(true);
                }
              }}
              title={
                cloudSaveStatus === 'saved'
                  ? L('บันทึกเซฟบน Supabase Cloud แล้ว (คลิกเพื่อซิงค์ทันที)', 'Saved to Supabase Cloud (Click to sync now)')
                  : cloudSaveStatus === 'saving'
                    ? L('กำลังบันทึกขึ้นคลาวด์...', 'Saving to cloud...')
                    : cloudSaveStatus === 'loading'
                      ? L('กำลังโหลดเซฟจากคลาวด์...', 'Loading from cloud...')
                      : cloudSaveStatus === 'error'
                        ? L('ซิงค์คลาวด์ไม่สำเร็จ คลิกเพื่อลองใหม่', 'Sync failed. Click to retry')
                        : L('ยังไม่ได้เข้าสู่ระบบคลาวด์', 'Not signed in')
              }
              className={`gui-float-btn hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold whitespace-nowrap lg:inline-flex ${
                cloudSaveStatus === 'saved'
                  ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200'
                  : cloudSaveStatus === 'saving' || cloudSaveStatus === 'loading'
                    ? 'border-amber-400/45 bg-amber-950/50 text-amber-200'
                    : cloudSaveStatus === 'error'
                      ? 'border-rose-400/50 bg-rose-950/55 text-rose-200'
                      : 'border-white/15 bg-slate-950/60 text-slate-300'
              }`}
            >
              {cloudSaveStatus === 'saving' || cloudSaveStatus === 'loading' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : cloudSaveStatus === 'saved' ? (
                <Cloud className="h-3 w-3 text-emerald-300" />
              ) : (
                <CloudOff className="h-3 w-3 text-rose-300" />
              )}
              <span>
                {cloudSaveStatus === 'loading'
                  ? L('กำลังโหลด...', 'Loading...')
                  : cloudSaveStatus === 'saving'
                    ? L('กำลังบันทึก...', 'Saving...')
                    : cloudSaveStatus === 'saved'
                      ? 'Cloud Saved'
                      : cloudSaveStatus === 'error'
                        ? L('ซิงค์พลาด', 'Sync Error')
                        : L('ยังไม่ล็อกอิน', 'Signed Out')}
              </span>
            </button>
          )}

          {/* Account / Cloud Save Button (Frameless) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playModalOpen();
              setAuthModalOpen(true);
            }}
            title={
              authSession
                ? L(`บัญชี: ${authSession.username} (Cloud Save)`, `Account: ${authSession.username} (Cloud Save)`)
                : L('เข้าสู่ระบบ / สมัครบัญชีเพื่อบันทึกเซฟบนคลาวด์', 'Sign In / Sign Up for Cloud Save')
            }
            className={`gui-float-btn flex shrink-0 items-center gap-1 border-none bg-transparent px-0.5 text-[11px] font-bold whitespace-nowrap shadow-none ${
              authSession ? 'text-emerald-300' : 'text-amber-100'
            }`}
          >
            {authSession ? (
              <>
                <UserCheck className="h-4 w-4 shrink-0 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
                <span className="gui-float-text max-w-[82px] truncate">{authSession.username}</span>
              </>
            ) : (
              <>
                <User className="h-4 w-4 shrink-0 text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
                <span className="gui-float-text hidden sm:inline">{L('บัญชี', 'Account')}</span>
              </>
            )}
          </button>

          {/* Collapsible Dev / Assets Drawer Trigger (Frameless) */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setDevDrawerOpen(true);
            }}
            title="เครื่องมือ Dev / Assets และโค้ด Roblox"
            aria-label="เปิดเมนู Dev / Assets"
            className={`gui-float-btn flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0.5 text-[11px] font-bold whitespace-nowrap shadow-none ${
              devDrawerOpen || spriteSnap.isCustomUpload || uiKitSnap.isCustomUpload || itemSheetSnap.isCustom
                ? 'text-amber-300'
                : 'text-slate-200'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]" />
            <span className="gui-float-text hidden lg:inline">Dev</span>
          </button>
        </div>
      </div>

      {/* Cloud-Only Supabase Auth Modal */}
      <AuthModal
        open={authModalOpen || (isSupabaseConfigured && authSessionReady && !authSession)}
        requireAuth={isSupabaseConfigured && authSessionReady && !authSession}
        onClose={() => setAuthModalOpen(false)}
        session={authSession}
        currentProfile={profile}
        cloudSyncing={cloudSyncing}
        lastCloudSyncAt={lastCloudSyncAt}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onManualCloudSync={handleManualCloudSync}
      />

      {/* Collapsible Dev / Assets Drawer Modal */}
      {devDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
          onClick={() => setDevDrawerOpen(false)}
        >
          <div
            className="flex h-full w-80 max-w-[92vw] flex-col overflow-y-auto border-l border-[#E6C786]/45 bg-[#0F1426] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#E6C786]" />
                <h2 className="font-display text-sm font-bold text-[#FFF2CC]">
                  Dev / Assets & เครื่องมือ
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDevDrawerOpen(false)}
                aria-label="ปิดหน้าต่าง Dev / Assets"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#192038] text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="text-[11px] font-semibold text-slate-400">
                ปรับแต่งภาพ Sprite & Asset Sheets
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setDevDrawerOpen(false);
                  setSpritePanelOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-lg border border-purple-400/50 bg-purple-600/20 px-3 py-2 text-xs font-bold text-purple-100 hover:bg-purple-600/30"
              >
                <span className="flex items-center gap-2">
                  <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
                  + Sprite Sheet (15×5 & บอสธาตุ)
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    uiKitUploadInputRef.current?.click();
                  }}
                  className="flex flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-[#171E35] px-3 py-2 text-xs font-bold text-[#FFF2CC] hover:border-[#E6C786]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
                  + UI Kit
                </button>
                {uiKitSnap.isCustomUpload && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      uiKitTextureManager.resetToDefault();
                      showToast('คืนค่าภาพ UI Asset Kit หลักแล้ว');
                    }}
                    aria-label="คืนค่า UI Kit เริ่มต้น"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#171E35] text-[#E6C786]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    itemSheetUploadInputRef.current?.click();
                  }}
                  className="flex flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-[#171E35] px-3 py-2 text-xs font-bold text-[#FFF2CC] hover:border-[#E6C786]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
                  + Item Sheet
                </button>
                {itemSheetSnap.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      itemSheetRegistry.resetToDefault();
                      showToast('คืนค่าภาพ Item Icon Sheet หลักแล้ว');
                    }}
                    aria-label="คืนค่า Item Sheet เริ่มต้น"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#171E35] text-[#E6C786]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="border-t border-slate-800 pt-3 text-[11px] font-semibold text-slate-400">
                Roblox Studio & ส่งออกโปรเจกต์
              </div>

              {onOpenRobloxCode && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setDevDrawerOpen(false);
                    onOpenRobloxCode();
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-700 bg-[#171E35] px-3 py-2 text-xs font-bold text-slate-100 hover:border-purple-400"
                >
                  <span className="flex items-center gap-2">
                    <Code2 className="h-3.5 w-3.5 text-purple-300" />
                    โค้ด Roblox Luau
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              )}

              {onOpenGuide && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setDevDrawerOpen(false);
                    onOpenGuide();
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-700 bg-[#171E35] px-3 py-2 text-xs font-bold text-slate-100 hover:border-purple-400"
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 text-sky-300" />
                    คู่มือติดตั้ง
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              )}

              {onExportZip && (
                <button
                  type="button"
                  disabled={exportingZip}
                  onClick={() => {
                    soundFX.playUiClick();
                    onExportZip();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-60"
                >
                  <Archive className="h-3.5 w-3.5" />
                  {exportingZip ? 'กำลังบีบอัด Rojo ZIP...' : 'ดาวน์โหลด Rojo ZIP'}
                </button>
              )}

              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="text-[11px] font-semibold text-slate-400">
                  หน้าจอเต็มจอ & ติดตั้งแอป Android / PWA
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDevDrawerOpen(false);
                    handleToggleFullscreenLandscape();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6C786]/50 bg-[#182038] px-3 py-2 text-xs font-bold text-[#FFF2CC] hover:border-[#E6C786]"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5 text-[#E6C786]" />
                  )}
                  <span>{isFullscreen ? 'ออกจากโหมดเต็มจอ' : 'เปิดเต็มจอแนวนอน'}</span>
                </button>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Picker for Master Sprite Sheet PNG */}
      <input
        ref={spriteUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          spriteSheetManager.uploadFile(file);
          showToast(`อัปโหลด Sprite Sheet ฮีโร่ใหม่ (${file.name}) สำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for Fantasy RPG UI Asset Kit PNG */}
      <input
        ref={uiKitUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          uiKitTextureManager.uploadFile(file);
          showToast(`อัปโหลด UI Asset Kit ใหม่ (${file.name}) และตัดภาพอัตโนมัติสำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for Fantasy RPG Item Icon Collection PNG */}
      <input
        ref={itemSheetUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          itemSheetRegistry.uploadFile(file);
          showToast(`อัปโหลด Item Icon Sheet ใหม่ (${file.name}) และตัดไอคอนอัตโนมัติสำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for 1x5 Boss Sprite Sheets */}
      <input
        ref={bossUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const targetEl = bossUploadTargetElementRef.current;
          bossSpriteSheetManager.uploadBossFile(targetEl, file);
          showToast(
            `อัปโหลดชีตบอสธาตุ${ELEMENT_INFO[targetEl].nameThai} (${file.name}) สำเร็จ!`
          );
          e.target.value = '';
        }}
      />

      {/* Live Sprite Sheet Upload & Fine-Tune Crop Calibration Popover (Hero 15x5 + 5 Boss 1x5) */}
      {spritePanelOpen && (
        <div className="pixel-border absolute top-14 right-3 z-50 max-h-[82vh] w-[368px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-xl border-2 border-purple-400/85 bg-[#12182C]/98 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-purple-300" />
              <span className="font-display text-sm font-bold text-white">
                ตั้งค่า Master Sprite Sheet (15×5)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSpritePanelOpen(false)}
              aria-label="ปิดหน้าต่างตั้งค่า Sprite Sheet"
              className="flex h-6 w-6 items-center justify-center rounded border border-slate-600 bg-[#1B223B] text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => spriteUploadInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-emerald-400/80 bg-emerald-600/25 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-600/40"
            >
              <Upload className="h-3.5 w-3.5" />
              เลือกไฟล์ PNG ใหม่
            </button>
            <button
              type="button"
              onClick={() => {
                spriteSheetManager.resetToDefault();
                showToast('คืนค่า Master Sprite Sheet 15×5 และพิกัดเริ่มต้นแล้ว');
              }}
              className="flex items-center gap-1 rounded-md border border-slate-600 bg-[#1B223B] px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              รีเซ็ต
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              สถานะ: {spriteSnap.isCustomUpload ? 'ไฟล์ที่อัปโหลดเอง' : 'ชีตหลัก 15 ฮีโร่ (15×5)'}
            </span>
            <span className="font-mono text-slate-300 tabular-nums">
              {spriteSnap.image
                ? `${spriteSnap.image.naturalWidth}×${spriteSnap.image.naturalHeight}px`
                : 'กำลังโหลด...'}
            </span>
          </div>

          {/* 1-Click Grid Presets */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => spriteSheetManager.updateGrid(DEFAULT_PREVIEW_GRID)}
              className={`rounded border px-2 py-1 text-[11px] font-bold transition-colors ${
                spriteSnap.grid.useSmartColumns
                  ? 'border-purple-400 bg-purple-600/35 text-purple-100'
                  : 'border-purple-400/50 bg-[#1A213A] text-purple-200 hover:border-purple-400'
              }`}
            >
              Smart 15×5 (ไม่ตัดขอบ)
            </button>
            <button
              type="button"
              onClick={() => spriteSheetManager.updateGrid(ROBLOX_PRESET_GRID)}
              className={`rounded border px-2 py-1 text-[11px] font-bold transition-colors ${
                !spriteSnap.grid.useSmartColumns
                  ? 'border-sky-400 bg-sky-600/35 text-sky-100'
                  : 'border-sky-400/50 bg-[#1A213A] text-sky-200 hover:border-sky-400'
              }`}
            >
              Roblox Grid (185/8/115×67)
            </button>
          </div>

          {/* Fine-Tune Sliders (dragging switches to manual uniform grid calibration) */}
          <div className="mt-3 space-y-2.5 text-xs">
            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>StartX (ระยะขอบซ้าย)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.startX}px ({((spriteSnap.grid.startX / REF_SHEET_WIDTH) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={320}
                value={spriteSnap.grid.startX}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({
                    startX: Number(e.target.value),
                    useSmartColumns: false,
                  })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>CellWidth (ความกว้างช่อง)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.cellWidth}px ({((spriteSnap.grid.cellWidth / REF_SHEET_WIDTH) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={180}
                value={spriteSnap.grid.cellWidth}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({
                    cellWidth: Number(e.target.value),
                    useSmartColumns: false,
                  })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>CellHeight (ความสูงแถว)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.cellHeight}px ({((spriteSnap.grid.cellHeight / REF_SHEET_HEIGHT) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={45}
                max={95}
                step={0.5}
                value={spriteSnap.grid.cellHeight}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({ cellHeight: Number(e.target.value) })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>StartY (ระยะขอบบน)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.startY}px ({((spriteSnap.grid.startY / REF_SHEET_HEIGHT) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={spriteSnap.grid.startY}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({ startY: Number(e.target.value) })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>
          </div>

          {/* Live 5-Frame Alignment Preview Strip */}
          <div className="mt-3 rounded-lg border border-slate-700/80 bg-[#0A0E1B] p-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-300">ตัวอย่างการตัด 5 เฟรมสด</span>
              <select
                value={previewRowHeroId}
                onChange={(e) => setPreviewRowHeroId(e.target.value)}
                className="rounded border border-slate-600 bg-[#151C33] px-1.5 py-0.5 text-[11px] text-slate-200"
              >
                {HERO_LIST.map((h) => (
                  <option key={h.id} value={h.id}>
                    แถว {h.spriteRow}: {h.nameThai}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { col: SPRITE_COL.IDLE, label: 'IDLE' },
                  { col: SPRITE_COL.WINDUP, label: 'WIND' },
                  { col: SPRITE_COL.STRIKE, label: 'STRIKE' },
                  { col: SPRITE_COL.FOLLOW_THROUGH, label: 'FOLLOW' },
                  { col: SPRITE_COL.DASH, label: 'DASH' },
                ] as { col: SpriteFrameCol; label: string }[]
              ).map((item) => (
                <div
                  key={item.col}
                  className="flex flex-col items-center rounded border border-slate-700/80 bg-[#131A2F] py-1"
                >
                  <PixelHeroSprite heroId={previewRowHeroId} size={46} frameCol={item.col} />
                  <span className="mt-0.5 font-mono text-[9px] font-bold text-slate-400">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Slot Elemental Boss Sprite Sheet Uploader (1x5 each) */}
          <div className="mt-3.5 border-t border-slate-700/80 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-xs font-bold text-amber-300">
                อัปโหลด Sprite Sheet บอสธาตุทั้ง 5 (1×5)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                5 ช่องแนวนอน
              </span>
            </div>
            <div className="space-y-1.5">
              {BOSS_ELEMENTS_ORDER.map((el) => {
                const bInfo = ELEMENTAL_RAID_BOSSES[el];
                const elInfo = ELEMENT_INFO[el];
                const slot = bossSnap.entries[el];
                return (
                  <div
                    key={el}
                    className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B1020] px-2 py-1.5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-slate-700 bg-[#141B31]">
                      <BossIdlePreview element={el} size={36} frameCol={0} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <ElementCrest element={el} size={13} />
                        <span className="truncate text-[11px] font-bold text-white">
                          {bInfo.bossNameThai}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        ธาตุ{elInfo.nameThai} ·{' '}
                        {slot.isCustomUpload ? (
                          <span className="text-emerald-300">อัปโหลดเอง</span>
                        ) : (
                          <span>ชีต 1×5 หลัก</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        bossUploadTargetElementRef.current = el;
                        bossUploadInputRef.current?.click();
                      }}
                      className="flex items-center gap-1 rounded border border-emerald-500/60 bg-emerald-600/20 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-600/35"
                    >
                      <Upload className="h-3 w-3" />
                      อัปโหลด
                    </button>
                    {slot.isCustomUpload && (
                      <button
                        type="button"
                        onClick={() => {
                          bossSpriteSheetManager.resetBossSheet(el);
                          showToast(`คืนค่าชีตบอสธาตุ${elInfo.nameThai}เริ่มต้นแล้ว`);
                        }}
                        aria-label={`รีเซ็ตบอสธาตุ${elInfo.nameThai}`}
                        className="flex h-6 w-6 items-center justify-center rounded border border-slate-600 bg-[#1A223A] text-slate-300 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. FULL-BLEED ARENA + FRAMELESS FLOATING LEFT NAV + RIGHT SQUAD ==================== */}
      <div className="relative flex min-h-0 flex-1 flex-row overflow-hidden">
        {/* Center 2D Parallax Battlefield + 60 FPS Collision-Synced Canvas (Full-Bleed Behind Floating GUI) */}
        <main className="relative h-full min-w-0 flex-1 overflow-hidden bg-[#0E1324]">
          {/* Collapsible Left-Side Drawer: Main Vertical Menu + Relocated Utility Column + Collapse/Expand Arrow */}
          {(() => {
            const unclaimedCollectionCount = getUnclaimedCollectionHeroIds(profile).length;
            const wbCycleId = worldBossSnap?.boss.cycleId ?? null;
            const wbPlayerDmg = Math.max(
              worldBossSnap?.playerEntry?.totalDamage ?? 0,
              wbCycleId && profile.worldBossLocalCycleId === wbCycleId
                ? (profile.worldBossLocalDamage ?? 0)
                : 0
            );
            const hasWorldBossKillReward = Boolean(
              worldBossSnap &&
                worldBossSnap.boss.currentHp <= 0 &&
                wbPlayerDmg > 0 &&
                profile.worldBossClaimedCycleId !== wbCycleId &&
                !worldBossSnap.playerEntry?.claimedKillReward
            );
            const hasClaimableEvent =
              canClaimLimitedLoginEvent(profile) ||
              hasWorldBossKillReward ||
              !profile.eventLelouchClaimed ||
              (Boolean(profile.ownedHeroes.GokuGod) && !profile.eventGokuAwakeClaimed);
            const hasAnyLeftAlert =
              hasAfkChestBadge ||
              unclaimedCollectionCount > 0 ||
              hasClaimableEvent ||
              claimableQuestCount > 0 ||
              canClaimLoginToday;

            const leftMaxHeight =
              activeTab === 'Play' && bottomSkillDockOpen
                ? isShortLandscape
                  ? 'max-h-[calc(100%-148px)]'
                  : 'max-h-[calc(100%-156px)]'
                : 'max-h-[calc(100%-64px)]';

            if (leftMenuCollapsed) {
              return (
                <div className="pointer-events-none absolute top-[56px] left-0 z-30 flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setLeftMenuCollapsed(false);
                    }}
                    title="ขยายแถบเมนูด้านซ้าย"
                    aria-label="ขยายแถบเมนูด้านซ้าย"
                    className="pointer-events-auto relative flex min-h-[44px] w-7 items-center justify-center rounded-r-xl border border-l-0 border-amber-300/45 bg-slate-950/85 text-amber-200 shadow-[0_8px_20px_rgba(0,0,0,0.7)] backdrop-blur-md transition hover:bg-slate-900 hover:text-amber-100"
                  >
                    <ChevronRight className="h-4 w-4" />
                    {hasAnyLeftAlert && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1 h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.95)]"
                      />
                    )}
                  </button>
                </div>
              );
            }

            return (
              <nav
                aria-label="เมนูหลักและกิจกรรม"
                className={`pointer-events-none absolute top-[52px] left-1.5 z-30 flex h-fit ${leftMaxHeight} items-start gap-1 border-none bg-transparent shadow-none sm:left-2`}
              >
                {/* Column 1: Main Vertical Menu (เล่น, ฮีโร่, กระเป๋า, โหมดด่าน, สถิติต่อสู้, เสียง) */}
                <div className="pointer-events-auto flex h-fit max-h-full w-[44px] flex-col items-center justify-start gap-1.5 overflow-y-auto no-scrollbar py-0.5 sm:w-[48px]">
                  <div className={`flex flex-col items-center ${isShortLandscape ? 'gap-1' : 'gap-2'}`}>
                    {sidebarItems.map((item) => {
                      const active = activeTab === item.key;

                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            if (item.key === 'Play') {
                              soundFX.playUiClick();
                            } else if (item.key === 'Summon') {
                              soundFX.playConfirmChime();
                            } else {
                              soundFX.playModalOpen();
                            }
                            setActiveTab(item.key);
                          }}
                          className={`gui-float-btn relative flex flex-col items-center justify-center gap-0.5 border-none bg-transparent p-0.5 shadow-none ${
                            active ? 'scale-105' : 'opacity-90 hover:opacity-100'
                          }`}
                        >
                          <span className="relative inline-flex items-center justify-center">
                            <PixelUiIcon
                              src={item.iconUrl}
                              alt={item.label}
                              size={isLandscape ? (isShortLandscape ? 22 : 26) : 30}
                              className={
                                active
                                  ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.95)]'
                                  : ''
                              }
                            />
                            {item.badge !== undefined && item.badge > 0 && (
                              <span className="pointer-events-none absolute -top-1 -right-1.5 z-10 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[8px] font-extrabold text-white tabular-nums shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                                {item.badge > 99 ? '99+' : item.badge}
                              </span>
                            )}
                          </span>
                          <span
                            className={`gui-float-text whitespace-nowrap font-bold leading-none ${
                              isShortLandscape ? 'text-[8.5px]' : 'text-[9.5px]'
                            } ${active ? 'text-amber-200' : 'text-white'}`}
                          >
                            {item.label}
                          </span>
                        </button>
                      );
                    })}

                    {/* Battle Statistics Log Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setBattleLogOpen((prev) => !prev);
                      }}
                      aria-label="เปิดหรือปิดสถิติต่อสู้เรียลไทม์"
                      title="สถิติต่อสู้เรียลไทม์ (DMG / TANK / HEAL)"
                      className={`gui-float-btn relative flex flex-col items-center justify-center gap-0.5 border-none bg-transparent p-0.5 shadow-none ${
                        battleLogOpen ? 'scale-105' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      <PixelUiIcon
                        src={UI_ICON_URLS.battleLog}
                        alt="สถิติต่อสู้"
                        size={isLandscape ? (isShortLandscape ? 21 : 25) : 28}
                        className={
                          battleLogOpen
                            ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.95)]'
                            : ''
                        }
                      />
                      <span
                        className={`gui-float-text whitespace-nowrap font-bold leading-none ${
                          isShortLandscape ? 'text-[8.5px]' : 'text-[9px]'
                        } ${battleLogOpen ? 'text-amber-200' : 'text-white'}`}
                      >
                        {L('สถิติต่อสู้', 'DPS Log')}
                      </span>
                    </button>
                  </div>

                  {/* Speaker Mute / Unmute Toggle */}
                  <button
                    type="button"
                    data-mute-toggle="true"
                    onClick={() => soundEngine.toggleMute()}
                    aria-label={muted ? L('เปิดเสียงและเพลงประกอบ', 'Unmute Audio') : L('ปิดเสียงและเพลงประกอบ', 'Mute Audio')}
                    title={muted ? L('เปิดเสียง SFX & BGM', 'Unmute SFX & BGM') : L('ปิดเสียง SFX & BGM', 'Mute SFX & BGM')}
                    className="gui-float-btn relative mt-1 flex shrink-0 flex-col items-center justify-center gap-0.5 border-none bg-transparent p-0.5 shadow-none"
                  >
                    <span className="relative inline-flex items-center justify-center">
                      <PixelUiIcon
                        src={UI_ICON_URLS.audio}
                        alt={muted ? L('ปิดเสียง', 'Muted') : L('เสียง', 'Audio')}
                        size={isLandscape ? (isShortLandscape ? 20 : 24) : 26}
                        className={muted ? 'opacity-55 grayscale' : ''}
                      />
                      {muted && (
                        <span className="pointer-events-none absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-600 font-mono text-[8.5px] font-extrabold text-white shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                          ✕
                        </span>
                      )}
                    </span>
                    {!isShortLandscape && (
                      <span
                        className={`gui-float-text whitespace-nowrap text-[8.5px] font-bold leading-none ${
                          muted ? 'text-rose-300' : 'text-amber-200'
                        }`}
                      >
                        {muted ? L('ปิดเสียง', 'Muted') : L('เสียง', 'Audio')}
                      </span>
                    )}
                  </button>
                </div>

                {/* Column 2: Scrollable Vertical Utility & Events Column */}
                <div className="pointer-events-auto flex h-fit max-h-full w-[50px] flex-col items-center gap-1.5 overflow-y-auto no-scrollbar rounded-xl border border-white/15 bg-slate-950/78 px-1 py-1.5 shadow-[0_10px_26px_rgba(0,0,0,0.72)] backdrop-blur-md sm:w-[54px]">
                  {/* AFK Chest */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setAfkNowMs(Date.now());
                      setActiveTab('AFK');
                    }}
                    title={L(`หีบฟาร์ม AFK (สะสมสูงสุด 12 ชม. · ปัจจุบัน ${afkChestShortLabel})`, `AFK Chest (Max 12h · ${afkChestShortLabel})`)}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'AFK'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-amber-200 hover:bg-white/8'
                    }`}
                  >
                    <Gift className="h-4 w-4 text-amber-300" />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('หีบ AFK', 'AFK')}
                    </span>
                    {hasAfkChestBadge && (
                      <span className="absolute -top-0.5 right-0 rounded-full bg-rose-600 px-1 font-mono text-[7.5px] font-black text-white tabular-nums">
                        {afkChestShortLabel}
                      </span>
                    )}
                  </button>

                  {/* Collection */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Collection');
                    }}
                    title={L('คอลเล็กชันฮีโร่ทั้งหมดในเกม & รับเพชรสะสมรายตัว', 'Hero Codex & Collection Rewards')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Collection'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-slate-200 hover:bg-white/8'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 text-amber-300" />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('คอลเล็กชัน', 'Codex')}
                    </span>
                    {unclaimedCollectionCount > 0 && (
                      <span className="absolute -top-0.5 right-0 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-0.5 font-mono text-[7.5px] font-black text-white tabular-nums">
                        {unclaimedCollectionCount}
                      </span>
                    )}
                  </button>

                  {/* Shop */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Shop');
                    }}
                    title={L('ร้านค้าแลกไมล์เลจ & สินค้ารายวัน', 'Mileage & Daily Shop')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Shop'
                        ? 'bg-yellow-500/25 text-yellow-100 ring-1 ring-yellow-300/70'
                        : 'text-yellow-200 hover:bg-white/8'
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4 text-yellow-300" />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('ร้านค้า', 'Shop')}
                    </span>
                    {(profile.mileage ?? 0) >= 200 && (
                      <span className="absolute -top-0.5 right-0 rounded-full bg-yellow-400 px-1 font-mono text-[7px] font-black text-slate-950 tabular-nums">
                        {profile.mileage}
                      </span>
                    )}
                  </button>

                  {/* Events */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Events');
                    }}
                    title={L('ศูนย์กิจกรรม: ล็อกอิน 7 วัน, บอสโลก และอีเวนท์พิเศษ', 'Events Hub: World Boss & Special Rewards')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Events'
                        ? 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-300/70'
                        : 'text-rose-200 hover:bg-white/8'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.event} alt={L('อีเวนท์', 'Events')} size={18} />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('อีเวนท์', 'Events')}
                    </span>
                    {hasClaimableEvent && (
                      <span className="absolute -top-0.5 right-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-0.5 font-mono text-[7.5px] font-black text-white">
                        !
                      </span>
                    )}
                  </button>

                  {/* Quests */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Quests');
                    }}
                    title={L('เควสรายวันและเควสสัปดาห์', 'Daily & Weekly Missions')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Quests'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-slate-100 hover:bg-white/8'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.quest} alt={L('เควส', 'Missions')} size={18} />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('เควส', 'Quests')}
                    </span>
                    {claimableQuestCount > 0 && (
                      <span className="absolute -top-0.5 right-0 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-0.5 font-mono text-[7.5px] font-black text-white tabular-nums">
                        {claimableQuestCount}
                      </span>
                    )}
                  </button>

                  {/* 7-Day Login */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Login7');
                    }}
                    title={L('รางวัลล็อกอิน 7 วัน (รีเซ็ต 00:00 น.)', '7-Day Login Rewards')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Login7'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-slate-100 hover:bg-white/8'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.login7} alt={L('ล็อกอิน 7 วัน', '7-Day')} size={18} />
                    <span className="whitespace-nowrap text-[8px] font-bold leading-none">
                      {L('ล็อกอิน 7 วัน', '7-Day')}
                    </span>
                    {canClaimLoginToday && (
                      <span className="absolute -top-0.5 right-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-0.5 font-mono text-[7.5px] font-black text-white">
                        !
                      </span>
                    )}
                  </button>

                  {/* Leaderboard */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Leaderboard');
                    }}
                    title={L('ลีดเดอร์บอร์ดจัดอันดับ Wave สูงสุด', 'Global Leaderboard')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Leaderboard'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-slate-100 hover:bg-white/8'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.rank} alt={L('อันดับ', 'Rank')} size={18} />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('อันดับ', 'Rank')}
                    </span>
                  </button>

                  {/* Redeem Code */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setActiveTab('Redeem');
                    }}
                    title={L('ใส่รหัสแลกรับของรางวัล', 'Redeem Gift Codes')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      activeTab === 'Redeem'
                        ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/70'
                        : 'text-slate-100 hover:bg-white/8'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.redeem} alt={L('แลกโค้ด', 'Code')} size={18} />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('แลกโค้ด', 'Code')}
                    </span>
                  </button>

                  {/* Update News */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setUpdateLogOpen(true);
                    }}
                    title={L('ข่าวสาร / ประกาศอัปเดตเวอร์ชันใหม่', 'News & Patch Notes')}
                    className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition ${
                      updateLogOpen
                        ? 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-300/70'
                        : 'text-rose-200 hover:bg-white/8'
                    }`}
                  >
                    <Megaphone className="h-3.5 w-3.5 text-amber-300" />
                    <span className="whitespace-nowrap text-[8.5px] font-bold leading-none">
                      {L('ข่าวสาร', 'News')}
                    </span>
                  </button>
                </div>

                {/* Collapse Arrow Toggle (<) */}
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setLeftMenuCollapsed(true);
                  }}
                  title="พับเก็บแถบเมนูด้านซ้าย"
                  aria-label="พับเก็บแถบเมนูด้านซ้าย"
                  className="pointer-events-auto flex min-h-[42px] w-5 shrink-0 items-center justify-center self-start rounded-r-lg border border-l-0 border-white/15 bg-slate-950/80 text-amber-200 shadow-md backdrop-blur-md transition hover:bg-slate-900 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              </nav>
            );
          })()}

          {/* Compact Real-Time Battle Statistics Log Overlay (Semi-Transparent Dark Glass) */}
          {battleLogOpen && activeTab === 'Play' && (() => {
            const fmtStat = (v: number): string => {
              if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
              if (v >= 10_000) return `${(v / 1_000).toFixed(1)}K`;
              if (v >= 1_000) return `${(v / 1_000).toFixed(2)}K`;
              return Math.round(v).toLocaleString();
            };

            const totalDmg = battleStatsSnap.reduce((s, r) => s + r.damageDealt, 0);
            const totalTank = battleStatsSnap.reduce((s, r) => s + r.damageTaken, 0);
            const totalHeal = battleStatsSnap.reduce((s, r) => s + r.healingDone, 0);
            const maxDmg = Math.max(1, ...battleStatsSnap.map((r) => r.damageDealt));
            const maxTank = Math.max(1, ...battleStatsSnap.map((r) => r.damageTaken));
            const maxHeal = Math.max(1, ...battleStatsSnap.map((r) => r.healingDone));
            const sortedRows = [...battleStatsSnap].sort((a, b) => b.damageDealt - a.damageDealt);
            const topDpsHeroId = totalDmg > 0 ? sortedRows[0]?.heroId : null;
            const stageContextLabel =
              mode === 'Campaign'
                ? `ด่าน ${storyChapter}-${storyStage}`
                : mode === 'LightEvoDungeon'
                  ? `ดันอีโวฯ ${wave}/${EVO_DUNGEON_WAVES}`
                  : mode === 'GearDungeon'
                    ? `คลังแสง ระดับ ${gearDungeonTier} (${wave}/${GEAR_DUNGEON_WAVES})`
                    : mode === 'ElementalRaid'
                      ? `เรดบอส W${wave}`
                      : mode === 'WorldBoss'
                        ? 'บอสโลก (60 วิ)'
                        : `คลื่น ${wave}`;

            return (
              <aside
                aria-label="สถิติต่อสู้เรียลไทม์"
                className={`pointer-events-auto absolute top-13 z-35 flex w-[260px] max-h-[calc(100%-3.5rem)] flex-col overflow-hidden rounded-xl border border-white/15 bg-slate-950/88 text-white shadow-[0_14px_36px_rgba(0,0,0,0.72)] backdrop-blur-md sm:w-[310px] ${
                  leftMenuCollapsed ? 'left-9' : 'left-[132px]'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-slate-900/75 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelUiIcon src={UI_ICON_URLS.battleLog} alt="สถิติต่อสู้" size={20} />
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-extrabold tracking-wide text-amber-200">
                        สถิติต่อสู้
                      </h3>
                      <p className="truncate text-[10px] font-semibold text-slate-400">
                        {stageContextLabel} · อัปเดตสด
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        if (worldRef.current) {
                          resetBattleStats(worldRef.current);
                          syncSquadHudNow();
                        }
                      }}
                      title="รีเซ็ตสถิติรอบนี้"
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[10px] font-bold text-slate-200 transition hover:border-amber-300/50 hover:bg-amber-400/15 hover:text-amber-200"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>รีเซ็ตสถิติ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setBattleLogOpen(false);
                      }}
                      aria-label="ปิดหน้าต่างสถิติต่อสู้"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-300 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Per-Hero Live Combat Bars */}
                <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
                  {sortedRows.map((row) => {
                    const def = HEROES[row.heroId];
                    if (!def) return null;
                    const dmgPct = totalDmg > 0 ? Math.round((row.damageDealt / totalDmg) * 100) : 0;
                    const tankPct = totalTank > 0 ? Math.round((row.damageTaken / totalTank) * 100) : 0;
                    const healPct = totalHeal > 0 ? Math.round((row.healingDone / totalHeal) * 100) : 0;
                    const dmgWidth = totalDmg > 0 ? Math.max(row.damageDealt > 0 ? 4 : 0, (row.damageDealt / maxDmg) * 100) : 0;
                    const tankWidth = totalTank > 0 ? Math.max(row.damageTaken > 0 ? 4 : 0, (row.damageTaken / maxTank) * 100) : 0;
                    const healWidth = totalHeal > 0 ? Math.max(row.healingDone > 0 ? 4 : 0, (row.healingDone / maxHeal) * 100) : 0;
                    const isMvp = topDpsHeroId === row.heroId;

                    return (
                      <div
                        key={row.heroId}
                        className="rounded-lg border border-white/10 bg-slate-900/65 p-2"
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <HeroPortraitFrame
                            heroId={def.id}
                            size={36}
                            showRarityTag={false}
                            showRoleBadge={false}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[11px] font-extrabold text-white">
                                {def.nameThai}
                              </span>
                              {isMvp && (
                                <span className="shrink-0 rounded bg-amber-400/20 px-1 py-0.5 text-[9px] font-extrabold text-amber-300">
                                  MVP
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <ElementCrest element={def.element} size={13} />
                              <RoleEmblem role={def.role} size={13} />
                              <span className="text-[9.5px] font-semibold text-slate-400">
                                {def.roleThai}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1">
                          {/* 1. Damage Dealt (DMG) — Crimson-Orange */}
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                              <span className="font-bold text-orange-300">ดาเมจที่ทำ</span>
                              <span
                                title={row.damageDealt.toLocaleString()}
                                className="font-mono font-bold text-orange-100 tabular-nums"
                              >
                                {fmtStat(row.damageDealt)}{' '}
                                <span className="text-[9px] text-orange-300/80">({dmgPct}%)</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400 transition-[width] duration-150"
                                style={{ width: `${dmgWidth}%` }}
                              />
                            </div>
                          </div>

                          {/* 2. Damage Taken (TANK) — Amber-Blue */}
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                              <span className="font-bold text-sky-300">ดาเมจที่รับ</span>
                              <span
                                title={row.damageTaken.toLocaleString()}
                                className="font-mono font-bold text-sky-100 tabular-nums"
                              >
                                {fmtStat(row.damageTaken)}{' '}
                                <span className="text-[9px] text-sky-300/80">({tankPct}%)</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-sky-600 via-cyan-400 to-amber-300 transition-[width] duration-150"
                                style={{ width: `${tankWidth}%` }}
                              />
                            </div>
                          </div>

                          {/* 3. Healing / Shield Done (HEAL) — Emerald-Green */}
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                              <span className="font-bold text-emerald-300">ฮีลทั้งหมด</span>
                              <span
                                title={row.healingDone.toLocaleString()}
                                className="font-mono font-bold text-emerald-100 tabular-nums"
                              >
                                {fmtStat(row.healingDone)}{' '}
                                <span className="text-[9px] text-emerald-300/80">({healPct}%)</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 transition-[width] duration-150"
                                style={{ width: `${healWidth}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Team Summary Footer */}
                <div className="grid grid-cols-3 gap-1 border-t border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-center">
                  <div>
                    <div className="text-[9px] font-bold text-orange-300/85">รวม DMG</div>
                    <div className="font-mono text-[10.5px] font-extrabold text-orange-100 tabular-nums">
                      {fmtStat(totalDmg)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-sky-300/85">รวม TANK</div>
                    <div className="font-mono text-[10.5px] font-extrabold text-sky-100 tabular-nums">
                      {fmtStat(totalTank)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-emerald-300/85">รวม HEAL</div>
                    <div className="font-mono text-[10.5px] font-extrabold text-emerald-100 tabular-nums">
                      {fmtStat(totalHeal)}
                    </div>
                  </div>
                </div>
              </aside>
            );
          })()}
          {/* 60 FPS PixiJS (WebGL) Pixel-Art Combat, GPU Stage Backdrop & Additive 20-Frame VFX */}
          <BattlefieldCanvas
            worldRef={worldRef as React.MutableRefObject<CombatWorldState>}
            stageBgUrl={stageBg.url}
            stageIsBright={stageBg.isBrightBackdrop}
            battleSpeed={autoSpeedUnlocked ? profile.settings.speed : 1}
          />

          {/* ==================== NEW RIGHT-SIDE VERTICAL TURN ORDER TIMELINE (Transparent & Sleek) ==================== */}
          {activeTab === 'Play' && turnOrderHud.length > 0 && (() => {
            const seenUnitOcc: Record<string, number> = {};
            const hasSkillOrUlt =
              skillQueueHud.length > 0 ||
              isCastingSkillHud ||
              turnPhaseHud === 'EXECUTING_ACTION' ||
              turnPhaseHud === 'RESOLVING_VFX';

            return (
              <aside
                aria-label="ลำดับเทิร์นการต่อสู้"
                className="pointer-events-none absolute top-[56px] right-[10px] z-25 flex w-[98px] flex-col items-end bg-transparent select-none sm:w-[108px]"
              >
                {/* Compact Two-Column Header: Turn(s) | Skills */}
                <div className="grid w-full grid-cols-2 items-center gap-1 px-1 pb-1 text-center">
                  <div className="flex flex-col items-center leading-tight">
                    <span className="gui-float-text font-mono text-[9px] font-bold tracking-tight text-slate-200">
                      Turn(s)
                    </span>
                    <span className="gui-float-text font-mono text-[13px] font-black text-white tabular-nums">
                      {battleTurnCountHud}
                    </span>
                  </div>
                  <div className="flex flex-col items-center leading-tight">
                    <span className="gui-float-text font-mono text-[9px] font-bold tracking-tight text-slate-200">
                      Skills
                    </span>
                    <div className="mt-0.5 flex items-center justify-center gap-0.5">
                      <Sparkles
                        className={`h-3.5 w-3.5 transition-all ${
                          hasSkillOrUlt
                            ? 'scale-110 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                            : 'text-slate-400/70'
                        }`}
                      />
                      {skillQueueHud.length > 0 && (
                        <span className="gui-float-text font-mono text-[10px] font-black text-amber-200 tabular-nums">
                          {skillQueueHud.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Thin Glowing Horizontal Divider */}
                <div className="mb-1.5 h-px w-full bg-gradient-to-r from-transparent via-amber-200/85 to-amber-400/40 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />

                {/* Vertical Track + Stacked Unit Pills (6-7 Upcoming Units) */}
                <div className={`relative flex w-full flex-col pl-3 ${isShortLandscape ? 'gap-1' : 'gap-1.5'}`}>
                  {/* Subtle Thin Vertical Timeline Rail */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 bottom-2 left-[5px] w-px bg-gradient-to-b from-amber-200/90 via-white/35 to-transparent"
                  />

                  {turnOrderHud.slice(0, isShortLandscape ? 6 : 7).map((entry, idx) => {
                    const occ = (seenUnitOcc[entry.unitId] ?? 0) + 1;
                    seenUnitOcc[entry.unitId] = occ;
                    const elHex = ELEMENT_INFO[entry.element]?.colorHex ?? '#38BDF8';
                    const isHero = !entry.isEnemy && Boolean(entry.heroId && HEROES[entry.heroId]);
                    const isActing = idx === 0 && entry.isCurrentTurn;
                    const badgeLabel = isActing
                      ? 'NOW'
                      : entry.isWorldBoss
                        ? 'WB'
                        : entry.isBoss
                          ? 'BOSS'
                          : `${entry.effectiveSpd}`;

                    return (
                      <div
                        key={`${entry.unitId}#${occ}`}
                        title={`${entry.nameThai} · SPD ${entry.effectiveSpd}${entry.isStunned ? ' · ติดสตั๊น!' : ''}`}
                        className="turn-timeline-slot-enter relative flex items-center justify-end transition-transform duration-200 ease-out"
                      >
                        {/* Diamond / Star Node Marker on Timeline Rail */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 -left-[10px] z-10 -translate-y-1/2"
                        >
                          {isActing ? (
                            <Star className="h-3 w-3 fill-amber-200 text-amber-100 drop-shadow-[0_0_6px_rgba(254,240,138,0.95)]" />
                          ) : (
                            <span
                              className={`block h-1.5 w-1.5 rotate-45 border ${
                                entry.isEnemy
                                  ? 'border-rose-200/80 bg-rose-400'
                                  : 'border-sky-100/85 bg-sky-300'
                              }`}
                            />
                          )}
                        </span>

                        {/* Horizontal Rounded-Rectangle Portrait Pill */}
                        <div
                          className={`relative flex items-center justify-between overflow-hidden rounded-xl border transition-all duration-200 ${
                            isActing
                              ? `${isShortLandscape ? 'h-8 w-[84px]' : 'h-9 w-[86px] sm:h-10 sm:w-[94px]'} -translate-x-2 scale-[1.18] origin-right border-amber-100 ring-1 ring-amber-300/85 shadow-[0_0_16px_rgba(254,240,138,0.75)]`
                              : isShortLandscape
                                ? 'h-6 w-[76px]'
                                : 'h-7 w-[78px] sm:h-8 sm:w-[86px]'
                          } ${
                            entry.isEnemy
                              ? isActing
                                ? 'bg-gradient-to-r from-rose-900/90 via-red-800/85 to-amber-900/75'
                                : 'border-rose-400/75 bg-gradient-to-r from-rose-950/82 via-red-900/72 to-rose-950/85 shadow-[0_2px_8px_rgba(244,63,94,0.25)]'
                              : isActing
                                ? 'bg-gradient-to-r from-sky-800/90 via-blue-700/85 to-amber-900/65'
                                : 'border-sky-300/70 bg-gradient-to-r from-sky-950/80 via-blue-900/72 to-indigo-950/85 shadow-[0_2px_8px_rgba(56,189,248,0.22)]'
                          }`}
                        >
                          {/* Subtle Sparkle / Aura Highlight on Acting Unit */}
                          {isActing && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/15 via-amber-200/10 to-transparent"
                            />
                          )}

                          {/* Cropped Character Face Portrait */}
                          <div className="relative flex h-full w-9 shrink-0 items-center justify-center overflow-hidden bg-black/25">
                            {isHero && entry.heroId ? (
                              <PixelHeroSprite
                                heroId={entry.heroId}
                                size={isActing ? 42 : 34}
                                frameCol={SPRITE_COL.IDLE}
                                facing="right"
                                portraitSlot="turnSkill"
                              />
                            ) : entry.bossElement ? (
                              <BossIdlePreview
                                element={entry.bossElement}
                                size={isActing ? 38 : 30}
                                frameCol={0}
                              />
                            ) : (
                              <PixelEnemySprite
                                spriteRow={entry.spriteRow}
                                accentHex={elHex}
                                isBoss={entry.isBoss}
                                size={isActing ? 36 : 28}
                                facing="left"
                              />
                            )}
                          </div>

                          {/* Right Side Compact Unit Tag / SPD / STUN */}
                          <div className="flex min-w-0 flex-1 flex-col items-end justify-center pr-1.5 leading-none">
                            <span
                              className={`font-mono text-[8.5px] font-black tracking-tight tabular-nums ${
                                entry.isStunned
                                  ? 'text-rose-200'
                                  : isActing
                                    ? 'text-amber-100'
                                    : entry.isEnemy
                                      ? 'text-rose-100'
                                      : 'text-sky-100'
                              }`}
                            >
                              {entry.isStunned ? 'STUN' : badgeLabel}
                            </span>
                            <span className="mt-0.5 max-w-full truncate text-[8px] font-bold text-white/85">
                              {isHero && entry.heroId
                                ? getHeroDisplayName(HEROES[entry.heroId], lang)
                                : entry.nameThai}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </aside>
            );
          })()}

          {/* Active Infinite Tower Floor Modifiers Banner */}
          {activeTab === 'Play' && mode === 'InfiniteTower' && activeTowerMods.length > 0 && (
            <div
              className={`pointer-events-none absolute left-[calc(50%-22px)] z-20 max-w-[calc(100%-184px)] -translate-x-1/2 ${
                bossHud ? 'top-[106px] sm:top-[110px]' : 'top-[54px]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-purple-400/35 bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold text-purple-100 backdrop-blur-xs">
                <span className="text-purple-300">เงื่อนไขชั้น {wave}:</span>
                {activeTowerMods.map((mod) => (
                  <span key={mod.id} className="whitespace-nowrap text-slate-200">
                    • {mod.nameThai}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ==================== FRAMELESS SEVEN KNIGHTS (7K) BOTTOM HERO+SKILL+ULT BAR & CONTROL PILLS ==================== */}
          {activeTab === 'Play' && profile.equippedSquad.length > 0 && (() => {
            const isManualMode = !autoSpeedUnlocked || !profile.settings.autoBattle;
            const curFormation = normalizeFormationId(profile.settings.formation);
            const cycleFormation = () => {
              const curIdx = ALL_FORMATION_IDS.indexOf(curFormation);
              const next = ALL_FORMATION_IDS[(curIdx + 1) % ALL_FORMATION_IDS.length];
              handleSelectFormation(next);
            };
            const skillBtnPx = isShortLandscape ? 21 : 24;
            const ultBtnPx = isShortLandscape ? 30 : 34;

            return (
              <div className="pointer-events-none absolute right-2.5 bottom-1.5 left-2.5 z-25 flex flex-col-reverse items-end gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
                {/* 1. LEFT/CENTER: Frameless 5 Active Party Heroes floating cleanly over the battlefield */}
                <div className="flex w-full min-w-0 flex-1 flex-col items-start sm:w-auto">
                  {bottomSkillDockOpen ? (
                    <div className="pointer-events-auto flex max-w-full flex-col items-start">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setBottomSkillDockOpen(false);
                        }}
                        title={L('ย่อแถบฮีโร่ด้านล่าง', 'Collapse party bar')}
                        className="mb-1 inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/45 px-2 py-0.5 text-[9px] font-bold text-slate-200 backdrop-blur-xs transition hover:border-amber-300/50 hover:text-amber-200"
                      >
                        <ChevronDown className="h-2.5 w-2.5" />
                        <span>{L('ซ่อนทีม', 'Hide')}</span>
                      </button>

                      <div className="flex max-w-full items-end gap-1.5 overflow-x-auto bg-transparent px-0.5 pt-3 pb-0.5 no-scrollbar sm:gap-2 md:gap-2.5">
                        {squadHud.slice(0, 5).map((liveUnit) => {
                          const slotIdx = liveUnit.slotIndex;
                          const heroId = liveUnit.heroId;
                          const owned = profile.ownedHeroes[heroId];
                          const def = HEROES[heroId];
                          if (!def) return null;

                          const hpPct = Math.max(
                            0,
                            Math.min(100, Math.round((liveUnit.hp / Math.max(1, liveUnit.maxHP)) * 100))
                          );
                          const energyPct = Math.max(0, Math.min(100, Math.floor(liveUnit.energy)));
                          const isDead = liveUnit.hp <= 0;
                          const isActing = liveUnit.unitId === activeTurnUnitIdHud && !isDead;
                          const isManualHeroTurn =
                            isManualMode && turnPhaseHud === 'AWAITING_INPUT' && isActing;
                          const rInfo = RARITY_INFO[def.rarity];
                          const starCount = Math.max(
                            0,
                            Math.min(MAX_HERO_STARS, owned?.stars ?? (liveUnit.isTrialGuest ? 1 : 0))
                          );

                          const s1Cd = Math.max(0, Math.ceil(liveUnit.activeSkillCooldown));
                          const s2Cd = Math.max(0, Math.ceil(liveUnit.activeSkill2Cooldown));
                          const s1QueuedIdx = skillQueueHud.findIndex(
                            (q) => q.unitId === liveUnit.unitId && q.skillType === 'ACTIVE_1'
                          );
                          const s2QueuedIdx = skillQueueHud.findIndex(
                            (q) => q.unitId === liveUnit.unitId && q.skillType === 'ACTIVE_2'
                          );
                          const ultQueuedIdx = skillQueueHud.findIndex(
                            (q) => q.unitId === liveUnit.unitId && q.skillType === 'ULTIMATE'
                          );

                          const s1Ready = !isDead && !liveUnit.isStunned && s1Cd <= 0;
                          const s2Ready = !isDead && !liveUnit.isStunned && s2Cd <= 0;
                          const ultReady = !isDead && !liveUnit.isStunned && energyPct >= 100;

                          return (
                            <div
                              key={`${liveUnit.unitId}-${slotIdx}`}
                              className={`relative flex shrink-0 items-center bg-transparent transition-transform ${
                                isDead
                                  ? 'opacity-45 grayscale'
                                  : isActing
                                    ? '-translate-y-0.5'
                                    : ''
                              }`}
                            >
                              {/* PART 1: Circular 7K Celestial Portrait + Floating Statuses + Bottom Stars + Slim HP/Energy Bars */}
                              <button
                                type="button"
                                disabled={isDead}
                                onClick={() => {
                                  if (isManualHeroTurn) {
                                    handleTurnActionButton(slotIdx, 'BASIC');
                                    return;
                                  }
                                  soundFX.playUiClick();
                                  if (liveUnit.isTrialGuest && !owned) {
                                    setBattleInfoOpen(true);
                                    return;
                                  }
                                  setHeroDetailHeroId(def.id);
                                }}
                                title={
                                  isManualHeroTurn
                                    ? `แตะเพื่อโจมตีปกติ (${liveUnit.basicAttackNameThai})`
                                    : liveUnit.isTrialGuest
                                      ? `${getHeroDisplayName(def, lang)} (${L('ทดลองใช้ ด่าน 1-1', 'Stage 1-1 Trial Guest')})`
                                      : `${getHeroDisplayName(def, lang)} · ${L('แตะเพื่อดูข้อมูลสกิล & อุปกรณ์', 'Tap for skills & gear')}`
                                }
                                className={`group relative flex flex-col items-center bg-transparent text-left transition ${
                                  isDead ? 'cursor-default' : 'cursor-pointer hover:brightness-110 active:scale-95'
                                }`}
                              >
                                {/* Floating Mini Status Icons cleanly above circular rim */}
                                {!isDead && liveUnit.activeStatuses.length > 0 && (
                                  <div className="pointer-events-none absolute -top-3.5 left-1/2 z-25 flex -translate-x-1/2 items-center gap-0.5">
                                    {liveUnit.activeStatuses.slice(0, 3).map((st, stIdx) => (
                                      <StatusEffectIcon
                                        key={`${liveUnit.unitId}-hud-${st.type}-${stIdx}`}
                                        type={st.type}
                                        duration={st.duration}
                                        stacks={st.stacks}
                                        size={13}
                                      />
                                    ))}
                                  </div>
                                )}

                                {/* Circular Portrait + Ornate Golden Celestial Arc/Ring */}
                                <div
                                  className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full sm:h-[44px] sm:w-[44px] md:h-[50px] md:w-[50px] ${
                                    isActing
                                      ? 'drop-shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                                      : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]'
                                  }`}
                                >
                                  <div
                                    className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full"
                                    style={{
                                      background: `radial-gradient(circle at 50% 35%, ${rInfo.colorHex}38 0%, #090D1A 78%)`,
                                    }}
                                  >
                                    <PixelHeroSprite
                                      heroId={def.id}
                                      size={isShortLandscape ? 40 : 48}
                                      frameCol={SPRITE_COL.IDLE}
                                      facing="right"
                                      portraitSlot="turnSkill"
                                    />
                                    {isDead && (
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/65 font-mono text-[9px] font-black text-rose-300">
                                        KO
                                      </span>
                                    )}
                                    {!isDead && liveUnit.isStunned && (
                                      <span className="absolute inset-x-0 bottom-0 bg-rose-900/90 text-center font-mono text-[7px] font-black text-rose-100">
                                        STUN
                                      </span>
                                    )}
                                  </div>

                                  <CelestialPortraitRing
                                    accentHex={rInfo.colorHex}
                                    active={isActing}
                                    dead={isDead}
                                  />

                                  {/* Micro Element Orb on top-left rim */}
                                  <span className="pointer-events-none absolute -top-0.5 -left-0.5 z-20 rounded-full bg-slate-950/90 p-[1px] ring-1 ring-amber-300/40">
                                    <GlowingElementOrb element={def.element} size={9} />
                                  </span>

                                  {/* Stage 1-1 Free Trial Guest Badge */}
                                  {liveUnit.isTrialGuest && !isManualHeroTurn && (
                                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 rounded border border-fuchsia-300/80 bg-gradient-to-r from-purple-700 to-fuchsia-600 px-1 py-[0.5px] font-mono text-[6.5px] font-black leading-tight text-white shadow-[0_0_8px_rgba(192,132,252,0.8)]">
                                      {L('ทดลองใช้', 'TRIAL')}
                                    </span>
                                  )}

                                  {/* Manual Turn Attack Prompt */}
                                  {isManualHeroTurn && (
                                    <span className="pointer-events-none absolute -top-1 -right-1 z-20 rounded-full border border-emerald-200 bg-emerald-400 px-1 font-mono text-[7px] font-black leading-tight text-slate-950 shadow">
                                      ATK
                                    </span>
                                  )}
                                </div>

                                {/* Golden Star Rating tucked neatly along bottom curve of portrait */}
                                <div
                                  aria-label={`${starCount} ดาว`}
                                  className="relative z-20 -mt-1.5 flex items-center justify-center gap-[0.5px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                                >
                                  {Array.from({ length: MAX_HERO_STARS }).map((_, starIdx) => (
                                    <span
                                      key={starIdx}
                                      className={`text-[7.5px] leading-none ${
                                        starIdx < starCount
                                          ? 'text-amber-300 drop-shadow-[0_0_3px_rgba(251,191,36,0.9)]'
                                          : 'text-slate-700/80'
                                      }`}
                                    >
                                      ★
                                    </span>
                                  ))}
                                </div>

                                {/* Slim HP & Energy Bars tucked cleanly underneath */}
                                <div className="mt-[2px] w-[42px] space-y-[2px] sm:w-[46px] md:w-[52px]">
                                  <div className="h-[4.5px] w-full overflow-hidden rounded-full bg-slate-950/90 ring-1 ring-black/75 shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                                    <div
                                      className={`h-full transition-all duration-150 ${
                                        hpPct > 50
                                          ? 'bg-emerald-400'
                                          : hpPct > 25
                                            ? 'bg-amber-400'
                                            : 'bg-rose-500'
                                      }`}
                                      style={{ width: `${hpPct}%` }}
                                    />
                                  </div>
                                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-950/90 ring-1 ring-black/75">
                                    <div
                                      className={`h-full transition-all duration-150 ${
                                        energyPct >= 100 && !isDead
                                          ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-300'
                                          : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                                      }`}
                                      style={{ width: `${energyPct}%` }}
                                    />
                                  </div>
                                </div>
                              </button>

                              {/* PART 2: 2 Compact Square Skill Buttons Stacked Vertically (S1 Top, S2 Bottom) */}
                              <div className="ml-0.5 flex flex-col gap-[2px] self-start pt-[2px]">
                                {/* Skill 1 */}
                                <button
                                  type="button"
                                  disabled={isDead || (!s1Ready && s1QueuedIdx === -1)}
                                  onClick={() => {
                                    if (s1QueuedIdx !== -1) {
                                      handleRemoveQueuedSkill(skillQueueHud[s1QueuedIdx].id);
                                      return;
                                    }
                                    handleTurnActionButton(slotIdx, 'ACTIVE_1');
                                  }}
                                  title={
                                    s1QueuedIdx !== -1
                                      ? `${liveUnit.activeSkillNameThai} (อยู่ในคิว #${s1QueuedIdx + 1} · แตะเพื่อยกเลิก)`
                                      : `${liveUnit.activeSkillNameThai}${s1Cd > 0 ? ` (CD ${s1Cd})` : ''}`
                                  }
                                  className={`relative flex items-center justify-center rounded-[6px] transition ${
                                    s1QueuedIdx !== -1
                                      ? 'cursor-pointer ring-2 ring-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.7)]'
                                      : s1Ready
                                        ? 'cursor-pointer hover:brightness-115 active:scale-95'
                                        : 'cursor-not-allowed opacity-60 grayscale'
                                  }`}
                                >
                                  <SkillIcon
                                    element={def.element}
                                    rpgClass={HERO_CHARACTER_DATA[def.id]?.rpgClass}
                                    slot="active1"
                                    skill={HERO_CHARACTER_DATA[def.id]?.skills.activeSkill1}
                                    size={skillBtnPx}
                                  />
                                  {!isDead && s1Cd > 0 && s1QueuedIdx === -1 && (
                                    <span className="absolute inset-0 flex items-center justify-center rounded-[6px] bg-black/72 font-mono text-[10.5px] font-black text-white tabular-nums">
                                      {s1Cd}
                                    </span>
                                  )}
                                  {s1QueuedIdx !== -1 && (
                                    <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-cyan-300 px-0.5 font-mono text-[8px] font-black text-slate-950 shadow">
                                      {s1QueuedIdx + 1}
                                    </span>
                                  )}
                                </button>

                                {/* Skill 2 */}
                                <button
                                  type="button"
                                  disabled={isDead || (!s2Ready && s2QueuedIdx === -1)}
                                  onClick={() => {
                                    if (s2QueuedIdx !== -1) {
                                      handleRemoveQueuedSkill(skillQueueHud[s2QueuedIdx].id);
                                      return;
                                    }
                                    handleTurnActionButton(slotIdx, 'ACTIVE_2');
                                  }}
                                  title={
                                    s2QueuedIdx !== -1
                                      ? `${liveUnit.activeSkill2NameThai} (อยู่ในคิว #${s2QueuedIdx + 1} · แตะเพื่อยกเลิก)`
                                      : `${liveUnit.activeSkill2NameThai}${s2Cd > 0 ? ` (CD ${s2Cd})` : ''}`
                                  }
                                  className={`relative flex items-center justify-center rounded-[6px] transition ${
                                    s2QueuedIdx !== -1
                                      ? 'cursor-pointer ring-2 ring-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.7)]'
                                      : s2Ready
                                        ? 'cursor-pointer hover:brightness-115 active:scale-95'
                                        : 'cursor-not-allowed opacity-60 grayscale'
                                  }`}
                                >
                                  <SkillIcon
                                    element={def.element}
                                    rpgClass={HERO_CHARACTER_DATA[def.id]?.rpgClass}
                                    slot="active2"
                                    skill={HERO_CHARACTER_DATA[def.id]?.skills.activeSkill2}
                                    size={skillBtnPx}
                                  />
                                  {!isDead && s2Cd > 0 && s2QueuedIdx === -1 && (
                                    <span className="absolute inset-0 flex items-center justify-center rounded-[6px] bg-black/72 font-mono text-[10.5px] font-black text-white tabular-nums">
                                      {s2Cd}
                                    </span>
                                  )}
                                  {s2QueuedIdx !== -1 && (
                                    <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-violet-300 px-0.5 font-mono text-[8px] font-black text-slate-950 shadow">
                                      {s2QueuedIdx + 1}
                                    </span>
                                  )}
                                </button>
                              </div>

                              {/* PART 3: Separate Larger Ornate Circular Ultimate Button (~1.35x stacked skill size) */}
                              <button
                                type="button"
                                disabled={isDead || (!ultReady && ultQueuedIdx === -1)}
                                onClick={() => {
                                  if (ultQueuedIdx !== -1) {
                                    handleRemoveQueuedSkill(skillQueueHud[ultQueuedIdx].id);
                                    return;
                                  }
                                  handleTurnActionButton(slotIdx, 'ULTIMATE');
                                }}
                                title={
                                  ultQueuedIdx !== -1
                                    ? `${liveUnit.ultimateNameThai} (อยู่ในคิว #${ultQueuedIdx + 1} · แตะเพื่อยกเลิก)`
                                    : ultReady
                                      ? `${liveUnit.ultimateNameThai} (ULTIMATE พร้อมใช้!)`
                                      : `${liveUnit.ultimateNameThai} (พลังงาน ${energyPct}%)`
                                }
                                className={`relative ml-1 flex shrink-0 items-center justify-center self-center -mt-2 rounded-full transition ${
                                  ultQueuedIdx !== -1
                                    ? 'cursor-pointer ring-2 ring-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.9)]'
                                    : ultReady
                                      ? 'animate-pulse cursor-pointer drop-shadow-[0_0_10px_rgba(251,191,36,0.85)] hover:scale-105 active:scale-95'
                                      : 'cursor-not-allowed opacity-70 grayscale-[45%]'
                                }`}
                              >
                                <SkillIcon
                                  element={def.element}
                                  rpgClass={HERO_CHARACTER_DATA[def.id]?.rpgClass}
                                  slot="ultimate"
                                  skill={HERO_CHARACTER_DATA[def.id]?.skills.ultimate}
                                  shape="circle"
                                  readyGlow={ultReady || ultQueuedIdx !== -1}
                                  size={ultBtnPx}
                                />
                                {!isDead && !ultReady && ultQueuedIdx === -1 && (
                                  <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/92 px-1 font-mono text-[7px] font-black leading-[10px] text-amber-200 tabular-nums">
                                    {energyPct}%
                                  </span>
                                )}
                                {ultQueuedIdx !== -1 && (
                                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-300 px-0.5 font-mono text-[8.5px] font-black text-slate-950 shadow">
                                    {ultQueuedIdx + 1}
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setBottomSkillDockOpen(true);
                      }}
                      className="pointer-events-auto inline-flex min-h-[36px] items-center gap-1 rounded-full border border-amber-300/45 bg-slate-950/65 px-3 py-1 text-[10.5px] font-extrabold text-amber-100 shadow-lg backdrop-blur-xs hover:border-amber-300"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>{L(`แสดงทีม (${profile.equippedSquad.length})`, `Party (${profile.equippedSquad.length})`)}</span>
                    </button>
                  )}
                </div>

                {/* 2. BOTTOM-RIGHT COMPACT CONTROL BAR (AUTO/MANUAL, Speed, Formation, Battle Info, Settings) */}
                <div className="pointer-events-auto relative flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-slate-950/86 px-1.5 py-1 shadow-[0_10px_28px_rgba(0,0,0,0.82)] backdrop-blur-md">
                  {/* Upward Expandable Battle Settings Popover */}
                  {extraBattleControlsOpen && (
                    <div className="absolute right-0 bottom-full mb-2 w-52 rounded-2xl border border-white/15 bg-slate-950/95 p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.9)] backdrop-blur-md">
                      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5 text-[10px] font-bold text-slate-300">
                        <span>{L('ตั้งค่าการต่อสู้', 'Battle Settings')}</span>
                        <button
                          type="button"
                          onClick={() => setExtraBattleControlsOpen(false)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Language Selector inside Settings */}
                      <div className="mb-2 flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/80 px-2 py-1">
                        <span className="text-[10px] font-bold text-slate-300">
                          {L('ภาษา / Lang', 'Language')}
                        </span>
                        <LanguageToggleButton
                          size="sm"
                          onChange={(nextLang) => {
                            setLang(nextLang);
                            setProfile((prev) => {
                              const updated: PlayerProfile = {
                                ...prev,
                                settings: { ...prev.settings, language: nextLang },
                              };
                              profileRef.current = updated;
                              return updated;
                            });
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setProfile((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, ultimateCutIn: !prev.settings.ultimateCutIn },
                            }));
                          }}
                          className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 ${
                            profile.settings.ultimateCutIn
                              ? 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-100'
                              : 'border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <Clapperboard className="h-3 w-3 shrink-0" />
                          <span>{L('คัตอิน', 'Cut-In')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleAutoNextStage}
                          className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 ${
                            profile.settings.autoNextStage
                              ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                              : 'border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <SkipForward className="h-3 w-3 shrink-0" />
                          <span>{L('ด่านถัดไป', 'Auto Next')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleAutoRepeatStage}
                          className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 ${
                            profile.settings.autoRepeatStage
                              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                              : 'border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <Repeat className="h-3 w-3 shrink-0" />
                          <span>{L('เล่นซ้ำ', 'Repeat')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleActiveAfkMode}
                          className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 ${
                            activeAfkMode
                              ? 'border-amber-300/80 bg-amber-500/25 text-amber-100'
                              : 'border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>AFK</span>
                        </button>

                        {activeAfkMode && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setExtraBattleControlsOpen(false);
                              setOledSlidePct(0);
                              setOledDimmerOpen(true);
                            }}
                            className="col-span-2 flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-indigo-400/70 bg-indigo-950/75 text-indigo-100"
                          >
                            <Moon className="h-3 w-3 shrink-0" />
                            <span>{L('โหมดจอดำ OLED', 'OLED Saver')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setExtraBattleControlsOpen(false);
                            openingStoryPendingTutorialRef.current = false;
                            setOpeningStoryOpen(true);
                          }}
                          className="col-span-2 flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-purple-400/50 bg-purple-950/55 px-1.5 text-purple-100 transition hover:border-purple-300"
                        >
                          <Clapperboard className="h-3 w-3 shrink-0 text-amber-300" />
                          <span>{L('ดูเนื้อเรื่องเปิดเกม', 'Replay Prologue')}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* AUTO / MANUAL Toggle (Locked until Story Stage 3-6) */}
                  <button
                    type="button"
                    onClick={handleToggleAutoBattle}
                    title={
                      autoSpeedUnlocked
                        ? L('สลับโหมด AUTO / MANUAL', 'Toggle AUTO / MANUAL')
                        : L('ปลดล็อกเมื่อผ่านด่านสตอรี่ 3-6', 'Unlocks after clearing Story Stage 3-6')
                    }
                    className={`flex min-h-[36px] items-center justify-center gap-1 rounded-full border px-2 text-[10px] font-black transition sm:min-h-[38px] sm:px-2.5 sm:text-[10.5px] ${
                      !autoSpeedUnlocked
                        ? 'border-slate-600/70 bg-slate-900/90 text-slate-400 hover:border-amber-400/50'
                        : profile.settings.autoBattle
                          ? 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100'
                          : 'border-amber-400/75 bg-amber-500/25 text-amber-100'
                    }`}
                  >
                    {!autoSpeedUnlocked ? (
                      <Lock className="h-3 w-3 shrink-0 text-amber-300/90" />
                    ) : (
                      <Bot className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{autoSpeedUnlocked && profile.settings.autoBattle ? 'AUTO' : 'MANUAL'}</span>
                  </button>

                  {/* 1x / 2x Speed (Locked at 1x until Story Stage 3-6) */}
                  <button
                    type="button"
                    onClick={handleToggleBattleSpeed}
                    title={
                      autoSpeedUnlocked
                        ? L('สลับความเร็ว 1x / 2x', 'Toggle 1x / 2x Speed')
                        : L('ปลดล็อกเมื่อผ่านด่านสตอรี่ 3-6', 'Unlocks after clearing Story Stage 3-6')
                    }
                    className={`flex min-h-[36px] items-center justify-center gap-0.5 rounded-full border px-2 font-mono text-[10px] font-black tabular-nums transition sm:min-h-[38px] sm:px-2.5 sm:text-[10.5px] ${
                      !autoSpeedUnlocked
                        ? 'border-slate-600/70 bg-slate-900/90 text-slate-400 hover:border-amber-400/50'
                        : profile.settings.speed >= 2
                          ? 'border-amber-300/80 bg-amber-500/25 text-amber-100'
                          : 'border-white/20 bg-slate-900 text-slate-200'
                    }`}
                  >
                    {!autoSpeedUnlocked ? (
                      <Lock className="h-3 w-3 shrink-0 text-amber-300/90" />
                    ) : (
                      <FastForward className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{autoSpeedUnlocked && profile.settings.speed >= 2 ? '2x' : '1x'}</span>
                  </button>

                  {/* Formation */}
                  <button
                    type="button"
                    onClick={cycleFormation}
                    title={L('สลับรูปแบบการจัดทัพ (2-3 / 3-2 / 1-4 / 4-1)', 'Cycle Formation (2-3 / 3-2 / 1-4 / 4-1)')}
                    className="flex min-h-[36px] items-center justify-center gap-1 rounded-full border border-indigo-400/50 bg-indigo-950/60 px-2 font-mono text-[10px] font-black text-indigo-200 transition hover:bg-indigo-900/60 sm:min-h-[38px] sm:px-2.5"
                  >
                    <Shield className="h-3.5 w-3.5 shrink-0" />
                    <span>{curFormation}</span>
                  </button>

                  {/* Battle Info Inspection Modal Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playModalOpen();
                      handleOpenBattleInfo();
                    }}
                    title={L('ข้อมูลต่อสู้ (ตรวจสอบค่าพลังและบัพ/ดีบัพแบบเรียลไทม์)', 'Battle Info (Live Stats & Buffs/Debuffs)')}
                    aria-label={L('เปิดหน้าต่างข้อมูลต่อสู้', 'Open Battle Info')}
                    className={`flex min-h-[36px] items-center justify-center gap-1 rounded-full border px-2 text-[10px] font-black transition sm:min-h-[38px] sm:px-2.5 ${
                      battleInfoOpen
                        ? 'border-sky-300/85 bg-sky-500/25 text-sky-100'
                        : 'border-sky-400/45 bg-sky-950/60 text-sky-200 hover:bg-sky-900/60 hover:text-white'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden md:inline">{L('ข้อมูล', 'Info')}</span>
                  </button>

                  {/* Settings Popover Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setExtraBattleControlsOpen((v) => !v);
                    }}
                    title="ตั้งค่าเพิ่มเติม (คัตอิน, ด่านถัดไป, เล่นซ้ำ, AFK)"
                    aria-label="ตั้งค่าการต่อสู้เพิ่มเติม"
                    className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border transition sm:min-h-[38px] sm:min-w-[38px] ${
                      extraBattleControlsOpen
                        ? 'border-amber-300/80 bg-amber-500/25 text-amber-100'
                        : 'border-white/15 bg-slate-900 text-slate-200 hover:text-white'
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Compact & Slim Top-Center Floating Boss HP Bar (<52px tall, clear of 48px Top Bar & Right Timeline) */}
          {bossHud && activeTab === 'Play' && (
            <div className="pointer-events-none absolute top-[52px] left-[calc(50%-22px)] z-20 w-[min(48vw,430px)] -translate-x-1/2">
              <div className="flex items-center gap-2 rounded-xl border border-amber-300/35 bg-slate-950/65 px-2.5 py-1 shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-xs">
                {/* Small 32px Circular Boss Emblem / Portrait */}
                <div
                  className="relative flex h-[32px] w-[32px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-300/75 bg-slate-900/90 shadow-[0_0_8px_rgba(251,191,36,0.35)]"
                  style={{ borderColor: `${ELEMENT_INFO[bossHud.element].colorHex}cc` }}
                >
                  <BossIdlePreview
                    element={bossHud.element}
                    size={30}
                    frameCol={0}
                    animated={false}
                  />
                </div>

                {/* Right: Single-line Name+HP, Slim Crimson HP Bar (50% marker), Razor-thin Rage Bar */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 leading-none">
                    <div className="flex min-w-0 items-center gap-1">
                      <GlowingElementOrb element={bossHud.element} size={11} />
                      <span className="truncate font-display text-[11px] font-bold text-[#FFF2CC] sm:text-xs">
                        {bossHud.nameThai}
                      </span>
                      {bossHud.enrageTier > 0 && (
                        <span className="shrink-0 rounded bg-rose-500/30 px-1 font-mono text-[8.5px] font-black text-rose-200 tabular-nums">
                          Lv.{bossHud.enrageTier}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold tabular-nums">
                      {bossHud.shieldHp > 0 && (
                        <span className="flex items-center gap-0.5 text-amber-200">
                          <Shield className="h-2.5 w-2.5 text-amber-300" />
                          {formatCompactHp(bossHud.shieldHp)}
                        </span>
                      )}
                      <span className="text-rose-100">
                        {formatCompactHp(bossHud.hp)} / {formatCompactHp(bossHud.maxHP)}
                      </span>
                    </div>
                  </div>

                  {/* Slim Crimson HP Bar with subtle 50% phase tick marker */}
                  <div className="relative mt-[3px] h-[10px] w-full overflow-hidden rounded-full border border-amber-300/45 bg-black/75">
                    <div
                      className="h-full bg-gradient-to-r from-[#9F1239] via-[#E11D48] to-[#FB7185] transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHP)) * 100))}%`,
                      }}
                    />
                    {bossHud.shieldHp > 0 && bossHud.maxShieldHp > 0 && (
                      <div
                        className="absolute inset-y-0 right-0 bg-gradient-to-l from-[#FFF2CC] to-[#E6C786]/80 transition-all duration-150"
                        style={{
                          width: `${Math.max(2, Math.min(100, (bossHud.shieldHp / Math.max(1, bossHud.maxHP)) * 100))}%`,
                        }}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-white/70"
                    />
                  </div>

                  {/* Razor-thin Rage / Phase Bar directly underneath */}
                  <div className="mt-[3px] h-[4px] w-full overflow-hidden rounded-full bg-black/70">
                    <div
                      className={`h-full transition-all duration-150 ${
                        bossHud.bossGauge >= 80
                          ? 'animate-pulse bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500'
                          : 'bg-gradient-to-r from-amber-600 to-amber-300'
                      }`}
                      style={{ width: `${bossHud.bossGauge}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Top-Center Global World Boss 60-Second Raid HUD (Safe below 48px Top Bar & clear of Right Timeline) */}
          {mode === 'WorldBoss' && worldBossHud && activeTab === 'Play' && (
            <div className="pointer-events-none absolute top-[54px] left-[calc(50%-22px)] z-20 w-[min(calc(100%-190px),520px)] -translate-x-1/2">
              <div className="pointer-events-auto relative overflow-hidden rounded-xl border-2 border-fuchsia-400/75 bg-gradient-to-b from-[#1A0826]/95 via-[#0E071B]/95 to-[#160722]/95 px-3.5 py-2.5 shadow-[0_12px_36px_rgba(147,51,234,0.45)] backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="rounded border border-rose-400/70 bg-rose-600/30 px-1.5 py-0.5 font-mono text-[9.5px] font-black tracking-wider text-rose-200 uppercase">
                      WORLD BOSS
                    </span>
                    <span className="truncate font-display text-xs font-extrabold text-fuchsia-100 sm:text-sm">
                      {WORLD_BOSS_CONFIG.nameThai}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {worldBossHud.enrageStacks > 0 && (
                      <span className="inline-flex animate-pulse items-center gap-1 rounded-md border border-rose-400/80 bg-rose-600/35 px-1.5 py-0.5 font-mono text-[10px] font-black text-rose-100">
                        <span>คลั่ง ×{worldBossHud.enrageStacks}</span>
                        <span className="text-amber-200">+{worldBossHud.enrageStacks * 25}% ATK</span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-black tabular-nums ${
                        worldBossHud.timeLeft <= 10
                          ? 'animate-pulse border-rose-400 bg-rose-600/35 text-rose-100'
                          : 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        00:{String(Math.ceil(worldBossHud.timeLeft)).padStart(2, '0')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        handleSwitchMode('Campaign');
                        setActiveTab('Events');
                      }}
                      className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 transition hover:border-rose-400/60 hover:bg-rose-500/25 hover:text-white"
                    >
                      ถอยทัพ
                    </button>
                  </div>
                </div>

                {/* Global Shared HP Bar */}
                <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-sm border border-fuchsia-400/60 bg-[#090311] shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-purple-700 via-fuchsia-600 to-rose-500 transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (worldBossHud.hp / Math.max(1, worldBossHud.maxHp)) * 100))}%`,
                    }}
                  />
                </div>

                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] font-bold tabular-nums">
                  <span className="text-fuchsia-200">
                    HP รวม: {worldBossHud.hp.toLocaleString()} / {worldBossHud.maxHp.toLocaleString()} (
                    {((worldBossHud.hp / Math.max(1, worldBossHud.maxHp)) * 100).toFixed(2)}%)
                  </span>
                  <span className="text-amber-300">
                    ดาเมจรอบนี้: {worldBossHud.damageDealt.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* World Boss Raid Result Modal */}
          {worldBossResultModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-sm">
              <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-fuchsia-400/75 bg-gradient-to-b from-[#1D0A2E] via-[#100A1F] to-[#0B0917] p-5 text-white shadow-[0_20px_60px_rgba(168,85,247,0.45)]">
                <div className="text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/50 bg-fuchsia-500/20 px-3 py-0.5 font-mono text-[10px] font-black tracking-widest text-fuchsia-200 uppercase">
                    {worldBossResultModal.bossDefeated
                      ? 'WORLD BOSS DEFEATED!'
                      : worldBossResultModal.squadWiped
                        ? 'SQUAD FALLEN'
                        : 'RAID TIME UP'}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-black text-amber-200">
                    {worldBossResultModal.bossDefeated
                      ? 'ปราบบอสโลกสำเร็จทั้งเซิร์ฟเวอร์!'
                      : 'สรุปผลการท้าทายบอสโลก'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    บันทึกดาเมจเข้าสู่กระดานจัดอันดับบอสโลกเรียบร้อยแล้ว
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">ดาเมจที่ทำได้รอบนี้</span>
                    <span className="font-mono text-base font-black text-amber-300 tabular-nums">
                      {worldBossResultModal.damageDealt.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">ดาเมจสะสมรวมรอบบอสนี้</span>
                    <span className="font-mono text-sm font-bold text-fuchsia-200 tabular-nums">
                      {worldBossResultModal.totalAccumulatedDamage.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                    <span className="text-slate-300">รางวัลเข้าร่วม (รับทันที)</span>
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-black text-cyan-300 tabular-nums">
                      <CurrencyKitIcon kind="gem" size={16} />+
                      {worldBossResultModal.gemsEarned.toLocaleString()} เพชร
                    </span>
                  </div>
                  <div className="border-t border-white/10 pt-2">
                    <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-slate-300 tabular-nums">
                      <span>HP บอสโลกคงเหลือ</span>
                      <span className="font-bold text-rose-300">
                        {worldBossResultModal.updatedCurrentHp.toLocaleString()} /{' '}
                        {worldBossResultModal.maxHp.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full bg-gradient-to-r from-purple-600 via-fuchsia-500 to-rose-500"
                        style={{
                          width: `${Math.max(0, Math.min(100, (worldBossResultModal.updatedCurrentHp / Math.max(1, worldBossResultModal.maxHp)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  {worldBossResultModal.updatedCurrentHp > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        void handleStartWorldBoss();
                      }}
                      className="rounded-xl border border-fuchsia-300/80 bg-gradient-to-r from-fuchsia-600 to-rose-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
                    >
                      ท้าทายอีกครั้ง (60 วิ)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setWorldBossResultModal(null);
                        handleSwitchMode('Campaign');
                        setActiveTab('Events');
                      }}
                      className="rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      ไปรับรางวัลปราบบอส!
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setWorldBossResultModal(null);
                      handleSwitchMode('Campaign');
                      setActiveTab('Events');
                    }}
                    className="rounded-xl border border-white/20 bg-slate-800/90 px-3 py-2.5 text-xs font-bold text-slate-100 transition hover:bg-slate-700"
                  >
                    กลับหน้าบอสโลก
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* World Boss Kill Chest Reward Celebration Modal */}
          {worldBossKillChestModal && HEROES[worldBossKillChestModal.heroId] && (() => {
            const rewardHero = HEROES[worldBossKillChestModal.heroId];
            const rarityMeta = RARITY_INFO[rewardHero.rarity];
            return (
              <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-950/88 p-3 backdrop-blur-md">
                <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-amber-300/85 bg-gradient-to-b from-[#2A1038] via-[#130C24] to-[#0B0A18] p-5 text-center text-white shadow-[0_24px_70px_rgba(251,191,36,0.4)]">
                  <div className="font-mono text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
                    WORLD BOSS KILL CHEST
                  </div>
                  <h3 className="mt-1 font-display text-xl font-black text-amber-100">
                    รางวัลปราบบอสโลกสำเร็จ!
                  </h3>

                  <div className="mt-4 flex items-center justify-center gap-4">
                    <div className="rounded-xl border border-cyan-400/50 bg-cyan-950/50 px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5 font-mono text-lg font-black text-cyan-200 tabular-nums">
                        <CurrencyKitIcon kind="gem" size={22} />+
                        {worldBossKillChestModal.gemsEarned.toLocaleString()}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-cyan-300">เพชรโบนัสปราบบอส</div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-amber-400/55 bg-slate-950/75 p-4">
                    <div className="mb-2 text-[11px] font-bold text-amber-200">
                      กล่องสุ่มฮีโร่ระดับ SSR – UR Limited
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex h-24 w-24 items-center justify-center rounded-xl border-2 border-amber-300/70 bg-gradient-to-b from-purple-950/80 to-slate-950 shadow-inner">
                        <PixelHeroSprite heroId={rewardHero.id} size={78} />
                      </div>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        <RarityBadge rarity={rewardHero.rarity} />
                        <span className="font-display text-base font-black text-white">
                          {rewardHero.nameThai}
                        </span>
                      </div>
                      <div className={`mt-1 text-xs font-bold ${rarityMeta.textClass}`}>
                        {worldBossKillChestModal.isNew
                          ? 'ปลดล็อกฮีโร่ใหม่เข้าร่วมทีมแล้ว!'
                          : `ได้รับชิ้นส่วนฮีโร่ +${worldBossKillChestModal.shardsGained} ชิ้น!`}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setWorldBossKillChestModal(null);
                    }}
                    className="mt-5 w-full rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 py-2.5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110"
                  >
                    ยอดเยี่ยม! เก็บรางวัล
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Crimson Boss Calamity Ultimate Warning Banner */}
          {bossWarning && (
            <div
              key={bossWarning.id}
              className="pointer-events-none absolute top-28 left-1/2 z-35 w-[min(92%,520px)] -translate-x-1/2 animate-pulse"
            >
              <div className="flex items-center justify-center gap-3 rounded-xl border border-[#E6C786]/85 bg-gradient-to-r from-[#3A0614]/95 via-[#6E0B22]/95 to-[#3A0614]/95 px-5 py-2.5 text-center shadow-[0_0_32px_rgba(244,63,94,0.65)]">
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#FFF2CC]" />
                <div>
                  <div className="font-display text-sm font-bold tracking-wide text-[#FFF2CC] sm:text-base">
                    คำเตือน: บอสกำลังใช้ท่าไม้ตาย!
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-white">
                    {bossWarning.bossNameThai} · {bossWarning.skillNameThai}
                  </div>
                </div>
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#FFF2CC]" />
              </div>
            </div>
          )}

          {/* Compact Winged VICTORY Boss Loot Summary Modal */}
          {raidVictoryLoot && activeTab === 'Play' && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060D]/82 p-2 sm:p-3 backdrop-blur-xs">
              <ChamferedModalFrame
                className="flex max-h-[85dvh] w-full max-w-lg flex-col"
                surfaceClassName="overflow-y-auto p-3.5 sm:p-4"
              >
                <WingedVictoryBanner
                  subtitle={`${raidVictoryLoot.bossNameThai} · Wave ${raidVictoryLoot.wave} พิชิตสำเร็จ!`}
                />

                {/* Compact Reward Grid */}
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <div
                    style={{ '--stagger-i': 0 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <GlowingElementOrb element={raidVictoryLoot.element} size={15} />
                      <span className="truncate">
                        {ELEMENT_INFO[raidVictoryLoot.element].stoneNameThai}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[#FFF2CC] tabular-nums">
                      +{raidVictoryLoot.stones.toLocaleString()}
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 1 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="gem" size={15} />
                      <span>เพชร</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-sky-200 tabular-nums">
                      +{raidVictoryLoot.gems.toLocaleString()}
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 2 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="gold" size={15} />
                      <span>ทอง</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[#E6C786] tabular-nums">
                      +{raidVictoryLoot.gold.toLocaleString()}
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 3 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <ItemKitIcon kind="crystal" size={15} />
                      <span className="truncate">หินสุ่มนิสัย</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-purple-200 tabular-nums">
                      +{raidVictoryLoot.traitTokens}
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 4 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="shard" size={15} />
                      <span>เศษดาว</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-fuchsia-200 tabular-nums">
                      +{raidVictoryLoot.starFragments}
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 5 } as React.CSSProperties}
                    className="ui-card-stagger rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2"
                  >
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <img
                        src={ITEM_ICON_URLS.enhanceStone}
                        alt="หินตีบวกพื้นฐาน"
                        referrerPolicy="no-referrer"
                        className="pixelated h-4 w-4 object-contain"
                      />
                      <span className="truncate">หินตีบวก</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-amber-200 tabular-nums">
                      +{2 + Math.floor(raidVictoryLoot.wave / 5)}
                    </div>
                  </div>
                </div>

                {/* Mutually Exclusive Auto-Stage Toggles + Countdown Indicator */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleAutoNextStage}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        profile.settings.autoNextStage
                          ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-100'
                          : 'border-white/15 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <SkipForward className="h-3 w-3" />
                      <span>ด่านถัดไปอัตโนมัติ</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleAutoRepeatStage}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        profile.settings.autoRepeatStage
                          ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-100'
                          : 'border-white/15 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Repeat className="h-3 w-3" />
                      <span>เล่นซ้ำด่านนี้อัตโนมัติ</span>
                    </button>
                  </div>
                  {(profile.settings.autoNextStage || profile.settings.autoRepeatStage) && (
                    <span className="animate-pulse font-mono text-[10px] font-bold text-amber-200">
                      {profile.settings.autoRepeatStage
                        ? `เล่นซ้ำ W.${raidVictoryLoot.wave} ใน 1.5s...`
                        : `ไป W.${raidVictoryLoot.wave + 1} ใน 1.5s...`}
                    </span>
                  )}
                </div>

                {/* Compact Action Buttons */}
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      handleStartElementalRaid(
                        raidVictoryLoot.element,
                        raidVictoryLoot.wave + 1
                      );
                    }}
                  >
                    <span className="truncate">Wave {raidVictoryLoot.wave + 1}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#FFF2CC]" />
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px] text-sky-200"
                    onClick={() => {
                      soundFX.playUiClick();
                      handleStartElementalRaid(
                        raidVictoryLoot.element,
                        raidVictoryLoot.wave
                      );
                    }}
                  >
                    <RefreshCw className="h-3 w-3 shrink-0 text-sky-300" />
                    <span className="truncate">ฟาร์ม W.{raidVictoryLoot.wave}</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      clearAutoStageTimer();
                      soundFX.playModalOpen();
                      setRaidVictoryLoot(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3 w-3 shrink-0 text-[#E6C786]" />
                    <span className="truncate">เลือกโหมด</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Light Evolution Dungeon Victory Loot Modal */}
          {evoDungeonVictory && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080F]/82 p-3 backdrop-blur-xs">
              <ChamferedModalFrame className="relative w-full max-w-md p-3.5 shadow-[0_0_44px_rgba(251,191,36,0.45)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelUiIcon src={UI_ICON_URLS.evoDungeon} alt="ดันอีโวธาตุแสง" size={32} />
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                        LIGHT EVOLUTION DUNGEON · CLEARED 3/3
                      </div>
                      <h3 className="truncate font-display text-sm font-black text-[#FFF2CC]">
                        พิชิตดันอีโวธาตุแสงสำเร็จ!
                      </h3>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/50 bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                    <PixelUiIcon src={UI_ICON_URLS.evoKey} alt="กุญแจอีโว" size={14} />
                    {evoDungeonVictory.keysLeft}/{EVO_KEY_MAX}
                  </span>
                </div>

                {/* Featured Loot Banner: Goku Evolution Stones x40 */}
                <div className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-[#3B1712]/90 via-[#2C1628]/90 to-[#14172D]/95 p-3 shadow-[0_0_24px_rgba(251,191,36,0.22)]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-300/75 bg-amber-950/70 shadow-[0_0_16px_rgba(244,63,94,0.45)]">
                        <PixelUiIcon
                          src={UI_ICON_URLS.evoStoneGoku}
                          alt="หินอีโวโกคู"
                          size={38}
                        />
                      </div>
                      <div>
                        <div className="font-display text-xs font-extrabold text-amber-200">
                          หินอีโวโกคู (Goku Evo Stone)
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-300 tabular-nums">
                          สะสมแล้ว {evoDungeonVictory.totalStones.toLocaleString()} / 2,000 ชิ้น
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-xl font-black text-amber-300 tabular-nums drop-shadow">
                      +{evoDungeonVictory.stones}
                    </div>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2.5 py-2">
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="gold" size={14} />
                      <span>ทองที่ได้รับ</span>
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[#FFF2CC] tabular-nums">
                      +{evoDungeonVictory.gold.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2.5 py-2">
                    <div className="text-[10px] text-slate-300">EXP ทีม</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                      +{evoDungeonVictory.exp.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={handleToggleAutoRepeatStage}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      profile.settings.autoRepeatStage
                        ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-100'
                        : 'border-white/15 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <Repeat className="h-3 w-3" />
                    <span>เล่นซ้ำด่านนี้อัตโนมัติ</span>
                  </button>
                  {profile.settings.autoRepeatStage && evoDungeonVictory.keysLeft > 0 && (
                    <span className="animate-pulse font-mono text-[10px] font-bold text-cyan-200">
                      เริ่มรอบใหม่อัตโนมัติใน 1.5s...
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      const ok = handleStartLightEvoDungeon();
                      if (!ok) {
                        setEvoDungeonVictory(null);
                        setActiveTab('Modes');
                      }
                    }}
                  >
                    <RefreshCw className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {evoDungeonVictory.keysLeft > 0 ? 'ลงดันอีกรอบ' : 'ซื้อกุญแจ'}
                    </span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px] text-amber-200"
                    onClick={() => {
                      clearAutoStageTimer();
                      soundFX.playModalOpen();
                      setEvoDungeonVictory(null);
                      setActiveTab('Heroes');
                    }}
                  >
                    <span className="truncate">ไปหน้าอีโว</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      clearAutoStageTimer();
                      soundFX.playModalOpen();
                      setEvoDungeonVictory(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3 w-3 shrink-0 text-[#E6C786]" />
                    <span className="truncate">เลือกโหมด</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Equipment Farming Dungeon Victory Loot Modal */}
          {gearDungeonVictory && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080F]/82 p-3 backdrop-blur-xs">
              <ChamferedModalFrame className="relative w-full max-w-md p-3.5 shadow-[0_0_44px_rgba(56,189,248,0.4)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelUiIcon src={UI_ICON_URLS.bag} alt="คลังแสงโบราณ" size={32} />
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-sky-300 uppercase">
                        ANCIENT ARMORY · CLEARED 3/3
                      </div>
                      <h3 className="truncate font-display text-sm font-black text-[#FFF2CC]">
                        พิชิต {gearDungeonVictory.titleThai} สำเร็จ!
                      </h3>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/50 bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                    <PixelUiIcon src={UI_ICON_URLS.evoKey} alt="กุญแจดันเจี้ยน" size={14} />
                    {gearDungeonVictory.keysLeft}/{EVO_KEY_MAX}
                  </span>
                </div>

                {/* Dropped Equipment List */}
                <div className="space-y-1.5 rounded-xl border border-sky-400/45 bg-slate-900/85 p-2.5">
                  <div className="text-[10.5px] font-bold text-sky-200">อุปกรณ์ที่ได้รับเข้ากระเป๋า:</div>
                  {gearDungeonVictory.droppedGearTemplateIds.map((tplId, idx) => {
                    const tpl = GEAR_TEMPLATES[tplId];
                    if (!tpl) return null;
                    const gRarity = GEAR_RARITY_INFO[tpl.rarity];
                    return (
                      <div
                        key={`${tplId}-${idx}`}
                        className={`flex items-center gap-2.5 rounded-lg border bg-slate-950/85 px-2.5 py-1.5 ${gRarity.borderClass}`}
                      >
                        <ItemSheetIcon
                          slice={tpl.iconSlice}
                          iconUrl={tpl.iconUrl}
                          rarity={tpl.rarity}
                          size={38}
                          alt={tpl.nameThai}
                        />
                        <div className="min-w-0 flex-1">
                          <div className={`truncate font-display text-xs font-extrabold ${gRarity.textClass}`}>
                            [{tpl.rarity}] {tpl.nameThai}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">{tpl.descriptionThai}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="gold" size={13} />
                      <span>ทอง</span>
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[#FFF2CC] tabular-nums">
                      +{gearDungeonVictory.gold.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="text-[10px] text-slate-300">EXP ทีม</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                      +{gearDungeonVictory.exp.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="text-[10px] text-slate-300">หินตีบวก</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-amber-300 tabular-nums">
                      +{gearDungeonVictory.enhanceStones}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={handleToggleAutoRepeatStage}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      profile.settings.autoRepeatStage
                        ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-100'
                        : 'border-white/15 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <Repeat className="h-3 w-3" />
                    <span>เล่นซ้ำด่านนี้อัตโนมัติ</span>
                  </button>
                  {profile.settings.autoRepeatStage && gearDungeonVictory.keysLeft > 0 && (
                    <span className="animate-pulse font-mono text-[10px] font-bold text-cyan-200">
                      เริ่มรอบใหม่อัตโนมัติใน 1.5s...
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      const ok = handleStartGearDungeon(gearDungeonVictory.tier);
                      if (!ok) {
                        setGearDungeonVictory(null);
                        setActiveTab('Modes');
                      }
                    }}
                  >
                    <RefreshCw className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {gearDungeonVictory.keysLeft > 0 ? 'ลงดันอีกรอบ' : 'ซื้อกุญแจ'}
                    </span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px] text-sky-200"
                    onClick={() => {
                      clearAutoStageTimer();
                      soundFX.playConfirmChime();
                      const tier = gearDungeonVictory.tier;
                      setGearDungeonVictory(null);
                      handleSweepGearDungeon(tier);
                    }}
                  >
                    <span className="truncate">กวาดล้างทันที</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      clearAutoStageTimer();
                      soundFX.playModalOpen();
                      setGearDungeonVictory(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3 w-3 shrink-0 text-[#E6C786]" />
                    <span className="truncate">เลือกโหมด</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Boss Raid & Element Dungeon Victory Loot Modal */}
          {pveVictoryModal && activeTab === 'Play' && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060D]/82 p-3 backdrop-blur-xs">
              <ChamferedModalFrame
                className="flex max-h-[88dvh] w-full max-w-lg flex-col"
                surfaceClassName="overflow-y-auto p-4"
              >
                <WingedVictoryBanner subtitle={pveVictoryModal.subtitleThai} />
                <div className="mt-1 text-center font-display text-sm font-black text-[#FFF2CC]">
                  {pveVictoryModal.titleThai}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                    <div className="text-[10px] text-slate-300">ทอง</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-[#FFF2CC] tabular-nums">
                      +{pveVictoryModal.gold.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                    <div className="text-[10px] text-slate-300">เพชร</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-sky-200 tabular-nums">
                      +{pveVictoryModal.gems.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                    <div className="text-[10px] text-slate-300">หินตีบวก</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-amber-300 tabular-nums">
                      +{pveVictoryModal.enhanceStones}
                    </div>
                  </div>
                </div>

                {(pveVictoryModal.elementalStoneCount ?? 0) > 0 && pveVictoryModal.elementalStoneElement && (
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-400/30 bg-emerald-950/35 px-3 py-1.5 text-xs font-bold text-emerald-200">
                    <span>{ELEMENT_INFO[pveVictoryModal.elementalStoneElement].stoneNameThai}</span>
                    <span className="font-mono tabular-nums">+{pveVictoryModal.elementalStoneCount}</span>
                  </div>
                )}

                {pveVictoryModal.limitedTickets > 0 && (
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-fuchsia-400/40 bg-fuchsia-950/35 px-3 py-1.5 text-xs font-bold text-fuchsia-200">
                    <span>ตั๋วอัญเชิญลิมิเต็ด</span>
                    <span className="font-mono tabular-nums">+{pveVictoryModal.limitedTickets}</span>
                  </div>
                )}

                {pveVictoryModal.droppedRpgEquipment.length > 0 && (
                  <div className="mt-2.5 space-y-1.5 rounded-xl border border-sky-400/40 bg-slate-900/85 p-2.5">
                    <div className="text-[10.5px] font-bold text-sky-200">
                      อุปกรณ์ 6 ช่องที่ดรอป:
                    </div>
                    {pveVictoryModal.droppedRpgEquipment.map((eq) => (
                      <div
                        key={eq.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/85 px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white">
                            [{eq.rarity}] {eq.nameThai}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {EQUIPMENT_SETS[eq.setId]?.nameThai ?? eq.setId} · {EQUIPMENT_SLOT_META[eq.slot]?.labelThai ?? eq.slot}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full min-h-[44px] py-2 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      if (pveVictoryModal.mode === 'BossRaid' && pveVictoryModal.bossRaidId) {
                        handleStartBossRaid(pveVictoryModal.bossRaidId, pveVictoryModal.difficulty);
                      } else if (
                        pveVictoryModal.mode === 'ElementDungeon' &&
                        pveVictoryModal.elementDungeonElement
                      ) {
                        handleStartElementDungeon(
                          pveVictoryModal.elementDungeonElement,
                          pveVictoryModal.difficulty
                        );
                      }
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">ลุยอีกรอบ</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full min-h-[44px] py-2 px-2 text-[11px] text-amber-200"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setPveVictoryModal(null);
                      setActiveTab('Heroes');
                    }}
                  >
                    <span className="truncate">อัปเกรดทีม</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full min-h-[44px] py-2 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setPveVictoryModal(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3.5 w-3.5 shrink-0 text-[#E6C786]" />
                    <span className="truncate">เลือกโหมด</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Story Mode Victory / Defeat Summary + 1.5s Auto Banner */}
          {storyOutcomeModal && activeTab === 'Play' && (
            storyOutcomeModal.kind === 'victory' && storyOutcomeModal.autoCountdownKind ? (
              <div className="pointer-events-none absolute top-14 left-1/2 z-40 w-[min(92%,460px)] -translate-x-1/2">
                <div className="pointer-events-auto rounded-2xl border border-amber-300/80 bg-[#0B1022]/92 px-4 py-3 text-center shadow-[0_0_32px_rgba(251,191,36,0.35)] backdrop-blur-md">
                  <WingedVictoryBanner
                    subtitle={`ผ่านด่าน ${storyOutcomeModal.stageId} (${DIFFICULTY_CONFIGS[storyOutcomeModal.difficulty].shortThai}) · ${storyOutcomeModal.chapterTitleThai}`}
                  />
                  {storyOutcomeModal.starsEarned && (
                    <div className="mt-1.5 flex items-center justify-center gap-1">
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx <= (storyOutcomeModal.starsEarned ?? 0)
                              ? 'fill-amber-400 text-amber-300'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-bold">
                    <span className="rounded-full border border-amber-400/35 bg-amber-950/55 px-2 py-0.5 text-amber-200">
                      +{storyOutcomeModal.gold.toLocaleString()} ทอง
                    </span>
                    {storyOutcomeModal.gems > 0 && (
                      <span className="rounded-full border border-sky-400/40 bg-sky-950/60 px-2 py-0.5 text-sky-200">
                        +{storyOutcomeModal.gems.toLocaleString()} เพชร
                      </span>
                    )}
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-950/55 px-2 py-0.5 text-emerald-200">
                      +{storyOutcomeModal.exp.toLocaleString()} EXP
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="animate-pulse font-display text-xs font-extrabold text-emerald-300">
                      {storyOutcomeModal.autoCountdownKind === 'repeat'
                        ? L(
                            `กำลังเล่นซ้ำด่าน ${storyOutcomeModal.stageId} ใน 1.5 วิ...`,
                            `Repeating Stage ${storyOutcomeModal.stageId} in 1.5s...`
                          )
                        : L(
                            `กำลังไปด่าน ${storyOutcomeModal.nextChapter}-${storyOutcomeModal.nextStage} ใน 1.5 วิ...`,
                            `Advancing to ${storyOutcomeModal.nextChapter}-${storyOutcomeModal.nextStage} in 1.5s...`
                          )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (storyOutcomeModal.autoCountdownKind === 'repeat') {
                          handleToggleAutoRepeatStage();
                        } else {
                          handleToggleAutoNextStage();
                        }
                      }}
                      className="rounded-full border border-white/20 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:border-amber-300"
                    >
                      {L('หยุดอัตโนมัติ', 'Stop Auto')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060D]/82 p-3 backdrop-blur-xs">
                <ChamferedModalFrame className="w-full max-w-md p-4">
                  {storyOutcomeModal.kind === 'victory' ? (
                    <>
                      <WingedVictoryBanner
                        subtitle={L(
                          `ด่าน ${storyOutcomeModal.stageId} (${DIFFICULTY_CONFIGS[storyOutcomeModal.difficulty].shortThai}) · ${storyOutcomeModal.chapterTitleThai}`,
                          `Stage ${storyOutcomeModal.stageId} (${storyOutcomeModal.difficulty}) · Ch. ${storyOutcomeModal.chapter}`
                        )}
                      />
                      {storyOutcomeModal.starsEarned && (
                        <div className="mt-2 flex items-center justify-center gap-1.5">
                          {[1, 2, 3].map((idx) => (
                            <Star
                              key={idx}
                              className={`h-5 w-5 ${
                                idx <= (storyOutcomeModal.starsEarned ?? 0)
                                  ? 'fill-amber-400 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                                  : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                      <div className="mt-3 grid grid-cols-3 gap-1.5">
                        <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                          <div className="flex items-center gap-1 text-[10px] text-slate-300">
                            <CurrencyKitIcon kind="gold" size={14} />
                            <span>{L('ทอง', 'Gold')}</span>
                          </div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-[#E6C786] tabular-nums">
                            +{storyOutcomeModal.gold.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                          <div className="flex items-center gap-1 text-[10px] text-slate-300">
                            <CurrencyKitIcon kind="gem" size={14} />
                            <span>{L('เพชร', 'Gems')}</span>
                          </div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-sky-200 tabular-nums">
                            +{storyOutcomeModal.gems.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-lg border border-[#E6C786]/30 bg-[#12172A] p-2">
                          <div className="text-[10px] text-slate-300">{L('EXP ทีม', 'Squad EXP')}</div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                            +{storyOutcomeModal.exp.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      {(storyOutcomeModal.limitedTickets ?? 0) > 0 && (
                        <div className="mt-2 rounded-lg border border-fuchsia-400/40 bg-fuchsia-950/35 px-3 py-1 text-center text-xs font-bold text-fuchsia-200">
                          {L(
                            `โบนัสเคลียร์ครั้งแรก: ตั๋วอัญเชิญลิมิเต็ด +${storyOutcomeModal.limitedTickets}`,
                            `First Clear Bonus: Limited Summon Ticket +${storyOutcomeModal.limitedTickets}`
                          )}
                        </div>
                      )}
                      {storyOutcomeModal.droppedRpgEquipment &&
                        storyOutcomeModal.droppedRpgEquipment.length > 0 && (
                          <div className="mt-2 space-y-1 rounded-lg border border-sky-400/40 bg-slate-900/85 px-2.5 py-2 text-xs">
                            <div className="text-[10px] font-bold text-sky-200">
                              {L('อุปกรณ์ 6 ช่องที่ได้รับ:', 'Equipment Drops:')}
                            </div>
                            {storyOutcomeModal.droppedRpgEquipment.map((eq) => (
                              <div key={eq.id} className="truncate font-bold text-white">
                                [{eq.rarity}] {eq.nameThai} ({EQUIPMENT_SETS[eq.setId]?.nameThai ?? eq.setId})
                              </div>
                            ))}
                          </div>
                        )}
                    </>
                  ) : (
                    <div className="text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/60 bg-rose-950/70">
                        <AlertTriangle className="h-6 w-6 text-rose-300" />
                      </div>
                      <h3 className="mt-2 font-display text-lg font-black text-rose-200">
                        {L(`พ่ายแพ้ · ด่าน ${storyOutcomeModal.stageId}`, `DEFEAT · Stage ${storyOutcomeModal.stageId}`)}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">
                        {L(
                          `${storyOutcomeModal.chapterTitleThai} — อัปเกรดฮีโร่ จัดทีมชนะทางธาตุ หรือลองใหม่อีกครั้ง`,
                          'Upgrade your heroes, counter enemy elements, or try again.'
                        )}
                      </p>
                    </div>
                  )}

                  {/* Mutually Exclusive Auto-Next & Auto-Repeat Toggles */}
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={handleToggleAutoNextStage}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        profile.settings.autoNextStage
                          ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-100'
                          : 'border-white/15 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <SkipForward className="h-3 w-3" />
                      <span>{L('ด่านถัดไปอัตโนมัติ', 'Auto Next Stage')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleAutoRepeatStage}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        profile.settings.autoRepeatStage
                          ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-100'
                          : 'border-white/15 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Repeat className="h-3 w-3" />
                      <span>{L('เล่นซ้ำด่านนี้อัตโนมัติ', 'Auto Repeat')}</span>
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    {storyOutcomeModal.kind === 'victory' ? (
                      <ChamferButton
                        variant="confirm"
                        shimmer
                        className="w-full"
                        innerClassName="w-full py-1.5 px-2 text-[11px]"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          handleStartStoryStage(
                            storyOutcomeModal.nextChapter,
                            storyOutcomeModal.nextStage,
                            storyOutcomeModal.difficulty
                          );
                        }}
                      >
                        <span className="truncate">
                          {storyOutcomeModal.isFinalCleared
                            ? L('จบ 10-6!', '10-6 Cleared!')
                            : L(
                                `ด่านถัดไป ${storyOutcomeModal.nextChapter}-${storyOutcomeModal.nextStage}`,
                                `Next ${storyOutcomeModal.nextChapter}-${storyOutcomeModal.nextStage}`
                              )}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#FFF2CC]" />
                      </ChamferButton>
                    ) : (
                      <ChamferButton
                        variant="confirm"
                        shimmer
                        className="w-full"
                        innerClassName="w-full py-1.5 px-2 text-[11px]"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          setStoryOutcomeModal(null);
                          setActiveTab('Heroes');
                        }}
                      >
                        <span className="truncate">{L('อัปเกรดทีม', 'Upgrade Squad')}</span>
                      </ChamferButton>
                    )}

                    <ChamferButton
                      variant="cancel"
                      className="w-full"
                      innerClassName="w-full py-1.5 px-2 text-[11px] text-sky-200"
                      onClick={() => {
                        soundFX.playUiClick();
                        handleStartStoryStage(
                          storyOutcomeModal.chapter,
                          storyOutcomeModal.stage,
                          storyOutcomeModal.difficulty
                        );
                      }}
                    >
                      <RefreshCw className="h-3 w-3 shrink-0 text-sky-300" />
                      <span className="truncate">{L('เล่นซ้ำ', 'Retry')}</span>
                    </ChamferButton>

                    <ChamferButton
                      variant="cancel"
                      className="w-full"
                      innerClassName="w-full py-1.5 px-2 text-[11px]"
                      onClick={() => {
                        clearAutoStageTimer();
                        soundFX.playModalOpen();
                        setStoryOutcomeModal(null);
                        setActiveTab('Modes');
                      }}
                    >
                      <Flag className="h-3 w-3 shrink-0 text-[#E6C786]" />
                      <span className="truncate">{L('เลือกด่าน', 'Stages')}</span>
                    </ChamferButton>
                  </div>
                </ChamferedModalFrame>
              </div>
            )
          )}

          {/* Raid / Dungeon Defeat Summary Modal */}
          {defeatSummaryModal && activeTab === 'Play' && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060D]/82 p-3 backdrop-blur-xs">
              <ChamferedModalFrame className="w-full max-w-md p-4">
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/60 bg-rose-950/70">
                    <AlertTriangle className="h-6 w-6 text-rose-300" />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-black text-rose-200">
                    {defeatSummaryModal.titleThai}
                  </h3>
                  <div className="mt-0.5 font-mono text-xs font-bold text-amber-200">
                    {defeatSummaryModal.subtitleThai}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {defeatSummaryModal.noteThai}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={handleToggleAutoNextStage}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      profile.settings.autoNextStage
                        ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-100'
                        : 'border-white/15 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <SkipForward className="h-3 w-3" />
                    <span>ด่านถัดไปอัตโนมัติ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleAutoRepeatStage}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      profile.settings.autoRepeatStage
                        ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-100'
                        : 'border-white/15 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <Repeat className="h-3 w-3" />
                    <span>เล่นซ้ำด่านนี้อัตโนมัติ</span>
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      if (defeatSummaryModal.mode === 'BossRaid' && defeatSummaryModal.bossRaidId) {
                        handleStartBossRaid(
                          defeatSummaryModal.bossRaidId,
                          defeatSummaryModal.difficulty ?? 'Normal'
                        );
                      } else if (
                        defeatSummaryModal.mode === 'ElementDungeon' &&
                        defeatSummaryModal.elementDungeonElement
                      ) {
                        handleStartElementDungeon(
                          defeatSummaryModal.elementDungeonElement,
                          defeatSummaryModal.difficulty ?? 'Normal'
                        );
                      } else if (
                        defeatSummaryModal.mode === 'ElementalRaid' &&
                        defeatSummaryModal.raidElement
                      ) {
                        handleStartElementalRaid(
                          defeatSummaryModal.raidElement,
                          defeatSummaryModal.wave
                        );
                      } else if (defeatSummaryModal.mode === 'LightEvoDungeon') {
                        const ok = handleStartLightEvoDungeon();
                        if (!ok) {
                          setDefeatSummaryModal(null);
                          setActiveTab('Modes');
                        }
                      } else if (defeatSummaryModal.mode === 'GearDungeon') {
                        const ok = handleStartGearDungeon(defeatSummaryModal.gearTier ?? 1);
                        if (!ok) {
                          setDefeatSummaryModal(null);
                          setActiveTab('Modes');
                        }
                      }
                    }}
                  >
                    <RefreshCw className="h-3 w-3 shrink-0" />
                    <span className="truncate">{defeatSummaryModal.retryLabelThai}</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px] text-amber-200"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setDefeatSummaryModal(null);
                      setActiveTab('Heroes');
                    }}
                  >
                    <span className="truncate">อัปเกรดทีม</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 px-2 text-[11px]"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setDefeatSummaryModal(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3 w-3 shrink-0 text-[#E6C786]" />
                    <span className="truncate">เลือกโหมด</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Active Team Synergy HUD Popover */}
          {synergyPopoverOpen && activeTab === 'Play' && (
            <aside
              aria-label="บัพสายสัมพันธ์ทีมที่กำลังทำงาน"
              className="pointer-events-auto absolute top-11 left-1/2 z-35 w-[min(92vw,340px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-emerald-400/55 bg-slate-950/92 text-white shadow-[0_14px_36px_rgba(0,0,0,0.82)] backdrop-blur-md sm:top-13"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-slate-900/80 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  <span className="font-display text-xs font-extrabold text-[#FFF2CC]">
                    บัพทีม &amp; เรโซแนนซ์ธาตุ ({teamSynergy.allActive.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSynergyPopoverOpen(false)}
                  className="rounded border border-white/10 bg-white/5 p-0.5 text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="max-h-60 space-y-1.5 overflow-y-auto p-2.5">
                {teamSynergy.allActive.length > 0 ? (
                  teamSynergy.allActive.map((syn) => (
                    <div
                      key={syn.id}
                      className="rounded-xl border border-emerald-400/40 bg-emerald-950/30 px-2.5 py-1.5"
                    >
                      <div className="flex items-center justify-between gap-1.5 text-[11px]">
                        <span className="font-display font-extrabold" style={{ color: syn.accentHex }}>
                          {syn.nameThai}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> ACTIVE
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-300">{syn.subtitleThai}</div>
                      <div className="mt-1 font-mono text-[10px] font-bold text-amber-200">
                        {syn.bonusLabelThai}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-white/15 bg-slate-900/60 p-3 text-center text-[11px] text-slate-300">
                    ยังไม่มีบัพทีม — ลองจัดฮีโร่ธาตุเดียวกัน 3+ ตัว หรือจัดคู่สายสัมพันธ์ (เช่น โกคู + คู่ปรับ, นินจา, นักล่าปีศาจ)
                  </div>
                )}
              </div>
              <div className="border-t border-white/10 bg-slate-900/75 px-3 py-1.5 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setSynergyPopoverOpen(false);
                    setActiveTab('Heroes');
                  }}
                  className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-display text-[10.5px] font-bold text-emerald-100 hover:bg-emerald-500/35"
                >
                  จัดการทีม &amp; ดูสายสัมพันธ์ทั้งหมด →
                </button>
              </div>
            </aside>
          )}

          {/* Clean Sweep Reward Summary Popup (Story / Light Evo / Gear Dungeon) */}
          {sweepSummary && (
            <div className="fixed inset-0 z-[85] flex items-center justify-center bg-[#06080F]/82 p-3 backdrop-blur-xs">
              <ChamferedModalFrame className="relative w-full max-w-md p-3.5 shadow-[0_0_44px_rgba(251,191,36,0.38)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                      SWEEP COMPLETE · กวาดล้างด่าน
                    </div>
                    <h3 className="truncate font-display text-sm font-black text-[#FFF2CC]">
                      {sweepSummary.titleThai}
                    </h3>
                    <p className="truncate text-[10.5px] text-slate-300">{sweepSummary.subtitleThai}</p>
                  </div>
                  {sweepSummary.keysLeft !== undefined && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/50 bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                      <PixelUiIcon src={UI_ICON_URLS.evoKey} alt="กุญแจดันเจี้ยน" size={14} />
                      {sweepSummary.keysLeft}/{EVO_KEY_MAX}
                    </span>
                  )}
                </div>

                {/* Featured Special Loot (Goku Evo Stones or Equipment Drops) */}
                {sweepSummary.gokuEvoStones && sweepSummary.gokuEvoStones > 0 && (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-950/35 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <PixelUiIcon src={UI_ICON_URLS.evoStoneGoku} alt="หินอีโวโกคู" size={28} />
                      <span className="font-display text-xs font-bold text-amber-200">
                        หินอีโวโกคู (Goku Evo Stone)
                      </span>
                    </div>
                    <span className="font-mono text-base font-black text-amber-300 tabular-nums">
                      +{sweepSummary.gokuEvoStones}
                    </span>
                  </div>
                )}

                {sweepSummary.droppedGearTemplateIds && sweepSummary.droppedGearTemplateIds.length > 0 && (
                  <div className="mb-2 space-y-1.5 rounded-xl border border-sky-400/40 bg-slate-900/85 p-2">
                    {sweepSummary.droppedGearTemplateIds.map((tplId, idx) => {
                      const tpl = GEAR_TEMPLATES[tplId];
                      if (!tpl) return null;
                      const gRarity = GEAR_RARITY_INFO[tpl.rarity];
                      return (
                        <div
                          key={`${tplId}-${idx}`}
                          className={`flex items-center gap-2 rounded-lg border bg-slate-950/85 px-2 py-1.5 ${gRarity.borderClass}`}
                        >
                          <ItemSheetIcon
                            slice={tpl.iconSlice}
                            iconUrl={tpl.iconUrl}
                            rarity={tpl.rarity}
                            size={34}
                            alt={tpl.nameThai}
                          />
                          <div className="min-w-0 flex-1">
                            <div className={`truncate font-display text-xs font-bold ${gRarity.textClass}`}>
                              [{tpl.rarity}] {tpl.nameThai}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {sweepSummary.droppedRpgEquipment &&
                  sweepSummary.droppedRpgEquipment.length > 0 && (
                    <div className="mb-2 space-y-1 rounded-xl border border-sky-400/40 bg-slate-900/85 p-2 text-xs">
                      <div className="text-[10px] font-bold text-sky-200">
                        อุปกรณ์ 6 ช่องที่ดรอป ({sweepSummary.droppedRpgEquipment.length} ชิ้น):
                      </div>
                      {sweepSummary.droppedRpgEquipment.slice(0, 4).map((eq) => (
                        <div key={eq.id} className="truncate font-bold text-white">
                          [{eq.rarity}] {eq.nameThai} ({EQUIPMENT_SETS[eq.setId]?.nameThai ?? eq.setId})
                        </div>
                      ))}
                    </div>
                  )}

                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="flex items-center gap-1 text-[10px] text-slate-300">
                      <CurrencyKitIcon kind="gold" size={13} />
                      <span>ทอง</span>
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-[#FFF2CC] tabular-nums">
                      +{sweepSummary.gold.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="text-[10px] text-slate-300">EXP ทีม</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                      +{sweepSummary.exp.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#12172A] px-2 py-1.5">
                    <div className="text-[10px] text-slate-300">
                      {sweepSummary.gems && sweepSummary.gems > 0
                        ? 'เพชร / หินตีบวก'
                        : sweepSummary.elementalStones && sweepSummary.elementalStones > 0
                          ? 'หินธาตุ/ตีบวก'
                          : 'หินตีบวก'}
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-amber-300 tabular-nums">
                      {sweepSummary.gems && sweepSummary.gems > 0
                        ? `+${sweepSummary.gems} / +${sweepSummary.enhanceStones}`
                        : `+${sweepSummary.enhanceStones}${
                            sweepSummary.elementalStones && sweepSummary.elementalStones > 0
                              ? ` (+${sweepSummary.elementalStones})`
                              : ''
                          }`}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-1.5 text-xs"
                    onClick={() => {
                      if (sweepSummary.kind === 'story' && sweepSummary.chapter && sweepSummary.stage) {
                        handleSweepStoryStage(
                          sweepSummary.chapter,
                          sweepSummary.stage,
                          sweepSummary.difficulty ?? 'Normal',
                          sweepSummary.sweepCount ?? 1
                        );
                      } else if (
                        sweepSummary.kind === 'elementDungeon' &&
                        sweepSummary.elementalType
                      ) {
                        handleSweepElementDungeon(
                          sweepSummary.elementalType,
                          sweepSummary.difficulty ?? 'Normal',
                          sweepSummary.sweepCount ?? 1
                        );
                      } else if (sweepSummary.kind === 'lightEvo') {
                        const ok = handleSweepLightEvoDungeon();
                        if (!ok) setSweepSummary(null);
                      } else if (sweepSummary.kind === 'gearDungeon' && sweepSummary.tier) {
                        const ok = handleSweepGearDungeon(sweepSummary.tier);
                        if (!ok) setSweepSummary(null);
                      }
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>กวาดล้างอีกครั้ง</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-1.5 text-xs"
                    onClick={() => {
                      soundFX.playModalClose();
                      setSweepSummary(null);
                    }}
                  >
                    <span>ปิดหน้าต่าง</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Large Center "WAVE X" Arcade Banner (never overlaps Top Bar or Boss HP Bar) */}
          {waveBanner && (
            <div
              key={waveBanner.id}
              className={`animate-wave-banner pointer-events-none absolute left-[calc(50%-22px)] z-30 flex flex-col items-center text-center ${
                bossHud ? 'top-[110px]' : 'top-[58px]'
              }`}
            >
              <div
                className={`pixel-border rounded-lg border-2 px-8 py-3 shadow-2xl ${
                  waveBanner.isBoss
                    ? 'border-rose-400 bg-[#3B0A1A]/95'
                    : 'border-amber-400 bg-[#141B34]/92'
                }`}
              >
                <div className="flex items-center justify-center gap-2.5">
                  {waveBanner.isBoss && <AlertTriangle className="h-7 w-7 text-rose-400" />}
                  <span
                    className={`font-display text-3xl font-bold tracking-wider sm:text-5xl ${
                      waveBanner.isBoss ? 'text-rose-200' : 'text-white'
                    }`}
                  >
                    {waveBanner.titleOverride ??
                      (waveBanner.isBoss ? `BOSS WAVE ${waveBanner.wave}` : `WAVE ${waveBanner.wave}`)}
                  </span>
                </div>
                <div
                  className={`mt-1 font-display text-sm font-bold sm:text-base ${
                    waveBanner.isBoss ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {waveBanner.subtitleOverride ??
                    (waveBanner.isBoss
                      ? `คลื่นบอสที่ ${waveBanner.wave} · เตรียมรับการโจมตีรุนแรง!`
                      : `คลื่น ${waveBanner.wave} · ${
                          mode === 'ElementalRaid'
                            ? ELEMENTAL_RAID_BOSSES[raidElement].raidNameThai
                            : mode === 'WorldBoss'
                              ? WORLD_BOSS_CONFIG.nameThai
                              : GAME_MODES[mode].nameThai
                        }`)}
                </div>
              </div>
            </div>
          )}

          {/* Compact Left-Edge Slanted Ultimate Skill Cut-In (w-36 h-56, 0.85s, never blocks battlefield) */}
          <UltimateVfxOverlay
            scene={ultScene}
            enabled={profile.settings.ultimateCutIn}
          />

          {/* Exclusive Infinite Tower Equipment Drop Popup with Pixel Art Icon */}
          {towerGearDrop && GEAR_TEMPLATES[towerGearDrop.templateId] && (() => {
            const dropTpl = GEAR_TEMPLATES[towerGearDrop.templateId];
            const dropRarity = GEAR_RARITY_INFO[dropTpl.rarity];
            return (
              <div
                key={towerGearDrop.id}
                className={`pointer-events-none absolute right-3 bottom-3 z-40 flex items-center gap-2.5 rounded-xl border-2 bg-[#0F1426]/95 px-3 py-2 shadow-2xl backdrop-blur-xs ${dropRarity.borderClass}`}
              >
                <ItemSheetIcon
                  slice={dropTpl.iconSlice}
                  iconUrl={dropTpl.iconUrl}
                  rarity={dropTpl.rarity}
                  size={44}
                  alt={dropTpl.nameThai}
                />
                <div className="min-w-0">
                  <div className="font-mono text-[9.5px] font-bold tracking-wider text-purple-300 uppercase">
                    หอคอยชั้น {towerGearDrop.floor} · ดรอปอุปกรณ์!
                  </div>
                  <div className={`truncate font-display text-xs font-bold ${dropRarity.textClass}`}>
                    [{dropTpl.rarity}] {dropTpl.nameThai}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Toast Notification */}
          {toast && (
            <div className="pointer-events-none absolute top-12 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-950/85 px-4 py-1 text-xs font-bold text-amber-100 shadow-[0_6px_24px_rgba(0,0,0,0.7)] backdrop-blur-sm whitespace-nowrap sm:top-14">
              <span className="gui-float-text">{toast}</span>
            </div>
          )}

          {/* In-Game Modal Overlays */}
          <GameModals
            activeTab={activeTab}
            onClose={() => setActiveTab('Play')}
            onSwitchTab={setActiveTab}
            profile={profile}
            currentMode={mode}
            currentRaidElement={raidElement}
            currentRaidWave={wave}
            currentStoryChapter={storyChapter}
            currentStoryStage={storyStage}
            currentInfiniteWave={currentInfiniteWave}
            currentDifficulty={storyDifficulty}
            currentBossRaidId={bossRaidId}
            currentElementDungeonElement={elementDungeonEl}
            onAutoEquipBestTeam={handleAutoEquipBestTeam}
            onAutoEquipBestGear={handleAutoEquipBestGear}
            onOpenHeroDetail={(id) => setHeroDetailHeroId(id)}
            onEquipRpgEquipment={handleEquipRpgEquipment}
            onUnequipRpgEquipment={handleUnequipRpgEquipment}
            onUpgradeRpgEquipment={handleUpgradeRpgEquipment}
            onForgeRpgEquipment={handleForgeRpgEquipment}
            onToggleHeroInSquad={handleToggleHeroInSquad}
            onRerollTrait={handleRerollTrait}
            onUpgradeHeroStar={handleUpgradeHeroStar}
            onSalvageHeroCopy={handleSalvageHeroCopy}
            onLevelUpHero={handleLevelUpHero}
            onBreakthroughHero={handleBreakthroughHero}
            onToggleAutoSalvage={handleToggleAutoSalvage}
            onEquipGear={handleEquipGear}
            onUnequipGear={handleUnequipGear}
            onEnhanceGear={handleEnhanceGear}
            onLimitBreakGear={handleLimitBreakGear}
            onSummon={handleSummon}
            requestedSummonBanner={requestedSummonBanner}
            onSwitchMode={handleSwitchMode}
            onRestartInfiniteWave1={handleRestartInfiniteFromWave1}
            onStartStoryStage={handleStartStoryStage}
            onStartElementalRaid={handleStartElementalRaid}
            onStartLightEvoDungeon={handleStartLightEvoDungeon}
            onStartGearDungeon={handleStartGearDungeon}
            onSweepStoryStage={handleSweepStoryStage}
            onSweepLightEvoDungeon={handleSweepLightEvoDungeon}
            onSweepGearDungeon={handleSweepGearDungeon}
            onStartBossRaid={handleStartBossRaid}
            onStartElementDungeon={handleStartElementDungeon}
            onSweepElementDungeon={handleSweepElementDungeon}
            onBuyEvoKey={handleBuyEvoKey}
            onEvolveHero={handleEvolveHero}
            onResetSave={handleResetSave}
            onReplayOpeningStory={() => {
              openingStoryPendingTutorialRef.current = false;
              setActiveTab('Play');
              setOpeningStoryOpen(true);
            }}
            onClaimQuest={handleClaimQuest}
            onClaimAllQuests={handleClaimAllQuests}
            onRedeemCode={handleRedeemCode}
            onClaimLoginDay={handleClaimLoginDay}
            onClaimLimitedLoginDay={handleClaimLimitedLoginDay}
            onClaimEventLelouch={handleClaimEventLelouch}
            onClaimEventGokuAwake={handleClaimEventGokuAwake}
            worldBossSnap={worldBossSnap}
            worldBossLoading={worldBossLoading}
            onRefreshWorldBoss={() => {
              void refreshWorldBoss(false);
            }}
            onStartWorldBoss={() => {
              void handleStartWorldBoss();
            }}
            onClaimWorldBossKillReward={handleClaimWorldBossKillReward}
            onJumpToLimitedBanner={() => {
              setRequestedSummonBanner('limited');
              setActiveTab('Summon');
            }}
            authSession={authSession}
            leaderboardEntries={leaderboardEntries}
            leaderboardLoading={leaderboardLoading}
            leaderboardSource={leaderboardSource}
            leaderboardSortBy={leaderboardSortBy}
            leaderboardTotalCount={leaderboardTotalCount}
            leaderboardError={leaderboardError}
            onChangeLeaderboardSort={(nextSort) => {
              setLeaderboardSortBy(nextSort);
              void refreshLeaderboard(nextSort);
            }}
            onRefreshLeaderboard={() => {
              void refreshLeaderboard();
            }}
            onUpdatePlayerName={handleUpdatePlayerName}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onGoogleLogin={() => {
              void handleTriggerGoogleLogin();
            }}
            onClaimAfkRewards={handleClaimAfkRewards}
            onQuickAfkFarm={handleQuickAfkFarm}
            onClaimCollectionHero={handleClaimCollectionHero}
            onClaimAllCollection={handleClaimAllCollection}
            onBuyDailyShopItem={handleBuyDailyShopItem}
            onExchangeMileageItem={handleExchangeMileageItem}
            teamPresets={profile.teamPresets}
            onSaveTeamPreset={handleSaveTeamPreset}
            onApplyTeamPreset={handleApplyTeamPreset}
          />

          {/* Live Battle Info Inspection Modal (Pauses Combat & Displays Base vs Effective Stats + Buffs/Debuffs) */}
          <BattleInfoModal
            open={battleInfoOpen}
            onClose={handleCloseBattleInfo}
            allies={battleInfoSnapshot.allies}
            enemies={battleInfoSnapshot.enemies}
          />

          {/* Phase 3 Unified Mobile-First Hero Detail Modal (5-Slot Skills + 6-Slot Equipment + Base+Equip Stats) */}
          {heroDetailHeroId && (
            <HeroDetailModal
              profile={profile}
              heroId={heroDetailHeroId}
              onClose={() => setHeroDetailHeroId(null)}
              onUpgradeHeroSkill={handleUpgradeHeroSkill}
              onEquipRpgEquipment={handleEquipRpgEquipment}
              onUnequipRpgEquipment={handleUnequipRpgEquipment}
              onUpgradeRpgEquipment={handleUpgradeRpgEquipment}
              onForgeRpgEquipment={handleForgeRpgEquipment}
            />
          )}
        </main>

        {/* Collapsible Floating Right Squad Drawer (Landscape Mode ONLY): Slides cleanly off-screen to free 100% battlefield width */}
        {isLandscape && activeTab === 'Play' && (
          <aside
            className={`fixed top-14 right-2 bottom-2 z-30 flex w-72 flex-col justify-between gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 p-2 shadow-2xl backdrop-blur-md transition-transform duration-300 ease-out ${
              rightSquadOpen ? 'translate-x-0' : 'translate-x-[calc(100%+0.5rem)]'
            }`}
          >
            {/* Docked Right-Edge Pull-Tab Button */}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setRightSquadOpen((prev) => !prev);
              }}
              aria-label={rightSquadOpen ? 'ซ่อนแถบทีม' : 'แสดงแถบทีม'}
              className="absolute top-1/2 right-full flex -translate-y-1/2 items-center gap-1 rounded-l-xl border border-r-0 border-white/20 bg-slate-950/92 px-2 py-3 text-[11px] font-extrabold text-[#FFF2CC] shadow-[-6px_0_18px_rgba(0,0,0,0.65)] backdrop-blur-md transition-colors hover:border-[#E6C786]/70 hover:bg-slate-900"
            >
              {rightSquadOpen ? (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-amber-300" />
                  <span className="whitespace-nowrap">▶ ซ่อน</span>
                </>
              ) : (
                <>
                  <ChevronLeft className="h-3.5 w-3.5 text-amber-300" />
                  <span className="whitespace-nowrap">◀ ทีม</span>
                </>
              )}
            </button>

            <div className="grid min-h-0 flex-1 grid-rows-4 gap-1.5 overflow-hidden">
              {[0, 1, 2, 3].map((slot) => renderSquadCard(slot, true))}
            </div>

            {/* Frameless Floating Pixel Summon Button below the 4 Hero Cards */}
            <button
              type="button"
              onClick={() => {
                soundFX.playConfirmChime();
                setActiveTab('Summon');
              }}
              className={`gui-float-btn relative flex w-full shrink-0 items-center justify-between gap-1.5 rounded-lg border border-[#E6C786]/35 bg-[#12182E]/90 px-2 shadow-none hover:border-[#E6C786]/75 ${
                isShortLandscape ? 'h-9' : 'h-11'
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                <span className="relative inline-flex shrink-0">
                  <PixelUiIcon
                    src={UI_ICON_URLS.summon}
                    alt="อัญเชิญฮีโร่"
                    size={isShortLandscape ? 26 : 32}
                    className="drop-shadow-[0_0_10px_rgba(192,132,252,0.85)]"
                  />
                  {summonBadge > 0 && (
                    <span className="pointer-events-none absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-extrabold text-white tabular-nums shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                      {summonBadge > 99 ? '99+' : summonBadge}
                    </span>
                  )}
                </span>
                <span className="gui-float-text truncate font-display text-xs font-extrabold tracking-wide text-amber-200 sm:text-sm">
                  อัญเชิญฮีโร่
                </span>
              </span>
              <span className="gui-float-text flex shrink-0 items-center gap-1 font-mono text-[11px] font-bold text-sky-200 tabular-nums whitespace-nowrap">
                <PixelUiIcon src={UI_ICON_URLS.gem} alt="เพชร" size={16} />
                {profile.gems.toLocaleString()}
              </span>
            </button>
          </aside>
        )}
      </div>

      {/* ==================== 3. PORTRAIT BOTTOM SQUAD BAR + FRAMELESS SUMMON ==================== */}
      {!isLandscape && (
        <div className="z-20 flex shrink-0 items-stretch gap-3 border-none bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="grid flex-1 grid-cols-2 gap-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((slot) => renderSquadCard(slot, false))}
          </div>

          <CosmicSummonButton
            gems={profile.gems}
            onClick={() => {
              soundFX.playConfirmChime();
              setActiveTab('Summon');
            }}
          />
        </div>
      )}

      {/* ==================== 4. BATTERY-SAVER OLED AFK DIMMER OVERLAY ==================== */}
      {oledDimmerOpen && (
        <div
          className="fixed inset-0 z-[95] flex touch-none flex-col items-center justify-between bg-black/96 px-6 py-8 text-slate-400 select-none"
          role="dialog"
          aria-modal="true"
          aria-label="โหมดประหยัดจอ OLED ฟาร์ม AFK"
        >
          {/* Minimal Dim Header */}
          <div className="flex flex-col items-center gap-1 text-center opacity-70">
            <div className="flex items-center gap-1.5 font-display text-xs font-bold tracking-wide text-slate-400">
              <Moon className="h-3.5 w-3.5 text-amber-400/75" />
              <span>โหมดประหยัดจอ OLED · กำลังฟาร์มอัตโนมัติ</span>
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              {wakeLockStatus === 'active'
                ? 'หน้าจอเปิดค้างอัตโนมัติ (Wake Lock Active)'
                : wakeLockStatus === 'unsupported'
                  ? 'เบราว์เซอร์ไม่รองรับ Wake Lock · ฟาร์มอัตโนมัติกำลังทำงาน'
                  : 'กำลังเชื่อมต่อ Wake Lock...'}
            </div>
          </div>

          {/* Ultra-Dim Session Readout */}
          <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center opacity-75">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                ด่านปัจจุบัน
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-slate-200">
                {isStoryMode
                  ? `เนื้อเรื่อง ด่าน ${storyChapter}-${storyStage}`
                  : isRaidMode
                    ? `เรดบอส ${ELEMENT_INFO[raidElement].nameThai} W.${wave}`
                    : isEvoDungeonMode
                      ? `ดันอีโวธาตุแสง (${wave}/${EVO_DUNGEON_WAVES})`
                      : isGearDungeonMode
                        ? `คลังแสงโบราณ Lv.${gearDungeonTier} (${wave}/${GEAR_DUNGEON_WAVES})`
                        : mode === 'InfiniteTower'
                          ? `หอคอยไร้สิ้นสุด ชั้น ${wave}`
                          : `โหมดอินฟินิต Wave ${wave}`}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                เวลาที่ฟาร์มรอบนี้
              </div>
              <div className="mt-0.5 font-mono text-3xl font-black tracking-wider text-amber-200/80 tabular-nums">
                {formatHmsClock(afkSessionSeconds)}
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3">
              <div>
                <div className="text-[10px] text-slate-500">ทองที่ฟาร์มได้</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-amber-300/80 tabular-nums">
                  +{afkSessionGold.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">เพชรที่ฟาร์มได้</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-sky-300/80 tabular-nums">
                  +{afkSessionGems.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Slide-to-Unlock Bar (Supports Touch & Mouse Pointer Drag) */}
          <div className="w-full max-w-xs space-y-2">
            <div
              ref={oledTrackRef}
              onPointerDown={(e) => {
                oledSlideActiveRef.current = true;
                setOledDragging(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore capture errors
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(
                  0,
                  Math.min(100, ((e.clientX - rect.left - 24) / Math.max(1, rect.width - 48)) * 100)
                );
                setOledSlidePct(pct);
              }}
              onPointerMove={(e) => {
                if (!oledSlideActiveRef.current || !oledTrackRef.current) return;
                const rect = oledTrackRef.current.getBoundingClientRect();
                const pct = Math.max(
                  0,
                  Math.min(100, ((e.clientX - rect.left - 24) / Math.max(1, rect.width - 48)) * 100)
                );
                setOledSlidePct(pct);
                if (pct >= 78) {
                  oledSlideActiveRef.current = false;
                  setOledDragging(false);
                  setOledSlidePct(0);
                  setOledDimmerOpen(false);
                  soundFX.playUiClick();
                }
              }}
              onPointerUp={() => {
                if (!oledSlideActiveRef.current) return;
                oledSlideActiveRef.current = false;
                setOledDragging(false);
                if (oledSlidePct >= 78) {
                  setOledSlidePct(0);
                  setOledDimmerOpen(false);
                  soundFX.playUiClick();
                } else {
                  setOledSlidePct(0);
                }
              }}
              onPointerCancel={() => {
                oledSlideActiveRef.current = false;
                setOledDragging(false);
                setOledSlidePct(0);
              }}
              className="relative flex h-12 w-full cursor-pointer items-center rounded-full border border-white/15 bg-white/[0.04] p-1"
            >
              <div
                className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-amber-400/15"
                style={{ width: `calc(${oledSlidePct}% * 0.82 + 40px)` }}
              />
              <div className="pointer-events-none flex w-full items-center justify-center gap-1 font-display text-xs font-bold tracking-wide text-slate-400/80">
                <span>ปัดเพื่อปลดล็อกหน้าจอ</span>
                <ChevronsRight className="h-4 w-4 text-slate-400/75" />
              </div>
              <div
                className={`pointer-events-none absolute top-1 left-1 flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/50 bg-slate-900 text-amber-200 shadow-lg ${
                  oledDragging ? '' : 'transition-[left] duration-200'
                }`}
                style={{
                  left: `calc(4px + ${(oledSlidePct / 100).toFixed(3)} * (100% - 48px))`,
                }}
              >
                <Unlock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-center font-mono text-[9.5px] text-slate-600">
              ลากแถบไปทางขวาเพื่อออกจากหน้าจอประหยัดพลังงาน (โหมด AFK ยังทำงานต่อ)
            </div>
          </div>
        </div>
      )}

      {/* Startup Update Log & Limited UR Fenghuang Promotion Popup (deferred until Opening Story & Tutorial complete) */}
      <UpdateLogModal
        open={updateLogOpen && !openingStoryOpen && !firstBattleTutorialOpen}
        limitedBannerEndTimestamp={profile.limitedBannerEndTimestamp}
        onClose={(dontShowToday) => {
          if (dontShowToday) {
            try {
              localStorage.setItem(UPDATE_LOG_HIDE_TODAY_KEY, getLocalDateKey());
            } catch {
              // Ignore storage quota errors
            }
          }
          setUpdateLogOpen(false);
        }}
        onGoToLimitedBanner={(dontShowToday) => {
          if (dontShowToday) {
            try {
              localStorage.setItem(UPDATE_LOG_HIDE_TODAY_KEY, getLocalDateKey());
            } catch {
              // Ignore storage quota errors
            }
          }
          setUpdateLogOpen(false);
          setRequestedSummonBanner('limited');
          setActiveTab('Summon');
        }}
      />

      {/* Opening Story Cutscene (Complete 13 Scenes, No Voice) */}
      <OpeningStoryCutscene
        open={openingStoryOpen}
        onLanguagePersist={(nextLang) => {
          setProfile((prev) => {
            const updated: PlayerProfile = {
              ...prev,
              settings: { ...prev.settings, language: nextLang },
            };
            profileRef.current = updated;
            return updated;
          });
        }}
        onComplete={() => {
          setOpeningStoryOpen(false);
          const cur = profileRef.current;
          if (!cur.openingStorySeen) {
            const updated: PlayerProfile = {
              ...cur,
              openingStorySeen: true,
            };
            skipNextCloudDebounceRef.current = true;
            profileRef.current = updated;
            setProfile(updated);
            if (authSessionRef.current && isSupabaseConfigured) {
              void CloudSaveService.saveNow(authSessionRef.current, updated);
            }
          }
          const isStage1_1 =
            modeRef.current === 'Campaign' &&
            storyChapterRef.current === 1 &&
            storyStageRef.current === 1;
          if (openingStoryPendingTutorialRef.current && isStage1_1) {
            openingStoryPendingTutorialRef.current = false;
            setActiveTab('Play');
            setBottomSkillDockOpen(true);
            setTutorialStep(0);
            setFirstBattleTutorialOpen(true);
          } else {
            openingStoryPendingTutorialRef.current = false;
          }
        }}
      />

      {/* Interactive First-Battle Tutorial Overlay (launches right after Stage 1-1 Cutscene) */}
      <FirstBattleTutorialOverlay
        open={firstBattleTutorialOpen}
        step={tutorialStep}
        onChangeStep={setTutorialStep}
        onFinish={() => {
          setFirstBattleTutorialOpen(false);
          if (
            modeRef.current === 'Campaign' &&
            storyChapterRef.current === 1 &&
            storyStageRef.current === 1
          ) {
            const diff = storyDifficultyRef.current;
            triggerWaveBanner(1, {
              isBoss: false,
              titleOverride: `ด่าน 1-1 (${DIFFICULTY_CONFIGS[diff].shortThai})`,
              subtitleOverride: getStoryChapter(1).titleThai,
            });
          }
        }}
      />

      {/* Celebratory Stage 1-1 Hero Unlock Modal (Lunaria) */}
      <HeroUnlockModal
        open={Boolean(heroUnlockModal)}
        heroId={heroUnlockModal?.heroId ?? 'lunaria'}
        autoDeployed={Boolean(heroUnlockModal?.autoDeployed)}
        onConfirm={() => {
          setHeroUnlockModal(null);
          if (worldRef.current) {
            worldRef.current.heroes = buildHeroCombatUnits(profileRef.current);
            triggerBattleStartPassives(worldRef.current);
            syncSquadHudNow();
          }
        }}
      />
    </div>
  );
};
