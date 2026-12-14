import React, { memo, useEffect, useRef } from 'react';
import { ELEMENT_INFO, type ElementType, type GearSlot, type HeroDefinition } from '../game/data';
import {
  DEFAULT_UI_KIT_URL,
  UI_KIT_REF_H,
  UI_KIT_REF_W,
  UI_KIT_SLICES,
  useUiKitTexture,
  type UiKitSliceKey,
} from '../game/uiKitTexture';
import {
  ITEM_SHEET_SLICES,
  itemSheetRegistry,
  useItemSheetTexture,
  type ItemSheetSliceKey,
} from '../game/itemSheetTexture';

export const UI_KIT_ATLAS_URL = DEFAULT_UI_KIT_URL;

// ==================== 0. CORE PIXEL-ACCURATE <canvas> SLICER ====================
export const UiKitSlice: React.FC<{
  slice: UiKitSliceKey;
  width?: number;
  height?: number;
  fit?: 'contain' | 'cover';
  className?: string;
  alt?: string;
}> = memo(({ slice, width, height, fit = 'contain', className = '', alt }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { image, loaded, version } = useUiKitTexture();
  const rect = UI_KIT_SLICES[slice];

  const targetW = width ?? rect.w;
  const targetH = height ?? Math.round((targetW * rect.h) / rect.w);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image || !loaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(targetW * dpr));
    const ch = Math.max(1, Math.round(targetH * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const scaleX = image.naturalWidth / UI_KIT_REF_W;
    const scaleY = image.naturalHeight / UI_KIT_REF_H;
    const sx = rect.x * scaleX;
    const sy = rect.y * scaleY;
    const sw = rect.w * scaleX;
    const sh = rect.h * scaleY;

    if (fit === 'cover') {
      const srcAspect = sw / sh;
      const dstAspect = cw / ch;
      let cropX = sx;
      let cropY = sy;
      let cropW = sw;
      let cropH = sh;
      if (srcAspect > dstAspect) {
        cropW = sh * dstAspect;
        cropX = sx + (sw - cropW) / 2;
      } else {
        cropH = sw / dstAspect;
        cropY = sy + (sh - cropH) / 2;
      }
      ctx.drawImage(image, cropX, cropY, cropW, cropH, 0, 0, cw, ch);
    } else {
      const scale = Math.min(cw / sw, ch / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;
      ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }, [image, loaded, version, rect.x, rect.y, rect.w, rect.h, targetW, targetH, fit]);

  return (
    <canvas
      ref={canvasRef}
      width={Math.max(1, Math.round(targetW))}
      height={Math.max(1, Math.round(targetH))}
      aria-label={alt}
      role={alt ? 'img' : undefined}
      style={width && height ? { width: `${targetW}px`, height: `${targetH}px` } : undefined}
      className={`pointer-events-none select-none ${className}`}
    />
  );
});
UiKitSlice.displayName = 'UiKitSlice';

// ==================== 1. GLOWING 4-POINT CORNER STAR FLARE SVG (SECTION 1) ====================
export const StarFlare: React.FC<{
  size?: number;
  className?: string;
  delayMs?: number;
  dramatic?: boolean;
}> = memo(({ size = 22, className = '', delayMs = 0, dramatic = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className={`star-twinkle pointer-events-none select-none ${className}`}
    style={{
      animationDelay: `${delayMs}ms`,
      filter: dramatic
        ? 'drop-shadow(0 0 10px rgba(255, 242, 204, 0.95)) drop-shadow(0 0 22px rgba(230, 199, 134, 0.65))'
        : 'drop-shadow(0 0 6px rgba(255, 242, 204, 0.85))',
    }}
  >
    {/* Soft starburst diagonal rays */}
    {dramatic && (
      <g opacity="0.72">
        <line x1="8" y1="8" x2="40" y2="40" stroke="#FFF2CC" strokeWidth="0.9" />
        <line x1="40" y1="8" x2="8" y2="40" stroke="#E6C786" strokeWidth="0.9" />
        <circle cx="24" cy="24" r="7.5" fill="#FFF2CC" fillOpacity="0.22" />
      </g>
    )}
    {/* Outer slender 4-point gold-white flare */}
    <path
      d="M24 1L26.8 21.2L47 24L26.8 26.8L24 47L21.2 26.8L1 24L21.2 21.2L24 1Z"
      fill="#FFF2CC"
    />
    {/* Inner warm champagne diamond core */}
    <path
      d="M24 10L26 22L38 24L26 26L24 38L22 26L10 24L22 22L24 10Z"
      fill="#E6C786"
    />
    <circle cx="24" cy="24" r="2.6" fill="#FFFFFF" />
  </svg>
));
StarFlare.displayName = 'StarFlare';

// ==================== 1B. CHAMFERED OCTAGONAL CUT-CORNER MODAL FRAME (SECTION 1) ====================
export const ChamferedModalFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
  surfaceClassName?: string;
  showCornerFlare?: boolean;
  showBottomGem?: boolean;
}> = ({
  children,
  className = '',
  surfaceClassName = '',
  showCornerFlare = true,
  showBottomGem = true,
}) => (
  <div className={`ui-chamfer-shell ui-modal-pop flex flex-col ${className}`}>
    {/* Dramatic 4-point star flare pinned directly to the top-left chamfered corner (Section 1) */}
    {showCornerFlare && (
      <StarFlare
        size={44}
        dramatic
        className="absolute -top-4 -left-4 z-30"
        delayMs={0}
      />
    )}

    <div className="ui-chamfer-border flex min-h-0 w-full flex-1 flex-col">
      <div className={`ui-chamfer-surface flex min-h-0 w-full flex-1 flex-col overflow-hidden ${surfaceClassName}`}>
        {/* Crisp secondary inner champagne-gold hairline double border */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-[5px] z-10 h-[calc(100%-10px)] w-[calc(100%-10px)]"
        >
          <polygon
            points="2.2,0.5 97.8,0.5 99.5,2.8 99.5,97.2 97.8,99.5 2.2,99.5 0.5,97.2 0.5,2.8"
            fill="none"
            stroke="#E6C786"
            strokeOpacity="0.34"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Subtle top-left & bottom-right diagonal light veil like Section 1 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-65"
          style={{
            background:
              'radial-gradient(circle at 6% 8%, rgba(255, 242, 204, 0.14), transparent 36%), radial-gradient(circle at 92% 94%, rgba(230, 199, 134, 0.14), transparent 34%)',
          }}
        />

        <div className="relative z-20 flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>

    {/* Bottom-center diamond clasp like Section 1 VictoryModal */}
    {showBottomGem && (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-1/2 z-30 h-3 w-3 -translate-x-1/2 rotate-45 border border-[#FFF2CC] bg-[#171E35] shadow-[0_0_10px_rgba(230,199,134,0.8)]"
      />
    )}
  </div>
);

// ==================== 1C. POINTED HEXAGONAL CONFIRM / CANCEL BUTTONS (SECTION 3) ====================
export const ChamferButton: React.FC<{
  variant?: 'confirm' | 'cancel';
  onClick?: () => void;
  disabled?: boolean;
  shimmer?: boolean;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
  title?: string;
}> = ({
  variant = 'confirm',
  onClick,
  disabled = false,
  shimmer = false,
  className = '',
  innerClassName = '',
  children,
  title,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    title={title}
    className={`ui-spring-btn ${
      variant === 'confirm' ? 'ui-hex-confirm' : 'ui-hex-cancel'
    } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${className}`}
  >
    <span
      className={`${
        variant === 'confirm'
          ? 'ui-hex-confirm-inner text-[#FFF2CC]'
          : 'ui-hex-cancel-inner text-slate-100'
      } ${shimmer && !disabled ? 'ui-gold-sheen' : ''} px-4 py-2 font-display text-xs font-bold whitespace-nowrap ${innerClassName}`}
    >
      {children}
    </span>
  </button>
);

// ==================== 1D. POINTED HEXAGONAL ULTIMATE READY BAR (SECTION 4) ====================
export const UltimateReadyBar: React.FC<{
  label: string;
  isUR?: boolean;
  className?: string;
}> = memo(({ label, isUR = false, className = '' }) => (
  <div className={`ui-hex-ult w-full ${className}`}>
    <div className="ui-hex-ult-inner ui-gold-sheen px-2.5 py-0.5">
      <span
        className={`font-mono text-[9.5px] font-black tracking-[0.12em] uppercase whitespace-nowrap ${
          isUR ? 'text-[#FFF2CC]' : 'text-sky-200'
        }`}
      >
        {label}
      </span>
    </div>
  </div>
));
UltimateReadyBar.displayName = 'UltimateReadyBar';

// ==================== 2. DIRECT-SLICED DRAGON-CREST BOSS EMBLEM (SECTION 4) ====================
export const DragonBossCrest: React.FC<{ size?: number; elementColor?: string }> = memo(
  ({ size = 56, elementColor = '#F43F5E' }) => (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        filter: `drop-shadow(0 0 10px ${elementColor}88) drop-shadow(0 0 6px rgba(230,199,134,0.45))`,
      }}
    >
      <UiKitSlice
        slice="dragonBossCrest"
        width={size}
        height={size}
        fit="contain"
        alt="Dragon Boss Crest"
      />
    </div>
  )
);
DragonBossCrest.displayName = 'DragonBossCrest';

// ==================== 3. CIRCULAR ORBITAL RING WAVE GAUGE (SECTION 4) ====================
export const WaveOrbitalGauge: React.FC<{
  wave: number;
  totalCycle?: number;
  isBossWave: boolean;
  isRaidMode: boolean;
}> = memo(({ wave, totalCycle = 20, isBossWave, isRaidMode }) => {
  const cyclePos = isRaidMode ? wave : ((wave - 1) % totalCycle) + 1;
  const pct = isRaidMode ? 1 : Math.max(0.08, Math.min(1, cyclePos / totalCycle));
  const r = 21;
  const circ = 2 * Math.PI * r;
  const strokeDashoffset = circ * (1 - pct);

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg width="48" height="48" viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="#0B0E17"
          stroke="rgba(230, 199, 134, 0.22)"
          strokeWidth="2.2"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={isBossWave ? '#FB7185' : '#E6C786'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="cosmic-ring-cw pointer-events-none absolute inset-0">
        <span
          className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
          style={{
            backgroundColor: isBossWave ? '#FDA4AF' : '#FFF2CC',
            boxShadow: isBossWave ? '0 0 8px #F43F5E' : '0 0 8px #E6C786',
          }}
        />
      </div>
      <div className="relative z-10 flex flex-col items-center leading-none">
        <span className="font-mono text-[7px] font-bold tracking-widest text-[#E6C786]/85">
          {isRaidMode ? 'RAID' : 'WAVE'}
        </span>
        <span className="mt-0.5 font-mono text-xs font-black text-white tabular-nums">
          {isRaidMode ? `W${wave}` : `${cyclePos}/${totalCycle}`}
        </span>
      </div>
    </div>
  );
});
WaveOrbitalGauge.displayName = 'WaveOrbitalGauge';

// ==================== 4. DIRECT-SLICED COSMIC 4-POINT STAR SUMMON BUTTON (SECTION 3) ====================
export const CosmicSummonButton: React.FC<{
  gems: number;
  onClick: () => void;
  compact?: boolean;
}> = memo(({ gems, onClick, compact = false }) => {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="ui-spring-btn group relative flex w-16 flex-col items-center justify-center gap-0.5 py-1 text-center sm:w-18"
        title={`อัญเชิญ (SUMMON) · ${gems.toLocaleString()} เพชร`}
      >
        <div
          className="relative flex h-14 w-14 items-center justify-center transition-transform duration-300 group-hover:scale-110"
          style={{
            filter: 'drop-shadow(0 0 12px rgba(167, 139, 250, 0.72))',
          }}
        >
          <UiKitSlice
            slice="cosmicSummonEmblem"
            width={58}
            height={52}
            fit="contain"
            alt="Summon Emblem"
          />
          <StarFlare size={12} className="absolute -top-0.5 right-0" delayMs={250} />
        </div>
        <span className="font-display text-[11px] font-bold tracking-wide text-[#FFF2CC] drop-shadow whitespace-nowrap">
          อัญเชิญ
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="ui-spring-btn group relative flex h-full w-36 shrink-0 flex-col items-center justify-center px-2 py-1 text-white sm:w-44"
    >
      {/* Chamfered obsidian backdrop with subtle cosmic aura */}
      <div className="ui-chamfer-card absolute inset-0">
        <div
          className="ui-chamfer-card-inner h-full w-full"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.34), rgba(230, 199, 134, 0.12) 48%, rgba(11, 14, 23, 0.96) 80%)',
          }}
        />
      </div>

      {/* Direct-Sliced Cosmic 4-Point Star Emblem from Section 3 */}
      <div
        className="relative z-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-108"
        style={{
          filter: 'drop-shadow(0 0 14px rgba(196, 181, 253, 0.75))',
        }}
      >
        <UiKitSlice
          slice="cosmicSummonEmblem"
          width={86}
          height={68}
          fit="contain"
          alt="Cosmic Star Summon Emblem"
        />
        <StarFlare size={13} className="absolute -top-1 right-1" delayMs={150} />
        <StarFlare size={10} className="absolute bottom-0 left-1" delayMs={750} />
      </div>

      <div className="relative z-10 -mt-0.5 flex flex-col items-center leading-tight">
        <span className="font-display text-xs font-bold tracking-[0.14em] text-[#FFF2CC] uppercase">
          SUMMON · อัญเชิญ
        </span>
        <span className="font-mono text-[10px] font-semibold text-sky-200 tabular-nums whitespace-nowrap">
          {gems.toLocaleString()} เพชร
        </span>
      </div>
    </button>
  );
});
CosmicSummonButton.displayName = 'CosmicSummonButton';

