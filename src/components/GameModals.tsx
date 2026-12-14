import React, { useState, useCallback, useEffect } from 'react';
import {
  X,
  Sparkles,
  ArrowUpCircle,
  Shield,
  Check,
  Dices,
  Star,
  Recycle,
  LockOpen,
  Gem,
  Sword,
  Zap,
} from 'lucide-react';
import {
  HEROES,
  HERO_LIST,
  LIMITED_UR_HERO_IDS,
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
  calculateHeroStats,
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
} from '../game/data';
import { HeroPortraitFrame, RarityBadge } from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  ChamferButton,
  ChamferedModalFrame,
  CurrencyKitIcon,
  GlowingElementOrb,
  ItemSheetIcon,
  RoleDiamondBadge,
  SummonTicketIcon,
  resolveHeroRoleKind,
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
  isNew: boolean;
  keptAsCopy: boolean;
  wasSalvaged: boolean;
  soulShardsGained: number;
  starFragmentsGained: number;
}

export type GameTab = 'Play' | 'Heroes' | 'Bag' | 'Summon' | 'Modes';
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
  profile: PlayerProfile;
  currentMode: GameMode;
  currentRaidElement: ElementType;
  currentRaidWave: number;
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
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onResetSave: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeTab,
  onClose,
  profile,
  currentMode,
  currentRaidElement,
  currentRaidWave,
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
  onStartElementalRaid,
  onResetSave,
}) => {
  const [heroSubTab, setHeroSubTab] = useState<HeroSubTab>('roster');
  const [selectedTraitHeroId, setSelectedTraitHeroId] = useState<string>(
    () => profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'FireDragonFighter'
  );
  const [slotFilter, setSlotFilter] = useState<'All' | GearSlot>('All');
  const [summonBanner, setSummonBanner] = useState<'limited' | 'standard'>('limited');
  const [pendingCutscenePulls, setPendingCutscenePulls] = useState<SummonPullResult[] | null>(null);
  const [lastPulls, setLastPulls] = useState<SummonPullResult[] | null>(null);
  const [shakingGearUid, setShakingGearUid] = useState<string | null>(null);
  const [enhanceFeedback, setEnhanceFeedback] = useState<{
    uid: string;
    ok: boolean;
    msg: string;
  } | null>(null);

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
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#06080F]/84 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <ChamferedModalFrame
            key={activeTab}
            className={`max-h-full w-full ${activeTab === 'Modes' ? 'max-w-5xl' : 'max-w-4xl'}`}
          >
            {/* Section 1 Chamfered Modal Header with Ornate Header Plaque */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6C786]/28 bg-[#0E1324]/92 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-3 pl-3">
                <div className="ui-modal-plaque">
                  <div className="ui-modal-plaque-inner">
                    <span className="inline-block h-2 w-2 rotate-45 bg-[#FFF2CC] shadow-[0_0_8px_#E6C786]" />
                    <h2 className="font-display text-sm font-bold tracking-wide text-[#FFF2CC] sm:text-base">
                      {activeTab === 'Heroes' && 'ทำเนียบฮีโร่ · นิสัย · อัปดาว · ปลดลิมิต'}
                      {activeTab === 'Bag' && 'กระเป๋าอุปกรณ์และตีบวก'}
                      {activeTab === 'Summon' && 'แท่นอัญเชิญจันทราทมิฬ'}
                      {activeTab === 'Modes' && 'เลือกโหมดด่านและบอสเรดธาตุ'}
                    </h2>
                  </div>
                </div>
                {activeTab === 'Heroes' && (
                  <span className="font-mono text-xs text-[#E6C786] tabular-nums">
                    พลังรบทีมรวม {totalSquadCP.toLocaleString()} CP · ครอบครอง{' '}
                    {Object.keys(profile.ownedHeroes).length}/{HERO_LIST.length}
                  </span>
                )}
                {activeTab === 'Bag' && (
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
                    <span>อุปกรณ์ทั้งหมด {profile.gearInventory.length} ชิ้น</span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={16} />
                      {profile.gems.toLocaleString()} เพชร
                    </span>
                  </span>
                )}
                {activeTab === 'Summon' && (
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-purple-200 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={16} />
                      {profile.gems.toLocaleString()}
                    </span>
                    <span className="text-[#E6C786]/40">·</span>
                    <span>
                      UR Pity: {profile.urPityCount}/{UR_PITY_THRESHOLD}
                    </span>
                  </span>
                )}
                {activeTab === 'Modes' && (
                  <span className="font-mono text-xs text-[#E6C786] tabular-nums">
                    พลังรบทีมปัจจุบัน {totalSquadCP.toLocaleString()} CP
                  </span>
                )}
              </div>
              <ChamferButton
                variant="cancel"
                innerClassName="px-3.5 py-1.5"
                onClick={() => {
                  soundFX.playModalClose();
                  onClose();
                }}
              >
                <X className="h-3.5 w-3.5 text-[#E6C786]" />
                <span>ปิด</span>
              </ChamferButton>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* ================= HEROES TAB ================= */}
              {activeTab === 'Heroes' && (
                <div className="space-y-4">
                  {/* Sub-Navigation & Auto-Equip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6C786]/20 pb-3.5">
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('roster');
                        }}
                        className={`ui-spring-btn flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          heroSubTab === 'roster'
                            ? 'ui-gold-bevel text-[#FFF2CC]'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <LockOpen className="h-3.5 w-3.5" />
                        จัดทีม &amp; เลเวล/ปลดลิมิต
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('gear');
                        }}
                        className={`ui-spring-btn flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          heroSubTab === 'gear'
                            ? 'ui-gold-bevel text-[#FFF2CC]'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Sword className="h-3.5 w-3.5" />
                        อุปกรณ์สวมใส่ (Gear)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('traits');
                        }}
                        className={`ui-spring-btn flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          heroSubTab === 'traits'
                            ? 'ui-gold-bevel text-[#FFF2CC]'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Dices className="h-3.5 w-3.5" />
                        สุ่มนิสัย ({profile.traitTokens})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setHeroSubTab('stars');
                        }}
                        className={`ui-spring-btn flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          heroSubTab === 'stars'
                            ? 'ui-gold-bevel text-[#FFF2CC]'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                        อัปดาว 1★–6★ ({profile.starFragments})
                      </button>
                    </div>

                    <ChamferButton
                      variant="confirm"
                      shimmer
                      innerClassName="px-4 py-2"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        onAutoEquipBestTeam();
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#FFF2CC]" />
                      <span>จัดตัวที่ดีที่สุด</span>
                    </ChamferButton>
                  </div>

                  {/* ---------- SUB-TAB 1: ROSTER, LEVEL UP & BREAKTHROUGH ---------- */}
                  {heroSubTab === 'roster' && (
                    <div className="space-y-4">
                      {/* Elemental Stones & Gold Summary Bar with Direct-Sliced Orbs & Gold Icon */}
                      <div className="ui-chamfer-card">
                        <div className="ui-chamfer-card-inner flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                          <span className="font-semibold text-[#E6C786]">คลังหินธาตุปลดลิมิต:</span>
                          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                            {ALL_ELEMENTS.map((el) => (
                              <span
                                key={el}
                                className={`inline-flex items-center gap-1 ${ELEMENT_INFO[el].textClass} whitespace-nowrap`}
                              >
                                <GlowingElementOrb element={el} size={18} />
                                {ELEMENT_INFO[el].nameThai}{' '}
                                <strong>{profile.elementalStones[el] ?? 0}</strong>
                              </span>
                            ))}
                            <span className="text-[#E6C786]/35">|</span>
                            <span className="inline-flex items-center gap-1 text-[#FFF2CC] whitespace-nowrap">
                              <CurrencyKitIcon kind="gold" size={16} />
                              <strong>{profile.gold.toLocaleString()}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
                            const trait = owned?.traitId ? TRAITS[owned.traitId] : null;
                            const traitRInfo = trait ? TRAIT_RARITY_INFO[trait.rarity] : null;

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

                            return (
                              <div
                                key={hero.id}
                                style={{ '--stagger-i': Math.min(heroIdx, 8) } as React.CSSProperties}
                                className={`ui-card-stagger flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                                  inSquad
                                    ? hero.rarity === 'UR'
                                      ? 'border-[#E6C786] bg-gradient-to-br from-[#231636] to-[#111526] shadow-[0_0_16px_rgba(230,199,134,0.22)]'
                                      : 'border-[#E6C786]/75 bg-[#151B31]'
                                    : owned
                                      ? 'border-[#E6C786]/30 bg-[#101526]'
                                      : 'border-slate-800/60 bg-[#0D101D] opacity-65'
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <HeroPortraitFrame heroId={hero.id} size={58} />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <h3
                                        className={`truncate font-display text-base font-bold ${rarity.textClass}`}
                                      >
                                        {hero.nameThai}
                                      </h3>
                                      <div className="flex shrink-0 items-center gap-1.5">
                                        <RoleDiamondBadge role={resolveHeroRoleKind(hero)} size={21} />
                                        <RarityBadge rarity={hero.rarity} />
                                      </div>
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                      <span>ธาตุ{elem.nameThai}</span>
                                      <span className="mx-1.5">·</span>
                                      <span className="text-slate-200">
                                        {hero.attackType === 'Melee' ? 'ตีใกล้' : 'ยิงไกล'}
                                      </span>
                                      <span className="mx-1.5">·</span>
                                      <span className="font-mono text-slate-300 tabular-nums">
                                        +{(rarity.levelGrowth * 100).toFixed(1)}%/Lv
                                      </span>
                                      {owned && (
                                        <>
                                          <span className="mx-1.5">·</span>
                                          <span className="font-mono text-amber-300 tabular-nums">
                                            ★{owned.stars} Lv.{owned.level}/{owned.levelCap}
                                          </span>
                                        </>
                                      )}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11px]">
                                      <span
                                        className={
                                          hero.rarity === 'UR'
                                            ? 'font-bold text-fuchsia-300'
                                            : 'font-semibold text-sky-300'
                                        }
                                      >
                                        {hero.rarity === 'UR'
                                          ? `อัลติเมท (${hero.ultimateMultiplier}x AoE · เจาะเกราะ 25%)`
                                          : `${rarity.skillCategoryThai} (${hero.ultimateMultiplier}x${
                                              hero.ultimateTargetType === 'LinePierce'
                                                ? ' ทะลวงแนว'
                                                : ' เดี่ยว'
                                            })`}
                                      </span>
                                      <span className="text-slate-400"> · {hero.ultimateNameThai}</span>
                                    </p>
                                    {owned && trait && traitRInfo && (
                                      <p className="mt-1 truncate text-xs">
                                        <span className="text-slate-400">นิสัย: </span>
                                        <span className={`font-semibold ${traitRInfo.textClass}`}>
                                          {trait.nameThai}
                                        </span>
                                        <span className="text-slate-300"> ({trait.descThai})</span>
                                      </p>
                                    )}
                                    {stats ? (
                                      <div className="mt-1 space-y-0.5">
                                        <p className="font-mono text-xs text-slate-300 tabular-nums">
                                          CP {stats.combatPower.toLocaleString()} · ATK {stats.atk} · HP{' '}
                                          {stats.hp} · อุปกรณ์ {equippedCount}/3
                                        </p>
                                        {stats.activeSetId && GEAR_SETS[stats.activeSetId] && (
                                          <p className="font-mono text-[11px] font-bold text-[#E6C786]">
                                            [เซ็ท 3/3] {GEAR_SETS[stats.activeSetId].nameThai}
                                          </p>
                                        )}
                                      </div>
                                    ) : (
                                      <p className="mt-1 text-xs text-slate-500">
                                        ยังไม่ได้รับ — สุ่มได้จากแท่นอัญเชิญ
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {owned && (
                                  <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
                                    {/* Level Up or Breakthrough Row */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      {!isAtCap ? (
                                        <ChamferButton
                                          variant="confirm"
                                          disabled={profile.gold < lvCost}
                                          className="flex-1"
                                          innerClassName="w-full px-3 py-1.5 font-mono text-xs tabular-nums"
                                          onClick={() => onLevelUpHero(hero.id)}
                                        >
                                          <ArrowUpCircle className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                          <span>อัปเลเวล +1 ({lvCost.toLocaleString()} ทอง)</span>
                                        </ChamferButton>
                                      ) : btReq ? (
                                        <ChamferButton
                                          variant={canBreakthrough ? 'confirm' : 'cancel'}
                                          shimmer={canBreakthrough}
                                          className="flex-1"
                                          innerClassName="w-full px-3 py-1.5 text-xs tabular-nums"
                                          onClick={() => onBreakthroughHero(hero.id)}
                                        >
                                          <LockOpen className="h-3.5 w-3.5 shrink-0" />
                                          <span>
                                            ปลดลิมิต Lv.{btReq.toCap} ({btReq.goldCost.toLocaleString()} ทอง +{' '}
                                            {ownedElemStones}/{btReq.stonesCost} หิน{elem.nameThai})
                                          </span>
                                        </ChamferButton>
                                      ) : (
                                        <span className="flex-1 text-center font-mono text-xs font-bold text-[#E6C786]">
                                          ถึงระดับสูงสุด Lv.80 แล้ว
                                        </span>
                                      )}
                                    </div>

                                    {/* Gear & Squad Controls */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => onAutoEquipBestGear(hero.id)}
                                          className="ui-spring-btn ui-obsidian-pill flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#FFF2CC] whitespace-nowrap"
                                        >
                                          <Shield className="h-3.5 w-3.5 text-[#E6C786]" />
                                          สวมอุปกรณ์ดีสุด
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            soundFX.playUiClick();
                                            setSelectedTraitHeroId(hero.id);
                                            setHeroSubTab('gear');
                                          }}
                                          className="ui-spring-btn ui-obsidian-pill flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-sky-200 whitespace-nowrap"
                                        >
                                          <Sword className="h-3.5 w-3.5 text-sky-300" />
                                          จัด 3 ช่อง
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          soundFX.playUiClick();
                                          onToggleHeroInSquad(hero.id);
                                        }}
                                        className={`ui-spring-btn flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                                          inSquad
                                            ? 'border border-slate-600 bg-slate-800 text-slate-200 hover:border-rose-400 hover:bg-rose-600 hover:text-white'
                                            : 'border border-emerald-400/70 bg-emerald-600 text-white hover:bg-emerald-500'
                                        }`}
                                      >
                                        {inSquad ? (
                                          <>
                                            <Check className="h-3.5 w-3.5" />
                                            อยู่ในทีม
                                          </>
                                        ) : (
                                          'นำเข้าทีม'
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

                  {/* ---------- SUB-TAB 2: 3-SLOT HERO EQUIPMENT, GEM ENHANCE & SET PASSIVE ---------- */}
                  {heroSubTab === 'gear' && (
                    <div className="space-y-4">
                      {/* Hero Selector Strip */}
                      <div className="flex gap-2 overflow-x-auto pb-1">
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
                              className={`flex shrink-0 items-center gap-2 rounded-lg border-2 px-2.5 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'border-[#E6C786] bg-[#232A4B]'
                                  : 'border-slate-800 bg-[#181E34] hover:border-slate-600'
                              }`}
                            >
                              <HeroPortraitFrame heroId={hero.id} size={42} showRarityTag={false} />
                              <div>
                                <div
                                  className={`font-display text-xs font-bold whitespace-nowrap ${
                                    RARITY_INFO[hero.rarity].textClass
                                  }`}
                                >
                                  {hero.nameThai}
                                </div>
                                <div className="font-mono text-[11px] text-slate-300 tabular-nums whitespace-nowrap">
                                  อุปกรณ์ {eqCount}/3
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
                            {/* Selected Hero Stat Summary & Auto-Equip Button */}
                            <div className="ui-chamfer-card ui-chamfer-card-gold">
                              <div className="ui-chamfer-card-inner flex flex-wrap items-center justify-between gap-3 p-3.5">
                                <div className="flex items-center gap-3">
                                  <HeroPortraitFrame heroId={selectedTraitDef.id} size={56} />
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <h3
                                        className={`font-display text-base font-bold ${
                                          RARITY_INFO[selectedTraitDef.rarity].textClass
                                        }`}
                                      >
                                        {selectedTraitDef.nameThai}
                                      </h3>
                                      <span className="font-mono text-xs font-bold text-[#E6C786] tabular-nums">
                                        CP {selectedTraitStats.combatPower.toLocaleString()}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 font-mono text-xs text-slate-300 tabular-nums">
                                      ATK {selectedTraitStats.atk} · HP {selectedTraitStats.hp} · DEF{' '}
                                      {selectedTraitStats.def} · Crit{' '}
                                      {(selectedTraitStats.critRate * 100).toFixed(1)}% · Energy x
                                      {selectedTraitStats.energyRegenMult.toFixed(2)}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="ui-obsidian-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs text-sky-200 tabular-nums">
                                    <CurrencyKitIcon kind="gem" size={16} />
                                    {profile.gems.toLocaleString()} เพชร
                                  </span>
                                  <ChamferButton
                                    variant="confirm"
                                    shimmer
                                    innerClassName="px-3.5 py-1.5"
                                    onClick={() => onAutoEquipBestGear(selectedTraitDef.id)}
                                  >
                                    <Sparkles className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                    <span>สวมอุปกรณ์ดีสุด</span>
                                  </ChamferButton>
                                </div>
                              </div>
                            </div>

                            {/* 3 Dedicated Equipment Slots: Weapon, Armor, Relic */}
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
                                    className={`ui-chamfer-card ${
                                      tpl?.rarity === 'UR' || tpl?.rarity === 'SSR'
                                        ? 'ui-chamfer-card-gold'
                                        : ''
                                    } ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                                  >
                                    <div className="ui-chamfer-card-inner flex h-full flex-col justify-between gap-2.5 p-3">
                                      <div className="flex items-center justify-between border-b border-[#E6C786]/18 pb-1.5">
                                        <span className="font-display text-xs font-bold text-[#FFF2CC]">
                                          {slotInfo.nameThai}
                                        </span>
                                        <span className="font-mono text-[10px] text-slate-400">
                                          {slotInfo.focusThai}
                                        </span>
                                      </div>

                                      {gear && tpl && rarity ? (
                                        <>
                                          <div className="flex items-start gap-2.5">
                                            <ItemSheetIcon
                                              slice={tpl.iconSlice}
                                              rarity={tpl.rarity}
                                              size={50}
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

                            {/* Equippable Inventory Strip for Selected Hero */}
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-display text-sm font-bold text-[#FFF2CC]">
                                  คลังอุปกรณ์ที่สวมใส่ได้ ({profile.gearInventory.length} ชิ้น)
                                </h4>
                                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-1">
                                  {(['All', 'Weapon', 'Armor', 'Relic'] as const).map((slot) => (
                                    <button
                                      key={slot}
                                      type="button"
                                      onClick={() => {
                                        soundFX.playUiClick();
                                        setSlotFilter(slot);
                                      }}
                                      className={`ui-spring-btn rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                                        slotFilter === slot
                                          ? 'ui-gold-bevel text-[#FFF2CC]'
                                          : 'text-slate-400 hover:text-slate-100'
                                      }`}
                                    >
                                      {slot === 'All' ? 'ทั้งหมด' : GEAR_SLOT_INFO[slot].nameThai}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                {profile.gearInventory
                                  .filter((g) => {
                                    const tpl = GEAR_TEMPLATES[g.templateId];
                                    return tpl && (slotFilter === 'All' || tpl.slot === slotFilter);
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
                                        className={`flex items-center justify-between gap-2.5 rounded-lg border p-2.5 ${
                                          isEquippedByThisHero
                                            ? 'border-[#E6C786] bg-[#1C2138]'
                                            : 'border-slate-800 bg-[#111629]'
                                        } ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                                      >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                          <ItemSheetIcon
                                            slice={tpl.iconSlice}
                                            rarity={tpl.rarity}
                                            size={44}
                                          />
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                              <span
                                                className={`truncate font-display text-xs font-bold ${rarity.textClass}`}
                                              >
                                                {tpl.nameThai}
                                              </span>
                                              <span className="font-mono text-[11px] font-bold text-[#E6C786] tabular-nums">
                                                +{gear.level}
                                              </span>
                                            </div>
                                            <div className="truncate text-[10px] text-slate-400">
                                              {GEAR_SLOT_INFO[tpl.slot].shortThai} ·{' '}
                                              {GEAR_SETS[tpl.setId]?.nameThai}
                                              {ownerName ? ` · ใส่อยู่กับ ${ownerName}` : ''}
                                            </div>
                                            <div className="truncate font-mono text-[11px] text-slate-200 tabular-nums">
                                              {formatGearStatSummary(gear)}
                                            </div>
                                          </div>
                                        </div>

                                        {isEquippedByThisHero ? (
                                          <button
                                            type="button"
                                            onClick={() => onUnequipGear(gear.uid)}
                                            className="shrink-0 rounded border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-rose-400 hover:text-rose-200"
                                          >
                                            ถอดออก
                                          </button>
                                        ) : (
                                          <ChamferButton
                                            variant="confirm"
                                            innerClassName="px-3 py-1.5 text-[11px]"
                                            onClick={() =>
                                              onEquipGear(gear.uid, selectedTraitDef.id)
                                            }
                                          >
                                            <span>สวมใส่</span>
                                          </ChamferButton>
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

                  {/* ---------- SUB-TAB 2: HERO TRAIT REROLL (ระบบสุ่มนิสัย) ---------- */}
                  {heroSubTab === 'traits' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-500/40 bg-[#0F1322] px-4 py-3">
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            หินสุ่มนิสัยคงเหลือ:{' '}
                            <span className="font-mono text-amber-300 tabular-nums">
                              {profile.traitTokens.toLocaleString()} ชิ้น
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            ฮีโร่แต่ละตัวจะมีนิสัยติดตัว 1 อย่าง สามารถฟาร์มหินสุ่มนิสัยได้จากโหมดเรดธาตุและคลื่นบอส
                          </p>
                        </div>
                      </div>

                      {/* Select Owned Hero Strip */}
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {ownedHeroList.map((hero) => {
                          const owned = profile.ownedHeroes[hero.id];
                          const hTrait = owned?.traitId ? TRAITS[owned.traitId] : null;
                          const isSelected = hero.id === selectedTraitHeroId;
                          return (
                            <button
                              key={hero.id}
                              type="button"
                              onClick={() => setSelectedTraitHeroId(hero.id)}
                              className={`flex shrink-0 items-center gap-2 rounded-lg border-2 px-2.5 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'border-amber-400 bg-[#232A4B]'
                                  : 'border-slate-800 bg-[#181E34] hover:border-slate-600'
                              }`}
                            >
                              <HeroPortraitFrame heroId={hero.id} size={42} showRarityTag={false} />
                              <div>
                                <div
                                  className={`font-display text-xs font-bold whitespace-nowrap ${
                                    RARITY_INFO[hero.rarity].textClass
                                  }`}
                                >
                                  {hero.nameThai}
                                </div>
                                <div
                                  className={`text-[11px] whitespace-nowrap ${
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

                      {/* Main Trait Reroll Panel */}
                      {selectedTraitDef && selectedTraitOwned && selectedTraitStats && (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
                          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border-2 border-slate-700 bg-[#181E34] p-5 text-center md:col-span-2">
                            <HeroPortraitFrame heroId={selectedTraitDef.id} size={86} />
                            <div>
                              <h3
                                className={`font-display text-lg font-bold ${
                                  RARITY_INFO[selectedTraitDef.rarity].textClass
                                }`}
                              >
                                {selectedTraitDef.nameThai}
                              </h3>
                              <p className="mt-0.5 font-mono text-xs text-slate-300 tabular-nums">
                                ★{selectedTraitOwned.stars} · Lv.{selectedTraitOwned.level}/
                                {selectedTraitOwned.levelCap} · CP{' '}
                                {selectedTraitStats.combatPower.toLocaleString()}
                              </p>
                            </div>

                            <div
                              className={`w-full rounded-lg border-2 bg-[#0F1322] p-3.5 ${
                                selectedTrait
                                  ? TRAIT_RARITY_INFO[selectedTrait.rarity].borderClass
                                  : 'border-slate-700'
                              }`}
                            >
                              <div className="text-[11px] font-semibold text-slate-400">
                                นิสัยปัจจุบัน (
                                {selectedTrait
                                  ? TRAIT_RARITY_INFO[selectedTrait.rarity].nameThai
                                  : '-'}
                                )
                              </div>
                              <div
                                className={`mt-1 font-display text-xl font-bold ${
                                  selectedTrait
                                    ? TRAIT_RARITY_INFO[selectedTrait.rarity].textClass
                                    : 'text-slate-200'
                                }`}
                              >
                                {selectedTrait ? selectedTrait.nameThai : 'ยังไม่ได้สุ่ม'}
                              </div>
                              <div className="mt-1 font-mono text-xs font-semibold text-amber-200">
                                {selectedTrait ? selectedTrait.descThai : '-'}
                              </div>
                            </div>

                            <ChamferButton
                              variant="confirm"
                              shimmer={profile.traitTokens >= 1}
                              disabled={profile.traitTokens < 1}
                              className="w-full"
                              innerClassName="w-full py-2.5 text-sm"
                              onClick={() => onRerollTrait(selectedTraitDef.id)}
                            >
                              <Dices className="h-4 w-4 text-[#FFF2CC]" />
                              <span>สุ่มนิสัยใหม่ (ใช้ 1 หินสุ่มนิสัย)</span>
                            </ChamferButton>
                          </div>

                          {/* Trait Probability Reference Table */}
                          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0F1322] p-4 md:col-span-3">
                            <h4 className="font-display text-sm font-bold text-slate-100">
                              อัตราการออกและรายการนิสัยทั้งหมด
                            </h4>
                            <div className="space-y-2.5">
                              {TRAIT_RARITY_ORDER.map((tier) => {
                                const tInfo = TRAIT_RARITY_INFO[tier];
                                const tierTraits = TRAIT_LIST.filter((t) => t.rarity === tier);
                                return (
                                  <div
                                    key={tier}
                                    className="rounded-lg border border-slate-800/90 bg-[#151B2F] p-2.5"
                                  >
                                    <div className="flex items-center justify-between text-xs font-bold">
                                      <span className={tInfo.textClass}>
                                        ระดับ{tInfo.nameThai} ({tier})
                                      </span>
                                      <span className="font-mono text-slate-300 tabular-nums">
                                        โอกาสออก {tInfo.ratePct}%
                                      </span>
                                    </div>
                                    <div className="mt-1.5 space-y-1">
                                      {tierTraits.map((tr) => (
                                        <div
                                          key={tr.id}
                                          className="flex items-center justify-between gap-2 text-xs"
                                        >
                                          <span className="font-semibold text-slate-100">
                                            {tr.nameThai}
                                          </span>
                                          <span className="font-mono text-[11px] text-amber-300">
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

                  {/* ---------- SUB-TAB 3: STAR LIMIT-BREAK (1★ -> 6★) & AUTO-SALVAGE ---------- */}
                  {heroSubTab === 'stars' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0F1322] px-4 py-3">
                        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
                          <span className="text-amber-300">
                            เศษดาว (Star Fragments):{' '}
                            <strong>{profile.starFragments.toLocaleString()}</strong>
                          </span>
                          <span className="text-slate-600">|</span>
                          <span className="text-purple-300">
                            เศษวิญญาณ (Soul Shards):{' '}
                            <strong>{profile.soulShards.toLocaleString()}</strong>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={onToggleAutoSalvage}
                          className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            profile.settings.autoSalvageRSR
                              ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/35'
                              : 'border-slate-700 bg-[#181E34] text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <Recycle className="h-3.5 w-3.5" />
                          ย่อยตัวซ้ำ R/SR อัตโนมัติ:{' '}
                          {profile.settings.autoSalvageRSR ? 'เปิด' : 'ปิด'}
                        </button>
                      </div>

                      <p className="text-xs text-slate-400">
                        การอัปดาว 1★ → 6★ ต้องใช้ทั้ง <strong>ร่างซ้ำของฮีโร่ตัวนั้น</strong> และ{' '}
                        <strong>เศษดาว</strong> เมื่อเปิดระบบย่อยอัตโนมัติ เกมจะเก็บตัวซ้ำ R/SR ไว้ 1
                        ร่างซ้ำสำหรับอัปดาว และย่อยตัวซ้ำส่วนเกินเป็นเศษวิญญาณกับเศษดาวทันที
                      </p>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {ownedHeroList.map((hero) => {
                          const owned = profile.ownedHeroes[hero.id];
                          const rInfo = RARITY_INFO[hero.rarity];
                          const req = getStarUpgradeRequirement(owned.stars, hero.rarity);
                          const canUpgrade = Boolean(
                            req &&
                              owned.copies >= req.copiesNeeded &&
                              profile.starFragments >= req.starFragmentsNeeded
                          );

                          return (
                            <div
                              key={hero.id}
                              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#181E34] p-3.5"
                            >
                              <div className="flex items-start gap-3">
                                <HeroPortraitFrame heroId={hero.id} size={54} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <h3
                                      className={`truncate font-display text-sm font-bold ${rInfo.textClass}`}
                                    >
                                      {hero.nameThai}
                                    </h3>
                                    <span className="font-mono text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap">
                                      {'★'.repeat(owned.stars)}
                                      {'☆'.repeat(Math.max(0, MAX_HERO_STARS - owned.stars))}
                                    </span>
                                  </div>
                                  <p className="mt-1 font-mono text-xs text-slate-300 tabular-nums">
                                    ระดับ {rInfo.label} · ร่างซ้ำคงเหลือ{' '}
                                    <strong className="text-sky-300">{owned.copies} ตัว</strong>
                                  </p>
                                  {req ? (
                                    <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                                      อัปเป็น ★{req.nextStar}: ใช้ {owned.copies}/{req.copiesNeeded}{' '}
                                      ร่างซ้ำ · {profile.starFragments.toLocaleString()}/
                                      {req.starFragmentsNeeded.toLocaleString()} เศษดาว
                                    </p>
                                  ) : (
                                    <p className="mt-1 font-mono text-[11px] font-bold text-amber-300">
                                      ✦ อัปดาวครบสูงสุด 6★ แล้ว!
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                                <button
                                  type="button"
                                  disabled={owned.copies < 1}
                                  onClick={() => onSalvageHeroCopy(hero.id)}
                                  className={`flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                                    owned.copies >= 1
                                      ? 'border-slate-700 bg-[#14192B] text-slate-200 hover:border-purple-400 hover:text-purple-200'
                                      : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-600'
                                  }`}
                                >
                                  <Recycle className="h-3.5 w-3.5" />
                                  ย่อย 1 ร่าง (+{rInfo.salvageStarFragments} เศษดาว)
                                </button>

                                {req && (
                                  <ChamferButton
                                    variant="confirm"
                                    shimmer={canUpgrade}
                                    disabled={!canUpgrade}
                                    innerClassName="px-3.5 py-1.5"
                                    onClick={() => onUpgradeHeroStar(hero.id)}
                                  >
                                    <Star className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                    <span>อัปดาว ★{req.nextStar}</span>
                                  </ChamferButton>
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

              {/* ================= BAG / GEAR TAB (3 SLOTS · GEM ENHANCE · LIMIT BREAK) ================= */}
              {activeTab === 'Bag' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E6C786]/25 bg-[#0B0E17] p-1">
                      {(['All', 'Weapon', 'Armor', 'Relic'] as const).map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setSlotFilter(slot);
                          }}
                          className={`ui-spring-btn rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                            slotFilter === slot
                              ? 'ui-gold-bevel text-[#FFF2CC]'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          {slot === 'All' ? 'ทั้งหมด' : GEAR_SLOT_INFO[slot].nameThai}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      ตีบวก +0→+5 ด้วยเพชร · ปลดลิมิต +5 ด้วยชิ้นซ้ำ · ตีบวกต่อถึง +10
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {profile.gearInventory
                      .filter((g) => {
                        const tpl = GEAR_TEMPLATES[g.templateId];
                        return tpl && (slotFilter === 'All' || tpl.slot === slotFilter);
                      })
                      .sort((a, b) => getGearScore(b) - getGearScore(a))
                      .map((gear, gearIdx) => {
                        const tpl = GEAR_TEMPLATES[gear.templateId];
                        if (!tpl) return null;
                        const rarity = GEAR_RARITY_INFO[tpl.rarity];
                        const slotInfo = GEAR_SLOT_INFO[tpl.slot];
                        const setDef = GEAR_SETS[tpl.setId];
                        const costGems = getGearEnhanceCostGems(gear);
                        const rate = getGearEnhanceSuccessRate(gear);
                        const isAtMax = gear.level >= MAX_GEAR_LEVEL;
                        const needsLB = gear.level === GEAR_LIMIT_BREAK_LEVEL && !gear.limitBroken;
                        const dupesOwned = countGearDuplicates(gear, profile.gearInventory);
                        const dupesReq = getGearLimitBreakReq(tpl.rarity);
                        const canAffordGems = profile.gems >= costGems && !isAtMax && !needsLB;
                        const ownerName = gear.equippedHeroId
                          ? HEROES[gear.equippedHeroId]?.nameThai
                          : null;
                        const isShaking = shakingGearUid === gear.uid;
                        const fb = enhanceFeedback?.uid === gear.uid ? enhanceFeedback : null;

                        return (
                          <div
                            key={gear.uid}
                            style={{ '--stagger-i': Math.min(gearIdx, 8) } as React.CSSProperties}
                            className={`ui-card-stagger ui-chamfer-card ${
                              tpl.rarity === 'UR' || tpl.rarity === 'SSR' ? 'ui-chamfer-card-gold' : ''
                            } ${isShaking ? 'animate-gear-fail-shake' : ''}`}
                          >
                            <div className="ui-chamfer-card-inner flex h-full flex-col justify-between gap-2.5 p-3.5">
                              <div className="flex items-start gap-3">
                                <div className="shrink-0">
                                  <ItemSheetIcon
                                    slice={tpl.iconSlice}
                                    rarity={tpl.rarity}
                                    size={52}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className={`truncate font-display text-sm font-bold ${rarity.textClass}`}>
                                      {tpl.nameThai}
                                    </h3>
                                    <span className="shrink-0 rounded border border-[#E6C786]/45 bg-[#090D18] px-1.5 py-0.5 font-mono text-xs font-bold text-[#FFF2CC] tabular-nums">
                                      +{gear.level}
                                      {gear.limitBroken ? ' ★LB' : ''}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-xs text-slate-400">
                                    {slotInfo.nameThai} · <span className={rarity.textClass}>[{tpl.rarity}]</span>
                                    {setDef ? ` · ${setDef.nameThai}` : ''}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-400">
                                    {ownerName ? (
                                      <span className="text-emerald-300">สวมใส่โดย {ownerName}</span>
                                    ) : (
                                      <span>ยังไม่ได้สวมใส่ · ชิ้นซ้ำในคลัง {dupesOwned} ชิ้น</span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              {fb && (
                                <div
                                  className={`rounded px-2.5 py-1 text-center font-mono text-xs font-bold ${
                                    fb.ok
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {fb.msg}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6C786]/18 pt-2.5">
                                <span className="font-mono text-xs text-amber-200 tabular-nums">
                                  {formatGearStatSummary(gear)}
                                </span>
                                {needsLB ? (
                                  <ChamferButton
                                    variant="confirm"
                                    shimmer={dupesOwned >= dupesReq}
                                    disabled={dupesOwned < dupesReq}
                                    innerClassName="px-3 py-1.5 font-mono text-xs tabular-nums"
                                    onClick={() => onLimitBreakGear(gear.uid)}
                                  >
                                    <LockOpen className="h-3.5 w-3.5 text-[#FFF2CC]" />
                                    <span>
                                      ปลดลิมิต +5 ({dupesOwned}/{dupesReq} ชิ้นซ้ำ)
                                    </span>
                                  </ChamferButton>
                                ) : (
                                  <ChamferButton
                                    variant="confirm"
                                    disabled={!canAffordGems}
                                    innerClassName="px-3 py-1.5 font-mono text-xs tabular-nums"
                                    onClick={() => handleTriggerEnhance(gear.uid)}
                                  >
                                    <CurrencyKitIcon kind="gem" size={14} />
                                    <span>
                                      {isAtMax
                                        ? 'สูงสุด +10'
                                        : `ตีบวก +${gear.level + 1} (${rate}% · ${costGems} เพชร)`}
                                    </span>
                                  </ChamferButton>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* ================= SUMMON / GACHA TAB ================= */}
              {activeTab === 'Summon' && (
                <div className="space-y-4">
                  {/* Standard / Limited Banner Selector */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSummonBanner('limited')}
                      className={`flex items-center justify-between rounded-lg border-2 px-3.5 py-2.5 text-left transition-all ${
                        summonBanner === 'limited'
                          ? 'border-fuchsia-400 bg-gradient-to-r from-[#2D1439] via-[#21183D] to-[#1A1A36] text-white shadow-[0_0_16px_rgba(244,63,94,0.35)]'
                          : 'border-slate-800 bg-[#12172A] text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="font-display text-sm font-bold">
                          ตู้ลิมิเต็ด: 5 ราชันย์ UR
                        </div>
                        <div className="text-[11px] text-fuchsia-200/80">
                          จินอู · ริมุรุ · โกโจ · คิรัว · ซาซึเกะ
                        </div>
                      </div>
                      <RarityBadge rarity="UR" compact />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSummonBanner('standard')}
                      className={`flex items-center justify-between rounded-lg border-2 px-3.5 py-2.5 text-left transition-all ${
                        summonBanner === 'standard'
                          ? 'border-amber-400 bg-[#1F2544] text-white shadow-[0_0_14px_rgba(245,158,11,0.28)]'
                          : 'border-slate-800 bg-[#12172A] text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="font-display text-sm font-bold">
                          ตู้มาตรฐาน: อัญเชิญรวม 15 ฮีโร่
                        </div>
                        <div className="text-[11px] text-slate-300/80">
                          รวมทุกแรงก์ R / SR / SSR / UR
                        </div>
                      </div>
                      <RarityBadge rarity="SSR" compact />
                    </button>
                  </div>

                  <div
                    className={`relative overflow-hidden rounded-xl border-2 bg-[#0D1020] ${
                      summonBanner === 'limited' ? 'border-fuchsia-500/60' : 'border-amber-400/50'
                    }`}
                  >
                    <img
                      src={GACHA_ALTAR_BG}
                      alt="แท่นอัญเชิญจันทราทมิฬ"
                      referrerPolicy="no-referrer"
                      className="pixelated h-52 w-full object-cover opacity-75"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-[#0B0E17]/65 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <RarityBadge rarity={summonBanner === 'limited' ? 'UR' : 'SSR'} compact />
                          <span className="font-mono text-[11px] font-bold tracking-wider text-fuchsia-300 uppercase">
                            {summonBanner === 'limited' ? 'LIMITED RATE-UP BANNER' : 'STANDARD BANNER'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-xl font-bold text-white">
                          {summonBanner === 'limited'
                            ? 'ตู้ลิมิเต็ด: 5 ราชันย์อัลติเมทแท้จริง (UR)'
                            : 'ตู้มาตรฐาน: รวมพลฮีโร่อนิเมะ 15 ตัวละคร'}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">
                          UR 1.50% · SSR 13.50% · SR 35.00% · R 50.00% · การันตี UR ครบ 150 ครั้ง
                        </p>
                      </div>

                      {/* UR Hard Pity (150) & SSR Pity (50) Progress Bars */}
                      <div className="w-full space-y-2 sm:w-64">
                        <div>
                          <div className="flex justify-between font-mono text-xs font-bold text-rose-300 tabular-nums">
                            <span>UR Pity (การันตี UR)</span>
                            <span>
                              {profile.urPityCount} / {UR_PITY_THRESHOLD}
                            </span>
                          </div>
                          <div className="mt-1 h-2.5 overflow-hidden rounded-xs border border-rose-500/50 bg-slate-950/90">
                            <div
                              className="h-full bg-gradient-to-r from-rose-500 via-fuchsia-400 to-purple-400 transition-all duration-200"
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
                          <div className="flex justify-between font-mono text-[11px] text-amber-200 tabular-nums">
                            <span>SSR Pity (การันตี SSR+)</span>
                            <span>
                              {profile.pityCount} / {SSR_PITY_THRESHOLD}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-xs bg-slate-950/90">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-200"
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

                  {/* Featured 5 UR Heroes Strip */}
                  <div className="rounded-lg border border-fuchsia-500/35 bg-[#121327] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-display text-xs font-bold text-fuchsia-200">
                        ฮีโร่ระดับ UR ประจำตู้ (5 ตัวเท่านั้น — มีท่าอัลติเมท Cut-in เต็มจอ 5.5x AoE + เจาะเกราะ 25%)
                      </span>
                      <RarityBadge rarity="UR" compact />
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {LIMITED_UR_HERO_IDS.map((urId) => {
                        const urHero = HEROES[urId];
                        if (!urHero) return null;
                        return (
                          <div
                            key={urId}
                            className="flex items-center gap-2 rounded-md border border-fuchsia-500/40 bg-[#1B1733] p-1.5"
                          >
                            <HeroPortraitFrame heroId={urId} size={38} showRarityTag={false} />
                            <div className="min-w-0">
                              <div className="truncate font-display text-[11px] font-bold text-fuchsia-100">
                                {urHero.nameThai}
                              </div>
                              <div className="truncate text-[10px] text-rose-300">
                                {urHero.ultimateNameThai}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Auto-Salvage Excess R/SR Toggle & Shard Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0F1322] px-4 py-2.5">
                    <div className="font-mono text-xs text-slate-300 tabular-nums">
                      เศษดาว <strong className="text-amber-300">{profile.starFragments.toLocaleString()}</strong>
                      <span className="mx-2 text-slate-600">·</span>
                      เศษวิญญาณ{' '}
                      <strong className="text-purple-300">{profile.soulShards.toLocaleString()}</strong>
                      <span className="mx-2 text-slate-600">·</span>
                      สุ่มสะสม <strong className="text-slate-100">{profile.totalPulls}</strong> ครั้ง
                    </div>
                    <button
                      type="button"
                      onClick={onToggleAutoSalvage}
                      className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        profile.settings.autoSalvageRSR
                          ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/35'
                          : 'border-slate-700 bg-[#181E34] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Recycle className="h-3.5 w-3.5" />
                      ย่อยตัวซ้ำ R/SR อัตโนมัติ:{' '}
                      {profile.settings.autoSalvageRSR ? 'เปิด' : 'ปิด'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ChamferButton
                      variant="cancel"
                      disabled={profile.gems < 100}
                      className="w-full"
                      innerClassName="w-full justify-between px-6 py-3 text-left"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        handleSummonClick(1);
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <SummonTicketIcon size={32} />
                        <div>
                          <div className="font-display text-base font-bold text-[#FFF2CC]">
                            อัญเชิญ 1 ครั้ง
                          </div>
                          <div className="text-[11px] font-normal text-slate-300">
                            สุ่มฮีโร่ 1 ตัวพร้อมคัตซีนอัญเชิญ
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#E6C786] tabular-nums">
                        <CurrencyKitIcon kind="gem" size={18} />
                        100
                      </span>
                    </ChamferButton>

                    <ChamferButton
                      variant="confirm"
                      shimmer={profile.gems >= 900}
                      disabled={profile.gems < 900}
                      className="w-full"
                      innerClassName="w-full justify-between px-6 py-3 text-left"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        handleSummonClick(10);
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <SummonTicketIcon size={32} />
                        <div>
                          <div className="font-display text-base font-bold text-[#FFF2CC]">
                            อัญเชิญ 10 ครั้ง (ประหยัด 10%)
                          </div>
                          <div className="text-[11px] font-normal text-amber-100/90">
                            การันตีระดับ SR ขึ้นไปอย่างน้อย 1 ตัว
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#FFF2CC] tabular-nums">
                        <CurrencyKitIcon kind="gem" size={18} />
                        900
                      </span>
                    </ChamferButton>
                  </div>

                  {lastPulls && lastPulls.length > 0 && (
                    <div className="space-y-2.5 border-t border-slate-800 pt-4">
                      <h4 className="font-display text-sm font-semibold text-slate-200">
                        ผลการอัญเชิญล่าสุด ({lastPulls.length} ตัว)
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                        {lastPulls.map((item, idx) => {
                          const rInfo = RARITY_INFO[item.rarity];
                          return (
                            <div
                              key={`${item.heroId}-${idx}`}
                              className={`flex flex-col items-center rounded-lg border-2 bg-[#111526] p-2.5 text-center ${rInfo.borderClass}`}
                            >
                              <HeroPortraitFrame heroId={item.heroId} size={54} showRarityTag={false} />
                              <div className="mt-1.5">
                                <RarityBadge rarity={item.rarity} compact />
                              </div>
                              <div className="mt-1 line-clamp-1 text-xs font-semibold text-slate-100">
                                {item.nameThai}
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] font-semibold">
                                {item.isNew ? (
                                  <span className="text-amber-300">ฮีโร่ใหม่!</span>
                                ) : item.wasSalvaged ? (
                                  <span className="text-emerald-300">
                                    ย่อย +{item.starFragmentsGained} เศษดาว
                                  </span>
                                ) : (
                                  <span className="text-sky-300">ร่างซ้ำ +1 (อัปดาว)</span>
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

              {/* ================= MODES & ELEMENTAL RAIDS TAB (ILLUSTRATED SHOWCASE) ================= */}
              {activeTab === 'Modes' && (
                <ModeSelectionModal
                  profile={profile}
                  currentMode={currentMode}
                  currentRaidElement={currentRaidElement}
                  currentRaidWave={currentRaidWave}
                  totalSquadCP={totalSquadCP}
                  onSwitchMode={onSwitchMode}
                  onStartElementalRaid={onStartElementalRaid}
                  onResetSave={onResetSave}
                  onClose={onClose}
                />
              )}
            </div>
          </ChamferedModalFrame>
        </div>
      )}
    </>
  );
};

