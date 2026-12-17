import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dices,
  Filter,
  Flame,
  Hammer,
  Info,
  Lock,
  LockOpen,
  Plus,
  Shield,
  Sparkles,
  Star,
  Sword,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { DiagonalCutInOverlay } from './DiagonalCutInOverlay';
import {
  useLanguage,
  getHeroDisplayName,
  getHeroTitle,
  getHeroLore,
  getElementLabel,
  getRoleLabel,
  getPassiveDisplayName,
  getPassiveDisplayDesc,
  getEquipmentSlotLabel,
} from '../i18n';
import {
  ELEMENT_INFO,
  EVOLUTION_RECIPES,
  EVO_DUNGEON_STONE_REWARD,
  EVO_KEY_GEM_COST,
  EVO_KEY_MAX,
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
  TEAM_BOND_CATALOG,
  TRAITS,
  TRAIT_LIST,
  TRAIT_RARITY_INFO,
  UI_ICON_URLS,
  calculateHeroStats,
  calculateSquadCombatPower,
  computeTeamSynergies,
  countGearDuplicates,
  formatCountdownHHMMSS,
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
  getNextEvoKeyCountdownMs,
  getStarUpgradeRequirement,
  syncEvoKeyRegen,
  type ElementType,
  type GearInstance,
  type GearSlotType,
  type HeroRole,
  type PlayerProfile,
  type TraitRarity,
} from '../game/data';
import {
  ALL_EQUIPMENT_SET_IDS,
  ALL_EQUIPMENT_SLOTS,
  EQUIPMENT_SETS,
  EQUIPMENT_SLOT_META,
  EconomyManager,
  EquipmentManager,
  HERO_CHARACTER_DATA,
  MAX_EQUIPMENT_LEVEL,
  StatCalculator,
  formatEquipmentStatRoll,
  type EquipmentRarity,
  type EquipmentSlot,
  type TeamPreset,
} from '../game/rpg';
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
import { EquipmentSlotIcon, SkillIcon } from './RpgGameIcons';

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
  onEvolveHero: (recipeId: string) => {
    ok: boolean;
    heroId?: string;
    isDuplicate?: boolean;
    message?: string;
  };
  onBuyEvoKey: () => boolean;
  onOpenEvoDungeon: () => void;
  onOpenHeroDetail?: (heroId: string) => void;
  onEquipRpgEquipment?: (itemId: string, heroId: string) => void;
  onUnequipRpgEquipment?: (itemId: string) => void;
  onUpgradeRpgEquipment?: (itemId: string) => void;
  onForgeRpgEquipment?: (slot: EquipmentSlot) => void;
  teamPresets?: TeamPreset[];
  onSaveTeamPreset?: (slotIdx: number) => void;
  onApplyTeamPreset?: (presetId: string) => void;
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
  onEvolveHero,
  onBuyEvoKey,
  onOpenEvoDungeon,
  onOpenHeroDetail,
  onEquipRpgEquipment,
  onUnequipRpgEquipment,
  onUpgradeRpgEquipment,
  onForgeRpgEquipment,
  teamPresets,
  onSaveTeamPreset,
  onApplyTeamPreset,
  shakingGearUid,
  enhanceFeedback,
}) => {
  const { lang, L } = useLanguage();
  const [sortMode, setSortMode] = useState<RosterSortMode>('rarity');
  const [filterElement, setFilterElement] = useState<ElementType | 'All'>('All');
  const [filterRole, setFilterRole] = useState<HeroRole | 'All'>('All');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [gearViewMode, setGearViewMode] = useState<'rpg6' | 'legacy3'>('rpg6');
  const [selectedRpgSlot, setSelectedRpgSlot] = useState<EquipmentSlot | null>(null);
  const [pickerSlotType, setPickerSlotType] = useState<GearSlotType | null>(null);
  const [upgradeModalGearUid, setUpgradeModalGearUid] = useState<string | null>(null);
  const [showTraitRates, setShowTraitRates] = useState(false);
  const [showSynergyCatalog, setShowSynergyCatalog] = useState(false);
  const [showEvoModal, setShowEvoModal] = useState(false);
  const [evoFlashActive, setEvoFlashActive] = useState(false);
  const [evoCelebration, setEvoCelebration] = useState<{
    heroId: string;
    isDuplicate: boolean;
  } | null>(null);
  const [evoCutInPending, setEvoCutInPending] = useState<{
    heroId: string;
    isDuplicate: boolean;
  } | null>(null);
  const [evoNowMs, setEvoNowMs] = useState<number>(() => Date.now());
  const [activeEvoRecipeId, setActiveEvoRecipeId] = useState<'goku_god' | 'goku_ui'>('goku_god');
  const [showcaseViewMode, setShowcaseViewMode] = useState<'portrait' | 'sprite'>('portrait');

  useEffect(() => {
    if (!showEvoModal) return;
    setEvoNowMs(Date.now());
    const id = window.setInterval(() => setEvoNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [showEvoModal]);

  const gokuEvoRecipe = EVOLUTION_RECIPES.goku_god;
  const gokuUiRecipe = EVOLUTION_RECIPES.goku_ui;
  const hasBaseGoku = Boolean(profile.ownedHeroes[gokuEvoRecipe.baseHeroId]);
  const hasGokuGod = Boolean(profile.ownedHeroes[gokuUiRecipe.baseHeroId]);
  const gokuEvoStones = profile.gokuEvoStones ?? 0;
  const awakeStones = profile.awakeStones ?? 0;
  const totalEnemiesKilled = profile.totalEnemiesKilled ?? 0;
  const canEvolveGokuGod =
    hasBaseGoku &&
    gokuEvoStones >= gokuEvoRecipe.stonesCost &&
    profile.gems >= gokuEvoRecipe.gemsCost;
  const canEvolveGokuUi =
    hasGokuGod &&
    awakeStones >= (gokuUiRecipe.awakeStonesCost ?? 1) &&
    profile.gems >= gokuUiRecipe.gemsCost &&
    totalEnemiesKilled >= (gokuUiRecipe.killsRequired ?? 500);
  const syncedEvoProfile = syncEvoKeyRegen(profile, evoNowMs);
  const evoKeyCountdownMs = getNextEvoKeyCountdownMs(syncedEvoProfile, evoNowMs);
  const isEvoKeysFull = syncedEvoProfile.evoKeys >= EVO_KEY_MAX;

  const carouselRef = useRef<HTMLDivElement | null>(null);

  const activeHeroId = profile.ownedHeroes[selectedHeroId]
    ? selectedHeroId
    : profile.equippedSquad[0] ?? Object.keys(profile.ownedHeroes)[0] ?? 'kaelth';

  const owned = profile.ownedHeroes[activeHeroId];
  const heroDef = HEROES[activeHeroId];

  const statBreakdown = useMemo(
    () =>
      owned
        ? StatCalculator.calculateHeroStatBreakdown(
            owned,
            profile.gearInventory,
            profile.rpgEquipmentInventory
          )
        : null,
    [owned, profile.gearInventory, profile.rpgEquipmentInventory]
  );

  const stats = statBreakdown?.final ?? null;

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
    () => calculateSquadCombatPower(profile),
    [profile]
  );

  const teamSynergy = useMemo(
    () => computeTeamSynergies(profile.equippedSquad),
    [profile.equippedSquad]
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
  const universalShards = Math.max(0, profile.heroShards ?? 0);
  const totalShardsForStar = curShards + universalShards;
  const canStarUp = Boolean(
    starReq && totalShardsForStar >= starReq.shardsNeeded && profile.gold >= starReq.goldCost
  );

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
            <span>{L('ย้อนกลับ', 'Back')}</span>
          </button>

          <span className="hidden items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200 tabular-nums md:inline-flex">
            {L('ทีม CP', 'Squad CP')} {totalSquadCP.toLocaleString()}
          </span>

          <button
            type="button"
            onClick={() => {
              soundFX.playModalOpen();
              setShowSynergyCatalog(true);
            }}
            className={`ui-spring-btn inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-display text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all ${
              teamSynergy.allActive.length > 0
                ? 'border-emerald-300/80 bg-gradient-to-r from-emerald-900/80 via-teal-800/75 to-cyan-900/80 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                : 'border-white/15 bg-slate-900/85 text-slate-300 hover:border-emerald-400/55 hover:text-emerald-100'
            }`}
            title={L('ดูบัพสายสัมพันธ์ทีมและเรโซแนนซ์ธาตุ', 'View Team Bonds & Elemental Resonance')}
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
            <span>{L('บัพทีม', 'Bonds')}</span>
            <span className="rounded-full bg-black/40 px-1.5 py-[1px] font-mono text-[10px] text-amber-200 tabular-nums">
              {teamSynergy.allActive.length}
            </span>
          </button>

          <span
            title={L('ชนะทางธาตุ: ไฟ > ลม > น้ำ > ไฟ (+30% / -20%) · แสง ↔ มืด (+25%)', 'Elements: Fire > Wind > Water > Fire (+30% / -20%) · Light ↔ Dark (+25%)')}
            className="hidden items-center gap-1 rounded-full border border-white/15 bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-200 xl:inline-flex"
          >
            <span className="text-orange-300">{getElementLabel('Fire', lang)}</span>
            <span className="text-slate-500">&gt;</span>
            <span className="text-emerald-300">{getElementLabel('Wind', lang)}</span>
            <span className="text-slate-500">&gt;</span>
            <span className="text-sky-300">{getElementLabel('Water', lang)}</span>
            <span className="text-slate-500">&gt;</span>
            <span className="text-orange-300">{getElementLabel('Fire', lang)}</span>
            <span className="text-amber-300">(+30%)</span>
            <span className="mx-0.5 text-slate-600">·</span>
            <span className="text-yellow-200">{getElementLabel('Light', lang)}</span>
            <span className="text-amber-300">↔</span>
            <span className="text-purple-300">{getElementLabel('Dark', lang)}</span>
            <span className="text-amber-300">(+25%)</span>
          </span>

          {/* Hero Evolution Tab Button */}
          <button
            type="button"
            onClick={() => {
              soundFX.playModalOpen();
              setShowEvoModal(true);
            }}
            className={`ui-spring-btn relative flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-display text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all ${
              canEvolveGokuGod
                ? 'border-amber-300 bg-gradient-to-r from-rose-600/80 via-amber-500/80 to-rose-600/80 text-white shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                : 'border-rose-400/60 bg-gradient-to-r from-rose-950/85 to-amber-950/75 text-amber-200 hover:border-amber-300'
            }`}
            title={L('วิวัฒนาการฮีโร่: โกคู (SSR) → โกคู (God) UR', 'Hero Evolution: Goku (SSR) → Goku (God) UR')}
          >
            <PixelUiIcon src={UI_ICON_URLS.evoStoneGoku} alt="Evo" size={16} />
            <span>{L('อีโวลูชั่น', 'Evolution')}</span>
            {canEvolveGokuGod && (
              <span className="inline-flex h-2 w-2 animate-ping rounded-full bg-amber-200" />
            )}
          </button>
        </div>

        {/* Center Framed Title Plaque */}
        <div className="ui-modal-plaque hidden sm:block">
          <div className="ui-modal-plaque-inner flex items-center gap-2 px-4 py-1">
            <PixelUiIcon src={UI_ICON_URLS.heroes} size={18} alt="Unit Details" />
            <h1 className="font-display text-xs font-extrabold tracking-wider text-[#FFF2CC] sm:text-sm whitespace-nowrap">
              {L('รายละเอียดฮีโร่', 'HERO DETAILS')}{' '}
              <span className="font-mono text-[11px] text-amber-300/90">(UNIT)</span>
            </h1>
          </div>
        </div>
        <h1 className="font-display text-xs font-extrabold text-[#FFF2CC] sm:hidden whitespace-nowrap">
          {L('รายละเอียดฮีโร่', 'HERO DETAILS')}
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
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-3 pt-2 pb-40 sm:px-5 sm:pt-2.5">
        <div className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-12">
        {/* ---------- LEFT COLUMN: 6-SLOT RPG EQUIPMENT (DEFAULT) + LEGACY 3-SLOT TOGGLE ---------- */}
        <section className="unit-details-panel flex flex-col justify-between gap-2 rounded-2xl p-2.5 pb-6 md:col-span-4 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5">
              <Sword className="h-3.5 w-3.5 text-amber-300" />
              <h2 className="font-display text-xs font-extrabold tracking-wide text-[#FFF2CC]">
                GEAR <span className="text-[10px] font-normal text-slate-400">(6 ช่อง)</span>
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950/80 p-0.5 text-[9.5px] font-bold">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setGearViewMode('rpg6');
                }}
                className={`rounded-md px-1.5 py-0.5 transition ${
                  gearViewMode === 'rpg6'
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                6 ช่อง
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setGearViewMode('legacy3');
                }}
                className={`rounded-md px-1.5 py-0.5 transition ${
                  gearViewMode === 'legacy3'
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                3 ช่อง
              </button>
            </div>
          </div>

          {gearViewMode === 'rpg6' && statBreakdown ? (
            <>
              {/* 6-Slot Grid (Weapon, Helmet, Armor, Boots, Accessory1, Accessory2) */}
              <div className="grid grid-cols-2 gap-1.5 py-1">
                {ALL_EQUIPMENT_SLOTS.map((slot) => {
                  const slotMeta = EQUIPMENT_SLOT_META[slot];
                  const item = statBreakdown.equippedSlots[slot];
                  const setMeta = item ? EQUIPMENT_SETS[item.setId] : null;
                  const scaledMain = item ? EquipmentManager.getScaledMainStat(item) : null;
                  const isSelected = selectedRpgSlot === slot;
                  const rarityBorder: Record<EquipmentRarity, string> = {
                    R: 'border-slate-500/60 bg-slate-900/80',
                    SR: 'border-sky-400/65 bg-sky-950/45',
                    SSR: 'border-amber-400/75 bg-amber-950/40',
                    UR: 'border-fuchsia-400/80 bg-fuchsia-950/45',
                  };

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSelectedRpgSlot(isSelected ? null : slot);
                      }}
                      style={
                        item && setMeta
                          ? { boxShadow: `0 0 10px ${setMeta.accentHex}24` }
                          : undefined
                      }
                      className={`relative flex min-h-[64px] items-center gap-1.5 rounded-xl border p-1.5 text-left transition ${
                        isSelected
                          ? 'border-amber-300 bg-amber-500/18 ring-1 ring-amber-300/75'
                          : item
                            ? rarityBorder[item.rarity]
                            : 'border-dashed border-white/20 bg-slate-900/50 hover:border-white/40'
                      }`}
                    >
                      <div
                        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          item
                            ? 'border-white/25 bg-slate-950/90'
                            : 'border-white/10 bg-slate-950/60'
                        }`}
                      >
                        <EquipmentSlotIcon
                          slot={slot}
                          rarity={item?.rarity}
                          setId={item?.setId}
                          equipped={Boolean(item)}
                          size={22}
                        />
                        {item && (
                          <span
                            title="สวมใส่อยู่"
                            className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full border border-emerald-300/70 bg-emerald-950 text-emerald-300"
                          >
                            <Lock className="h-2 w-2" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-0.5">
                          <span className="truncate font-mono text-[8.5px] font-black uppercase text-slate-300">
                            {getEquipmentSlotLabel(slot, lang)}
                          </span>
                          {item && (
                            <span className="shrink-0 font-mono text-[9.5px] font-black text-amber-300 tabular-nums">
                              +{item.level}
                            </span>
                          )}
                        </div>
                        {item && scaledMain ? (
                          <>
                            <div className="truncate text-[10px] font-extrabold text-white">
                              {item.nameThai}
                            </div>
                            <div className="truncate font-mono text-[9px] font-bold text-emerald-300 tabular-nums">
                              {formatEquipmentStatRoll(scaledMain)}
                            </div>
                          </>
                        ) : (
                          <div className="mt-0.5 text-[9.5px] font-semibold text-slate-500">
                            {L('+ ใส่อุปกรณ์', '+ Equip')}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active 4-Piece Set Bonus Bar Directly Beneath the 6 Slots */}
              <div className="rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5 text-[10px]">
                {statBreakdown.activeSetIds.length > 0 ? (
                  <div className="space-y-0.5">
                    {statBreakdown.activeSetIds.map((setId) => {
                      const meta = EQUIPMENT_SETS[setId];
                      return (
                        <div key={setId} className="flex items-center justify-between gap-1 font-bold text-emerald-300">
                          <span>เซ็ต 4/4 {meta.nameThai}: {meta.bonusLabelThai}</span>
                          <span className="font-mono text-[9px]">ACTIVE</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-1 text-slate-400">
                    <span>โบนัสเซ็ต 4 ชิ้น:</span>
                    <span className="font-mono text-[9.5px] text-amber-200">
                      {ALL_EQUIPMENT_SET_IDS.map((id) => {
                        const c = statBreakdown.setPieceCounts[id] ?? 0;
                        return c > 0 ? `${EQUIPMENT_SETS[id].nameThai} ${c}/4` : null;
                      })
                        .filter(Boolean)
                        .join(' · ') || 'สวมเซ็ตเดียวกัน 4 ชิ้น'}
                    </span>
                  </div>
                )}
              </div>

              {/* Inline Picker / Forge Drawer for Selected 6-Slot Equipment */}
              {selectedRpgSlot && onEquipRpgEquipment && onUnequipRpgEquipment && onUpgradeRpgEquipment && onForgeRpgEquipment && (() => {
                const equipMatBal = EconomyManager.getBalance(profile, 'equipmentMaterials');
                const forgeCost = EconomyManager.getEquipmentForgeCost();
                const equippedInSlot = statBreakdown.equippedSlots[selectedRpgSlot];
                const rarityRank: Record<EquipmentRarity, number> = { UR: 4, SSR: 3, SR: 2, R: 1 };
                const candidates = (profile.rpgEquipmentInventory ?? [])
                  .filter((it) => it.slot === selectedRpgSlot)
                  .sort((a, b) => {
                    const aSelf = a.equippedHeroId === heroDef.id ? 1 : 0;
                    const bSelf = b.equippedHeroId === heroDef.id ? 1 : 0;
                    if (aSelf !== bSelf) return bSelf - aSelf;
                    if (rarityRank[a.rarity] !== rarityRank[b.rarity]) {
                      return rarityRank[b.rarity] - rarityRank[a.rarity];
                    }
                    return b.level - a.level;
                  });

                return (
                  <div className="rounded-xl border border-amber-300/40 bg-[#0D1529] p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-1">
                      <span className="text-[10.5px] font-black text-amber-200">
                        {EQUIPMENT_SLOT_META[selectedRpgSlot].labelThai}
                      </span>
                      <button
                        type="button"
                        disabled={
                          profile.gold < forgeCost.gold || equipMatBal < forgeCost.equipmentMaterials
                        }
                        onClick={() => {
                          soundFX.playUiClick();
                          onForgeRpgEquipment(selectedRpgSlot);
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[9.5px] font-extrabold ${
                          profile.gold >= forgeCost.gold &&
                          equipMatBal >= forgeCost.equipmentMaterials
                            ? 'border-amber-300/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                            : 'cursor-not-allowed border-white/10 bg-slate-900/60 text-slate-500'
                        }`}
                      >
                        <Hammer className="h-3 w-3" />
                        <span>ตีเหล็ก ({forgeCost.gold.toLocaleString()}G)</span>
                      </button>
                    </div>

                    {equippedInSlot && (
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 rounded-lg border border-emerald-400/40 bg-emerald-950/25 p-1.5 text-[10px]">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold text-white">
                            [{equippedInSlot.rarity}] {equippedInSlot.nameThai} +{equippedInSlot.level}
                          </div>
                          <div className="font-mono text-[9px] text-emerald-300">
                            {formatEquipmentStatRoll(EquipmentManager.getScaledMainStat(equippedInSlot))}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {equippedInSlot.level < MAX_EQUIPMENT_LEVEL && (() => {
                            const upg = EconomyManager.getEquipmentUpgradeCost(equippedInSlot);
                            const canUpg =
                              profile.gold >= upg.gold && equipMatBal >= upg.equipmentMaterials;
                            return (
                              <button
                                type="button"
                                disabled={!canUpg}
                                onClick={() => {
                                  soundFX.playUpgrade();
                                  onUpgradeRpgEquipment(equippedInSlot.id);
                                }}
                                className={`rounded border px-1.5 py-1 font-mono text-[9px] font-black ${
                                  canUpg
                                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                                    : 'cursor-not-allowed border-white/10 bg-slate-900 text-slate-500'
                                }`}
                              >
                                +1
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              onUnequipRpgEquipment(equippedInSlot.id);
                            }}
                            className="rounded border border-rose-400/50 bg-rose-950/50 px-1.5 py-1 text-[9px] font-extrabold text-rose-200"
                          >
                            ถอด
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="max-h-32 space-y-1 overflow-y-auto pr-0.5">
                      {candidates.length === 0 ? (
                        <div className="py-2 text-center text-[10px] text-slate-400">
                          ยังไม่มีชิ้นส่วนในช่องนี้ · กดตีเหล็กได้เลย
                        </div>
                      ) : (
                        candidates.map((it) => {
                          const isHere = it.equippedHeroId === heroDef.id;
                          return (
                            <div
                              key={it.id}
                              className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-[10px] ${
                                isHere
                                  ? 'border-emerald-400/50 bg-emerald-950/20'
                                  : 'border-white/10 bg-slate-950/75'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-bold text-white">
                                  [{it.rarity}] {it.nameThai} +{it.level}
                                </div>
                                <div className="truncate font-mono text-[9px] text-emerald-300">
                                  {formatEquipmentStatRoll(EquipmentManager.getScaledMainStat(it))} ·{' '}
                                  <span style={{ color: EQUIPMENT_SETS[it.setId].accentHex }}>
                                    {EQUIPMENT_SETS[it.setId].nameThai}
                                  </span>
                                </div>
                              </div>
                              {!isHere && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundFX.playConfirmChime();
                                    onEquipRpgEquipment(it.id, heroDef.id);
                                  }}
                                  className="shrink-0 rounded border border-sky-400/65 bg-sky-500/20 px-2 py-1 text-[9.5px] font-extrabold text-sky-100 hover:bg-sky-500/35"
                                >
                                  สวมใส่
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">เกียร์ 3 ช่องคลาสสิก</span>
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
            </>
          )}

          {onOpenHeroDetail && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onOpenHeroDetail(heroDef.id);
              }}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-500/15 px-3 py-2 text-[11px] font-black text-amber-100 transition hover:bg-amber-500/25"
            >
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              <span>{L('อัปเกรด 5 สกิล & หน้าต่าง RPG เต็ม', '5-Skill Kit & Full RPG Sheet')}</span>
            </button>
          )}
        </section>

        {/* ---------- CENTER COLUMN: HERO SHOWCASE, 6-STAR AWAKENING & LEVEL ---------- */}
        <section className="relative flex flex-col items-center justify-between gap-2 rounded-2xl border border-white/10 bg-gradient-to-b from-[#0E152A]/70 via-[#080D1D]/75 to-[#060915]/90 p-2.5 pb-6 md:col-span-4 lg:col-span-5">
          {/* Top Hero Title + Name + Role / Element Row */}
          <div className="flex w-full flex-col items-center text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <RarityBadge rarity={heroDef.rarity} />
              <span className="font-display text-[11px] font-semibold text-slate-300">
                {getHeroTitle(heroDef, lang)}
              </span>
            </div>

            <h2
              className={`gui-float-text mt-0.5 font-display text-xl font-black tracking-wide sm:text-2xl ${rInfo.textClass}`}
            >
              {getHeroDisplayName(heroDef, lang)}
            </h2>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10.5px] font-bold ${roleInfo.badgeClass}`}
              >
                <RoleEmblem role={heroDef.role} size={14} />
                <span>{getRoleLabel(heroDef.role, lang)}</span>
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-2 py-0.5 font-display text-[10.5px] font-bold text-slate-200">
                <ElementCrest element={heroDef.element} size={14} />
                <span className={elInfo.textClass}>
                  {L(`ธาตุ${getElementLabel(heroDef.element, lang)}`, getElementLabel(heroDef.element, lang))}
                </span>
              </span>

              <span className="rounded-full border border-white/10 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {heroDef.attackType === 'Melee' ? L('โจมตีใกล้', 'Melee') : L('โจมตีไกล', 'Ranged')}
              </span>
            </div>

            {getHeroLore(heroDef, lang) && (
              <p className="mt-1.5 max-w-sm rounded-lg border border-purple-400/20 bg-purple-950/25 px-2.5 py-1 text-[10.5px] italic leading-relaxed text-purple-100/90">
                &ldquo;{getHeroLore(heroDef, lang)}&rdquo;
              </p>
            )}
          </div>

          {/* Center Hero Showcase: Dedicated HeroInfo Portrait (with Sprite toggle) or Animated Sprite */}
          <div className="relative flex min-h-[172px] w-full flex-col items-center justify-center py-1.5">
            {/* Deployment Status Badge + Portrait/Sprite Toggle */}
            <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1.5">
              {isInSquad ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/65 bg-emerald-500/20 px-2.5 py-0.5 font-display text-[10.5px] font-bold text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.25)]">
                  <Users className="h-3 w-3" />
                  {L(`ติดตั้งแล้ว • ช่องที่ ${squadIndex + 1}`, `Deployed • Slot ${squadIndex + 1}`)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/75 px-2.5 py-0.5 font-display text-[10.5px] font-semibold text-slate-400">
                  {L('ยังไม่ได้ลงทีม', 'Not Deployed')}
                </span>
              )}

              {heroDef.heroInfoPortraitUrl && (
                <div className="inline-flex items-center rounded-full border border-white/15 bg-slate-950/85 p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowcaseViewMode('portrait');
                    }}
                    className={`rounded-full px-2 py-0.5 transition ${
                      showcaseViewMode === 'portrait'
                        ? 'bg-purple-500/80 text-white shadow-[0_0_8px_rgba(168,85,247,0.6)]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {L('พอร์ตเทรต', 'Portrait')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowcaseViewMode('sprite');
                    }}
                    className={`rounded-full px-2 py-0.5 transition ${
                      showcaseViewMode === 'sprite'
                        ? 'bg-purple-500/80 text-white shadow-[0_0_8px_rgba(168,85,247,0.6)]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {L('สไปรต์', 'Sprite')}
                  </button>
                </div>
              )}
            </div>

            {heroDef.heroInfoPortraitUrl && showcaseViewMode === 'portrait' ? (
              <div className="relative w-full max-w-[300px] overflow-hidden rounded-2xl border border-purple-400/45 bg-slate-950 shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
                <img
                  src={heroDef.heroInfoPortraitUrl}
                  alt={getHeroDisplayName(heroDef, lang)}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="block h-56 w-full object-cover object-top select-none sm:h-64"
                  style={{ objectPosition: heroDef.heroInfoObjectPosition ?? '50% 12%' }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"
                />
              </div>
            ) : (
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
            )}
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
                  <strong className="text-white">{totalShardsForStar}</strong>
                  {starReq ? `/${starReq.shardsNeeded}` : ''}
                  {universalShards > 0 && (
                    <span className="ml-1 text-emerald-300">(สากล +{universalShards})</span>
                  )}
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
                  <span>{L(`อัปดาว ★${starReq.nextStar}`, `Star Up ★${starReq.nextStar}`)}</span>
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
                    <span>{L(`ปลดลิมิต Lv.${breakthroughReq.toCap}`, `Limit Break Lv.${breakthroughReq.toCap}`)}</span>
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
                  <span>{L('อัปเลเวล +1', 'Level Up +1')}</span>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] text-amber-200 tabular-nums">
                    <CurrencyKitIcon kind="gold" size={11} />
                    {lvGoldCost.toLocaleString()}
                  </span>
                </button>
              )}
            </div>

            {/* Quick Evolution Banner when viewing Base Goku SSR or Goku (God) UR */}
            {heroDef.id === 'GoldenWarrior' && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playConfirmChime();
                  setActiveEvoRecipeId('goku_god');
                  setShowEvoModal(true);
                }}
                className="ui-spring-btn flex w-full items-center justify-between gap-2 rounded-xl border border-amber-300/75 bg-gradient-to-r from-rose-950/85 via-amber-900/60 to-rose-950/85 px-2.5 py-1.5 text-left shadow-[0_0_18px_rgba(244,63,94,0.3)] hover:brightness-110"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PixelUiIcon src={UI_ICON_URLS.evoStoneGoku} alt="หินอีโวโกคู" size={20} />
                  <div className="min-w-0">
                    <div className="truncate font-display text-[11px] font-extrabold text-amber-200">
                      วิวัฒนาการ → โกคู (God) UR!
                    </div>
                    <div className="font-mono text-[9.5px] text-rose-200 tabular-nums">
                      หินอีโว {gokuEvoStones.toLocaleString()}/{gokuEvoRecipe.stonesCost.toLocaleString()} · เพชร {gokuEvoRecipe.gemsCost.toLocaleString()}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-amber-300" />
              </button>
            )}

            {heroDef.id === 'GokuGod' && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playConfirmChime();
                  setActiveEvoRecipeId('goku_ui');
                  setShowEvoModal(true);
                }}
                className="ui-spring-btn flex w-full items-center justify-between gap-2 rounded-xl border border-sky-300/80 bg-gradient-to-r from-slate-900/90 via-indigo-950/85 to-sky-950/85 px-2.5 py-1.5 text-left shadow-[0_0_20px_rgba(56,189,248,0.35)] hover:brightness-110"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PixelUiIcon src={UI_ICON_URLS.awakeStone} alt="Awake Stone" size={20} />
                  <div className="min-w-0">
                    <div className="truncate font-display text-[11px] font-extrabold text-sky-100">
                      วิวัฒนาการขั้นที่ 2 → GOKU (UI) SECRET!
                    </div>
                    <div className="font-mono text-[9.5px] text-sky-200 tabular-nums">
                      Awake Stone {awakeStones}/1 · เพชร 2,000 · คิล {Math.min(500, totalEnemiesKilled)}/500
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-sky-200" />
              </button>
            )}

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
                <span>{isInSquad ? L('ถอดออกจากทีม', 'Remove') : L('ลงทีมรบ', 'Deploy')}</span>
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
                <span>{L('จัดทีมอัตโนมัติ', 'Auto Best Squad')}</span>
              </ChamferButton>
            </div>

            {onSaveTeamPreset && onApplyTeamPreset && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
                <span className="font-display text-[10px] font-bold text-slate-300">
                  {L('พรีเซ็ตทีม:', 'Team Presets:')}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {[0, 1, 2].map((slotIdx) => {
                    const presetId = `preset_${slotIdx + 1}`;
                    const saved = teamPresets?.find((p) => p.id === presetId);
                    return (
                      <div key={presetId} className="inline-flex items-center overflow-hidden rounded-lg border border-white/15 bg-slate-900/90">
                        <button
                          type="button"
                          disabled={!saved}
                          onClick={() => {
                            if (saved) {
                              soundFX.playUiClick();
                              onApplyTeamPreset(saved.id);
                            }
                          }}
                          className={`px-2 py-1 font-mono text-[10px] font-bold transition ${
                            saved
                              ? 'text-sky-200 hover:bg-sky-500/20'
                              : 'cursor-not-allowed text-slate-600'
                          }`}
                          title={saved ? `ใช้ทีม ${slotIdx + 1} (${saved.heroIds.length} ตัว)` : `ช่อง ${slotIdx + 1} ว่าง`}
                        >
                          T{slotIdx + 1}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playConfirmChime();
                            onSaveTeamPreset(slotIdx);
                          }}
                          className="border-l border-white/10 bg-amber-500/15 px-1.5 py-1 font-mono text-[9.5px] font-bold text-amber-200 hover:bg-amber-500/30"
                          title={`บันทึกทีมปัจจุบันลงช่อง ${slotIdx + 1}`}
                        >
                          บันทึก
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ---------- RIGHT COLUMN: STATUS, PASSIVE, TRAIT & SKILL ---------- */}
        <section className="flex flex-col gap-2 pb-6 md:col-span-4 lg:col-span-4">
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

          {/* 2. PASSIVE (with Custom Cohesive Skill Icon) */}
          {(() => {
            const charData = HERO_CHARACTER_DATA[heroDef.id];
            return (
              <div className="unit-details-panel rounded-2xl p-2.5">
                <div className="flex items-start gap-2.5">
                  <SkillIcon
                    element={heroDef.element}
                    rpgClass={charData?.rpgClass}
                    slot="passive"
                    skill={charData?.skills.passive}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-extrabold tracking-wide text-emerald-300">
                        PASSIVE{' '}
                        <span className="text-[10px] font-normal text-slate-400">
                          {L('(สกิลติดตัว)', '(Talent)')}
                        </span>
                      </span>
                      <span className="truncate font-display text-[11px] font-bold text-emerald-100">
                        {charData
                          ? getPassiveDisplayName(charData.skills.passive, lang)
                          : L(heroDef.passiveNameThai, heroDef.passiveNameEn ?? heroDef.passiveNameThai)}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-300">
                      {charData
                        ? getPassiveDisplayDesc(charData.skills.passive, lang)
                        : L(heroDef.passiveDescThai, heroDef.passiveDescEn ?? heroDef.passiveDescThai)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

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

          {/* 4. SKILLS: S1, S2 & ULTIMATE WITH CUSTOM SKILL ICONS */}
          {(() => {
            const charData = HERO_CHARACTER_DATA[heroDef.id];
            return (
              <div className="unit-details-panel rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 font-display text-xs font-extrabold tracking-wide text-amber-300">
                    <Zap className="h-3.5 w-3.5" />
                    SKILLS <span className="text-[10px] font-normal text-slate-400">(สกิล &amp; ท่าไม้ตาย)</span>
                  </span>
                  <span className="font-mono text-[10.5px] font-bold text-amber-200 tabular-nums">
                    {(heroDef.ultimateMultiplier * stats.ultStarMultiplier).toFixed(2)}x ULT
                  </span>
                </div>

                {charData && (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div className="flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-950/20 p-1.5">
                      <SkillIcon
                        element={heroDef.element}
                        rpgClass={charData.rpgClass}
                        slot="active1"
                        skill={charData.skills.activeSkill1}
                        size={30}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10.5px] font-extrabold text-cyan-100">
                          S1: {charData.skills.activeSkill1.nameThai}
                        </div>
                        <div className="truncate text-[9.5px] text-slate-300">
                          {charData.skills.activeSkill1.descriptionThai}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-950/20 p-1.5">
                      <SkillIcon
                        element={heroDef.element}
                        rpgClass={charData.rpgClass}
                        slot="active2"
                        skill={charData.skills.activeSkill2}
                        size={30}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10.5px] font-extrabold text-violet-100">
                          S2: {charData.skills.activeSkill2.nameThai}
                        </div>
                        <div className="truncate text-[9.5px] text-slate-300">
                          {charData.skills.activeSkill2.descriptionThai}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-950/20 p-2">
                  <SkillIcon
                    element={heroDef.element}
                    rpgClass={charData?.rpgClass}
                    slot="ultimate"
                    skill={charData?.skills.ultimate}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs font-bold text-amber-100">
                      ULT: {charData?.skills.ultimate.nameThai ?? heroDef.ultimateNameThai}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                      {charData?.skills.ultimate.descriptionThai ?? heroDef.ultimateDescThai}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 5. TEAM SYNERGY & ELEMENTAL RESONANCE */}
          <div className="unit-details-panel rounded-2xl p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 font-display text-xs font-extrabold tracking-wide text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                TEAM SYNERGY{' '}
                <span className="text-[10px] font-normal text-slate-400">(บัพทีม)</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFX.playModalOpen();
                  setShowSynergyCatalog(true);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-200 hover:border-emerald-400/60 whitespace-nowrap"
              >
                <Info className="h-3 w-3 text-emerald-300" />
                <span>ดูบัพทั้งหมด</span>
              </button>
            </div>

            {teamSynergy.allActive.length > 0 ? (
              <div className="space-y-1.5">
                {teamSynergy.allActive.map((syn) => {
                  const affectsCurrent = syn.affectedHeroIds.includes(heroDef.id);
                  return (
                    <div
                      key={syn.id}
                      className={`rounded-xl border px-2 py-1.5 text-[10.5px] ${
                        affectsCurrent
                          ? 'border-emerald-400/55 bg-emerald-950/35'
                          : 'border-white/10 bg-slate-950/65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className="font-display font-extrabold"
                          style={{ color: syn.accentHex }}
                        >
                          {syn.nameThai}
                        </span>
                        <span className="rounded bg-black/50 px-1.5 py-[1px] font-mono text-[9.5px] font-bold text-amber-200">
                          {syn.bonusLabelThai}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[9.5px] text-slate-300">
                        <span className="truncate">{syn.subtitleThai}</span>
                        {affectsCurrent && (
                          <span className="shrink-0 font-bold text-emerald-300">
                            ✓ มีผลกับตัวนี้
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/55 px-2.5 py-2 text-[10.5px] text-slate-400">
                ยังไม่มีบัพทีม — จัดฮีโร่ธาตุเดียวกัน 3/4/5 ตัว หรือจัดคู่สายสัมพันธ์ (เช่น โกคู + คู่ปรับ, นินจา, นักล่าปีศาจ) เพื่อปลดล็อกโบนัส!
              </div>
            )}
          </div>
        </section>
        </div>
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
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto touch-pan-x py-0.5"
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

      {/* ==================== HERO EVOLUTION MODAL (STAGE 1: GOKU GOD UR / STAGE 2: GOKU UI SECRET) ==================== */}
      {showEvoModal && (() => {
        const isUiStage = activeEvoRecipeId === 'goku_ui';
        const activeRecipe = isUiStage ? gokuUiRecipe : gokuEvoRecipe;
        const baseHero = HEROES[activeRecipe.baseHeroId];
        const targetHero = HEROES[activeRecipe.targetHeroId];
        const hasBaseHero = Boolean(profile.ownedHeroes[activeRecipe.baseHeroId]);
        const alreadyOwnsTarget = Boolean(profile.ownedHeroes[activeRecipe.targetHeroId]);
        const canEvolveCurrent = isUiStage ? canEvolveGokuUi : canEvolveGokuGod;

        const stonePct = Math.min(
          100,
          Math.round((gokuEvoStones / Math.max(1, gokuEvoRecipe.stonesCost)) * 100)
        );
        const killsReq = gokuUiRecipe.killsRequired ?? 500;
        const killsPct = Math.min(100, Math.round((totalEnemiesKilled / Math.max(1, killsReq)) * 100));
        const awakeReq = gokuUiRecipe.awakeStonesCost ?? 1;

        const triggerEvolution = () => {
          if (!canEvolveCurrent || evoFlashActive) return;
          soundFX.playConfirmChime();
          setEvoFlashActive(true);
          window.setTimeout(() => {
            const res = onEvolveHero(activeRecipe.id);
            setEvoFlashActive(false);
            if (res.ok && res.heroId) {
              setEvoCutInPending({
                heroId: res.heroId,
                isDuplicate: Boolean(res.isDuplicate),
              });
            }
          }, 720);
        };

        return (
          <div
            className="fixed inset-0 z-[65] flex items-center justify-center bg-[#06040D]/88 p-2.5 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
          >
            {/* Dramatic Transformation Flash Overlay (Silver-White Ultra Instinct vs Crimson-Gold God) */}
            {evoFlashActive && (
              <div
                className="pointer-events-none fixed inset-0 z-[80] animate-pulse"
                style={{
                  background: isUiStage
                    ? 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.98) 0%, rgba(226,232,240,0.92) 28%, rgba(56,189,248,0.82) 58%, rgba(79,70,229,0.88) 85%, rgba(10,14,28,0.96) 100%)'
                    : 'radial-gradient(circle at 50% 50%, rgba(255,250,220,0.96) 0%, rgba(251,191,36,0.88) 32%, rgba(225,29,72,0.82) 66%, rgba(15,6,24,0.92) 100%)',
                }}
              />
            )}

            <div
              className={`relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 bg-gradient-to-b ${
                isUiStage
                  ? 'border-sky-300/85 from-[#111932] via-[#13182E] to-[#080B18] shadow-[0_0_54px_rgba(56,189,248,0.42),0_0_32px_rgba(226,232,240,0.28)]'
                  : 'border-amber-400/80 from-[#230E1F] via-[#121226] to-[#080B18] shadow-[0_0_52px_rgba(244,63,94,0.45),0_0_32px_rgba(251,191,36,0.3)]'
              }`}
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-slate-950/90 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <PixelUiIcon
                    src={isUiStage ? UI_ICON_URLS.awakeStone : UI_ICON_URLS.evoStoneGoku}
                    alt="วิวัฒนาการฮีโร่"
                    size={24}
                  />
                  <div>
                    <h3 className="font-display text-sm font-black text-[#FFF2CC] sm:text-base">
                      วิวัฒนาการฮีโร่ (HERO EVOLUTION)
                    </h3>
                    <p className="text-[10.5px] text-slate-300">
                      {isUiStage
                        ? 'ร่าง SECRET สุดยอดเฉพาะสายวิวัฒนาการ · ไม่มีในตู้กาชาและโค้ด!'
                        : 'ฮีโร่ UR พิเศษเฉพาะสายวิวัฒนาการ · ไม่มีในตู้กาชา · เก็บฮีโร่ต้นทางไว้ไม่หาย!'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playModalClose();
                    setShowEvoModal(false);
                  }}
                  className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 2-Stage Evolution Selector Tabs */}
              <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-white/10 bg-slate-950/70 px-3.5 py-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setActiveEvoRecipeId('goku_god');
                  }}
                  className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                    !isUiStage
                      ? 'border-amber-400 bg-gradient-to-r from-rose-950/90 to-amber-950/75 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.28)]'
                      : 'border-white/10 bg-slate-900/75 text-slate-400 hover:border-white/25 hover:text-slate-200'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelUiIcon src={UI_ICON_URLS.evoStoneGoku} alt="ขั้นที่ 1" size={20} />
                    <div className="min-w-0">
                      <div className="truncate font-display text-[11px] font-extrabold">
                        ขั้นที่ 1: โกคู (God)
                      </div>
                      <div className="truncate font-mono text-[9.5px] opacity-85">
                        SSR → UR · หิน 1,000
                      </div>
                    </div>
                  </div>
                  <RarityBadge rarity="UR" compact />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setActiveEvoRecipeId('goku_ui');
                  }}
                  className={`relative flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                    isUiStage
                      ? 'border-sky-300 bg-gradient-to-r from-slate-900 via-indigo-950/90 to-sky-950/85 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.34)]'
                      : 'border-white/10 bg-slate-900/75 text-slate-400 hover:border-sky-400/40 hover:text-slate-200'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelUiIcon src={UI_ICON_URLS.awakeStone} alt="ขั้นที่ 2" size={20} />
                    <div className="min-w-0">
                      <div className="truncate font-display text-[11px] font-extrabold">
                        ขั้นที่ 2: GOKU (UI)
                      </div>
                      <div className="truncate font-mono text-[9.5px] opacity-85">
                        UR → SECRET · Awake ×1
                      </div>
                    </div>
                  </div>
                  <RarityBadge rarity="SECRET" compact />
                  {canEvolveGokuUi && !profile.ownedHeroes.GokuUI && (
                    <span className="pointer-events-none absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-black text-white shadow">
                      !
                    </span>
                  )}
                </button>
              </div>

              {/* Scrollable Evolution Body */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4">
                {/* Visual Evolution Showcase */}
                <div
                  className={`grid grid-cols-1 items-center gap-3 rounded-2xl border p-3 sm:grid-cols-[1fr_auto_1.35fr] ${
                    isUiStage
                      ? 'border-sky-300/45 bg-gradient-to-r from-[#1A132C]/90 via-[#121C38]/90 to-[#0E2438]/90'
                      : 'border-amber-400/40 bg-gradient-to-r from-[#1A1632]/90 via-[#2C1024]/90 to-[#33131A]/90'
                  }`}
                >
                  {/* Base Hero Card */}
                  <div className="flex flex-col items-center rounded-xl border border-white/15 bg-slate-950/75 p-2.5 text-center">
                    <div className="mb-1 flex items-center gap-1">
                      <RarityBadge rarity={baseHero.rarity} compact />
                      <ElementCrest element={baseHero.element} size={14} />
                    </div>
                    <PixelHeroSprite heroId={baseHero.id} size={74} facing="right" animated />
                    <div className="mt-1 font-display text-xs font-extrabold text-amber-100">
                      {baseHero.nameThai}
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-[10px] font-bold ${
                        hasBaseHero ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {hasBaseHero ? '✓ มีในครอบครองแล้ว (1/1)' : '✗ ยังไม่มีในทีม (0/1)'}
                    </div>
                  </div>

                  {/* Evolution Arrow */}
                  <div className="flex flex-col items-center justify-center gap-1">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                        isUiStage
                          ? 'border-sky-200 bg-gradient-to-b from-slate-200/35 to-sky-500/45 shadow-[0_0_22px_rgba(186,230,253,0.65)]'
                          : 'border-amber-300 bg-gradient-to-b from-amber-500/40 to-rose-600/40 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                      }`}
                    >
                      {isUiStage ? (
                        <Sparkles className="h-5 w-5 text-white" />
                      ) : (
                        <Flame className="h-5 w-5 text-amber-200" />
                      )}
                    </div>
                    <span
                      className={`font-mono text-[9.5px] font-black tracking-widest uppercase ${
                        isUiStage ? 'text-sky-200' : 'text-amber-300'
                      }`}
                    >
                      {isUiStage ? 'AWAKEN' : 'EVOLVE'}
                    </span>
                  </div>

                  {/* Evolved Target Showcase */}
                  <div
                    className={`relative overflow-hidden rounded-xl border-2 p-3 ${
                      isUiStage
                        ? 'border-sky-300/85 bg-gradient-to-br from-[#1B2742]/95 via-[#181B3A]/95 to-slate-950/95 shadow-[0_0_30px_rgba(56,189,248,0.4)]'
                        : 'border-rose-400/80 bg-gradient-to-br from-[#3E0D1D]/90 via-[#220E29]/90 to-slate-950/95 shadow-[0_0_28px_rgba(244,63,94,0.38)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative flex flex-col items-center gap-1.5 shrink-0">
                        <div
                          className={`flex h-20 w-20 items-center justify-center rounded-xl border-2 bg-slate-950/85 ${
                            isUiStage
                              ? 'border-sky-200/90 shadow-[0_0_22px_rgba(186,230,253,0.65)]'
                              : 'border-amber-300/90 shadow-[0_0_20px_rgba(244,63,94,0.65)]'
                          }`}
                        >
                          <PixelHeroSprite heroId={targetHero.id} size={74} facing="right" animated />
                        </div>
                        <div className="flex items-center gap-1">
                          <RarityBadge rarity={targetHero.rarity} compact />
                          <ElementCrest element={targetHero.element} size={14} />
                          <RoleEmblem role={targetHero.role} size={13} />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4
                            className={`truncate bg-clip-text font-display text-base font-black text-transparent ${
                              isUiStage
                                ? 'bg-gradient-to-r from-white via-sky-200 to-indigo-200'
                                : 'bg-gradient-to-r from-amber-200 via-rose-200 to-yellow-100'
                            }`}
                          >
                            {targetHero.nameThai}
                          </h4>
                        </div>
                        <div className={`text-[10.5px] font-bold ${isUiStage ? 'text-sky-200' : 'text-rose-200'}`}>
                          {targetHero.titleThai} · {targetHero.roleThai}
                        </div>
                        <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px] tabular-nums">
                          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-emerald-300">
                            HP {Math.floor(targetHero.baseHP * RARITY_INFO[targetHero.rarity].baseStatMult)}
                          </span>
                          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-rose-300">
                            ATK {Math.floor(targetHero.baseATK * RARITY_INFO[targetHero.rarity].baseStatMult)}
                          </span>
                          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-amber-300">
                            CRIT {Math.round(targetHero.critRate * 100)}%
                          </span>
                        </div>
                        <div
                          className={`rounded-lg border bg-slate-950/75 px-2 py-1 ${
                            isUiStage ? 'border-sky-300/40' : 'border-amber-400/35'
                          }`}
                        >
                          <div
                            className={`flex items-center gap-1 text-[10px] font-bold ${
                              isUiStage ? 'text-sky-200' : 'text-amber-300'
                            }`}
                          >
                            <Zap className="h-3 w-3 shrink-0" />
                            <span className="truncate">{targetHero.ultimateNameThai}</span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-slate-300">
                            {targetHero.ultimateDescThai}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Required Materials Checklist */}
                {!isUiStage ? (
                  <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div
                        className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                          hasBaseGoku
                            ? 'border-emerald-400/55 bg-emerald-950/30'
                            : 'border-rose-500/45 bg-rose-950/25'
                        }`}
                      >
                        <HeroPortraitFrame heroId={baseHero.id} size={36} showRarityTag={false} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-[11px] font-bold text-white">
                            {baseHero.nameThai}
                          </div>
                          <div
                            className={`font-mono text-[10px] font-bold ${
                              hasBaseGoku ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {hasBaseGoku ? 'ครบเงื่อนไข (1/1)' : 'ยังไม่มี (0/1)'}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`flex flex-col justify-between gap-1 rounded-xl border p-2.5 ${
                          gokuEvoStones >= gokuEvoRecipe.stonesCost
                            ? 'border-emerald-400/55 bg-emerald-950/30'
                            : 'border-amber-400/45 bg-slate-950/75'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <PixelUiIcon src={ITEM_ICON_URLS.gokuEvoStone} alt="หินอีโวโกคู" size={28} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-display text-[11px] font-bold text-amber-200">
                              หินอีโวโกคู
                            </div>
                            <div className="font-mono text-[10.5px] font-bold text-white tabular-nums">
                              {gokuEvoStones.toLocaleString()} / {gokuEvoRecipe.stonesCost.toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                          <div
                            className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-200 transition-all"
                            style={{ width: `${stonePct}%` }}
                          />
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                          profile.gems >= gokuEvoRecipe.gemsCost
                            ? 'border-emerald-400/55 bg-emerald-950/30'
                            : 'border-sky-400/40 bg-slate-950/75'
                        }`}
                      >
                        <CurrencyKitIcon kind="gem" size={28} />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-[11px] font-bold text-sky-200">เพชร</div>
                          <div className="font-mono text-[10.5px] font-bold text-white tabular-nums">
                            {profile.gems.toLocaleString()} / {gokuEvoRecipe.gemsCost.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Evolution Key & Dungeon Quick-Farm Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-slate-950/80 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <PixelUiIcon src={ITEM_ICON_URLS.evoKey} alt="กุญแจอีโว" size={24} />
                        <div>
                          <div className="font-mono text-xs font-bold text-amber-200 tabular-nums">
                            กุญแจอีโว: {syncedEvoProfile.evoKeys}/{EVO_KEY_MAX}
                          </div>
                          <div className="flex items-center gap-1 font-mono text-[10px] text-slate-300 tabular-nums">
                            <Clock className="h-3 w-3 text-amber-300" />
                            {isEvoKeysFull ? (
                              <span className="text-emerald-300">เต็มแล้ว (รี +1 ทุก 2 ชม.)</span>
                            ) : (
                              <span>รีในอีก {formatCountdownHHMMSS(evoKeyCountdownMs)}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isEvoKeysFull}
                          onClick={() => {
                            if (!isEvoKeysFull) onBuyEvoKey();
                          }}
                          className={`ui-spring-btn flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] font-bold tabular-nums ${
                            isEvoKeysFull
                              ? 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500'
                              : 'border-sky-400/65 bg-sky-950/80 text-sky-200 hover:border-sky-300'
                          }`}
                        >
                          {isEvoKeysFull ? (
                            <span>กุญแจเต็มแล้ว ({EVO_KEY_MAX}/{EVO_KEY_MAX})</span>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" />
                              <span>ซื้อกุญแจ ({EVO_KEY_GEM_COST} เพชร)</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            setShowEvoModal(false);
                            onOpenEvoDungeon();
                          }}
                          className="ui-spring-btn flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-600/25 px-2.5 py-1.5 font-display text-[10.5px] font-bold text-amber-100 hover:bg-amber-600/40"
                        >
                          <PixelUiIcon src={UI_ICON_URLS.evoDungeon} alt="ดันอีโวธาตุแสง" size={16} />
                          <span>ฟาร์มดันอีโวแสง (+{EVO_DUNGEON_STONE_REWARD}/รอบ)</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {/* 1. Own Goku (God) UR */}
                    <div
                      className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                        hasGokuGod
                          ? 'border-emerald-400/55 bg-emerald-950/30'
                          : 'border-rose-500/45 bg-rose-950/25'
                      }`}
                    >
                      <HeroPortraitFrame heroId="GokuGod" size={36} showRarityTag={false} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-[11px] font-bold text-white">
                          โกคู (God) UR
                        </div>
                        <div
                          className={`font-mono text-[10px] font-bold ${
                            hasGokuGod ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {hasGokuGod ? '✓ ครบเงื่อนไข (1/1)' : '✗ ต้องอีโว โกคู (God) ก่อน (0/1)'}
                        </div>
                      </div>
                    </div>

                    {/* 2. Awake Stone x1 */}
                    <div
                      className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                        awakeStones >= awakeReq
                          ? 'border-emerald-400/55 bg-emerald-950/30'
                          : 'border-sky-300/45 bg-slate-950/75'
                      }`}
                    >
                      <PixelUiIcon src={ITEM_ICON_URLS.awakeStone} alt="Awake Stone" size={30} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-[11px] font-bold text-sky-100">
                          Awake Stone (หินปลุกพลัง)
                        </div>
                        <div className="font-mono text-[10.5px] font-bold text-white tabular-nums">
                          {awakeStones.toLocaleString()} / {awakeReq.toLocaleString()}{' '}
                          <span className="text-[9.5px] font-normal text-sky-300">
                            (รับจาก อีเวนท์ GOKU)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 3. Gems x2,000 */}
                    <div
                      className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                        profile.gems >= gokuUiRecipe.gemsCost
                          ? 'border-emerald-400/55 bg-emerald-950/30'
                          : 'border-sky-400/40 bg-slate-950/75'
                      }`}
                    >
                      <CurrencyKitIcon kind="gem" size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-[11px] font-bold text-sky-200">เพชร</div>
                        <div className="font-mono text-[10.5px] font-bold text-white tabular-nums">
                          {profile.gems.toLocaleString()} / {gokuUiRecipe.gemsCost.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* 4. Battle Milestone: Defeat 500 Enemies */}
                    <div
                      className={`flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 ${
                        totalEnemiesKilled >= killsReq
                          ? 'border-emerald-400/55 bg-emerald-950/30'
                          : 'border-indigo-400/45 bg-slate-950/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[11px] font-bold text-indigo-200">
                          เงื่อนไขการต่อสู้ (คิลศัตรู)
                        </span>
                        <span
                          className={`font-mono text-[10.5px] font-black tabular-nums ${
                            totalEnemiesKilled >= killsReq ? 'text-emerald-300' : 'text-white'
                          }`}
                        >
                          คิลศัตรู: {totalEnemiesKilled.toLocaleString()} / {killsReq.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-white transition-all"
                          style={{ width: `${killsPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Primary Evolve CTA */}
                <button
                  type="button"
                  disabled={!canEvolveCurrent || evoFlashActive}
                  onClick={triggerEvolution}
                  className={`ui-spring-btn flex w-full items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 font-display text-sm font-black tracking-wide transition-all ${
                    canEvolveCurrent
                      ? isUiStage
                        ? 'border-white bg-gradient-to-r from-indigo-600 via-sky-400 to-slate-200 text-slate-950 shadow-[0_0_32px_rgba(186,230,253,0.7)] hover:brightness-110'
                        : 'border-amber-300 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 text-white shadow-[0_0_28px_rgba(251,191,36,0.55)] hover:brightness-110'
                      : 'cursor-not-allowed border-slate-700 bg-slate-900/85 text-slate-500'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {isUiStage
                      ? alreadyOwnsTarget
                        ? 'อีโวลูชั่นซ้ำ → รับชิ้นส่วน GOKU (UI) SECRET +20 ชิ้น'
                        : 'อีโวลูชั่นเป็น SECRET (GOKU UI)!'
                      : alreadyOwnsTarget
                        ? 'วิวัฒนาการซ้ำ → รับชิ้นส่วน โกคู (God) UR +20 ชิ้น'
                        : 'วิวัฒนาการเป็น โกคู (God) UR!'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== EVOLUTION DIAGONAL SPLIT-SCREEN ANIME CUT-IN ==================== */}
      {evoCutInPending && HEROES[evoCutInPending.heroId] && (
        <DiagonalCutInOverlay
          heroId={evoCutInPending.heroId}
          mode="evolution"
          onComplete={() => {
            const done = evoCutInPending;
            setEvoCutInPending(null);
            setEvoCelebration(done);
          }}
        />
      )}

      {/* ==================== EVOLUTION CELEBRATION OVERLAY ==================== */}
      {evoCelebration && HEROES[evoCelebration.heroId] && (() => {
        const evolved = HEROES[evoCelebration.heroId];
        const isSecretUi = evolved.id === 'GokuUI';
        return (
          <div
            className="fixed inset-0 z-[78] flex items-center justify-center bg-[#090410]/92 p-3 backdrop-blur-md"
            style={{
              backgroundImage: isSecretUi
                ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.34), rgba(56,189,248,0.28) 42%, rgba(79,70,229,0.24) 64%, rgba(6,8,18,0.96) 82%)'
                : 'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.34), rgba(225,29,72,0.28) 44%, rgba(6,6,14,0.95) 78%)',
            }}
            role="dialog"
            aria-modal="true"
          >
            <div
              className={`w-full max-w-sm rounded-2xl border-2 bg-gradient-to-b p-4 text-center ${
                isSecretUi
                  ? 'border-sky-200 from-[#1A2542] via-[#131932] to-slate-950 shadow-[0_0_58px_rgba(186,230,253,0.58),0_0_32px_rgba(56,189,248,0.55)]'
                  : 'border-amber-300 from-[#3A0C1E] via-[#1B0E26] to-slate-950 shadow-[0_0_56px_rgba(251,191,36,0.55),0_0_30px_rgba(244,63,94,0.65)]'
              }`}
            >
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-display text-xs font-extrabold ${
                  isSecretUi
                    ? 'border-sky-200/80 bg-sky-400/20 text-sky-100'
                    : 'border-amber-300/80 bg-amber-500/20 text-amber-200'
                }`}
              >
                <CheckCircle2 className={`h-3.5 w-3.5 ${isSecretUi ? 'text-sky-200' : 'text-amber-300'}`} />
                <span>
                  {isSecretUi ? 'ปลุกพลังอัตนิยม SECRET สำเร็จ!' : 'วิวัฒนาการระดับ UR สำเร็จ!'}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-center">
                <div
                  className={`flex h-28 w-28 items-center justify-center rounded-2xl border-2 bg-slate-950/85 ${
                    isSecretUi
                      ? 'border-sky-200 shadow-[0_0_30px_rgba(186,230,253,0.75)]'
                      : 'border-amber-300 shadow-[0_0_26px_rgba(244,63,94,0.7)]'
                  }`}
                >
                  <PixelHeroSprite
                    heroId={evolved.id}
                    size={98}
                    facing="right"
                    attacking
                    isUltimate
                  />
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-center gap-1.5">
                  <RarityBadge rarity={evolved.rarity} />
                  <h3
                    className={`bg-clip-text font-display text-lg font-black text-transparent ${
                      isSecretUi
                        ? 'bg-gradient-to-r from-white via-sky-200 to-indigo-200'
                        : 'bg-gradient-to-r from-amber-200 via-rose-200 to-yellow-100'
                    }`}
                  >
                    {evolved.nameThai}
                  </h3>
                </div>
                <div className={`text-[11px] font-semibold ${isSecretUi ? 'text-sky-200' : 'text-rose-200'}`}>
                  {evolved.titleThai} · ท่าไม้ตาย: {evolved.ultimateNameThai}
                </div>
                <div className="pt-1 font-mono text-xs font-bold text-emerald-300">
                  {evoCelebration.isDuplicate
                    ? `ได้รับชิ้นส่วน ${evolved.nameThai} +20 ชิ้น สำหรับอัปดาว!`
                    : isSecretUi
                      ? 'ปลดล็อกร่างอัตนิยมสมบูรณ์แบบ (SECRET) เข้าร่วมทีมแล้ว!'
                      : 'ปลดล็อกร่างเทพเจ้าซูเปอร์ไซย่า (UR) เข้าร่วมทีมแล้ว!'}
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <ChamferButton
                  variant="confirm"
                  shimmer
                  className="w-full"
                  innerClassName="w-full py-2 text-xs"
                  onClick={() => {
                    soundFX.playConfirmChime();
                    onSelectHeroId(evolved.id);
                    setEvoCelebration(null);
                    setShowEvoModal(false);
                  }}
                >
                  <span>ดูข้อมูล {evolved.nameThai}</span>
                </ChamferButton>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== TEAM SYNERGY CATALOG MODAL ==================== */}
      {showSynergyCatalog && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="บัพสายสัมพันธ์ทีมและเรโซแนนซ์ธาตุ"
        >
          <div className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-400/50 bg-[#080E1E] shadow-[0_0_40px_rgba(16,185,129,0.28)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-300" />
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#FFF2CC]">
                    บัพทีม &amp; เรโซแนนซ์ธาตุ (Team Synergy)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    บัพจะทำงานอัตโนมัติในสนามรบตามฮีโร่ที่ติดตั้งในทีม 5 ช่องของคุณ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playModalClose();
                  setShowSynergyCatalog(false);
                }}
                className="rounded-lg border border-white/15 bg-slate-900 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {/* Bond Synergies */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-extrabold text-amber-200">
                    1. สายสัมพันธ์คู่หู (Bond Synergies)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    เปิดใช้งาน {teamSynergy.activeBonds.length}/{TEAM_BOND_CATALOG.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TEAM_BOND_CATALOG.map((bond) => {
                    const isActive = teamSynergy.activeBonds.some((b) => b.id === bond.id);
                    return (
                      <div
                        key={bond.id}
                        className={`rounded-xl border p-2.5 transition-all ${
                          isActive
                            ? 'border-emerald-400/75 bg-emerald-950/35 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                            : 'border-white/10 bg-slate-950/65 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-xs font-extrabold"
                            style={{ color: bond.accentHex }}
                          >
                            {bond.nameThai}
                          </span>
                          {isActive ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-400/60 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                              <CheckCircle2 className="h-2.5 w-2.5" /> ACTIVE
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/10 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                              ยังไม่ครบ
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[10.5px] text-slate-300">{bond.subtitleThai}</div>
                        <div className="mt-1.5 inline-block rounded-lg border border-amber-400/30 bg-black/45 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                          {bond.bonusLabelThai}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Elemental Resonance */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-extrabold text-sky-200">
                    2. เรโซแนนซ์ธาตุเดียวกัน (Elemental Resonance · มีผลทั้งทีม)
                  </span>
                  {teamSynergy.dominantElement && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-300">
                      <ElementCrest element={teamSynergy.dominantElement} size={13} />
                      ธาตุหลักในทีม: {ELEMENT_INFO[teamSynergy.dominantElement].nameThai} (
                      {teamSynergy.dominantElementCount}/5)
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    {
                      tier: 3,
                      title: '3 ตัวธาตุเดียวกัน',
                      bonus: '+15% ATK · +15% HP',
                    },
                    {
                      tier: 4,
                      title: '4 ตัวธาตุเดียวกัน',
                      bonus: '+22% ATK · +22% HP',
                    },
                    {
                      tier: 5,
                      title: '5 ตัวธาตุล้วน (Mono)',
                      bonus: '+30% ATK · +30% HP · +15% CRIT',
                    },
                  ].map((item) => {
                    const active =
                      (item.tier === 3 && teamSynergy.dominantElementCount === 3) ||
                      (item.tier === 4 && teamSynergy.dominantElementCount === 4) ||
                      (item.tier === 5 && teamSynergy.dominantElementCount >= 5);
                    return (
                      <div
                        key={item.tier}
                        className={`rounded-xl border p-2.5 ${
                          active
                            ? 'border-sky-400/80 bg-sky-950/45 shadow-[0_0_16px_rgba(56,189,248,0.25)]'
                            : 'border-white/10 bg-slate-950/65 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-xs font-extrabold text-white">
                            {item.title}
                          </span>
                          {active && (
                            <span className="rounded-full bg-sky-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-200">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-mono text-[10px] font-bold text-amber-200">
                          {item.bonus}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
