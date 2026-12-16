import React, { useEffect, useMemo, useRef } from 'react';
import {
  HEROES,
  HERO_CUTIN_ASSETS,
  ELEMENT_INFO,
  type RarityType,
} from '../game/data';
import { PixelHeroSprite } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/soundEngine';

export type DiagonalCutInMode = 'gacha' | 'evolution';

interface DiagonalCutInOverlayProps {
  heroId: string;
  mode: DiagonalCutInMode;
  onComplete: () => void;
}

const LEFT_DIAGONAL_CLIP = 'polygon(0 0, 72% 0, 42% 100%, 0 100%)';
const RIGHT_DIAGONAL_CLIP = 'polygon(72% 0, 100% 0, 100% 100%, 42% 100%)';

const ENERGY_STREAKS = [
  { top: '12%', width: '82%', height: 2, delay: '0ms', duration: '360ms' },
  { top: '26%', width: '94%', height: 3, delay: '60ms', duration: '310ms' },
  { top: '42%', width: '76%', height: 2, delay: '120ms', duration: '340ms' },
  { top: '58%', width: '98%', height: 3, delay: '35ms', duration: '295ms' },
  { top: '74%', width: '85%', height: 2, delay: '150ms', duration: '330ms' },
  { top: '87%', width: '68%', height: 2, delay: '90ms', duration: '350ms' },
];

const PIXEL_TRAIL_PARTICLES = [
  { left: '22%', bottom: '18%', size: 6, delay: '0ms', duration: '700ms' },
  { left: '36%', bottom: '12%', size: 4, delay: '90ms', duration: '640ms' },
  { left: '49%', bottom: '24%', size: 7, delay: '150ms', duration: '760ms' },
  { left: '61%', bottom: '14%', size: 5, delay: '45ms', duration: '620ms' },
  { left: '72%', bottom: '22%', size: 6, delay: '190ms', duration: '680ms' },
  { left: '83%', bottom: '16%', size: 4, delay: '110ms', duration: '600ms' },
  { left: '42%', bottom: '32%', size: 5, delay: '230ms', duration: '720ms' },
  { left: '66%', bottom: '28%', size: 5, delay: '75ms', duration: '660ms' },
];

/**
 * Gacha & Evolution Exclusive Diagonal Split-Screen Reveal Overlay (UR & SECRET Heroes Only).
 *
 * Strict Art Routing Rule:
 * - Original AI-Created Heroes (Fenghuang, LinYuexin, AureliaEmpress): Anime Splash Art in left diagonal slash banner
 *   + animated 2D Pixel-Art Sprite on right panel.
 * - Anime-Inspired Heroes (Lelouch, Goku God, GOKU UI, Astraea, etc.): NO splash art; crisp zoomed-in upper-body
 *   Pixel-Art Sprite (`image-rendering: pixelated`) in left diagonal slash banner + full-body animated 2D Pixel-Art Sprite on right.
 */
