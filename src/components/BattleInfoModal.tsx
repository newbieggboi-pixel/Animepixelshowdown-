import React, { useMemo, useState } from 'react';
import { Activity, Shield, Skull, Swords, Users, X } from 'lucide-react';
import type { CombatUnit } from '../game/combatEngine';
import { ELEMENT_INFO, HEROES, HERO_ROLE_INFO, RARITY_INFO } from '../game/data';
import {
  BossIdlePreview,
  ElementCrest,
  PixelEnemySprite,
  PixelHeroSprite,
} from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/sound';
import { RPG_CLASS_META, StatusEffectManager } from '../game/rpg';
import {
  getHeroDisplayName,
  getRoleLabel,
  getStatusLabel,
  useLanguage,
} from '../i18n';
import {
  StatusEffectIcon,
  describeStatusEffect,
  getExtendedStatusMeta,
} from './RpgGameIcons';

export interface BattleInfoModalProps {
  open: boolean;
  onClose: () => void;
  allies: CombatUnit[];
  enemies: CombatUnit[];
}

function formatPct(val: number): string {
  return `${(val * 100).toFixed(1).replace(/\.0$/, '')}%`;
}

function formatSignedDelta(delta: number, isPct = false): string {
  if (isPct) {
    const p = (delta * 100).toFixed(1).replace(/\.0$/, '');
    return delta > 0 ? `+${p}%` : `${p}%`;
  }
  const rounded = Math.round(delta);
  return rounded > 0 ? `+${rounded.toLocaleString()}` : rounded.toLocaleString();
}

