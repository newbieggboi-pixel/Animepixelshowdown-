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
    <div className="space-y-5">
      {/* ==================== VIEW 1: 3-CARD ILLUSTRATED MODE SHOWCASE (UI KIT STYLE) ==================== */}
      {view === 'overview' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#FFF2CC]">
                เลือกสมรภูมิการผจญภัย
              </h3>
              <p className="text-xs text-slate-400">
                เลือกโหมดการเล่นเพื่อรับทรัพยากร หินธาตุปลดลิมิต และอุปกรณ์ระดับตำนาน
              </p>
            </div>
            <div className="font-mono text-xs text-[#E6C786] tabular-nums">
              พลังรบทีมปัจจุบัน {totalSquadCP.toLocaleString()} CP
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* CARD 1: EXPEDITION / โหมดเนื้อเรื่อง (Direct-Sliced Painted Castle Art) */}
            <button
              type="button"
              style={{ '--stagger-i': 0 } as React.CSSProperties}
              onClick={() => {
                soundFX.playConfirmChime();
                onSwitchMode('Campaign');
                onClose();
              }}
              className={`ui-card-stagger ui-spring-btn ui-chamfer-card group relative text-left ${
                currentMode === 'Campaign'
                  ? 'ui-chamfer-card-gold shadow-[0_0_24px_rgba(230,199,134,0.34)]'
                  : ''
              }`}
            >
              <div className="ui-chamfer-card-inner relative flex min-h-[360px] w-full flex-col justify-between overflow-hidden">
                <ModeKitArtwork card="expedition" />
                <StarFlare size={16} className="absolute top-2.5 right-2.5 z-10" delayMs={100} />

                {/* Top Progress Strip */}
                <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#FFF2CC] drop-shadow">
                    <Swords className="h-3.5 w-3.5 text-[#E6C786]" />
                    ด่านปัจจุบัน {profile.campaignStage}
                  </span>
                  {currentMode === 'Campaign' && (
                    <span className="font-mono text-[11px] font-bold text-emerald-300 drop-shadow">
                      กำลังเล่น
                    </span>
                  )}
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 space-y-3 p-4">
                  <div>
                    <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#E6C786]">
                      EXPEDITION · CAMPAIGN
                    </div>
                    <h4 className="mt-0.5 font-display text-2xl font-bold text-white drop-shadow">
                      โหมดเนื้อเรื่อง
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      บุกตะลุยวิหารลอยฟ้าและปราสาทโบราณ ศัตรูสมดุลพร้อมโบนัสเพชรทุกคลื่นบอส
                    </p>
                  </div>

                  {/* Direct-Sliced Reward Preview Icons */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-[#E6C786]/22 pt-2.5 text-[11px] font-semibold text-slate-200">
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={16} /> เพชรโบนัส
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#E6C786]">
                      <CurrencyKitIcon kind="gold" size={16} /> ทอง x1.15
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <ItemKitIcon kind="chest" size={16} /> อุปกรณ์ 40%
                    </span>
                  </div>

                  <div className="ui-hex-cancel w-full">
                    <div className="ui-hex-cancel-inner w-full justify-between px-5 py-2 font-display text-sm font-bold text-[#FFF2CC]">
                      <span>เข้าสู่โหมดเนื้อเรื่อง</span>
                      <ChevronRight className="h-4 w-4 text-[#E6C786]" />
                    </div>
                  </div>
                </div>
              </div>
            </button>

            {/* CARD 2 (FEATURED): ELEMENTAL TRIAL / บอสเรดธาตุ (Direct-Sliced Golden Altar Art) */}
            <button
              type="button"
              style={{ '--stagger-i': 1 } as React.CSSProperties}
              onClick={() => {
                soundFX.playUiClick();
                setView('raid-select');
              }}
              className="ui-card-stagger ui-spring-btn ui-chamfer-card ui-chamfer-card-gold group relative text-left shadow-[0_0_28px_rgba(230,199,134,0.36)]"
            >
              <div className="ui-chamfer-card-inner ui-gold-sheen relative flex min-h-[360px] w-full flex-col justify-between overflow-hidden">
                <ModeKitArtwork card="trial" />
                <StarFlare size={24} dramatic className="absolute top-1.5 left-1/2 z-10 -translate-x-1/2" delayMs={0} />

                {/* Top 5 Direct-Sliced Element Orbs Strip */}
                <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                  <div className="flex items-center gap-1">
                    {ALL_ELEMENTS.map((el) => (
                      <GlowingElementOrb key={el} element={el} size={22} />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#FFF2CC] drop-shadow">
                    5 บอส · W1–50+
                  </span>
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 space-y-3 p-4">
                  <div>
                    <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#FFF2CC]">
                      ELEMENTAL TRIAL · RAID
                    </div>
                    <h4 className="mt-0.5 font-display text-2xl font-bold text-[#FFF2CC] drop-shadow">
                      บอสเรดธาตุ
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      ท้าทายมหาบอส 5 ธาตุร่างยักษ์พร้อม 3 สกิลไม้ตายเฉพาะตัว ยิ่งเวฟสูงรางวัลและโอกาส Relic ยิ่งพุ่งสูง
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-[#E6C786]/32 pt-2.5 text-[11px] font-semibold text-slate-100">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <ItemKitIcon kind="crystal" size={16} /> หินธาตุปลดลิมิต
                    </span>
                    <span className="inline-flex items-center gap-1 text-purple-200">
                      <CurrencyKitIcon kind="shard" size={16} /> เศษดาว
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#FFF2CC]">
                      <ItemKitIcon kind="chest" size={16} /> Relic
                    </span>
                  </div>

                  <div className="ui-hex-confirm w-full">
                    <div className="ui-hex-confirm-inner ui-gold-sheen w-full justify-between px-5 py-2 font-display text-sm font-bold text-[#FFF2CC]">
                      <span>เลือกบอส 5 ธาตุ</span>
                      <ChevronRight className="h-4 w-4 text-[#FFF2CC]" />
                    </div>
                  </div>
                </div>
              </div>
            </button>

            {/* CARD 3: VOID TOWER / หอคอยไร้ที่สิ้นสุด (Direct-Sliced Dark Void Tower Art) */}
            <button
              type="button"
              style={{ '--stagger-i': 2 } as React.CSSProperties}
              onClick={() => {
                soundFX.playConfirmChime();
                onSwitchMode('Endless');
                onClose();
              }}
              className={`ui-card-stagger ui-spring-btn ui-chamfer-card group relative text-left ${
                currentMode === 'Endless'
                  ? 'ui-chamfer-card-gold shadow-[0_0_24px_rgba(168,85,247,0.42)]'
                  : ''
              }`}
            >
              <div className="ui-chamfer-card-inner relative flex min-h-[360px] w-full flex-col justify-between overflow-hidden">
                <ModeKitArtwork card="void" />
                <StarFlare size={16} className="absolute top-2.5 right-2.5 z-10" delayMs={450} />

                {/* Top Highest Wave Record */}
                <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-purple-200 drop-shadow tabular-nums">
                    <Zap className="h-3.5 w-3.5 text-purple-300" />
                    สถิติสูงสุด คลื่น {profile.highestWave}
                  </span>
                  {currentMode === 'Endless' && (
                    <span className="font-mono text-[11px] font-bold text-emerald-300 drop-shadow">
                      กำลังเล่น
                    </span>
                  )}
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 space-y-3 p-4">
                  <div>
                    <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-purple-300">
                      VOID TOWER · ENDLESS
                    </div>
                    <h4 className="mt-0.5 font-display text-2xl font-bold text-white drop-shadow">
                      หอคอยไร้ที่สิ้นสุด
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      ไต่หอคอยห้วงมิติไร้ขีดจำกัดพร้อมบอสทุก 5 คลื่น สร้างสถิติสูงสุดและฟาร์ม EXP ต่อเนื่อง
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-[#E6C786]/22 pt-2.5 text-[11px] font-semibold text-slate-200">
                    <span className="inline-flex items-center gap-1 text-sky-200">
                      <CurrencyKitIcon kind="gem" size={16} /> เพชรต่อเนื่อง
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#E6C786]">
                      <CurrencyKitIcon kind="gold" size={16} /> ทอง &amp; EXP
                    </span>
                    <span className="inline-flex items-center gap-1 text-purple-300">
                      <ShieldAlert className="h-3.5 w-3.5" /> บอสทุก 5 คลื่น
                    </span>
                  </div>

                  <div className="ui-hex-cancel w-full">
                    <div className="ui-hex-cancel-inner w-full justify-between px-5 py-2 font-display text-sm font-bold text-[#FFF2CC]">
                      <span>เข้าสู่หอคอยไร้สิ้นสุด</span>
                      <ChevronRight className="h-4 w-4 text-purple-300" />
                    </div>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </>
      )}

      {/* ==================== VIEW 2: ELEMENTAL BOSS RAID SUB-SELECTION SCREEN ==================== */}
      {view === 'raid-select' && (
        <div className="space-y-4">
          {/* Header + Back Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6C786]/25 pb-3.5">
            <div className="flex items-center gap-3">
              <ChamferButton
                variant="cancel"
                innerClassName="px-3.5 py-1.5"
                onClick={() => {
                  soundFX.playUiClick();
                  setView('overview');
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E6C786]" />
                <span>กลับหน้าโหมด</span>
              </ChamferButton>
              <div>
                <h3 className="font-display text-lg font-bold text-[#FFF2CC]">
                  บอสเรดธาตุทั้ง 5 (Elemental Boss Raid)
                </h3>
                <p className="text-xs text-slate-400">
                  เลือกระดับ Wave เพื่อเพิ่มความท้าทายและอัปเกรดรางวัลหินธาตุ เพชร หินสุ่มนิสัย และ Relic
                </p>
              </div>
            </div>
          </div>

          {/* Wave Tier Selector Bar (Wave 1, 5, 10, 20, 50 + Stepper 50+) */}
          <div className="ui-obsidian-pill flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-[#E6C786]">ระดับเวฟ:</span>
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
                    className={`ui-spring-btn rounded-md px-3 py-1.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                      active
                        ? 'ui-gold-bevel text-[#FFF2CC]'
                        : 'border border-[#E6C786]/20 bg-[#0B0E17] text-slate-300 hover:text-white'
                    }`}
                  >
                    Wave {tierWave}
                  </button>
                );
              })}

              <div className="ml-1 flex items-center gap-1 rounded-md border border-[#E6C786]/30 bg-[#0B0E17] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setSelectedRaidWave((w) => Math.max(1, w - 1));
                  }}
                  aria-label="ลดเวฟ"
                  className="ui-spring-btn flex h-7 w-7 items-center justify-center rounded text-[#E6C786] hover:bg-slate-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center font-mono text-xs font-bold text-[#FFF2CC] tabular-nums">
                  Wave {selectedRaidWave}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setSelectedRaidWave((w) => Math.min(200, w + 5));
                  }}
                  aria-label="เพิ่ม 5 เวฟ"
                  className="ui-spring-btn flex h-7 w-7 items-center justify-center rounded text-[#E6C786] hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
              <span className="font-bold text-rose-300">
                Enrage ขั้น {selectedEnrageTier} (+{selectedEnrageTier * 10}% SPD)
              </span>
              <span className="text-[#E6C786]/35">|</span>
              <span className="text-[#E6C786]">
                พลังทีมคุณ {totalSquadCP.toLocaleString()} CP
              </span>
            </div>
          </div>

          {/* 5 Elemental Raid Boss Cards with Staggered Pop-In & Breathing Element Orbs */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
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
                  style={{ '--stagger-i': idx } as React.CSSProperties}
                  className={`ui-card-stagger ui-chamfer-card ${
                    isActiveRaid
                      ? 'ui-chamfer-card-gold shadow-[0_0_22px_rgba(230,199,134,0.34)]'
                      : ''
                  }`}
                >
                  <div
                    style={{
                      backgroundImage: `radial-gradient(circle at 82% 16%, ${boss.accentHex}24, transparent 58%)`,
                    }}
                    className="ui-chamfer-card-inner relative flex h-full flex-col justify-between overflow-hidden p-3.5"
                  >
                    <StarFlare size={13} className="absolute top-2 right-2" delayMs={idx * 250} />

                    <div>
                      <div className="flex items-start justify-between gap-2 pr-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <GlowingElementOrb element={el} size={34} />
                          <div className="min-w-0">
                            <div className={`font-mono text-[10px] font-bold ${eInfo.textClass}`}>
                              บอส{eInfo.nameThai} · WAVE {selectedRaidWave}
                            </div>
                            <h4 className="truncate font-display text-sm font-bold text-[#FFF2CC]">
                              {boss.bossNameThai}
                            </h4>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-slate-300 tabular-nums">
                          มี {profile.elementalStones[el] ?? 0} หิน
                        </span>
                      </div>

                      {/* Animated Boss Idle Sprite Showcase */}
                      <div className="my-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#E6C786]/20 bg-[#0B0E17]/92 px-3 py-2">
                        <BossIdlePreview element={el} size={88} frameCol={0} facing="left" animated />
                        <div className="min-w-0 flex-1 space-y-1 text-right font-mono text-[11px] tabular-nums">
                          <div className="text-slate-400">
                            HP <strong className="text-rose-300">{scaled.hp.toLocaleString()}</strong>
                          </div>
                          <div className="text-slate-400">
                            ATK <strong className="text-[#E6C786]">{scaled.atk.toLocaleString()}</strong>
                          </div>
                          <div className="text-slate-400">
                            DEF <strong className="text-sky-300">{scaled.def.toLocaleString()}</strong>
                          </div>
                          <div className="text-slate-400">
                            SPD <strong className="text-emerald-300">{scaled.spd}</strong>
                          </div>
                          <div className="flex items-center justify-end gap-1 pt-1 font-sans text-[10px] text-slate-300">
                            <span>แนะนำธาตุ</span>
                            <GlowingElementOrb element={boss.counterElement} size={16} />
                            <strong className={counterInfo.textClass}>{counterInfo.nameThai}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Boss Skill 2 & Calamity Ultimate Brief */}
                      <div className="space-y-0.5 text-[11px] text-slate-300">
                        <div className="truncate">
                          <span className="font-bold text-[#E6C786]">สกิล 2:</span> {boss.skill2.nameThai}
                        </div>
                        <div className="truncate">
                          <span className="font-bold text-rose-400">ไม้ตาย:</span> {boss.skill3.nameThai}
                        </div>
                      </div>

                      {/* Live Scaled Loot Drop Preview */}
                      <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 border-t border-[#E6C786]/18 pt-2 font-mono text-[11px] tabular-nums">
                        <span className={eInfo.textClass}>
                          หินธาตุ{eInfo.nameThai} +{loot.stones}
                        </span>
                        <span className="text-purple-300">เพชร +{loot.gems.toLocaleString()}</span>
                        <span className="text-[#E6C786]">ทอง +{loot.gold.toLocaleString()}</span>
                        <span className="text-sky-300">หินนิสัย +{loot.traitTokens}</span>
                        <span className="text-yellow-300">เศษดาว +{loot.starFragments}</span>
                        <span className="text-fuchsia-300">
                          Relic {Math.round(loot.relicDropChance * 100)}%
                        </span>
                      </div>
                    </div>

                    {/* Pointed Hexagonal Confirm CTA Button (UI Kit Section 3) */}
                    <ChamferButton
                      variant="confirm"
                      shimmer
                      className="mt-3 w-full"
                      innerClassName="w-full py-2 text-xs"
                      onClick={() => {
                        soundFX.playConfirmChime();
                        onStartElementalRaid(el, selectedRaidWave);
                        onClose();
                      }}
                    >
                      <Flame className="h-3.5 w-3.5 text-[#FFF2CC]" />
                      <span>ท้าทายบอส{eInfo.nameThai} (Wave {selectedRaidWave})</span>
                    </ChamferButton>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reset Save Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6C786]/20 pt-4">
        <span className="text-xs text-slate-400">
          รีเซ็ตข้อมูลเซฟตัวอย่างในเบราว์เซอร์ (กลับไปรับเพชร 3,600 และหินสุ่มนิสัยเริ่มต้น 12 ชิ้น)
        </span>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <ChamferButton
              variant="confirm"
              innerClassName="px-3.5 py-1.5"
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
              innerClassName="px-3.5 py-1.5"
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
            innerClassName="px-3.5 py-1.5"
            onClick={() => {
              soundFX.playUiClick();
              setConfirmReset(true);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#E6C786]" />
            <span>รีเซ็ตเซฟ</span>
          </ChamferButton>
        )}
      </div>
    </div>
  );
};
