import React, { useEffect, useState } from 'react';
import {
  ELEMENTAL_RAID_BOSSES,
  ELEMENT_INFO,
  EVO_DUNGEON_STONE_REWARD,
  EVO_KEY_GEM_COST,
  EVO_KEY_MAX,
  GAME_MODES,
  GEAR_DUNGEON_TIERS,
  ITEM_ICON_URLS,
  STORY_CHAPTERS,
  STORY_CHAPTER_COUNT,
  STORY_STAGES_PER_CHAPTER,
  UI_ICON_URLS,
  formatCountdownHHMMSS,
  getNextEvoKeyCountdownMs,
  getRaidBossScaledStats,
  getRaidBossWaveLoot,
  getStoryChapter,
  getStoryFirstClearGems,
  getStoryStageId,
  isStoryStageUnlocked,
  syncEvoKeyRegen,
  type ElementType,
  type GameMode,
  type PlayerProfile,
} from '../game/data';
import { BossIdlePreview } from '../game/pixelSprites';
import {
  ChamferButton,
  CurrencyKitIcon,
  GlowingElementOrb,
  ModeKitArtwork,
  PixelUiIcon,
  StarFlare,
} from './ModernUiKit';
import { soundFX } from '../game/sound';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Flame,
  Hammer,
  Infinity as InfinityIcon,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';

interface ModeSelectionModalProps {
  profile: PlayerProfile;
  currentMode: GameMode;
  currentRaidElement: ElementType;
  currentRaidWave: number;
  currentStoryChapter: number;
  currentStoryStage: number;
  currentInfiniteWave: number;
  totalSquadCP: number;
  onSwitchMode: (mode: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>) => void;
  onRestartInfiniteWave1: () => void;
  onStartStoryStage: (chapter: number, stage: number) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onStartLightEvoDungeon: () => boolean;
  onStartGearDungeon: (tier: number) => boolean;
  onSweepStoryStage: (chapter: number, stage: number) => boolean;
  onSweepLightEvoDungeon: () => boolean;
  onSweepGearDungeon: (tier: number) => boolean;
  onBuyEvoKey: () => boolean;
  onResetSave: () => void;
  onClose: () => void;
}

const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
const RAID_WAVE_PRESETS = [1, 5, 10, 15, 25, 40];

type PendingKeyAction =
  | { type: 'lightEvo' }
  | { type: 'sweepLightEvo' }
  | { type: 'gearDungeon'; tier: number }
  | { type: 'sweepGearDungeon'; tier: number };

const ElementalChartBadge: React.FC = () => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-slate-950/85 px-2.5 py-1 text-[10px]">
    <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-200">
      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-300">
        ชนะทางธาตุ
      </span>
      <span className="inline-flex items-center gap-1">
        <GlowingElementOrb element="Fire" size={13} />
        <span className="text-orange-300">ไฟ</span>
        <span className="text-slate-500">&gt;</span>
        <GlowingElementOrb element="Wind" size={13} />
        <span className="text-emerald-300">ลม</span>
        <span className="text-slate-500">&gt;</span>
        <GlowingElementOrb element="Water" size={13} />
        <span className="text-sky-300">น้ำ</span>
        <span className="text-slate-500">&gt;</span>
        <span className="text-orange-300">ไฟ</span>
        <span className="font-mono text-[9.5px] text-amber-300">(+30% / -20%)</span>
      </span>
      <span className="text-slate-600">|</span>
      <span className="inline-flex items-center gap-1">
        <GlowingElementOrb element="Light" size={13} />
        <span className="text-yellow-200">แสง</span>
        <span className="text-amber-300">↔</span>
        <GlowingElementOrb element="Dark" size={13} />
        <span className="text-purple-300">มืด</span>
        <span className="font-mono text-[9.5px] text-amber-300">(+25%)</span>
      </span>
    </div>
  </div>
);

