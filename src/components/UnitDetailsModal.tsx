import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Dices,
  Filter,
  Info,
  LockOpen,
  Shield,
  Sparkles,
  Star,
  Sword,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ELEMENT_INFO,
  GEAR_LIMIT_BREAK_LEVEL,
  GEAR_RARITY_INFO,
  GEAR_SETS,
  GEAR_SLOT_TYPE_INFO,
  GEAR_SLOT_TYPES,
  GEAR_TEMPLATES,
  HEROES,
  HERO_LIST,
  HERO_ROLE_INFO,
  HERO_ROLE_ORDER,
  ITEM_ICON_URLS,
  MAX_GEAR_LEVEL,
  MAX_HERO_STARS,
  RARITY_INFO,
  RARITY_ORDER,
  TRAITS,
  TRAIT_LIST,
  TRAIT_RARITY_INFO,
  UI_ICON_URLS,
  calculateHeroStats,
  countGearDuplicates,
  getBreakthroughRequirement,
  getGearEnhanceCostGems,
  getGearEnhanceSuccessRate,
  getGearLimitBreakReq,
  getGearOwnerHeroId,
  getGearScore,
  getGearStats,
  getHeroEquippedGearTriad,
  getHeroGearSetStatus,
  getHeroLevelUpGoldCost,
  getStarUpgradeRequirement,
  type ElementType,
  type GearInstance,
  type GearSlotType,
  type HeroRole,
  type PlayerProfile,
  type TraitRarity,
} from '../game/data';
import {
  ElementCrest,
  HeroPortraitFrame,
  PixelHeroSprite,
  RarityBadge,
  RoleEmblem,
  TraitEmblem,
} from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  ChamferButton,
  CurrencyKitIcon,
  ItemSheetIcon,
  PixelUiIcon,
} from './ModernUiKit';

const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
const TRAIT_TIER_ORDER: TraitRarity[] = ['Mythic', 'Legendary', 'Epic', 'Rare'];

type RosterSortMode = 'rarity' | 'level' | 'cp';

function formatGearShortStats(gear: GearInstance): string {
  const s = getGearStats(gear);
  const parts: string[] = [];
  if (s.atk > 0) parts.push(`ATK +${s.atk}`);
  if (s.atkPct > 0) parts.push(`ATK +${Math.round(s.atkPct * 100)}%`);
  if (s.hp > 0) parts.push(`HP +${s.hp}`);
  if (s.hpPct > 0) parts.push(`HP +${Math.round(s.hpPct * 100)}%`);
  if (s.def > 0) parts.push(`DEF +${s.def}`);
  if (s.critRateAdd > 0) parts.push(`CRIT +${(s.critRateAdd * 100).toFixed(1)}%`);
  if (s.critDmgAdd > 0) parts.push(`CDMG +${Math.round(s.critDmgAdd * 100)}%`);
  if (s.skillDmgPct > 0) parts.push(`SKILL +${Math.round(s.skillDmgPct * 100)}%`);
  if (s.dmgReductionPct > 0) parts.push(`ลดดาเมจ +${(s.dmgReductionPct * 100).toFixed(1)}%`);
  if (s.energyGainPct > 0) parts.push(`ENG +${Math.round(s.energyGainPct * 100)}%`);
  if (s.spdPct > 0) parts.push(`SPD +${Math.round(s.spdPct * 100)}%`);
  return parts.join(' · ') || 'ไม่มีโบนัส';
}

interface UnitDetailsModalProps {
  profile: PlayerProfile;
  selectedHeroId: string;
  onSelectHeroId: (heroId: string) => void;
  onClose: () => void;
  onAutoEquipBestTeam: () => void;
  onAutoEquipBestGear: (heroId: string) => void;
  onToggleHeroInSquad: (heroId: string) => void;
  onRerollTrait: (heroId: string) => void;
  onUpgradeHeroStar: (heroId: string) => void;
  onLevelUpHero: (heroId: string) => void;
  onBreakthroughHero: (heroId: string) => void;
  onRequestEquipGear: (gear: GearInstance, heroId: string) => void;
  onUnequipGear: (gearUid: string) => void;
  onTriggerEnhanceGear: (gearUid: string) => void;
  onLimitBreakGear: (gearUid: string) => void;
  shakingGearUid: string | null;
  enhanceFeedback: { uid: string; ok: boolean; msg: string } | null;
}

