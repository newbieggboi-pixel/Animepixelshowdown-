import React, { useEffect, useState } from 'react';
import {
  ELEMENTAL_RAID_BOSSES,
  ELEMENT_INFO,
  EVO_DUNGEON_STONE_REWARD,
  EVO_KEY_GEM_COST,
  EVO_KEY_MAX,
  GEAR_DUNGEON_TIERS,
  ITEM_ICON_URLS,
  STORY_CHAPTERS,
  STORY_CHAPTER_COUNT,
  STORY_STAGES_PER_CHAPTER,
  formatCountdownHHMMSS,
  getNextEvoKeyCountdownMs,
  getRaidBossScaledStats,
  getRaidBossWaveLoot,
  getStoryChapter,
  getStoryStageId,
  isStoryStageUnlocked,
  syncEvoKeyRegen,
  type ElementType,
  type GameMode,
  type PlayerProfile,
} from '../game/data';
import {
  BOSS_RAID_LIST,
  DIFFICULTY_CONFIGS,
  DIFFICULTY_TIERS,
  ELEMENT_DUNGEON_LIST,
  EQUIPMENT_SETS,
  TOWER_MAX_PREVIEW_FLOOR,
  buildAdventureStageData,
  getAdventureStageKey,
  getBossRaidDefinition,
  getTowerFloorConfig,
  type BossRaidId,
  type DifficultyTier,
} from '../game/rpg';
import { BossIdlePreview } from '../game/pixelSprites';
import {
  ChamferButton,
  CurrencyKitIcon,
  GlowingElementOrb,
  PixelUiIcon,
} from './ModernUiKit';
import { soundFX } from '../game/sound';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Film,
  Flame,
  Hammer,
  Infinity as InfinityIcon,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import { useLanguage, getElementLabel, getDifficultyLabel } from '../i18n';

export type BattleSelectorTab = 'Adventure' | 'BossRaid' | 'ElementDungeon' | 'InfiniteTower' | 'LegacyModes';

interface ModeSelectionModalProps {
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
  totalSquadCP: number;
  onSwitchMode: (mode: Exclude<GameMode, 'ElementalRaid' | 'WorldBoss'>) => void;
  onRestartInfiniteWave1: () => void;
  onStartStoryStage: (chapter: number, stage: number, difficulty?: DifficultyTier) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onStartLightEvoDungeon: () => boolean;
  onStartGearDungeon: (tier: number) => boolean;
  onSweepStoryStage: (chapter: number, stage: number, difficulty?: DifficultyTier, count?: 1 | 5) => boolean;
  onSweepLightEvoDungeon: () => boolean;
  onSweepGearDungeon: (tier: number) => boolean;
  onStartBossRaid: (bossId: BossRaidId, difficulty: DifficultyTier) => void;
  onStartElementDungeon: (element: ElementType, difficulty: DifficultyTier) => void;
  onSweepElementDungeon: (element: ElementType, difficulty: DifficultyTier, count: 1 | 5) => boolean;
  onBuyEvoKey: () => boolean;
  onResetSave: () => void;
  onReplayOpeningStory?: () => void;
  onClose: () => void;
}

const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
const RAID_WAVE_PRESETS = [1, 5, 10, 15, 25, 40];

type PendingKeyAction =
  | { type: 'lightEvo' }
  | { type: 'sweepLightEvo' }
  | { type: 'gearDungeon'; tier: number }
  | { type: 'sweepGearDungeon'; tier: number };

const ElementalChartStrip: React.FC = () => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/20 bg-slate-950/85 px-2.5 py-1.5 text-[10px]">
    <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-200">
      <span className="font-extrabold text-amber-300">ชนะทางธาตุ</span>
      <span className="text-slate-600">·</span>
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
        <span className="font-mono text-[9.5px] text-amber-300 tabular-nums">(+30% / -20%)</span>
      </span>
      <span className="text-slate-600">·</span>
      <span className="inline-flex items-center gap-1">
        <GlowingElementOrb element="Light" size={13} />
        <span className="text-yellow-200">แสง</span>
        <span className="text-amber-300">↔</span>
        <GlowingElementOrb element="Dark" size={13} />
        <span className="text-purple-300">มืด</span>
        <span className="font-mono text-[9.5px] text-amber-300 tabular-nums">(+25%)</span>
      </span>
    </div>
  </div>
);