// ==================== 5. DIRECT-SLICED WINGED VICTORY BANNER (SECTION 1) ====================
export const WingedVictoryBanner: React.FC<{ subtitle: string }> = memo(({ subtitle }) => (
  <div className="relative flex flex-col items-center text-center">
    <div
      className="relative flex items-center justify-center"
      style={{
        filter: 'drop-shadow(0 6px 18px rgba(230, 199, 134, 0.45))',
      }}
    >
      <UiKitSlice
        slice="victoryHeader"
        width={280}
        height={78}
        fit="contain"
        alt="VICTORY"
      />
    </div>
    <p className="mt-1 font-display text-xs font-semibold text-[#E6C786]">{subtitle}</p>
  </div>
));
WingedVictoryBanner.displayName = 'WingedVictoryBanner';

// ==================== 6. DIRECT-SLICED 6 ROLE DIAMOND BADGES (SECTION 5) ====================
export type HeroRoleKind = 'Striker' | 'Vanguard' | 'Ranger' | 'Healer' | 'Arcane' | 'Support';

export const HERO_ROLE_INFO: Record<
  HeroRoleKind,
  { en: string; thai: string; colorHex: string }
> = {
  Striker: { en: 'ASSASSIN / STRIKER', thai: 'นักฆ่า / นักโจมตี', colorHex: '#FB7185' },
  Vanguard: { en: 'VANGUARD', thai: 'ผู้พิทักษ์แนวหน้า', colorHex: '#60A5FA' },
  Ranger: { en: 'RANGER', thai: 'พลยิงระยะไกล', colorHex: '#38BDF8' },
  Healer: { en: 'HEALER', thai: 'นักฟื้นฟู', colorHex: '#34D399' },
  Arcane: { en: 'ARCANE MAGE', thai: 'จอมเวทอาร์เคน', colorHex: '#C084FC' },
  Support: { en: 'SUPPORT', thai: 'สายสนับสนุน', colorHex: '#A7F3D0' },
};

