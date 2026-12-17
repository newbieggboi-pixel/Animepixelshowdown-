import React, { memo, useEffect, useRef } from 'react';
import {
  HEROES,
  ELEMENT_INFO,
  RARITY_INFO,
  HERO_ROLE_INFO,
  TRAITS,
  TRAIT_RARITY_INFO,
  type ElementType,
  type RarityType,
  type HeroRole,
} from './data';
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
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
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
            linearSmoothing: true,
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
        className={`block select-none ${className}`}
        style={{
          width: size,
          height: size,
          imageRendering: 'auto',
          filter,
        }}
      />
    );
  }
);
MasterSheetCanvas.displayName = 'MasterSheetCanvas';

export type HeroPortraitSlot = 'turnSkill' | 'heroInfo' | 'sprite';

interface PixelHeroSpriteProps {
  heroId: string;
  size?: number;
  facing?: SpriteFacing;
  frameCol?: SpriteFrameCol;
  attacking?: boolean;
  hitFlash?: boolean;
  silhouette?: boolean;
  silhouetteGlowColor?: string;
  portraitSlot?: HeroPortraitSlot;
  isUltimate?: boolean;
  animated?: boolean;
  className?: string;
}

// Renders real hero sprites from dedicated portrait slots or Master/Standalone Sprite Sheets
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
    portraitSlot = 'sprite',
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

    const slotUrl =
      portraitSlot === 'turnSkill'
        ? hero.turnSkillPortraitUrl
        : portraitSlot === 'heroInfo'
          ? hero.heroInfoPortraitUrl
          : undefined;
    const slotObjectPos =
      portraitSlot === 'turnSkill'
        ? hero.turnSkillObjectPosition ?? '50% 10%'
        : hero.heroInfoObjectPosition ?? '50% 12%';

    if (slotUrl && !silhouette && !hitFlash && !animated) {
      return (
        <img
          src={slotUrl}
          alt={hero.nameThai}
          referrerPolicy="no-referrer"
          draggable={false}
          className={`block h-full w-full object-cover object-top select-none ${className}`}
          style={{
            width: size,
            height: size,
            objectPosition: slotObjectPos,
          }}
        />
      );
    }

    const useZoomCrop = portraitSlot !== 'sprite';

    return (
      <MasterSheetCanvas
        row={hero.spriteRow}
        col={col}
        size={size}
        facing={facing}
        whiteFlash={hitFlash}
        silhouette={silhouette}
        zoomPortrait={useZoomCrop}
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
  showRoleBadge?: boolean;
  portraitSlot?: HeroPortraitSlot;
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
  ({
    heroId,
    size = 56,
    facing = 'right',
    frameCol,
    attacking = false,
    showRarityTag = true,
    showRoleBadge = true,
    portraitSlot = 'heroInfo',
  }) => {
    const hero = HEROES[heroId] ?? HEROES.FireDragonFighter;
    const elem = ELEMENT_INFO[hero.element];
    const roleInfo = HERO_ROLE_INFO[hero.role];
    const frame = RARITY_FRAME_STYLE[hero.rarity];
    // Squad portraits slice each hero's Row at Column 0 (IDLE) unless an explicit frameCol is requested
    const resolvedCol: SpriteFrameCol =
      frameCol !== undefined ? frameCol : attacking ? SPRITE_COL.STRIKE : SPRITE_COL.IDLE;
    const dedicatedSlotUrl =
      portraitSlot === 'turnSkill'
        ? hero.turnSkillPortraitUrl
        : portraitSlot === 'heroInfo'
          ? hero.heroInfoPortraitUrl
          : undefined;
    const dedicatedObjectPos =
      portraitSlot === 'turnSkill'
        ? hero.turnSkillObjectPosition ?? '50% 10%'
        : hero.heroInfoObjectPosition ?? '50% 12%';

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

          {dedicatedSlotUrl && resolvedCol === SPRITE_COL.IDLE ? (
            <img
              src={dedicatedSlotUrl}
              alt={hero.nameThai}
              referrerPolicy="no-referrer"
              draggable={false}
              className="block h-full w-full object-cover object-top select-none"
              style={{
                objectPosition: dedicatedObjectPos,
              }}
            />
          ) : (
            <PixelHeroSprite
              heroId={hero.id}
              size={Math.round(size * 1.06)}
              facing={facing}
              frameCol={resolvedCol}
              portraitSlot={resolvedCol === SPRITE_COL.IDLE ? portraitSlot : 'sprite'}
            />
          )}

          {showRarityTag && (
            <div className="pointer-events-none absolute bottom-0.5 left-0.5 z-10">
              <RarityBadge rarity={hero.rarity} compact />
            </div>
          )}
        </div>

        <span
          className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-md border bg-[#0B0F1E]/95 p-0.5"
          style={{
            borderColor: elem.colorHex,
            boxShadow: `0 0 8px ${elem.colorHex}aa`,
          }}
          title={`ธาตุ${elem.nameThai}`}
        >
          <img
            src={elem.iconUrl}
            alt={`ธาตุ${elem.nameThai}`}
            referrerPolicy="no-referrer"
            style={{ width: 15, height: 15, imageRendering: 'pixelated' }}
            className="pixelated block object-contain select-none"
          />
        </span>

        {showRoleBadge && roleInfo && size >= 28 && (
          <span
            className="pointer-events-none absolute -top-1.5 -left-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-md border bg-[#0B0F1E]/95 p-0.5"
            style={{
              borderColor: roleInfo.colorHex,
              boxShadow: `0 0 8px ${roleInfo.colorHex}88`,
            }}
            title={`สาย${roleInfo.nameThai}`}
          >
            <img
              src={roleInfo.iconUrl}
              alt={roleInfo.nameThai}
              referrerPolicy="no-referrer"
              style={{ width: 14, height: 14, imageRendering: 'pixelated' }}
              className="pixelated block object-contain select-none"
            />
          </span>
        )}
      </div>
    );
  }
);
HeroPortraitFrame.displayName = 'HeroPortraitFrame';