const StarRatingRow: React.FC<{ stars: number }> = ({ stars }) => (
  <div className="inline-flex items-center gap-0.5" aria-label={`ได้ ${stars} จาก 3 ดาว`}>
    {[1, 2, 3].map((idx) => (
      <Star
        key={idx}
        className={`h-3.5 w-3.5 ${
          idx <= stars
            ? 'fill-amber-400 text-amber-300 drop-shadow-[0_0_4px_rgba(251,191,36,0.65)]'
            : 'text-slate-600'
        }`}
      />
    ))}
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
  currentDifficulty,
  currentBossRaidId,
  currentElementDungeonElement,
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
  onStartBossRaid,
  onStartElementDungeon,
  onSweepElementDungeon,
  onBuyEvoKey,
  onResetSave,
  onReplayOpeningStory,
  onClose,
}) => {
  const { lang, L } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<BattleSelectorTab>(() => {
    if (currentMode === 'BossRaid') return 'BossRaid';
    if (currentMode === 'ElementDungeon') return 'ElementDungeon';
    if (currentMode === 'InfiniteTower') return 'InfiniteTower';
    if (
      currentMode === 'Endless' ||
      currentMode === 'LightEvoDungeon' ||
      currentMode === 'GearDungeon' ||
      currentMode === 'ElementalRaid' ||
      currentMode === 'Dungeon'
    ) {
      return 'LegacyModes';
    }
    return 'Adventure';
  });

  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyTier>(
    currentDifficulty ?? 'Normal'
  );
  const [selectedChapter, setSelectedChapter] = useState<number>(
    Math.max(1, Math.min(STORY_CHAPTER_COUNT, currentStoryChapter || profile.maxStoryChapter || 1))
  );
  const [selectedRaidWave, setSelectedRaidWave] = useState<number>(
    currentMode === 'ElementalRaid' ? Math.max(1, currentRaidWave) : 1
  );
  const [confirmResetSave, setConfirmResetSave] = useState(false);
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

  const clearedStorySet = new Set(profile.clearedStoryStages ?? []);
  const clearedGearTiers = new Set(profile.clearedGearDungeonTiers ?? []);
  const clearedElementDungeons = new Set(profile.clearedElementDungeons ?? []);
  const adventureStars = profile.adventureStars ?? {};
  const adventureFirstCleared = new Set(profile.adventureFirstCleared ?? []);

  const maxCh = profile.maxStoryChapter || 1;
  const maxSt = profile.maxStoryStage || 1;
  const activeTowerFloor = Math.max(1, profile.towerFloor ?? 1);
  const highestTowerFloor = Math.max(activeTowerFloor, profile.highestTowerFloor ?? 1);
  const activeInfiniteWave = Math.max(1, currentInfiniteWave || profile.currentInfiniteWave || 1);
  const bestInfiniteWave = Math.max(1, profile.highestInfiniteWave ?? profile.highestWave ?? 1);

  const renderDifficultySelector = () => (
    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-slate-950/90 p-1">
      {DIFFICULTY_TIERS.map((tier) => {
        const cfg = DIFFICULTY_CONFIGS[tier];
        const active = selectedDifficulty === tier;
        return (
          <button
            key={tier}
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setSelectedDifficulty(tier);
            }}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all ${
              active
                ? 'border-amber-300/80 bg-slate-800 text-white shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                : 'border-transparent bg-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: cfg.accentHex }}
            />
            <span>{getDifficultyLabel(tier, lang)}</span>
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
              x{cfg.rewardMult}
            </span>
          </button>
        );
      })}
    </div>
  );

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
              innerClassName="w-full min-h-[44px] py-2 text-xs"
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
              innerClassName="w-full min-h-[44px] py-2 text-xs"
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
              <span>ซื้อ ({EVO_KEY_GEM_COST}) &amp; ลุยต่อ</span>
            </ChamferButton>
          </div>
        </div>
      </div>
    ) : null;

  const isAdventureStageAccessible = (chapter: number, stage: number, diff: DifficultyTier) => {
    const normalUnlocked = isStoryStageUnlocked(chapter, stage, maxCh, maxSt);
    if (diff === 'Normal') return normalUnlocked;
    const normalId = getStoryStageId(chapter, stage);
    const normalKey = getAdventureStageKey(chapter, stage, 'Normal');
    const clearedNormal =
      clearedStorySet.has(normalId) || (adventureStars[normalKey] ?? 0) > 0;
    if (diff === 'Hard') return clearedNormal;
    const hardKey = getAdventureStageKey(chapter, stage, 'Hard');
    return (adventureStars[hardKey] ?? 0) > 0 || clearedNormal;
  };

  const renderCpTag = (recommendedCP: number) => {
    const isUnder = recommendedCP > totalSquadCP;
    const isDanger = recommendedCP > totalSquadCP * 1.18;
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono text-[10.5px] font-bold tabular-nums ${
          isDanger
            ? 'text-rose-300'
            : isUnder
              ? 'text-amber-300'
              : 'text-emerald-300'
        }`}
      >
        {isDanger && <AlertTriangle className="h-3 w-3 shrink-0" />}
        {L('CP แนะนำ', 'Rec. CP')} {recommendedCP.toLocaleString()}
      </span>
    );
  };

  // ==================== RENDER TAB 1: ADVENTURE MODE (1-1 TO 10-6 · NORMAL / HARD / NIGHTMARE) ====================
  const renderAdventureTab = () => {
    const chDef = getStoryChapter(selectedChapter);
    let chapterStars = 0;
    for (let st = 1; st <= STORY_STAGES_PER_CHAPTER; st++) {
      chapterStars += adventureStars[getAdventureStageKey(selectedChapter, st, selectedDifficulty)] ?? 0;
    }

    return (
      <div className="space-y-3">
        {renderDifficultySelector()}

        {/* Chapter Strip (1-10) */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STORY_CHAPTERS.map((ch) => {
            const unlocked = ch.chapter <= maxCh;
            const active = ch.chapter === selectedChapter;
            return (
              <button
                key={ch.chapter}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedChapter(ch.chapter);
                }}
                className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                  active
                    ? 'border-amber-300 bg-amber-500/20 text-[#FFF2CC] shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                    : unlocked
                      ? 'border-white/15 bg-slate-900/85 text-slate-200 hover:border-amber-300/50'
                      : 'border-white/10 bg-slate-950/75 text-slate-500'
                }`}
              >
                <GlowingElementOrb element={ch.element} size={16} />
                <div>
                  <div className="font-mono text-[11px] font-extrabold whitespace-nowrap tabular-nums">
                    {L(`บท ${ch.chapter}`, `Ch. ${ch.chapter}`)}
                  </div>
                  <div className="text-[9.5px] text-slate-400 whitespace-nowrap">
                    {getElementLabel(ch.element, lang)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Chapter Overview Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-900/85 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <GlowingElementOrb element={chDef.element} size={22} />
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-extrabold text-amber-100 sm:text-sm">
                {L(chDef.titleThai, `Chapter ${chDef.chapter}`)} · {getDifficultyLabel(selectedDifficulty, lang)}
              </div>
              <div className="text-[10.5px] text-slate-400">
                {L('บอสประจำบท:', 'Chapter Boss:')}{' '}
                <span className="font-bold text-rose-300">{chDef.bossNameThai}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedChapter === 1 && onReplayOpeningStory && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onClose();
                  onReplayOpeningStory();
                }}
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-purple-400/55 bg-purple-950/55 px-2.5 py-1 text-[11px] font-bold text-purple-100 whitespace-nowrap transition hover:border-purple-300 hover:bg-purple-800/50"
              >
                <Film className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{L('ดูเนื้อเรื่องบทนำ', 'Replay Prologue')}</span>
              </button>
            )}
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-200 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-300" />
              <span>
                {chapterStars}/{STORY_STAGES_PER_CHAPTER * 3} {L('ดาว', 'Stars')}
              </span>
            </div>
          </div>
        </div>

        {/* 6 Stages List */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {Array.from({ length: STORY_STAGES_PER_CHAPTER }, (_, idx) => {
            const stageNum = idx + 1;
            const stageData = buildAdventureStageData(
              selectedChapter,
              stageNum,
              selectedDifficulty
            );
            const stageKey = stageData.stageKey;
            const stars = adventureStars[stageKey] ?? 0;
            const hasFirstCleared =
              adventureFirstCleared.has(stageKey) ||
              (selectedDifficulty === 'Normal' &&
                clearedStorySet.has(getStoryStageId(selectedChapter, stageNum)));
            const unlocked = isAdventureStageAccessible(
              selectedChapter,
              stageNum,
              selectedDifficulty
            );
            const canSweep = stars >= 3;
            const isCurrent =
              currentMode === 'Campaign' &&
              currentStoryChapter === selectedChapter &&
              currentStoryStage === stageNum &&
              currentDifficulty === selectedDifficulty;

            return (
              <div
                key={stageKey}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-3 transition-all ${
                  isCurrent
                    ? 'border-amber-300 bg-slate-900/95 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                    : unlocked
                      ? stageData.isBossStage
                        ? 'border-rose-400/45 bg-slate-950/90'
                        : 'border-white/15 bg-slate-950/85'
                      : 'border-white/10 bg-slate-950/60 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-display text-xs font-extrabold sm:text-sm ${
                          stageData.isBossStage ? 'text-rose-200' : 'text-white'
                        }`}
                      >
                        {stageData.titleThai}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px]">
                      <span className="inline-flex items-center gap-1">
                        {stageData.enemyElements.map((el) => (
                          <GlowingElementOrb key={el} element={el} size={14} />
                        ))}
                      </span>
                      <span className="text-slate-600">·</span>
                      {renderCpTag(stageData.recommendedCP)}
                      <span className="text-slate-600">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-300 tabular-nums">
                        <Clock className="h-3 w-3 text-sky-300" />
                        จำกัด {stageData.turnLimit} เทิร์น
                      </span>
                    </div>
                  </div>
                  <StarRatingRow stars={stars} />
                </div>

                {/* Boss Gimmick Preview on X-6 */}
                {stageData.bossMechanics.length > 0 && (
                  <div className="rounded-lg border border-rose-400/25 bg-rose-950/25 px-2.5 py-1.5 text-[10.5px]">
                    <div className="flex items-center gap-1 font-bold text-rose-200">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>{stageData.bossMechanics[0].nameThai}</span>
                    </div>
                    <p className="mt-0.5 text-slate-300">{stageData.bossMechanics[0].summaryThai}</p>
                    <p className="mt-0.5 font-semibold text-amber-200">
                      วิธีแก้ทาง: {stageData.bossMechanics[0].counterTipThai}
                    </p>
                  </div>
                )}

                {/* Drops Preview */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] text-slate-300 tabular-nums">
                  <span className="text-[#FFF2CC]">
                    ทอง {stageData.drops.goldRange[0].toLocaleString()}-{stageData.drops.goldRange[1].toLocaleString()}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-sky-200">
                    เพชร +{stageData.drops.gems ?? 0}
                    {!hasFirstCleared ? ` (+${stageData.firstClearDrops.gems} เคลียร์แรก)` : ''}
                  </span>
                  {stageData.drops.elementalStones && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-emerald-300">
                        หินธาตุ +{stageData.drops.elementalStones.count}
                      </span>
                    </>
                  )}
                  {!hasFirstCleared && stageData.firstClearDrops.limitedTickets > 0 && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-fuchsia-300">
                        ตั๋วลิมิเต็ด +{stageData.firstClearDrops.limitedTickets}
                      </span>
                    </>
                  )}
                  {stageData.drops.equipmentRarityPool && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-amber-300">
                        อุปกรณ์ [{stageData.drops.equipmentRarityPool.join('/')}]
                      </span>
                    </>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <ChamferButton
                    variant={unlocked ? 'confirm' : 'cancel'}
                    disabled={!unlocked}
                    shimmer={unlocked}
                    className="flex-1"
                    innerClassName="w-full min-h-[44px] px-3 py-2 text-xs"
                    onClick={() => {
                      if (!unlocked) return;
                      soundFX.playConfirmChime();
                      onStartStoryStage(selectedChapter, stageNum, selectedDifficulty);
                      onClose();
                    }}
                  >
                    {unlocked ? (
                      <>
                        <Swords className="h-3.5 w-3.5 shrink-0" />
                        <span>{L(`เข้าด่าน ${selectedChapter}-${stageNum}`, `Battle ${selectedChapter}-${stageNum}`)}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {selectedDifficulty === 'Normal'
                            ? L('ผ่านด่านก่อนหน้า', 'Clear previous stage')
                            : L('เคลียร์ระดับปกติก่อน', 'Clear Normal first')}
                        </span>
                      </>
                    )}
                  </ChamferButton>

                  {canSweep ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          onSweepStoryStage(selectedChapter, stageNum, selectedDifficulty, 1);
                        }}
                        className="min-h-[44px] rounded-lg border border-sky-400/60 bg-sky-950/60 px-3 text-xs font-extrabold text-sky-100 whitespace-nowrap hover:bg-sky-900/80"
                      >
                        {L('กวาด x1', 'Sweep x1')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          onSweepStoryStage(selectedChapter, stageNum, selectedDifficulty, 5);
                        }}
                        className="min-h-[44px] rounded-lg border border-amber-400/60 bg-amber-950/60 px-3 text-xs font-extrabold text-amber-100 whitespace-nowrap hover:bg-amber-900/80"
                      >
                        {L('กวาด x5', 'Sweep x5')}
                      </button>
                    </>
                  ) : unlocked ? (
                    <span className="text-[10px] text-slate-400">
                      {L('เคลียร์ 3★ เพื่อปลดล็อกกวาดล้าง', '3★ Clear to unlock Sweep')}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ==================== RENDER TAB 2: BOSS RAID (5 BOSSES × 3 DIFFICULTIES) ====================
  const renderBossRaidTab = () => {
    const diffCfg = DIFFICULTY_CONFIGS[selectedDifficulty];
    const bestTiers = profile.bossRaidBestTiers ?? {};

    return (
      <div className="space-y-3">
        {renderDifficultySelector()}
        <ElementalChartStrip />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {BOSS_RAID_LIST.map((boss) => {
            const recCP = Math.round(boss.baseRecommendedCP * diffCfg.cpMult);
            const setSpec = EQUIPMENT_SETS[boss.recommendedSetId];
            const bestTier = bestTiers[boss.id];
            const isCurrent =
              currentMode === 'BossRaid' &&
              currentBossRaidId === boss.id &&
              currentDifficulty === selectedDifficulty;

            return (
              <div
                key={boss.id}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition-all ${
                  isCurrent
                    ? 'border-amber-300 bg-slate-900/95 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                    : 'border-white/15 bg-slate-950/90 hover:border-amber-400/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border bg-slate-950"
                    style={{
                      borderColor: `${boss.accentHex}88`,
                      boxShadow: `0 0 14px ${boss.accentHex}33`,
                    }}
                  >
                    <BossIdlePreview element={boss.element} size={56} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <GlowingElementOrb element={boss.element} size={18} />
                        <span className="truncate font-display text-sm font-extrabold text-white">
                          {boss.nameThai}
                        </span>
                      </div>
                      {bestTier && (
                        <span className="font-mono text-[10px] font-bold text-emerald-300">
                          เคลียร์สูงสุด: {DIFFICULTY_CONFIGS[bestTier].shortThai}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">{boss.titleThai}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {renderCpTag(recCP)}
                      <span className="text-slate-600">·</span>
                      <span className="text-[10.5px] font-bold text-sky-200">
                        เซ็ตดรอป: {setSpec?.nameThai ?? boss.recommendedSetId}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Gimmick & Counter Box */}
                {boss.mechanics.map((mech) => (
                  <div
                    key={mech.id}
                    className="rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-amber-200">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>กลไกบอส: {mech.nameThai}</span>
                    </div>
                    <p className="mt-0.5 text-slate-300">{mech.summaryThai}</p>
                    <p className="mt-1 font-semibold text-emerald-300">
                      วิธีแก้ทาง: {mech.counterTipThai}
                    </p>
                  </div>
                ))}

                {/* Reward Preview & Launch */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-amber-200 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <CurrencyKitIcon kind="gem" size={13} />+
                      {selectedDifficulty === 'Nightmare'
                        ? 140
                        : selectedDifficulty === 'Hard'
                          ? 85
                          : 50}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-200">
                      {ELEMENT_INFO[boss.element].stoneNameThai} +
                      {selectedDifficulty === 'Nightmare'
                        ? 6
                        : selectedDifficulty === 'Hard'
                          ? 4
                          : 2}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-purple-200">
                      อุปกรณ์ [{selectedDifficulty === 'Nightmare' ? 'SSR/UR' : 'SR/SSR'}]
                    </span>
                  </div>

                  <ChamferButton
                    variant="confirm"
                    shimmer
                    innerClassName="min-h-[44px] px-4 py-2 text-xs"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onStartBossRaid(boss.id, selectedDifficulty);
                      onClose();
                    }}
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>ท้าทายบอส!</span>
                  </ChamferButton>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ==================== RENDER TAB 3: ELEMENT DUNGEON (5 ELEMENTS × 3 DIFFICULTIES + SWEEP) ====================
  const renderElementDungeonTab = () => {
    const diffCfg = DIFFICULTY_CONFIGS[selectedDifficulty];
    const bestTiers = profile.elementDungeonBestTiers ?? {};

    return (
      <div className="space-y-3">
        {renderDifficultySelector()}
        <ElementalChartStrip />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ELEMENT_DUNGEON_LIST.map((dg) => {
            const eInfo = ELEMENT_INFO[dg.element];
            const recCP = Math.round(dg.baseRecommendedCP * diffCfg.cpMult);
            const clearKey = `${dg.element}:${selectedDifficulty}`;
            const isCleared = clearedElementDungeons.has(clearKey);
            const bestTier = bestTiers[dg.element];
            const isCurrent =
              currentMode === 'ElementDungeon' &&
              currentElementDungeonElement === dg.element &&
              currentDifficulty === selectedDifficulty;

            return (
              <div
                key={dg.element}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition-all ${
                  isCurrent
                    ? 'border-amber-300 bg-slate-900/95 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                    : 'border-white/15 bg-slate-950/90 hover:border-amber-400/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <GlowingElementOrb element={dg.element} size={28} />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-extrabold text-white">
                        {dg.nameThai}
                      </div>
                      <div className="truncate text-[10.5px] text-slate-400">{dg.subtitleThai}</div>
                    </div>
                  </div>
                  {bestTier && (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {DIFFICULTY_CONFIGS[bestTier].shortThai}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                  {renderCpTag(recCP)}
                  <span className="text-slate-600">·</span>
                  <span className="font-mono text-slate-300">3 เวฟ (เวฟ 3 บอส)</span>
                </div>

                <div className="rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2 text-[10.5px]">
                  <div className="font-bold text-amber-200">{dg.advantageTipThai}</div>
                  {dg.bossMechanics[0] && (
                    <div className="mt-1 text-slate-300">
                      บอสเวฟ 3 ({dg.bossNameThai}): {dg.bossMechanics[0].nameThai}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-slate-200 tabular-nums">
                  <span>
                    {eInfo.stoneNameThai} +
                    {selectedDifficulty === 'Nightmare'
                      ? 8
                      : selectedDifficulty === 'Hard'
                        ? 5
                        : 3}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-sky-200">
                    เพชร +
                    {selectedDifficulty === 'Nightmare'
                      ? 55
                      : selectedDifficulty === 'Hard'
                        ? 35
                        : 20}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-amber-300">
                    อุปกรณ์ [{selectedDifficulty === 'Nightmare' ? 'SSR/UR' : 'SR/SSR'}]
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="flex-1"
                    innerClassName="w-full min-h-[44px] px-3 py-2 text-xs"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onStartElementDungeon(dg.element, selectedDifficulty);
                      onClose();
                    }}
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>เข้าดัน {eInfo.nameThai}</span>
                  </ChamferButton>

                  {isCleared ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          onSweepElementDungeon(dg.element, selectedDifficulty, 1);
                        }}
                        className="min-h-[44px] rounded-lg border border-sky-400/60 bg-sky-950/60 px-3 text-xs font-extrabold text-sky-100 whitespace-nowrap hover:bg-sky-900/80"
                      >
                        กวาด x1
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playConfirmChime();
                          onSweepElementDungeon(dg.element, selectedDifficulty, 5);
                        }}
                        className="min-h-[44px] rounded-lg border border-amber-400/60 bg-amber-950/60 px-3 text-xs font-extrabold text-amber-100 whitespace-nowrap hover:bg-amber-900/80"
                      >
                        กวาด x5
                      </button>
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-400">
                      เคลียร์ระดับนี้ 1 ครั้งเพื่อปลดล็อกกวาดล้าง
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ==================== RENDER TAB 4: INFINITE TOWER (FLOORS 1-30+ WITH MODIFIERS) ====================
  const renderInfiniteTowerTab = () => {
    const maxPreview = Math.max(TOWER_MAX_PREVIEW_FLOOR, activeTowerFloor + 5);
    const floors = Array.from({ length: maxPreview }, (_, i) => i + 1);
    const curCfg = getTowerFloorConfig(activeTowerFloor);

    return (
      <div className="space-y-3">
        {/* Top Active Floor Callout */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-400/50 bg-gradient-to-r from-[#1D1234] to-[#0D1326] p-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-purple-300" />
              <span className="font-display text-sm font-black text-white sm:text-base">
                หอคอยไร้สิ้นสุด · ชั้นปัจจุบัน {activeTowerFloor}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-300 tabular-nums">
              <span>สถิติสูงสุด: ชั้น {highestTowerFloor}</span>
              <span className="text-slate-600">·</span>
              {renderCpTag(curCfg.recommendedCP)}
              <span className="text-slate-600">·</span>
              <span className="text-purple-200">
                ดรอปอุปกรณ์ 6 ช่อง [{curCfg.rewardPreview.equipmentRarityPool?.join('/') ?? 'SR/SSR'}]
              </span>
            </div>
            {curCfg.modifiers.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {curCfg.modifiers.map((mod) => (
                  <span
                    key={mod.id}
                    className="rounded border border-purple-300/35 bg-purple-950/70 px-2 py-0.5 text-[10px] font-bold text-purple-100"
                  >
                    เงื่อนไขชั้น: {mod.nameThai}
                  </span>
                ))}
              </div>
            )}
          </div>

          <ChamferButton
            variant="confirm"
            shimmer
            innerClassName="min-h-[44px] px-4 py-2 text-xs"
            onClick={() => {
              soundFX.playConfirmChime();
              onSwitchMode('InfiniteTower');
              onClose();
            }}
          >
            <Swords className="h-4 w-4" />
            <span>ลุยหอคอยชั้น {activeTowerFloor}</span>
          </ChamferButton>
        </div>

        {/* Floors Ladder (1 to 30+) */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {floors.map((floor) => {
            const cfg = getTowerFloorConfig(floor);
            const isCleared = floor < activeTowerFloor;
            const isCurrentFloor = floor === activeTowerFloor;
            const bossDef = cfg.bossRaidId ? getBossRaidDefinition(cfg.bossRaidId) : null;

            return (
              <div
                key={floor}
                className={`flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 transition-all ${
                  isCurrentFloor
                    ? 'border-amber-300 bg-purple-950/45 shadow-[0_0_16px_rgba(251,191,36,0.25)]'
                    : cfg.isBossFloor
                      ? 'border-rose-400/45 bg-slate-950/95'
                      : isCleared
                        ? 'border-emerald-400/30 bg-slate-950/70'
                        : 'border-white/10 bg-slate-950/85'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <GlowingElementOrb element={cfg.element} size={16} />
                    <span className="truncate font-display text-xs font-extrabold text-white">
                      {cfg.isBossFloor ? `ชั้น ${floor} · บอส` : `ชั้น ${floor}`}
                    </span>
                  </div>
                  {isCleared ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      ผ่านแล้ว
                    </span>
                  ) : isCurrentFloor ? (
                    <span className="font-mono text-[10px] font-extrabold text-amber-300">
                      ชั้นถัดไป
                    </span>
                  ) : (
                    <Lock className="h-3 w-3 text-slate-600" />
                  )}
                </div>

                {bossDef && (
                  <div className="text-[10.5px] font-bold text-rose-200">
                    {bossDef.nameThai} · {bossDef.mechanics[0]?.nameThai}
                  </div>
                )}

                {cfg.modifiers.length > 0 && (
                  <div className="space-y-0.5 text-[10px] text-purple-200">
                    {cfg.modifiers.map((mod) => (
                      <div key={mod.id} className="truncate">
                        • {mod.nameThai}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 font-mono text-[10px] tabular-nums">
                  {renderCpTag(cfg.recommendedCP)}
                  <span className="text-sky-200">
                    +{cfg.rewardPreview.gems} เพชร
                    {(cfg.rewardPreview.limitedTickets ?? 0) > 0
                      ? ` · +${cfg.rewardPreview.limitedTickets} ตั๋ว`
                      : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ==================== RENDER TAB 5: LEGACY MODES & UTILITIES ====================
  const renderLegacyModesTab = () => {
    const sampleLoot = getRaidBossWaveLoot('Fire', selectedRaidWave);
    return (
      <div className="space-y-3">
        {/* Shared Dungeon Key Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-slate-950/90 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="กุญแจดันเจี้ยน" size={24} />
            <div>
              <div className="font-display font-bold text-[#FFF2CC]">
                กุญแจดันเจี้ยนเสริม: {currentEvoKeys}/{EVO_KEY_MAX}
              </div>
              <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                {currentEvoKeys >= EVO_KEY_MAX
                  ? 'กุญแจเต็มแล้ว'
                  : `รีเจน +1 ดอกใน ${formatCountdownHHMMSS(evoKeyCountdownMs)}`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onBuyEvoKey();
            }}
            disabled={currentEvoKeys >= EVO_KEY_MAX || profile.gems < EVO_KEY_GEM_COST}
            className="min-h-[40px] rounded-lg border border-amber-400/60 bg-amber-950/60 px-3 py-1.5 text-xs font-extrabold text-amber-200 disabled:opacity-45"
          >
            ซื้อ +1 กุญแจ ({EVO_KEY_GEM_COST} เพชร)
          </button>
        </div>

        {/* Endless + Light Evo Dungeon */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="rounded-xl border border-sky-400/35 bg-slate-950/85 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-sky-200">
                <InfinityIcon className="h-4 w-4" />
                <span>โหมดอินฟินิต (Endless)</span>
              </div>
              <span className="font-mono text-[10.5px] text-slate-300 tabular-nums">
                Wave {activeInfiniteWave} · สถิติ W.{bestInfiniteWave}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              ไต่คลื่นศัตรูไม่รู้จบเพื่อทำอันดับ Leaderboard
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <ChamferButton
                variant="confirm"
                className="flex-1"
                innerClassName="w-full min-h-[44px] py-2 text-xs"
                onClick={() => {
                  soundFX.playConfirmChime();
                  onSwitchMode('Endless');
                  onClose();
                }}
              >
                <span>ลุยต่อ Wave {activeInfiniteWave}</span>
              </ChamferButton>
              {activeInfiniteWave > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playConfirmChime();
                    onRestartInfiniteWave1();
                    onClose();
                  }}
                  className="min-h-[44px] rounded-lg border border-white/15 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-amber-300"
                >
                  เริ่ม W.1
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-yellow-400/35 bg-slate-950/85 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-yellow-200">
                <Sparkles className="h-4 w-4" />
                <span>ดันอีโวธาตุแสง (Goku Evo)</span>
              </div>
              <span className="font-mono text-[10.5px] text-yellow-300 tabular-nums">
                หินอีโว +{EVO_DUNGEON_STONE_REWARD}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              3 เวฟ · หักกุญแจเฉพาะตอนชนะเวฟ 3 เท่านั้น
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <ChamferButton
                variant="confirm"
                className="flex-1"
                innerClassName="w-full min-h-[44px] py-2 text-xs"
                onClick={() => {
                  if (currentEvoKeys <= 0) {
                    setPendingKeyAction({ type: 'lightEvo' });
                    return;
                  }
                  if (onStartLightEvoDungeon()) onClose();
                }}
              >
                <span>เข้าดันอีโวแสง</span>
              </ChamferButton>
              {profile.clearedLightEvoDungeon && (
                <button
                  type="button"
                  onClick={() => {
                    if (currentEvoKeys <= 0) {
                      setPendingKeyAction({ type: 'sweepLightEvo' });
                      return;
                    }
                    onSweepLightEvoDungeon();
                  }}
                  className="min-h-[44px] rounded-lg border border-sky-400/60 bg-sky-950/60 px-3 text-xs font-extrabold text-sky-100"
                >
                  กวาดล้าง
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Gear Dungeon Tiers 1-4 */}
        <div className="rounded-xl border border-white/15 bg-slate-950/85 p-3">
          <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-cyan-200">
            <Hammer className="h-4 w-4" />
            <span>คลังแสงโบราณ (Gear Dungeon ระดับ 1–4)</span>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {GEAR_DUNGEON_TIERS.map((td) => {
              const cleared = clearedGearTiers.has(td.tier);
              return (
                <div
                  key={td.tier}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-xs font-bold text-white">
                      {td.titleThai}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                      CP {td.recommendedCP.toLocaleString()} · {td.rarityLabel}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentEvoKeys <= 0) {
                          setPendingKeyAction({ type: 'gearDungeon', tier: td.tier });
                          return;
                        }
                        if (onStartGearDungeon(td.tier)) onClose();
                      }}
                      className="min-h-[38px] rounded-lg border border-amber-400/60 bg-amber-500/20 px-2.5 text-[11px] font-bold text-amber-100"
                    >
                      ลุย
                    </button>
                    {cleared && (
                      <button
                        type="button"
                        onClick={() => {
                          if (currentEvoKeys <= 0) {
                            setPendingKeyAction({ type: 'sweepGearDungeon', tier: td.tier });
                            return;
                          }
                          onSweepGearDungeon(td.tier);
                        }}
                        className="min-h-[38px] rounded-lg border border-sky-400/60 bg-sky-500/20 px-2.5 text-[11px] font-bold text-sky-100"
                      >
                        กวาด
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Classic Elemental Raid Wave Quick Launcher */}
        <div className="rounded-xl border border-white/15 bg-slate-950/85 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-amber-200">
              <Flame className="h-4 w-4 text-orange-400" />
              <span>หอคอยบอสธาตุแบบ Wave ({sampleLoot.stones} หินธาตุ / {sampleLoot.gems} เพชร)</span>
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
                  className={`rounded border px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                    selectedRaidWave === w
                      ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                      : 'border-white/10 bg-slate-900 text-slate-400'
                  }`}
                >
                  W.{w}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {ALL_ELEMENTS.map((el) => {
              const boss = ELEMENTAL_RAID_BOSSES[el];
              const scaled = getRaidBossScaledStats(el, selectedRaidWave);
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => {
                    soundFX.playConfirmChime();
                    onStartElementalRaid(el, selectedRaidWave);
                    onClose();
                  }}
                  className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-white/15 bg-slate-900/90 px-2 py-1.5 text-center hover:border-amber-300"
                >
                  <div className="flex items-center gap-1 text-[11px] font-bold text-white">
                    <GlowingElementOrb element={el} size={14} />
                    <span>{ELEMENT_INFO[el].nameThai}</span>
                  </div>
                  <span className="font-mono text-[9.5px] text-slate-400 tabular-nums">
                    {boss.bossNameThai.slice(0, 10)} · CP {scaled.recommendedCP.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Safe Save Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/25 bg-rose-950/15 px-3 py-2">
          <div className="text-[11px] text-slate-300">
            รีเซ็ตข้อมูลเซฟท้องถิ่น (Local Save) เพื่อเริ่มเล่นใหม่ทั้งหมด
          </div>
          {confirmResetSave ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetSave(false);
                  onResetSave();
                  onClose();
                }}
                className="min-h-[38px] rounded-lg border border-rose-400 bg-rose-600 px-3 text-xs font-extrabold text-white"
              >
                ยืนยันรีเซ็ต
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetSave(false)}
                className="min-h-[38px] rounded-lg border border-white/20 bg-slate-900 px-3 text-xs font-bold text-slate-200"
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetSave(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-950/60 px-3 text-xs font-bold text-rose-200 hover:bg-rose-900/70"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตเซฟ</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const tabItems: { id: BattleSelectorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'Adventure', label: L('ผจญภัย', 'Adventure'), icon: <BookOpen className="h-4 w-4" /> },
    { id: 'BossRaid', label: L('เรดบอส', 'Boss Raid'), icon: <ShieldAlert className="h-4 w-4" /> },
    { id: 'ElementDungeon', label: L('ดันเจี้ยนธาตุ', 'Element Dungeon'), icon: <Flame className="h-4 w-4" /> },
    { id: 'InfiniteTower', label: L('หอคอยไร้สิ้นสุด', 'Infinite Tower'), icon: <Crown className="h-4 w-4" /> },
    { id: 'LegacyModes', label: L('โหมดเสริม', 'Extra Modes'), icon: <Zap className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-3">
      {renderKeyBuyModal()}

      {/* Header Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-[#0D1120] px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <Swords className="h-4 w-4 text-amber-300" />
          <span className="font-display font-extrabold text-amber-100">
            {L('ศูนย์บัญชาการการรบ (PvE)', 'Battle Command Center (PvE)')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-amber-200 tabular-nums">
          <span>{L('CP ทีม', 'Squad CP')} {totalSquadCP.toLocaleString()}</span>
          <span className="text-slate-600">·</span>
          <span>{L('ผจญภัย', 'Story')} {maxCh}-{maxSt}</span>
          <span className="text-slate-600">·</span>
          <span>{L('หอคอยชั้น', 'Tower F.')} {activeTowerFloor}</span>
        </div>
      </div>

      {/* 4 Primary Mobile-First PvE Tabs + Secondary Utility Tab */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabItems.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setActiveSubTab(tab.id);
              }}
              className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold whitespace-nowrap transition-all ${
                active
                  ? 'border-amber-300 bg-gradient-to-b from-amber-500/30 to-amber-700/20 text-[#FFF2CC] shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                  : 'border-white/15 bg-slate-900/80 text-slate-300 hover:border-amber-300/45 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Mode Tab Panel */}
      {activeSubTab === 'Adventure' && renderAdventureTab()}
      {activeSubTab === 'BossRaid' && renderBossRaidTab()}
      {activeSubTab === 'ElementDungeon' && renderElementDungeonTab()}
      {activeSubTab === 'InfiniteTower' && renderInfiniteTowerTab()}
      {activeSubTab === 'LegacyModes' && renderLegacyModesTab()}
    </div>
  );
};
