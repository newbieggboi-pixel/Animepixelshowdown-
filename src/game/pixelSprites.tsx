import React, { memo, useEffect, useRef } from 'react';
import { HEROES, ELEMENT_INFO, RARITY_INFO, type ElementType, type RarityType } from './data';
import {
  SPRITE_COL,
  spriteSheetManager,
  useSpriteSheetStore,
  type SpriteFacing,
  type SpriteFrameCol,
} from './spriteSheet';
import { bossSpriteSheetManager, useBossSpriteStore } from './bossSpriteSheet';

interface MasterSheetCanvasProps {
  row: number;
  col: SpriteFrameCol;
  size: number;
  facing: SpriteFacing;
  whiteFlash?: boolean;
  silhouette?: boolean;
  enemyShadowTint?: boolean;
  zoomPortrait?: boolean;
  isUltimate?: boolean;
  animated?: boolean;
  filter: string;
  label: string;
  className?: string;
}

// Slices a crisp frame directly from the 15x5 Master Sprite Sheet or Standalone 4x5 Sheet onto a pixelated HTML5 Canvas
const MasterSheetCanvas: React.FC<MasterSheetCanvasProps> = memo(
  ({
    row,
    col,
    size,
    facing,
    whiteFlash = false,
    silhouette = false,
    enemyShadowTint = false,
    zoomPortrait = false,
    isUltimate = false,
    animated = false,
    filter,
    label,
    className = '',
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sheetSnap = useSpriteSheetStore();

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pxSize = Math.max(32, Math.round(size * dpr));
      if (canvas.width !== pxSize || canvas.height !== pxSize) {
        canvas.width = pxSize;
        canvas.height = pxSize;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const drawAt = (tSec: number) => {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // When animated on master sheet, cycle gently between IDLE / WINDUP / STRIKE; on standalone sheets, animate idle/skill frames smoothly
        const cycle = tSec % 2.4;
        const activeCol: SpriteFrameCol = animated
          ? cycle > 1.75
            ? SPRITE_COL.STRIKE
            : cycle > 1.5
              ? SPRITE_COL.WINDUP
              : SPRITE_COL.IDLE
          : col;
        const bobY = animated ? Math.sin(tSec * 4.5) * (canvas.height * 0.028) : 0;

        spriteSheetManager.drawFrame(
          ctx,
          row,
          activeCol,
          canvas.width / 2,
          canvas.height / 2 + bobY,
          canvas.height * 0.92,
          facing,
          {
            whiteFlash,
            silhouette,
            enemyShadowTint,
            zoomPortrait,
            isUltimate: isUltimate || (animated && activeCol === SPRITE_COL.STRIKE),
            animTimeSec: animated ? tSec : undefined,
            animProgress: animated && activeCol === SPRITE_COL.STRIKE ? (cycle - 1.75) / 0.65 : undefined,
            centerCrop: true,
            maxWidth: canvas.width * 0.96,
          }
        );
      };

      if (!animated) {
        drawAt(0);
        return;
      }

      let rafId = 0;
      const startMs = performance.now();
      const loop = (now: number) => {
        drawAt((now - startMs) / 1000);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }, [
      row,
      col,
      size,
      facing,
      whiteFlash,
      silhouette,
      enemyShadowTint,
      zoomPortrait,
      isUltimate,
      animated,
      sheetSnap.version,
    ]);

    return (
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className={`pixelated block select-none ${className}`}
        style={{
          width: size,
          height: size,
          imageRendering: 'pixelated',
          filter,
        }}
      />
    );
  }
);
MasterSheetCanvas.displayName = 'MasterSheetCanvas';

interface PixelHeroSpriteProps {
  heroId: string;
  size?: number;
  facing?: SpriteFacing;
  frameCol?: SpriteFrameCol;
  attacking?: boolean;
  hitFlash?: boolean;
  silhouette?: boolean;
  silhouetteGlowColor?: string;
  zoomPortrait?: boolean;
  isUltimate?: boolean;
  animated?: boolean;
  className?: string;
}

// Renders real hero sprites from the Master Sprite Sheet (Rows 0-14) or Standalone 5-Row Hero Sheets (Row 15+)
export const PixelHeroSprite: React.FC<PixelHeroSpriteProps> = memo(
  ({
    heroId,
    size = 92,
    facing = 'right',
    frameCol,
    attacking = false,
    hitFlash = false,
    silhouette = false,
    silhouetteGlowColor,
    zoomPortrait = false,
    isUltimate = false,
    animated = false,
    className = '',
  }) => {
    const hero = HEROES[heroId] ?? HEROES.FireDragonFighter;
    const col: SpriteFrameCol =
      frameCol !== undefined ? frameCol : attacking ? SPRITE_COL.STRIKE : SPRITE_COL.IDLE;
    const accent = hero.accentHex;
    const isSecret = hero.rarity === 'SECRET';
    const isUR = hero.rarity === 'UR';
    const isSSR = hero.rarity === 'SSR';

    const glowCol = silhouetteGlowColor ?? (isSecret ? '#F43F5E' : isUR ? '#C084FC' : '#F59E0B');
    const filterStyle = silhouette
      ? `drop-shadow(0 0 6px ${glowCol}) drop-shadow(0 0 18px ${glowCol}cc)`
      : hitFlash
        ? 'none'
        : isSecret
          ? `drop-shadow(0 0 10px rgba(244,63,94,0.9)) drop-shadow(0 0 16px rgba(192,132,252,0.75))`
          : isUR
            ? `drop-shadow(0 0 8px ${accent}cc)`
            : isSSR
              ? `drop-shadow(0 0 5px ${accent}99)`
              : 'drop-shadow(0 3px 2px rgba(5,7,14,0.75))';

    return (
      <MasterSheetCanvas
        row={hero.spriteRow}
        col={col}
        size={size}
        facing={facing}
        whiteFlash={hitFlash}
        silhouette={silhouette}
        zoomPortrait={zoomPortrait}
        isUltimate={isUltimate}
        animated={animated}
        filter={filterStyle}
        label={hero.nameThai}
        className={className}
      />
    );
  }
);
PixelHeroSprite.displayName = 'PixelHeroSprite';

interface PixelEnemySpriteProps {
  spriteRow: number;
  accentHex: string;
  isBoss?: boolean;
  size?: number;
  facing?: SpriteFacing;
  frameCol?: SpriteFrameCol;
  attacking?: boolean;
  hitFlash?: boolean;
}

// Renders enemy sprites directly from the Master Sprite Sheet flipped facing left
export const PixelEnemySprite: React.FC<PixelEnemySpriteProps> = memo(
  ({
    spriteRow,
    accentHex,
    isBoss = false,
    size = 86,
    facing = 'left',
    frameCol,
    attacking = false,
    hitFlash = false,
  }) => {
    const col: SpriteFrameCol =
      frameCol !== undefined ? frameCol : attacking ? SPRITE_COL.STRIKE : SPRITE_COL.IDLE;
    const filterStyle = hitFlash
      ? 'none'
      : isBoss
        ? `drop-shadow(0 0 12px ${accentHex})`
        : 'drop-shadow(0 3px 3px rgba(5,7,14,0.8))';

    return (
      <MasterSheetCanvas
        row={spriteRow}
        col={col}
        size={size}
        facing={facing}
        whiteFlash={hitFlash}
        enemyShadowTint
        filter={filterStyle}
        label={isBoss ? 'บอสอสูร' : 'อสูรศัตรู'}
      />
    );
  }
);
PixelEnemySprite.displayName = 'PixelEnemySprite';

// Ornate Rarity Portrait Frame + Glowing Element Badge slicing hero Row at Column 0 (IDLE)
interface HeroPortraitFrameProps {
  heroId: string;
  size?: number;
  facing?: SpriteFacing;
  frameCol?: SpriteFrameCol;
  attacking?: boolean;
  showRarityTag?: boolean;
}

// Custom Geometric SVG Rarity Crest Badge (Zero Emojis)
export const RarityBadge: React.FC<{ rarity: RarityType; compact?: boolean }> = memo(
  ({ rarity, compact = false }) => {
    const info = RARITY_INFO[rarity];
    const iconSize = compact ? 10 : 12;

    const bgStyle: React.CSSProperties =
      rarity === 'SECRET'
        ? {
            background: 'linear-gradient(135deg, #4C0519 0%, #BE123C 38%, #7E22CE 74%, #F59E0B 100%)',
            borderColor: '#FDA4AF',
            color: '#FEF08A',
            boxShadow: '0 0 14px rgba(244,63,94,0.8), 0 0 8px rgba(168,85,247,0.65)',
          }
        : rarity === 'UR'
          ? {
              background: 'linear-gradient(135deg, #F43F5E 0%, #A855F7 55%, #E879F9 100%)',
              borderColor: '#F5D0FE',
              color: '#FFFFFF',
              boxShadow: '0 0 10px rgba(244,63,94,0.65)',
            }
          : rarity === 'SSR'
            ? {
                background: 'linear-gradient(135deg, #D97706 0%, #F59E0B 50%, #FDE047 100%)',
                borderColor: '#FEF08A',
                color: '#1C1003',
                boxShadow: '0 0 8px rgba(245,158,11,0.55)',
              }
            : rarity === 'SR'
              ? {
                  background: 'linear-gradient(135deg, #059669 0%, #10B981 55%, #38BDF8 100%)',
                  borderColor: '#6EE7B7',
                  color: '#041B15',
                  boxShadow: '0 0 7px rgba(16,185,129,0.45)',
                }
              : {
                  background: 'linear-gradient(135deg, #475569 0%, #94A3B8 100%)',
                  borderColor: '#CBD5E1',
                  color: '#0F172A',
                };

    return (
      <span
        className={`inline-flex items-center gap-1 rounded-[3px] border font-mono font-black tracking-tight select-none ${
          compact ? 'px-1 py-[1px] text-[9px] leading-none' : 'px-1.5 py-0.5 text-[10px] leading-none'
        }`}
        style={bgStyle}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 16 16" aria-hidden="true">
          {rarity === 'SECRET' ? (
            <path
              d="M1.5 12.5L3 4.5L6.5 7.8L8 2.2L9.5 7.8L13 4.5L14.5 12.5H1.5ZM3 13.8H13V15H3V13.8Z"
              fill="currentColor"
            />
          ) : rarity === 'UR' ? (
            <polygon
              points="8,1 10.4,5.6 15.2,6.4 11.6,9.8 12.6,14.8 8,12.2 3.4,14.8 4.4,9.8 0.8,6.4 5.6,5.6"
              fill="currentColor"
            />
          ) : rarity === 'SSR' ? (
            <polygon
              points="8,1 10.2,5.8 15,8 10.2,10.2 8,15 5.8,10.2 1,8 5.8,5.8"
              fill="currentColor"
            />
          ) : rarity === 'SR' ? (
            <polygon points="8,1.5 14,5 14,11 8,14.5 2,11 2,5" fill="currentColor" />
          ) : (
            <polygon points="8,2 14,8 8,14 2,8" fill="currentColor" />
          )}
        </svg>
        <span>{info.label}</span>
      </span>
    );
  }
);
RarityBadge.displayName = 'RarityBadge';

const RARITY_FRAME_STYLE: Record<
  RarityType,
  { outer: string; inner: string; bg: string; rivet: string; glow: string }
> = {
  R: {
    outer: 'linear-gradient(135deg, #CBD5E1, #94A3B8, #64748B)',
    inner: '#475569',
    bg: 'radial-gradient(circle at 50% 35%, rgba(148,163,184,0.28), #0C101C 78%)',
    rivet: '#E2E8F0',
    glow: '0 0 8px rgba(148,163,184,0.35)',
  },
  SR: {
    outer: 'linear-gradient(135deg, #34D399, #10B981, #38BDF8)',
    inner: '#065F46',
    bg: 'radial-gradient(circle at 50% 35%, rgba(16,185,129,0.34), rgba(56,189,248,0.12) 55%, #09131C 82%)',
    rivet: '#6EE7B7',
    glow: '0 0 11px rgba(16,185,129,0.48)',
  },
  SSR: {
    outer: 'linear-gradient(135deg, #FDE047, #F59E0B, #D97706)',
    inner: '#92400E',
    bg: 'radial-gradient(circle at 50% 35%, rgba(245,158,11,0.42), #181008 78%)',
    rivet: '#FEF08A',
    glow: '0 0 14px rgba(245,158,11,0.58)',
  },
  UR: {
    outer: 'linear-gradient(135deg, #F43F5E 0%, #A855F7 50%, #E879F9 100%)',
    inner: '#F43F5E',
    bg: 'radial-gradient(circle at 50% 35%, rgba(244,63,94,0.42), rgba(168,85,247,0.32) 48%, #14081E 82%)',
    rivet: '#F5D0FE',
    glow: '0 0 18px rgba(244,63,94,0.68), inset 0 0 10px rgba(168,85,247,0.5)',
  },
  SECRET: {
    outer: 'linear-gradient(135deg, #F43F5E 0%, #F59E0B 35%, #7E22CE 70%, #BE123C 100%)',
    inner: '#F43F5E',
    bg: 'radial-gradient(circle at 50% 35%, rgba(225,29,72,0.52), rgba(126,34,206,0.38) 48%, #0E0514 84%)',
    rivet: '#FDE047',
    glow: '0 0 22px rgba(244,63,94,0.82), 0 0 12px rgba(168,85,247,0.65), inset 0 0 12px rgba(251,191,36,0.38)',
  },
};

export const HeroPortraitFrame: React.FC<HeroPortraitFrameProps> = memo(
  ({ heroId, size = 56, facing = 'right', frameCol, attacking = false, showRarityTag = true }) => {
    const hero = HEROES[heroId] ?? HEROES.FireDragonFighter;
    const elem = ELEMENT_INFO[hero.element];
    const frame = RARITY_FRAME_STYLE[hero.rarity];
    // Squad portraits slice each hero's Row at Column 0 (IDLE) unless an explicit frameCol is requested
    const resolvedCol: SpriteFrameCol =
      frameCol !== undefined ? frameCol : attacking ? SPRITE_COL.STRIKE : SPRITE_COL.IDLE;

    return (
      <div
        className="relative shrink-0 rounded-md p-[2px]"
        style={{
          width: size + 8,
          height: size + 8,
          background: frame.outer,
          boxShadow: frame.glow,
        }}
      >
        <div
          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[4px] border"
          style={{
            borderColor: frame.inner,
            background: frame.bg,
          }}
        >
          <span
            className="pointer-events-none absolute top-0.5 left-0.5 z-10 h-1 w-1"
            style={{ backgroundColor: frame.rivet }}
          />
          <span
            className="pointer-events-none absolute top-0.5 right-0.5 z-10 h-1 w-1"
            style={{ backgroundColor: frame.rivet }}
          />
          <span
            className="pointer-events-none absolute bottom-0.5 left-0.5 z-10 h-1 w-1"
            style={{ backgroundColor: frame.rivet }}
          />
          <span
            className="pointer-events-none absolute right-0.5 bottom-0.5 z-10 h-1 w-1"
            style={{ backgroundColor: frame.rivet }}
          />

          <PixelHeroSprite
            heroId={hero.id}
            size={Math.round(size * 1.06)}
            facing={facing}
            frameCol={resolvedCol}
            zoomPortrait={resolvedCol === SPRITE_COL.IDLE}
          />

          {showRarityTag && (
            <div className="pointer-events-none absolute bottom-0.5 left-0.5 z-10">
              <RarityBadge rarity={hero.rarity} compact />
            </div>
          )}
        </div>

        <span
          className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-sm border bg-[#0E1324] text-[10px] font-bold leading-none"
          style={{
            borderColor: elem.colorHex,
            color: elem.colorHex,
            boxShadow: `0 0 8px ${elem.colorHex}`,
          }}
          title={`ธาตุ${elem.nameThai}`}
        >
          {elem.nameThai.charAt(0)}
        </span>
      </div>
    );
  }
);
HeroPortraitFrame.displayName = 'HeroPortraitFrame';

// ==================== ZERO-EMOJI CUSTOM GEOMETRIC ELEMENT CREST (SVG) ====================
export const ElementCrest: React.FC<{
  element: ElementType;
  size?: number;
  className?: string;
}> = memo(({ element, size = 18, className = '' }) => {
  const color = ELEMENT_INFO[element].colorHex;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label={`ธาตุ${ELEMENT_INFO[element].nameThai}`}
      className={`shrink-0 ${className}`}
    >
      {element === 'Fire' && (
        <>
          <path
            d="M12 2C12 2 18.5 7.4 18.5 13.4C18.5 17.5 15.6 21 12 21C8.4 21 5.5 17.5 5.5 13.4C5.5 10.6 7.2 8.2 8.8 6.8C8.6 8.8 9.6 9.9 10.4 10.2C10.1 7.2 12 2 12 2Z"
            fill={color}
            stroke="#FEF08A"
            strokeWidth="1.2"
          />
          <path
            d="M12 11.2C13.8 13.1 14.6 14.8 14.6 16.5C14.6 18 13.4 19.2 12 19.2C10.6 19.2 9.4 18 9.4 16.5C9.4 14.8 10.4 13.1 12 11.2Z"
            fill="#FEF08A"
          />
        </>
      )}
      {element === 'Water' && (
        <>
          <path
            d="M12 2.4L18.2 12.1C19.6 14.4 18.8 17.8 16.6 19.6C14.2 21.5 9.8 21.5 7.4 19.6C5.2 17.8 4.4 14.4 5.8 12.1L12 2.4Z"
            fill={color}
            stroke="#E0F2FE"
            strokeWidth="1.2"
          />
          <path
            d="M9.5 14.5C9.5 16.2 10.8 17.6 12.6 17.6"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </>
      )}
      {element === 'Wind' && (
        <>
          <path
            d="M4 9.5H15.2C17.1 9.5 18.5 8.2 18.5 6.5C18.5 4.9 17.2 3.8 15.6 3.8C14.2 3.8 13.2 4.7 13 5.8"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M3 13.5H18.2C20 13.5 21 14.7 21 16.2C21 17.8 19.8 19 18.2 19C16.8 19 15.8 18.1 15.5 17"
            stroke="#A7F3D0"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M6.5 17.2H12.5"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {element === 'Light' && (
        <>
          <polygon
            points="12,1.5 14.4,8.6 21.8,12 14.4,15.4 12,22.5 9.6,15.4 2.2,12 9.6,8.6"
            fill={color}
            stroke="#FEF9C3"
            strokeWidth="1.1"
          />
          <circle cx="12" cy="12" r="2.7" fill="#FFFFFF" />
        </>
      )}
      {element === 'Dark' && (
        <>
          <circle cx="12" cy="12" r="8.2" fill="#1B0A2E" stroke={color} strokeWidth="1.8" />
          <path
            d="M15.4 5.8C11.8 6.4 9.3 9.7 9.9 13.4C10.4 16.5 13 18.7 16 18.8C12.3 20.6 7.8 18.7 6.3 14.8C4.8 10.9 6.8 6.5 10.7 5.2C12.3 4.7 14 4.9 15.4 5.8Z"
            fill={color}
          />
          <circle cx="16.5" cy="9.2" r="1.4" fill="#F43F5E" />
        </>
      )}
    </svg>
  );
});
ElementCrest.displayName = 'ElementCrest';

// ==================== LIVE 1x5 ELEMENTAL BOSS SPRITE PREVIEW (ANIMATED IDLE) ====================
export const BossIdlePreview: React.FC<{
  element: ElementType;
  size?: number;
  frameCol?: SpriteFrameCol;
  facing?: SpriteFacing;
  animated?: boolean;
  className?: string;
}> = memo(({ element, size = 108, frameCol = 0, facing = 'left', animated = true, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bossSnap = useBossSpriteStore();
  const color = ELEMENT_INFO[element].colorHex;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.max(48, Math.round(size * 1.15 * dpr));
    const pxH = Math.max(48, Math.round(size * dpr));
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();

    const draw = (now: number) => {
      const t = (now - startMs) / 1000;
      ctx.clearRect(0, 0, pxW, pxH);
      ctx.imageSmoothingEnabled = false;

      const breathY = animated && frameCol === 0 ? 1 + Math.sin(t * 2.8) * 0.038 : 1;
      const floatY = animated && frameCol === 0 ? Math.sin(t * 2.2) * 2.2 * dpr : 0;

      // Ground elemental boss aura ring
      ctx.save();
      const auraGrad = ctx.createRadialGradient(
        pxW / 2,
        pxH * 0.82,
        pxW * 0.04,
        pxW / 2,
        pxH * 0.82,
        pxW * 0.42
      );
      auraGrad.addColorStop(0, `${color}66`);
      auraGrad.addColorStop(0.65, `${color}22`);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(pxW / 2, pxH * 0.82, pxW * 0.42, pxH * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Anchor breathing cleanly at bottom feet
      const footY = pxH * 0.86;
      ctx.translate(pxW / 2, footY);
      ctx.scale(1, breathY);
      ctx.translate(-pxW / 2, -footY);

      bossSpriteSheetManager.drawBossFrame(
        ctx,
        element,
        frameCol,
        pxW / 2,
        pxH * 0.49 + floatY,
        pxH * 0.84,
        facing,
        {
          centerCrop: true,
          maxWidth: pxW * 0.94,
        }
      );
      ctx.restore();

      if (animated) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [element, size, frameCol, facing, animated, color, bossSnap.version]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`บอสธาตุ${ELEMENT_INFO[element].nameThai}`}
      className={`pixelated block select-none ${className}`}
      style={{
        width: Math.round(size * 1.15),
        height: size,
        imageRendering: 'pixelated',
        filter: `drop-shadow(0 0 10px ${color}88)`,
      }}
    />
  );
});
BossIdlePreview.displayName = 'BossIdlePreview';

