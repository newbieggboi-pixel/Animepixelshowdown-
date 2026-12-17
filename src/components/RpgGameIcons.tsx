import React from 'react';
import type { ElementType } from '../game/data';
import type {
  ActiveStatusEffect,
  EquipmentRarity,
  EquipmentSetId,
  EquipmentSlot,
  HeroSkillSlotKey,
  RpgClass,
  SkillDefinition,
  StatusEffectType,
} from '../game/rpg/types';
import { EQUIPMENT_SETS, STATUS_EFFECT_META } from '../game/rpg';

export type ExtendedStatusType = StatusEffectType | 'SPD_DOWN';

export interface ExtendedStatusMeta {
  type: ExtendedStatusType;
  labelThai: string;
  kind: 'BUFF' | 'DEBUFF';
  colorHex: string;
  bgHex: string;
  borderHex: string;
}

const SPD_DOWN_META: ExtendedStatusMeta = {
  type: 'SPD_DOWN',
  labelThai: 'ลดความเร็ว',
  kind: 'DEBUFF',
  colorHex: '#E879F9',
  bgHex: '#3B0764',
  borderHex: '#C026D3',
};

function numToHex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

export function getExtendedStatusMeta(type: ExtendedStatusType): ExtendedStatusMeta {
  if (type === 'SPD_DOWN') return SPD_DOWN_META;
  const m = STATUS_EFFECT_META[type];
  return {
    type,
    labelThai: m.nameThai,
    kind: m.kind,
    colorHex: m.colorHex,
    bgHex: numToHex(m.bgColorNum),
    borderHex: numToHex(m.borderColorNum),
  };
}

export function describeStatusEffect(
  st: Pick<ActiveStatusEffect, 'value' | 'duration' | 'stacks'> & { type: ExtendedStatusType }
): string {
  const val = st.value || 0;
  const pct = Math.round(val * 100);
  switch (st.type) {
    case 'ATK_UP':
      return `พลังโจมตี +${pct > 0 ? pct : 25}%`;
    case 'DEF_UP':
      return `พลังป้องกัน +${pct > 0 ? pct : 30}%`;
    case 'SPD_UP':
      return `ความเร็ว +${pct > 0 ? pct : 25}%`;
    case 'CRIT_UP':
      return `อัตราคริ +${pct > 0 ? pct : 20}%`;
    case 'SHIELD':
      return `โล่ดูดซับ ${Math.max(0, Math.round(val)).toLocaleString()} HP`;
    case 'ATK_DOWN':
      return `พลังโจมตี -${pct > 0 ? pct : 20}%`;
    case 'DEF_DOWN':
      return `พลังป้องกัน -${pct > 0 ? pct : 25}%`;
    case 'SPD_DOWN':
      return `ความเร็ว -${pct > 0 ? pct : 20}%`;
    case 'BURN':
      return `เผาไหม้ ${Math.max(1, Math.round(val)).toLocaleString()} DMG/เทิร์น`;
    case 'SHOCK':
      return `ช็อตไฟฟ้า ${Math.max(1, Math.round(val)).toLocaleString()} DMG/เทิร์น`;
    case 'STUN':
      return 'ติดมึนงง ข้ามการกระทำ';
    case 'DARK_VULNERABILITY':
      return `รับดาเมจธาตุมืดเพิ่ม +${pct > 0 ? pct : 20}%`;
    case 'CORRUPTION':
      return `กัดกร่อนความมืด ${Math.max(1, Math.round(val)).toLocaleString()} DMG/เทิร์น`;
  }
}

interface StatusEffectIconProps {
  type: ExtendedStatusType;
  duration?: number;
  stacks?: number;
  size?: number;
  showTurn?: boolean;
  className?: string;
}