// ==================== REAL PIXEL-ART ELEMENT CREST ICON ====================
export const ElementCrest: React.FC<{
  element: ElementType;
  size?: number;
  className?: string;
}> = memo(({ element, size = 18, className = '' }) => {
  const info = ELEMENT_INFO[element];
  return (
    <img
      src={info.iconUrl}
      alt={`ธาตุ${info.nameThai}`}
      title={`ธาตุ${info.nameThai}`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        filter: `drop-shadow(0 0 5px ${info.colorHex}99)`,
      }}
      className={`pixelated block shrink-0 object-contain select-none ${className}`}
    />
  );
});

ElementCrest.displayName = 'ElementCrest';

// ==================== REAL PIXEL-ART HERO ROLE EMBLEM ====================
export const RoleEmblem: React.FC<{
  role: HeroRole;
  size?: number;
  className?: string;
}> = memo(({ role, size = 18, className = '' }) => {
  const info = HERO_ROLE_INFO[role];
  if (!info) return null;
  return (
    <img
      src={info.iconUrl}
      alt={info.nameThai}
      title={`สาย${info.nameThai} · ${info.combatTraitThai}`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        filter: `drop-shadow(0 0 5px ${info.colorHex}99)`,
      }}
      className={`pixelated block shrink-0 object-contain select-none ${className}`}
    />
  );
});
RoleEmblem.displayName = 'RoleEmblem';

// ==================== REAL PIXEL-ART HERO TRAIT EMBLEM ====================
export const TraitEmblem: React.FC<{
  traitId: string | null | undefined;
  size?: number;
  className?: string;
}> = memo(({ traitId, size = 32, className = '' }) => {
  const trait = traitId ? TRAITS[traitId] : null;
  if (!trait) return null;
  const rInfo = TRAIT_RARITY_INFO[trait.rarity];
  return (
    <img
      src={trait.iconUrl}
      alt={trait.nameThai}
      title={`${trait.nameThai} (${rInfo.nameThai})`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        filter:
          trait.rarity === 'Mythic'
            ? 'drop-shadow(0 0 7px rgba(244,63,94,0.85)) drop-shadow(0 0 4px rgba(250,204,21,0.75))'
            : trait.rarity === 'Legendary'
              ? 'drop-shadow(0 0 6px rgba(251,191,36,0.8))'
              : trait.rarity === 'Epic'
                ? 'drop-shadow(0 0 5px rgba(192,132,252,0.7))'
                : 'drop-shadow(0 0 4px rgba(56,189,248,0.6))',
      }}
      className={`pixelated block shrink-0 object-contain select-none ${className}`}
    />
  );
});
TraitEmblem.displayName = 'TraitEmblem';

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

