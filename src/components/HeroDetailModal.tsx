import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Hammer,
  Lock,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { EquipmentSlotIcon, SkillIcon } from './RpgGameIcons';
import {
  ELEMENT_INFO,
  HEROES,
  RARITY_INFO,
  TRAITS,
  type PlayerProfile,
} from '../game/data';
import { PixelHeroSprite } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/sound';
import {
  ALL_EQUIPMENT_SET_IDS,
  EQUIPMENT_SETS,
  EQUIPMENT_SLOT_META,
  EconomyManager,
  EquipmentManager,
  HERO_CHARACTER_DATA,
  MAX_EQUIPMENT_LEVEL,
  MAX_SKILL_LEVEL,
  RPG_CLASS_META,
  StatCalculator,
  formatEquipmentStatRoll,
  getSkillEffectiveHealRatio,
  getSkillEffectiveMultiplier,
  normalizeHeroSkillLevels,
  type EquipmentData,
  type EquipmentRarity,
  type EquipmentSlot,
  type HeroSkillSlotKey,
  type SkillDefinition,
} from '../game/rpg';
import {
  getElementLabel,
  getEquipmentSetLabel,
  getEquipmentSlotLabel,
  getHeroDisplayName,
  getHeroLore,
  getPassiveDisplayDesc,
  getPassiveDisplayName,
  getRoleLabel,
  getSkillDisplayDesc,
  getSkillDisplayName,
  useLanguage,
} from '../i18n';

export interface HeroDetailModalProps {
  profile: PlayerProfile;
  heroId: string;
  onClose: () => void;
  onUpgradeHeroSkill: (heroId: string, skillSlot: HeroSkillSlotKey) => void;
  onEquipRpgEquipment: (itemId: string, heroId: string) => void;
  onUnequipRpgEquipment: (itemId: string) => void;
  onUpgradeRpgEquipment: (itemId: string) => void;
  onForgeRpgEquipment: (slot: EquipmentSlot) => void;
}

const EQUIP_RARITY_BORDER: Record<EquipmentRarity, string> = {
  R: 'border-slate-500/60 bg-slate-900/80 text-slate-200',
  SR: 'border-sky-400/65 bg-sky-950/45 text-sky-200',
  SSR: 'border-amber-400/75 bg-amber-950/40 text-amber-200',
  UR: 'border-fuchsia-400/80 bg-fuchsia-950/45 text-fuchsia-200',
};

const EQUIP_RARITY_LABEL: Record<EquipmentRarity, string> = {
  R: 'text-slate-300',
  SR: 'text-sky-300',
  SSR: 'text-amber-300',
  UR: 'text-fuchsia-300',
};

function formatCompactInt(n: number): string {
  return Math.round(n).toLocaleString();
}

function formatPct(n: number): string {
  return `${(n * 100).toFixed(1).replace(/\.0$/, '')}%`;
}