export function resolveHeroRoleKind(hero: HeroDefinition): HeroRoleKind {
  if (hero.ultimateTargetType === 'TeamHealAndStrike') return 'Healer';
  if (hero.attackType === 'Ranged' && hero.element === 'Dark') return 'Arcane';
  if (hero.attackType === 'Ranged') return 'Ranger';
  if (hero.baseDEF >= 120 || hero.id === 'AntiMagicKnight') return 'Vanguard';
  if (hero.element === 'Wind') return 'Support';
  return 'Striker';
}

const ROLE_SLICE_MAP: Record<HeroRoleKind, UiKitSliceKey> = {
  Striker: 'roleStriker',
  Vanguard: 'roleVanguard',
  Ranger: 'roleRanger',
  Healer: 'roleHealer',
  Arcane: 'roleArcane',
  Support: 'roleSupport',
};

export const RoleDiamondBadge: React.FC<{ role: HeroRoleKind; size?: number }> = memo(
  ({ role, size = 24 }) => (
    <div
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      title={role}
    >
      <UiKitSlice
        slice={ROLE_SLICE_MAP[role]}
        width={size}
        height={size}
        fit="contain"
        alt={role}
      />
    </div>
  )
);
RoleDiamondBadge.displayName = 'RoleDiamondBadge';

