import React, { useEffect, useRef, useState } from 'react';
import { SkipForward } from 'lucide-react';
import {
  HEROES,
  ELEMENT_INFO,
  RARITY_INFO,
  RARITY_ORDER,
  type RarityType,
} from '../game/data';
import { PixelHeroSprite, RarityBadge } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/sound';
import {
  ChamferButton,
  GlowingElementOrb,
  HERO_ROLE_INFO,
  RoleDiamondBadge,
  StarFlare,
  resolveHeroRoleKind,
} from './ModernUiKit';
import type { SummonPullResult } from './GameModals';

interface GachaCutsceneProps {
  pulls: SummonPullResult[];
  onComplete: () => void;
}

type CutscenePhase =
  | 'ritual'
  | 'burst'
  | 'prelude_element'
  | 'prelude_class'
  | 'prelude_lock'
  | 'silhouette'
  | 'reveal';

const ELEMENT_EN: Record<string, string> = {
  Fire: 'FIRE',
  Water: 'WATER',
  Wind: 'WIND',
  Light: 'LIGHT',
  Dark: 'DARK',
};

// Golden Feathered Wing SVG matching Frames 28-30 of the UR Winged Gold Card Frame
const GoldenCardWing: React.FC<{ side: 'left' | 'right'; rarity: RarityType }> = ({
  side,
  rarity,
}) => {
  const isUR = rarity === 'UR';
  const isSSR = rarity === 'SSR';
  const gradId = `wing-grad-${side}-${rarity}`;
  const primary = isUR || isSSR ? '#FFF2CC' : rarity === 'SR' ? '#6EE7B7' : '#CBD5E1';
  const mid = isUR ? '#E6C786' : isSSR ? '#F59E0B' : rarity === 'SR' ? '#38BDF8' : '#94A3B8';
  const deep = isUR ? '#A855F7' : isSSR ? '#B45309' : rarity === 'SR' ? '#047857' : '#475569';

  return (
    <svg
      width="126"
      height="196"
      viewBox="0 0 126 196"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${
        side === 'left' ? 'animate-gacha-wing-left' : 'animate-gacha-wing-right'
      }`}
      style={{
        transform: side === 'right' ? 'scaleX(-1)' : undefined,
        filter: isUR
          ? 'drop-shadow(0 0 14px rgba(230, 199, 134, 0.8)) drop-shadow(0 0 22px rgba(168, 85, 247, 0.45))'
          : `drop-shadow(0 0 10px ${mid}99)`,
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="120" y1="90" x2="6" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primary} />
          <stop offset="52%" stopColor={mid} />
          <stop offset="100%" stopColor={deep} stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <g transform={side === 'right' ? 'translate(126 0) scale(-1 1)' : undefined}>
        {/* Primary sweeping upper wing feathers */}
        <path
          d="M122 92 C92 52 54 18 8 10 C32 34 52 58 76 76 C50 56 26 42 4 42 C30 62 56 80 82 92 C54 80 28 76 10 82 C36 96 62 104 90 108 C64 106 38 110 20 122 C48 124 76 122 102 120 C76 130 56 142 42 158 C72 150 96 138 122 120 Z"
          fill={`url(#${gradId})`}
          stroke="#FFF2CC"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Inner glowing gold feather highlights */}
        <path
          d="M118 96 C94 68 68 46 34 32 M116 104 C88 86 60 74 28 68 M114 112 C88 106 64 104 38 106"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

// Prismatic Lightning Cracks overlay for the 0.45s pure-black silhouette phase (Frames 19-22)
const SilhouetteLightningCracks: React.FC<{ isUR: boolean; accentHex: string }> = ({
  isUR,
  accentHex,
}) => (
  <svg
    viewBox="0 0 260 260"
    fill="none"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full select-none"
    style={{
      filter: isUR
        ? 'drop-shadow(0 0 8px #FDE047) drop-shadow(0 0 16px #C084FC)'
        : `drop-shadow(0 0 8px ${accentHex})`,
    }}
  >
    {/* Core shattering fracture lines radiating from chest */}
    <path
      d="M130 128 L102 88 L112 66 L82 28"
      stroke={isUR ? '#FFF2CC' : accentHex}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M130 128 L164 94 L156 72 L196 34"
      stroke={isUR ? '#E879F9' : '#FFF2CC'}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M130 128 L76 136 L58 124 L20 144"
      stroke={isUR ? '#38BDF8' : accentHex}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M130 128 L184 140 L204 128 L242 152"
      stroke={isUR ? '#FB7185' : '#FFF2CC'}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M130 128 L108 176 L94 196 L74 234"
      stroke={isUR ? '#A855F7' : accentHex}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M130 128 L156 178 L176 194 L194 236"
      stroke={isUR ? '#FDE047' : '#FFF2CC'}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Bright ignition core */}
    <circle cx="130" cy="128" r="10" fill="#FFFFFF" fillOpacity="0.92" />
    <circle cx="130" cy="128" r="22" fill={isUR ? '#E879F9' : accentHex} fillOpacity="0.34" />
  </svg>
);

// 30-FPS Flipbook-Synced Background Canvas rendering Phases 1-5 (Frames 1-30)
const SummonFlipbookCanvas: React.FC<{
  phase: CutscenePhase;
  rarity: RarityType;
  elementColor: string;
}> = ({ phase, rarity, elementColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<CutscenePhase>(phase);
  phaseRef.current = phase;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();
    const isUR = rarity === 'UR';
    const isSSR = rarity === 'SSR';
    const primaryHex = isUR
      ? '#C084FC'
      : isSSR
        ? '#F59E0B'
        : rarity === 'SR'
          ? '#34D399'
          : '#60A5FA';

    // Deterministic shattering crystal shards
    const shards = Array.from({ length: 24 }, (_, idx) => ({
      angle: (idx / 24) * Math.PI * 2 + (idx % 3) * 0.14,
      speed: 0.55 + (idx % 5) * 0.22,
      size: 6 + (idx % 4) * 4,
      spin: (idx % 2 === 0 ? 1 : -1) * (1.2 + (idx % 3) * 0.7),
      hue: (idx * 34) % 360,
    }));

    const draw = (now: number) => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(w * dpr));
      const ch = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const elapsed = (now - startMs) / 1000;
      const curPhase = phaseRef.current;
      const cx = cw / 2;
      const cy = ch / 2;
      const minDim = Math.min(cw, ch);

      ctx.clearRect(0, 0, cw, ch);

      // Deep cosmic gradient base
      const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.85);
      if (isUR) {
        bgGrad.addColorStop(0, 'rgba(62, 22, 108, 0.65)');
        bgGrad.addColorStop(0.45, 'rgba(20, 14, 42, 0.88)');
        bgGrad.addColorStop(1, '#05070E');
      } else if (isSSR) {
        bgGrad.addColorStop(0, 'rgba(116, 72, 16, 0.58)');
        bgGrad.addColorStop(0.5, 'rgba(22, 16, 30, 0.90)');
        bgGrad.addColorStop(1, '#05070E');
      } else {
        bgGrad.addColorStop(0, `${primaryHex}33`);
        bgGrad.addColorStop(0.55, 'rgba(12, 16, 32, 0.92)');
        bgGrad.addColorStop(1, '#05070E');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // PHASE 1: CONVERGENCE & RITUAL (Frames 1-6)
      if (curPhase === 'ritual' || curPhase === 'burst') {
        const floorY = cy + minDim * 0.14;
        const circleRx = minDim * (curPhase === 'burst' ? 0.36 : 0.28 + Math.min(0.08, elapsed * 0.16));
        const circleRy = circleRx * 0.32;

        ctx.save();
        ctx.translate(cx, floorY);

        // Perspective arcane summoning circle
        ctx.strokeStyle = isUR ? '#E6C786' : primaryHex;
        ctx.lineWidth = 2.4 * dpr;
        ctx.shadowColor = isUR ? '#FFF2CC' : primaryHex;
        ctx.shadowBlur = 16 * dpr;
        ctx.beginPath();
        ctx.ellipse(0, 0, circleRx, circleRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = isUR ? 'rgba(192, 132, 252, 0.8)' : `${primaryHex}99`;
        ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath();
        ctx.ellipse(0, 0, circleRx * 0.78, circleRy * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating hexagram inscribed in perspective
        const rot = elapsed * 2.4;
        for (let tri = 0; tri < 2; tri++) {
          ctx.beginPath();
          for (let v = 0; v < 3; v++) {
            const ang = rot + (v * Math.PI * 2) / 3 + tri * Math.PI;
            const px = Math.cos(ang) * circleRx * 0.78;
            const py = Math.sin(ang) * circleRy * 0.78;
            if (v === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = 'rgba(255, 242, 204, 0.65)';
          ctx.stroke();
        }
        ctx.restore();

        // Rising golden-prismatic light pillar (Frames 5-8)
        const pillarAlpha = curPhase === 'burst' ? 0.92 : Math.min(0.85, elapsed * 1.7);
        const pillarW = minDim * (curPhase === 'burst' ? 0.26 : 0.08 + elapsed * 0.18);
        const pillarGrad = ctx.createLinearGradient(cx - pillarW, 0, cx + pillarW, 0);
        pillarGrad.addColorStop(0, 'rgba(255,255,255,0)');
        pillarGrad.addColorStop(0.25, isUR ? `rgba(192,132,252,${pillarAlpha * 0.55})` : `${primaryHex}66`);
        pillarGrad.addColorStop(0.5, `rgba(255,248,220,${pillarAlpha})`);
        pillarGrad.addColorStop(0.75, isUR ? `rgba(244,114,182,${pillarAlpha * 0.55})` : `${primaryHex}66`);
        pillarGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = pillarGrad;
        ctx.fillRect(cx - pillarW, 0, pillarW * 2, floorY + circleRy * 0.4);
      }

      // PHASE 2: UR PRISMATIC BURST (Frames 7-12)
      if (curPhase === 'burst') {
        const pulse = (elapsed * 3.2) % 1;
        // Multi-spectrum rainbow shockwaves
        const ringCount = isUR ? 4 : 2;
        for (let r = 0; r < ringCount; r++) {
          const prog = (pulse + r / ringCount) % 1;
          const radius = minDim * (0.08 + prog * 0.55);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.lineWidth = (5 - prog * 3.5) * dpr;
          ctx.strokeStyle = isUR
            ? `hsla(${(r * 75 + elapsed * 180) % 360}, 95%, 74%, ${1 - prog})`
            : `${primaryHex}${Math.round((1 - prog) * 220)
                .toString(16)
                .padStart(2, '0')}`;
          ctx.stroke();
          ctx.restore();
        }

        // Solar flare starburst beams
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * 0.9);
        for (let b = 0; b < 12; b++) {
          ctx.rotate((Math.PI * 2) / 12);
          const beamLen = minDim * (0.35 + (b % 2) * 0.16);
          const g = ctx.createLinearGradient(0, 0, beamLen, 0);
          g.addColorStop(0, 'rgba(255, 250, 230, 0.85)');
          g.addColorStop(0.5, isUR ? `hsla(${(b * 30) % 360}, 92%, 70%, 0.45)` : `${primaryHex}66`);
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -4 * dpr);
          ctx.lineTo(beamLen, 0);
          ctx.lineTo(0, 4 * dpr);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // PHASE 3: ELEMENT & CLASS PRELUDE GLOW (Frames 13-18)
      if (
        curPhase === 'prelude_element' ||
        curPhase === 'prelude_class' ||
        curPhase === 'prelude_lock'
      ) {
        const auraColor = curPhase === 'prelude_class' ? '#E6C786' : elementColor;
        const g = ctx.createRadialGradient(cx, cy, minDim * 0.03, cx, cy, minDim * 0.42);
        g.addColorStop(0, `${auraColor}66`);
        g.addColorStop(0.55, `${auraColor}1A`);
        g.addColorStop(1, 'rgba(5,7,14,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);

        // Tilted arcane orbital rings (Frames 13, 17, 18)
        ctx.save();
        ctx.translate(cx, cy);
        for (let ring = 0; ring < 2; ring++) {
          ctx.save();
          ctx.rotate((ring === 0 ? 1 : -1) * 0.28 + Math.sin(elapsed * 2) * 0.06);
          ctx.strokeStyle = ring === 0 ? 'rgba(255, 242, 204, 0.72)' : `${auraColor}AA`;
          ctx.lineWidth = (ring === 0 ? 2.2 : 1.6) * dpr;
          ctx.beginPath();
          ctx.ellipse(0, 0, minDim * (0.28 + ring * 0.05), minDim * 0.11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // PHASE 4 & 5: SILHOUETTE SHATTER & FINAL WINGED REVEAL RAYS (Frames 19-30)
      if (curPhase === 'silhouette' || curPhase === 'reveal') {
        ctx.save();
        ctx.translate(cx, cy);
        const rayCount = isUR ? 16 : 10;
        ctx.rotate(elapsed * (curPhase === 'reveal' ? 0.35 : 0.8));
        for (let i = 0; i < rayCount; i++) {
          ctx.rotate((Math.PI * 2) / rayCount);
          const len = minDim * (curPhase === 'reveal' ? 0.65 : 0.45);
          const grad = ctx.createLinearGradient(0, 0, len, 0);
          if (isUR) {
            grad.addColorStop(0, 'rgba(255, 242, 204, 0.28)');
            grad.addColorStop(0.45, `hsla(${(i * 28 + elapsed * 40) % 360}, 88%, 68%, 0.18)`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
          } else {
            grad.addColorStop(0, `${primaryHex}3A`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -10 * dpr);
          ctx.lineTo(len, -24 * dpr);
          ctx.lineTo(len, 24 * dpr);
          ctx.lineTo(0, 10 * dpr);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating Prismatic Crystal Shards across Burst / Silhouette / Reveal
      if (curPhase !== 'ritual') {
        for (const s of shards) {
          const dist =
            minDim * (0.18 + ((elapsed * s.speed * 0.35) % 0.45));
          const sx = cx + Math.cos(s.angle + elapsed * 0.25) * dist;
          const sy = cy + Math.sin(s.angle + elapsed * 0.25) * dist * 0.72;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(elapsed * s.spin);
          ctx.fillStyle = isUR
            ? `hsla(${(s.hue + elapsed * 60) % 360}, 92%, 74%, 0.72)`
            : `${primaryHex}AA`;
          ctx.beginPath();
          const sz = s.size * dpr;
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.55, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [rarity, elementColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

export const GachaCutscene: React.FC<GachaCutsceneProps> = ({ pulls, onComplete }) => {
  // Determine highest rarity pulled to drive the cutscene tier
  const headline = pulls.reduce(
    (best, item) =>
      RARITY_ORDER[item.rarity] > RARITY_ORDER[best.rarity] ? item : best,
    pulls[0]
  );
  const rarity: RarityType = headline?.rarity ?? 'R';
  const heroDef = HEROES[headline?.heroId ?? ''] ?? HEROES.FireDragonFighter;
  const elem = ELEMENT_INFO[heroDef.element];
  const rInfo = RARITY_INFO[rarity];
  const roleKind = resolveHeroRoleKind(heroDef);
  const roleInfo = HERO_ROLE_INFO[roleKind];
  const isUR = rarity === 'UR';

  const [phase, setPhase] = useState<CutscenePhase>('ritual');

  useEffect(() => {
    soundFX.playSummonCutscene(rarity);

    const timers: number[] = [];
    const schedule = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (isUR) {
      // Full 30-Frame UR Cinematic Reveal Sequence:
      // 0ms    -> Phase 1: Convergence & Ritual (Frames 1-6)
      // 480ms  -> Phase 2: UR Prismatic Burst + Floating Crystal (Frames 7-12)
      // 1000ms -> Phase 3A: Element Crest Prelude (0.45s | Frames 14-15)
      // 1450ms -> Phase 3B: Class/Role Diamond Badge Prelude (0.45s | Frame 16)
      // 1900ms -> Phase 3C: Both Emblems Locked in Glowing Arcane Ring (0.35s | Frames 17-18)
      // 2250ms -> Phase 4: Pure-Black Col 0 Silhouette + Prismatic Lightning Cracks (0.45s | Frames 19-22)
      // 2700ms -> Phase 5: Full-Color Col 0 Reveal at 2.3x Scale inside Winged Gold Card Frame (Frames 23-30)
      // 4600ms -> Complete
      schedule(480, () => setPhase('burst'));
      schedule(1000, () => {
        soundFX.playUiClick();
        setPhase('prelude_element');
      });
      schedule(1450, () => {
        soundFX.playUiClick();
        setPhase('prelude_class');
      });
      schedule(1900, () => {
        soundFX.playConfirmChime();
        setPhase('prelude_lock');
      });
      schedule(2250, () => setPhase('silhouette'));
      schedule(2700, () => {
        soundFX.playVictoryFanfare();
        setPhase('reveal');
      });
      schedule(4700, () => onComplete());
    } else if (rarity === 'SSR') {
      // SSR Sequence (Skips UR-only Element & Class Prelude, keeps Silhouette -> 2.3x Winged Reveal)
      schedule(420, () => setPhase('burst'));
      schedule(880, () => setPhase('silhouette'));
      schedule(1330, () => {
        soundFX.playConfirmChime();
        setPhase('reveal');
      });
      schedule(2950, () => onComplete());
    } else {
      // SR / R Fast Sequence (Ritual -> Burst -> 0.45s Silhouette -> Col 0 Full-Color Reveal)
      schedule(360, () => setPhase('burst'));
      schedule(740, () => setPhase('silhouette'));
      schedule(1190, () => {
        soundFX.playConfirmChime();
        setPhase('reveal');
      });
      schedule(2450, () => onComplete());
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [rarity, isUR, onComplete]);

  return (
    <div
      onClick={() => {
        if (phase === 'reveal') {
          onComplete();
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#05070E] select-none ${
        (rarity === 'SSR' || rarity === 'UR') && (phase === 'burst' || phase === 'silhouette')
          ? 'animate-screen-shake'
          : ''
      }`}
    >
      {/* 30-FPS Flipbook VFX Canvas Layer */}
      <SummonFlipbookCanvas phase={phase} rarity={rarity} elementColor={elem.colorHex} />

      {/* Blinding White-Gold Flash on Reveal Transition */}
      {phase === 'reveal' && (
        <div className="animate-gacha-flash pointer-events-none absolute inset-0 z-40 bg-gradient-to-b from-[#FFF2CC] via-white to-[#E6C786]" />
      )}

      {/* Top-Right Chamfered Skip Button */}
      <div
        className="absolute top-5 right-5 z-50"
        onClick={(e) => e.stopPropagation()}
      >
        <ChamferButton variant="cancel" innerClassName="px-4 py-2 text-xs" onClick={onComplete}>
          <SkipForward className="h-4 w-4 text-[#E6C786]" />
          <span>ข้าม (Skip)</span>
        </ChamferButton>
      </div>

      {/* ==================== CENTER CINEMATIC STAGE ==================== */}
      <div className="relative z-20 flex w-full max-w-2xl flex-col items-center px-6 text-center">
        {/* PHASE 1 & 2: RITUAL & PRISMATIC CRYSTAL BURST (Frames 1-12) */}
        {(phase === 'ritual' || phase === 'burst') && (
          <div className="flex flex-col items-center">
            {phase === 'burst' ? (
              <div className="animate-gacha-emblem relative flex h-40 w-40 items-center justify-center">
                {/* Floating Prismatic Diamond Crystal (Frame 12) */}
                <svg
                  width="116"
                  height="148"
                  viewBox="0 0 116 148"
                  fill="none"
                  style={{
                    filter: isUR
                      ? 'drop-shadow(0 0 22px rgba(232,121,249,0.95)) drop-shadow(0 0 38px rgba(255,242,204,0.85))'
                      : `drop-shadow(0 0 22px ${rInfo.colorHex})`,
                  }}
                >
                  <defs>
                    <linearGradient id="prismCrystal" x1="16" y1="8" x2="100" y2="140" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="28%" stopColor={isUR ? '#38BDF8' : rInfo.colorHex} />
                      <stop offset="62%" stopColor={isUR ? '#E879F9' : '#FFF2CC'} />
                      <stop offset="100%" stopColor={isUR ? '#FDE047' : rInfo.colorHex} />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="58,4 104,54 58,144 12,54"
                    fill="url(#prismCrystal)"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <polygon points="58,4 82,54 58,144" fill="#FFFFFF" fillOpacity="0.28" />
                  <polygon points="58,4 58,144 34,54" fill="#0B0E17" fillOpacity="0.16" />
                </svg>
                <StarFlare size={36} dramatic className="absolute -top-3 right-2" />
              </div>
            ) : (
              <div className="flex h-36 w-36 items-center justify-center">
                <StarFlare size={64} dramatic />
              </div>
            )}

            <p className={`mt-4 font-display text-2xl font-bold tracking-wider ${rInfo.textClass} drop-shadow`}>
              {isUR
                ? phase === 'burst'
                  ? 'ผลึกปริซึมระดับ UR แตกกระจาย!!'
                  : 'วงเวทอัญเชิญจันทราทมิฬตื่นขึ้น...'
                : rarity === 'SSR'
                  ? 'ลำแสงสีทองระดับ SSR พุ่งทะยาน!'
                  : rarity === 'SR'
                    ? 'ปลุกพลังอัญเชิญระดับ SR...'
                    : 'กำลังอัญเชิญฮีโร่...'}
            </p>
          </div>
        )}

        {/* PHASE 3A (UR+ ONLY, 0.45s): ELEMENT CREST PRELUDE (Frames 14-15) */}
        {phase === 'prelude_element' && (
          <div key="prelude_element" className="animate-gacha-emblem flex flex-col items-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <div
                className="absolute inset-0 rounded-full blur-2xl"
                style={{ backgroundColor: `${elem.colorHex}66` }}
              />
              <div
                className="cosmic-ring-cw absolute inset-2 rounded-full border-2 border-dashed"
                style={{ borderColor: `${elem.colorHex}BB` }}
              />
              <GlowingElementOrb element={heroDef.element} size={116} />
              <StarFlare size={28} dramatic className="absolute -top-2 -right-2" />
            </div>
            <div className="mt-5 font-mono text-xs font-black tracking-[0.28em] text-[#E6C786] uppercase">
              {ELEMENT_EN[heroDef.element]} ELEMENT
            </div>
            <div
              className="mt-1 font-display text-3xl font-bold tracking-wide drop-shadow"
              style={{ color: elem.colorHex }}
            >
              ธาตุ{elem.nameThai}
            </div>
          </div>
        )}

        {/* PHASE 3B (UR+ ONLY, 0.45s): CLASS / ROLE DIAMOND BADGE PRELUDE (Frame 16) */}
        {phase === 'prelude_class' && (
          <div key="prelude_class" className="animate-gacha-emblem flex flex-col items-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#E6C786]/35 blur-2xl" />
              <div className="cosmic-ring-ccw absolute inset-2 rounded-full border-2 border-[#E6C786]/75" />
              <RoleDiamondBadge role={roleKind} size={120} />
              <StarFlare size={28} dramatic className="absolute -top-2 -left-2" />
            </div>
            <div className="mt-5 font-mono text-xs font-black tracking-[0.28em] text-[#E6C786] uppercase">
              CLASS: {roleInfo.en}
            </div>
            <div className="mt-1 font-display text-3xl font-bold tracking-wide text-[#FFF2CC] drop-shadow">
              {roleInfo.thai}
            </div>
          </div>
        )}

        {/* PHASE 3C (UR+ ONLY, 0.35s): BOTH EMBLEMS LOCKED IN ARCANE RING (Frames 17-18) */}
        {phase === 'prelude_lock' && (
          <div key="prelude_lock" className="animate-gacha-emblem flex flex-col items-center">
            <div className="relative flex h-48 w-80 items-center justify-center">
              {/* Glowing Arcane Ring Lock */}
              <div className="absolute inset-x-4 top-1/2 h-24 -translate-y-1/2 rounded-full border-2 border-[#FFF2CC]/85 shadow-[0_0_28px_rgba(230,199,134,0.8)]" />
              <div
                className="absolute inset-x-8 top-1/2 h-16 -translate-y-1/2 rounded-full border border-[#E6C786]/75"
                style={{ transform: 'translateY(-50%) rotate(-12deg)' }}
              />
              <StarFlare size={54} dramatic className="absolute z-10" />
              <div className="relative z-20 flex items-center gap-6">
                <GlowingElementOrb element={heroDef.element} size={86} />
                <RoleDiamondBadge role={roleKind} size={86} />
              </div>
            </div>
            <div className="mt-3 font-mono text-sm font-black tracking-[0.26em] text-[#FFF2CC] uppercase">
              {ELEMENT_EN[heroDef.element]} · {roleInfo.en}
            </div>
          </div>
        )}

        {/* PHASE 4 (0.45s): PURE-BLACK COL 0 SILHOUETTE + PRISMATIC LIGHTNING CRACKS (Frames 19-22) */}
        {phase === 'silhouette' && (
          <div key="silhouette" className="animate-gacha-silhouette relative flex flex-col items-center">
            <div className="relative flex h-64 w-64 items-center justify-center">
              <div
                className="absolute inset-4 rounded-full blur-3xl"
                style={{
                  background: isUR
                    ? 'radial-gradient(circle, rgba(192,132,252,0.75) 0%, rgba(253,224,71,0.35) 55%, transparent 80%)'
                    : `radial-gradient(circle, ${rInfo.colorHex}66 0%, transparent 78%)`,
                }}
              />
              {/* Normal Standing Idle Frame (Col 0) rendered as Pure-Black Silhouette */}
              <div className="relative z-10 scale-[1.5]">
                <PixelHeroSprite
                  heroId={heroDef.id}
                  size={106}
                  frameCol={SPRITE_COL.IDLE}
                  silhouette
                  silhouetteGlowColor={isUR ? '#C084FC' : rInfo.colorHex}
                />
              </div>
              {/* Jagged Prismatic Lightning Cracks */}
              <div className="relative z-20 pointer-events-none absolute inset-0">
                <SilhouetteLightningCracks isUR={isUR} accentHex={rInfo.colorHex} />
              </div>
            </div>
            <div className="mt-2 font-mono text-xs font-bold tracking-[0.26em] text-[#FFF2CC] uppercase">
              {isUR ? 'UR AWAKENING · เผยโฉมราชันย์...' : 'กำลังเผยโฉมฮีโร่...'}
            </div>
          </div>
        )}

        {/* PHASE 5: FULL-COLOR COL 0 AT 2.3x SCALE INSIDE WINGED GOLD CARD FRAME (Frames 25-30) */}
        {phase === 'reveal' && (
          <div key="reveal" className="flex flex-col items-center">
            {/* Winged Gold Card Assembly */}
            <div className="relative flex items-center justify-center">
              {/* Left & Right Golden Unfurling Wings */}
              <div className="-mr-7 hidden sm:block">
                <GoldenCardWing side="left" rarity={rarity} />
              </div>

              {/* Ornate Chamfered Gold Card Frame */}
              <div
                className={`ui-chamfer-card relative z-10 w-[240px] sm:w-[264px] ${
                  isUR || rarity === 'SSR' ? 'ui-chamfer-card-gold' : ''
                }`}
                style={{
                  boxShadow: isUR
                    ? '0 0 42px rgba(230, 199, 134, 0.55), 0 0 72px rgba(168, 85, 247, 0.45)'
                    : `0 0 32px ${rInfo.colorHex}66`,
                }}
              >
                <StarFlare size={34} dramatic className="absolute -top-4 -left-4 z-30" />
                <StarFlare size={24} className="absolute -right-3 -bottom-3 z-30" delayMs={320} />

                <div
                  className="ui-chamfer-card-inner ui-gold-sheen relative flex h-[288px] flex-col items-center justify-between overflow-hidden px-4 py-4 sm:h-[304px]"
                  style={{
                    background: isUR
                      ? 'radial-gradient(circle at 50% 44%, rgba(168,85,247,0.44) 0%, rgba(230,199,134,0.16) 44%, rgba(12,15,28,0.97) 82%)'
                      : rarity === 'SSR'
                        ? 'radial-gradient(circle at 50% 44%, rgba(245,158,11,0.38) 0%, rgba(16,18,32,0.97) 80%)'
                        : `radial-gradient(circle at 50% 44%, ${rInfo.colorHex}33 0%, rgba(12,16,28,0.97) 82%)`,
                  }}
                >
                  {/* Top Row: Rarity Badge + Element & Role Icons */}
                  <div className="relative z-20 flex w-full items-center justify-between">
                    <RarityBadge rarity={rarity} />
                    <div className="flex items-center gap-1.5">
                      <GlowingElementOrb element={heroDef.element} size={24} />
                      <RoleDiamondBadge role={roleKind} size={24} />
                    </div>
                  </div>

                  {/* Center Hero Sprite: Strictly Normal Standing Idle Frame (Col 0) scaled to 2.3x */}
                  <div className="relative z-10 flex flex-1 items-center justify-center">
                    <div className="animate-gacha-hero-23x">
                      <PixelHeroSprite
                        heroId={heroDef.id}
                        size={76}
                        frameCol={SPRITE_COL.IDLE}
                        facing="right"
                      />
                    </div>
                  </div>

                  {/* Bottom Card Plaque */}
                  <div className="relative z-20 w-full border-t border-[#E6C786]/35 pt-2 text-center">
                    <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E6C786] uppercase">
                      {ELEMENT_EN[heroDef.element]} · {roleInfo.en}
                    </div>
                  </div>
                </div>
              </div>

              <div className="-ml-7 hidden sm:block">
                <GoldenCardWing side="right" rarity={rarity} />
              </div>
            </div>

            {/* Hero Name, Rarity, Element & Class Details Plaque */}
            <div className="ui-modal-pop mt-5 flex flex-col items-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <RarityBadge rarity={rarity} />
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#FFF2CC]">
                  <GlowingElementOrb element={heroDef.element} size={18} />
                  ธาตุ{elem.nameThai}
                </span>
                <span className="text-[#E6C786]/45">·</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#E6C786]">
                  <RoleDiamondBadge role={roleKind} size={18} />
                  {roleInfo.thai}
                </span>
              </div>

              <h2 className="mt-1.5 font-display text-3xl font-bold tracking-wide text-white drop-shadow sm:text-4xl">
                {heroDef.nameThai}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-[#E6C786]">{heroDef.titleThai}</p>

              <p className="mt-3 font-mono text-[11px] text-slate-400">
                {pulls.length > 1
                  ? `อัญเชิญ ${pulls.length} ครั้ง · แตะหน้าจอเพื่อดูสรุปผลทั้งหมด`
                  : 'แตะหน้าจอเพื่อดำเนินการต่อ'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