export const HeroDetailModal: React.FC<HeroDetailModalProps> = ({
  profile,
  heroId,
  onClose,
  onUpgradeHeroSkill,
  onEquipRpgEquipment,
  onUnequipRpgEquipment,
  onUpgradeRpgEquipment,
  onForgeRpgEquipment,
}) => {
  const { lang, L } = useLanguage();
  const [selectedSlot, setSelectedSlot] = useState<EquipmentSlot | null>(null);

  const heroDef = HEROES[heroId];
  const owned = profile.ownedHeroes[heroId];
  const charData = HERO_CHARACTER_DATA[heroId];

  const breakdown = useMemo(() => {
    if (!owned) return null;
    return StatCalculator.calculateHeroStatBreakdown(
      owned,
      profile.gearInventory,
      profile.rpgEquipmentInventory
    );
  }, [owned, profile.gearInventory, profile.rpgEquipmentInventory]);

  const rpgInventory = profile.rpgEquipmentInventory ?? [];

  const slotCandidates = useMemo(() => {
    if (!selectedSlot) return [];
    const rarityRank: Record<EquipmentRarity, number> = { UR: 4, SSR: 3, SR: 2, R: 1 };
    return rpgInventory
      .filter((item) => item.slot === selectedSlot)
      .sort((a, b) => {
        const aSelf = a.equippedHeroId === heroId ? 1 : 0;
        const bSelf = b.equippedHeroId === heroId ? 1 : 0;
        if (aSelf !== bSelf) return bSelf - aSelf;
        if (rarityRank[a.rarity] !== rarityRank[b.rarity]) {
          return rarityRank[b.rarity] - rarityRank[a.rarity];
        }
        return b.level - a.level;
      });
  }, [rpgInventory, selectedSlot, heroId]);

  if (!heroDef || !owned || !charData || !breakdown) return null;

  const skillLevels = normalizeHeroSkillLevels(owned.skillLevels);
  const elInfo = ELEMENT_INFO[heroDef.element];
  const rarityInfo = RARITY_INFO[heroDef.rarity];
  const classMeta = RPG_CLASS_META[charData.rpgClass];
  const activeTrait = owned.traitId ? TRAITS[owned.traitId] : null;
  const equippedInSelectedSlot: EquipmentData | null = selectedSlot
    ? breakdown.equippedSlots[selectedSlot]
    : null;

  const statRows: {
    label: string;
    finalText: string;
    baseText: string;
    deltaText: string | null;
  }[] = [
    {
      label: 'HP',
      finalText: formatCompactInt(breakdown.final.hp),
      baseText: formatCompactInt(breakdown.base.hp),
      deltaText:
        breakdown.equipmentDelta.hp > 0 ? `+${formatCompactInt(breakdown.equipmentDelta.hp)}` : null,
    },
    {
      label: 'ATK',
      finalText: formatCompactInt(breakdown.final.atk),
      baseText: formatCompactInt(breakdown.base.atk),
      deltaText:
        breakdown.equipmentDelta.atk > 0
          ? `+${formatCompactInt(breakdown.equipmentDelta.atk)}`
          : null,
    },
    {
      label: 'DEF',
      finalText: formatCompactInt(breakdown.final.def),
      baseText: formatCompactInt(breakdown.base.def),
      deltaText:
        breakdown.equipmentDelta.def > 0
          ? `+${formatCompactInt(breakdown.equipmentDelta.def)}`
          : null,
    },
    {
      label: 'SPD',
      finalText: formatCompactInt(breakdown.final.spd),
      baseText: formatCompactInt(breakdown.base.spd),
      deltaText:
        breakdown.equipmentDelta.spd > 0
          ? `+${formatCompactInt(breakdown.equipmentDelta.spd)}`
          : null,
    },
    {
      label: 'CRIT%',
      finalText: formatPct(breakdown.final.critRate),
      baseText: formatPct(breakdown.base.critRate),
      deltaText:
        breakdown.equipmentDelta.critRate > 0.0005
          ? `+${formatPct(breakdown.equipmentDelta.critRate)}`
          : null,
    },
    {
      label: 'CRIT DMG',
      finalText: formatPct(breakdown.final.critDamage),
      baseText: formatPct(breakdown.base.critDamage),
      deltaText:
        breakdown.equipmentDelta.critDamage > 0.0005
          ? `+${formatPct(breakdown.equipmentDelta.critDamage)}`
          : null,
    },
    {
      label: 'ULT DMG',
      finalText: `+${formatPct(breakdown.final.ultDmgBonus)}`,
      baseText: `+${formatPct(breakdown.base.ultDmgBonus)}`,
      deltaText:
        breakdown.equipmentDelta.ultDmgBonus > 0.0005
          ? `+${formatPct(breakdown.equipmentDelta.ultDmgBonus)}`
          : null,
    },
  ];

  const activeSkillCards: {
    slotKey: HeroSkillSlotKey;
    tag: string;
    accentClass: string;
    skill: SkillDefinition;
    metaLine: string;
  }[] = [
    {
      slotKey: 'basic',
      tag: 'BASIC',
      accentClass: 'text-slate-200 border-white/15 bg-slate-900/70',
      skill: charData.skills.basicAttack,
      metaLine: L(
        `พลังงาน +${charData.skills.basicAttack.energyGain ?? 20}`,
        `Energy +${charData.skills.basicAttack.energyGain ?? 20}`
      ),
    },
    {
      slotKey: 'active1',
      tag: 'SKILL 1',
      accentClass: 'text-cyan-200 border-cyan-400/35 bg-cyan-950/25',
      skill: charData.skills.activeSkill1,
      metaLine: L(
        `คูลดาวน์ ${charData.skills.activeSkill1.cooldown ?? 3} เทิร์น · พลังงาน +${charData.skills.activeSkill1.energyGain ?? 25}`,
        `CD ${charData.skills.activeSkill1.cooldown ?? 3}T · Energy +${charData.skills.activeSkill1.energyGain ?? 25}`
      ),
    },
    {
      slotKey: 'active2',
      tag: 'SKILL 2',
      accentClass: 'text-violet-200 border-violet-400/35 bg-violet-950/25',
      skill: charData.skills.activeSkill2,
      metaLine: L(
        `คูลดาวน์ ${charData.skills.activeSkill2.cooldown ?? 3} เทิร์น · พลังงาน +${charData.skills.activeSkill2.energyGain ?? 28}`,
        `CD ${charData.skills.activeSkill2.cooldown ?? 3}T · Energy +${charData.skills.activeSkill2.energyGain ?? 28}`
      ),
    },
    {
      slotKey: 'ultimate',
      tag: 'ULTIMATE',
      accentClass: 'text-amber-200 border-amber-400/45 bg-amber-950/25',
      skill: charData.skills.ultimate,
      metaLine: L(
        `พลังงาน ${charData.skills.ultimate.energyCost ?? 100}`,
        `Energy ${charData.skills.ultimate.energyCost ?? 100}`
      ),
    },
  ];

  const skillMatBalance = EconomyManager.getBalance(profile, 'skillMaterials');
  const equipMatBalance = EconomyManager.getBalance(profile, 'equipmentMaterials');
  const forgeCost = EconomyManager.getEquipmentForgeCost();

  const passiveLevel = skillLevels.passive;
  const passiveUpgradeCost = EconomyManager.getSkillUpgradeCost(passiveLevel);
  const canUpgradePassive =
    passiveLevel < MAX_SKILL_LEVEL &&
    profile.gold >= passiveUpgradeCost.gold &&
    skillMatBalance >= passiveUpgradeCost.skillMaterials;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`รายละเอียดฮีโร่ ${heroDef.nameThai}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-amber-300/30 bg-[#0B1020] text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Showcase Header */}
        <div
          className="relative flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3"
          style={{
            background: `linear-gradient(120deg, ${elInfo.colorHex}24 0%, #0E1529 55%, #0B1020 100%)`,
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-slate-950/80"
              style={{ borderColor: `${elInfo.colorHex}80` }}
            >
              <PixelHeroSprite
                heroId={heroDef.id}
                size={heroDef.heroInfoPortraitUrl ? 64 : 54}
                frameCol={SPRITE_COL.IDLE}
                facing="right"
                portraitSlot="heroInfo"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-base font-black text-white sm:text-lg">
                  {getHeroDisplayName(heroDef, lang)}
                </h2>
                <span className="shrink-0 font-mono text-xs font-black text-amber-300 tabular-nums">
                  Lv.{owned.level}/{owned.levelCap}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-300">
                <span style={{ color: rarityInfo.colorHex }}>{heroDef.rarity}</span>
                {' · '}
                <span style={{ color: elInfo.colorHex }}>{getElementLabel(charData.element, lang)}</span>
                {' · '}
                <span style={{ color: classMeta.colorHex }}>
                  {getRoleLabel(heroDef.role, lang)}
                </span>
                {' · '}
                <span className="text-slate-400">{getRoleLabel(charData.role, lang)}</span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-xs tabular-nums">
                <span className="font-black text-amber-200">
                  CP {formatCompactInt(breakdown.final.combatPower)}
                </span>
                <span className="text-[11px] text-slate-300">
                  {L('ทอง', 'Gold')} {formatCompactInt(profile.gold)} · {L('ตำราสกิล', 'Tomes')} {formatCompactInt(skillMatBalance)} · {L('แร่อุปกรณ์', 'Ores')} {formatCompactInt(equipMatBalance)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label={L('ปิดหน้าต่างรายละเอียดฮีโร่', 'Close Hero Details')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900/85 text-slate-300 transition hover:border-amber-300/60 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Vertical Mobile-First Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          {/* Dedicated HeroInfo Portrait Showcase + Lore Quote (No Splash Art) */}
          {(() => {
            const lore = getHeroLore(heroDef, lang);
            return (
              <div className="relative overflow-hidden rounded-2xl border border-purple-400/35 bg-slate-950 shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
                {heroDef.heroInfoPortraitUrl ? (
                  <img
                    src={heroDef.heroInfoPortraitUrl}
                    alt={getHeroDisplayName(heroDef, lang)}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="block h-56 w-full object-cover object-top select-none sm:h-68"
                    style={{ objectPosition: heroDef.heroInfoObjectPosition ?? '50% 12%' }}
                  />
                ) : (
                  <div
                    className="flex h-44 w-full items-center justify-center sm:h-52"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${elInfo.colorHex}2e 0%, #090e1f 70%)`,
                    }}
                  >
                    <PixelHeroSprite
                      heroId={heroDef.id}
                      size={128}
                      facing="right"
                      animated
                    />
                  </div>
                )}
                {lore && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent"
                    />
                    <div className="relative z-10 px-3.5 py-2.5 text-xs italic leading-relaxed text-purple-100 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
                      &ldquo;{lore}&rdquo;
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* SECTION 1: Full Stats Breakdown (Base + Equipment Bonus) */}
          <section className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-amber-200 uppercase">
                <Swords className="h-3.5 w-3.5" />
                <span>{L('ค่าพลังรวม (Base + Equipment)', 'Total Stats (Base + Gear)')}</span>
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                {L('คำนวณสดเข้าสู่สนามรบ', 'Live Combat Values')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {statRows.map((row) => (
                <div
                  key={row.label}
                  className="rounded-lg border border-white/8 bg-slate-900/75 px-2.5 py-1.5"
                >
                  <div className="text-[10px] font-bold text-slate-400">{row.label}</div>
                  <div className="font-mono text-sm font-black text-white tabular-nums">
                    {row.finalText}
                  </div>
                  <div className="font-mono text-[9.5px] text-slate-400 tabular-nums">
                    {row.baseText}
                    {row.deltaText && (
                      <span className="ml-1 font-bold text-emerald-300">({row.deltaText})</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Active 4-Piece Set Bonus Indicators */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2 text-[11px]">
              {ALL_EQUIPMENT_SET_IDS.map((setId) => {
                const count = breakdown.setPieceCounts[setId] ?? 0;
                const active = count >= 4;
                const meta = EQUIPMENT_SETS[setId];
                if (count === 0) return null;
                return (
                  <div
                    key={setId}
                    className={`flex items-center gap-1.5 font-semibold ${
                      active ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-xs"
                      style={{ backgroundColor: meta.accentHex }}
                    />
                    <span>
                      {meta.nameThai} ({count}/4)
                    </span>
                    <span className="font-mono text-[10px]">
                      {active ? `✓ ${meta.bonusLabelThai}` : meta.bonusLabelThai}
                    </span>
                  </div>
                );
              })}
              {ALL_EQUIPMENT_SET_IDS.every((id) => (breakdown.setPieceCounts[id] ?? 0) === 0) && (
                <span className="text-[11px] text-slate-500">
                  สวมใส่อุปกรณ์เซ็ตเดียวกันครบ 4 ชิ้นเพื่อเปิดใช้งานโบนัสเซ็ต (Storm · Swift · Vanguard · Fury)
                </span>
              )}
            </div>
          </section>

          {/* SECTION 2: 6 Interactive Equipment Slots Framing Hero Sprite (3 Left + Hero + 3 Right) */}
          <section className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-sky-200 uppercase">
                <Shield className="h-3.5 w-3.5" />
                <span>{L('อุปกรณ์ 6 ช่อง (6-Slot Equipment)', '6-Slot Equipment')}</span>
              </h3>
              <span className="text-[10px] text-slate-400">
                {L('แตะช่องเพื่อสวมใส่ / ตีบวก / ตีเหล็ก', 'Tap a slot to equip / enhance / forge')}
              </span>
            </div>

            {(() => {
              const leftSlots: EquipmentSlot[] = ['Weapon', 'Helmet', 'Armor'];
              const rightSlots: EquipmentSlot[] = ['Boots', 'Accessory1', 'Accessory2'];
              const renderSlotTile = (slot: EquipmentSlot) => {
                const item = breakdown.equippedSlots[slot];
                const isSelected = selectedSlot === slot;
                const setMeta = item ? EQUIPMENT_SETS[item.setId] : null;
                const scaledMain = item ? EquipmentManager.getScaledMainStat(item) : null;

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedSlot(isSelected ? null : slot);
                    }}
                    style={
                      item && setMeta
                        ? { boxShadow: `0 0 12px ${setMeta.accentHex}28` }
                        : undefined
                    }
                    className={`relative flex min-h-[72px] w-full items-center gap-2 rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-amber-300 bg-amber-500/18 ring-1 ring-amber-300/75'
                        : item
                          ? EQUIP_RARITY_BORDER[item.rarity]
                          : 'border-dashed border-white/20 bg-slate-900/55 text-slate-400 hover:border-white/40'
                    }`}
                  >
                    {/* Slot Icon / Silhouette Box */}
                    <div
                      className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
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
                        size={26}
                      />
                      {item && (
                        <span
                          title={L('สวมใส่อยู่', 'Equipped')}
                          className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-emerald-300/70 bg-emerald-950 text-emerald-300"
                        >
                          <Lock className="h-2 w-2" />
                        </span>
                      )}
                    </div>

                    {/* Slot Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[9px] font-black tracking-wide uppercase opacity-80">
                          {getEquipmentSlotLabel(slot, lang)}
                        </span>
                        {item && (
                          <span className="shrink-0 font-mono text-[10px] font-black text-amber-300 tabular-nums">
                            +{item.level}
                          </span>
                        )}
                      </div>

                      {item && scaledMain ? (
                        <>
                          <div className="truncate text-[10.5px] font-extrabold text-white">
                            {lang === 'en' ? item.name : item.nameThai}
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-mono text-[9.5px] font-bold text-emerald-300 tabular-nums">
                              {formatEquipmentStatRoll(scaledMain)}
                            </span>
                            <span
                              className="shrink-0 text-[8.5px] font-bold"
                              style={{ color: setMeta?.accentHex ?? '#94A3B8' }}
                            >
                              {getEquipmentSetLabel(item.setId, lang)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="mt-1 text-[10px] font-semibold text-slate-500">
                          {L('+ เลือกสวมใส่', '+ Equip')}
                        </div>
                      )}
                    </div>
                  </button>
                );
              };

              return (
                <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_118px_1fr]">
                  {/* Left 3 Slots */}
                  <div className="space-y-2">{leftSlots.map(renderSlotTile)}</div>

                  {/* Center Hero Showcase Frame */}
                  <div
                    className="col-span-2 -order-1 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-slate-900/75 to-slate-950/90 py-3 sm:col-span-1 sm:order-none sm:h-full"
                    style={{
                      boxShadow: `inset 0 0 28px ${elInfo.colorHex}1F`,
                    }}
                  >
                    <PixelHeroSprite
                      heroId={heroDef.id}
                      size={84}
                      frameCol={SPRITE_COL.IDLE}
                      facing="right"
                      animated
                    />
                    <div className="mt-1 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                      CP {formatCompactInt(breakdown.final.combatPower)}
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-400">
                      สวมใส่ {Object.values(breakdown.equippedSlots).filter(Boolean).length}/6 ช่อง
                    </div>
                  </div>

                  {/* Right 3 Slots */}
                  <div className="space-y-2">{rightSlots.map(renderSlotTile)}</div>
                </div>
              );
            })()}

            {/* Active 4-Piece Set Bonus Summary Directly Beneath 6 Slots */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/65 px-2.5 py-1.5 text-[10.5px]">
              {breakdown.activeSetIds.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {breakdown.activeSetIds.map((setId) => {
                    const meta = EQUIPMENT_SETS[setId];
                    return (
                      <span
                        key={setId}
                        className="inline-flex items-center gap-1 rounded border border-emerald-400/55 bg-emerald-950/40 px-2 py-0.5 font-bold text-emerald-200"
                      >
                        <span
                          className="h-2 w-2 rounded-xs"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                        โบนัสเซ็ต 4/4 {meta.nameThai}: {meta.bonusLabelThai}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <span className="text-slate-400">
                  โบนัสเซ็ต (4 ชิ้น): สวมเซ็ตเดียวกัน 4 ชิ้นเพื่อปลดล็อกโบนัสพิเศษ
                </span>
              )}
            </div>

            {/* Inline Equipment Slot Picker & Enhance / Forge Drawer */}
            {selectedSlot && (
              <div className="mt-3 rounded-xl border border-amber-300/35 bg-[#10182E] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-amber-200">
                    ช่อง: {EQUIPMENT_SLOT_META[selectedSlot].labelThai} ({EQUIPMENT_SLOT_META[selectedSlot].labelEn})
                  </div>
                  <button
                    type="button"
                    disabled={
                      profile.gold < forgeCost.gold || equipMatBalance < forgeCost.equipmentMaterials
                    }
                    onClick={() => {
                      soundFX.playUiClick();
                      onForgeRpgEquipment(selectedSlot);
                    }}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                      profile.gold >= forgeCost.gold &&
                      equipMatBalance >= forgeCost.equipmentMaterials
                        ? 'border-amber-300/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                        : 'cursor-not-allowed border-white/10 bg-slate-900/60 text-slate-500'
                    }`}
                  >
                    <Hammer className="h-3.5 w-3.5" />
                    <span>
                      ตีเหล็กสุ่ม ({forgeCost.gold.toLocaleString()}G · {forgeCost.equipmentMaterials}แร่)
                    </span>
                  </button>
                </div>

                {/* Currently Equipped Piece Controls */}
                {equippedInSelectedSlot && (
                  <div className="mb-2.5 rounded-lg border border-emerald-400/40 bg-emerald-950/25 p-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-black text-white">
                          <span className={EQUIP_RARITY_LABEL[equippedInSelectedSlot.rarity]}>
                            [{equippedInSelectedSlot.rarity}]
                          </span>
                          <span className="truncate">{equippedInSelectedSlot.nameThai}</span>
                          <span className="font-mono text-amber-300">
                            +{equippedInSelectedSlot.level}/{MAX_EQUIPMENT_LEVEL}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] font-bold text-emerald-300">
                          หลัก: {formatEquipmentStatRoll(EquipmentManager.getScaledMainStat(equippedInSelectedSlot))}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-slate-300">
                          {equippedInSelectedSlot.substats.map((sub, idx) => (
                            <span key={`${equippedInSelectedSlot.id}-sub-${idx}`}>
                              {formatEquipmentStatRoll(sub)}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {equippedInSelectedSlot.level < MAX_EQUIPMENT_LEVEL && (() => {
                          const upgCost = EconomyManager.getEquipmentUpgradeCost(equippedInSelectedSlot);
                          const canUpgradeGear =
                            profile.gold >= upgCost.gold &&
                            equipMatBalance >= upgCost.equipmentMaterials;
                          return (
                            <button
                              type="button"
                              disabled={!canUpgradeGear}
                              onClick={() => {
                                soundFX.playUpgrade();
                                onUpgradeRpgEquipment(equippedInSelectedSlot.id);
                              }}
                              className={`min-h-[38px] rounded-lg border px-2.5 py-1 font-mono text-[11px] font-extrabold transition ${
                                canUpgradeGear
                                  ? 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35'
                                  : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                              }`}
                            >
                              ตีบวก +1 ({upgCost.gold.toLocaleString()}G · {upgCost.equipmentMaterials}แร่)
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            onUnequipRpgEquipment(equippedInSelectedSlot.id);
                          }}
                          className="min-h-[38px] rounded-lg border border-rose-400/50 bg-rose-950/50 px-2.5 py-1 text-[11px] font-extrabold text-rose-200 hover:bg-rose-900/60"
                        >
                          ถอดออก
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Inventory Items Matching Selected Slot */}
                <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {slotCandidates.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400">
                      ยังไม่มีอุปกรณ์ในช่องนี้ — กด &ldquo;ตีเหล็กสุ่ม&rdquo; เพื่อสร้างชิ้นใหม่ได้เลย
                    </div>
                  ) : (
                    slotCandidates.map((item) => {
                      const isEquippedHere = item.equippedHeroId === heroId;
                      const otherOwner =
                        item.equippedHeroId && !isEquippedHere
                          ? HEROES[item.equippedHeroId]?.nameThai ?? item.equippedHeroId
                          : null;
                      const setMeta = EQUIPMENT_SETS[item.setId];
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${
                            isEquippedHere
                              ? 'border-emerald-400/55 bg-emerald-950/20'
                              : 'border-white/10 bg-slate-950/75'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-white">
                              <span className={`font-mono text-[10px] font-black ${EQUIP_RARITY_LABEL[item.rarity]}`}>
                                {item.rarity}
                              </span>
                              <span className="truncate">{item.nameThai}</span>
                              <span className="font-mono text-[10px] text-amber-300">
                                +{item.level}
                              </span>
                              <span
                                className="truncate text-[10px] font-semibold"
                                style={{ color: setMeta.accentHex }}
                              >
                                · {setMeta.nameThai}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] text-slate-300 tabular-nums">
                              <span className="font-bold text-emerald-300">
                                {formatEquipmentStatRoll(EquipmentManager.getScaledMainStat(item))}
                              </span>
                              {item.substats.slice(0, 3).map((sub, i) => (
                                <span key={`${item.id}-s-${i}`} className="text-slate-400">
                                  {formatEquipmentStatRoll(sub)}
                                </span>
                              ))}
                            </div>
                            {otherOwner && (
                              <div className="mt-0.5 text-[10px] text-amber-300">
                                สวมใส่โดย: {otherOwner}
                              </div>
                            )}
                          </div>

                          {!isEquippedHere && (
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playConfirmChime();
                                onEquipRpgEquipment(item.id, heroId);
                              }}
                              className="min-h-[38px] shrink-0 rounded-lg border border-sky-400/70 bg-sky-500/20 px-3 py-1 text-[11px] font-extrabold text-sky-100 hover:bg-sky-500/35"
                            >
                              {otherOwner ? 'สลับใส่' : 'สวมใส่'}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </section>

          {/* SECTION 3: 5-Slot Skill Kit with Skill Level-Up */}
          <section className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-amber-200 uppercase">
                <Zap className="h-3.5 w-3.5" />
                <span>{L('ชุดสกิล 5 ช่อง (5-Slot Skill Kit)', '5-Slot Skill Kit')}</span>
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                {L(`+8% ตัวคูณ / เลเวล (สูงสุด Lv.${MAX_SKILL_LEVEL})`, `+8% Mult / Lv (Max Lv.${MAX_SKILL_LEVEL})`)}
              </span>
            </div>

            <div className="space-y-2">
              {activeSkillCards.map(({ slotKey, tag, accentClass, skill, metaLine }) => {
                const lv = skillLevels[slotKey];
                const isMax = lv >= MAX_SKILL_LEVEL;
                const cost = EconomyManager.getSkillUpgradeCost(lv);
                const canAfford =
                  !isMax &&
                  profile.gold >= cost.gold &&
                  skillMatBalance >= cost.skillMaterials;
                const effMult = getSkillEffectiveMultiplier(skill.multiplier, lv);
                const effHeal = skill.healRatio
                  ? getSkillEffectiveHealRatio(skill.healRatio, lv)
                  : null;

                return (
                  <div
                    key={slotKey}
                    className={`rounded-xl border p-2.5 ${accentClass}`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <SkillIcon
                        element={heroDef.element}
                        rpgClass={charData.rpgClass}
                        slot={slotKey}
                        skill={skill}
                        size={42}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[9.5px] font-black tracking-wider uppercase opacity-80">
                            {tag}
                          </span>
                          <span className="text-xs font-black text-white">
                            {getSkillDisplayName(skill, lang)}
                          </span>
                          <span className="font-mono text-[10.5px] font-black text-amber-300 tabular-nums">
                            Lv.{lv}/{MAX_SKILL_LEVEL}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                          {metaLine} · {L('ตัวคูณ', 'Mult')} {Math.round(effMult * 100)}% {skill.scalingStat}
                          {effHeal ? ` · ${L('ฮีล', 'Heal')} ${Math.round(effHeal * 100)}%` : ''}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                          {getSkillDisplayDesc(skill, lang)}
                        </p>
                        {skill.synergyCondition && (
                          <div className="mt-1 text-[10px] font-bold text-amber-300">
                            {L('คอมโบซินเนอร์จี:', 'Synergy:')}{' '}
                            {lang === 'en'
                              ? (skill.synergyCondition.labelEn ?? skill.synergyCondition.labelThai)
                              : skill.synergyCondition.labelThai}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          soundFX.playUpgrade();
                          onUpgradeHeroSkill(heroId, slotKey);
                        }}
                        className={`flex min-h-[42px] shrink-0 flex-col items-center justify-center rounded-lg border px-2.5 py-1 text-center transition ${
                          isMax
                            ? 'cursor-default border-emerald-400/40 bg-emerald-950/35 text-emerald-300'
                            : canAfford
                              ? 'border-amber-300/75 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35'
                              : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-black">
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          <span>{isMax ? 'MAX' : L('อัปสกิล', 'Upgrade')}</span>
                        </span>
                        {!isMax && (
                          <span className="font-mono text-[9px] tabular-nums opacity-90">
                            {cost.gold.toLocaleString()}G
                            {cost.skillMaterials > 0 ? ` · ${cost.skillMaterials}${L('ตำรา', 'T')}` : ''}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Slot 5: Passive Skill & Hero Trait */}
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/20 p-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <SkillIcon
                    element={heroDef.element}
                    rpgClass={charData.rpgClass}
                    slot="passive"
                    skill={charData.skills.passive}
                    size={42}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[9.5px] font-black tracking-wider text-emerald-300 uppercase">
                        PASSIVE
                      </span>
                      <span className="text-xs font-black text-white">
                        {getPassiveDisplayName(charData.skills.passive, lang)}
                      </span>
                      <span className="font-mono text-[10.5px] font-black text-amber-300 tabular-nums">
                        Lv.{passiveLevel}/{MAX_SKILL_LEVEL}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-emerald-200/80">
                      {L('เงื่อนไข:', 'Trigger:')} {charData.skills.passive.trigger}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                      {getPassiveDisplayDesc(charData.skills.passive, lang)}
                    </p>
                    {activeTrait && (
                      <div className="mt-1.5 flex items-center gap-1.5 border-t border-white/10 pt-1.5 text-[10.5px] text-amber-200">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        <span>
                          {L('นิสัยติดตัว:', 'Trait:')}{' '}
                          <strong>{lang === 'en' ? activeTrait.nameEng : activeTrait.nameThai}</strong>
                          {lang === 'th' ? ` — ${activeTrait.descThai}` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canUpgradePassive}
                    onClick={() => {
                      soundFX.playUpgrade();
                      onUpgradeHeroSkill(heroId, 'passive');
                    }}
                    className={`flex min-h-[42px] shrink-0 flex-col items-center justify-center rounded-lg border px-2.5 py-1 text-center transition ${
                      passiveLevel >= MAX_SKILL_LEVEL
                        ? 'cursor-default border-emerald-400/40 bg-emerald-950/35 text-emerald-300'
                        : canUpgradePassive
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/35'
                          : 'cursor-not-allowed border-white/10 bg-slate-900/70 text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-black">
                      <ArrowUpCircle className="h-3.5 w-3.5" />
                      <span>{passiveLevel >= MAX_SKILL_LEVEL ? 'MAX' : L('อัปสกิล', 'Upgrade')}</span>
                    </span>
                    {passiveLevel < MAX_SKILL_LEVEL && (
                      <span className="font-mono text-[9px] tabular-nums opacity-90">
                        {passiveUpgradeCost.gold.toLocaleString()}G
                        {passiveUpgradeCost.skillMaterials > 0
                          ? ` · ${passiveUpgradeCost.skillMaterials}${L('ตำรา', 'T')}`
                          : ''}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