const UnitBattleCard: React.FC<{ unit: CombatUnit }> = ({ unit }) => {
  const { lang, L } = useLanguage();
  const elInfo = ELEMENT_INFO[unit.element];
  const heroDef = unit.heroId ? HEROES[unit.heroId] : undefined;
  const rInfo = RARITY_INFO[unit.rarity];
  const classMeta = unit.characterData ? RPG_CLASS_META[unit.characterData.rpgClass] : null;
  const roleLabel = classMeta
    ? lang === 'en'
      ? classMeta.labelEn
      : classMeta.labelThai
    : heroDef
      ? getRoleLabel(heroDef.role, lang)
      : unit.isBoss
        ? L('บอส', 'Boss')
        : L('ศัตรู', 'Enemy');
  const displayName = heroDef ? getHeroDisplayName(heroDef, lang) : unit.nameThai;

  const isDead = unit.hp <= 0;
  const hpPct = Math.max(0, Math.min(100, (unit.hp / Math.max(1, unit.maxHP)) * 100));
  const energyPct = Math.max(0, Math.min(100, unit.energy));

  const modStats = StatusEffectManager.getModifiedStats(unit);
  const activeStatuses = StatusEffectManager.getActiveStatuses(unit);

  const statItems: {
    label: string;
    base: number;
    current: number;
    isPct?: boolean;
  }[] = [
    { label: 'ATK', base: unit.atk, current: modStats.atk },
    { label: 'DEF', base: unit.def, current: modStats.def },
    { label: 'SPD', base: unit.spd, current: modStats.spd },
    { label: 'CRIT%', base: unit.critRate, current: modStats.critRate, isPct: true },
    { label: 'CRIT DMG', base: unit.critDamage, current: modStats.critDmg, isPct: true },
  ];

  return (
    <div
      className={`rounded-xl border p-3 transition ${
        isDead
          ? 'border-slate-700/70 bg-slate-900/55 opacity-65'
          : unit.isEnemy
            ? 'border-rose-400/30 bg-[#150E1E]/90'
            : 'border-sky-400/30 bg-[#0D172B]/90'
      }`}
    >
      {/* Top Unit Identity + HP / Energy */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-slate-950/90"
          style={{ borderColor: `${elInfo.colorHex}80` }}
        >
          {!unit.isEnemy && unit.heroId ? (
            <PixelHeroSprite
              heroId={unit.heroId}
              size={44}
              frameCol={SPRITE_COL.IDLE}
              facing="right"
              portraitSlot="turnSkill"
            />
          ) : unit.bossElement ? (
            <BossIdlePreview element={unit.bossElement} size={42} frameCol={0} />
          ) : (
            <PixelEnemySprite
              spriteRow={unit.spriteRow}
              accentHex={elInfo.colorHex}
              isBoss={unit.isBoss}
              size={40}
              facing="left"
            />
          )}
          {isDead && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/70 font-mono text-[10px] font-black text-rose-300">
              KO
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <ElementCrest element={unit.element} size={14} />
              <span className="truncate font-display text-sm font-black text-white">
                {displayName}
              </span>
              <span
                className="rounded border px-1.5 py-[1px] font-mono text-[9.5px] font-black"
                style={{
                  borderColor: `${rInfo.colorHex}70`,
                  color: rInfo.colorHex,
                  backgroundColor: 'rgba(2,6,23,0.75)',
                }}
              >
                {unit.rarity}
              </span>
              <span className="rounded bg-slate-950/80 px-1.5 py-[1px] text-[10px] font-bold text-slate-300">
                {roleLabel}
              </span>
              {unit.isTrialGuest && (
                <span className="rounded border border-fuchsia-300/60 bg-purple-600/45 px-1.5 py-[1px] font-mono text-[9px] font-black tracking-wide text-fuchsia-100">
                  {L('ทดลองใช้', 'TRIAL')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tabular-nums">
              <span className="text-emerald-300">
                HP {Math.max(0, Math.round(unit.hp)).toLocaleString()} /{' '}
                {Math.round(unit.maxHP).toLocaleString()}
              </span>
              {unit.shieldHp > 0 && (
                <span className="inline-flex items-center gap-0.5 text-cyan-300">
                  <Shield className="h-3 w-3" />
                  {Math.round(unit.shieldHp).toLocaleString()}
                </span>
              )}
              <span className="text-amber-300">EN {Math.round(unit.energy)}/100</span>
            </div>
          </div>

          {/* HP + Energy Bars */}
          <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950">
              <div
                className={`h-full transition-all ${
                  hpPct > 50
                    ? 'bg-emerald-400'
                    : hpPct > 25
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-cyan-300 to-amber-300 transition-all"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Live Modified Stats vs Base Stats */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {statItems.map((s) => {
          const diff = s.current - s.base;
          const eps = s.isPct ? 0.001 : 0.5;
          const isBuffed = diff > eps;
          const isDebuffed = diff < -eps;
          return (
            <div
              key={s.label}
              className={`rounded-lg border px-2 py-1 ${
                isBuffed
                  ? 'border-emerald-400/45 bg-emerald-950/30'
                  : isDebuffed
                    ? 'border-rose-400/45 bg-rose-950/30'
                    : 'border-white/8 bg-slate-950/65'
              }`}
            >
              <div className="text-[9.5px] font-bold text-slate-400">{s.label}</div>
              <div
                className={`font-mono text-xs font-black tabular-nums ${
                  isBuffed
                    ? 'text-emerald-300'
                    : isDebuffed
                      ? 'text-rose-300'
                      : 'text-white'
                }`}
              >
                {s.isPct ? formatPct(s.current) : Math.round(s.current).toLocaleString()}
              </div>
              <div className="font-mono text-[9px] text-slate-400 tabular-nums">
                {L('เดิม', 'Base')} {s.isPct ? formatPct(s.base) : Math.round(s.base).toLocaleString()}
                {(isBuffed || isDebuffed) && (
                  <span
                    className={`ml-1 font-bold ${
                      isBuffed ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    ({formatSignedDelta(diff, s.isPct)})
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Buffs & Debuffs Breakdown */}
      <div className="mt-2.5 border-t border-white/10 pt-2">
        {activeStatuses.length === 0 ? (
          <div className="text-[11px] text-slate-500">
            {L('ไม่มีบัพหรือดีบัพที่กำลังทำงานอยู่', 'No active buffs or debuffs')}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {activeStatuses.map((st, idx) => {
              const meta = getExtendedStatusMeta(st.type);
              const isBuff = meta.kind === 'BUFF';
              return (
                <div
                  key={`${st.type}-${idx}`}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10.5px] ${
                    isBuff
                      ? 'border-emerald-400/35 bg-emerald-950/35 text-emerald-100'
                      : 'border-rose-400/35 bg-rose-950/35 text-rose-100'
                  }`}
                >
                  <StatusEffectIcon
                    type={st.type}
                    duration={st.duration}
                    stacks={st.stacks}
                    size={18}
                    showTurn={false}
                  />
                  <div className="leading-tight">
                    <span className="font-bold">{getStatusLabel(st.type, lang)}</span>
                    {st.stacks > 1 && (
                      <span className="ml-1 font-mono text-[9.5px] text-amber-300">
                        x{st.stacks}
                      </span>
                    )}
                    <span className="mx-1 text-slate-400">·</span>
                    <span className="text-slate-200">{describeStatusEffect(st)}</span>
                  </div>
                  <span className="ml-1 rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-amber-200 tabular-nums">
                    {st.duration} {L('เทิร์น', 'T')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const BattleInfoModal: React.FC<BattleInfoModalProps> = ({
  open,
  onClose,
  allies,
  enemies,
}) => {
  const { L } = useLanguage();
  const [tab, setTab] = useState<'ALLIES' | 'ENEMIES'>('ALLIES');

  const sortedAllies = useMemo(
    () => [...allies].sort((a, b) => a.slotIndex - b.slotIndex),
    [allies]
  );
  const sortedEnemies = useMemo(
    () =>
      [...enemies].sort((a, b) => {
        if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
        return a.slotIndex - b.slotIndex;
      }),
    [enemies]
  );

  if (!open) return null;

  const displayed = tab === 'ALLIES' ? sortedAllies : sortedEnemies;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={L('ข้อมูลการต่อสู้แบบเรียลไทม์', 'Live Battle Info')}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-300/35 bg-[#0A1020] text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.88)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0E162B] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-300" />
            <div>
              <h2 className="font-display text-sm font-black text-[#FFF2CC] sm:text-base">
                {L('ข้อมูลการต่อสู้', 'Battle Info')}
              </h2>
              <p className="text-[10.5px] text-slate-400">
                {L(
                  'หยุดการต่อสู้ชั่วคราว · ตรวจสอบค่าพลังจริงและสถานะบัพ/ดีบัพ',
                  'Battle paused · Inspect live modified stats & active buffs/debuffs'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playModalClose();
              onClose();
            }}
            aria-label={L('ปิดหน้าต่างข้อมูลการต่อสู้', 'Close Battle Info')}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/15 bg-slate-900/85 text-slate-200 transition hover:border-amber-300/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Two-Tab Selector: Allies vs Enemies */}
        <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-white/10 bg-slate-950/70 px-4 py-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setTab('ALLIES');
            }}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'ALLIES'
                ? 'border-sky-400/80 bg-sky-500/20 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                : 'border-white/10 bg-slate-900/75 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{L(`ทีมเรา (${sortedAllies.length})`, `Allies (${sortedAllies.length})`)}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setTab('ENEMIES');
            }}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
              tab === 'ENEMIES'
                ? 'border-rose-400/80 bg-rose-500/20 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.25)]'
                : 'border-white/10 bg-slate-900/75 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Skull className="h-3.5 w-3.5" />
            <span>{L(`ศัตรู / บอส (${sortedEnemies.length})`, `Enemies / Boss (${sortedEnemies.length})`)}</span>
          </button>
        </div>

        {/* Scrollable Unit Inspection List */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3.5 sm:p-4">
          {displayed.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              {L('ไม่มีข้อมูลยูนิตในฝั่งนี้ขณะนี้', 'No active units on this side')}
            </div>
          ) : (
            displayed.map((unit) => <UnitBattleCard key={unit.unitId} unit={unit} />)
          )}
        </div>

        {/* Footer Resume Action */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#0E162B] px-4 py-2">
          <div className="flex items-center gap-2 text-[10.5px] text-slate-400">
            <Swords className="h-3.5 w-3.5 text-amber-300" />
            <span>{L('สีเขียว = ได้รับบัพ · สีแดง = ติดดีบัพ', 'Green = Buffed · Red = Debuffed')}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playModalClose();
              onClose();
            }}
            className="min-h-[36px] rounded-xl border border-amber-300/65 bg-amber-500/20 px-4 py-1 text-xs font-extrabold text-amber-100 hover:bg-amber-500/30"
          >
            {L('เล่นต่อ', 'Resume')}
          </button>
        </div>
      </div>
    </div>
  );
};