export const UnitDetailsModal: React.FC<UnitDetailsModalProps> = ({
  profile,
  selectedHeroId,
  onSelectHeroId,
  onClose,
  onAutoEquipBestTeam,
  onAutoEquipBestGear,
  onToggleHeroInSquad,
  onRerollTrait,
  onUpgradeHeroStar,
  onLevelUpHero,
  onBreakthroughHero,
  onRequestEquipGear,
  onUnequipGear,
  onTriggerEnhanceGear,
  onLimitBreakGear,
  shakingGearUid,
  enhanceFeedback,
}) => {
  const [sortMode, setSortMode] = useState<RosterSortMode>('rarity');
  const [filterElement, setFilterElement] = useState<ElementType | 'All'>('All');
  const [filterRole, setFilterRole] = useState<HeroRole | 'All'>('All');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [pickerSlotType, setPickerSlotType] = useState<GearSlotType | null>(null);
  const [upgradeModalGearUid, setUpgradeModalGearUid] = useState<string | null>(null);
  const [showTraitRates, setShowTraitRates] = useState(false);

  const carouselRef = useRef<HTMLDivElement | null>(null);

  const activeHeroId = profile.ownedHeroes[selectedHeroId]
    ? selectedHeroId
    : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'GoldenWarrior';

  const owned = profile.ownedHeroes[activeHeroId];
  const heroDef = HEROES[activeHeroId];

  const stats = useMemo(
    () => (owned ? calculateHeroStats(owned, profile.gearInventory) : null),
    [owned, profile.gearInventory]
  );

  const triadGear = useMemo(
    () =>
      owned
        ? getHeroEquippedGearTriad(owned.id, profile.gearInventory, owned)
        : { offense: null, tank: null, accessory: null },
    [owned, profile.gearInventory]
  );

  const setStatus = useMemo(
    () => (owned ? getHeroGearSetStatus(owned.id, profile.gearInventory, owned) : null),
    [owned, profile.gearInventory]
  );

  const totalSquadCP = useMemo(
    () =>
      profile.equippedSquad.reduce((sum, id) => {
        const h = profile.ownedHeroes[id];
        return h ? sum + calculateHeroStats(h, profile.gearInventory).combatPower : sum;
      }, 0),
    [profile.equippedSquad, profile.ownedHeroes, profile.gearInventory]
  );

  const ownedRoster = useMemo(() => {
    const list = HERO_LIST.filter((h) => {
      if (!profile.ownedHeroes[h.id]) return false;
      if (filterElement !== 'All' && h.element !== filterElement) return false;
      if (filterRole !== 'All' && h.role !== filterRole) return false;
      return true;
    });

    return list.sort((a, b) => {
      const oA = profile.ownedHeroes[a.id];
      const oB = profile.ownedHeroes[b.id];
      if (!oA || !oB) return 0;
      if (sortMode === 'level') {
        if (oB.level !== oA.level) return oB.level - oA.level;
        return RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
      }
      if (sortMode === 'cp') {
        const cpA = calculateHeroStats(oA, profile.gearInventory).combatPower;
        const cpB = calculateHeroStats(oB, profile.gearInventory).combatPower;
        return cpB - cpA;
      }
      // default 'rarity'
      if (RARITY_ORDER[b.rarity] !== RARITY_ORDER[a.rarity]) {
        return RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
      }
      if (oB.level !== oA.level) return oB.level - oA.level;
      return (oB.stars ?? 0) - (oA.stars ?? 0);
    });
  }, [profile.ownedHeroes, profile.gearInventory, filterElement, filterRole, sortMode]);

  const pickerGearList = useMemo(() => {
    if (!pickerSlotType) return [];
    return profile.gearInventory
      .filter((g) => GEAR_TEMPLATES[g.templateId]?.slotType === pickerSlotType)
      .sort((a, b) => getGearScore(b) - getGearScore(a));
  }, [pickerSlotType, profile.gearInventory]);

  const scrollCarousel = (dir: -1 | 1) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  if (!owned || !heroDef || !stats) return null;

  const rInfo = RARITY_INFO[heroDef.rarity];
  const elInfo = ELEMENT_INFO[heroDef.element];
  const roleInfo = HERO_ROLE_INFO[heroDef.role];
  const squadIndex = profile.equippedSquad.indexOf(heroDef.id);
  const isInSquad = squadIndex !== -1;

  const isAtCap = owned.level >= owned.levelCap;
  const lvGoldCost = getHeroLevelUpGoldCost(owned.level);
  const canLevelUp = !isAtCap && profile.gold >= lvGoldCost;
  const breakthroughReq = getBreakthroughRequirement(owned.levelCap, heroDef.element);
  const ownedElemStones = profile.elementalStones[heroDef.element] ?? 0;
  const canBreakthrough =
    Boolean(breakthroughReq) &&
    isAtCap &&
    ownedElemStones >= (breakthroughReq?.stonesCost ?? 0) &&
    profile.gold >= (breakthroughReq?.goldCost ?? 0);

  const starCount = Math.max(0, Math.min(MAX_HERO_STARS, owned.stars ?? 0));
  const starReq = getStarUpgradeRequirement(starCount, heroDef.rarity);
  const curShards = owned.shards ?? 0;
  const canStarUp = Boolean(starReq && curShards >= starReq.shardsNeeded && profile.gold >= starReq.goldCost);

  const trait = owned.traitId ? TRAITS[owned.traitId] : null;
  const traitRInfo = trait ? TRAIT_RARITY_INFO[trait.rarity] : null;
  const isMythicTrait = trait?.rarity === 'Mythic';

  // Find highest matching set progress out of 3
  let bestSetCount = 0;
  let bestSetName = '';
  if (setStatus) {
    for (const [setId, cnt] of Object.entries(setStatus.setCounts)) {
      if (cnt > bestSetCount) {
        bestSetCount = cnt;
        bestSetName = GEAR_SETS[setId as keyof typeof GEAR_SETS]?.nameThai ?? '';
      }
    }
  }

  const equippedList = [triadGear.offense, triadGear.tank, triadGear.accessory].filter(
    (g): g is GearInstance => Boolean(g)
  );
  const activeUpgradeGear =
    profile.gearInventory.find((g) => g.uid === upgradeModalGearUid) ?? equippedList[0] ?? null;

  const renderGearSlotTile = (slotType: GearSlotType, gear: GearInstance | null) => {
    const slotMeta = GEAR_SLOT_TYPE_INFO[slotType];
    const tpl = gear ? GEAR_TEMPLATES[gear.templateId] : null;
    const gRarity = tpl ? GEAR_RARITY_INFO[tpl.rarity] : null;
    const isShaking = gear ? shakingGearUid === gear.uid : false;

    return (
      <div
        key={slotType}
        className={`group relative flex flex-col items-center text-center ${
          isShaking ? 'animate-gear-fail-shake' : ''
        }`}
      >
        <div className="mb-1 flex items-center gap-1 font-display text-[10px] font-bold tracking-wide text-slate-300">
          {slotType === 'offense' && <Sword className="h-3 w-3 text-rose-400" />}
          {slotType === 'tank' && <Shield className="h-3 w-3 text-sky-400" />}
          {slotType === 'accessory' && <Sparkles className="h-3 w-3 text-amber-300" />}
          <span className="whitespace-nowrap">{slotMeta.nameThai}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setPickerSlotType(slotType);
          }}
          className={`ui-spring-btn gear-slot-oct relative flex h-[74px] w-[74px] items-center justify-center p-[2px] sm:h-[82px] sm:w-[82px] ${
            tpl && gRarity
              ? 'bg-gradient-to-br from-amber-300/80 via-white/25 to-amber-500/75 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
              : 'bg-white/15 hover:bg-amber-400/45'
          }`}
          title={tpl ? `${tpl.nameThai} · คลิกเพื่อเปลี่ยนอุปกรณ์` : `คลิกเพื่อใส่${slotMeta.nameThai}`}
        >
          <div className="gear-slot-oct flex h-full w-full flex-col items-center justify-center bg-[#090E1D]">
            {tpl && gear ? (
              <>
                <ItemSheetIcon
                  slice={tpl.iconSlice}
                  iconUrl={tpl.iconUrl}
                  rarity={tpl.rarity}
                  size={44}
                  transparentOuter
                  alt={tpl.nameThai}
                />
                <span className="absolute right-1.5 bottom-1 rounded bg-slate-950/95 px-1 font-mono text-[10px] font-black text-amber-200 tabular-nums">
                  +{gear.level}
                  {gear.limitBroken ? '★' : ''}
                </span>
                <span
                  className={`absolute top-1 left-1.5 font-mono text-[9px] font-black ${
                    gRarity?.textClass ?? 'text-slate-200'
                  }`}
                >
                  {tpl.rarity}
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center gap-0.5 text-slate-500 group-hover:text-amber-200">
                <span className="font-mono text-base font-bold leading-none">+</span>
                <span className="font-display text-[9px] font-semibold leading-none">
                  {slotMeta.shortThai}
                </span>
              </div>
            )}
          </div>
        </button>

        {tpl && gear ? (
          <div className="mt-1 flex w-[112px] flex-col items-center">
            <div
              className={`w-full truncate font-display text-[10px] font-bold ${
                gRarity?.textClass ?? 'text-slate-200'
              }`}
              title={tpl.nameThai}
            >
              {tpl.nameThai}
            </div>
            <div className="w-full truncate font-mono text-[8.5px] text-slate-300/90 tabular-nums">
              {formatGearShortStats(gear)}
            </div>
          </div>
        ) : (
          <div className="mt-1 w-[104px] truncate font-display text-[9.5px] text-slate-500">
            ว่าง ({slotMeta.engLabel})
          </div>
        )}
      </div>
    );
  };

  // Normalized progress bar helper for right-column STATUS
  const statRows: {
    label: string;
    value: string;
    pct: number;
    barClass: string;
  }[] = [
    {
      label: 'HP',
      value: stats.hp.toLocaleString(),
      pct: Math.min(100, Math.max(10, (stats.hp / 16000) * 100)),
      barClass: 'from-emerald-500 to-teal-300',
    },
    {
      label: 'ATK',
      value: stats.atk.toLocaleString(),
      pct: Math.min(100, Math.max(10, (stats.atk / 2600) * 100)),
      barClass: 'from-rose-500 to-amber-400',
    },
    {
      label: 'DEF',
      value: stats.def.toLocaleString(),
      pct: Math.min(100, Math.max(10, (stats.def / 950) * 100)),
      barClass: 'from-sky-500 to-cyan-300',
    },
    {
      label: 'SPD',
      value: stats.spd.toLocaleString(),
      pct: Math.min(100, Math.max(12, (stats.spd / 190) * 100)),
      barClass: 'from-indigo-400 to-sky-300',
    },
    {
      label: 'CRIT RATE',
      value: `${(stats.critRate * 100).toFixed(1)}%`,
      pct: Math.min(100, Math.max(8, stats.critRate * 100)),
      barClass: 'from-amber-400 to-yellow-200',
    },
    {
      label: 'CRIT DMG',
      value: `${Math.round(stats.critDamage * 100)}%`,
      pct: Math.min(100, Math.max(15, (stats.critDamage / 3.2) * 100)),
      barClass: 'from-purple-500 to-fuchsia-300',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex h-dvh w-screen flex-col overflow-hidden bg-[#050814]/96 text-slate-100 backdrop-blur-xl select-none"
      role="dialog"
      aria-modal="true"
      aria-label="รายละเอียดฮีโร่ (UNIT DETAILS)"
      style={{
        backgroundImage: `radial-gradient(ellipse at 50% 28%, ${heroDef.accentHex}22 0%, transparent 55%), radial-gradient(ellipse at 14% 80%, rgba(251,191,36,0.08) 0%, transparent 45%), radial-gradient(ellipse at 88% 82%, rgba(56,189,248,0.08) 0%, transparent 45%)`,
      }}
    >
      {/* ==================== 1. TOP HEADER BAR ==================== */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#080C1B]/90 px-3 py-1.5 backdrop-blur-md sm:px-5 sm:py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playModalClose();
              onClose();
            }}
            className="ui-spring-btn flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/85 px-3 py-1 font-display text-xs font-bold text-slate-100 hover:border-amber-400/60 hover:text-amber-100 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
            <span>ย้อนกลับ</span>
          </button>

          <span className="hidden items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200 tabular-nums md:inline-flex">
            ทีม CP {totalSquadCP.toLocaleString()}
          </span>
        </div>

        {/* Center Framed Title Plaque */}
        <div className="ui-modal-plaque hidden sm:block">
          <div className="ui-modal-plaque-inner flex items-center gap-2 px-4 py-1">
            <PixelUiIcon src={UI_ICON_URLS.heroes} size={18} alt="รายละเอียดฮีโร่" />
            <h1 className="font-display text-xs font-extrabold tracking-wider text-[#FFF2CC] sm:text-sm whitespace-nowrap">
              รายละเอียดฮีโร่ <span className="font-mono text-[11px] text-amber-300/90">(UNIT DETAILS)</span>
            </h1>
          </div>
        </div>
        <h1 className="font-display text-xs font-extrabold text-[#FFF2CC] sm:hidden whitespace-nowrap">
          รายละเอียดฮีโร่
        </h1>

        {/* Right Currency Pills + Close */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="ui-obsidian-pill flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
            <CurrencyKitIcon kind="gem" size={14} />
            <span>{profile.gems.toLocaleString()}</span>
          </div>
          <div className="ui-obsidian-pill flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FFF2CC] tabular-nums">
            <CurrencyKitIcon kind="gold" size={14} />
            <span>{profile.gold.toLocaleString()}</span>
          </div>
          <div
            className="ui-obsidian-pill hidden items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-purple-200 tabular-nums sm:flex"
            title="ตั๋วรีโรลนิสัย (หินสุ่มนิสัย)"
          >
            <img
              src={ITEM_ICON_URLS.traitToken}
              alt="ตั๋วรีโรลนิสัย"
              referrerPolicy="no-referrer"
              style={{ width: 14, height: 14, imageRendering: 'pixelated' }}
              className="pixelated block object-contain"
            />
            <span>{profile.traitTokens.toLocaleString()}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playModalClose();
              onClose();
            }}
            aria-label="ปิดหน้าต่าง"
            className="ui-spring-btn flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-slate-900/85 text-slate-300 hover:border-rose-400/60 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ==================== 2. MAIN 3-COLUMN LANDSCAPE BODY ==================== */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto px-3 py-2 md:grid-cols-12 md:overflow-hidden sm:px-5 sm:py-2.5">
        {/* ---------- LEFT COLUMN: GEAR (3 SEPARATED SLOTS IN TRIANGLE) ---------- */}
        <section className="unit-details-panel flex min-h-0 flex-col justify-between rounded-2xl p-2.5 md:col-span-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5">
              <Sword className="h-3.5 w-3.5 text-amber-300" />
              <h2 className="font-display text-xs font-extrabold tracking-wide text-[#FFF2CC]">
                GEAR <span className="text-[10px] font-normal text-slate-400">(อุปกรณ์)</span>
              </h2>
            </div>

            {setStatus?.activeSet ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/75 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 whitespace-nowrap">
                3/3 {setStatus.activeSet.nameThai}
              </span>
            ) : bestSetCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-300 whitespace-nowrap">
                {bestSetCount}/3 {bestSetName}
              </span>
            ) : (
              <span className="font-mono text-[10px] text-slate-500">0/3 Set</span>
            )}
          </div>

          {/* Triangle Formation: Top-Center Offense + Bottom-Left Tank + Bottom-Right Accessory */}
          <div className="my-auto flex flex-col items-center justify-center gap-2 py-1.5">
            <div className="flex justify-center">
              {renderGearSlotTile('offense', triadGear.offense)}
            </div>
            <div className="flex w-full items-start justify-around gap-2">
              {renderGearSlotTile('tank', triadGear.tank)}
              {renderGearSlotTile('accessory', triadGear.accessory)}
            </div>
          </div>

          {/* Active 3/3 Set Bonus Banner */}
          <div className="mb-2 rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-[10px]">
            {setStatus?.activeSet ? (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between font-bold text-amber-200">
                  <span>โบนัสเซ็ต 3/3: {setStatus.activeSet.nameThai}</span>
                  <span className="font-mono text-[9px] text-emerald-300">ACTIVE</span>
                </div>
                <div className="text-slate-200">{setStatus.activeSet.bonusDescThai}</div>
                <div className="text-purple-200/90">
                  {setStatus.activeSet.passiveNameThai}: {setStatus.activeSet.passiveDescThai}
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-400">
                สวมอุปกรณ์เซ็ตเดียวกันครบ <strong className="text-amber-200">3 ชิ้น (3/3)</strong> เพื่อเปิดใช้งานโบนัสเซ็ต
              </div>
            )}
          </div>

          {/* Left Column Bottom Actions: Auto Equip + Upgrade */}
          <div className="grid grid-cols-2 gap-2">
            <ChamferButton
              variant="confirm"
              shimmer
              className="w-full"
              innerClassName="w-full px-2 py-1.5 text-[11px]"
              onClick={() => {
                soundFX.playConfirmChime();
                onAutoEquipBestGear(heroDef.id);
              }}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FFF2CC]" />
              <span>ใส่อัตโนมัติ</span>
            </ChamferButton>

            <ChamferButton
              variant="cancel"
              disabled={equippedList.length === 0}
              className="w-full"
              innerClassName="w-full px-2 py-1.5 text-[11px]"
              onClick={() => {
                soundFX.playUiClick();
                if (equippedList[0]) {
                  setUpgradeModalGearUid(equippedList[0].uid);
                }
              }}
            >
              <Wrench className="h-3.5 w-3.5 text-amber-300" />
              <span>อัปเกรดของ</span>
            </ChamferButton>
          </div>
        </section>

        {/* ---------- CENTER COLUMN: HERO SHOWCASE, 6-STAR AWAKENING & LEVEL ---------- */}
        <section className="relative flex min-h-0 flex-col items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-b from-[#0E152A]/70 via-[#080D1D]/75 to-[#060915]/90 p-2.5 md:col-span-4 lg:col-span-5">
          {/* Top Hero Title + Name + Role / Element Row */}
          <div className="flex w-full flex-col items-center text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <RarityBadge rarity={heroDef.rarity} />
              <span className="font-display text-[11px] font-semibold text-slate-300">
                {heroDef.titleThai}
              </span>
            </div>

            <h2
              className={`gui-float-text mt-0.5 font-display text-xl font-black tracking-wide sm:text-2xl ${rInfo.textClass}`}
            >
              {heroDef.nameThai}
            </h2>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10.5px] font-bold ${roleInfo.badgeClass}`}
              >
                <RoleEmblem role={heroDef.role} size={14} />
                <span>{roleInfo.nameThai}</span>
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-2 py-0.5 font-display text-[10.5px] font-bold text-slate-200">
                <ElementCrest element={heroDef.element} size={14} />
                <span className={elInfo.textClass}>ธาตุ{elInfo.nameThai}</span>
              </span>

              <span className="rounded-full border border-white/10 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {heroDef.attackType === 'Melee' ? 'โจมตีใกล้' : 'โจมตีไกล'}
              </span>
            </div>
          </div>

          {/* Center Animated Hero Sprite + Glowing Golden Oval Pedestal + Deployment Pill */}
          <div className="relative my-auto flex w-full flex-1 flex-col items-center justify-center py-2">
            {/* Deployment Status Badge */}
            <div className="mb-1 flex items-center gap-1.5">
              {isInSquad ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/65 bg-emerald-500/20 px-2.5 py-0.5 font-display text-[10.5px] font-bold text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.25)]">
                  <Users className="h-3 w-3" />
                  ติดตั้งแล้ว • ช่องที่ {squadIndex + 1}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/75 px-2.5 py-0.5 font-display text-[10.5px] font-semibold text-slate-400">
                  ยังไม่ได้ลงทีม
                </span>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="hero-pedestal-oval absolute -bottom-2 h-8 w-40 rounded-full blur-[1px] sm:w-48"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 h-5 w-32 rounded-full border border-amber-300/60 bg-amber-400/10"
              />
              <div className="relative z-10">
                <PixelHeroSprite heroId={heroDef.id} size={134} facing="right" animated />
              </div>
            </div>
          </div>

          {/* Bottom Showcase Controls: 6-Star Awakening + Level/Breakthrough + Squad Actions */}
          <div className="w-full space-y-2">
            {/* 6-Star Awakening Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-slate-950/75 px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-0.5 text-sm leading-none"
                  title={`ระดับดาว ${starCount}/${MAX_HERO_STARS}`}
                >
                  {Array.from({ length: MAX_HERO_STARS }, (_, idx) => {
                    const filled = idx < starCount;
                    return (
                      <span
                        key={idx}
                        className={filled ? 'star-glow-gold' : 'text-slate-700'}
                      >
                        {filled ? '★' : '☆'}
                      </span>
                    );
                  })}
                </div>
                <div className="font-mono text-[10px] text-amber-200 tabular-nums">
                  {starCount > 0 ? `+${starCount * 15}%` : '0%'} · เศษ{' '}
                  <strong className="text-white">{curShards}</strong>
                  {starReq ? `/${starReq.shardsNeeded}` : ''}
                </div>
              </div>

              {starReq ? (
                <button
                  type="button"
                  disabled={!canStarUp}
                  onClick={() => {
                    soundFX.playConfirmChime();
                    onUpgradeHeroStar(heroDef.id);
                  }}
                  className={`ui-spring-btn inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                    canStarUp
                      ? 'border-amber-300/80 bg-gradient-to-r from-amber-600/80 to-yellow-500/75 text-white shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                      : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  <Star className="h-3 w-3 text-amber-200" />
                  <span>อัปดาว ★{starReq.nextStar}</span>
                  <span className="font-mono text-[9.5px] tabular-nums">
                    ({starReq.goldCost.toLocaleString()})
                  </span>
                </button>
              ) : (
                <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  6★ MAX
                </span>
              )}
            </div>

            {/* Level Up / Breakthrough Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
              <div className="flex items-center gap-2 font-mono text-xs font-bold tabular-nums">
                <span className="text-amber-200">
                  LV. {owned.level} <span className="text-slate-500">/ {owned.levelCap}</span>
                </span>
                {breakthroughReq && isAtCap && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-cyan-200">
                    <ElementCrest element={heroDef.element} size={12} />
                    {ownedElemStones}/{breakthroughReq.stonesCost}
                  </span>
                )}
              </div>

              {isAtCap ? (
                breakthroughReq ? (
                  <button
                    type="button"
                    disabled={!canBreakthrough}
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onBreakthroughHero(heroDef.id);
                    }}
                    className={`ui-spring-btn inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                      canBreakthrough
                        ? 'border-cyan-300/80 bg-gradient-to-r from-cyan-700/85 to-blue-600/80 text-white shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                        : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                    }`}
                  >
                    <LockOpen className="h-3 w-3" />
                    <span>ปลดลิมิต Lv.{breakthroughReq.toCap}</span>
                    <span className="font-mono text-[9.5px] tabular-nums">
                      ({breakthroughReq.goldCost.toLocaleString()})
                    </span>
                  </button>
                ) : (
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    MAX LV.80
                  </span>
                )
              ) : (
                <button
                  type="button"
                  disabled={!canLevelUp}
                  onClick={() => {
                    soundFX.playUpgrade();
                    onLevelUpHero(heroDef.id);
                  }}
                  className={`ui-spring-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                    canLevelUp
                      ? 'border-emerald-400/75 bg-emerald-700/75 text-emerald-50 hover:bg-emerald-600/85'
                      : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  <span>อัปเลเวล +1</span>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] text-amber-200 tabular-nums">
                    <CurrencyKitIcon kind="gold" size={11} />
                    {lvGoldCost.toLocaleString()}
                  </span>
                </button>
              )}
            </div>

            {/* Squad Deploy / Auto Team Row */}
            <div className="grid grid-cols-2 gap-2">
              <ChamferButton
                variant={isInSquad ? 'cancel' : 'confirm'}
                shimmer={!isInSquad}
                className="w-full"
                innerClassName="w-full px-2 py-1.5 text-[11px]"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleHeroInSquad(heroDef.id);
                }}
              >
                <Users className="h-3.5 w-3.5" />
                <span>{isInSquad ? 'ถอดออกจากทีม' : 'ลงทีมรบ'}</span>
              </ChamferButton>

              <ChamferButton
                variant="confirm"
                shimmer
                className="w-full"
                innerClassName="w-full px-2 py-1.5 text-[11px]"
                onClick={() => {
                  soundFX.playConfirmChime();
                  onAutoEquipBestTeam();
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FFF2CC]" />
                <span>จัดทีมอัตโนมัติ</span>
              </ChamferButton>
            </div>
          </div>
        </section>

        {/* ---------- RIGHT COLUMN: STATUS, PASSIVE, TRAIT & SKILL ---------- */}
        <section className="flex min-h-0 flex-col gap-2 overflow-y-auto no-scrollbar md:col-span-4 lg:col-span-4">
          {/* 1. STATUS */}
          <div className="unit-details-panel rounded-2xl p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-white/10 pb-1">
              <span className="font-display text-xs font-extrabold tracking-wide text-[#FFF2CC]">
                STATUS <span className="text-[10px] font-normal text-slate-400">(ค่าสถานะ)</span>
              </span>
              <span className="font-mono text-xs font-black text-amber-300 tabular-nums">
                CP {stats.combatPower.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {statRows.map((row) => (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-slate-400">{row.label}</span>
                    <span className="font-bold text-slate-100 tabular-nums">{row.value}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/90">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${row.barClass}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/80 px-2 py-0.5 text-slate-200">
                <RoleEmblem role={heroDef.role} size={12} />
                <span>{roleInfo.combatTraitThai}</span>
              </span>
              {stats.lifestealPct > 0 && (
                <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-200 tabular-nums">
                  ดูดเลือด +{Math.round(stats.lifestealPct * 100)}%
                </span>
              )}
              {stats.skillCooldownRedPct > 0 && (
                <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-cyan-200 tabular-nums">
                  ลดคูลดาวน์ {Math.round(stats.skillCooldownRedPct * 100)}%
                </span>
              )}
              {stats.healShieldPct > 0 && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-emerald-200 tabular-nums">
                  ฮีล/โล่ +{Math.round(stats.healShieldPct * 100)}%
                </span>
              )}
            </div>
          </div>

          {/* 2. PASSIVE */}
          <div className="unit-details-panel rounded-2xl p-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-display text-xs font-extrabold tracking-wide text-emerald-300">
                PASSIVE <span className="text-[10px] font-normal text-slate-400">(สกิลติดตัว)</span>
              </span>
              <span className="font-display text-[11px] font-bold text-emerald-100">
                {heroDef.passiveNameThai}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-slate-300">{heroDef.passiveDescThai}</p>
          </div>

          {/* 3. TRAIT (นิสัย + REROLL + MYTHIC RAINBOW SHIMMER) */}
          <div
            className={
              isMythicTrait
                ? 'mythic-trait-border rounded-2xl p-[1.5px] shadow-[0_0_24px_rgba(244,63,94,0.35)]'
                : 'rounded-2xl'
            }
          >
            <div
              className={`unit-details-panel rounded-2xl p-2.5 ${
                isMythicTrait ? 'mythic-trait-shimmer border-transparent' : ''
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-display text-xs font-extrabold tracking-wide text-[#FFF2CC]">
                  TRAIT <span className="text-[10px] font-normal text-slate-400">(นิสัย)</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setShowTraitRates(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-2 py-0.5 font-display text-[10px] font-bold text-slate-300 hover:border-amber-400/60 hover:text-amber-100 whitespace-nowrap"
                >
                  <Info className="h-3 w-3 text-amber-300" />
                  <span>ดูเรท 22 นิสัย</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-slate-950/85 p-1 ${
                      traitRInfo?.borderClass ?? 'border-white/15'
                    }`}
                  >
                    {trait ? (
                      <TraitEmblem traitId={trait.id} size={34} />
                    ) : (
                      <Dices className="h-5 w-5 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`truncate font-display text-xs font-extrabold ${
                          traitRInfo?.textClass ?? 'text-slate-300'
                        }`}
                      >
                        {trait?.nameThai ?? 'ยังไม่มีนิสัย'}
                      </span>
                      {traitRInfo && (
                        <span
                          className={`rounded border bg-slate-950/85 px-1.5 py-[1px] font-mono text-[9px] font-bold ${traitRInfo.borderClass} ${traitRInfo.textClass}`}
                        >
                          {traitRInfo.nameThai}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10.5px] leading-snug text-slate-200">
                      {trait?.descThai ?? 'กดสุ่มนิสัยเพื่อรับโบนัสพิเศษ'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={profile.traitTokens < 1}
                  onClick={() => {
                    onRerollTrait(heroDef.id);
                  }}
                  className={`ui-spring-btn flex shrink-0 flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 font-display text-[10.5px] font-bold whitespace-nowrap ${
                    profile.traitTokens >= 1
                      ? 'border-purple-400/75 bg-gradient-to-b from-purple-700/80 to-indigo-800/85 text-purple-50 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
                      : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Dices className="h-3.5 w-3.5" />
                    สุ่มนิสัย
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] text-amber-200 tabular-nums">
                    <img
                      src={ITEM_ICON_URLS.traitToken}
                      alt="ตั๋วรีโรลนิสัย"
                      referrerPolicy="no-referrer"
                      style={{ width: 11, height: 11, imageRendering: 'pixelated' }}
                      className="pixelated"
                    />
                    ใช้ 1 (มี {profile.traitTokens})
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. SKILL */}
          <div className="unit-details-panel rounded-2xl p-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 font-display text-xs font-extrabold tracking-wide text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                SKILL <span className="text-[10px] font-normal text-slate-400">(ท่าไม้ตาย)</span>
              </span>
              <span className="font-mono text-[10.5px] font-bold text-amber-200 tabular-nums">
                {(heroDef.ultimateMultiplier * stats.ultStarMultiplier).toFixed(2)}x DMG
              </span>
            </div>
            <div className="font-display text-xs font-bold text-white">
              {heroDef.ultimateNameThai}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
              {heroDef.ultimateDescThai}
            </p>
          </div>
        </section>
      </div>

      {/* ==================== 3. BOTTOM ROSTER STRIP (SELECT UNIT) ==================== */}
      <footer className="relative z-20 shrink-0 border-t border-white/10 bg-[#070B18]/92 px-3 py-1.5 backdrop-blur-md sm:px-5 sm:py-2">
        {/* Optional Element & Role Filter Drawer Bar */}
        {showFilterBar && (
          <div className="no-scrollbar mb-1.5 flex items-center gap-2 overflow-x-auto rounded-xl border border-white/10 bg-slate-950/85 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setFilterElement('All');
                setFilterRole('All');
              }}
              className={`rounded-lg border px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                filterElement === 'All' && filterRole === 'All'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              ทั้งหมด
            </button>
            <span className="text-white/15">|</span>
            {ALL_ELEMENTS.map((el) => (
              <button
                key={el}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setFilterElement((prev) => (prev === el ? 'All' : el));
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                  filterElement === el
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <ElementCrest element={el} size={13} />
                <span>{ELEMENT_INFO[el].nameThai}</span>
              </button>
            ))}
            <span className="text-white/15">|</span>
            {HERO_ROLE_ORDER.map((roleKey) => (
              <button
                key={roleKey}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setFilterRole((prev) => (prev === roleKey ? 'All' : roleKey));
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                  filterRole === roleKey
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <RoleEmblem role={roleKey} size={13} />
                <span>{HERO_ROLE_INFO[roleKey].nameThai}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Bottom-Left Controls: Sort + Filter */}
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSortMode((prev) =>
                  prev === 'rarity' ? 'level' : prev === 'level' ? 'cp' : 'rarity'
                );
              }}
              className="ui-spring-btn rounded-lg border border-white/15 bg-slate-900/90 px-2.5 py-1 font-display text-[10.5px] font-bold text-slate-200 hover:border-amber-400/60 whitespace-nowrap"
            >
              เรียง: {sortMode === 'rarity' ? 'ระดับ' : sortMode === 'level' ? 'เลเวล' : 'พลังรบ'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setShowFilterBar((prev) => !prev);
              }}
              className={`ui-spring-btn inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                showFilterBar || filterElement !== 'All' || filterRole !== 'All'
                  ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
                  : 'border-white/15 bg-slate-900/90 text-slate-200 hover:border-amber-400/60'
              }`}
            >
              <Filter className="h-3 w-3" />
              <span>FILTER</span>
            </button>
          </div>

          {/* Scroll Left */}
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            aria-label="เลื่อนซ้าย"
            className="flex h-12 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-900/80 text-slate-300 hover:border-amber-400/60 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Horizontal Scrollable Roster Cards */}
          <div
            ref={carouselRef}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5"
          >
            {ownedRoster.length === 0 ? (
              <div className="px-4 font-display text-xs text-slate-400">
                ไม่พบฮีโร่ที่ตรงกับตัวกรอง
              </div>
            ) : (
              ownedRoster.map((hero) => {
                const hOwned = profile.ownedHeroes[hero.id];
                if (!hOwned) return null;
                const isSelected = hero.id === heroDef.id;
                const inTeam = profile.equippedSquad.includes(hero.id);
                const hStars = hOwned.stars ?? 0;

                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onSelectHeroId(hero.id);
                    }}
                    className={`ui-spring-btn relative flex shrink-0 flex-col items-center rounded-xl border p-1.5 transition-all ${
                      isSelected
                        ? 'border-amber-300 bg-gradient-to-b from-amber-500/25 via-slate-900/90 to-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                        : 'border-white/10 bg-slate-900/75 hover:border-white/30'
                    }`}
                  >
                    {inTeam && (
                      <span className="pointer-events-none absolute -top-1.5 left-1/2 z-30 -translate-x-1/2 rounded-full border border-emerald-300/80 bg-emerald-600/95 px-1.5 py-[0.5px] font-display text-[8px] font-extrabold text-white shadow whitespace-nowrap">
                        ลงทีม
                      </span>
                    )}
                    <HeroPortraitFrame heroId={hero.id} size={44} showRarityTag showRoleBadge />
                    <div className="mt-1 flex w-[56px] items-center justify-between gap-0.5 font-mono text-[9px] leading-none tabular-nums">
                      <span className="text-slate-200">Lv.{hOwned.level}</span>
                      <span className={hStars > 0 ? 'text-amber-300' : 'text-slate-600'}>
                        {hStars > 0 ? `★${hStars}` : '☆0'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Scroll Right */}
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            aria-label="เลื่อนขวา"
            className="flex h-12 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-900/80 text-slate-300 hover:border-amber-400/60 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Bottom-Right Owned Hero Count */}
          <div className="hidden shrink-0 flex-col items-end text-right font-mono text-[10.5px] tabular-nums sm:flex">
            <span className="font-display text-[10px] text-slate-400">SELECT UNIT</span>
            <span className="font-bold text-amber-200">
              {Object.keys(profile.ownedHeroes).length} / {HERO_LIST.length}
            </span>
          </div>
        </div>
      </footer>

      {/* ==================== SLOT-FILTERED GEAR PICKER MODAL ==================== */}
      {pickerSlotType && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[82dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/50 bg-[#0B1022] shadow-[0_0_36px_rgba(0,0,0,0.85)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-2.5">
              <div>
                <h3 className="font-display text-sm font-bold text-[#FFF2CC]">
                  เลือกอุปกรณ์: {GEAR_SLOT_TYPE_INFO[pickerSlotType].nameThai}
                </h3>
                <p className="text-[11px] text-slate-400">
                  แสดงเฉพาะอุปกรณ์ประเภท{' '}
                  <strong className="text-amber-200">{GEAR_SLOT_TYPE_INFO[pickerSlotType].shortThai}</strong>{' '}
                  สำหรับ {heroDef.nameThai}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlotType(null)}
                className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {pickerGearList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-950/50 py-10 text-center">
                  <Sword className="h-8 w-8 text-slate-600" />
                  <div className="mt-2 font-display text-xs font-bold text-slate-200">
                    ยังไม่มีอุปกรณ์ใน{GEAR_SLOT_TYPE_INFO[pickerSlotType].nameThai}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    ลงโหมดหอคอยไร้สิ้นสุด (Infinite Tower) เพื่อดรอปอุปกรณ์ใหม่
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {pickerGearList.map((gear) => {
                    const tpl = GEAR_TEMPLATES[gear.templateId];
                    if (!tpl) return null;
                    const gRarity = GEAR_RARITY_INFO[tpl.rarity];
                    const setDef = GEAR_SETS[tpl.setId];
                    const ownerHeroId = getGearOwnerHeroId(gear, profile.ownedHeroes);
                    const ownerName = ownerHeroId ? HEROES[ownerHeroId]?.nameThai ?? ownerHeroId : null;
                    const isWornByCurrent = ownerHeroId === heroDef.id;

                    return (
                      <div
                        key={gear.instanceId || gear.uid}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border p-2 transition-colors ${
                          isWornByCurrent
                            ? 'border-emerald-400/70 bg-emerald-950/35'
                            : 'border-white/10 bg-slate-900/75 hover:border-amber-400/45'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <ItemSheetIcon
                            slice={tpl.iconSlice}
                            iconUrl={tpl.iconUrl}
                            rarity={tpl.rarity}
                            size={44}
                            alt={tpl.nameThai}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`truncate font-display text-xs font-bold ${gRarity.textClass}`}
                              >
                                {tpl.nameThai}
                              </span>
                              <span className="rounded bg-slate-950 px-1 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                                +{gear.level}
                                {gear.limitBroken ? '★' : ''}
                              </span>
                            </div>
                            <div className="truncate font-mono text-[10px] text-amber-200/95 tabular-nums">
                              {formatGearShortStats(gear)}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9.5px] text-slate-400">
                              <span>{setDef?.nameThai}</span>
                              {ownerHeroId && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] font-bold ${
                                    isWornByCurrent
                                      ? 'border-emerald-400/60 bg-emerald-950/85 text-emerald-200'
                                      : 'border-amber-400/55 bg-amber-950/85 text-amber-200'
                                  }`}
                                >
                                  <HeroPortraitFrame
                                    heroId={ownerHeroId}
                                    size={12}
                                    showRarityTag={false}
                                    showRoleBadge={false}
                                  />
                                  <span>
                                    {isWornByCurrent ? 'กำลังสวมใส่' : `สวมใส่โดย: ${ownerName}`}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (isWornByCurrent) {
                                onUnequipGear(gear.uid);
                              } else {
                                onRequestEquipGear(gear, heroDef.id);
                              }
                              setPickerSlotType(null);
                            }}
                            className={`rounded-lg border px-2.5 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                              isWornByCurrent
                                ? 'border-rose-400/60 bg-rose-950/70 text-rose-200 hover:bg-rose-900/70'
                                : 'border-amber-400/75 bg-amber-600/35 text-[#FFF2CC] hover:bg-amber-600/55'
                            }`}
                          >
                            {isWornByCurrent ? 'ถอดออก' : 'สวมใส่'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setPickerSlotType(null);
                              setUpgradeModalGearUid(gear.uid);
                            }}
                            className="rounded-lg border border-white/15 bg-slate-950/80 px-2 py-0.5 font-display text-[9.5px] font-semibold text-slate-300 hover:border-amber-400/50 hover:text-white"
                          >
                            ตีบวก
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== GEAR UPGRADE / LIMIT BREAK MODAL ==================== */}
      {upgradeModalGearUid && activeUpgradeGear && (() => {
        const tpl = GEAR_TEMPLATES[activeUpgradeGear.templateId];
        if (!tpl) return null;
        const gRarity = GEAR_RARITY_INFO[tpl.rarity];
        const costGems = getGearEnhanceCostGems(activeUpgradeGear);
        const rate = getGearEnhanceSuccessRate(activeUpgradeGear);
        const isAtMax = activeUpgradeGear.level >= MAX_GEAR_LEVEL;
        const needsLB =
          activeUpgradeGear.level === GEAR_LIMIT_BREAK_LEVEL && !activeUpgradeGear.limitBroken;
        const dupesOwned = countGearDuplicates(activeUpgradeGear, profile.gearInventory);
        const dupesReq = getGearLimitBreakReq(tpl.rarity);
        const canAffordGems = profile.gems >= costGems && !isAtMax && !needsLB;
        const isShaking = shakingGearUid === activeUpgradeGear.uid;
        const fb = enhanceFeedback?.uid === activeUpgradeGear.uid ? enhanceFeedback : null;

        return (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div
              className={`w-full max-w-md rounded-2xl border border-amber-400/55 bg-[#0C1124] p-4 shadow-[0_0_36px_rgba(0,0,0,0.85)] ${
                isShaking ? 'animate-gear-fail-shake' : ''
              }`}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="font-display text-sm font-bold text-[#FFF2CC]">
                  เสริมพลังอุปกรณ์ ({GEAR_SLOT_TYPE_INFO[tpl.slotType].shortThai})
                </h3>
                <button
                  type="button"
                  onClick={() => setUpgradeModalGearUid(null)}
                  className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Switch between hero's equipped pieces */}
              {equippedList.length > 1 && (
                <div className="mt-2.5 flex items-center gap-1.5">
                  {GEAR_SLOT_TYPES.map((st) => {
                    const eq = triadGear[st];
                    if (!eq) return null;
                    const eqTpl = GEAR_TEMPLATES[eq.templateId];
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setUpgradeModalGearUid(eq.uid)}
                        className={`flex-1 rounded-lg border px-2 py-1 font-display text-[10px] font-bold truncate ${
                          eq.uid === activeUpgradeGear.uid
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : 'border-white/10 bg-slate-950/70 text-slate-400 hover:text-white'
                        }`}
                      >
                        {GEAR_SLOT_TYPE_INFO[st].shortThai}: {eqTpl?.nameThai}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/75 p-3">
                <ItemSheetIcon
                  slice={tpl.iconSlice}
                  iconUrl={tpl.iconUrl}
                  rarity={tpl.rarity}
                  size={56}
                  alt={tpl.nameThai}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`truncate font-display text-sm font-bold ${gRarity.textClass}`}>
                      {tpl.nameThai}
                    </span>
                    <span className="rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-200 tabular-nums">
                      +{activeUpgradeGear.level}
                      {activeUpgradeGear.limitBroken ? ' LB' : ''}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-amber-200 tabular-nums">
                    {formatGearShortStats(activeUpgradeGear)}
                  </div>
                  {fb && (
                    <div
                      className={`mt-1 font-mono text-[11px] font-bold ${
                        fb.ok ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {fb.msg}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2">
                {needsLB ? (
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    disabled={dupesOwned < dupesReq}
                    className="w-full"
                    innerClassName="w-full py-2 text-xs"
                    onClick={() => onLimitBreakGear(activeUpgradeGear.uid)}
                  >
                    <LockOpen className="h-3.5 w-3.5" />
                    <span>
                      ปลดลิมิต +5→+10 (ใช้ชิ้นซ้ำ {dupesOwned}/{dupesReq})
                    </span>
                  </ChamferButton>
                ) : (
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    disabled={!canAffordGems}
                    className="w-full"
                    innerClassName="w-full py-2 text-xs"
                    onClick={() => onTriggerEnhanceGear(activeUpgradeGear.uid)}
                  >
                    <CurrencyKitIcon kind="gem" size={14} />
                    <span>
                      {isAtMax
                        ? 'อัปเกรดสูงสุด MAX +10 แล้ว'
                        : `เสริมพลัง +${activeUpgradeGear.level + 1} (โอกาส ${rate}% · ${costGems.toLocaleString()} เพชร)`}
                    </span>
                  </ChamferButton>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== 22-TRAIT PROBABILITY & LIST POPOVER MODAL ==================== */}
      {showTraitRates && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[84dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-purple-400/50 bg-[#0B1022] shadow-[0_0_36px_rgba(168,85,247,0.35)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-2.5">
              <div>
                <h3 className="font-display text-sm font-bold text-[#FFF2CC]">
                  ตารางนิสัยทั้งหมด 22 ชนิด &amp; อัตราการสุ่ม (Trait Rates)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Rare 55% · Epic 30% · Legendary 12.5% · Mythic 2.5%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTraitRates(false)}
                className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
              {TRAIT_TIER_ORDER.map((tier) => {
                const tInfo = TRAIT_RARITY_INFO[tier];
                const list = TRAIT_LIST.filter((tr) => tr.rarity === tier);
                return (
                  <div
                    key={tier}
                    className={`rounded-xl border p-2.5 ${tInfo.borderClass} ${
                      tier === 'Mythic' ? 'mythic-trait-shimmer' : 'bg-slate-950/75'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className={`font-display text-xs font-extrabold ${tInfo.textClass}`}>
                        {tInfo.nameThai} ({list.length} ชนิด)
                      </span>
                      <span
                        className={`rounded border bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-bold ${tInfo.borderClass} ${tInfo.textClass}`}
                      >
                        โอกาส {tInfo.ratePct}%
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {list.map((tr) => (
                        <div
                          key={tr.id}
                          className="flex items-center gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-2 py-1.5"
                        >
                          <TraitEmblem traitId={tr.id} size={28} />
                          <div className="min-w-0 flex-1">
                            <div className={`truncate font-display text-[11px] font-bold ${tInfo.textClass}`}>
                              {tr.nameThai}
                            </div>
                            <div className="truncate text-[10px] text-slate-300">{tr.descThai}</div>
                          </div>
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
  );
};
