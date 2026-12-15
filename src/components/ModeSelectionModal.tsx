import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  Swords,
  Zap,
} from 'lucide-react';
import {
  ELEMENTAL_RAID_BOSSES,
  ELEMENT_INFO,
  RAID_WAVE_TIERS,
  getRaidBossScaledStats,
  getRaidBossWaveLoot,
  type ElementType,
  type GameMode,
  type PlayerProfile,
} from '../game/data';
import { BossIdlePreview } from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  ChamferButton,
  CurrencyKitIcon,
  GlowingElementOrb,
  ItemKitIcon,
  ModeKitArtwork,
  StarFlare,
} from './ModernUiKit';

const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

interface ModeSelectionModalProps {
  profile: PlayerProfile;
  currentMode: GameMode;
  currentRaidElement: ElementType;
  currentRaidWave: number;
  totalSquadCP: number;
  onSwitchMode: (mode: Exclude<GameMode, 'ElementalRaid'>) => void;
  onStartElementalRaid: (element: ElementType, wave: number) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const ModeSelectionModal: React.FC<ModeSelectionModalProps> = ({
  profile,
  currentMode,
  currentRaidElement,
  currentRaidWave,
  totalSquadCP,
  onSwitchMode,
  onStartElementalRaid,
  onResetSave,
  onClose,
}) => {
  const [view, setView] = useState<'overview' | 'raid-select'>(
    currentMode === 'ElementalRaid' ? 'raid-select' : 'overview'
  );
  const [selectedRaidWave, setSelectedRaidWave] = useState<number>(Math.max(1, currentRaidWave));
  const [confirmReset, setConfirmReset] = useState(false);

  const selectedEnrageTier = Math.floor(selectedRaidWave / 5);

  return (
    <div className="space-y-3">
      {/* ==================== VIEW 1: COMPACT MULTI-COLUMN MODE SELECT ==================== */}
      {view === 'overview' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-[#FFF2CC] sm:text-base">
                เลือกสมรภูมิการผจญภัย
              </h3>
              <p className="text-[11px] text-slate-400">
                เลือกโหมดเพื่อฟาร์มเพชร หินธาตุปลดลิมิต และอุปกรณ์ระดับตำนาน
              </p>
            </div>
            <div className="font-mono text-[11px] text-[#E6C786] tabular-nums">
              พลังรบทีม {totalSquadCP.toLocaleString()} CP
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* CARD 1: INFINITE / ENDLESS MODE (Vibrant Meadow + Wave Leaderboard) */}
            <button
              type="button"
              style={{ '--stagger-i': 0 } as React.CSSProperties}
              onClick={() => {
                soundFX.playConfirmChime();
                onSwitchMode('Endless');
                onClose();
              }}
              className={`ui-card-stagger ui-spring-btn group relative overflow-hidden rounded-xl border text-left transition-colors ${
                currentMode === 'Endless'
                  ? 'border-sky-300 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                  : 'border-[#E6C786]/35 hover:border-sky-300/80'
              }`}
            >
              <div className="relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden bg-[#101A2C] p-2.5 sm:min-h-[164px]">
                <img
                  src="/assets/backgrounds/bg_infinite_meadow.jpg"
                  alt="โหมดอินฟินิต"
                  referrerPolicy="no-referrer"
                  className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08101E]/95 via-[#08101E]/55 to-[#08101E]/35" />

                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-sky-200 drop-shadow tabular-nums">
                    <Zap className="h-3 w-3 text-sky-300" />
                    สถิติสูงสุด W.{profile.highestWave}
                  </span>
                  {currentMode === 'Endless' && (
                    <span className="rounded bg-emerald-500/30 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                      กำลังเล่น
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-2 space-y-1.5">
                  <div>
                    <div className="font-mono text-[9px] font-bold tracking-wider text-sky-300">
                      INFINITE MODE · LEADERBOARD
                    </div>
                    <h4 className="truncate font-display text-sm font-bold text-white drop-shadow sm:text-base">
                      โหมดอินฟินิต
                    </h4>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-200">
                      ทุ่งคริสตัลสดใส ไต่ Wave ท้าสถิติโลกบนลีดเดอร์บอร์ด พร้อมบอสธาตุทุก 5 เวฟ
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-sky-300/50 bg-[#0B1526]/85 px-2.5 py-1 font-display text-[11px] font-bold text-sky-100">
                    <span className="truncate">เข้าสู่โหมดอินฟินิต</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  </div>
                </div>
              </div>
            </button>

            {/* CARD 2: INFINITE TOWER / หอคอยไร้สิ้นสุด (Original Dark Moonlit Castle · Exclusive Gear Drops) */}
            <button
              type="button"
              style={{ '--stagger-i': 1 } as React.CSSProperties}
              onClick={() => {
                soundFX.playConfirmChime();
                onSwitchMode('InfiniteTower');
                onClose();
              }}
              className={`ui-card-stagger ui-spring-btn group relative overflow-hidden rounded-xl border text-left transition-colors ${
                currentMode === 'InfiniteTower'
                  ? 'border-purple-400 shadow-[0_0_16px_rgba(168,85,247,0.36)]'
                  : 'border-[#E6C786]/35 hover:border-purple-400/80'
              }`}
            >
              <div className="relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden bg-[#101325] p-2.5 sm:min-h-[164px]">
                <img
                  src="/assets/backgrounds/bg_infinite_tower.jpg"
                  alt="หอคอยไร้สิ้นสุด"
                  referrerPolicy="no-referrer"
                  className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B18]/95 via-[#080B18]/55 to-[#080B18]/35" />
                <StarFlare size={12} className="absolute top-2 right-2 z-10" delayMs={450} />

                <div className="relative z-10 flex items-center justify-between gap-1 pr-3">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-purple-200 drop-shadow tabular-nums">
                    <ShieldAlert className="h-3 w-3 text-purple-300" />
                    ชั้นสูงสุด F.{profile.towerFloor}
                  </span>
                  {currentMode === 'InfiniteTower' ? (
                    <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                      กำลังเล่น
                    </span>
                  ) : (
                    <span className="rounded bg-fuchsia-500/30 px-1.5 py-0.5 font-mono text-[9px] font-bold text-fuchsia-200">
                      ดรอปอุปกรณ์เท่านั้น!
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-2 space-y-1.5">
                  <div>
                    <div className="font-mono text-[9px] font-bold tracking-wider text-purple-300">
                      INFINITE TOWER · EXCLUSIVE GEAR
                    </div>
                    <h4 className="truncate font-display text-sm font-bold text-white drop-shadow sm:text-base">
                      หอคอยไร้สิ้นสุด
                    </h4>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-300">
                      F.1-15: N/R · F.16-35: R/SR · F.36-60: SR/SSR · F.61+: SSR/UR!
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-purple-400/50 bg-[#0C1020]/85 px-2.5 py-1 font-display text-[11px] font-bold text-[#FFF2CC]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <img
                        src="/assets/items/wpn_shadow_monarch.png"
                        alt="อุปกรณ์ N-UR"
                        referrerPolicy="no-referrer"
                        className="pixelated h-3.5 w-3.5 object-contain"
                      />
                      ไต่หอคอยฟาร์มอุปกรณ์
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-purple-300" />
                  </div>
                </div>
              </div>
            </button>

            {/* CARD 3 (FEATURED): ELEMENTAL TRIAL / บอสเรดธาตุ */}
            <button
              type="button"
              style={{ '--stagger-i': 2 } as React.CSSProperties}
              onClick={() => {
                soundFX.playUiClick();
                setView('raid-select');
              }}
              className="ui-card-stagger ui-spring-btn group relative overflow-hidden rounded-xl border border-[#E6C786] text-left shadow-[0_0_18px_rgba(230,199,134,0.28)]"
            >
              <div className="ui-gold-sheen relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden bg-[#13172B] p-2.5 sm:min-h-[164px]">
                <ModeKitArtwork card="trial" />
                <StarFlare size={14} dramatic className="absolute top-1.5 right-2 z-10" delayMs={0} />

                <div className="relative z-10 flex items-center justify-between gap-1 pr-3">
                  <div className="flex items-center gap-0.5">
                    {ALL_ELEMENTS.map((el) => (
                      <GlowingElementOrb key={el} element={el} size={15} />
                    ))}
                  </div>
                  <span className="font-mono text-[9px] font-bold text-[#FFF2CC] drop-shadow">
                    5 บอสธาตุ
                  </span>
                </div>

                <div className="relative z-10 mt-2 space-y-1.5">
                  <div>
                    <div className="font-mono text-[9px] font-bold tracking-wider text-[#FFF2CC]">
                      ELEMENTAL RAID
                    </div>
                    <h4 className="truncate font-display text-sm font-bold text-[#FFF2CC] drop-shadow sm:text-base">
                      บอสเรดธาตุ
                    </h4>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-200">
                      ท้าทายมหาบอส 5 ธาตุในสมรภูมิประจำธาตุ รับหินธาตุ เศษดาว และหินนิสัย
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-[#FFF2CC]/70 bg-gradient-to-r from-amber-700/85 to-amber-500/75 px-2.5 py-1 font-display text-[11px] font-bold text-[#FFF2CC]">
                    <span className="truncate">เลือกบอส 5 ธาตุ</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#FFF2CC]" />
                  </div>
                </div>
              </div>
            </button>

            {/* CARD 4: EXPEDITION / โหมดเนื้อเรื่อง */}
            <button
              type="button"
              style={{ '--stagger-i': 3 } as React.CSSProperties}
              onClick={() => {
                soundFX.playConfirmChime();
                onSwitchMode('Campaign');
                onClose();
              }}
              className={`ui-card-stagger ui-spring-btn group relative overflow-hidden rounded-xl border text-left transition-colors ${
                currentMode === 'Campaign'
                  ? 'border-[#E6C786] shadow-[0_0_16px_rgba(230,199,134,0.3)]'
                  : 'border-[#E6C786]/35 hover:border-[#E6C786]/80'
              }`}
            >
              <div className="relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden bg-[#101526] p-2.5 sm:min-h-[164px]">
                <ModeKitArtwork card="expedition" />
                <StarFlare size={12} className="absolute top-2 right-2 z-10" delayMs={100} />

                <div className="relative z-10 flex items-center justify-between gap-1 pr-3">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#FFF2CC] drop-shadow">
                    <Swords className="h-3 w-3 text-[#E6C786]" />
                    ด่าน {profile.campaignStage}
                  </span>
                  {currentMode === 'Campaign' && (
                    <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                      กำลังเล่น
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-2 space-y-1.5">
                  <div>
                    <div className="font-mono text-[9px] font-bold tracking-wider text-[#E6C786]">
                      CAMPAIGN
                    </div>
                    <h4 className="truncate font-display text-sm font-bold text-white drop-shadow sm:text-base">
                      โหมดเนื้อเรื่อง
                    </h4>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-300">
                      ฟาร์มทอง x1.2 เพชร EXP และหินตีบวกพื้นฐาน (ไม่ดรอปอุปกรณ์)
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-[#E6C786]/45 bg-[#0C1020]/85 px-2.5 py-1 font-display text-[11px] font-bold text-[#FFF2CC]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <CurrencyKitIcon kind="gold" size={13} />
                      เข้าสู่เนื้อเรื่อง
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#E6C786]" />
                  </div>
                </div>
              </div>
            </button>
          </div>
        </>
      )}

      {/* ==================== VIEW 2: COMPACT ELEMENTAL BOSS RAID SELECTION ==================== */}
      {view === 'raid-select' && (
        <div className="space-y-2.5">
          {/* Compact Header + Back Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6C786]/20 pb-2">
            <div className="flex items-center gap-2">
              <ChamferButton
                variant="cancel"
                innerClassName="px-2.5 py-1 text-[11px]"
                onClick={() => {
                  soundFX.playUiClick();
                  setView('overview');
                }}
              >
                <ArrowLeft className="h-3 w-3 text-[#E6C786]" />
                <span>กลับ</span>
              </ChamferButton>
              <div className="min-w-0">
                <h3 className="truncate font-display text-sm font-bold text-[#FFF2CC]">
                  บอสเรดธาตุทั้ง 5 (Elemental Boss Raid)
                </h3>
                <p className="truncate text-[10px] text-slate-400">
                  เลือก Wave เพื่ออัปเกรดรางวัลหินธาตุ เพชร หินนิสัย และ Relic
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
              <span className="font-bold text-rose-300">
                Enrage Lv.{selectedEnrageTier} (+{selectedEnrageTier * 10}% SPD)
              </span>
              <span className="text-[#E6C786]/35">|</span>
              <span className="text-[#E6C786]">{totalSquadCP.toLocaleString()} CP</span>
            </div>
          </div>

          {/* Slim Wave Tier Selector Bar */}
          <div className="no-scrollbar flex items-center justify-between gap-2 overflow-x-auto rounded-lg border border-[#E6C786]/25 bg-[#0D1120] px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              <span className="mr-0.5 text-[11px] font-bold text-[#E6C786] whitespace-nowrap">
                เวฟ:
              </span>
              {RAID_WAVE_TIERS.map((tierWave) => {
                const active = selectedRaidWave === tierWave;
                return (
                  <button
                    key={tierWave}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedRaidWave(tierWave);
                    }}
                    className={`ui-spring-btn rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                      active
                        ? 'ui-gold-bevel text-[#FFF2CC]'
                        : 'border border-[#E6C786]/20 bg-[#0B0E17] text-slate-300 hover:text-white'
                    }`}
                  >
                    W.{tierWave}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded border border-[#E6C786]/30 bg-[#0B0E17] p-0.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedRaidWave((w) => Math.max(1, w - 1));
                }}
                aria-label="ลดเวฟ"
                className="ui-spring-btn flex h-6 w-6 items-center justify-center rounded text-[#E6C786] hover:bg-slate-800"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-[54px] text-center font-mono text-[11px] font-bold text-[#FFF2CC] tabular-nums">
                W.{selectedRaidWave}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedRaidWave((w) => Math.min(200, w + 5));
                }}
                aria-label="เพิ่ม 5 เวฟ"
                className="ui-spring-btn flex h-6 w-6 items-center justify-center rounded text-[#E6C786] hover:bg-slate-800"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Compact 2 / 3 Column Elemental Raid Boss Cards */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ALL_ELEMENTS.map((el, idx) => {
              const boss = ELEMENTAL_RAID_BOSSES[el];
              const eInfo = ELEMENT_INFO[el];
              const counterInfo = ELEMENT_INFO[boss.counterElement];
              const scaled = getRaidBossScaledStats(el, selectedRaidWave);
              const loot = getRaidBossWaveLoot(el, selectedRaidWave);
              const isActiveRaid =
                currentMode === 'ElementalRaid' &&
                currentRaidElement === el &&
                currentRaidWave === selectedRaidWave;

              return (
                <div
                  key={el}
                  style={{
                    '--stagger-i': idx,
                    backgroundImage: `radial-gradient(circle at 82% 16%, ${boss.accentHex}24, transparent 58%)`,
                  } as React.CSSProperties}
                  className={`ui-card-stagger relative flex flex-col justify-between gap-1.5 overflow-hidden rounded-lg border bg-[#111629] p-2 ${
                    isActiveRaid
                      ? 'border-[#E6C786] shadow-[0_0_14px_rgba(230,199,134,0.3)]'
                      : 'border-[#E6C786]/30'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <GlowingElementOrb element={el} size={22} />
                        <div className="min-w-0">
                          <div className={`font-mono text-[9px] font-bold ${eInfo.textClass}`}>
                            บอส{eInfo.nameThai} · W.{selectedRaidWave}
                          </div>
                          <h4 className="truncate font-display text-xs font-bold text-[#FFF2CC]">
                            {boss.bossNameThai}
                          </h4>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-300 tabular-nums">
                        {profile.elementalStones[el] ?? 0} หิน
                      </span>
                    </div>

                    {/* Compact Boss Preview + Core Stats */}
                    <div className="my-1.5 flex items-center justify-between gap-1.5 rounded border border-[#E6C786]/20 bg-[#0B0E17]/90 px-2 py-1">
                      <BossIdlePreview element={el} size={52} frameCol={0} facing="left" animated />
                      <div className="min-w-0 flex-1 space-y-0.5 text-right font-mono text-[10px] tabular-nums">
                        <div className="truncate text-slate-400">
                          HP <strong className="text-rose-300">{scaled.hp.toLocaleString()}</strong>
                        </div>
                        <div className="truncate text-slate-400">
                          ATK <strong className="text-[#E6C786]">{scaled.atk.toLocaleString()}</strong>
                        </div>
                        <div className="flex items-center justify-end gap-1 font-sans text-[9px] text-slate-300">
                          <span>ชนะทาง</span>
                          <strong className={counterInfo.textClass}>{counterInfo.nameThai}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Compact Scaled Loot Drop Preview */}
                    <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5 font-mono text-[10px] tabular-nums">
                      <span className={`truncate ${eInfo.textClass}`}>หิน +{loot.stones}</span>
                      <span className="truncate text-purple-300">เพชร +{loot.gems}</span>
                      <span className="truncate text-sky-300">นิสัย +{loot.traitTokens}</span>
                      <span className="truncate text-amber-300">เศษดาว +{loot.starFragments}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      onStartElementalRaid(el, selectedRaidWave);
                      onClose();
                    }}
                    className="ui-spring-btn mt-1 flex w-full items-center justify-center gap-1 rounded border border-[#E6C786]/75 bg-gradient-to-r from-amber-700/80 to-amber-500/70 py-1 text-[11px] font-bold text-[#FFF2CC] hover:brightness-110"
                  >
                    <Flame className="h-3 w-3 shrink-0" />
                    <span className="truncate">ท้าทาย W.{selectedRaidWave}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Slim Reset Save Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6C786]/20 pt-2.5">
        <span className="text-[11px] text-slate-400">
          รีเซ็ตข้อมูลเซฟในเบราว์เซอร์ (เริ่มใหม่จาก Lv.1 · 100 เพชร · 100 ทอง)
        </span>
        {confirmReset ? (
          <div className="flex items-center gap-1.5">
            <ChamferButton
              variant="confirm"
              innerClassName="px-2.5 py-1 text-[11px]"
              onClick={() => {
                soundFX.playConfirmChime();
                onResetSave();
                setConfirmReset(false);
                onClose();
              }}
            >
              <span>ยืนยันรีเซ็ต</span>
            </ChamferButton>
            <ChamferButton
              variant="cancel"
              innerClassName="px-2.5 py-1 text-[11px]"
              onClick={() => {
                soundFX.playUiClick();
                setConfirmReset(false);
              }}
            >
              <span>ยกเลิก</span>
            </ChamferButton>
          </div>
        ) : (
          <ChamferButton
            variant="cancel"
            innerClassName="px-2.5 py-1 text-[11px]"
            onClick={() => {
              soundFX.playUiClick();
              setConfirmReset(true);
            }}
          >
            <RotateCcw className="h-3 w-3 text-[#E6C786]" />
            <span>รีเซ็ตเซฟ</span>
          </ChamferButton>
        )}
      </div>
    </div>
  );
};