export const ModeSelectionModal: React.FC<ModeSelectionModalProps> = ({
  profile,
  currentMode,
  currentRaidElement,
  currentRaidWave,
  currentStoryChapter,
  currentStoryStage,
  currentInfiniteWave,
  totalSquadCP,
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
  onResetSave,
  onClose,
}) => {
  const [view, setView] = useState<'overview' | 'story-select' | 'raid-select' | 'gear-select'>(() =>
    currentMode === 'ElementalRaid'
      ? 'raid-select'
      : currentMode === 'Campaign'
        ? 'story-select'
        : currentMode === 'GearDungeon'
          ? 'gear-select'
          : 'overview'
  );
  const [selectedChapter, setSelectedChapter] = useState<number>(
    Math.max(1, Math.min(STORY_CHAPTER_COUNT, currentStoryChapter || profile.maxStoryChapter || 1))
  );
  const [selectedRaidWave, setSelectedRaidWave] = useState<number>(
    currentMode === 'ElementalRaid' ? Math.max(1, currentRaidWave) : 1
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [pendingKeyAction, setPendingKeyAction] = useState<PendingKeyAction | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const syncedProfile = syncEvoKeyRegen(profile, nowMs);
  const currentEvoKeys = syncedProfile.evoKeys;
  const evoKeyCountdownMs = getNextEvoKeyCountdownMs(syncedProfile, nowMs);
  const isKeysFull = currentEvoKeys >= EVO_KEY_MAX;

  const clearedSet = new Set(profile.clearedStoryStages ?? []);
  const clearedGearTiers = new Set(profile.clearedGearDungeonTiers ?? []);
  const totalClearedStages = clearedSet.size;
  const maxCh = profile.maxStoryChapter || 1;
  const maxSt = profile.maxStoryStage || 1;
  const activeInfiniteWave = Math.max(1, currentInfiniteWave || profile.currentInfiniteWave || 1);
  const bestInfiniteWave = Math.max(1, profile.highestInfiniteWave ?? profile.highestWave ?? 1);
  const rewardedInfiniteWave = Math.max(0, profile.highestInfiniteRewardedWave ?? 0);
  const activeChapterDef = getStoryChapter(selectedChapter);

  const handleChooseStandardMode = (target: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>) => {
    soundFX.playConfirmChime();
    onSwitchMode(target);
    onClose();
  };

  const handleFreshInfiniteRun = () => {
    soundFX.playConfirmChime();
    onRestartInfiniteWave1();
    onClose();
  };

  const handleLaunchStory = (chapter: number, stage: number) => {
    if (!isStoryStageUnlocked(chapter, stage, maxCh, maxSt)) {
      soundFX.playUiClick();
      return;
    }
    soundFX.playConfirmChime();
    onStartStoryStage(chapter, stage);
    onClose();
  };

  const handleLaunchRaid = (element: ElementType) => {
    soundFX.playConfirmChime();
    onStartElementalRaid(element, selectedRaidWave);
    onClose();
  };

  const handleEnterLightEvoDungeon = () => {
    if (currentEvoKeys <= 0) {
      soundFX.playUiClick();
      setPendingKeyAction({ type: 'lightEvo' });
      return;
    }
    soundFX.playConfirmChime();
    const started = onStartLightEvoDungeon();
    if (started) {
      onClose();
    }
  };

  const handleTriggerSweepLightEvo = () => {
    if (currentEvoKeys <= 0) {
      soundFX.playUiClick();
      setPendingKeyAction({ type: 'sweepLightEvo' });
      return;
    }
    onSweepLightEvoDungeon();
  };

  const handleEnterGearDungeon = (tier: number) => {
    if (currentEvoKeys <= 0) {
      soundFX.playUiClick();
      setPendingKeyAction({ type: 'gearDungeon', tier });
      return;
    }
    soundFX.playConfirmChime();
    const started = onStartGearDungeon(tier);
    if (started) {
      onClose();
    }
  };

  const handleTriggerSweepGearDungeon = (tier: number) => {
    if (currentEvoKeys <= 0) {
      soundFX.playUiClick();
      setPendingKeyAction({ type: 'sweepGearDungeon', tier });
      return;
    }
    onSweepGearDungeon(tier);
  };

  const renderKeyBuyModal = () =>
    pendingKeyAction ? (
      <div
        className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#201836] to-[#0B0F1E] p-4 text-center shadow-[0_0_36px_rgba(251,191,36,0.35)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/70 bg-amber-950/70">
            <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="กุญแจดันเจี้ยน" size={42} />
          </div>
          <h4 className="mt-2.5 font-display text-sm font-black text-[#FFF2CC]">
            กุญแจดันเจี้ยนไม่พอ (0/{EVO_KEY_MAX})
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">
            กุญแจดันเจี้ยนไม่พอ ต้องการซื้อ <strong className="text-amber-300">+1 ดอก</strong> ในราคา{' '}
            <strong className="text-sky-300">{EVO_KEY_GEM_COST} เพชร</strong> หรือไม่?
          </p>
          <div className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
            รีเจนอัตโนมัติในอีก {formatCountdownHHMMSS(evoKeyCountdownMs)} · เพชรของคุณ:{' '}
            <span className="text-sky-200">{profile.gems.toLocaleString()}</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <ChamferButton
              variant="cancel"
              className="w-full"
              innerClassName="w-full py-1.5 text-xs"
              onClick={() => {
                soundFX.playUiClick();
                setPendingKeyAction(null);
              }}
            >
              <span>ยกเลิก</span>
            </ChamferButton>
            <ChamferButton
              variant="confirm"
              shimmer
              disabled={profile.gems < EVO_KEY_GEM_COST}
              className="w-full"
              innerClassName="w-full py-1.5 text-xs"
              onClick={() => {
                const action = pendingKeyAction;
                const bought = onBuyEvoKey();
                setPendingKeyAction(null);
                if (bought && action) {
                  if (action.type === 'lightEvo') {
                    if (onStartLightEvoDungeon()) onClose();
                  } else if (action.type === 'sweepLightEvo') {
                    onSweepLightEvoDungeon();
                  } else if (action.type === 'gearDungeon') {
                    if (onStartGearDungeon(action.tier)) onClose();
                  } else if (action.type === 'sweepGearDungeon') {
                    onSweepGearDungeon(action.tier);
                  }
                }
              }}
            >
              <CurrencyKitIcon kind="gem" size={13} />
              <span>ซื้อ ({EVO_KEY_GEM_COST}) &amp; ดำเนินการ</span>
            </ChamferButton>
          </div>
        </div>
      </div>
    ) : null;

  // ==================== VIEW 1: COMPACT MODE OVERVIEW (4 CORE MODES + LIGHT EVO DUNGEON) ====================
  if (view === 'overview') {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-[#0D1120] px-2.5 py-1.5 text-[11px]">
          <div className="flex items-center gap-1.5">
            <Swords className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-display font-bold text-amber-100">เลือกโหมดการต่อสู้</span>
            <span className="hidden text-slate-400 sm:inline">
              · เนื้อเรื่อง 1-1~{STORY_CHAPTER_COUNT}-6 · อินฟินิต · หอคอย · ดันอุปกรณ์ · บอสเรด
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-200 tabular-nums">
            <span>ทีม CP {totalSquadCP.toLocaleString()}</span>
            <span className="text-slate-600">|</span>
            <span>ด่านสูงสุด {maxCh}-{maxSt}</span>
          </div>
        </div>

        <ElementalChartBadge />

        {/* 4 Compact Mode Cards (2x2 on small landscape, 4-col on wide desktop) */}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {/* Card 1: Story Progression (1-1 to 10-6) */}
          <div
            className={`group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border p-2.5 transition-all hover:-translate-y-0.5 ${
              currentMode === 'Campaign'
                ? 'border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.35)]'
                : 'border-amber-400/35 hover:border-amber-300/80'
            }`}
          >
            <ModeKitArtwork card="expedition" />
            <StarFlare size={13} className="absolute top-2 right-2 z-20" delayMs={80} />

            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300/60 bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                <BookOpen className="h-2.5 w-2.5 text-amber-300" />
                STORY 1-1 ~ {STORY_CHAPTER_COUNT}-6
              </span>
              {currentMode === 'Campaign' && (
                <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  กำลังเล่น
                </span>
              )}
            </div>

            <div className="relative z-10 mt-auto space-y-1.5 pt-4">
              <div>
                <h3 className="font-display text-sm font-bold text-amber-100">
                  เนื้อเรื่อง ({STORY_CHAPTER_COUNT} บท)
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  ผจญภัย {STORY_CHAPTER_COUNT * STORY_STAGES_PER_CHAPTER} ด่าน พร้อมบอสประจำบท X-6 รับเพชรผ่านครั้งแรก!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 font-mono text-[9.5px] text-sky-200 tabular-nums">
                <span className="rounded-xs border border-amber-400/35 bg-slate-950/80 px-1.5 py-0.5 text-amber-200">
                  ด่าน {maxCh}-{maxSt}
                </span>
                <span className="rounded-xs border border-emerald-400/35 bg-slate-950/80 px-1.5 py-0.5 text-emerald-300">
                  ผ่าน {totalClearedStages}/{STORY_CHAPTER_COUNT * STORY_STAGES_PER_CHAPTER}
                </span>
              </div>
              <ChamferButton
                variant="confirm"
                shimmer
                className="w-full"
                innerClassName="w-full py-1.5 text-[11px]"
                onClick={() => {
                  soundFX.playUiClick();
                  setView('story-select');
                }}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>เลือกด่านเนื้อเรื่อง</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </ChamferButton>
            </div>
          </div>

          {/* Card 2: Infinite / Endless Mode */}
          <div
            className={`group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border p-2.5 transition-all hover:-translate-y-0.5 ${
              currentMode === 'Endless'
                ? 'border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.32)]'
                : 'border-sky-400/30 hover:border-sky-300/75'
            }`}
          >
            <ModeKitArtwork card="expedition" />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 rounded-sm border border-sky-300/50 bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-200">
                <InfinityIcon className="h-2.5 w-2.5 text-sky-300" />
                ENDLESS
              </span>
              {currentMode === 'Endless' && (
                <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  กำลังเล่น
                </span>
              )}
            </div>

            <div className="relative z-10 mt-auto space-y-1.5 pt-4">
              <div>
                <h3 className="font-display text-sm font-bold text-sky-100">
                  โหมดอินฟินิต
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  ดันเวฟไม่สิ้นสุด ไต่อันดับลีดเดอร์บอร์ด ฟาร์มทอง & EXP
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 font-mono text-[9.5px] text-amber-200 tabular-nums">
                <span className="rounded-xs border border-sky-400/35 bg-slate-950/80 px-1.5 py-0.5 text-sky-200">
                  เวฟปัจจุบัน W.{activeInfiniteWave}
                </span>
                <span className="rounded-xs border border-amber-400/35 bg-slate-950/80 px-1.5 py-0.5 text-amber-200">
                  สูงสุด W.{bestInfiniteWave}
                </span>
                {rewardedInfiniteWave > 0 && (
                  <span
                    className="rounded-xs border border-emerald-400/30 bg-slate-950/80 px-1.5 py-0.5 text-emerald-300"
                    title="เวฟที่เคยได้รับเพชรครั้งแรกแล้ว (เล่นซ้ำได้เฉพาะทอง & EXP)"
                  >
                    เพชรถึง W.{rewardedInfiniteWave}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <ChamferButton
                  variant={currentMode === 'Endless' ? 'confirm' : 'cancel'}
                  className="w-full"
                  innerClassName="w-full py-1.5 text-[11px]"
                  onClick={() => handleChooseStandardMode('Endless')}
                >
                  <InfinityIcon className="h-3.5 w-3.5" />
                  <span>
                    {currentMode === 'Endless'
                      ? `ลุยต่อ Wave ${activeInfiniteWave}`
                      : activeInfiniteWave > 1
                        ? `เล่นต่อ Wave ${activeInfiniteWave}`
                        : 'เข้าโหมดอินฟินิต'}
                  </span>
                </ChamferButton>
                {activeInfiniteWave > 1 && (
                  <button
                    type="button"
                    onClick={handleFreshInfiniteRun}
                    className="flex w-full items-center justify-center gap-1 rounded-md border border-slate-600/60 bg-slate-950/75 py-1 text-[9.5px] font-semibold text-slate-300 transition hover:border-amber-400/55 hover:text-amber-200"
                    title="เริ่มโหมดอินฟินิตใหม่จาก Wave 1 (ด่านที่เคยผ่านแล้วจะได้รับเฉพาะทอง & EXP ไม่ได้รับเพชรซ้ำ)"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>เริ่มใหม่ Wave 1 (ไม่รับเพชรซ้ำ)</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Card 3: Infinite Tower (Exclusive Equipment Drop!) */}
          <div
            className={`group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border p-2.5 transition-all hover:-translate-y-0.5 ${
              currentMode === 'InfiniteTower'
                ? 'border-fuchsia-400 shadow-[0_0_20px_rgba(192,132,252,0.38)]'
                : 'border-purple-400/35 hover:border-fuchsia-300/80'
            }`}
          >
            <ModeKitArtwork card="void" />
            <StarFlare size={13} className="absolute top-2 right-2 z-20" delayMs={350} />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 rounded-sm border border-fuchsia-400/60 bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-fuchsia-200">
                <Crown className="h-2.5 w-2.5 text-amber-300" />
                TOWER · ดรอปของ
              </span>
              {currentMode === 'InfiniteTower' && (
                <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  กำลังเล่น
                </span>
              )}
            </div>

            <div className="relative z-10 mt-auto space-y-1.5 pt-4">
              <div>
                <h3 className="font-display text-sm font-bold text-fuchsia-100">
                  หอคอยไร้สิ้นสุด
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  โหมดเดียวที่ดรอปอุปกรณ์ N–UR ยิ่งชั้นสูงโอกาสได้ UR ยิ่งมาก!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 font-mono text-[9.5px] text-purple-200 tabular-nums">
                <span className="rounded-xs border border-purple-400/35 bg-slate-950/80 px-1.5 py-0.5">
                  ชั้นสูงสุด {profile.towerFloor ?? 1}
                </span>
              </div>
              <ChamferButton
                variant={currentMode === 'InfiniteTower' ? 'confirm' : 'cancel'}
                className="w-full"
                innerClassName="w-full py-1.5 text-[11px]"
                onClick={() => handleChooseStandardMode('InfiniteTower')}
              >
                <Crown className="h-3.5 w-3.5" />
                <span>ท้าทายหอคอย</span>
              </ChamferButton>
            </div>
          </div>

          {/* Card 4: Elemental Raid Bosses */}
          <div
            className={`group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-xl border p-2.5 transition-all hover:-translate-y-0.5 ${
              currentMode === 'ElementalRaid'
                ? 'border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.38)]'
                : 'border-rose-400/35 hover:border-rose-300/80'
            }`}
          >
            <ModeKitArtwork card="trial" />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 rounded-sm border border-rose-400/60 bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-200">
                <Flame className="h-2.5 w-2.5 text-rose-400" />
                RAID BOSS
              </span>
              {currentMode === 'ElementalRaid' && (
                <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  กำลังเล่น
                </span>
              )}
            </div>

            <div className="relative z-10 mt-auto space-y-1.5 pt-4">
              <div>
                <h3 className="font-display text-sm font-bold text-rose-100">
                  บอสเรด 5 ธาตุ
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  ล่าหินธาตุปลดลิมิต Lv.80 & หินสุ่มนิสัยจากบอสธาตุทั้ง 5
                </p>
              </div>
              <div className="flex items-center gap-1">
                {ALL_ELEMENTS.map((el) => (
                  <GlowingElementOrb key={el} element={el} size={15} />
                ))}
              </div>
              <ChamferButton
                variant="confirm"
                className="w-full"
                innerClassName="w-full py-1.5 text-[11px]"
                onClick={() => {
                  soundFX.playUiClick();
                  setView('raid-select');
                }}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>เลือกบอสธาตุ</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </ChamferButton>
            </div>
          </div>
        </div>

        {/* Featured Mode 5: Light-Element Evolution Dungeon (ดันอีโวธาตุแสง) */}
        <div
          className={`relative overflow-hidden rounded-xl border-2 bg-gradient-to-r from-[#2D180E]/95 via-[#24132B]/95 to-[#10162E]/95 p-3 transition-all ${
            currentMode === 'LightEvoDungeon'
              ? 'border-amber-300 shadow-[0_0_26px_rgba(251,191,36,0.45)]'
              : 'border-amber-400/55 shadow-[0_0_18px_rgba(244,63,94,0.22)] hover:border-amber-300'
          }`}
        >
          <StarFlare size={15} className="absolute top-2 right-2 z-10" delayMs={200} />

          <div className="relative z-10 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Icon + Title + Rewards + Rules */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-amber-300/75 bg-gradient-to-b from-amber-500/25 via-rose-600/20 to-slate-950/90 shadow-[0_0_18px_rgba(251,191,36,0.35)]">
                <PixelUiIcon src={UI_ICON_URLS.evoDungeon} alt="ดันอีโวธาตุแสง" size={44} />
                <span className="pointer-events-none absolute -bottom-1 -right-1">
                  <GlowingElementOrb element="Light" size={16} />
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-sm border border-amber-300/75 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-amber-200 uppercase">
                    EVOLUTION DUNGEON · 3 WAVES
                  </span>
                  {currentMode === 'LightEvoDungeon' && (
                    <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      กำลังเล่น
                    </span>
                  )}
                  <span className="rounded-sm border border-emerald-400/45 bg-emerald-950/75 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                    แพ้หรือออกไม่เสียกุญแจ!
                  </span>
                </div>

                <h3 className="font-display text-sm font-black text-[#FFF2CC] sm:text-base">
                  ดันอีโวธาตุแสง — ฟาร์มหินอีโวโกคู (God) UR
                </h3>

                <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-200">
                  <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-slate-950/75 px-1.5 py-0.5 font-mono font-bold text-amber-200 tabular-nums">
                    <PixelUiIcon src={ITEM_ICON_URLS.gokuEvoStone} alt="หินอีโวโกคู" size={15} />
                    <span>ชนะรับ หินอีโวโกคู ×{EVO_DUNGEON_STONE_REWARD}</span>
                  </span>
                  <span className="font-mono text-[10px] text-rose-200 tabular-nums">
                    สะสมแล้ว {(profile.gokuEvoStones ?? 0).toLocaleString()} / 1,000
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Key Counter, Live Countdown, Buy Key (+150 Gems), Enter CTA */}
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center lg:shrink-0">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-slate-950/80 px-2.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="กุญแจอีโว" size={22} />
                  <div>
                    <div className="font-mono text-xs font-black text-amber-200 tabular-nums">
                      กุญแจดันเจี้ยน {currentEvoKeys}/{EVO_KEY_MAX}
                    </div>
                    <div className="flex items-center gap-1 font-mono text-[9.5px] text-slate-300 tabular-nums">
                      <Clock className="h-2.5 w-2.5 text-amber-300" />
                      {isKeysFull ? (
                        <span className="text-emerald-300">เต็มแล้ว (รี +1 ทุก 2 ชม.)</span>
                      ) : (
                        <span>รีในอีก {formatCountdownHHMMSS(evoKeyCountdownMs)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isKeysFull}
                  onClick={() => {
                    if (!isKeysFull) {
                      onBuyEvoKey();
                    }
                  }}
                  className={`ui-spring-btn flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-bold whitespace-nowrap tabular-nums ${
                    isKeysFull
                      ? 'cursor-not-allowed border-slate-700 bg-slate-900/80 text-slate-500'
                      : 'border-sky-400/65 bg-sky-950/80 text-sky-200 hover:border-sky-300 hover:bg-sky-900/80'
                  }`}
                  title={
                    isKeysFull
                      ? `กุญแจเต็มแล้ว (${EVO_KEY_MAX}/${EVO_KEY_MAX})`
                      : `ซื้อกุญแจดันเจี้ยน +1 ดอก (${EVO_KEY_GEM_COST} เพชร)`
                  }
                >
                  {isKeysFull ? (
                    <span>กุญแจเต็มแล้ว ({EVO_KEY_MAX}/{EVO_KEY_MAX})</span>
                  ) : (
                    <>
                      <Plus className="h-3 w-3 text-sky-300" />
                      <span>ซื้อกุญแจ</span>
                      <CurrencyKitIcon kind="gem" size={11} />
                      <span>{EVO_KEY_GEM_COST}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {profile.clearedLightEvoDungeon && (
                  <button
                    type="button"
                    onClick={handleTriggerSweepLightEvo}
                    className="ui-spring-btn inline-flex items-center gap-1 rounded-lg border border-emerald-400/75 bg-emerald-600/25 px-3 py-2 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/35 whitespace-nowrap"
                    title="กวาดล้างดันอีโวธาตุแสงทันที (ใช้ 1 กุญแจ)"
                  >
                    <Zap className="h-3.5 w-3.5 text-amber-300" />
                    <span>กวาดล้าง</span>
                  </button>
                )}

                <ChamferButton
                  variant="confirm"
                  shimmer
                  className="flex-1 sm:flex-none"
                  innerClassName="w-full sm:w-auto px-3.5 py-2 text-xs whitespace-nowrap"
                  onClick={handleEnterLightEvoDungeon}
                >
                  <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="เข้าดันอีโว" size={16} />
                  <span>เข้าดันอีโวธาตุแสง</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </ChamferButton>
              </div>
            </div>
          </div>
        </div>

        {/* Featured Mode 6: Equipment Farming Dungeon (Ancient Armory · 4 Tiers) */}
        <div
          className={`relative overflow-hidden rounded-xl border-2 bg-gradient-to-r from-[#0F1B33]/95 via-[#17213E]/95 to-[#1E1433]/95 p-3 transition-all ${
            currentMode === 'GearDungeon'
              ? 'border-sky-300 shadow-[0_0_26px_rgba(56,189,248,0.42)]'
              : 'border-sky-400/50 shadow-[0_0_16px_rgba(56,189,248,0.2)] hover:border-sky-300'
          }`}
        >
          <div className="relative z-10 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-sky-300/70 bg-gradient-to-b from-sky-500/25 via-indigo-600/20 to-slate-950/90 shadow-[0_0_16px_rgba(56,189,248,0.3)]">
                <PixelUiIcon src={UI_ICON_URLS.bag} alt="ดันเจี้ยนฟาร์มอุปกรณ์" size={40} />
                <span className="pointer-events-none absolute -right-1 -bottom-1 rounded bg-sky-500 px-1 font-mono text-[8px] font-black text-slate-950">
                  R–UR
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-sm border border-sky-300/75 bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-sky-200 uppercase">
                    ANCIENT ARMORY · 4 TIERS
                  </span>
                  {currentMode === 'GearDungeon' && (
                    <span className="rounded-sm border border-emerald-400/80 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      กำลังเล่น
                    </span>
                  )}
                  <span className="rounded-sm border border-emerald-400/45 bg-emerald-950/75 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                    ใช้กุญแจร่วมกัน · แพ้ไม่เสียกุญแจ!
                  </span>
                </div>

                <h3 className="font-display text-sm font-black text-sky-100 sm:text-base">
                  ดันเจี้ยนฟาร์มอุปกรณ์ (คลังแสงโบราณ) — ดรอป R ถึง UR!
                </h3>

                <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-300">
                  <span className="inline-flex items-center gap-1 rounded border border-sky-400/35 bg-slate-950/75 px-1.5 py-0.5 font-mono font-bold text-sky-200">
                    <Hammer className="h-3 w-3 text-amber-300" />
                    <span>4 ระดับความยาก (ระดับ 1–4)</span>
                  </span>
                  <span className="font-mono text-[10px] text-amber-200 tabular-nums">
                    กุญแจดันเจี้ยน {currentEvoKeys}/{EVO_KEY_MAX} · ผ่านแล้ว {clearedGearTiers.size}/4 ระดับ
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 lg:shrink-0">
              <ChamferButton
                variant="confirm"
                shimmer
                className="w-full sm:w-auto"
                innerClassName="w-full sm:w-auto px-4 py-2 text-xs whitespace-nowrap"
                onClick={() => {
                  soundFX.playUiClick();
                  setView('gear-select');
                }}
              >
                <Hammer className="h-3.5 w-3.5" />
                <span>เลือกระดับคลังแสง (1–4)</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </ChamferButton>
            </div>
          </div>
        </div>

        {/* Slim Secondary Bar: Resource Dungeon & Save Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D1120]/90 px-2.5 py-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => handleChooseStandardMode('Dungeon')}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{GAME_MODES.Dungeon.nameThai} (ทอง x2.4 · หินตีบวก)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onResetSave();
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-950/35 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-900/50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>รีเซ็ตเซฟเริ่มใหม่</span>
          </button>
        </div>

        {renderKeyBuyModal()}
      </div>
    );
  }

  // ==================== VIEW 1.5: EQUIPMENT FARMING DUNGEON (ANCIENT ARMORY 4 TIERS) ====================
  if (view === 'gear-select') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/35 bg-[#0D1120] px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setView('overview');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-100 hover:border-amber-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับ</span>
            </button>
            <div>
              <div className="font-display text-xs font-bold text-sky-200 sm:text-sm">
                ดันเจี้ยนฟาร์มอุปกรณ์ (คลังแสงโบราณ · 4 ระดับ)
              </div>
              <div className="text-[10px] text-slate-400">
                ใช้กุญแจดันเจี้ยนร่วมกับดันอีโว · แพ้ไม่เสียกุญแจ · กวาดล้างได้ทันทีเมื่อผ่านระดับนั้นแล้ว
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-amber-400/35 bg-slate-950/85 px-2.5 py-1">
            <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="กุญแจดันเจี้ยน" size={18} />
            <div className="font-mono text-[11px] font-black text-amber-200 tabular-nums">
              {currentEvoKeys}/{EVO_KEY_MAX}
            </div>
            <span className="font-mono text-[9.5px] text-slate-400 tabular-nums">
              {isKeysFull ? 'เต็ม' : formatCountdownHHMMSS(evoKeyCountdownMs)}
            </span>
            {!isKeysFull && (
              <button
                type="button"
                onClick={onBuyEvoKey}
                className="inline-flex items-center gap-1 rounded border border-sky-400/60 bg-sky-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200 hover:bg-sky-900"
              >
                <Plus className="h-2.5 w-2.5" />
                <span>+1 ({EVO_KEY_GEM_COST})</span>
              </button>
            )}
          </div>
        </div>

        <ElementalChartBadge />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {GEAR_DUNGEON_TIERS.map((t) => {
            const isCleared = clearedGearTiers.has(t.tier);
            const isDanger = t.recommendedCP > totalSquadCP * 1.15;
            const elemInfo = ELEMENT_INFO[t.bossElement];

            return (
              <div
                key={t.tier}
                className={`relative flex flex-col justify-between gap-2.5 rounded-xl border p-3 backdrop-blur-md transition-all ${
                  t.tier === 4
                    ? 'border-fuchsia-400/55 bg-gradient-to-br from-[#231036]/95 via-slate-900/95 to-slate-950'
                    : t.tier === 3
                      ? 'border-amber-400/45 bg-gradient-to-br from-[#241A0E]/95 via-slate-900/95 to-slate-950'
                      : 'border-sky-400/35 bg-slate-950/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-slate-950"
                      style={{ borderColor: `${elemInfo.colorHex}80` }}
                    >
                      <GlowingElementOrb element={t.bossElement} size={24} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-display text-sm font-black text-white">{t.titleThai}</h4>
                        {isCleared && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-emerald-400/60 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            ผ่านแล้ว
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-300">{t.subtitleThai}</p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-black ${
                      t.tier >= 3
                        ? 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200'
                        : t.tier === 2
                          ? 'border-purple-400/60 bg-purple-500/20 text-purple-200'
                          : 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                    }`}
                  >
                    {t.rarityLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 font-mono text-[10px] tabular-nums">
                  <span className="text-slate-300">
                    บอส: <strong className="text-amber-200">{t.bossNameThai}</strong> ({elemInfo.nameThai})
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-bold ${
                      isDanger
                        ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                        : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    แนะนำ CP {t.recommendedCP.toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] text-amber-200 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <CurrencyKitIcon kind="gold" size={12} />+{t.goldReward.toLocaleString()}
                    </span>
                    <span className="text-emerald-300">+{t.expReward} EXP</span>
                    <span className="text-sky-200">+{t.enhanceStonesReward} หินตีบวก</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isCleared && (
                      <button
                        type="button"
                        onClick={() => handleTriggerSweepGearDungeon(t.tier)}
                        className="ui-spring-btn inline-flex items-center gap-1 rounded-lg border border-emerald-400/75 bg-emerald-600/25 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/35 whitespace-nowrap"
                        title="กวาดล้างทันที (ใช้ 1 กุญแจ)"
                      >
                        <Zap className="h-3 w-3 text-amber-300" />
                        <span>กวาดล้าง</span>
                      </button>
                    )}

                    <ChamferButton
                      variant="confirm"
                      innerClassName="px-3 py-1.5 text-[11px] whitespace-nowrap"
                      onClick={() => handleEnterGearDungeon(t.tier)}
                    >
                      <Swords className="h-3 w-3" />
                      <span>เข้าดันเจี้ยน</span>
                    </ChamferButton>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {renderKeyBuyModal()}
      </div>
    );
  }

  // ==================== VIEW 2: STORY PROGRESSION SELECTOR (CHAPTERS 1-6 x STAGES 1-6) ====================
  if (view === 'story-select') {
    const chStagesCleared = [1, 2, 3, 4, 5, 6].filter((st) =>
      clearedSet.has(getStoryStageId(selectedChapter, st))
    ).length;

    return (
      <div className="space-y-2.5">
        {/* Top Navigation Bar: Back + 6 Chapter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setView('overview');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-[#12172B] px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:border-amber-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ทุกโหมด</span>
            </button>
            <span className="font-display text-xs font-bold text-amber-200">
              เนื้อเรื่องหลัก · ผ่านแล้ว {totalClearedStages}/{STORY_CHAPTER_COUNT * STORY_STAGES_PER_CHAPTER} ด่าน
            </span>
          </div>

          {/* Quick Jump Buttons to Other Modes */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleChooseStandardMode('Endless')}
              className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25"
            >
              อินฟินิต{activeInfiniteWave > 1 ? ` W.${activeInfiniteWave}` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleChooseStandardMode('InfiniteTower')}
              className="rounded-md border border-purple-400/40 bg-purple-500/15 px-2 py-1 text-[10px] font-bold text-purple-200 hover:bg-purple-500/25"
            >
              หอคอย
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setView('gear-select');
              }}
              className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25"
            >
              ดันอุปกรณ์
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setView('raid-select');
              }}
              className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-500/25"
            >
              บอสเรด
            </button>
          </div>
        </div>

        <ElementalChartBadge />

        {/* Chapter 1–6 Slim Horizontal Tab Bar */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {STORY_CHAPTERS.map((ch) => {
            const unlocked = isStoryStageUnlocked(ch.chapter, 1, maxCh, maxSt);
            const active = selectedChapter === ch.chapter;
            const chDone = [1, 2, 3, 4, 5, 6].filter((s) =>
              clearedSet.has(getStoryStageId(ch.chapter, s))
            ).length;
            return (
              <button
                key={ch.chapter}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedChapter(ch.chapter);
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                  active
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500/25 via-slate-900 to-slate-950 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                    : unlocked
                      ? 'border-white/15 bg-slate-900/75 text-slate-200 hover:border-amber-400/50'
                      : 'border-white/10 bg-slate-950/60 text-slate-500 opacity-75'
                }`}
              >
                <GlowingElementOrb element={ch.element} size={16} />
                <div className="leading-tight">
                  <div className="flex items-center gap-1 font-display text-[11px] font-bold whitespace-nowrap">
                    <span>บทที่ {ch.chapter}</span>
                    {!unlocked && <Lock className="h-2.5 w-2.5 text-slate-500" />}
                  </div>
                  <div className="font-mono text-[9px] text-slate-400 tabular-nums">
                    {chDone}/6 ด่าน
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Chapter Backdrop Banner */}
        <div className="relative overflow-hidden rounded-xl border border-amber-400/35 bg-slate-950 p-2.5">
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: `url(${activeChapterDef.backdropUrl})` }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/75 to-slate-950/55" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-slate-950/80">
                <GlowingElementOrb element={activeChapterDef.element} size={26} />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-amber-100">
                  {activeChapterDef.titleThai}
                </h3>
                <p className="text-[10px] text-slate-300">
                  {activeChapterDef.subtitleThai} · บอสบท: <span className="font-bold text-rose-300">{activeChapterDef.bossNameThai}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
              <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
                ผ่าน {chStagesCleared}/{STORY_STAGES_PER_CHAPTER}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-bold text-sky-200">
                <PixelUiIcon src={UI_ICON_URLS.gem} size={12} alt="เพชร" />
                บอส +{activeChapterDef.bossFirstClearGems}
              </span>
            </div>
          </div>
        </div>

        {/* 6 Sub-Stage Cards Grid (X-1 to X-6) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((st) => {
            const stageId = getStoryStageId(selectedChapter, st);
            const unlocked = isStoryStageUnlocked(selectedChapter, st, maxCh, maxSt);
            const cleared = clearedSet.has(stageId);
            const isBoss = st === STORY_STAGES_PER_CHAPTER;
            const isMiniBoss = !isBoss && (st === 3 || st === 5);
            const isCurrentActive =
              currentMode === 'Campaign' &&
              currentStoryChapter === selectedChapter &&
              currentStoryStage === st;
            const firstClearGems = getStoryFirstClearGems(selectedChapter, st);

            return (
              <div
                key={stageId}
                className={`group relative flex flex-col justify-between gap-1.5 rounded-xl border p-2 text-left transition-all ${
                  !unlocked
                    ? 'border-white/10 bg-slate-950/60 opacity-55'
                    : isCurrentActive
                      ? 'border-amber-300 bg-gradient-to-br from-amber-950/70 via-slate-900/90 to-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                      : isBoss
                        ? 'border-rose-400/65 bg-gradient-to-br from-rose-950/60 via-slate-900/90 to-slate-950 hover:border-rose-300'
                        : cleared
                          ? 'border-emerald-400/35 bg-slate-900/80 hover:border-emerald-300/75'
                          : 'border-amber-400/45 bg-slate-900/85 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <GlowingElementOrb element={activeChapterDef.element} size={16} />
                    <span className="font-mono text-xs font-extrabold text-white">
                      ด่าน {stageId}
                    </span>
                  </div>

                  {!unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                  ) : cleared ? (
                    <span className="inline-flex items-center gap-0.5 rounded-xs border border-emerald-400/60 bg-emerald-500/20 px-1 py-0.5 text-[9px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      ผ่านแล้ว
                    </span>
                  ) : isBoss ? (
                    <span className="inline-flex items-center gap-0.5 rounded-xs border border-rose-400/75 bg-rose-600/35 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-rose-200">
                      <Crown className="h-2.5 w-2.5 text-amber-300" />
                      BOSS
                    </span>
                  ) : isMiniBoss ? (
                    <span className="rounded-xs border border-amber-400/50 bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold text-amber-200">
                      มินิบอส
                    </span>
                  ) : (
                    <span className="rounded-xs border border-sky-400/40 bg-sky-500/15 px-1 py-0.5 text-[9px] font-bold text-sky-200">
                      พร้อมลุย
                    </span>
                  )}
                </div>

                <div className="truncate text-[10px] text-slate-300">
                  {isBoss
                    ? `บอส: ${activeChapterDef.bossNameThai}`
                    : isMiniBoss
                      ? `ทัพหัวหน้าด่าน · ${activeChapterDef.titleThai}`
                      : `กองทัพศัตรู · ด่านย่อย ${st}/6`}
                </div>

                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold tabular-nums ${
                      cleared ? 'text-slate-400' : 'text-sky-200'
                    }`}
                  >
                    <PixelUiIcon src={UI_ICON_URLS.gem} size={12} alt="เพชร" />
                    {cleared ? 'รับเพชรแรกแล้ว' : `ครั้งแรก +${firstClearGems}`}
                  </span>

                  {unlocked && (
                    <div className="flex items-center gap-1">
                      {cleared && (
                        <button
                          type="button"
                          onClick={() => onSweepStoryStage(selectedChapter, st)}
                          title={`กวาดล้างด่าน ${stageId} ทันที (รับทอง/EXP/หินตีบวก)`}
                          className="ui-spring-btn inline-flex items-center gap-0.5 rounded-md border border-emerald-400/75 bg-emerald-600/25 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200 hover:bg-emerald-500/35"
                        >
                          <Zap className="h-2.5 w-2.5 text-amber-300" />
                          <span>กวาดล้าง</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleLaunchStory(selectedChapter, st)}
                        className={`ui-spring-btn rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isCurrentActive
                            ? 'bg-amber-400 text-slate-950'
                            : isBoss
                              ? 'bg-rose-600/90 text-white hover:bg-rose-500'
                              : 'bg-sky-600/85 text-white hover:bg-sky-500'
                        }`}
                      >
                        {isCurrentActive ? 'กำลังสู้' : cleared ? 'เล่นซ้ำ' : 'เข้าสู้!'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== VIEW 3: ELEMENTAL RAID BOSS SELECTOR ====================
  const sampleLoot = getRaidBossWaveLoot('Fire', selectedRaidWave);
  const enrageTier = Math.floor(selectedRaidWave / 5);

  return (
    <div className="space-y-3">
      {/* Header + Back Button + Wave Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6C786]/35 bg-[#0D1120] px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setView('overview');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-100 hover:border-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับ</span>
          </button>
          <div>
            <div className="font-display text-xs font-bold text-amber-200 sm:text-sm">
              หอคอยบอสธาตุ · เลือกระดับความยาก Wave
            </div>
            <div className="font-mono text-[10px] text-slate-400 tabular-nums">
              รางวัล Wave {selectedRaidWave}: หินธาตุ +{sampleLoot.stones} · เพชร +{sampleLoot.gems} · ทอง +{sampleLoot.gold.toLocaleString()}
              {enrageTier > 0 ? ` · Enrage Lv.${enrageTier}` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {RAID_WAVE_PRESETS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSelectedRaidWave(w);
              }}
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition ${
                selectedRaidWave === w
                  ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                  : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              W.{w}
            </button>
          ))}
        </div>
      </div>

      <ElementalChartBadge />

      {/* 5 Elemental Raid Boss Cards */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ALL_ELEMENTS.map((el) => {
          const boss = ELEMENTAL_RAID_BOSSES[el];
          const eInfo = ELEMENT_INFO[el];
          const scaled = getRaidBossScaledStats(el, selectedRaidWave);
          const isHighDanger = scaled.recommendedCP > totalSquadCP * 1.15;
          const isCurrentRaid = currentMode === 'ElementalRaid' && currentRaidElement === el;

          return (
            <div
              key={el}
              className={`relative flex flex-col justify-between gap-2 overflow-hidden rounded-xl border p-2.5 backdrop-blur-md transition-all ${
                isCurrentRaid
                  ? 'border-amber-300 bg-slate-900/95 shadow-[0_0_18px_rgba(251,191,36,0.3)]'
                  : 'border-white/15 bg-slate-950/85 hover:border-amber-400/55'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border bg-slate-950/90"
                  style={{
                    borderColor: `${eInfo.colorHex}88`,
                    boxShadow: `0 0 12px ${eInfo.colorHex}33`,
                  }}
                >
                  <BossIdlePreview element={el} size={58} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <GlowingElementOrb element={el} size={20} />
                    <span className="truncate font-display text-xs font-bold text-white">
                      {boss.bossNameThai}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                    <span>W.{selectedRaidWave}</span>
                    <span>·</span>
                    <span>HP {scaled.hp.toLocaleString()}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="inline-flex items-center gap-1 rounded-xs border border-white/10 bg-slate-900 px-1.5 py-0.5 text-slate-300">
                      <span>แพ้ทาง</span>
                      <GlowingElementOrb element={boss.counterElement} size={13} />
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-xs border px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${
                        isHighDanger
                          ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                          : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {isHighDanger && <AlertTriangle className="h-2.5 w-2.5" />}
                      CP {scaled.recommendedCP.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-slate-900/70 px-2 py-1 text-[10px] text-slate-300">
                <div className="flex items-center gap-1 font-bold text-amber-200">
                  <ShieldAlert className="h-3 w-3 text-rose-400" />
                  <span>{boss.skill2.nameThai}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-slate-400">{boss.skill2.descThai}</p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                  <CurrencyKitIcon kind="gem" size={13} />
                  +{sampleLoot.gems} · {eInfo.stoneNameThai} +{sampleLoot.stones}
                </span>
                <ChamferButton
                  variant="confirm"
                  innerClassName="px-3 py-1 text-[11px]"
                  onClick={() => handleLaunchRaid(el)}
                >
                  <Swords className="h-3 w-3" />
                  <span>ท้าทาย!</span>
                </ChamferButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
