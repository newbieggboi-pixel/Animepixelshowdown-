import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ELEMENT_INFO,
  HEROES,
  RARITY_ORDER,
  type ElementType,
  type RarityType,
} from '../game/data';
import { PixelHeroSprite, RoleEmblem } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';
import { soundFX } from '../game/sound';
import { GlowingElementOrb, StarFlare } from './ModernUiKit';
import type { SummonPullResult } from './GameModals';
import { DiagonalCutInOverlay } from './DiagonalCutInOverlay';

interface GachaCutsceneProps {
  pulls: SummonPullResult[];
  onComplete: () => void;
}

type SequenceStage = 'charge' | 'shatter' | 'flipping' | 'results';

interface RarityVisualSpec {
  primary: string;
  bright: string;
  deep: string;
  rgb: string;
  labelClass: string;
  cardBorderStyle: React.CSSProperties;
  cardBg: string;
  pillarBg: string;
  coreAura: string;
  spriteGlow: string;
  flashBg: string;
  sparkleColors: string[];
  isPrismatic: boolean;
}

function getRarityVisualSpec(rarity: RarityType): RarityVisualSpec {
  switch (rarity) {
    case 'SECRET':
      return {
        primary: '#f43f5e',
        bright: '#fde047',
        deep: '#7e22ce',
        rgb: '244, 63, 94',
        labelClass:
          'bg-gradient-to-r from-rose-300 via-amber-200 to-purple-300 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(244,63,94,0.95)]',
        cardBorderStyle: {
          borderColor: 'rgba(244, 63, 94, 0.95)',
          boxShadow:
            '0 0 32px rgba(244,63,94,0.72), 0 0 52px rgba(126,34,206,0.58), inset 0 1px 0 rgba(254,240,138,0.7)',
        },
        cardBg:
          'linear-gradient(180deg, rgba(136,19,55,0.72) 0%, rgba(88,28,135,0.52) 42%, rgba(15,23,42,0.94) 84%, rgba(2,6,23,0.98) 100%)',
        pillarBg:
          'linear-gradient(180deg, transparent 0%, rgba(244,63,94,0.8) 18%, rgba(254,240,138,0.98) 48%, rgba(168,85,247,0.85) 75%, transparent 100%)',
        coreAura:
          'radial-gradient(circle at 50% 46%, rgba(244,63,94,0.55) 0%, rgba(250,204,21,0.34) 36%, rgba(126,34,206,0.28) 62%, transparent 80%)',
        spriteGlow:
          'drop-shadow(0 0 14px rgba(244,63,94,0.95)) drop-shadow(0 0 24px rgba(192,132,252,0.8))',
        flashBg:
          'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(244,63,94,0.9) 38%, rgba(126,34,206,0.68) 70%, transparent 100%)',
        sparkleColors: ['#f43f5e', '#fde047', '#c084fc', '#fb7185', '#ffffff'],
        isPrismatic: true,
      };
    case 'UR':
      return {
        primary: '#fbbf24',
        bright: '#fef08a',
        deep: '#a855f7',
        rgb: '232, 121, 249',
        labelClass:
          'bg-gradient-to-r from-amber-200 via-rose-300 to-sky-300 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(244,63,94,0.9)]',
        cardBorderStyle: {
          boxShadow:
            '0 0 28px rgba(244,63,94,0.55), 0 0 46px rgba(168,85,247,0.45), inset 0 1px 0 rgba(255,255,255,0.65)',
        },
        cardBg:
          'linear-gradient(180deg, rgba(134,25,143,0.62) 0%, rgba(159,18,57,0.42) 38%, rgba(15,23,42,0.92) 82%, rgba(2,6,23,0.97) 100%)',
        pillarBg:
          'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.65) 14%, rgba(244,63,94,0.85) 38%, rgba(254,240,138,0.98) 52%, rgba(192,132,252,0.82) 74%, transparent 100%)',
        coreAura:
          'radial-gradient(circle at 50% 46%, rgba(254,240,138,0.52) 0%, rgba(244,63,94,0.34) 36%, rgba(168,85,247,0.22) 60%, transparent 78%)',
        spriteGlow:
          'drop-shadow(0 0 12px rgba(254,240,138,0.95)) drop-shadow(0 0 22px rgba(244,63,94,0.75))',
        flashBg:
          'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(254,240,138,0.9) 35%, rgba(232,121,249,0.65) 68%, transparent 100%)',
        sparkleColors: ['#fef08a', '#fb7185', '#38bdf8', '#c084fc', '#4ade80', '#ffffff'],
        isPrismatic: true,
      };
    case 'SSR':
      return {
        primary: '#fbbf24',
        bright: '#fef08a',
        deep: '#d97706',
        rgb: '251, 191, 36',
        labelClass:
          'text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]',
        cardBorderStyle: {
          borderColor: 'rgba(251, 191, 36, 0.95)',
          boxShadow:
            '0 0 24px rgba(251,191,36,0.52), 0 0 42px rgba(245,158,11,0.34), inset 0 1px 0 rgba(254,249,195,0.55)',
        },
        cardBg:
          'linear-gradient(180deg, rgba(180,83,9,0.54) 0%, rgba(120,53,15,0.36) 44%, rgba(15,23,42,0.92) 84%, rgba(2,6,23,0.97) 100%)',
        pillarBg:
          'linear-gradient(180deg, transparent 0%, rgba(251,191,36,0.55) 14%, rgba(254,249,195,0.96) 50%, rgba(245,158,11,0.62) 82%, transparent 100%)',
        coreAura:
          'radial-gradient(circle at 50% 46%, rgba(254,240,138,0.48) 0%, rgba(251,191,36,0.26) 44%, transparent 76%)',
        spriteGlow:
          'drop-shadow(0 0 12px rgba(251,191,36,0.92)) drop-shadow(0 0 20px rgba(245,158,11,0.6))',
        flashBg:
          'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(254,240,138,0.85) 42%, rgba(251,191,36,0.45) 75%, transparent 100%)',
        sparkleColors: ['#fef9c3', '#fbbf24', '#f59e0b', '#ffffff'],
        isPrismatic: false,
      };
    case 'SR':
      return {
        primary: '#a855f7',
        bright: '#e9d5ff',
        deep: '#7e22ce',
        rgb: '168, 85, 247',
        labelClass:
          'text-purple-300 drop-shadow-[0_0_10px_rgba(168,85,247,0.95)]',
        cardBorderStyle: {
          borderColor: 'rgba(168, 85, 247, 0.88)',
          boxShadow:
            '0 0 18px rgba(168,85,247,0.42), inset 0 1px 0 rgba(233,213,255,0.4)',
        },
        cardBg:
          'linear-gradient(180deg, rgba(107,33,168,0.48) 0%, rgba(59,7,100,0.34) 48%, rgba(15,23,42,0.92) 86%, rgba(2,6,23,0.96) 100%)',
        pillarBg:
          'linear-gradient(180deg, transparent 0%, rgba(168,85,247,0.48) 18%, rgba(233,213,255,0.85) 50%, rgba(147,51,234,0.48) 82%, transparent 100%)',
        coreAura:
          'radial-gradient(circle at 50% 46%, rgba(192,132,252,0.38) 0%, rgba(168,85,247,0.18) 46%, transparent 74%)',
        spriteGlow: 'drop-shadow(0 0 10px rgba(192,132,252,0.8))',
        flashBg:
          'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(192,132,252,0.6) 50%, transparent 100%)',
        sparkleColors: ['#e9d5ff', '#c084fc', '#a855f7'],
        isPrismatic: false,
      };
    default:
      return {
        primary: '#38bdf8',
        bright: '#bae6fd',
        deep: '#0284c7',
        rgb: '56, 189, 248',
        labelClass:
          'text-sky-300 drop-shadow-[0_0_9px_rgba(56,189,248,0.9)]',
        cardBorderStyle: {
          borderColor: 'rgba(56, 189, 248, 0.82)',
          boxShadow:
            '0 0 16px rgba(56,189,248,0.35), inset 0 1px 0 rgba(186,230,253,0.35)',
        },
        cardBg:
          'linear-gradient(180deg, rgba(14,116,144,0.38) 0%, rgba(15,23,42,0.88) 54%, rgba(2,6,23,0.96) 100%)',
        pillarBg:
          'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.38) 20%, rgba(186,230,253,0.72) 50%, rgba(56,189,248,0.35) 80%, transparent 100%)',
        coreAura:
          'radial-gradient(circle at 50% 46%, rgba(56,189,248,0.3) 0%, rgba(14,165,233,0.12) 48%, transparent 74%)',
        spriteGlow: 'drop-shadow(0 0 8px rgba(56,189,248,0.72))',
        flashBg:
          'radial-gradient(circle, rgba(224,242,254,0.75) 0%, rgba(56,189,248,0.45) 55%, transparent 100%)',
        sparkleColors: ['#e0f2fe', '#38bdf8', '#7dd3fc'],
        isPrismatic: false,
      };
  }
}

