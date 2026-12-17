import React from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import {
  ELEMENT_INFO,
  HEROES,
  RARITY_INFO,
  type ElementType,
  type RarityType,
} from '../game/data';
import { PixelHeroSprite, RarityBadge, RoleEmblem } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/sound';
import { CurrencyKitIcon, GlowingElementOrb } from './ModernUiKit';
import type { SummonPullResult } from './GameModals';

interface GachaResultOverlayProps {
  pulls: SummonPullResult[];
  gems: number;
  bannerLabel: string;
  onClose: () => void;
  onSummonAgain: (count: 1 | 10) => void;
}

interface StripVisualTheme {
  borderClass: string;
  bgGradient: string;
  beamGradient: string;
  coreGlow: string;
  topAccent: string;
  spriteGlow: string;
  hasBeam: boolean;
  hasParticles: boolean;
  particleColors: string[];
}

function getStripTheme(rarity: RarityType): StripVisualTheme {
  switch (rarity) {
    case 'SECRET':
      return {
        borderClass:
          'border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.65),0_0_18px_rgba(126,34,206,0.55),inset_0_1px_0_rgba(254,240,138,0.6)]',
        bgGradient:
          'linear-gradient(180deg, rgba(136,19,55,0.65) 0%, rgba(88,28,135,0.48) 44%, rgba(15,23,42,0.94) 86%, rgba(2,6,23,0.98) 100%)',
        beamGradient:
          'linear-gradient(180deg, rgba(254,240,138,0.96) 0%, rgba(244,63,94,0.85) 40%, rgba(168,85,247,0.7) 74%, rgba(244,63,94,0.14) 100%)',
        coreGlow:
          'radial-gradient(circle at 50% 44%, rgba(244,63,94,0.5) 0%, rgba(168,85,247,0.34) 40%, transparent 74%)',
        topAccent: 'from-rose-400 via-amber-300 to-purple-500',
        spriteGlow:
          'drop-shadow(0 0 16px rgba(244,63,94,0.95)) drop-shadow(0 0 26px rgba(168,85,247,0.75))',
        hasBeam: true,
        hasParticles: true,
        particleColors: ['#F43F5E', '#FDE047', '#C084FC', '#FFFFFF'],
      };
    case 'UR':
      return {
        borderClass: 'border-rose-400/90 shadow-[0_0_26px_rgba(244,63,94,0.42),inset_0_1px_0_rgba(255,242,204,0.45)]',
        bgGradient:
          'linear-gradient(180deg, rgba(88,28,135,0.48) 0%, rgba(159,18,57,0.34) 44%, rgba(15,23,42,0.92) 86%, rgba(2,6,23,0.97) 100%)',
        beamGradient:
          'linear-gradient(180deg, rgba(254,240,138,0.95) 0%, rgba(244,63,94,0.75) 38%, rgba(192,132,252,0.6) 72%, rgba(244,63,94,0.12) 100%)',
        coreGlow:
          'radial-gradient(circle at 50% 44%, rgba(251,191,36,0.42) 0%, rgba(244,63,94,0.28) 38%, transparent 72%)',
        topAccent: 'from-amber-200 via-rose-400 to-fuchsia-400',
        spriteGlow: 'drop-shadow(0 0 14px rgba(251,191,36,0.85)) drop-shadow(0 0 24px rgba(244,63,94,0.65))',
        hasBeam: true,
        hasParticles: true,
        particleColors: ['#FEF08A', '#FB7185', '#E879F9', '#FFFFFF'],
      };
    case 'SSR':
      return {
        borderClass: 'border-amber-400/85 shadow-[0_0_22px_rgba(251,191,36,0.34),inset_0_1px_0_rgba(254,243,199,0.4)]',
        bgGradient:
          'linear-gradient(180deg, rgba(180,83,9,0.42) 0%, rgba(120,53,15,0.28) 46%, rgba(15,23,42,0.92) 86%, rgba(2,6,23,0.96) 100%)',
        beamGradient:
          'linear-gradient(180deg, rgba(254,249,195,0.92) 0%, rgba(251,191,36,0.72) 45%, rgba(245,158,11,0.28) 80%, rgba(245,158,11,0.06) 100%)',
        coreGlow:
          'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.38) 0%, rgba(245,158,11,0.18) 42%, transparent 72%)',
        topAccent: 'from-yellow-200 via-amber-400 to-orange-400',
        spriteGlow: 'drop-shadow(0 0 12px rgba(251,191,36,0.8))',
        hasBeam: true,
        hasParticles: true,
        particleColors: ['#FEF08A', '#FBBF24', '#FDE68A', '#FFFFFF'],
      };
    case 'SR':
      return {
        borderClass: 'border-purple-400/65 shadow-[0_0_16px_rgba(168,85,247,0.24),inset_0_1px_0_rgba(233,213,255,0.24)]',
        bgGradient:
          'linear-gradient(180deg, rgba(107,33,168,0.34) 0%, rgba(59,7,100,0.22) 48%, rgba(15,23,42,0.9) 88%, rgba(2,6,23,0.95) 100%)',
        beamGradient:
          'linear-gradient(180deg, rgba(233,213,255,0.72) 0%, rgba(168,85,247,0.52) 48%, rgba(147,51,234,0.12) 86%, transparent 100%)',
        coreGlow:
          'radial-gradient(circle at 50% 46%, rgba(192,132,252,0.28) 0%, rgba(139,92,246,0.12) 44%, transparent 72%)',
        topAccent: 'from-fuchsia-300 via-purple-400 to-indigo-400',
        spriteGlow: 'drop-shadow(0 0 10px rgba(192,132,252,0.65))',
        hasBeam: true,
        hasParticles: false,
        particleColors: [],
      };
    default:
      return {
        borderClass: 'border-sky-400/35 shadow-[0_0_12px_rgba(56,189,248,0.14),inset_0_1px_0_rgba(255,255,255,0.14)]',
        bgGradient:
          'linear-gradient(180deg, rgba(30,58,138,0.26) 0%, rgba(15,23,42,0.82) 55%, rgba(2,6,23,0.94) 100%)',
        beamGradient:
          'linear-gradient(180deg, rgba(186,230,253,0.34) 0%, rgba(56,189,248,0.16) 52%, transparent 90%)',
        coreGlow:
          'radial-gradient(circle at 50% 46%, rgba(56,189,248,0.18) 0%, transparent 68%)',
        topAccent: 'from-sky-300 via-blue-400 to-slate-400',
        spriteGlow: 'drop-shadow(0 0 6px rgba(56,189,248,0.45))',
        hasBeam: false,
        hasParticles: false,
        particleColors: [],
      };
  }
}