// ==================== 7. DIRECT-SLICED 5 GLOWING ELEMENT ORBS (SECTION 5) ====================
const ELEMENT_SLICE_MAP: Record<ElementType, UiKitSliceKey> = {
  Fire: 'elemFire',
  Water: 'elemWater',
  Wind: 'elemWind',
  Light: 'elemLight',
  Dark: 'elemDark',
};

export const GlowingElementOrb: React.FC<{
  element: ElementType;
  size?: number;
  className?: string;
}> = memo(({ element, size = 30, className = '' }) => {
  const color = ELEMENT_INFO[element].colorHex;
  return (
    <div
      className={`orb-breathe inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        filter: `drop-shadow(0 0 8px ${color}88)`,
      }}
      title={`ธาตุ${ELEMENT_INFO[element].nameThai}`}
    >
      <UiKitSlice
        slice={ELEMENT_SLICE_MAP[element]}
        width={size}
        height={size}
        fit="contain"
        alt={`ธาตุ${ELEMENT_INFO[element].nameThai}`}
      />
    </div>
  );
});
GlowingElementOrb.displayName = 'GlowingElementOrb';

// ==================== 8. DIRECT-SLICED CURRENCY & ITEM ICONS (SECTION 6) ====================
export type CurrencyKitKind = 'gem' | 'gold' | 'shard';
const CURRENCY_SLICE_MAP: Record<CurrencyKitKind, UiKitSliceKey> = {
  gem: 'currGem',
  gold: 'currGold',
  shard: 'currShard',
};

export const CurrencyKitIcon: React.FC<{
  kind: CurrencyKitKind;
  size?: number;
  className?: string;
}> = memo(({ kind, size = 20, className = '' }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center ${className}`}
    style={{ width: size, height: size }}
  >
    <UiKitSlice slice={CURRENCY_SLICE_MAP[kind]} width={size} height={size} fit="contain" />
  </span>
));
CurrencyKitIcon.displayName = 'CurrencyKitIcon';

export type ItemKitKind = 'potion' | 'crystal' | 'scroll' | 'book' | 'ring' | 'chest';
const ITEM_SLICE_MAP: Record<ItemKitKind, UiKitSliceKey> = {
  potion: 'itemPotion',
  crystal: 'itemCrystal',
  scroll: 'itemScroll',
  book: 'itemBook',
  ring: 'itemRing',
  chest: 'itemChest',
};

export function gearSlotToItemKitKind(slot: GearSlot): ItemKitKind {
  switch (slot) {
    case 'Weapon':
      return 'crystal';
    case 'Armor':
      return 'book';
    case 'Relic':
      return 'ring';
  }
}

export const ItemKitIcon: React.FC<{
  kind: ItemKitKind;
  size?: number;
  className?: string;
}> = memo(({ kind, size = 40, className = '' }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center ${className}`}
    style={{ width: size, height: size }}
  >
    <UiKitSlice slice={ITEM_SLICE_MAP[kind]} width={size} height={size} fit="contain" />
  </span>
));
ItemKitIcon.displayName = 'ItemKitIcon';

// ==================== 8B. FANTASY RPG ITEM ICON COLLECTION SLICER (WEAPONS / ARMOR / RELICS / CHESTS / TICKET) ====================
const RARITY_FRAME_STYLE: Record<'N' | 'R' | 'SR' | 'SSR' | 'UR', { border: string; glow: string; bg: string }> = {
  N: {
    border: '#94A3B8',
    glow: 'rgba(148, 163, 184, 0.28)',
    bg: 'radial-gradient(circle at 50% 35%, rgba(148,163,184,0.18), rgba(11,14,23,0.94))',
  },
  R: {
    border: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.35)',
    bg: 'radial-gradient(circle at 50% 35%, rgba(56,189,248,0.20), rgba(11,14,23,0.94))',
  },
  SR: {
    border: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.42)',
    bg: 'radial-gradient(circle at 50% 35%, rgba(168,85,247,0.24), rgba(11,14,23,0.94))',
  },
  SSR: {
    border: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.48)',
    bg: 'radial-gradient(circle at 50% 35%, rgba(245,158,11,0.26), rgba(11,14,23,0.94))',
  },
  UR: {
    border: '#F472B6',
    glow: 'rgba(232, 121, 249, 0.62)',
    bg: 'radial-gradient(circle at 50% 35%, rgba(232,121,249,0.28), rgba(56,189,248,0.14) 52%, rgba(11,14,23,0.95))',
  },
};

export const ItemSheetIcon: React.FC<{
  slice?: ItemSheetSliceKey;
  iconUrl?: string;
  rarity?: 'N' | 'R' | 'SR' | 'SSR' | 'UR';
  size?: number;
  className?: string;
  alt?: string;
  transparentOuter?: boolean;
}> = memo(({ slice = 'r_wpn_0', iconUrl, rarity = 'R', size = 48, className = '', alt, transparentOuter = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { image, loaded, version } = useItemSheetTexture();
  const rect = ITEM_SHEET_SLICES[slice];
  const frameStyle = RARITY_FRAME_STYLE[rarity];

  useEffect(() => {
    if (iconUrl) return;
    const canvas = canvasRef.current;
    if (!canvas || !image || !loaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(size * dpr));
    const ch = Math.max(1, Math.round(size * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const cleanSrc = itemSheetRegistry.getCleanIconCanvas(slice);
    if (cleanSrc) {
      const scale = Math.min(cw / cleanSrc.width, ch / cleanSrc.height);
      const dw = cleanSrc.width * scale;
      const dh = cleanSrc.height * scale;
      ctx.drawImage(cleanSrc, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    } else {
      const scale = Math.min(cw / rect.w, ch / rect.h);
      const dw = rect.w * scale;
      const dh = rect.h * scale;
      ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    }
  }, [iconUrl, image, loaded, version, slice, rect.x, rect.y, rect.w, rect.h, size]);

  if (transparentOuter) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
        style={{ width: size, height: size }}
        aria-label={alt}
      >
        {iconUrl ? (
          <img
            src={iconUrl}
            alt={alt ?? ''}
            referrerPolicy="no-referrer"
            style={{ width: size, height: size, imageRendering: 'pixelated' }}
            className="pixelated block object-contain select-none"
          />
        ) : (
          <canvas ref={canvasRef} style={{ width: size, height: size }} className="block" />
        )}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-xl border p-1 ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: frameStyle.border,
        background: frameStyle.bg,
        boxShadow: `0 0 12px ${frameStyle.glow}, inset 0 1px 0 rgba(255,255,255,0.16)`,
      }}
      aria-label={alt}
    >
      {iconUrl ? (
        <img
          src={iconUrl}
          alt={alt ?? ''}
          referrerPolicy="no-referrer"
          style={{ width: Math.max(12, size - 8), height: Math.max(12, size - 8), imageRendering: 'pixelated' }}
          className="pixelated block rounded-lg object-contain select-none"
        />
      ) : (
        <canvas
          ref={canvasRef}
          style={{ width: size - 8, height: size - 8 }}
          className="block rounded-lg"
        />
      )}
    </span>
  );
});
ItemSheetIcon.displayName = 'ItemSheetIcon';

export const SummonTicketIcon: React.FC<{ size?: number; className?: string }> = memo(
  ({ size = 28, className = '' }) => (
    <ItemSheetIcon
      slice="other_ticket"
      rarity="SSR"
      size={size}
      transparentOuter
      className={className}
      alt="Summon Ticket"
    />
  )
);
SummonTicketIcon.displayName = 'SummonTicketIcon';

export const ChestSheetIcon: React.FC<{
  slice?: 'chest_r' | 'chest_sr' | 'chest_sr_plus' | 'chest_ssr' | 'chest_raid' | 'chest_ur';
  rarity?: 'R' | 'SR' | 'SSR' | 'UR';
  size?: number;
  className?: string;
}> = memo(({ slice = 'chest_raid', rarity = 'SSR', size = 44, className = '' }) => (
  <ItemSheetIcon
    slice={slice}
    rarity={rarity}
    size={size}
    className={className}
    alt="Treasure Chest"
  />
));
ChestSheetIcon.displayName = 'ChestSheetIcon';

// ==================== 9. DIRECT-SLICED PAINTED MODE SELECTION CARD ART (SECTION 2) ====================
const MODE_CARD_SLICE_MAP: Record<'expedition' | 'trial' | 'void', UiKitSliceKey> = {
  expedition: 'cardExpeditionArt',
  trial: 'cardElementalTrialArt',
  void: 'cardVoidTowerArt',
};

export const ModeKitArtwork: React.FC<{
  card: 'expedition' | 'trial' | 'void';
  className?: string;
}> = memo(({ card, className = '' }) => {
  const fallbackBg =
    card === 'expedition'
      ? 'linear-gradient(160deg, #334C8A 0%, #1D284A 60%, #0B0E17 100%)'
      : card === 'trial'
        ? 'linear-gradient(160deg, #6B5324 0%, #2B2435 55%, #0B0E17 100%)'
        : 'linear-gradient(160deg, #3A1D6E 0%, #171230 58%, #0B0E17 100%)';

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ background: fallbackBg }}
    >
      {/* Painted castle / altar / tower art sliced cleanly from Section 2 */}
      <div className="absolute inset-x-0 top-0 h-[72%] overflow-hidden transition-transform duration-500 group-hover:scale-105">
        <UiKitSlice
          slice={MODE_CARD_SLICE_MAP[card]}
          width={360}
          height={320}
          fit="cover"
          className="h-full w-full"
          alt={card}
        />
      </div>
      {/* Smooth bottom blend into dark obsidian text footer */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,14,23,0.18) 0%, rgba(11,14,23,0.06) 36%, rgba(11,14,23,0.88) 66%, rgba(11,14,23,0.98) 100%)',
        }}
      />
    </div>
  );
});
ModeKitArtwork.displayName = 'ModeKitArtwork';