export const StatusEffectIcon: React.FC<StatusEffectIconProps> = ({
  type,
  duration,
  stacks = 1,
  size = 18,
  showTurn = true,
  className = '',
}) => {
  const meta = getExtendedStatusMeta(type);
  const isBuff = meta.kind === 'BUFF';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-[4px] border shadow-[0_2px_6px_rgba(0,0,0,0.65)] select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: meta.bgHex,
        borderColor: meta.borderHex,
      }}
      title={`${meta.labelThai}${duration !== undefined ? ` (${duration} เทิร์น)` : ''}`}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-[84%] w-[84%]"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle top/bottom tint strip */}
        {isBuff ? (
          <rect x="1" y="0.8" width="14" height="1.2" rx="0.6" fill={meta.colorHex} opacity="0.85" />
        ) : (
          <rect x="1" y="14" width="14" height="1.2" rx="0.6" fill={meta.borderHex} opacity="0.9" />
        )}

        {/* Icon Artwork per Status Effect */}
        {type === 'ATK_UP' && (
          <>
            {/* Diagonal Sword */}
            <path d="M3 13L5.4 10.6M4.2 9.4L6.6 11.8M5.4 10.6L11.5 4.5L13 3L11.5 4.5" stroke="#FEF3C7" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6.2 9.8L11.2 4.8L12.6 3.4" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
            {/* Crisp Green Up Arrow */}
            <path d="M12.2 13V8.2M12.2 8.2L10.3 10.1M12.2 8.2L14.1 10.1" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'DEF_UP' && (
          <>
            {/* Solid Shield */}
            <path
              d="M3.2 3.5L7.3 2.3L11.4 3.5V7.4C11.4 10.1 9.5 12.1 7.3 13.1C5.1 12.1 3.2 10.1 3.2 7.4V3.5Z"
              fill="#0EA5E9"
              fillOpacity="0.35"
              stroke="#7DD3FC"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M7.3 4.5V10.5M5.3 6.8H9.3" stroke="#E0F2FE" strokeWidth="1.2" strokeLinecap="round" />
            {/* Up Arrow */}
            <path d="M12.8 12.8V7.8M12.8 7.8L11 9.6M12.8 7.8L14.6 9.6" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'SPD_UP' && (
          <>
            {/* Winged Boot */}
            <path
              d="M3.5 5.2H6.6V8.9L10.4 10.1C11 10.3 11.4 10.8 11.4 11.4V12.5H3.5V5.2Z"
              fill="#34D399"
              fillOpacity="0.35"
              stroke="#A7F3D0"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M2.2 6.8L4.8 5.4M2 8.7L4.5 7.7" stroke="#6EE7B7" strokeWidth="1.3" strokeLinecap="round" />
            {/* Up Arrow */}
            <path d="M12.6 10.6V4.6M12.6 4.6L10.6 6.6M12.6 4.6L14.6 6.6" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'CRIT_UP' && (
          <>
            {/* Crosshair / Spark */}
            <circle cx="6.8" cy="8" r="3.6" stroke="#FDE047" strokeWidth="1.4" />
            <path d="M6.8 3.1V5.2M6.8 10.8V12.9M1.9 8H4M9.6 8H11.7" stroke="#FEF08A" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="6.8" cy="8" r="1.2" fill="#FACC15" />
            {/* Up Arrow */}
            <path d="M12.8 11.5V5.5M12.8 5.5L11 7.3M12.8 5.5L14.6 7.3" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'SHIELD' && (
          <>
            {/* Glowing Barrier Bubble */}
            <circle cx="8" cy="8" r="5.3" fill="#06B6D4" fillOpacity="0.32" stroke="#67E8F9" strokeWidth="1.5" />
            <path d="M5.2 5.4C6.2 4.3 7.8 3.9 9.4 4.3" stroke="#ECFEFF" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M8 5.3L10.4 6.4V8.5C10.4 9.9 9.3 11 8 11.6C6.7 11 5.6 9.9 5.6 8.5V6.4L8 5.3Z" fill="#A5F3FC" fillOpacity="0.7" />
          </>
        )}

        {type === 'ATK_DOWN' && (
          <>
            {/* Sword */}
            <path d="M3.2 12.6L5.4 10.4M4.3 9.3L6.5 11.5" stroke="#FCA5A5" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M5.6 10.2L11.2 4.6" stroke="#F87171" strokeWidth="2.0" strokeLinecap="round" />
            {/* Red Down Arrow */}
            <path d="M12.5 5.4V11.6M12.5 11.6L10.5 9.6M12.5 11.6L14.5 9.6" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'DEF_DOWN' && (
          <>
            {/* Cracked Shield */}
            <path
              d="M3 3.6L7 2.4L11 3.6V7.5C11 10 9.2 12 7 13C4.8 12 3 10 3 7.5V3.6Z"
              fill="#F43F5E"
              fillOpacity="0.28"
              stroke="#FDA4AF"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M7.6 3.8L6.1 6.8L8.1 8.4L6.3 11.4" stroke="#FFE4E6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            {/* Down Arrow */}
            <path d="M12.8 5.2V11.8M12.8 11.8L10.9 9.8M12.8 11.8L14.7 9.8" stroke="#FB7185" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'SPD_DOWN' && (
          <>
            {/* Boot */}
            <path
              d="M3.2 5.2H6.4V8.9L10.2 10.1C10.8 10.3 11.2 10.8 11.2 11.4V12.4H3.2V5.2Z"
              fill="#C084FC"
              fillOpacity="0.32"
              stroke="#F0ABFC"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Down Arrow */}
            <path d="M12.6 5V11.6M12.6 11.6L10.6 9.6M12.6 11.6L14.6 9.6" stroke="#FB7185" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'BURN' && (
          <>
            {/* Fire Flame */}
            <path
              d="M8.3 2.2C8.7 4.4 11.9 5.9 11.9 9.2C11.9 11.7 10.1 13.6 8 13.6C5.6 13.6 4.1 11.8 4.1 9.5C4.1 7.7 5.2 6.2 6.3 5.2C6.2 6.3 6.8 7 7.3 7.3C6.8 5.4 7.3 3.5 8.3 2.2Z"
              fill="#F97316"
              stroke="#FDBA74"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M8.1 7.7C8.9 8.7 9.7 9.4 9.7 10.7C9.7 11.8 9 12.6 8 12.6C7 12.6 6.3 11.8 6.3 10.7C6.3 9.7 7.1 8.8 8.1 7.7Z"
              fill="#FEF08A"
            />
          </>
        )}

        {type === 'SHOCK' && (
          <>
            {/* Electric Bolt */}
            <path
              d="M9.4 2.1L4.2 8.7H7.8L6.5 13.9L12.1 7.1H8.4L9.4 2.1Z"
              fill="#A855F7"
              stroke="#E9D5FF"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M9.1 3.7L5.6 8.2H8.4L7.4 11.8L10.9 7.6H8.1L9.1 3.7Z" fill="#38BDF8" />
          </>
        )}

        {type === 'STUN' && (
          <>
            {/* Dizzy Orbit + Spinning Stars */}
            <ellipse cx="8" cy="8.4" rx="5.2" ry="2.6" transform="rotate(-18 8 8.4)" stroke="#F9A8D4" strokeWidth="1.2" strokeDasharray="2.2 1.6" />
            <path d="M5.1 4.2L5.7 5.5L7 5.7L6 6.6L6.2 7.9L5.1 7.2L4 7.9L4.2 6.6L3.2 5.7L4.5 5.5L5.1 4.2Z" fill="#FDE047" />
            <path d="M11.3 8.1L11.8 9.2L12.9 9.4L12.1 10.1L12.3 11.2L11.3 10.6L10.3 11.2L10.5 10.1L9.7 9.4L10.8 9.2L11.3 8.1Z" fill="#FDE047" />
          </>
        )}

        {type === 'DARK_VULNERABILITY' && (
          <>
            {/* Void Mark Crystal + Down Arrow */}
            <path
              d="M7.1 2.4L11 7.2L7.1 12L3.2 7.2L7.1 2.4Z"
              fill="#7E22CE"
              fillOpacity="0.45"
              stroke="#E9D5FF"
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            <circle cx="7.1" cy="7.2" r="1.5" fill="#C084FC" />
            <path d="M12.7 5.5V12M12.7 12L10.9 10.2M12.7 12L14.5 10.2" stroke="#F472B6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {type === 'CORRUPTION' && (
          <>
            {/* Swirling Void Petal / Corruption Flame */}
            <path
              d="M8.4 2.2C10.9 4.5 12.2 6.6 11.8 9.5C11.4 12 9.8 13.6 7.7 13.6C5.4 13.6 3.9 11.7 4.2 9.1C4.5 6.8 6.4 5.2 8.4 2.2Z"
              fill="#9333EA"
              stroke="#F0ABFC"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path d="M7.8 6.5C8.9 7.8 9.4 8.9 9.1 10.3C8.8 11.4 8.1 12 7.2 12C6.2 12 5.6 11.1 5.9 9.8C6.1 8.6 6.9 7.6 7.8 6.5Z" fill="#E9D5FF" />
          </>
        )}
      </svg>

      {showTurn && duration !== undefined && duration > 0 && (
        <span
          className="pointer-events-none absolute -right-[3px] -bottom-[3px] flex min-w-[11px] items-center justify-center rounded-[3px] border border-black/80 bg-slate-950/95 px-[2px] font-mono text-[8px] font-black leading-[10px] text-white tabular-nums shadow"
        >
          {duration}
        </span>
      )}

      {stacks > 1 && (
        <span
          className="pointer-events-none absolute -top-[3px] -left-[3px] flex min-w-[11px] items-center justify-center rounded-[3px] border border-black/80 bg-amber-400 px-[2px] font-mono text-[7.5px] font-black leading-[10px] text-slate-950 tabular-nums shadow"
        >
          {stacks}
        </span>
      )}
    </span>
  );
};

// ==================== RICH ILLUSTRATED RPG SKILL ARTWORK ====================

const ELEMENT_SKILL_PALETTE: Record<
  ElementType,
  {
    bgTop: string;
    bgMid: string;
    bgBot: string;
    primary: string;
    secondary: string;
    glow: string;
    rim: string;
    core: string;
  }
> = {
  Fire: {
    bgTop: '#6B180B',
    bgMid: '#3B0A07',
    bgBot: '#160403',
    primary: '#FB923C',
    secondary: '#EF4444',
    glow: '#F97316',
    rim: '#FED7AA',
    core: '#FEF08A',
  },
  Water: {
    bgTop: '#0C4A6E',
    bgMid: '#082F49',
    bgBot: '#03121E',
    primary: '#38BDF8',
    secondary: '#2563EB',
    glow: '#0EA5E9',
    rim: '#BAE6FD',
    core: '#E0F2FE',
  },
  Wind: {
    bgTop: '#065F46',
    bgMid: '#064E3B',
    bgBot: '#021A14',
    primary: '#34D399',
    secondary: '#14B8A6',
    glow: '#10B981',
    rim: '#A7F3D0',
    core: '#ECFDF5',
  },
  Light: {
    bgTop: '#713F12',
    bgMid: '#422006',
    bgBot: '#1A0D02',
    primary: '#FDE047',
    secondary: '#F59E0B',
    glow: '#FBBF24',
    rim: '#FEF9C3',
    core: '#FFFFFF',
  },
  Dark: {
    bgTop: '#4C1D95',
    bgMid: '#2E1065',
    bgBot: '#110426',
    primary: '#C084FC',
    secondary: '#DB2777',
    glow: '#A855F7',
    rim: '#F3E8FF',
    core: '#FDE047',
  },
};

type SkillMotifKind =
  | 'heal'
  | 'shield'
  | 'buff'
  | 'lightning'
  | 'flame'
  | 'shadow'
  | 'aoe_burst'
  | 'dagger'
  | 'slash'
  | 'orb'
  | 'passive_aura';

function resolveSkillMotif(
  slot: HeroSkillSlotKey,
  element: ElementType,
  rpgClass?: RpgClass,
  skill?: Partial<SkillDefinition>
): SkillMotifKind {
  if (slot === 'passive') return 'passive_aura';
  if ((skill?.healRatio ?? 0) > 0 || skill?.targetType === 'SINGLE_ALLY' || skill?.targetType === 'ALL_ALLIES') {
    const hasShield = skill?.statusEffects?.some((s) => s.type === 'SHIELD' || s.type === 'DEF_UP');
    if (hasShield && !(skill?.healRatio && skill.healRatio > 0.15)) return 'shield';
    if ((skill?.healRatio ?? 0) > 0) return 'heal';
    return 'buff';
  }
  if (skill?.statusEffects?.some((s) => s.type === 'SHIELD')) return 'shield';
  if (skill?.targetType === 'SELF') {
    return rpgClass === 'Defender' ? 'shield' : 'buff';
  }
  if (skill?.statusEffects?.some((s) => s.type === 'SHOCK')) return 'lightning';
  if (skill?.statusEffects?.some((s) => s.type === 'BURN')) return 'flame';
  if (skill?.targetType === 'ALL_ENEMIES') {
    if (element === 'Dark') return 'shadow';
    if (element === 'Fire') return 'flame';
    return 'aoe_burst';
  }
  if (slot === 'ultimate') {
    if (element === 'Dark') return 'shadow';
    if (element === 'Fire') return 'flame';
    if (rpgClass === 'Mage') return 'aoe_burst';
    if (rpgClass === 'Defender') return 'shield';
    return 'slash';
  }
  if (rpgClass === 'Assassin') return 'dagger';
  if (rpgClass === 'Mage') return 'orb';
  if (rpgClass === 'Defender') return 'shield';
  if (rpgClass === 'Support') return 'buff';
  return 'slash';
}

interface SkillIconProps {
  element: ElementType;
  rpgClass?: RpgClass;
  slot: HeroSkillSlotKey;
  skill?: Partial<SkillDefinition>;
  size?: number;
  shape?: 'square' | 'circle' | 'diamond';
  readyGlow?: boolean;
  className?: string;
}

export const SkillIcon: React.FC<SkillIconProps> = ({
  element,
  rpgClass,
  slot,
  skill,
  size = 38,
  shape = 'square',
  readyGlow = false,
  className = '',
}) => {
  const rawUid = React.useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const pal = ELEMENT_SKILL_PALETTE[element];
  const motif = resolveSkillMotif(slot, element, rpgClass, skill);
  const isUltimate = slot === 'ultimate';
  const isPassive = slot === 'passive';
  const isBasic = slot === 'basic';
  const isCircle = shape === 'circle' && !isPassive;
  const isDiamond = shape === 'diamond' && !isPassive;

  const frameBorder = isUltimate
    ? readyGlow
      ? '#FEF08A'
      : '#F59E0B'
    : isPassive
      ? '#6EE7B7'
      : isBasic
        ? '#94A3B8'
        : pal.rim;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none ${
        isPassive
          ? ''
          : isCircle
            ? 'rounded-full'
            : isDiamond
              ? 'rounded-lg'
              : 'rounded-[6px]'
      } ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 38% 28%, ${pal.bgTop} 0%, ${pal.bgMid} 52%, ${pal.bgBot} 100%)`,
        border: `${isUltimate ? 2 : 1.5}px solid ${frameBorder}`,
        clipPath: isPassive
          ? 'polygon(50% 2%, 96% 26%, 96% 74%, 50% 98%, 4% 74%, 4% 26%)'
          : isDiamond
            ? 'polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)'
            : undefined,
        boxShadow: isUltimate
          ? readyGlow
            ? `0 0 16px rgba(253,224,71,0.85), 0 0 6px ${pal.glow}, inset 0 0 12px ${pal.glow}88`
            : `0 0 10px rgba(245,158,11,0.45), inset 0 0 10px ${pal.glow}66`
          : isPassive
            ? `0 0 8px rgba(52,211,153,0.4), inset 0 0 8px ${pal.glow}55`
            : `inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -4px 8px rgba(0,0,0,0.65), 0 2px 5px rgba(0,0,0,0.55)`,
      }}
    >
      {/* Top glossy glass bevel sheen */}
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-[42%] opacity-35"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)',
        }}
      />

      <svg
        viewBox="0 0 40 40"
        className="relative z-[1] h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={pal.core} stopOpacity="0.85" />
            <stop offset="45%" stopColor={pal.glow} stopOpacity="0.45" />
            <stop offset="100%" stopColor={pal.bgBot} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`prim-${uid}`} x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stopColor={pal.core} />
            <stop offset="45%" stopColor={pal.primary} />
            <stop offset="100%" stopColor={pal.secondary} />
          </linearGradient>
          <linearGradient id={`steel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={`gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* Painted Atmospheric Swirl + Energy Sparks */}
        <circle cx="20" cy="20" r="16" fill={`url(#aura-${uid})`} />
        <path
          d="M6 25C10 31 28 33 34 19"
          stroke={pal.primary}
          strokeOpacity="0.28"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M8 13C14 6 29 7 33 15"
          stroke={pal.rim}
          strokeOpacity="0.22"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="8" cy="10" r="1.1" fill={pal.core} opacity="0.75" />
        <circle cx="32" cy="29" r="1.2" fill={pal.rim} opacity="0.7" />
        <circle cx="31" cy="9" r="0.9" fill="#FFFFFF" opacity="0.8" />

        {motif === 'slash' && (
          <>
            {/* Sweeping Crimson/Elemental Crescent Energy Wave */}
            <path
              d="M7 31C11 19 20 11 34 7C29 19 21 27 9 32Z"
              fill={`url(#prim-${uid})`}
              fillOpacity="0.92"
            />
            <path
              d="M7 31C13 21 22 13 34 7"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Gleaming Painted Broadsword Diagonal */}
            <path
              d="M11 29L27.5 11L33 7.5L29.5 13L13 30.5Z"
              fill={`url(#steel-${uid})`}
              stroke={pal.rim}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Golden Crossguard & Hilt */}
            <path
              d="M9.5 24.5L15.5 30.5M8 32L12.5 27.5"
              stroke={`url(#gold-${uid})`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Impact Star Flare */}
            <path
              d="M27 11L28 14L31 15L28 16L27 19L26 16L23 15L26 14Z"
              fill="#FFFFFF"
            />
          </>
        )}

        {motif === 'dagger' && (
          <>
            {/* Shadow Speed Arcs */}
            <path
              d="M6 12C14 8 26 8 34 12"
              stroke={pal.primary}
              strokeWidth="2"
              strokeOpacity="0.55"
              strokeLinecap="round"
            />
            {/* Left Painted Dagger */}
            <path
              d="M8.5 29.5L24.5 11.5L31 7.5L27 14L11 31Z"
              fill={`url(#steel-${uid})`}
              stroke={pal.primary}
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M9.5 26L14 30.5" stroke={`url(#gold-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
            {/* Right Crossed Dagger */}
            <path
              d="M31.5 29.5L15.5 11.5L9 7.5L13 14L29 31Z"
              fill={`url(#prim-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M30.5 26L26 30.5" stroke={`url(#gold-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
            {/* Lethal Intersection Spark */}
            <circle cx="20" cy="18.5" r="2.6" fill="#FFFFFF" fillOpacity="0.9" />
          </>
        )}

        {motif === 'shield' && (
          <>
            {/* Outer Protective Dome Arc */}
            <circle
              cx="20"
              cy="20"
              r="15.2"
              stroke={pal.rim}
              strokeOpacity="0.5"
              strokeWidth="1.2"
              strokeDasharray="4 2.5"
            />
            {/* Sculpted Knight Kite-Shield */}
            <path
              d="M9.5 9.5L20 5.5L30.5 9.5V19.2C30.5 26.2 25.8 31.4 20 34.2C14.2 31.4 9.5 26.2 9.5 19.2V9.5Z"
              fill={`url(#prim-${uid})`}
              fillOpacity="0.72"
              stroke={`url(#gold-${uid})`}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Inner Beveled Face */}
            <path
              d="M12.5 11.8L20 8.8L27.5 11.8V19C27.5 24.1 24.1 28.2 20 30.5C15.9 28.2 12.5 24.1 12.5 19V11.8Z"
              fill={pal.bgMid}
              fillOpacity="0.6"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            {/* Radiant Crystal Core Cross */}
            <path
              d="M20 12.5L22.5 18L26.5 19.5L22.5 21L20 26.5L17.5 21L13.5 19.5L17.5 18Z"
              fill={pal.core}
            />
          </>
        )}

        {motif === 'heal' && (
          <>
            {/* Soft Emerald/Gold Lotus Ripple */}
            <ellipse cx="20" cy="30" rx="11.5" ry="3.2" fill="#34D399" fillOpacity="0.28" stroke="#A7F3D0" strokeWidth="1" />
            {/* Sacred Radiant Heart / Blossom */}
            <path
              d="M20 31.5C20 31.5 9 24.2 9 16C9 12.2 11.9 9.5 15.3 9.5C17.5 9.5 19.2 10.7 20 12.5C20.8 10.7 22.5 9.5 24.7 9.5C28.1 9.5 31 12.2 31 16C31 24.2 20 31.5 20 31.5Z"
              fill="#10B981"
              fillOpacity="0.72"
              stroke="#A7F3D0"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Luminous Golden Cross + Rising Sparkles */}
            <path d="M20 14.5V24.5M15 19.5H25" stroke="#FEF9C3" strokeWidth="3" strokeLinecap="round" />
            <circle cx="12" cy="8.5" r="1.4" fill="#FEF08A" />
            <circle cx="29" cy="10" r="1.2" fill="#FFFFFF" />
          </>
        )}

        {motif === 'buff' && (
          <>
            {/* Radiant Sunburst Halo */}
            <circle cx="20" cy="15" r="8.5" fill={`url(#gold-${uid})`} fillOpacity="0.25" stroke="#FDE047" strokeWidth="1.1" strokeDasharray="3 2" />
            {/* Ascending Sacred Banner Arrow */}
            <path
              d="M20 6L26.5 15.5H22.4V27.5H17.6V15.5H13.5L20 6Z"
              fill={`url(#gold-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Flanking Energy Wings */}
            <path d="M7.5 24.5C10.5 20 13.5 19 16 20.5" stroke={pal.rim} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M32.5 24.5C29.5 20 26.5 19 24 20.5" stroke={pal.rim} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M10 31.5C14 29 26 29 30 31.5" stroke={pal.primary} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {motif === 'lightning' && (
          <>
            {/* Crackling Electric Shockwave */}
            <circle cx="20" cy="20" r="13.5" stroke={pal.primary} strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="5 3" />
            {/* Outer High-Voltage Bolt */}
            <path
              d="M23.5 5L10.5 21.2H19.2L16.2 35L29.8 18.5H20.8L23.5 5Z"
              fill={`url(#prim-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* White-Hot Plasma Core */}
            <path
              d="M22.2 9.5L14.2 19.8H20.4L18.4 30L26.4 19.8H20.2L22.2 9.5Z"
              fill="#FFFFFF"
              fillOpacity="0.88"
            />
            {/* Arc Tendrils */}
            <path d="M8 14L11.5 16L9.5 18.5M32 25L28 23.5L30.5 20.5" stroke={pal.core} strokeWidth="1.3" strokeLinecap="round" />
          </>
        )}

        {motif === 'flame' && (
          <>
            {/* Blazing Heat Vortex Base */}
            <ellipse cx="20" cy="31.5" rx="11" ry="3" fill={pal.glow} fillOpacity="0.45" />
            {/* Outer Roaring Dragon Flame */}
            <path
              d="M21 5.5C22.2 11.2 30 14.8 30 22.8C30 29 25.6 33.6 20 33.6C14.1 33.6 10.2 29.2 10.2 23.5C10.2 18.8 13.1 15.2 15.8 12.8C15.4 15.6 16.9 17.2 18.2 18C17 13.3 18.4 8.7 21 5.5Z"
              fill={`url(#prim-${uid})`}
              stroke={pal.rim}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Incandescent Inner Flame Core */}
            <path
              d="M20.2 17.2C22.4 19.8 24.4 21.8 24.4 25C24.4 28 22.4 30.2 20 30.2C17.6 30.2 15.6 28 15.6 25C15.6 22.4 17.8 20 20.2 17.2Z"
              fill="#FEF08A"
            />
            <path
              d="M20 22.5C21.1 24 21.8 25.2 21.8 26.8C21.8 28.2 21 29.2 20 29.2C19 29.2 18.2 28.2 18.2 26.8C18.2 25.5 19.1 24.1 20 22.5Z"
              fill="#FFFFFF"
            />
          </>
        )}

        {motif === 'shadow' && (
          <>
            {/* Dark Void Singularity Ring */}
            <circle cx="20" cy="20" r="12.5" fill="#090214" fillOpacity="0.85" stroke={pal.primary} strokeWidth="1.6" />
            {/* Eclipse Crescent Slash */}
            <path
              d="M26 9.5C20.5 9.5 16 14 16 19.5C16 25 20.5 29.5 26 29.5C27.8 29.5 29.4 29 30.8 28.2C28.4 31.4 24.4 33.4 20 33.4C12.8 33.4 7 27.6 7 20.4C7 13.2 12.8 7.4 20 7.4C22.2 7.4 24.2 8 26 9.5Z"
              fill={`url(#prim-${uid})`}
              stroke="#F3E8FF"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Piercing Void Tear & Glowing Core Eye */}
            <path d="M11 30L30 10" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="26.5" cy="17.5" r="3.2" fill="#FDE047" />
            <circle cx="26.5" cy="17.5" r="1.4" fill="#FFFFFF" />
          </>
        )}

        {motif === 'aoe_burst' && (
          <>
            {/* Radiating Shockwave Rings */}
            <circle cx="20" cy="20" r="14.5" stroke={pal.rim} strokeOpacity="0.45" strokeWidth="1.3" strokeDasharray="3 3" />
            <circle cx="20" cy="20" r="9.5" stroke={pal.core} strokeOpacity="0.6" strokeWidth="1.2" />
            {/* Cataclysmic 8-Point Nova Starburst */}
            <path
              d="M20 4.5L23.5 14.5L33.5 11.5L26.5 20L33.5 28.5L23.5 25.5L20 35.5L16.5 25.5L6.5 28.5L13.5 20L6.5 11.5L16.5 14.5Z"
              fill={`url(#prim-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="20" r="4.5" fill={pal.core} />
            <circle cx="20" cy="20" r="2.2" fill="#FFFFFF" />
          </>
        )}

        {motif === 'orb' && (
          <>
            {/* Tilted Cosmic Orbital Rings */}
            <ellipse
              cx="20"
              cy="20"
              rx="15.5"
              ry="5.5"
              transform="rotate(-26 20 20)"
              stroke={pal.rim}
              strokeWidth="1.6"
              strokeOpacity="0.85"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="14.5"
              ry="4.8"
              transform="rotate(28 20 20)"
              stroke={pal.primary}
              strokeWidth="1.3"
              strokeOpacity="0.65"
            />
            {/* Glowing Painted Arcane Sphere */}
            <circle
              cx="20"
              cy="20"
              r="8.2"
              fill={`url(#prim-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />
            <circle cx="17.2" cy="17.2" r="2.5" fill="#FFFFFF" fillOpacity="0.85" />
          </>
        )}

        {motif === 'passive_aura' && (
          <>
            {/* Winged Hex Crest / Awakening Core */}
            <path
              d="M20 6.5L30.5 13V27L20 33.5L9.5 27V13L20 6.5Z"
              fill={`url(#prim-${uid})`}
              fillOpacity="0.5"
              stroke="#6EE7B7"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M20 10.5L24.2 19.5L20 29.5L15.8 19.5L20 10.5Z"
              fill={`url(#gold-${uid})`}
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>

      {/* Ornate Golden Corner Spark Accents on Ultimate */}
      {isUltimate && !isCircle && (
        <>
          <span className="pointer-events-none absolute top-[1px] left-[1px] h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_5px_#FDE047]" />
          <span className="pointer-events-none absolute top-[1px] right-[1px] h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_5px_#FDE047]" />
          <span className="pointer-events-none absolute bottom-[1px] left-[1px] h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_5px_#FDE047]" />
          <span className="pointer-events-none absolute bottom-[1px] right-[1px] h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_5px_#FDE047]" />
        </>
      )}
    </div>
  );
};

// ==================== 7K ORNATE CELESTIAL CIRCULAR PORTRAIT RING ====================

interface CelestialPortraitRingProps {
  size?: number;
  accentHex?: string;
  active?: boolean;
  dead?: boolean;
  className?: string;
}

export const CelestialPortraitRing: React.FC<CelestialPortraitRingProps> = ({
  size,
  accentHex = '#FBBF24',
  active = false,
  dead = false,
  className = '',
}) => {
  const rawUid = React.useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`pointer-events-none absolute z-10 overflow-visible ${
        size === undefined ? '-inset-[3px] h-[calc(100%+6px)] w-[calc(100%+6px)]' : 'inset-0'
      } ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`cel-gold-${uid}`} x1="8%" y1="6%" x2="92%" y2="94%">
          <stop offset="0%" stopColor={dead ? '#64748B' : '#FEF9C3'} />
          <stop offset="40%" stopColor={dead ? '#475569' : '#FBBF24'} />
          <stop offset="75%" stopColor={dead ? '#334155' : accentHex} />
          <stop offset="100%" stopColor={dead ? '#1E293B' : '#B45309'} />
        </linearGradient>
      </defs>

      {/* Outer Active Celestial Glow */}
      {active && !dead && (
        <circle
          cx="32"
          cy="32"
          r="31"
          stroke="#FEF08A"
          strokeOpacity="0.65"
          strokeWidth="2.8"
        />
      )}

      {/* Main Thin Ornate Golden Ring */}
      <circle
        cx="32"
        cy="32"
        r="29.5"
        stroke={`url(#cel-gold-${uid})`}
        strokeWidth={active ? '2.4' : '1.9'}
      />

      {/* Inner Hairline Metallic Rim */}
      <circle
        cx="32"
        cy="32"
        r="27.2"
        stroke={dead ? '#475569' : '#FEF3C7'}
        strokeOpacity={active ? '0.65' : '0.35'}
        strokeWidth="0.7"
      />

      {/* Celestial Crescent Arc Accent (Top-Left to Top-Right) */}
      {!dead && (
        <path
          d="M11 16C16.5 8 24 5.2 32 5.2C40 5.2 47.5 8 53 16"
          stroke="#FEF08A"
          strokeOpacity={active ? '0.95' : '0.72'}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      )}

      {/* Rim Diamond / 4-Point Star Accents (Top, Left, Right) */}
      {!dead && (
        <>
          <path
            d="M32 0.8L33.5 3.6L36.2 4.6L33.5 5.6L32 8.4L30.5 5.6L27.8 4.6L30.5 3.6Z"
            fill={active ? '#FFFFFF' : '#FEF08A'}
          />
          <polygon points="3.5,32 5.6,30.3 7.7,32 5.6,33.7" fill="#FDE047" />
          <polygon points="60.5,32 58.4,30.3 56.3,32 58.4,33.7" fill="#FDE047" />
        </>
      )}
    </svg>
  );
};

// ==================== 6-SLOT EQUIPMENT SILHOUETTE & ITEM ICON ====================

const SLOT_RARITY_ACCENT: Record<EquipmentRarity, string> = {
  R: '#94A3B8',
  SR: '#38BDF8',
  SSR: '#FBBF24',
  UR: '#E879F9',
};

interface EquipmentSlotIconProps {
  slot: EquipmentSlot;
  rarity?: EquipmentRarity;
  setId?: EquipmentSetId;
  equipped?: boolean;
  size?: number;
  className?: string;
}

export const EquipmentSlotIcon: React.FC<EquipmentSlotIconProps> = ({
  slot,
  rarity,
  setId,
  equipped = false,
  size = 28,
  className = '',
}) => {
  const strokeColor = equipped
    ? (setId ? EQUIPMENT_SETS[setId].accentHex : rarity ? SLOT_RARITY_ACCENT[rarity] : '#FDE047')
    : '#64748B';
  const fillColor = equipped
    ? rarity
      ? SLOT_RARITY_ACCENT[rarity]
      : '#38BDF8'
    : '#334155';

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={`shrink-0 ${equipped ? '' : 'opacity-60'} ${className}`}
      aria-hidden="true"
    >
      {slot === 'Weapon' && (
        <>
          <path
            d="M4.5 19.5L8.2 15.8M6.5 13.8L10.2 17.5M8.5 15.5L17.8 4.8L19.5 4.5L19.2 6.2L9.8 16.8"
            fill={equipped ? fillColor : 'none'}
            fillOpacity={equipped ? 0.35 : 0}
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {equipped && <path d="M10.5 13.5L17.6 6.4" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />}
        </>
      )}

      {slot === 'Helmet' && (
        <>
          <path
            d="M5.5 13.5C5.5 8.5 8.4 5 12 5C15.6 5 18.5 8.5 18.5 13.5V17.5H14.5V13.8H9.5V17.5H5.5V13.5Z"
            fill={fillColor}
            fillOpacity={equipped ? 0.35 : 0.15}
            stroke={strokeColor}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 4.5V11" stroke={equipped ? '#FFFFFF' : strokeColor} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {slot === 'Armor' && (
        <>
          <path
            d="M7.5 4.8L12 6.5L16.5 4.8L19.5 7.8L17.3 11.2L16.4 19.2H7.6L6.7 11.2L4.5 7.8L7.5 4.8Z"
            fill={fillColor}
            fillOpacity={equipped ? 0.35 : 0.15}
            stroke={strokeColor}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 7.5V16.5M9.5 11.2H14.5" stroke={equipped ? '#FFFFFF' : strokeColor} strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}

      {slot === 'Boots' && (
        <>
          <path
            d="M7 4.8H12.5V12.5L18.2 14.5C19 14.8 19.5 15.5 19.5 16.4V18.8H6.5V4.8H7Z"
            fill={fillColor}
            fillOpacity={equipped ? 0.35 : 0.15}
            stroke={strokeColor}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M6.5 16.3H19.3" stroke={equipped ? '#FFFFFF' : strokeColor} strokeWidth="1.3" />
        </>
      )}

      {slot === 'Accessory1' && (
        <>
          {/* Ornate Signet Ring */}
          <circle
            cx="12"
            cy="13.5"
            r="5.5"
            fill={fillColor}
            fillOpacity={equipped ? 0.22 : 0.08}
            stroke={strokeColor}
            strokeWidth="2.1"
          />
          <path
            d="M12 4.2L15.2 7.2L12 9.8L8.8 7.2L12 4.2Z"
            fill={equipped ? '#FDE047' : fillColor}
            stroke={equipped ? '#FFFFFF' : strokeColor}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </>
      )}

      {slot === 'Accessory2' && (
        <>
          {/* Arcane Necklace / Amulet */}
          <path
            d="M6.5 5.5C6.5 9.2 9 11.8 12 11.8C15 11.8 17.5 9.2 17.5 5.5"
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M12 11.8L16.2 15.6L12 19.8L7.8 15.6L12 11.8Z"
            fill={equipped ? fillColor : fillColor}
            fillOpacity={equipped ? 0.5 : 0.15}
            stroke={equipped ? '#FFFFFF' : strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};