interface CanvasBurstSignal {
  shatterAt: number;
  triggered: boolean;
}

// Continuous 60-FPS Cosmic Starfield + Stage 1 Energy Rings/Motes + Shatter Starburst/Confetti Canvas
const CosmicGachaCanvas: React.FC<{
  highestRarity: RarityType;
  stage: SequenceStage;
  burstSignalRef: React.MutableRefObject<CanvasBurstSignal>;
}> = ({ highestRarity, stage, burstSignalRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<SequenceStage>(stage);
  stageRef.current = stage;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spec = getRarityVisualSpec(highestRarity);
    const isUR = highestRarity === 'UR';

    // Background deep cosmic stars
    const stars = Array.from({ length: 135 }, (_, i) => ({
      x: ((i * 73.137) % 100) / 100,
      y: ((i * 41.913 + 17) % 100) / 100,
      size: 0.7 + (i % 4) * 0.55,
      twinkleSpeed: 1.4 + (i % 5) * 0.65,
      phase: i * 0.85,
      tint:
        i % 9 === 0
          ? '#fef08a'
          : i % 7 === 0
            ? '#bae6fd'
            : i % 11 === 0
              ? '#e9d5ff'
              : '#ffffff',
    }));

    // Inward-spiraling energy motes during Stage 1 Charge
    const chargeMotes = Array.from({ length: 46 }, (_, i) => ({
      angle: (i / 46) * Math.PI * 2 + (i % 3) * 0.12,
      radiusNorm: 0.12 + ((i * 19) % 45) / 100,
      speed: 0.55 + (i % 5) * 0.16,
      size: 1.8 + (i % 3) * 1.1,
      hueOffset: (i * 23) % 360,
    }));

    interface ShootingStar {
      x: number;
      y: number;
      vx: number;
      vy: number;
      length: number;
      width: number;
      color: string;
      life: number;
      maxLife: number;
    }

    interface ConfettiPiece {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      rot: number;
      vrot: number;
      color: string;
      shape: 'diamond' | 'ribbon' | 'star';
      life: number;
      maxLife: number;
    }

    const shootingStars: ShootingStar[] = [];
    const confetti: ConfettiPiece[] = [];
    let shockwaveStart = -1;

    const confettiPalette = isUR
      ? ['#fbbf24', '#f43f5e', '#38bdf8', '#c084fc', '#4ade80', '#fef08a', '#ffffff']
      : highestRarity === 'SSR'
        ? ['#fef08a', '#fbbf24', '#f59e0b', '#ffffff', '#fed7aa', '#38bdf8']
        : highestRarity === 'SR'
          ? ['#e9d5ff', '#c084fc', '#a855f7', '#f472b6', '#ffffff', '#38bdf8']
          : ['#bae6fd', '#38bdf8', '#7dd3fc', '#ffffff', '#818cf8', '#fef08a'];

    const spawnShatterExplosion = (cw: number, ch: number, dpr: number, nowSec: number) => {
      const cx = cw / 2;
      const cy = ch / 2;
      const minDim = Math.min(cw, ch);
      shockwaveStart = nowSec;

      // 20 outward radial shooting stars
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const spd = minDim * (0.65 + Math.random() * 0.85);
        shootingStars.push({
          x: cx + Math.cos(ang) * (minDim * 0.03),
          y: cy + Math.sin(ang) * (minDim * 0.03),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          length: (32 + Math.random() * 58) * dpr,
          width: (1.6 + Math.random() * 2.2) * dpr,
          color: confettiPalette[i % confettiPalette.length],
          life: 0,
          maxLife: 0.75 + Math.random() * 0.65,
        });
      }

      // 72 colorful confetti & crystal shards bursting outward
      const shapes: ('diamond' | 'ribbon' | 'star')[] = ['diamond', 'ribbon', 'star'];
      for (let i = 0; i < 72; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = minDim * (0.22 + Math.random() * 0.92);
        confetti.push({
          x: cx + (Math.random() - 0.5) * 24 * dpr,
          y: cy + (Math.random() - 0.5) * 34 * dpr,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - minDim * 0.08,
          size: (3.2 + Math.random() * 5.2) * dpr,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          color: confettiPalette[i % confettiPalette.length],
          shape: shapes[i % shapes.length],
          life: 0,
          maxLife: 1.6 + Math.random() * 2.2,
        });
      }
    };

    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let ambientTimer = 0;

    const drawFourPointStar = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number
    ) => {
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.closePath();
      c.fill();
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) / 1000));
      prevMs = now;
      const elapsed = (now - startMs) / 1000;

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

      const cx = cw / 2;
      const cy = ch / 2;
      const minDim = Math.min(cw, ch);
      const curStage = stageRef.current;

      // Trigger explosion once burst signal fires
      if (burstSignalRef.current.shatterAt > 0 && !burstSignalRef.current.triggered) {
        burstSignalRef.current.triggered = true;
        spawnShatterExplosion(cw, ch, dpr, elapsed);
      }

      // 1. Deep Cosmic Void + Rarity-Tinted Nebula Backdrop
      ctx.clearRect(0, 0, cw, ch);
      const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, Math.max(cw, ch) * 0.78);
      if (isUR) {
        const hue = (elapsed * 45) % 360;
        bgGrad.addColorStop(0, `hsla(${hue}, 68%, 26%, 0.56)`);
        bgGrad.addColorStop(0.38, `hsla(${(hue + 80) % 360}, 58%, 14%, 0.78)`);
        bgGrad.addColorStop(0.75, '#070917');
        bgGrad.addColorStop(1, '#02030a');
      } else {
        bgGrad.addColorStop(0, `rgba(${spec.rgb}, ${curStage === 'charge' ? 0.34 : 0.22})`);
        bgGrad.addColorStop(0.45, '#090d1f');
        bgGrad.addColorStop(1, '#02030a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // 2. Twinkling Deep-Space Starfield
      for (const st of stars) {
        const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * st.twinkleSpeed + st.phase));
        const sx = st.x * cw;
        const sy = st.y * ch;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.tint;
        if (st.size > 1.7) {
          drawFourPointStar(ctx, sx, sy, st.size * 2.1 * dpr);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, st.size * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 3. Stage 1 Charge: Pulsing Energy Rings + Inward-Spiraling Motes
      if (curStage === 'charge') {
        const chargeProg = Math.min(1, elapsed / 0.96);

        // Pulsing concentric energy rings
        for (let r = 0; r < 3; r++) {
          const cycle = (elapsed * 1.35 + r / 3) % 1;
          const rad = minDim * (0.14 + cycle * 0.32) * (1 + chargeProg * 0.14);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.lineWidth = (2.6 - cycle * 1.6) * dpr;
          const ringAlpha = (1 - cycle) * (0.5 + chargeProg * 0.48);
          ctx.strokeStyle = isUR
            ? `hsla(${(elapsed * 220 + r * 110) % 360}, 95%, 72%, ${ringAlpha})`
            : `rgba(${spec.rgb}, ${ringAlpha})`;
          ctx.shadowColor = isUR ? '#f43f5e' : spec.primary;
          ctx.shadowBlur = 16 * dpr;
          ctx.stroke();
          ctx.restore();
        }

        // Rotating arcane rune ring around center card
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * 1.6);
        const runeR = minDim * (0.24 - chargeProg * 0.03);
        ctx.strokeStyle = isUR
          ? `hsla(${(elapsed * 180) % 360}, 92%, 76%, 0.65)`
          : `rgba(${spec.rgb}, 0.58)`;
        ctx.lineWidth = 1.4 * dpr;
        ctx.setLineDash([6 * dpr, 8 * dpr]);
        ctx.beginPath();
        ctx.arc(0, 0, runeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Floating motes converging toward center card
        for (const m of chargeMotes) {
          const pull = (elapsed * m.speed) % 1;
          const dist = minDim * (0.48 * (1 - pull) + 0.06);
          const ang = m.angle + elapsed * 1.2 + pull * 1.4;
          const mx = cx + Math.cos(ang) * dist;
          const my = cy + Math.sin(ang) * dist * 0.85;
          const a = Math.sin(pull * Math.PI) * 0.92;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = isUR
            ? `hsl(${(m.hueOffset + elapsed * 180) % 360}, 95%, 74%)`
            : spec.bright;
          ctx.shadowColor = isUR ? '#c084fc' : spec.primary;
          ctx.shadowBlur = 10 * dpr;
          drawFourPointStar(ctx, mx, my, m.size * 1.5 * dpr);
          ctx.restore();
        }
      }

      // 4. Shatter Shockwave Rings
      if (shockwaveStart >= 0) {
        const swAge = elapsed - shockwaveStart;
        if (swAge < 0.95) {
          const ringCount = isUR ? 3 : highestRarity === 'SSR' ? 2 : 1;
          for (let r = 0; r < ringCount; r++) {
            const p = Math.min(1, Math.max(0, (swAge - r * 0.08) / 0.72));
            if (p <= 0 || p >= 1) continue;
            const rad = minDim * (0.06 + Math.pow(p, 0.72) * 0.78);
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.lineWidth = (6.5 * (1 - p) + 1) * dpr;
            ctx.strokeStyle = isUR
              ? `hsla(${(r * 105 + elapsed * 240) % 360}, 96%, 72%, ${1 - p})`
              : `rgba(${spec.rgb}, ${1 - p})`;
            ctx.shadowColor = isUR ? '#fef08a' : spec.primary;
            ctx.shadowBlur = 18 * dpr;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 5. Ambient Shooting Stars in Stage 2 & Stage 3
      if (curStage === 'flipping' || curStage === 'results') {
        ambientTimer += dt;
        if (ambientTimer > 0.95) {
          ambientTimer = 0;
          const fromLeft = Math.random() > 0.5;
          const startX = fromLeft ? -20 : cw + 20;
          const startY = Math.random() * ch * 0.45;
          const dirX = fromLeft ? 1 : -1;
          shootingStars.push({
            x: startX,
            y: startY,
            vx: dirX * (cw * (0.45 + Math.random() * 0.35)),
            vy: ch * (0.12 + Math.random() * 0.16),
            length: (42 + Math.random() * 44) * dpr,
            width: 1.6 * dpr,
            color: confettiPalette[Math.floor(Math.random() * confettiPalette.length)],
            life: 0,
            maxLife: 1.1,
          });
        }
      }

      // 6. Update & Draw Shooting Stars
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          shootingStars.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const speed = Math.hypot(s.vx, s.vy) || 1;
        const nx = s.vx / speed;
        const ny = s.vy / speed;
        const alpha = 1 - s.life / s.maxLife;

        ctx.save();
        ctx.globalAlpha = alpha;
        const grad = ctx.createLinearGradient(
          s.x,
          s.y,
          s.x - nx * s.length,
          s.y - ny * s.length
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, s.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - nx * s.length, s.y - ny * s.length);
        ctx.stroke();

        // Luminous head star
        ctx.fillStyle = '#ffffff';
        drawFourPointStar(ctx, s.x, s.y, s.width * 2.1);
        ctx.restore();
      }

      // 7. Update & Draw Confetti & Crystal Shards
      for (let i = confetti.length - 1; i >= 0; i--) {
        const p = confetti[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          confetti.splice(i, 1);
          continue;
        }
        const drag = Math.pow(0.28, dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 42 * dpr * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const t = p.life / p.maxLife;
        const alpha = t < 0.7 ? 0.95 : (1 - t) / 0.3;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.62, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.62, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          const flutter = Math.cos(p.life * 10 + i);
          ctx.fillRect(-p.size * 0.7, -p.size * 0.3 * flutter, p.size * 1.4, Math.max(1.5, p.size * 0.55));
        } else {
          drawFourPointStar(ctx, 0, 0, p.size * 1.15);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [highestRarity, burstSignalRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

// Ornate Central Mystic Tarot / Summon Card (Stage 1)
const MysticTarotCard: React.FC<{
  rarity: RarityType;
  shattering: boolean;
}> = ({ rarity, shattering }) => {
  const spec = getRarityVisualSpec(rarity);
  const isUR = rarity === 'UR';

  return (
    <div
      className={`relative flex items-center justify-center ${
        shattering ? 'gacha-tarot-shatter' : 'gacha-tarot-charge'
      }`}
    >
      {/* Intense Radial Aura Behind Tarot Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-12 rounded-full blur-3xl"
        style={{
          background: isUR
            ? 'conic-gradient(from 0deg, rgba(244,63,94,0.7), rgba(251,191,36,0.75), rgba(74,222,128,0.65), rgba(56,189,248,0.72), rgba(168,85,247,0.75), rgba(244,63,94,0.7))'
            : `radial-gradient(circle, rgba(${spec.rgb}, 0.78) 0%, rgba(${spec.rgb}, 0.28) 48%, transparent 74%)`,
        }}
      />

      {/* Outer Card Frame */}
      <div
        className={`relative h-[220px] w-[144px] rounded-2xl p-[2.5px] sm:h-[268px] sm:w-[176px] ${
          isUR ? 'gacha-prismatic-border' : ''
        }`}
        style={
          isUR
            ? {
                boxShadow:
                  '0 0 36px rgba(251,191,36,0.65), 0 0 64px rgba(168,85,247,0.55)',
              }
            : {
                background: `linear-gradient(145deg, ${spec.bright}, ${spec.primary}, ${spec.deep})`,
                boxShadow: `0 0 34px rgba(${spec.rgb}, 0.78), 0 0 64px rgba(${spec.rgb}, 0.42)`,
              }
        }
      >
        <div
          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[14px]"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, #1c2242 0%, #0d1226 58%, #070a16 100%)',
          }}
        >
          {/* Ornate Celestial Tarot Filigree SVG */}
          <svg
            viewBox="0 0 180 272"
            fill="none"
            className="h-full w-full p-2"
            aria-hidden="true"
          >
            {/* Outer & Inner Filigree Borders */}
            <rect
              x="6"
              y="6"
              width="168"
              height="260"
              rx="10"
              stroke={spec.bright}
              strokeOpacity="0.82"
              strokeWidth="1.4"
            />
            <rect
              x="13"
              y="13"
              width="154"
              height="246"
              rx="7"
              stroke={spec.primary}
              strokeOpacity="0.55"
              strokeWidth="1"
              strokeDasharray="4 3"
            />

            {/* Four Corner Diamonds */}
            {[
              [22, 22],
              [158, 22],
              [22, 250],
              [158, 250],
            ].map(([cx, cy], idx) => (
              <polygon
                key={idx}
                points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                fill={spec.bright}
                fillOpacity="0.85"
              />
            ))}

            {/* Top & Bottom Celestial Crescents */}
            <path
              d="M78 38 A14 14 0 1 0 102 38 A10 10 0 1 1 78 38 Z"
              fill={spec.bright}
              fillOpacity="0.9"
            />
            <path
              d="M78 234 A14 14 0 1 1 102 234 A10 10 0 1 0 78 234 Z"
              fill={spec.bright}
              fillOpacity="0.9"
            />

            {/* Vertical Axis Line */}
            <line
              x1="90"
              y1="54"
              x2="90"
              y2="218"
              stroke={spec.primary}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <line
              x1="34"
              y1="136"
              x2="146"
              y2="136"
              stroke={spec.primary}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />

            {/* Concentric Mystic Circles */}
            <circle
              cx="90"
              cy="136"
              r="52"
              stroke={spec.bright}
              strokeOpacity="0.72"
              strokeWidth="1.4"
            />
            <circle
              cx="90"
              cy="136"
              r="38"
              stroke={spec.primary}
              strokeOpacity="0.85"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />

            {/* 8-Point Celestial Starburst */}
            <polygon
              points="90,74 100,124 144,136 100,148 90,198 80,148 36,136 80,124"
              fill={spec.primary}
              fillOpacity="0.32"
              stroke={spec.bright}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <polygon
              points="90,94 97,129 130,136 97,143 90,178 83,143 50,136 83,129"
              fill="#ffffff"
              fillOpacity="0.82"
            />
            <circle cx="90" cy="136" r="10" fill="#ffffff" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export const GachaCutscene: React.FC<GachaCutsceneProps> = ({ pulls, onComplete }) => {
  const isSingle = pulls.length === 1;

  // Highest rarity in batch controls Stage 1 charge glow, energy rings, horizontal flare & burst
  const highestRarity: RarityType = useMemo(() => {
    if (!pulls.length) return 'R';
    return pulls.reduce<RarityType>(
      (best, item) => (RARITY_ORDER[item.rarity] > RARITY_ORDER[best] ? item.rarity : best),
      pulls[0].rarity
    );
  }, [pulls]);

  const highestSpec = useMemo(() => getRarityVisualSpec(highestRarity), [highestRarity]);
  const legendaryPullHeroIds = useMemo(
    () =>
      pulls
        .filter((p) => p.rarity === 'UR' || p.rarity === 'SECRET')
        .map((p) => p.heroId),
    [pulls]
  );

  const [stage, setStage] = useState<SequenceStage>('charge');
  const [showFlare, setShowFlare] = useState(false);
  const [flippedCount, setFlippedCount] = useState(0);
  const [cutInQueueIdx, setCutInQueueIdx] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);
  const skippedRef = useRef(false);
  const cutInTriggeredRef = useRef(false);
  const burstSignalRef = useRef<CanvasBurstSignal>({ shatterAt: 0, triggered: false });

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerLegendaryCutInIfNeeded = useCallback(() => {
    if (cutInTriggeredRef.current || legendaryPullHeroIds.length === 0) return false;
    cutInTriggeredRef.current = true;
    setCutInQueueIdx(0);
    return true;
  }, [legendaryPullHeroIds]);

  const handleAdvanceCutIn = useCallback(() => {
    setCutInQueueIdx((prev) => {
      if (prev === null) return null;
      const next = prev + 1;
      if (next < legendaryPullHeroIds.length) {
        return next;
      }
      return null;
    });
  }, [legendaryPullHeroIds.length]);

  // Fast-forward/Skip straight to Stage 3 (All cards revealed + Results header + CONFIRM)
  const fastForwardToResults = useCallback(() => {
    if (skippedRef.current || stage === 'results') return;
    skippedRef.current = true;
    clearAllTimers();

    if (!burstSignalRef.current.triggered) {
      burstSignalRef.current.shatterAt = performance.now();
    }
    setShowFlare(false);
    setStage('results');
    setFlippedCount(pulls.length);

    const startedCutIn = triggerLegendaryCutInIfNeeded();
    if (!startedCutIn) {
      if (highestRarity === 'UR' || highestRarity === 'SECRET') {
        soundFX.playVictoryFanfare();
      } else if (highestRarity === 'SSR') {
        soundFX.playConfirmChime();
      } else {
        soundFX.playCardFlipReveal(highestRarity, pulls.length - 1);
      }
    }
  }, [stage, clearAllTimers, pulls.length, highestRarity, triggerLegendaryCutInIfNeeded]);

  // Orchestrate exact 3-stage cinematic timeline:
  // Stage 1 (0.0s – 1.2s): Central Mystic Card Charge -> Horizontal Flare -> Shatter Burst
  // Stage 2 (1.2s – 3.5s): 10 Vertical Card Strips Sequential 3D Flip (120ms stagger L->R)
  // Stage 3 (3.5s+): UR/SECRET Diagonal Cut-In Reveal -> Fade in Results + CONFIRM
  useEffect(() => {
    skippedRef.current = false;
    cutInTriggeredRef.current = false;
    burstSignalRef.current = { shatterAt: 0, triggered: false };
    setStage('charge');
    setShowFlare(false);
    setFlippedCount(0);
    setCutInQueueIdx(null);

    soundFX.playSummonCutscene(highestRarity);

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    // Horizontal blinding flare builds right before shatter
    schedule(760, () => {
      setShowFlare(true);
    });

    // Shatter & cosmic starburst explosion
    schedule(960, () => {
      setStage('shatter');
      burstSignalRef.current.shatterAt = performance.now();
      soundFX.playSummonShatter(highestRarity);
    });

    // Stage 2: Show face-down vertical card strips at 1.20s
    schedule(1200, () => {
      setShowFlare(false);
      setStage('flipping');
    });

    // Flip each card sequentially left-to-right (120ms stagger)
    const firstFlipMs = 1380;
    const staggerMs = 120;
    pulls.forEach((pull, idx) => {
      schedule(firstFlipMs + idx * staggerMs, () => {
        setFlippedCount((prev) => Math.max(prev, idx + 1));
        soundFX.playCardFlipReveal(pull.rarity, idx);
      });
    });

    // Stage 3: Results header & CONFIRM button fade-in (~3.5s for 10x, ~2.1s for 1x)
    const stage3Delay = isSingle ? 2100 : Math.max(3450, firstFlipMs + pulls.length * staggerMs + 720);
    schedule(stage3Delay, () => {
      setStage('results');
      const startedCutIn = triggerLegendaryCutInIfNeeded();
      if (!startedCutIn) {
        if (highestRarity === 'UR' || highestRarity === 'SECRET') {
          soundFX.playVictoryFanfare();
        } else if (highestRarity === 'SSR') {
          soundFX.playConfirmChime();
        }
      }
    });

    return () => {
      clearAllTimers();
    };
  }, [pulls, isSingle, highestRarity, clearAllTimers, triggerLegendaryCutInIfNeeded]);

  const handleBackdropTap = () => {
    if (cutInQueueIdx !== null) return;
    if (stage !== 'results') {
      fastForwardToResults();
    }
  };

  return (
    <div
      onClick={handleBackdropTap}
      role="dialog"
      aria-modal="true"
      aria-label={isSingle ? 'Summon Result' : '10x Summon Results'}
      className={`fixed inset-0 z-[70] flex h-dvh w-screen flex-col justify-between overflow-hidden bg-[#03050d] select-none ${
        stage === 'shatter' && (highestRarity === 'SSR' || highestRarity === 'UR')
          ? 'animate-screen-shake'
          : ''
      }`}
    >
      {/* Continuous 60-FPS Dark Cosmic Starfield + Energy Rings + Shatter Starburst/Confetti */}
      <CosmicGachaCanvas
        highestRarity={highestRarity}
        stage={stage}
        burstSignalRef={burstSignalRef}
      />

      {/* Stage 1 Blinding Horizontal Anamorphic Light Flare */}
      {showFlare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          <div
            className="gacha-horizontal-flare h-24 w-full sm:h-32"
            style={{
              background:
                highestRarity === 'UR'
                  ? 'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.85) 18%, rgba(192,132,252,0.95) 36%, rgba(255,255,255,1) 50%, rgba(251,191,36,0.95) 64%, rgba(244,63,94,0.85) 82%, transparent 100%)'
                  : `linear-gradient(90deg, transparent 0%, rgba(${highestSpec.rgb}, 0.55) 20%, ${highestSpec.bright} 44%, #ffffff 50%, ${highestSpec.bright} 56%, rgba(${highestSpec.rgb}, 0.55) 80%, transparent 100%)`,
              filter: 'blur(6px)',
            }}
          />
          <div
            className="gacha-horizontal-flare absolute h-2.5 w-full bg-white"
            style={{
              boxShadow:
                highestRarity === 'UR'
                  ? '0 0 40px 14px rgba(254,240,138,0.95), 0 0 80px 24px rgba(232,121,249,0.85)'
                  : `0 0 38px 12px ${highestSpec.primary}`,
            }}
          />
        </div>
      )}

      {/* Brief Shatter Core Screen Flash */}
      {stage === 'shatter' && (
        <div
          aria-hidden="true"
          className="animate-gacha-flash pointer-events-none absolute inset-0 z-30"
          style={{
            background:
              highestRarity === 'UR'
                ? 'radial-gradient(circle, #ffffff 0%, rgba(254,240,138,0.92) 32%, rgba(232,121,249,0.65) 70%, transparent 100%)'
                : `radial-gradient(circle, #ffffff 0%, ${highestSpec.bright}cc 38%, rgba(${highestSpec.rgb}, 0.45) 72%, transparent 100%)`,
          }}
        />
      )}

      {/* ==================== TOP HEADER SLOT (STAGE 3 RESULT TITLE) ==================== */}
      <div className="relative z-20 flex h-12 shrink-0 items-center justify-center px-4 pt-2 sm:h-16 sm:pt-3">
        {stage === 'results' && (
          <div className="gacha-stage3-in flex items-center justify-center gap-2.5 sm:gap-3.5">
            <StarFlare size={22} dramatic />
            <h2
              className="gui-float-text font-display text-lg font-extrabold tracking-wider text-white sm:text-2xl md:text-3xl"
              style={{
                textShadow:
                  highestRarity === 'UR'
                    ? '0 2px 0 rgba(0,0,0,0.95), 0 0 18px rgba(244,63,94,0.85), 0 0 32px rgba(251,191,36,0.75)'
                    : `0 2px 0 rgba(0,0,0,0.95), 0 0 18px rgba(${highestSpec.rgb}, 0.85)`,
              }}
            >
              {isSingle ? 'Summon Result' : '10x Summon Results'}
            </h2>
            <StarFlare size={22} dramatic delayMs={260} />
          </div>
        )}
      </div>

      {/* ==================== CENTER STAGE: STAGE 1 TAROT CARD OR STAGE 2–3 CARD STRIPS ==================== */}
      <div className="relative z-20 flex min-h-0 flex-1 items-center justify-center px-2 py-1 sm:px-6 sm:py-2">
        {/* STAGE 1: Central Mystic Tarot Card Charge & Burst */}
        {(stage === 'charge' || stage === 'shatter') && (
          <MysticTarotCard rarity={highestRarity} shattering={stage === 'shatter'} />
        )}

        {/* STAGE 2 & STAGE 3: 10 Vertical Card Strips (or 1 Large Centered Card) */}
        {(stage === 'flipping' || stage === 'results') && (
          <div
            className={
              isSingle
                ? 'flex h-[min(62dvh,360px)] w-[min(46vw,210px)] items-stretch justify-center'
                : 'grid h-[min(60dvh,350px)] w-full max-w-6xl grid-cols-10 gap-1 sm:gap-1.5 md:gap-2'
            }
          >
            {pulls.map((item, idx) => {
              const isFlipped = idx < flippedCount;
              const def = HEROES[item.heroId];
              const elKey: ElementType = item.element ?? def?.element ?? 'Light';
              const elInfo = ELEMENT_INFO[elKey];
              const spec = getRarityVisualSpec(item.rarity);
              const shardsTag = `+${item.shardsGained > 0 ? item.shardsGained : 10} เศษ`;
              const isHighRarity = item.rarity === 'SSR' || item.rarity === 'UR';

              return (
                <div
                  key={`${item.heroId}-${idx}`}
                  className="gacha-card-scene relative h-full w-full"
                >
                  {/* Individual Vertical Light Pillar Behind Strip (Ignites Immediately on Flip) */}
                  {isFlipped && (
                    <div
                      aria-hidden="true"
                      className="gacha-pillar-ignite pointer-events-none absolute -top-24 -bottom-24 left-1/2 z-0 w-[138%] blur-[8px]"
                      style={{ background: spec.pillarBg }}
                    />
                  )}

                  {/* Intense Reveal Burst Flash on SSR / UR Flip */}
                  {isFlipped && isHighRarity && (
                    <div
                      aria-hidden="true"
                      className="gacha-reveal-flash pointer-events-none absolute -inset-4 z-30 rounded-2xl"
                      style={{ background: spec.flashBg }}
                    />
                  )}

                  {/* 3D Y-Axis Flipping Card Container */}
                  <div className={`gacha-card-inner z-10 ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* ---------- FACE-DOWN BACK: Translucent Slate-Blue Tarot Strip ---------- */}
                    <div
                      className="gacha-card-face flex flex-col items-center justify-center overflow-hidden rounded-lg border border-sky-300/30 bg-gradient-to-b from-slate-700/75 via-slate-900/90 to-slate-950/95 shadow-[inset_0_1px_0_rgba(186,230,253,0.22),0_6px_18px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:rounded-xl"
                    >
                      <div className="pointer-events-none absolute inset-1 rounded-md border border-sky-200/15 sm:rounded-lg" />
                      <svg
                        viewBox="0 0 48 120"
                        fill="none"
                        className="h-3/4 w-3/4 opacity-60"
                        aria-hidden="true"
                      >
                        <line x1="24" y1="10" x2="24" y2="110" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="1" />
                        <polygon
                          points="24,38 36,60 24,82 12,60"
                          stroke="#bae6fd"
                          strokeOpacity="0.7"
                          strokeWidth="1.2"
                          fill="#38bdf8"
                          fillOpacity="0.14"
                        />
                        <circle cx="24" cy="60" r="4" fill="#e0f2fe" fillOpacity="0.8" />
                      </svg>
                    </div>

                    {/* ---------- FACE-UP FRONT: Hero Reveal Strip ---------- */}
                    <div
                      className={`gacha-card-face gacha-card-front h-full w-full overflow-hidden rounded-lg sm:rounded-xl ${
                        spec.isPrismatic
                          ? 'gacha-prismatic-border p-[2px]'
                          : 'border-[1.5px]'
                      }`}
                      style={spec.cardBorderStyle}
                    >
                      <div
                        className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[6px] px-0.5 py-1.5 sm:rounded-[10px] sm:px-1.5 sm:py-2"
                        style={{ background: spec.cardBg }}
                      >
                        {/* Inner Core Glow Behind Sprite */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{ background: spec.coreAura }}
                        />

                        {/* Rising Sparkles for SSR & UR */}
                        {isHighRarity && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-hidden"
                          >
                            {[0, 1, 2, 3, 4].map((spIdx) => (
                              <span
                                key={spIdx}
                                className="gacha-sparkle-particle absolute rounded-full"
                                style={{
                                  width: spIdx % 2 === 0 ? '4px' : '3px',
                                  height: spIdx % 2 === 0 ? '4px' : '3px',
                                  left: `${14 + ((spIdx * 19 + idx * 9) % 70)}%`,
                                  bottom: `${6 + ((spIdx * 13) % 28)}%`,
                                  backgroundColor:
                                    spec.sparkleColors[spIdx % spec.sparkleColors.length],
                                  boxShadow: `0 0 8px ${spec.sparkleColors[spIdx % spec.sparkleColors.length]}`,
                                  animationDelay: `${(spIdx * 0.38 + idx * 0.11) % 2.1}s`,
                                  animationDuration: `${1.85 + (spIdx % 3) * 0.4}s`,
                                }}
                              />
                            ))}
                          </div>
                        )}

                        {/* Top Row: Top-Left Element + Role Icons + Top-Right NEW / +10 เศษ Tag */}
                        <div className="relative z-10 flex w-full items-start justify-between gap-0.5 px-0.5">
                          <div className="flex items-center gap-0.5">
                            <div
                              className="flex shrink-0 items-center justify-center rounded-full bg-slate-950/80 p-0.5 shadow"
                              title={`ธาตุ${elInfo.nameThai}`}
                            >
                              <GlowingElementOrb
                                element={elKey}
                                size={isSingle ? 20 : 13}
                              />
                            </div>
                            {def?.role && (
                              <div className="flex shrink-0 items-center justify-center rounded-full bg-slate-950/80 p-0.5 shadow">
                                <RoleEmblem
                                  role={def.role}
                                  size={isSingle ? 18 : 12}
                                />
                              </div>
                            )}
                          </div>

                          {item.isNew ? (
                            <span
                              className={`shrink-0 rounded px-1 py-[1px] font-mono font-extrabold tracking-tight text-emerald-200 bg-emerald-600/90 shadow-[0_0_8px_rgba(16,185,129,0.85)] ${
                                isSingle ? 'text-[10px] px-1.5' : 'text-[7px] sm:text-[8.5px]'
                              }`}
                            >
                              NEW
                            </span>
                          ) : (
                            <span
                              className={`max-w-[75%] truncate font-display font-bold text-amber-200 gui-float-text ${
                                isSingle ? 'text-[11px]' : 'text-[7px] sm:text-[8.5px]'
                              }`}
                              title={shardsTag}
                            >
                              {shardsTag}
                            </span>
                          )}
                        </div>

                        {/* Center: Hero Pixel Sprite */}
                        <div
                          className="relative z-10 flex min-h-0 flex-1 items-center justify-center"
                          style={{ filter: spec.spriteGlow }}
                        >
                          <PixelHeroSprite
                            heroId={item.heroId}
                            size={isSingle ? 116 : 54}
                            facing="right"
                            frameCol={SPRITE_COL.IDLE}
                            className="animate-sprite-idle"
                          />
                        </div>

                        {/* Bottom: Bold Rarity Label (R / SR / SSR / UR) + Hero Name */}
                        <div className="relative z-10 flex w-full flex-col items-center text-center">
                          <div
                            className={`font-pixel-retro font-extrabold leading-none tracking-wider ${
                              isSingle ? 'text-xl sm:text-2xl' : 'text-[11px] sm:text-sm md:text-base'
                            } ${spec.labelClass}`}
                          >
                            {item.rarity}
                          </div>
                          <div
                            className={`gui-float-text mt-1 w-full truncate px-0.5 font-display font-bold leading-tight text-slate-100 ${
                              isSingle ? 'text-sm' : 'text-[8px] sm:text-[10px]'
                            }`}
                            title={item.nameThai}
                          >
                            {item.nameThai}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==================== BOTTOM FOOTER SLOT: TAP TO SKIP OR STAGE 3 CONFIRM PILL ==================== */}
      <div className="relative z-20 flex h-14 shrink-0 items-center justify-center px-4 pb-2 sm:h-18 sm:pb-4">
        {stage === 'results' ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundFX.playUiClick();
              onComplete();
            }}
            className="gacha-stage3-in ui-spring-btn ui-gold-sheen flex items-center justify-center rounded-full border border-amber-200/80 bg-gradient-to-b from-slate-800/95 via-slate-900/95 to-slate-950 px-10 py-2 font-pixel-retro text-xs font-bold tracking-[0.18em] text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] hover:border-amber-200 hover:text-white sm:px-12 sm:py-2.5 sm:text-sm"
          >
            CONFIRM
          </button>
        ) : (
          <span className="gui-float-text pointer-events-none font-display text-[11px] font-semibold tracking-wide text-slate-300/80">
            แตะหน้าจอเพื่อข้าม · Tap anywhere to skip
          </span>
        )}
      </div>

      {/* Diagonal Split-Screen Anime Cut-In Overlay for UR & SECRET Pulls */}
      {cutInQueueIdx !== null && legendaryPullHeroIds[cutInQueueIdx] && (
        <DiagonalCutInOverlay
          key={`gacha-cutin-${cutInQueueIdx}-${legendaryPullHeroIds[cutInQueueIdx]}`}
          heroId={legendaryPullHeroIds[cutInQueueIdx]}
          mode="gacha"
          onComplete={handleAdvanceCutIn}
        />
      )}
    </div>
  );
};