export const DiagonalCutInOverlay: React.FC<DiagonalCutInOverlayProps> = ({
  heroId,
  mode,
  onComplete,
}) => {
  const hero = HEROES[heroId];
  const completedRef = useRef(false);

  const rarity: RarityType = hero?.rarity ?? 'UR';
  const isSecret = rarity === 'SECRET';
  const cutInAsset = HERO_CUTIN_ASSETS[heroId];
  const elemInfo = hero ? ELEMENT_INFO[hero.element] : ELEMENT_INFO.Light;

  const palette = useMemo(() => {
    if (cutInAsset) {
      return {
        primary: cutInAsset.primaryHex,
        secondary: cutInAsset.secondaryHex,
        glow: cutInAsset.glowHex,
      };
    }
    if (isSecret) {
      return {
        primary: '#9333EA',
        secondary: '#F43F5E',
        glow: '#FDE047',
      };
    }
    return {
      primary: elemInfo.colorHex,
      secondary: '#A855F7',
      glow: '#FEF08A',
    };
  }, [cutInAsset, isSecret, elemInfo.colorHex]);

  useEffect(() => {
    completedRef.current = false;
    soundFX.playAnimeCutInImpact(rarity);
  }, [heroId, mode, rarity]);

  if (!hero) return null;

  // Strictly route ONLY original AI-created characters with dedicated splashUrl to Anime Splash Art
  const useSplashArt = Boolean(cutInAsset?.useSplashArt && cutInAsset.splashUrl);
  const splashUrl = useSplashArt ? cutInAsset?.splashUrl ?? null : null;
  const displayHeadline = cutInAsset?.displayNameEn ?? hero.nameThai;
  const showThaiSubname = cutInAsset?.displayNameEn && cutInAsset.displayNameEn !== hero.nameThai;

  const handleDismiss = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundFX.playUiClick();
    onComplete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${hero.nameThai} Gacha Reveal`}
      onClick={handleDismiss}
      className="fixed inset-0 z-[94] cursor-pointer overflow-hidden bg-[#04050D] select-none animate-cutin-shake"
    >
      {/* Initial Full-Screen White-Gold Impact Flash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-50 animate-cutin-flash"
        style={{
          background: isSecret
            ? 'radial-gradient(circle at 40% 45%, rgba(255,255,255,0.96) 0%, rgba(224,231,255,0.85) 35%, rgba(168,85,247,0.45) 75%, transparent 100%)'
            : 'radial-gradient(circle at 40% 45%, rgba(255,255,255,0.95) 0%, rgba(254,240,138,0.82) 38%, rgba(244,63,94,0.42) 75%, transparent 100%)',
        }}
      />

      {/* ==================== LEFT DIAGONAL SLASH BANNER (polygon(0 0, 72% 0, 42% 100%, 0 100%)) ==================== */}
      <div
        className="absolute inset-0 z-10 overflow-hidden animate-cutin-slash-left"
        style={{
          clipPath: LEFT_DIAGONAL_CLIP,
          background: `radial-gradient(circle at 34% 44%, ${palette.primary}70 0%, #110B22 56%, #04050D 100%)`,
        }}
      >
        {splashUrl ? (
          /* Original AI-Created Hero: Dedicated Anime Splash Art */
          <img
            src={splashUrl}
            alt={hero.nameThai}
            referrerPolicy="no-referrer"
            className="h-full w-[76%] object-cover animate-cutin-art-pan"
            style={{
              objectPosition: cutInAsset?.splashObjectPosition ?? '50% 18%',
              filter: cutInAsset?.splashFilter,
            }}
          />
        ) : (
          /* Anime-Inspired Hero: Crisp Zoomed-In Upper-Body Pixel-Art Sprite (NO Splash Illustration) */
          <div className="relative flex h-full w-[64%] items-center justify-center overflow-hidden">
            {/* Layered Elemental Halos & Comic Impact Burst */}
            <div
              className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-3xl opacity-60 sm:h-[520px] sm:w-[520px]"
              style={{
                background: `radial-gradient(circle, ${palette.glow} 0%, ${palette.primary} 48%, transparent 74%)`,
              }}
            />
            <div
              className="pointer-events-none absolute h-[280px] w-[280px] rounded-full border-2 opacity-60 sm:h-[360px] sm:w-[360px]"
              style={{
                borderColor: `${palette.glow}bb`,
                boxShadow: `0 0 42px ${palette.primary}, inset 0 0 36px ${palette.secondary}`,
                animation: 'cutInAuraPulse 0.6s ease-in-out infinite',
              }}
            />
            {/* Zoomed-in Crisp Upper-Body Pixel-Art Close-Up (image-rendering: pixelated) */}
            <div
              className="pixelated relative translate-y-12 scale-[2.7] sm:translate-y-16 sm:scale-[3.5]"
              style={{
                imageRendering: 'pixelated',
                filter: `drop-shadow(0 0 18px ${palette.primary}) drop-shadow(0 12px 24px rgba(0,0,0,0.92))`,
              }}
            >
              <PixelHeroSprite
                heroId={hero.id}
                size={140}
                facing="right"
                frameCol={SPRITE_COL.STRIKE}
                zoomPortrait
                isUltimate
              />
            </div>
          </div>
        )}

        {/* Dynamic Diagonal Speed-Lines + Contrast Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(125deg, rgba(4,5,13,0.44) 0%, transparent 32%, transparent 62%, ${palette.primary}44 100%)`,
          }}
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-75">
          {ENERGY_STREAKS.map((line, idx) => (
            <div
              key={idx}
              className="absolute left-0"
              style={{
                top: line.top,
                width: line.width,
                height: line.height,
                background: `linear-gradient(90deg, transparent 0%, ${palette.glow}bb 52%, #FFFFFF 100%)`,
                animation: `cutInSpeedLine ${line.duration} linear ${line.delay} infinite`,
              }}
            />
          ))}
        </div>

        {/* Bottom-Left Tagline Strip */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pt-10 pb-4 sm:px-8 sm:pb-6"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,5,13,0) 0%, rgba(4,5,13,0.82) 55%, rgba(4,5,13,0.96) 100%)',
          }}
        >
          <div
            className="max-w-[44%] font-mono text-[10px] font-black tracking-[0.2em] uppercase sm:text-xs"
            style={{
              color: palette.glow,
              textShadow: `0 1px 6px #000, 0 0 12px ${palette.primary}`,
            }}
          >
            {cutInAsset?.taglineThai ?? (isSecret ? 'SECRET AWAKENED LEGEND' : 'ULTRA RARE LEGEND')}
          </div>
        </div>
      </div>

      {/* ==================== RIGHT-HAND CLEAN PIXEL SPRITE & TOP-RIGHT TYPOGRAPHY PANEL ==================== */}
      <div
        className="absolute inset-0 z-20 overflow-hidden animate-cutin-slash-right"
        style={{
          clipPath: RIGHT_DIAGONAL_CLIP,
          background: isSecret
            ? `radial-gradient(circle at 78% 58%, ${palette.primary}4d 0%, #100920 52%, #05060F 100%)`
            : `radial-gradient(circle at 78% 58%, ${palette.primary}42 0%, #110E24 54%, #05060F 100%)`,
        }}
      >
        {/* Subtle Halftone / Diagonal Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `repeating-linear-gradient(-45deg, ${palette.glow}33 0px, ${palette.glow}33 1px, transparent 1px, transparent 14px)`,
          }}
        />

        {/* Rising Glowing Pixel Particle Trails */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[56%] overflow-hidden">
          {PIXEL_TRAIL_PARTICLES.map((sp, idx) => (
            <span
              key={idx}
              className="pixelated absolute block"
              style={{
                left: sp.left,
                bottom: sp.bottom,
                width: sp.size,
                height: sp.size,
                backgroundColor: idx % 2 === 0 ? '#FFFFFF' : palette.glow,
                boxShadow: `0 0 10px ${palette.primary}, 0 0 18px ${palette.glow}`,
                animation: `cutInSparkRise ${sp.duration} linear ${sp.delay} infinite`,
              }}
            />
          ))}
        </div>

        {/* Right-Panel Content: Top-Right Hero Typography NEATLY ABOVE Animated Full-Body Pixel Sprite */}
        <div className="pointer-events-none absolute inset-y-0 right-0 flex w-[50%] flex-col items-center justify-between px-4 pt-6 pb-16 text-center sm:w-[45%] sm:px-8 sm:pt-10 sm:pb-20">
          {/* TOP-RIGHT AREA: Clean Hero Name Typography + Title + Element Tag */}
          <div className="flex w-full flex-col items-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-3 py-0.5 backdrop-blur-sm">
              <img
                src={elemInfo.iconUrl}
                alt={elemInfo.nameThai}
                referrerPolicy="no-referrer"
                className="pixelated h-4 w-4 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="font-mono text-[10px] font-black tracking-wider text-amber-200 uppercase sm:text-xs">
                {mode === 'evolution' ? 'EVOLUTION AWAKENING' : 'LEGENDARY SUMMON'} · ธาตุ{elemInfo.nameThai}
              </span>
            </div>

            <h2
              className="mt-2.5 font-display text-3xl leading-tight font-black tracking-wide text-white sm:text-5xl"
              style={{
                textShadow: `0 3px 0 #05070E, 0 0 22px ${palette.primary}, 0 0 36px ${palette.secondary}`,
              }}
            >
              {displayHeadline}
            </h2>

            {showThaiSubname && (
              <div className="mt-0.5 font-display text-base font-extrabold text-[#FFF2CC] sm:text-xl">
                {hero.nameThai}
              </div>
            )}

            <div
              className="mt-1 font-display text-xs font-bold tracking-wide sm:text-sm"
              style={{ color: palette.glow, textShadow: '0 2px 6px #000' }}
            >
              — {hero.titleThai} —
            </div>
          </div>

          {/* CENTER-RIGHT / LOWER-RIGHT: Full-Body Animated 2D Pixel-Art Sprite Standing Cleanly */}
          <div className="relative my-auto flex flex-col items-center justify-center">
            <div
              className="absolute h-32 w-32 rounded-full border-2 sm:h-44 sm:w-44"
              style={{
                borderColor: `${palette.glow}bb`,
                boxShadow: `0 0 38px ${palette.primary}cc, inset 0 0 24px ${palette.secondary}88`,
                animation: 'cutInAuraPulse 0.55s ease-in-out infinite',
              }}
            />
            <div
              className="absolute h-24 w-24 rounded-full blur-xl opacity-70 sm:h-32 sm:w-32"
              style={{ backgroundColor: palette.primary }}
            />
            <div
              className="pixelated relative z-10 drop-shadow-[0_12px_26px_rgba(0,0,0,0.88)]"
              style={{ imageRendering: 'pixelated' }}
            >
              <PixelHeroSprite
                heroId={hero.id}
                size={148}
                facing="left"
                frameCol={SPRITE_COL.IDLE}
                isUltimate
              />
            </div>

            {/* Pedestal Shadow + Ultimate Skill Pill */}
            <div
              className="-mt-2 h-3 w-28 rounded-full blur-sm"
              style={{ background: `radial-gradient(ellipse, ${palette.glow}aa 0%, transparent 72%)` }}
            />
            <div
              className="mt-3 max-w-full rounded-xl border px-3.5 py-1.5 backdrop-blur-sm"
              style={{
                borderColor: `${palette.glow}80`,
                background: `linear-gradient(135deg, rgba(8,10,22,0.92), ${palette.primary}38)`,
                boxShadow: `0 0 18px ${palette.primary}55`,
              }}
            >
              <div className="font-mono text-[9px] font-bold tracking-widest text-slate-300 uppercase">
                ULTIMATE SKILL
              </div>
              <div className="truncate font-display text-xs font-extrabold text-[#FFF2CC] sm:text-sm">
                {hero.ultimateNameThai}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== BLAZING DIAGONAL SLASH SEAM LINE (72%,0 -> 42%,100%) ==================== */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      >
        <defs>
          <linearGradient id="cutin-seam-grad" x1="72%" y1="0%" x2="42%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor={palette.glow} />
            <stop offset="70%" stopColor={palette.primary} />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <line
          x1="72"
          y1="0"
          x2="42"
          y2="100"
          stroke={palette.primary}
          strokeWidth="2.4"
          opacity="0.65"
        />
        <line
          x1="72"
          y1="0"
          x2="42"
          y2="100"
          stroke="url(#cutin-seam-grad)"
          strokeWidth="0.9"
          className="animate-cutin-seam"
        />
      </svg>

      {/* ==================== TOP-LEFT CORNER: DIAMOND / PRISMATIC IRIDESCENT UR / SECRET BADGE ==================== */}
      <div className="pointer-events-none absolute top-4 left-4 z-40 sm:top-7 sm:left-8 animate-cutin-emblem-slam">
        <div className="relative inline-flex items-center gap-3">
          {/* Glowing Prismatic Conic-Gradient Diamond Crest */}
          <div className="relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
            <div
              className="absolute inset-0 rotate-45 rounded-xl p-[3px] shadow-[0_0_32px_rgba(251,191,36,0.75),0_0_52px_rgba(244,63,94,0.65)]"
              style={{
                background:
                  'conic-gradient(from 0deg, #FDE047, #F43F5E, #A855F7, #38BDF8, #34D399, #FBBF24, #FDE047)',
              }}
            >
              <div className="h-full w-full rounded-[9px] bg-[#0B0718]" />
            </div>
            {/* Inner Prismatic Glow */}
            <div
              className="absolute inset-2 rotate-45 rounded-lg opacity-85"
              style={{
                background: isSecret
                  ? 'linear-gradient(135deg, #3B0764 0%, #BE123C 50%, #F59E0B 100%)'
                  : 'linear-gradient(135deg, #4C0519 0%, #E11D48 45%, #A855F7 78%, #F59E0B 100%)',
              }}
            />
            <span
              className="relative z-10 bg-gradient-to-b from-white via-[#FFF2CC] to-amber-300 bg-clip-text font-display text-2xl font-black tracking-tight text-transparent sm:text-3xl"
              style={{ filter: 'drop-shadow(0 2px 0 rgba(0,0,0,0.95))' }}
            >
              {isSecret ? 'SEC' : 'UR'}
            </span>
          </div>

          {/* Prismatic Iridescent Rarity Pill Plate */}
          <div
            className="rounded-xl p-[2.5px] shadow-[0_0_28px_rgba(251,191,36,0.55),0_0_46px_rgba(168,85,247,0.55)]"
            style={{
              background:
                'conic-gradient(from 45deg, #FEF08A, #F43F5E, #C084FC, #38BDF8, #F59E0B, #FEF08A)',
            }}
          >
            <div className="flex flex-col items-start rounded-[9.5px] bg-gradient-to-r from-[#140B26]/95 via-[#1C0D2E]/95 to-[#0B0917]/95 px-4 py-1.5 sm:px-5 sm:py-2">
              <span className="font-mono text-[9px] font-black tracking-[0.28em] text-amber-200 uppercase sm:text-[10px]">
                {isSecret ? 'MYTHIC SECRET TIER' : 'ULTRA RARE TIER'}
              </span>
              <span
                className="bg-gradient-to-r from-amber-200 via-white to-fuchsia-200 bg-clip-text font-display text-2xl leading-none font-black tracking-wider text-transparent sm:text-4xl"
                style={{ filter: 'drop-shadow(0 2px 0 rgba(0,0,0,0.9))' }}
              >
                {isSecret ? 'SECRET' : 'UR'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== BOTTOM-RIGHT SKIP / CONTINUE INDICATOR ==================== */}
      <div className="pointer-events-none absolute right-4 bottom-4 z-40 sm:right-7 sm:bottom-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-slate-950/80 px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#FFF2CC] shadow-[0_6px_22px_rgba(0,0,0,0.8)] backdrop-blur-md">
          <span
            className="h-2 w-2 animate-ping rounded-full"
            style={{ backgroundColor: palette.glow }}
          />
          <span>แตะเพื่อข้าม · แตะหน้าจอเพื่อดำเนินการต่อ</span>
        </div>
      </div>
    </div>
  );
};