export const GachaResultOverlay: React.FC<GachaResultOverlayProps> = ({
  pulls,
  gems,
  bannerLabel,
  onClose,
  onSummonAgain,
}) => {
  const isSingle = pulls.length === 1;
  const urCount = pulls.filter((p) => p.rarity === 'UR').length;
  const ssrCount = pulls.filter((p) => p.rarity === 'SSR').length;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col justify-between overflow-hidden bg-slate-950/94 backdrop-blur-lg select-none"
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 50% 18%, rgba(251,191,36,0.10), transparent 55%), radial-gradient(ellipse at 50% 88%, rgba(139,92,246,0.12), transparent 55%)',
      }}
    >
      {/* Top Bar: Back Button + Summary Header + Gem Balance */}
      <div className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-950/75 px-3 py-2 backdrop-blur-md sm:px-5 sm:py-2.5">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onClose();
          }}
          className="ui-spring-btn flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/80 px-3.5 py-1.5 font-display text-xs font-bold text-slate-100 hover:border-amber-400/55 hover:text-amber-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
          <span>ย้อนกลับ</span>
        </button>

        <div className="flex min-w-0 items-center gap-2 text-center">
          <Sparkles className="hidden h-4 w-4 shrink-0 text-amber-300 sm:block" />
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold tracking-wide text-amber-100 sm:text-base">
              สรุปผลการอัญเชิญ · {bannerLabel}
            </h2>
          </div>
          {urCount > 0 && (
            <span className="rounded-full border border-rose-400/70 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200 tabular-nums">
              UR ×{urCount}
            </span>
          )}
          {ssrCount > 0 && (
            <span className="rounded-full border border-amber-400/70 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
              SSR ×{ssrCount}
            </span>
          )}
        </div>

        <div className="ui-obsidian-pill flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold text-sky-200 tabular-nums">
          <CurrencyKitIcon kind="gem" size={16} />
          <span>{gems.toLocaleString()}</span>
        </div>
      </div>

      {/* Center Stage: Vertical Translucent Banner Strips */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-x-auto px-2.5 py-3 sm:px-5 sm:py-4">
        <div
          className={
            isSingle
              ? 'flex h-full max-h-[420px] w-full max-w-[230px] items-stretch justify-center'
              : 'grid h-full max-h-[430px] w-full min-w-[660px] max-w-6xl grid-cols-10 gap-1.5 sm:gap-2'
          }
        >
          {pulls.map((item, idx) => {
            const def = HEROES[item.heroId];
            const rInfo = RARITY_INFO[item.rarity];
            const elKey: ElementType = item.element ?? def?.element ?? 'Light';
            const elInfo = ELEMENT_INFO[elKey];
            const theme = getStripTheme(item.rarity);
            const shardsText = item.shardsGained > 0 ? `+${item.shardsGained}` : '+10';

            return (
              <div
                key={`${item.heroId}-${idx}`}
                style={
                  {
                    '--stagger-i': idx,
                    background: theme.bgGradient,
                  } as React.CSSProperties
                }
                className={`gacha-banner-strip relative flex min-h-0 flex-col items-center justify-between overflow-hidden rounded-xl border px-1 py-2 backdrop-blur-md transition-transform duration-200 hover:-translate-y-1 sm:rounded-2xl sm:px-1.5 sm:py-2.5 ${theme.borderClass}`}
              >
                {/* Top Metallic Hairline Bar */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.topAccent}`}
                />

                {/* Top-to-Bottom Vertical Light Beam (SR / SSR / UR) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 ${
                    theme.hasBeam ? 'gacha-light-beam w-[44%] blur-[6px]' : 'w-[36%] opacity-40 blur-[8px]'
                  }`}
                  style={{ background: theme.beamGradient }}
                />

                {/* Inner Radial Aura Behind Hero */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: theme.coreGlow }}
                />

                {/* Rising Sparkle Particles for SSR & UR */}
                {theme.hasParticles && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    {[0, 1, 2, 3, 4].map((pIdx) => (
                      <span
                        key={pIdx}
                        className="gacha-sparkle-particle absolute rounded-full"
                        style={{
                          width: pIdx % 2 === 0 ? '4px' : '3px',
                          height: pIdx % 2 === 0 ? '4px' : '3px',
                          left: `${16 + ((pIdx * 19 + idx * 7) % 68)}%`,
                          bottom: `${8 + (pIdx * 11) % 30}%`,
                          backgroundColor: theme.particleColors[pIdx % theme.particleColors.length],
                          boxShadow: `0 0 8px ${theme.particleColors[pIdx % theme.particleColors.length]}`,
                          animationDelay: `${(pIdx * 0.42 + idx * 0.13) % 2.2}s`,
                          animationDuration: `${2.1 + (pIdx % 3) * 0.45}s`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Dedicated HeroInfo Portrait Background (No Splash Art) */}
                {def?.heroInfoPortraitUrl && (
                  <>
                    <img
                      src={def.heroInfoPortraitUrl}
                      alt={item.nameThai}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 z-[2] h-full w-full object-cover object-top select-none"
                      style={{ objectPosition: def.heroInfoObjectPosition ?? (isSingle ? '50% 12%' : '48% 12%') }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-[3]"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.12) 28%, rgba(2,6,23,0.08) 64%, rgba(2,6,23,0.9) 100%)',
                      }}
                    />
                  </>
                )}

                {/* Top Section: Rarity Badge + Pixel-Art Element & Role Emblems */}
                <div className="relative z-10 flex w-full flex-col items-center gap-1">
                  <RarityBadge rarity={item.rarity} compact={!isSingle} />
                  <div className="flex items-center gap-1">
                    <div
                      className="flex items-center justify-center rounded-full border border-white/15 bg-slate-950/70 p-0.5"
                      title={`ธาตุ${elInfo.nameThai}`}
                    >
                      <GlowingElementOrb element={elKey} size={isSingle ? 18 : 14} />
                    </div>
                    {def?.role && (
                      <div className="flex items-center justify-center rounded-full border border-white/15 bg-slate-950/70 p-0.5">
                        <RoleEmblem role={def.role} size={isSingle ? 17 : 13} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Center Section: Hero Sprite (when no dedicated HeroInfo portrait is configured) */}
                <div
                  className="relative z-10 flex flex-1 items-center justify-center py-1"
                  style={def?.heroInfoPortraitUrl ? undefined : { filter: theme.spriteGlow }}
                >
                  {!def?.heroInfoPortraitUrl && (
                    <PixelHeroSprite
                      heroId={item.heroId}
                      size={isSingle ? 112 : 58}
                      facing="right"
                      frameCol={SPRITE_COL.IDLE}
                      className="animate-sprite-idle"
                    />
                  )}
                </div>

                {/* Bottom Section: Hero Name + NEW / Duplicate Shard Badge */}
                <div className="relative z-10 flex w-full flex-col items-center gap-1 text-center">
                  <div
                    className={`w-full truncate px-0.5 font-display font-bold leading-tight ${
                      isSingle ? 'text-sm' : 'text-[10px] sm:text-[11px]'
                    } ${rInfo.textClass}`}
                    title={item.nameThai}
                  >
                    {item.nameThai}
                  </div>

                  {item.isNew ? (
                    <span className="inline-flex items-center justify-center rounded-full border border-emerald-300/80 bg-gradient-to-r from-emerald-600/90 to-teal-500/85 px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-white shadow-[0_0_10px_rgba(16,185,129,0.55)]">
                      NEW
                    </span>
                  ) : (
                    <span
                      className="inline-flex max-w-full items-center justify-center truncate rounded-full border border-amber-400/45 bg-slate-950/85 px-1.5 py-0.5 font-display text-[8.5px] font-bold text-amber-200 sm:text-[9px]"
                      title={`แปลงเป็นชิ้นส่วน ${shardsText}`}
                    >
                      แปลงเป็นชิ้นส่วน {shardsText}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Action Bar: Translucent Summon Again x1 & x10 Controls */}
      <div className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/80 px-3 py-2 backdrop-blur-md sm:px-5 sm:py-2.5">
        <div className="hidden text-[11px] text-slate-400 sm:block">
          ฮีโร่ที่ซ้ำถูกแปลงเป็น <strong className="text-amber-300">ชิ้นส่วนฮีโร่ +10</strong> อัตโนมัติสำหรับอัปดาว (0★ → 6★)
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            disabled={gems < 100}
            onClick={() => {
              soundFX.playConfirmChime();
              onSummonAgain(1);
            }}
            className={`ui-spring-btn flex items-center gap-2 rounded-xl border px-3.5 py-2 font-display text-xs font-bold backdrop-blur-md transition-all ${
              gems >= 100
                ? 'border-white/20 bg-slate-900/80 text-slate-100 hover:border-sky-400/70 hover:bg-slate-800/90'
                : 'cursor-not-allowed border-white/5 bg-slate-900/40 text-slate-500 opacity-60'
            }`}
          >
            <span>สุ่มอีกครั้ง x1</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-sky-300 tabular-nums">
              <CurrencyKitIcon kind="gem" size={13} />
              100
            </span>
          </button>

          <button
            type="button"
            disabled={gems < 900}
            onClick={() => {
              soundFX.playConfirmChime();
              onSummonAgain(10);
            }}
            className={`ui-spring-btn ui-gold-sheen flex items-center gap-2 rounded-xl border px-4 py-2 font-display text-xs font-bold backdrop-blur-md transition-all ${
              gems >= 900
                ? 'border-amber-400/80 bg-gradient-to-r from-amber-700/80 via-amber-600/75 to-yellow-600/70 text-amber-50 shadow-[0_0_20px_rgba(251,191,36,0.3)] hover:brightness-110'
                : 'cursor-not-allowed border-white/5 bg-slate-900/40 text-slate-500 opacity-60'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-200" />
            <span>สุ่มอีกครั้ง x10</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] text-amber-200 tabular-nums">
              <CurrencyKitIcon kind="gem" size={13} />
              900
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
