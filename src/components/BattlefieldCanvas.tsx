import React, { useEffect, useRef } from 'react';
import {
  ELEMENT_ICON_URLS,
  ELEMENT_INFO,
  WORLD_BOSS_CONFIG,
  type ElementType,
} from '../game/data';
import {
  SPRITE_COL,
  spriteSheetManager,
  vfxSpriteSheetManager,
  VFX_SHEET_URLS,
  type SpriteFacing,
} from '../game/spriteSheet';
import { bossSpriteSheetManager } from '../game/bossSpriteSheet';

const ELEMENT_ICON_IMAGES: Partial<Record<ElementType, HTMLImageElement>> = {};
let worldBossColossusImg: HTMLImageElement | null = null;
let worldBossColossusWhiteCanvas: HTMLCanvasElement | null = null;

if (typeof window !== 'undefined') {
  (Object.keys(ELEMENT_ICON_URLS) as ElementType[]).forEach((el) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ELEMENT_ICON_URLS[el];
    ELEMENT_ICON_IMAGES[el] = img;
  });
  // Preload 2.4x World Boss Colossus pixel-art sprite & solid white hit-flash buffer
  const wbImg = new Image();
  wbImg.crossOrigin = 'anonymous';
  wbImg.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = wbImg.naturalWidth || 512;
      c.height = wbImg.naturalHeight || 512;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wbImg, 0, 0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, c.width, c.height);
        worldBossColossusWhiteCanvas = c;
      }
    } catch {
      worldBossColossusWhiteCanvas = null;
    }
  };
  wbImg.src = WORLD_BOSS_CONFIG.spriteUrl;
  worldBossColossusImg = wbImg;

  // Ensure all 20-frame VFX sprite sheets (UR + SECRET + World Boss) are pre-processed into transparent alpha offscreen canvases
  Object.values(VFX_SHEET_URLS).forEach((url) => {
    vfxSpriteSheetManager.preload(url);
  });
}
import {
  WORLD_W,
  WORLD_H,
  resolveUnitSpriteCol,
  type CombatWorldState,
  type CombatUnit,
  type ActiveProjectile,
  type MassiveUltimateVfx,
  type BossSkillVfx,
  type LootOrb,
  type SlashArcVfx,
  type ImpactBurstVfx,
} from '../game/combatEngine';

interface BattlefieldCanvasProps {
  worldRef: React.MutableRefObject<CombatWorldState>;
}

// Crisp pixelated stepped circle outline on the 360x180 VFX buffer
function drawPixelRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  pixelSize = 1
) {
  const r = Math.max(1, Math.round(radius));
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  ctx.fillStyle = color;

  let x = r;
  let y = 0;
  let err = 1 - x;
  while (x >= y) {
    ctx.fillRect(ix + x, iy + y, pixelSize, pixelSize);
    ctx.fillRect(ix + y, iy + x, pixelSize, pixelSize);
    ctx.fillRect(ix - y, iy + x, pixelSize, pixelSize);
    ctx.fillRect(ix - x, iy + y, pixelSize, pixelSize);
    ctx.fillRect(ix - x, iy - y, pixelSize, pixelSize);
    ctx.fillRect(ix - y, iy - x, pixelSize, pixelSize);
    ctx.fillRect(ix + y, iy - x, pixelSize, pixelSize);
    ctx.fillRect(ix + x, iy - y, pixelSize, pixelSize);
    y++;
    if (err < 0) {
      err += 2 * y + 1;
    } else {
      x--;
      err += 2 * (y - x + 1);
    }
  }
}

// Crisp pixelated line (Bresenham) so projectiles, slashes, and lightning stay razor-sharp
function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
) {
  let cx = Math.round(x0);
  let cy = Math.round(y0);
  const ex = Math.round(x1);
  const ey = Math.round(y1);
  const dx = Math.abs(ex - cx);
  const dy = -Math.abs(ey - cy);
  const sx = cx < ex ? 1 : -1;
  const sy = cy < ey ? 1 : -1;
  let err = dx + dy;
  const half = Math.floor(thickness / 2);

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(cx - half, cy - half, thickness, thickness);
    if (cx === ex && cy === ey) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      cx += sx;
    }
    if (e2 <= dx) {
      err += dx;
      cy += sy;
    }
  }
}

// Spinning elemental magic circle beneath the hero during Ultimate WINDUP (0.35s)
function drawSpinningMagicCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  radius: number,
  angle: number,
  color: string,
  progress: number
) {
  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(1, 0.34); // Perspective ground ellipse
  ctx.rotate(angle);

  const pulse = 0.85 + Math.sin(progress * Math.PI * 3) * 0.15;
  const r = radius * (0.7 + progress * 0.4) * pulse;

  // Outer glowing magic ring
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Inner bright rune circle
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating 6-point elemental star seal
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (Math.PI * 2 * i) / 3 + (tri * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.94;
      const py = Math.sin(a) * r * 0.94;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Orbiting rune nodes
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    ctx.fillRect(Math.cos(a) * r - 2.5, Math.sin(a) * r - 2.5, 5, 5);
  }
  ctx.restore();

  // Rising vertical aura pillars around caster
  ctx.save();
  ctx.globalAlpha = 0.42 * (1 - Math.abs(progress - 0.5) * 0.4);
  const grad = ctx.createLinearGradient(cx, footY, cx, footY - radius * 2.4);
  grad.addColorStop(0, color);
  grad.addColorStop(0.65, `${color}55`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - radius * 0.75, footY - radius * 2.4, radius * 1.5, radius * 2.4);
  ctx.restore();
}

// Draw WINDUP charge-up locked directly to the caster's hands/weapon
// - Normal Attack: tiny 6px ring
// - Active Skill (< UR): compact bright elemental spark burst (NO spinning magic circle!)
// - True Ultimate (UR ONLY): intense double-ring hand charge (paired with ground spinning magic circle)
function drawWindupChargeRing(ctx: CanvasRenderingContext2D, unit: CombatUnit) {
  const progress = 1 - Math.max(0, unit.stateTimer / Math.max(0.05, unit.stateDuration));
  const elemColor = ELEMENT_INFO[unit.element].colorHex;
  const isUlt = unit.isUltimateStrike || unit.castKind === 'ULTIMATE';
  const isSkill = !isUlt && unit.castKind === 'SKILL';

  const handX = unit.x + (unit.facing === 'right' ? 9 : -9);
  const handY = unit.y - 5;

  const baseRadius = isUlt ? 13 : isSkill ? 9 : 6;
  const ringR = Math.max(2, baseRadius * (1 - progress * 0.52));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = isSkill ? 0.94 : 0.88;
  drawPixelRing(ctx, handX, handY, ringR, elemColor, 1);
  if (isUlt) {
    drawPixelRing(ctx, handX, handY, Math.max(2, ringR - 3), '#FFFFFF', 1);
  } else if (isSkill) {
    // Brief sharp cross-spark flash for Active Skill (< UR)
    const cx = Math.round(handX);
    const cy = Math.round(handY);
    const arm = Math.round(3 + progress * 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - arm, cy, arm * 2 + 1, 1);
    ctx.fillRect(cx, cy - arm, 1, arm * 2 + 1);
  }

  const sparkDist = ringR + 2;
  const rot = progress * Math.PI * 2;
  const sparkCount = isUlt ? 6 : isSkill ? 5 : 4;
  for (let i = 0; i < sparkCount; i++) {
    const ang = rot + ((Math.PI * 2) / sparkCount) * i;
    const sx = Math.round(handX + Math.cos(ang) * sparkDist);
    const sy = Math.round(handY + Math.sin(ang) * sparkDist);
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : elemColor;
    ctx.fillRect(sx, sy, isUlt ? 2 : 1, isUlt ? 2 : 1);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(Math.round(handX) - 1, Math.round(handY) - 1, 2, 2);
  ctx.restore();
}

// Draw crisp pixel-art projectile oriented to its exact Math.atan2 flight vector
function drawPixelProjectile(ctx: CanvasRenderingContext2D, proj: ActiveProjectile) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const isSkill = proj.castKind === 'SKILL';
  for (let i = 0; i < proj.trail.length - 1; i++) {
    const pt = proj.trail[i];
    const alpha = ((i + 1) / proj.trail.length) * (isSkill ? 0.72 : 0.55);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = proj.color;
    const sz = isSkill ? 3 : 2;
    ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
  }
  ctx.globalAlpha = 1;

  const px = Math.round(proj.x);
  const py = Math.round(proj.y);
  const cos = Math.cos(proj.angle);
  const sin = Math.sin(proj.angle);

  if (proj.style === 'Arrow') {
    const tailX = px - cos * (isSkill ? 11 : 8);
    const tailY = py - sin * (isSkill ? 11 : 8);
    const tipX = px + cos * 5;
    const tipY = py + sin * 5;
    drawPixelLine(ctx, tailX, tailY, tipX, tipY, proj.color, isSkill ? 3 : 2);
    drawPixelLine(ctx, px - cos * 4, py - sin * 4, tipX, tipY, '#FFFFFF', 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(tipX) - 1, Math.round(tipY) - 1, 2, 2);
  } else if (proj.style === 'LightningBolt') {
    const midX = px - cos * 4 + -sin * 2;
    const midY = py - sin * 4 + cos * 2;
    const tailX = px - cos * (isSkill ? 12 : 9);
    const tailY = py - sin * (isSkill ? 12 : 9);
    const tipX = px + cos * 4;
    const tipY = py + sin * 4;
    drawPixelLine(ctx, tailX, tailY, midX, midY, proj.color, isSkill ? 3 : 2);
    drawPixelLine(ctx, midX, midY, tipX, tipY, proj.color, isSkill ? 3 : 2);
    drawPixelLine(ctx, midX, midY, tipX, tipY, '#FFFFFF', 1);
  } else if (proj.style === 'WindBlade') {
    const r = isSkill ? 5 : 4;
    const spin = proj.age * 16;
    drawPixelRing(ctx, px, py, r, proj.color, 1);
    for (let i = 0; i < 4; i++) {
      const a = spin + (Math.PI / 2) * i;
      drawPixelLine(
        ctx,
        px,
        py,
        px + Math.cos(a) * r,
        py + Math.sin(a) * r,
        i % 2 === 0 ? '#FFFFFF' : proj.color,
        1
      );
    }
  } else {
    // Compact EnergyOrb (normal 3px, Active Skill 5px energized blast — never full-screen)
    const r = isSkill ? 5 : 3;
    ctx.fillStyle = proj.color;
    ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
    ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
    if (isSkill) {
      drawPixelRing(ctx, px, py, r + 1, proj.coreColor, 1);
    }
    drawPixelRing(ctx, px, py, r, '#120e1a', 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - (isSkill ? 2 : 1), py - (isSkill ? 2 : 1), isSkill ? 4 : 2, isSkill ? 4 : 2);
  }

  ctx.restore();
}

// Draw tight directional pixel-art crescent slash aligned to weapon tip (Normal & Active Skill)
function drawSlashArc(ctx: CanvasRenderingContext2D, slash: SlashArcVfx) {
  const t = slash.age / slash.maxLife;
  const alpha = Math.max(0, 1 - t * t);
  const r = slash.radius * (0.85 + t * 0.28);
  const dir: number = (slash.facing as SpriteFacing) === 'right' ? 1 : -1;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;

  const isSkill = Boolean(slash.isSkill);
  const steps = slash.isUltimate ? 18 : isSkill ? 15 : 12;
  const startAngle = -Math.PI * (isSkill ? 0.48 : 0.42);
  const endAngle = Math.PI * (isSkill ? 0.48 : 0.42);

  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const ang = startAngle + (endAngle - startAngle) * frac;
    const thickness = Math.sin(frac * Math.PI) * (slash.isUltimate ? 4.5 : isSkill ? 3.8 : 2.8);

    const ox = Math.round(slash.x + Math.cos(ang) * r * dir);
    const oy = Math.round(slash.y + Math.sin(ang) * r);
    const ix = Math.round(slash.x + Math.cos(ang) * Math.max(2, r - thickness) * dir);
    const iy = Math.round(slash.y + Math.sin(ang) * Math.max(2, r - thickness));

    drawPixelLine(ctx, ix, iy, ox, oy, slash.color, slash.isUltimate || isSkill ? 2 : 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ox, oy, 1, 1);
  }

  if (isSkill) {
    // Compact inner twin-arc for < UR Active Skills so they read stronger than Normal without screen-filling clutter
    const innerR = r * 0.65;
    for (let i = 0; i <= 10; i++) {
      const frac = i / 10;
      const ang = -Math.PI * 0.36 + Math.PI * 0.72 * frac;
      const ox = Math.round(slash.x + Math.cos(ang) * innerR * dir);
      const oy = Math.round(slash.y + Math.sin(ang) * innerR);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox, oy, 1, 1);
    }
  }

  ctx.restore();
}

// Draw crisp pixel impact burst & radial sparks on exact collision frame
function drawImpactBurst(ctx: CanvasRenderingContext2D, impact: ImpactBurstVfx) {
  const t = impact.age / impact.maxLife;
  const alpha = Math.max(0, 1 - t);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;

  const ringR = 2 + impact.maxRadius * t;
  drawPixelRing(ctx, impact.x, impact.y, ringR, impact.color, 1);

  if (t < 0.35) {
    const cx = Math.round(impact.x);
    const cy = Math.round(impact.y);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 4, cy, 9, 1);
    ctx.fillRect(cx, cy - 4, 1, 9);
  }

  for (const s of impact.sparks) {
    const sx = Math.round(impact.x + s.vx * impact.age);
    const sy = Math.round(impact.y + s.vy * impact.age);
    ctx.fillStyle = s.color;
    ctx.fillRect(sx, sy, s.size, s.size);
  }

  ctx.restore();
}

// 5 BESPOKE SIGNATURE FULL-SCREEN UR ULTIMATE VFX RENDERERS (UR HEROES ONLY!)
// 1. HollowPurpleSphere (Gojo): Giant Hollow Purple singularity sphere + violet lightning arcs blasting entire right side
// 2. MegiddoWaterBeam (Rimuru): Sky-to-ground concentrated blue-gold laser beams piercing every alive enemy simultaneously
// 3. ShadowMonarchSlash (Jinwoo): Colossal dark-violet abyssal dragon slash wave + rising shadow aura pillars
// 4. GodspeedLightningBeam (Killua): High-voltage cyan-white Godspeed lightning storm branching across all enemies
// 5. ChidoriLightningBeam (Sasuke): Massive Chidori Spear / Kirin azure lightning beam sweeping across the arena
function drawMassiveUltimateVfx(
  ctx: CanvasRenderingContext2D,
  ult: MassiveUltimateVfx,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  scale: number,
  canvasW: number
) {
  const totalT = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
  const isFollowThrough = ult.age > ult.strikeDuration;
  const fadeAlpha = isFollowThrough
    ? Math.max(0, 1 - (ult.age - ult.strikeDuration) / Math.max(0.05, ult.maxLife - ult.strikeDuration))
    : 1;
  const extendT = Math.min(1, ult.age / 0.12);

  const ox = toScreenX(ult.originX);
  const oy = toScreenY(ult.originY);
  const enemyCenterX = toScreenX(272);
  const enemyCenterY = toScreenY(124);
  const skyTopY = toScreenY(-10);
  const floorY = toScreenY(156);
  const rightEdgeX = Math.max(canvasW + 24, toScreenX(WORLD_W + 20));
  const targets =
    ult.targetCoords.length > 0
      ? ult.targetCoords.map((pt) => ({ x: toScreenX(pt.x), y: toScreenY(pt.y) }))
      : [
          { x: toScreenX(248), y: toScreenY(108) },
          { x: toScreenX(292), y: toScreenY(126) },
          { x: toScreenX(244), y: toScreenY(144) },
        ];

  const hybridFrameIdx = Math.min(19, Math.floor(Math.min(0.999, Math.max(0, totalT)) * 20));

  ctx.save();
  ctx.globalAlpha = fadeAlpha;
  ctx.globalCompositeOperation = 'lighter';

  if (ult.vfxType === 'HollowPurpleSphere') {
    // ==================== 1. GOJO (UR): HYBRID 20F HOLLOW PURPLE SHEET + CONVERGENCE SPARKS & SINGULARITY ====================
    const travelT = Math.min(1, ult.age / 0.24);
    const orbX = ox + (enemyCenterX + 18 * scale - ox) * travelT;
    const orbY = oy + (enemyCenterY - 4 * scale - oy) * travelT;
    const orbR = (34 + Math.sin(totalT * Math.PI) * 38) * scale;

    // 20-Frame Alpha-Keyed Hollow Purple Annihilation Sprite Sheet (5x4, lighter blending)
    const gojoSheetW = 256 * scale;
    const gojoSheetH = gojoSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.gojo,
      hybridFrameIdx,
      5,
      4,
      orbX - gojoSheetW * 0.5,
      orbY - gojoSheetH * 0.5,
      gojoSheetW,
      gojoSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.18), smoothing: true }
    );

    // Blazing crimson-blue convergence beam from Gojo's hand to singularity
    const streamGrad = ctx.createLinearGradient(ox, oy, orbX, orbY);
    streamGrad.addColorStop(0, '#38BDF8cc');
    streamGrad.addColorStop(0.5, '#C084FC');
    streamGrad.addColorStop(1, '#F43F5Ecc');
    ctx.strokeStyle = streamGrad;
    ctx.lineWidth = 16 * scale * fadeAlpha;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(orbX, orbY);
    ctx.stroke();

    // Giant Outer Violet-Magenta Singularity Aura
    const orbGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.1, orbX, orbY, orbR * 1.65);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.24, '#F5D0FE');
    orbGrad.addColorStop(0.54, '#A855F7');
    orbGrad.addColorStop(0.82, '#581C87dd');
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Dark void singularity eye in the core (source-over brief overlay)
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fadeAlpha * 0.78;
    ctx.fillStyle = '#1E0638';
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F0ABFC';
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();
    ctx.restore();

    // Concentric warped gravity rings
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const rFrac = (ult.age * 3.0 + rIdx * 0.25) % 1;
      ctx.strokeStyle = rIdx === 0 ? '#FFFFFF' : rIdx % 2 === 0 ? '#E879F9' : '#A855F7';
      ctx.lineWidth = Math.max(2, 2.8 * scale * (1 - rFrac));
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * (0.65 + rFrac * 1.5), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Violent violet lightning arcs blasting across the entire right side
    for (let i = 0; i < 8; i++) {
      const baseAng = (Math.PI * 2 * i) / 8 + ult.age * 9.5;
      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? '#FFFFFF' : '#E879F9';
      ctx.lineWidth = Math.max(1.8, 2.2 * scale);
      ctx.moveTo(orbX, orbY);
      for (let step = 1; step <= 5; step++) {
        const dist = orbR * (0.42 * step);
        const a = baseAng + Math.sin(ult.age * 62 + step * 3.1 + i * 1.7) * 0.34;
        ctx.lineTo(orbX + Math.cos(a) * dist, orbY + Math.sin(a) * dist);
      }
      ctx.stroke();
    }
    // Orbiting Blue (Lapse) + Crimson (Reversal) additive spark motes converging into Hollow Purple
    for (let sp = 0; sp < 14; sp++) {
      const ang = (sp * Math.PI * 2) / 14 + ult.age * 8.2;
      const dist = orbR * (0.45 + ((ult.age * 2.4 + sp * 0.17) % 1) * 1.15);
      ctx.fillStyle = sp % 3 === 0 ? '#38BDF8' : sp % 3 === 1 ? '#F43F5E' : '#F5D0FE';
      ctx.beginPath();
      ctx.arc(orbX + Math.cos(ang) * dist, orbY + Math.sin(ang) * dist, 2.4 * scale * fadeAlpha, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ult.vfxType === 'MegiddoWaterBeam') {
    // ==================== 2. RIMURU (UR): HYBRID 20F MEGIDDO TEMPEST SHEET + SKY-TO-GROUND BLUE-GOLD LASERS ====================
    const rimuruSheetW = 248 * scale;
    const rimuruSheetH = rimuruSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.rimuru,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - rimuruSheetW * 0.5,
      enemyCenterY - rimuruSheetH * 0.54,
      rimuruSheetW,
      rimuruSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.18), smoothing: true }
    );

    // Celestial water-lens halo array across top of enemy arena
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const lensY = skyTopY + 14 * scale + (i % 2) * 6 * scale;
      const beamBottomY = lensY + (tgt.y + 14 * scale - lensY) * extendT;
      const pulse = 1 + Math.sin(ult.age * 52 + i * 2.1) * 0.14;
      const beamW = 20 * scale * pulse * fadeAlpha;

      // Floating water-lens crystal ring in the sky
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.ellipse(tgt.x, lensY, 18 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Golden sunlight refraction flare at lens
      const flareGrad = ctx.createRadialGradient(tgt.x, lensY, 2, tgt.x, lensY, 22 * scale);
      flareGrad.addColorStop(0, '#FFFFFF');
      flareGrad.addColorStop(0.4, '#FDE047');
      flareGrad.addColorStop(0.8, '#0EA5E988');
      flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flareGrad;
      ctx.beginPath();
      ctx.arc(tgt.x, lensY, 22 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Concentrated vertical blue-gold laser beam piercing straight through the enemy
      const laserGrad = ctx.createLinearGradient(tgt.x - beamW, 0, tgt.x + beamW, 0);
      laserGrad.addColorStop(0, 'rgba(0,0,0,0)');
      laserGrad.addColorStop(0.22, '#0EA5E9cc');
      laserGrad.addColorStop(0.45, '#FDE047');
      laserGrad.addColorStop(0.5, '#FFFFFF');
      laserGrad.addColorStop(0.55, '#FDE047');
      laserGrad.addColorStop(0.78, '#0EA5E9cc');
      laserGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = laserGrad;
      ctx.fillRect(tgt.x - beamW, lensY, beamW * 2, Math.max(0, beamBottomY - lensY));

      // Ground impact scorch ring & golden-cyan splash burst at each enemy's feet
      const ringR = (14 + totalT * 24) * scale;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.6 * scale * fadeAlpha;
      ctx.beginPath();
      ctx.ellipse(tgt.x, tgt.y + 12 * scale, ringR, ringR * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8 * scale * fadeAlpha;
      ctx.beginPath();
      ctx.ellipse(tgt.x, tgt.y + 12 * scale, ringR * 1.35, ringR * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Connecting cyan-gold arcane beam from Rimuru's hand up toward the sky array
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4 * scale * fadeAlpha;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(enemyCenterX, skyTopY + 14 * scale);
    ctx.stroke();

    // Swirling azure water-crystal & black-flame tempest sparks across targets
    for (let sp = 0; sp < 16; sp++) {
      const spPhase = (ult.age * 2.8 + sp * 0.19) % 1;
      const sx = enemyCenterX + Math.cos(sp * 1.7 + ult.age * 6) * (24 + spPhase * 78) * scale;
      const sy = enemyCenterY + 14 * scale - spPhase * 68 * scale;
      ctx.fillStyle = sp % 3 === 0 ? '#FDE047' : sp % 3 === 1 ? '#67E8F9' : '#C084FC';
      ctx.beginPath();
      ctx.arc(sx, sy, (2.6 - spPhase * 1.2) * scale * fadeAlpha, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ult.vfxType === 'ShadowMonarchSlash') {
    // ==================== 3. JINWOO (UR): HYBRID 20F SHADOW MONARCH SHEET + ABYSSAL SLASH & SHADOW PILLARS ====================
    const shadowSheetW = 258 * scale;
    const shadowSheetH = shadowSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.shadowMonarch,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - shadowSheetW * 0.5,
      enemyCenterY - shadowSheetH * 0.52,
      shadowSheetW,
      shadowSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.2), smoothing: true }
    );

    // Rising dark-violet shadow aura pillars erupting across the enemy formation
    const pillarXs = [
      toScreenX(224),
      toScreenX(254),
      toScreenX(282),
      toScreenX(312),
    ];
    for (let i = 0; i < pillarXs.length; i++) {
      const px = pillarXs[i];
      const pillarH = (118 + Math.sin(ult.age * 16 + i) * 14) * scale * extendT;
      const pw = (16 + (i % 2) * 5) * scale;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fadeAlpha * 0.72;
      const darkGrad = ctx.createLinearGradient(px, floorY, px, floorY - pillarH);
      darkGrad.addColorStop(0, '#090414');
      darkGrad.addColorStop(0.55, '#3B0764cc');
      darkGrad.addColorStop(1, 'rgba(59, 7, 100, 0)');
      ctx.fillStyle = darkGrad;
      ctx.fillRect(px - pw * 0.6, floorY - pillarH, pw * 1.2, pillarH);
      ctx.restore();

      // Glowing violet edge flames on each shadow pillar
      const rimGrad = ctx.createLinearGradient(px, floorY, px, floorY - pillarH);
      rimGrad.addColorStop(0, '#A855F7');
      rimGrad.addColorStop(0.6, '#C084FC88');
      rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(px - pw * 0.75, floorY - pillarH, 3 * scale, pillarH);
      ctx.fillRect(px + pw * 0.75 - 3 * scale, floorY - pillarH, 3 * scale, pillarH);
    }

    // Colossal dark-violet abyssal dragon slash wave sweeping across enemy formation
    const headX = ox + (rightEdgeX - ox) * Math.min(1, ult.age / 0.24);
    const waveLen = Math.max(46 * scale, headX - ox);
    const segments = 16;
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      const baseW = (layer === 0 ? 38 : layer === 1 ? 22 : 8) * scale;
      ctx.strokeStyle = layer === 0 ? '#6D28D9dd' : layer === 1 ? '#C084FC' : '#FFFFFF';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = baseW * fadeAlpha;
      for (let s = 0; s <= segments; s++) {
        const frac = s / segments;
        const px = ox + waveLen * frac;
        const py =
          oy + Math.sin(frac * Math.PI * 2.8 - ult.age * 22) * (20 * scale * (0.3 + frac * 0.75));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Colossal abyssal dragon jaw + twin crescent monarch cross-slashes
    const headY = oy + Math.sin(Math.PI * 2.8 - ult.age * 22) * (18 * scale);
    const jawSize = 28 * scale;
    ctx.fillStyle = '#C084FC';
    ctx.beginPath();
    ctx.moveTo(headX + jawSize * 1.1, headY - jawSize * 0.2);
    ctx.lineTo(headX - jawSize * 0.5, headY - jawSize * 0.8);
    ctx.lineTo(headX - jawSize * 0.2, headY);
    ctx.lineTo(headX - jawSize * 0.5, headY + jawSize * 0.8);
    ctx.lineTo(headX + jawSize * 0.9, headY + jawSize * 0.35);
    ctx.closePath();
    ctx.fill();

    // Twin razor X-slashes across enemy side
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.5, 3.6 * scale * fadeAlpha);
    ctx.beginPath();
    ctx.moveTo(enemyCenterX - 74 * scale, enemyCenterY - 46 * scale);
    ctx.lineTo(enemyCenterX + 82 * scale, enemyCenterY + 42 * scale);
    ctx.moveTo(enemyCenterX - 64 * scale, enemyCenterY + 46 * scale);
    ctx.lineTo(enemyCenterX + 78 * scale, enemyCenterY - 40 * scale);
    ctx.stroke();

    // Rising violet-cyan shadow soldier sparks erupting from the floor
    for (let sp = 0; sp < 18; sp++) {
      const ph = (ult.age * 2.5 + sp * 0.13) % 1;
      const sx = enemyCenterX + Math.sin(sp * 3.1 + ult.age * 4) * 84 * scale;
      const sy = floorY - ph * 86 * scale;
      ctx.fillStyle = sp % 2 === 0 ? '#C084FC' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(sx, sy, (2.5 - ph) * scale * fadeAlpha, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ult.vfxType === 'GodspeedLightningBeam') {
    // ==================== 4. KILLUA (UR): HYBRID 20F GODSPEED LIGHTNING SHEET + AFTERIMAGES & THUNDERBOLT STORM ====================
    // 20-Frame Alpha-Keyed Godspeed Lightning Explosion Sheet across enemy formation
    const killuaSheetW = 252 * scale;
    const killuaSheetH = killuaSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.killua,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - killuaSheetW * 0.5,
      enemyCenterY - killuaSheetH * 0.52,
      killuaSheetW,
      killuaSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.18), smoothing: true }
    );

    // Rapid branching high-voltage arcs from Killua and sky striking ALL alive enemies
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];

      // Sky-to-enemy vertical thunderbolt strike
      for (let bolt = 0; bolt < 2; bolt++) {
        ctx.beginPath();
        ctx.strokeStyle = bolt === 0 ? '#FFFFFF' : '#38BDF8';
        ctx.lineWidth = (bolt === 0 ? 3.5 : 8.5) * scale * fadeAlpha;
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 14 * scale;
        const segs = 9;
        for (let s = 0; s <= segs; s++) {
          const f = s / segs;
          const bx =
            tgt.x +
            (s === 0 || s === segs
              ? 0
              : Math.sin(ult.age * 95 + s * 3.7 + i * 2.9 + bolt * 5) * 14 * scale);
          const by = skyTopY + (tgt.y + 8 * scale - skyTopY) * f;
          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }

      // Horizontal Godspeed chain-lightning from Killua's hand to each enemy
      ctx.beginPath();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 4.2 * scale * fadeAlpha;
      const chainSegs = 10;
      for (let s = 0; s <= chainSegs; s++) {
        const f = s / chainSegs;
        const cx = ox + (tgt.x - ox) * f;
        const cy =
          oy +
          (tgt.y - oy) * f +
          (s === 0 || s === chainSegs
            ? 0
            : Math.sin(ult.age * 110 + s * 4.3 + i * 3.1) * 16 * scale);
        if (s === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Rapid multi-hit electric star-flash & shock ring around each enemy
      const sparkR = (16 + ((ult.age * 8 + i * 0.3) % 1) * 18) * scale;
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2.4 * scale * fadeAlpha;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, sparkR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Electric storm halo + crackling high-speed cyan afterimage sparks surrounding Killua
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6 * scale * fadeAlpha;
    ctx.beginPath();
    ctx.arc(ox, oy, 26 * scale, 0, Math.PI * 2);
    ctx.stroke();
    for (let sp = 0; sp < 14; sp++) {
      const ph = (ult.age * 4.2 + sp * 0.16) % 1;
      const sx = ox + (enemyCenterX - ox) * ph + Math.sin(sp * 5 + ult.age * 30) * 14 * scale;
      const sy = oy + Math.cos(sp * 4 + ult.age * 28) * 26 * scale;
      ctx.fillStyle = sp % 2 === 0 ? '#FFFFFF' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 * scale * fadeAlpha, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ult.vfxType === 'MalevolentShrineSlash') {
    // ==================== 6. SUKUNA (UR): HYBRID 20F CRIMSON CATACLYSM SHEET + MALEVOLENT SHRINE WORLD SLASH ====================
    const sukunaSheetW = 248 * scale;
    const sukunaSheetH = sukunaSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.worldBoss,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - sukunaSheetW * 0.5,
      enemyCenterY - sukunaSheetH * 0.5,
      sukunaSheetW,
      sukunaSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.12), smoothing: true }
    );

    // Crimson Domain Expansion radial pulse over the enemy side
    const domainR = (76 + extendT * 52) * scale;
    const domainGrad = ctx.createRadialGradient(
      enemyCenterX,
      enemyCenterY,
      4 * scale,
      enemyCenterX,
      enemyCenterY,
      domainR
    );
    domainGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.55 * fadeAlpha).toFixed(3)})`);
    domainGrad.addColorStop(0.45, `rgba(225, 29, 72, ${(0.42 * fadeAlpha).toFixed(3)})`);
    domainGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = domainGrad;
    ctx.beginPath();
    ctx.arc(enemyCenterX, enemyCenterY, domainR, 0, Math.PI * 2);
    ctx.fill();

    // Looming crimson Malevolent Shrine Torii gate silhouette behind enemies
    const toriiW = 86 * scale;
    const toriiH = 56 * scale;
    const toriiTopY = enemyCenterY - toriiH * 0.72;
    ctx.save();
    ctx.strokeStyle = `rgba(225, 29, 72, ${(0.72 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#E11D48';
    ctx.shadowBlur = 16 * scale;
    ctx.lineWidth = Math.max(3, 4.2 * scale);
    ctx.beginPath();
    ctx.moveTo(enemyCenterX - toriiW * 0.56, toriiTopY);
    ctx.quadraticCurveTo(enemyCenterX, toriiTopY + 7 * scale, enemyCenterX + toriiW * 0.56, toriiTopY);
    ctx.moveTo(enemyCenterX - toriiW * 0.44, toriiTopY + 11 * scale);
    ctx.lineTo(enemyCenterX + toriiW * 0.44, toriiTopY + 11 * scale);
    ctx.moveTo(enemyCenterX - toriiW * 0.34, toriiTopY + 4 * scale);
    ctx.lineTo(enemyCenterX - toriiW * 0.38, enemyCenterY + 34 * scale);
    ctx.moveTo(enemyCenterX + toriiW * 0.34, toriiTopY + 4 * scale);
    ctx.lineTo(enemyCenterX + toriiW * 0.38, enemyCenterY + 34 * scale);
    ctx.stroke();
    ctx.restore();

    // Sweeping Divine Flame (Fuga) fire wave rushing from Sukuna to the enemy formation
    const flameEndX = ox + (rightEdgeX - ox) * extendT;
    const flameH = 26 * scale * (isFollowThrough ? fadeAlpha : 1);
    const flameGrad = ctx.createLinearGradient(0, oy - flameH, 0, oy + flameH);
    flameGrad.addColorStop(0, 'rgba(0,0,0,0)');
    flameGrad.addColorStop(0.25, '#E11D48bb');
    flameGrad.addColorStop(0.5, '#FB923Cee');
    flameGrad.addColorStop(0.75, '#E11D48bb');
    flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = flameGrad;
    ctx.fillRect(ox, oy - flameH, Math.max(0, flameEndX - ox), flameH * 2);

    // Relentless Dismantle & Cleave crimson-white X-slash lattice tearing through every enemy
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const slashRadius = (24 + ((ult.age * 12 + i * 0.37) % 1) * 18) * scale;
      for (let s = 0; s < 3; s++) {
        const ang = (s * Math.PI) / 3 + ult.age * 4.5 + i * 1.1;
        const dx = Math.cos(ang) * slashRadius;
        const dy = Math.sin(ang) * slashRadius;

        ctx.strokeStyle = '#E11D48';
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 14 * scale;
        ctx.lineWidth = Math.max(3, 5.2 * scale * fadeAlpha);
        ctx.beginPath();
        ctx.moveTo(tgt.x - dx, tgt.y - dy);
        ctx.lineTo(tgt.x + dx, tgt.y + dy);
        ctx.stroke();

        ctx.strokeStyle = '#FFF1F2';
        ctx.lineWidth = Math.max(1.5, 2.0 * scale * fadeAlpha);
        ctx.beginPath();
        ctx.moveTo(tgt.x - dx * 0.9, tgt.y - dy * 0.9);
        ctx.lineTo(tgt.x + dx * 0.9, tgt.y + dy * 0.9);
        ctx.stroke();
      }
    }

    // World-Cutting Diagonal Crimson-Gold Cleave across the entire enemy half
    ctx.strokeStyle = '#FB923C';
    ctx.shadowColor = '#F97316';
    ctx.shadowBlur = 18 * scale;
    ctx.lineWidth = Math.max(4, 6.5 * scale * fadeAlpha);
    ctx.beginPath();
    ctx.moveTo(enemyCenterX - 88 * scale, enemyCenterY - 54 * scale);
    ctx.lineTo(enemyCenterX + 92 * scale, enemyCenterY + 50 * scale);
    ctx.moveTo(enemyCenterX - 82 * scale, enemyCenterY + 52 * scale);
    ctx.lineTo(enemyCenterX + 86 * scale, enemyCenterY - 48 * scale);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 2.6 * scale * fadeAlpha);
    ctx.beginPath();
    ctx.moveTo(enemyCenterX - 82 * scale, enemyCenterY - 50 * scale);
    ctx.lineTo(enemyCenterX + 86 * scale, enemyCenterY + 46 * scale);
    ctx.moveTo(enemyCenterX - 76 * scale, enemyCenterY + 48 * scale);
    ctx.lineTo(enemyCenterX + 80 * scale, enemyCenterY - 44 * scale);
    ctx.stroke();
  } else if (ult.vfxType === 'AbsoluteGeassSigil') {
    // ==================== 6. LELOUCH (SECRET): HYBRID 20F GEASS VFX SHEET + BRANCHING DARK-PURPLE LIGHTNING & EYE FLARE ====================
    const lifeFrac = Math.min(0.999, Math.max(0, ult.age / Math.max(0.12, ult.maxLife)));
    const frameIndex = Math.min(19, Math.floor(lifeFrac * 20));
    const sigilScale = Math.min(1.18, 0.48 + extendT * 0.72);
    const pulse = 1 + Math.sin(ult.age * 38) * 0.08;
    const sigilR = 68 * scale * sigilScale * pulse;

    // 1. Imperial Dark Crimson-Violet Psychic Field covering enemy formation
    const fieldR = (114 + extendT * 30) * scale;
    const fieldGrad = ctx.createRadialGradient(
      enemyCenterX,
      enemyCenterY,
      8 * scale,
      enemyCenterX,
      enemyCenterY,
      fieldR
    );
    fieldGrad.addColorStop(0, `rgba(244, 63, 94, ${(0.56 * fadeAlpha).toFixed(3)})`);
    fieldGrad.addColorStop(0.45, `rgba(126, 34, 206, ${(0.44 * fadeAlpha).toFixed(3)})`);
    fieldGrad.addColorStop(0.82, `rgba(76, 5, 25, ${(0.28 * fadeAlpha).toFixed(3)})`);
    fieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fieldGrad;
    ctx.beginPath();
    ctx.arc(enemyCenterX, enemyCenterY, fieldR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 20-Frame Alpha-Keyed Crimson-Violet Geass Sigil & Shattering Glass Sprite Sheet (strict lighter blending)
    const sheetW = 248 * scale;
    const sheetH = sheetW * (896 / 1200);
    const drewGeassSheet = vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.geass,
      frameIndex,
      5,
      4,
      enemyCenterX - sheetW * 0.5,
      enemyCenterY - sheetH * 0.52,
      sheetW,
      sheetH,
      { alpha: Math.min(1, fadeAlpha * 1.18), smoothing: true }
    );

    // 3. Floating Crimson Geass Eye Flare directly above Lelouch
    const eyeX = ox;
    const eyeY = oy - 24 * scale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const eyeGlowR = (22 + Math.sin(ult.age * 42) * 4) * scale * fadeAlpha;
    const eyeGlow = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, eyeGlowR);
    eyeGlow.addColorStop(0, `rgba(255, 241, 242, ${(0.98 * fadeAlpha).toFixed(3)})`);
    eyeGlow.addColorStop(0.32, `rgba(244, 63, 94, ${(0.92 * fadeAlpha).toFixed(3)})`);
    eyeGlow.addColorStop(0.7, `rgba(147, 51, 234, ${(0.48 * fadeAlpha).toFixed(3)})`);
    eyeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeGlowR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp floating mini crimson Geass avian crest & eye flare streaks above Lelouch
    ctx.translate(eyeX, eyeY);
    ctx.strokeStyle = `rgba(251, 113, 133, ${(0.95 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#F43F5E';
    ctx.shadowBlur = 12 * scale;
    ctx.lineWidth = Math.max(1.8, 2.6 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -4 * scale);
    ctx.bezierCurveTo(-5 * scale, -12 * scale, -15 * scale, -10 * scale, -18 * scale, -3 * scale);
    ctx.bezierCurveTo(-12 * scale, -5 * scale, -8 * scale, -1 * scale, -5 * scale, 4 * scale);
    ctx.lineTo(0, 10 * scale);
    ctx.lineTo(5 * scale, 4 * scale);
    ctx.bezierCurveTo(8 * scale, -1 * scale, 12 * scale, -5 * scale, 18 * scale, -3 * scale);
    ctx.bezierCurveTo(15 * scale, -10 * scale, 5 * scale, -12 * scale, 0, -4 * scale);
    ctx.stroke();

    // Horizontal anime eye-flare cross streak
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.9 * fadeAlpha).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(-26 * scale, 0);
    ctx.lineTo(26 * scale, 0);
    ctx.moveTo(0, -13 * scale);
    ctx.lineTo(0, 13 * scale);
    ctx.stroke();
    ctx.restore();

    // 4. Branching Dark-Purple Lightning Arcs from Lelouch & Sigil Center across targets
    const drawPurpleLightning = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      seed: number,
      widthMult: number
    ) => {
      const segs = 9;
      const pts: Array<{ x: number; y: number }> = [];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jitter =
          s === 0 || s === segs
            ? 0
            : Math.sin(ult.age * 88 + s * 4.1 + seed * 3.7) * 11 * scale +
              Math.cos(ult.age * 64 + s * 7.3 + seed) * 5 * scale;
        pts.push({
          x: x0 + dx * f + nx * jitter,
          y: y0 + dy * f + ny * jitter,
        });
      }

      // Outer dark-purple electric halo
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(147, 51, 234, ${(0.88 * fadeAlpha).toFixed(3)})`;
      ctx.shadowColor = '#9333EA';
      ctx.shadowBlur = 14 * scale;
      ctx.lineWidth = Math.max(2.6, 5.4 * scale * widthMult * fadeAlpha);
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Inner bright crimson-magenta / white core
      ctx.strokeStyle = `rgba(253, 164, 175, ${(0.94 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 2.0 * scale * widthMult * fadeAlpha);
      ctx.stroke();

      // Forked sub-branches off midpoints
      for (let b = 2; b < segs - 1; b += 3) {
        const origin = pts[b];
        const forkAngle = Math.atan2(dy, dx) + (b % 2 === 0 ? 0.65 : -0.65);
        const forkLen = (18 + (b % 3) * 8) * scale;
        const midFx = origin.x + Math.cos(forkAngle) * forkLen * 0.55 + nx * 4 * scale;
        const midFy = origin.y + Math.sin(forkAngle) * forkLen * 0.55 + ny * 4 * scale;
        const endFx = origin.x + Math.cos(forkAngle) * forkLen;
        const endFy = origin.y + Math.sin(forkAngle) * forkLen;
        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.82 * fadeAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.1, 1.8 * scale * fadeAlpha);
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(midFx, midFy);
        ctx.lineTo(endFx, endFy);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Main psychic command lightning linking Lelouch's Geass eye flare to the target epicenter
    drawPurpleLightning(eyeX, eyeY, enemyCenterX, enemyCenterY, 1.1, 1.15);
    drawPurpleLightning(ox, oy, enemyCenterX, enemyCenterY - 8 * scale, 2.7, 0.85);
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      drawPurpleLightning(enemyCenterX, enemyCenterY, tgt.x, tgt.y, i * 2.3 + 4.1, 0.9);
    }

    // 5. Expanding Crimson-Violet & Gold Radial Shockwave Rings
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const waveT = (ult.age * 2.4 + rIdx * 0.25) % 1;
      const ringR = (22 + waveT * 108) * scale;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle =
        rIdx % 3 === 1
          ? `rgba(250, 204, 21, ${(0.72 * (1 - waveT) * fadeAlpha).toFixed(3)})`
          : rIdx % 3 === 2
            ? `rgba(192, 132, 252, ${(0.82 * (1 - waveT) * fadeAlpha).toFixed(3)})`
            : `rgba(244, 63, 94, ${(0.88 * (1 - waveT) * fadeAlpha).toFixed(3)})`;
      ctx.shadowColor = rIdx % 3 === 2 ? '#A855F7' : '#F43F5E';
      ctx.shadowBlur = 14 * scale;
      ctx.lineWidth = Math.max(2, (4.4 - waveT * 2.6) * scale);
      ctx.beginPath();
      ctx.arc(enemyCenterX, enemyCenterY, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Procedural fallback Geass Bird Sigil ONLY if the 20F sheet hasn't finished pre-processing yet
    if (!drewGeassSheet) {
      ctx.save();
      ctx.translate(enemyCenterX, enemyCenterY - 4 * scale);
      ctx.scale(sigilScale * pulse, sigilScale * pulse);
      ctx.strokeStyle = `rgba(225, 29, 72, ${(0.95 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(4, 6 * scale);
      ctx.beginPath();
      ctx.moveTo(0, -18 * scale);
      ctx.bezierCurveTo(-18 * scale, -44 * scale, -56 * scale, -38 * scale, -66 * scale, -14 * scale);
      ctx.bezierCurveTo(-46 * scale, -20 * scale, -32 * scale, -8 * scale, -22 * scale, 10 * scale);
      ctx.lineTo(0, 32 * scale);
      ctx.lineTo(22 * scale, 10 * scale);
      ctx.bezierCurveTo(32 * scale, -8 * scale, 46 * scale, -20 * scale, 66 * scale, -14 * scale);
      ctx.bezierCurveTo(56 * scale, -38 * scale, 18 * scale, -44 * scale, 0, -18 * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Crimson mind-control sigil locks around each hit enemy + golden ally buff aura
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const lockR = (15 + Math.sin(ult.age * 24 + i) * 3) * scale;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(244, 63, 94, ${(0.9 * fadeAlpha).toFixed(3)})`;
      ctx.shadowColor = '#F43F5E';
      ctx.shadowBlur = 12 * scale;
      ctx.lineWidth = Math.max(2, 2.8 * scale);
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, lockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(250, 204, 21, ${(0.72 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur = 14 * scale;
    ctx.lineWidth = Math.max(2, 3.2 * scale);
    ctx.beginPath();
    ctx.ellipse(toScreenX(96), toScreenY(128), sigilR * 0.72, sigilR * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (ult.vfxType === 'CrescentLotusSwordDance') {
    // ==================== 7. LIN YUEXIN (UR): HYBRID 20F JADE LOTUS SHEET + CYAN-SILVER CRESCENTS & PETALS ====================
    const lotusSheetW = 250 * scale;
    const lotusSheetH = lotusSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.lotusWind,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - lotusSheetW * 0.5,
      enemyCenterY - lotusSheetH * 0.52,
      lotusSheetW,
      lotusSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.18), smoothing: true }
    );

    // Jade-cyan misty wind veil sweeping across enemy formation
    const windFieldR = (102 + extendT * 36) * scale;
    const windGrad = ctx.createRadialGradient(
      enemyCenterX,
      enemyCenterY,
      6 * scale,
      enemyCenterX,
      enemyCenterY,
      windFieldR
    );
    windGrad.addColorStop(0, `rgba(240, 253, 250, ${(0.55 * fadeAlpha).toFixed(3)})`);
    windGrad.addColorStop(0.35, `rgba(45, 212, 191, ${(0.45 * fadeAlpha).toFixed(3)})`);
    windGrad.addColorStop(0.72, `rgba(13, 148, 136, ${(0.28 * fadeAlpha).toFixed(3)})`);
    windGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = windGrad;
    ctx.beginPath();
    ctx.arc(enemyCenterX, enemyCenterY, windFieldR, 0, Math.PI * 2);
    ctx.fill();

    // 3 Giant Sweeping Cyan-Silver Crescent Moon Sword Trails arcing across the arena
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const progress = Math.min(1, extendT * (1.15 - cIdx * 0.14));
      const arcCx = ox + (enemyCenterX - ox + (cIdx - 1) * 32 * scale) * progress;
      const arcCy = oy + (cIdx - 1) * 20 * scale;
      const arcR = (38 + cIdx * 16) * scale;
      const rot = -0.65 + cIdx * 0.45 + ult.age * 2.4;

      ctx.save();
      ctx.translate(arcCx, arcCy);
      ctx.rotate(rot);
      ctx.strokeStyle = cIdx === 1 ? '#F0FDFA' : '#2DD4BF';
      ctx.shadowColor = '#5EEAD4';
      ctx.shadowBlur = 16 * scale;
      ctx.lineWidth = Math.max(3, (7.5 - cIdx * 1.4) * scale * fadeAlpha);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, arcR, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, 2.4 * scale * fadeAlpha);
      ctx.beginPath();
      ctx.arc(2 * scale, 0, arcR * 0.94, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp Crescent Slashes + Swirling Jade Lotus Petals around every hit enemy
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const slashR = (20 + Math.sin(ult.age * 16 + i) * 5) * scale;
      ctx.save();
      ctx.strokeStyle = '#5EEAD4';
      ctx.shadowColor = '#2DD4BF';
      ctx.shadowBlur = 12 * scale;
      ctx.lineWidth = Math.max(2, 3.6 * scale * fadeAlpha);
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, slashR, -0.9 + ult.age * 5, 1.3 + ult.age * 5);
      ctx.stroke();
      ctx.restore();

      // Orbiting luminous jade-white lotus petals
      for (let p = 0; p < 6; p++) {
        const pAng = (p * Math.PI * 2) / 6 + ult.age * 4.8 + i * 0.9;
        const dist = (14 + ((ult.age * 24 + p * 6) % 24)) * scale;
        const px = tgt.x + Math.cos(pAng) * dist;
        const py = tgt.y + Math.sin(pAng) * dist * 0.72 - ult.age * 10 * scale;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pAng);
        ctx.fillStyle = p % 2 === 0 ? '#A7F3D0' : '#F0FDFA';
        ctx.shadowColor = '#2DD4BF';
        ctx.shadowBlur = 8 * scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.5 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Wind Barrier Sanctuary Ring pulsing gently on the ally side
    ctx.save();
    ctx.strokeStyle = `rgba(167, 243, 208, ${(0.78 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#2DD4BF';
    ctx.shadowBlur = 14 * scale;
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.beginPath();
    ctx.ellipse(toScreenX(96), toScreenY(126), 54 * scale, 24 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (ult.vfxType === 'GodKamehamehaUltimate') {
    // ==================== 8. GOKU (GOD) UR: UNCLIPPED WORLD-SPACE DIVINE AURA -> UPPERCUT LAUNCH -> FULL-ARENA GOD KAMEHAMEHA ====================
    const lifeFrac = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
    const frontTgt = targets[0] ?? { x: enemyCenterX, y: enemyCenterY };
    const fullScreenRightX = Math.max(rightEdgeX + 40, canvasW + 40);

    // Stage 1: Blazing crimson-gold divine aura + 8 ascending world-space flame tongues around Goku (unclipped!)
    const auraR = (44 + Math.sin(ult.age * 38) * 8) * scale;
    const auraGrad = ctx.createRadialGradient(ox, oy - 4 * scale, 3 * scale, ox, oy - 4 * scale, auraR);
    auraGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.84 * fadeAlpha).toFixed(3)})`);
    auraGrad.addColorStop(0.38, `rgba(239, 68, 68, ${(0.72 * fadeAlpha).toFixed(3)})`);
    auraGrad.addColorStop(0.76, `rgba(185, 28, 28, ${(0.36 * fadeAlpha).toFixed(3)})`);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(ox, oy - 4 * scale, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 8 ascending red-orange & gold divine flame pillars licking smoothly upward in world coordinates
    for (let f = 0; f < 8; f++) {
      const fx = ox + (f - 3.5) * 7.2 * scale;
      const flameH = (32 + ((ult.age * 78 + f * 13) % 36)) * scale;
      ctx.fillStyle =
        f % 3 === 0
          ? `rgba(254, 240, 138, ${(0.55 * fadeAlpha).toFixed(3)})`
          : f % 2 === 0
            ? `rgba(239, 68, 68, ${(0.68 * fadeAlpha).toFixed(3)})`
            : `rgba(251, 146, 60, ${(0.62 * fadeAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(fx - 4.2 * scale, oy + 18 * scale);
      ctx.quadraticCurveTo(
        fx + Math.sin(ult.age * 26 + f) * 6 * scale,
        oy - flameH * 0.42,
        fx,
        oy - flameH
      );
      ctx.quadraticCurveTo(
        fx - Math.sin(ult.age * 26 + f) * 6 * scale,
        oy - flameH * 0.42,
        fx + 4.2 * scale,
        oy + 18 * scale
      );
      ctx.closePath();
      ctx.fill();
    }

    // Stage 2: Lightning crimson-gold dash afterimage trail & explosive mid-air uppercut burst at frontline enemy
    const dashFrac = Math.min(1, lifeFrac / 0.28);
    if (lifeFrac <= 0.56) {
      const streakFade = lifeFrac <= 0.28 ? 1 : Math.max(0, 1 - (lifeFrac - 0.28) / 0.28);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(239, 68, 68, ${(0.75 * streakFade).toFixed(3)})`;
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 18 * scale;
      ctx.lineWidth = Math.max(3, 8 * scale);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      const midX = ox + (frontTgt.x - ox) * 0.54;
      const midY = oy + (frontTgt.y - oy) * 0.44 - 14 * scale;
      ctx.lineTo(midX, midY);
      ctx.lineTo(ox + (frontTgt.x - ox) * dashFrac, oy + (frontTgt.y - oy) * dashFrac);
      ctx.stroke();

      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.95 * streakFade).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 3.2 * scale);
      ctx.stroke();

      // Uppercut vertical launch flare launching enemy mid-air
      const launchY = frontTgt.y - (20 + dashFrac * 30) * scale;
      ctx.strokeStyle = `rgba(249, 115, 22, ${(0.92 * streakFade).toFixed(3)})`;
      ctx.lineWidth = Math.max(2.5, 6 * scale);
      ctx.beginPath();
      ctx.moveTo(frontTgt.x, frontTgt.y + 14 * scale);
      ctx.lineTo(frontTgt.x + 5 * scale, launchY);
      ctx.stroke();

      // Horizontal shock ring & anime impact star flare at launch apex
      ctx.strokeStyle = `rgba(250, 204, 21, ${(0.84 * streakFade).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 2.4 * scale);
      ctx.beginPath();
      ctx.ellipse(frontTgt.x + 4 * scale, launchY, (14 + dashFrac * 18) * scale, (5 + dashFrac * 6) * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      const flareR = (16 + dashFrac * 16) * scale;
      ctx.strokeStyle = `rgba(254, 249, 195, ${(0.96 * streakFade).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 3 * scale);
      ctx.beginPath();
      ctx.moveTo(frontTgt.x - flareR, launchY);
      ctx.lineTo(frontTgt.x + flareR, launchY);
      ctx.moveTo(frontTgt.x, launchY - flareR);
      ctx.lineTo(frontTgt.x, launchY + flareR);
      ctx.stroke();
      ctx.restore();
    }

    // Stage 3: Colossal Unclipped World-Space Golden-Crimson God Kamehameha blasted diagonally downward across the ENTIRE canvas
    const beamProgress = Math.max(0, Math.min(1, (lifeFrac - 0.14) / 0.32));
    if (beamProgress > 0) {
      const castX = ox + 12 * scale;
      const castY = oy - 24 * scale;
      const dxFull = fullScreenRightX - castX;
      const dyFull = enemyCenterY + 28 * scale - castY;
      const curEndX = castX + dxFull * beamProgress;
      const curEndY = castY + dyFull * beamProgress;
      const beamW = (38 + Math.sin(ult.age * 54) * 5) * scale * (isFollowThrough ? fadeAlpha : 1);

      // 20-Frame Alpha-Keyed Plasma Kamehameha Sprite Sheet layered behind Goku (God)'s crimson-gold beam
      const godSheetW = Math.max(210 * scale, rightEdgeX - castX + 16 * scale);
      const godSheetH = 136 * scale;
      vfxSpriteSheetManager.drawFrame(
        ctx,
        VFX_SHEET_URLS.kamehameha,
        hybridFrameIdx,
        5,
        4,
        castX - 10 * scale,
        enemyCenterY - godSheetH * 0.54,
        godSheetW,
        godSheetH,
        { alpha: Math.min(1, fadeAlpha * 0.92), smoothing: true }
      );

      ctx.save();
      ctx.lineCap = 'round';
      // Fiery crimson outer envelope spanning full canvas unclipped
      ctx.strokeStyle = `rgba(220, 38, 38, ${(0.88 * fadeAlpha).toFixed(3)})`;
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 28 * scale;
      ctx.lineWidth = Math.max(7, beamW);
      ctx.beginPath();
      ctx.moveTo(castX, castY);
      ctx.lineTo(curEndX, curEndY);
      ctx.stroke();

      // Blazing amber-orange mid beam
      ctx.strokeStyle = `rgba(249, 115, 22, ${(0.96 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(4.5, beamW * 0.62);
      ctx.beginPath();
      ctx.moveTo(castX, castY);
      ctx.lineTo(curEndX, curEndY);
      ctx.stroke();

      // Incandescent white-gold core
      ctx.strokeStyle = `rgba(254, 249, 195, ${(0.99 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(2.2, beamW * 0.28);
      ctx.beginPath();
      ctx.moveTo(castX, castY);
      ctx.lineTo(curEndX, curEndY);
      ctx.stroke();

      // Traveling plasma rings rushing down the Kamehameha beam
      const beamAngle = Math.atan2(dyFull, dxFull);
      for (let k = 0; k < 4; k++) {
        const ringT = ((ult.age * 3.2 + k * 0.25) % 1) * beamProgress;
        const rx = castX + dxFull * ringT;
        const ry = castY + dyFull * ringT;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(beamAngle);
        ctx.strokeStyle =
          k % 2 === 0
            ? `rgba(254, 240, 138, ${(0.78 * fadeAlpha).toFixed(3)})`
            : `rgba(248, 113, 113, ${(0.75 * fadeAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, 2.5 * scale);
        ctx.beginPath();
        ctx.ellipse(0, 0, beamW * 0.22, beamW * 0.64, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Swirling golden-crimson charge orb in Goku's palms
      const orbR = (22 + Math.sin(ult.age * 46) * 3) * scale * fadeAlpha;
      const orbGrad = ctx.createRadialGradient(castX, castY, 2, castX, castY, orbR);
      orbGrad.addColorStop(0, '#FFFFFF');
      orbGrad.addColorStop(0.35, '#FACC15');
      orbGrad.addColorStop(0.75, '#EF4444');
      orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(castX, castY, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Expanding crimson-gold ground shockwave rings & scorched ground embers across enemy side
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const waveT = (ult.age * 2.6 + rIdx * 0.33) % 1;
        const rx = (30 + waveT * 108) * scale;
        ctx.strokeStyle =
          rIdx % 2 === 0
            ? `rgba(250, 204, 21, ${(0.84 * (1 - waveT) * fadeAlpha).toFixed(3)})`
            : `rgba(239, 68, 68, ${(0.9 * (1 - waveT) * fadeAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(2, (4.5 - waveT * 2.4) * scale);
        ctx.beginPath();
        ctx.ellipse(enemyCenterX, enemyCenterY + 18 * scale, rx, rx * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Scorched embers & impact flashes on every enemy target
      for (let i = 0; i < targets.length; i++) {
        const tgt = targets[i];
        for (let e = 0; e < 6; e++) {
          const ang = (e * Math.PI * 2) / 6 + ult.age * 7.5 + i;
          const dist = (9 + ((ult.age * 46 + e * 9) % 28)) * scale;
          const ex = tgt.x + Math.cos(ang) * dist;
          const ey = tgt.y + 8 * scale - Math.abs(Math.sin(ang)) * dist * 0.85;
          ctx.fillStyle = e % 2 === 0 ? '#FEF08A' : '#EF4444';
          ctx.beginPath();
          ctx.arc(ex, ey, 2.5 * scale * fadeAlpha, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  } else if (ult.vfxType === 'SolarEclipseCataclysm') {
    // ==================== 9. AURELIA (SSR): SOLAR ECLIPSE CATACLYSM METEOR & GOLDEN SHOCKWAVE ====================
    const lifeFrac = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
    const impactFrac = Math.min(1, lifeFrac / 0.42);
    const meteorX = enemyCenterX - (1 - impactFrac) * 62 * scale;
    const meteorY = enemyCenterY - (1 - impactFrac) * 118 * scale - 6 * scale;
    const orbR = (28 + Math.sin(ult.age * 36) * 3) * scale * (isFollowThrough ? fadeAlpha : 1);

    ctx.save();
    // Blazing solar corona halo around the descending black eclipsed sun meteor
    const coronaGrad = ctx.createRadialGradient(meteorX, meteorY, orbR * 0.45, meteorX, meteorY, orbR * 2.15);
    coronaGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.95 * fadeAlpha).toFixed(3)})`);
    coronaGrad.addColorStop(0.35, `rgba(249, 115, 22, ${(0.82 * fadeAlpha).toFixed(3)})`);
    coronaGrad.addColorStop(0.7, `rgba(220, 38, 38, ${(0.46 * fadeAlpha).toFixed(3)})`);
    coronaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    ctx.arc(meteorX, meteorY, orbR * 2.15, 0, Math.PI * 2);
    ctx.fill();

    // Obsidian eclipsed sun core with incandescent golden ring
    ctx.fillStyle = `rgba(15, 6, 12, ${(0.94 * fadeAlpha).toFixed(3)})`;
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.98 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#F97316';
    ctx.shadowBlur = 22 * scale;
    ctx.lineWidth = Math.max(2.5, 4.2 * scale);
    ctx.beginPath();
    ctx.arc(meteorX, meteorY, orbR * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expanding molten-gold & crimson solar shockwave rings across entire enemy formation
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const waveT = (ult.age * 2.4 + rIdx * 0.33) % 1;
      const rx = (24 + waveT * 104) * scale;
      ctx.strokeStyle =
        rIdx % 2 === 0
          ? `rgba(250, 204, 21, ${(0.88 * (1 - waveT) * fadeAlpha).toFixed(3)})`
          : `rgba(239, 68, 68, ${(0.86 * (1 - waveT) * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(2, (4.2 - waveT * 2.4) * scale);
      ctx.beginPath();
      ctx.ellipse(enemyCenterX, enemyCenterY + 14 * scale, rx, rx * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Drifting blazing embers across all targets
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      for (let e = 0; e < 5; e++) {
        const ang = (e * Math.PI * 2) / 5 + ult.age * 6.5 + i;
        const dist = (10 + ((ult.age * 44 + e * 9) % 26)) * scale;
        ctx.fillStyle = e % 2 === 0 ? '#FEF08A' : '#F97316';
        ctx.beginPath();
        ctx.arc(
          tgt.x + Math.cos(ang) * dist,
          tgt.y + 6 * scale - Math.abs(Math.sin(ang)) * dist,
          2.3 * scale * fadeAlpha,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (ult.vfxType === 'CelestialScalesOfJudgment') {
    // ==================== 10. ASTRAEA (UR): HYBRID 20F CELESTIAL JUDGMENT SHEET + 4-WINGED SIGIL & GOLDEN SCALE ====================
    const cx = toScreenX(180);
    const cy = toScreenY(62);
    const pulse = 1 + Math.sin(ult.age * 16) * 0.05;
    const scaleTilt = Math.sin(ult.age * 7.5) * 0.14 * (1 - Math.min(1, ult.age / Math.max(0.2, ult.maxLife)));

    // 20-Frame Alpha-Keyed Celestial Scales & Sacred Light Pillar Sprite Sheet
    const astraeaSheetW = 264 * scale;
    const astraeaSheetH = astraeaSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.astraea,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - astraeaSheetW * 0.5,
      enemyCenterY - astraeaSheetH * 0.58,
      astraeaSheetW,
      astraeaSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.15), smoothing: true }
    );

    ctx.save();

    // 1. Radiant Heavenly White-Gold Halo Dome over the battlefield
    const domeR = 138 * scale * pulse;
    const haloGrad = ctx.createRadialGradient(cx, cy, domeR * 0.08, cx, cy, domeR);
    haloGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * fadeAlpha).toFixed(3)})`);
    haloGrad.addColorStop(0.28, `rgba(254, 240, 138, ${(0.62 * fadeAlpha).toFixed(3)})`);
    haloGrad.addColorStop(0.62, `rgba(250, 204, 21, ${(0.28 * fadeAlpha).toFixed(3)})`);
    haloGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Celestial Rune Circle behind the 4 Wings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ult.age * 0.9);
    ctx.strokeStyle = `rgba(254, 249, 195, ${(0.78 * fadeAlpha).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 14 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, 56 * scale * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 44 * scale * pulse, 0, Math.PI * 2);
    ctx.stroke();
    for (let r = 0; r < 8; r++) {
      const ang = (r * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 44 * scale, Math.sin(ang) * 44 * scale);
      ctx.lineTo(Math.cos(ang) * 56 * scale, Math.sin(ang) * 56 * scale);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Four Luminous White-Gold Celestial Angel Wings spread majestically
    const drawWingPair = (yOff: number, spanX: number, liftY: number, wingAlpha: number) => {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + dir * 10 * scale, cy + yOff * scale);
        ctx.scale(dir, 1);
        const wingGrad = ctx.createLinearGradient(0, 0, spanX * scale, liftY * scale);
        wingGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * wingAlpha * fadeAlpha).toFixed(3)})`);
        wingGrad.addColorStop(0.55, `rgba(254, 240, 138, ${(0.82 * wingAlpha * fadeAlpha).toFixed(3)})`);
        wingGrad.addColorStop(1, `rgba(250, 204, 21, ${(0.22 * wingAlpha * fadeAlpha).toFixed(3)})`);
        ctx.fillStyle = wingGrad;
        ctx.strokeStyle = `rgba(255, 251, 235, ${(0.9 * fadeAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, 1.6 * scale);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(spanX * 0.45 * scale, liftY * 1.15 * scale, spanX * scale, liftY * scale);
        ctx.quadraticCurveTo(spanX * 0.72 * scale, (liftY + 26) * scale, spanX * 0.35 * scale, (liftY + 34) * scale);
        ctx.quadraticCurveTo(spanX * 0.16 * scale, 14 * scale, 0, 8 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    };
    drawWingPair(-8, 86 * pulse, -38, 0.98); // Upper radiant wings
    drawWingPair(6, 70 * pulse, 18, 0.85);   // Lower radiant wings

    // 4. Ornate Giant Golden Celestial Balance Scale (ตราชั่งแห่งเทพเจ้า)
    ctx.save();
    ctx.translate(cx, cy - 2 * scale);
    ctx.strokeStyle = `rgba(254, 240, 138, ${(0.98 * fadeAlpha).toFixed(3)})`;
    ctx.fillStyle = `rgba(250, 204, 21, ${(0.95 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = 18 * scale;
    ctx.lineWidth = Math.max(2.2, 3.4 * scale);

    // Central pillar & celestial star finial
    ctx.beginPath();
    ctx.moveTo(0, -34 * scale);
    ctx.lineTo(0, 32 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -36 * scale, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    // Base pedestal
    ctx.beginPath();
    ctx.moveTo(-16 * scale, 32 * scale);
    ctx.lineTo(16 * scale, 32 * scale);
    ctx.stroke();

    // Tilting balance crossbar + left & right golden weighing pans
    ctx.save();
    ctx.translate(0, -22 * scale);
    ctx.rotate(scaleTilt);
    const armHalf = 42 * scale;
    ctx.beginPath();
    ctx.moveTo(-armHalf, 0);
    ctx.lineTo(armHalf, 0);
    ctx.stroke();

    for (const side of [-1, 1]) {
      const px = side * armHalf;
      const panY = 26 * scale;
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px - 11 * scale, panY);
      ctx.moveTo(px, 0);
      ctx.lineTo(px + 11 * scale, panY);
      ctx.stroke();
      // Glowing balance pan dish
      ctx.fillStyle = `rgba(255, 251, 235, ${(0.94 * fadeAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, panY, 12 * scale, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // 5. Pillars of White-Gold Judgment Light striking every enemy target
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const beamW = (18 + Math.sin(ult.age * 28 + i) * 3) * scale * fadeAlpha;
      const beamGrad = ctx.createLinearGradient(tgt.x - beamW, 0, tgt.x + beamW, 0);
      beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
      beamGrad.addColorStop(0.3, `rgba(254, 240, 138, ${(0.75 * fadeAlpha).toFixed(3)})`);
      beamGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.96 * fadeAlpha).toFixed(3)})`);
      beamGrad.addColorStop(0.7, `rgba(254, 240, 138, ${(0.75 * fadeAlpha).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(tgt.x - beamW, 0, beamW * 2, tgt.y + 18 * scale);

      // Golden ground judgment ring under enemy
      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.9 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 2.6 * scale);
      ctx.beginPath();
      ctx.ellipse(tgt.x, tgt.y + 12 * scale, 22 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Floating Radiant Feathers & Golden Star Sparkles across entire arena
    for (let f = 0; f < 14; f++) {
      const fx = toScreenX(((f * 27 + ult.age * 16) % 330) + 15);
      const fy = toScreenY(((f * 17 + ult.age * 22) % 142) + 14);
      const fSize = (2.4 + (f % 3) * 1.1) * scale * fadeAlpha;
      ctx.fillStyle = f % 2 === 0 ? '#FFFFFF' : '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(fx, fy, fSize * 1.8, fSize * 0.65, ult.age * 2 + f, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (ult.vfxType === 'AutonomousKamehameha') {
    // ==================== 11. GOKU (UI) SECRET: HYBRID 20F PLASMA BEAM SHEET + 4 SILVER AFTERIMAGE CLONES + SHOCKWAVE RINGS & GROUND SPARKS ====================
    const lifeFrac = Math.min(0.999, Math.max(0, ult.age / Math.max(0.12, ult.maxLife)));
    const frameIndex = Math.min(19, Math.floor(lifeFrac * 20));
    const beamEndX = ox + (rightEdgeX - ox) * extendT;
    const beamLen = Math.max(24 * scale, beamEndX - ox);
    const pulse = 1 + Math.sin(ult.age * 62) * 0.14;
    const outerH = 50 * scale * pulse * (isFollowThrough ? fadeAlpha : 1);
    const midH = outerH * 0.56;
    const coreH = outerH * 0.24;

    // 1. 4 Silver-White Translucent Afterimage Clones (ร่างเงาติดตา) dashing into Goku's firing stance
    const dashSettle = Math.min(1, ult.age / 0.22);
    const cloneSpecs = [
      { dx: -64, dy: -10, alpha: 0.18 },
      { dx: -46, dy: 6, alpha: 0.28 },
      { dx: -29, dy: -5, alpha: 0.42 },
      { dx: -13, dy: 3, alpha: 0.58 },
    ];
    for (let cIdx = 0; cIdx < cloneSpecs.length; cIdx++) {
      const spec = cloneSpecs[cIdx];
      const slideX = spec.dx * (1 - dashSettle * 0.35) * scale;
      const slideY = spec.dy * (1 - dashSettle * 0.25) * scale;
      const cloneX = ox - 12 * scale + slideX;
      const cloneY = oy + 4 * scale + slideY;
      const cloneH = 36 * scale;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = spec.alpha * fadeAlpha;
      ctx.shadowColor = '#BAE6FD';
      ctx.shadowBlur = 14 * scale;
      spriteSheetManager.drawFrame(
        ctx,
        53,
        SPRITE_COL.DASH,
        cloneX,
        cloneY,
        cloneH,
        'right',
        {
          whiteFlash: true,
          animTimeSec: ult.age * 4 + cIdx * 0.2,
          isUltimate: true,
        }
      );
      ctx.restore();
    }

    // 2. 20-Frame Alpha-Keyed High-Energy Kamehameha Plasma Beam Sprite Sheet (strict lighter blending)
    const sheetBeamW = Math.max(210 * scale, rightEdgeX - ox + 16 * scale);
    const sheetBeamH = 146 * scale;
    const drewKameSheet = vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.kamehameha,
      frameIndex,
      5,
      4,
      ox - 16 * scale,
      oy - sheetBeamH * 0.5,
      sheetBeamW,
      sheetBeamH,
      { alpha: Math.min(1, fadeAlpha * 1.15), smoothing: true }
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 3. Silver-Cyan Ultra Instinct Aura Wash & Blinding Core Laser Flare
    const outerGrad = ctx.createLinearGradient(0, oy - outerH, 0, oy + outerH);
    outerGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
    outerGrad.addColorStop(0.22, `rgba(129, 140, 248, ${(drewKameSheet ? 0.34 : 0.72) * fadeAlpha})`);
    outerGrad.addColorStop(0.42, `rgba(56, 189, 248, ${(drewKameSheet ? 0.48 : 0.92) * fadeAlpha})`);
    outerGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.95 * fadeAlpha).toFixed(3)})`);
    outerGrad.addColorStop(0.58, `rgba(56, 189, 248, ${(drewKameSheet ? 0.48 : 0.92) * fadeAlpha})`);
    outerGrad.addColorStop(0.78, `rgba(129, 140, 248, ${(drewKameSheet ? 0.34 : 0.72) * fadeAlpha})`);
    outerGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(ox, oy - outerH, beamLen, outerH * 2);

    ctx.fillStyle = `rgba(224, 242, 254, ${(0.88 * fadeAlpha).toFixed(3)})`;
    ctx.shadowColor = '#7DD3FC';
    ctx.shadowBlur = 22 * scale;
    ctx.fillRect(ox, oy - midH * 0.5, beamLen, midH);

    ctx.fillStyle = `rgba(255, 255, 255, ${fadeAlpha.toFixed(3)})`;
    ctx.fillRect(ox, oy - coreH * 0.5, beamLen, coreH);

    // Blazing Ultra Instinct Origin Core Laser Flare at Goku's palms
    const chargeR = (30 + Math.sin(ult.age * 52) * 4.5) * scale * fadeAlpha;
    const sphereGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, chargeR * 1.55);
    sphereGrad.addColorStop(0, `rgba(255, 255, 255, ${fadeAlpha.toFixed(3)})`);
    sphereGrad.addColorStop(0.42, `rgba(186, 230, 253, ${(0.92 * fadeAlpha).toFixed(3)})`);
    sphereGrad.addColorStop(0.78, `rgba(129, 140, 248, ${(0.45 * fadeAlpha).toFixed(3)})`);
    sphereGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(ox, oy, chargeR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // 4. Expanding Silver-Cyan Shockwave Rings traveling down the beam
    for (let r = 0; r < 5; r++) {
      const rt = (ult.age * 4.2 + r * 0.2) % 1;
      const rx = ox + beamLen * rt;
      const ringRy = outerH * (0.55 + rt * 0.55);
      const ringRx = (7 + rt * 6) * scale;
      ctx.strokeStyle = `rgba(240, 249, 255, ${(0.9 * (1 - rt * 0.65) * fadeAlpha).toFixed(3)})`;
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 12 * scale;
      ctx.lineWidth = Math.max(1.8, (3.6 - rt * 1.6) * scale);
      ctx.beginPath();
      ctx.ellipse(rx, oy, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Ultra Instinct Impact Shockwaves on each struck target
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const phase = (ult.age * 6.5 + i * 0.35) % 1;
      const shockR = (14 + phase * 32) * scale;
      ctx.strokeStyle = `rgba(224, 242, 253, ${(0.85 * (1 - phase) * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.6, 2.8 * scale * (1 - phase));
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, shockR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Ground Spark Particles erupting along battlefield floor beneath the beam
    for (let sp = 0; sp < 26; sp++) {
      const sparkPhase = (ult.age * 3.4 + sp * 0.137) % 1;
      const baseX = ox + ((sp * 31) % Math.max(60, Math.floor(beamLen / Math.max(0.5, scale)))) * scale;
      const sx = baseX + sparkPhase * 28 * scale;
      const sy = floorY - Math.sin(sparkPhase * Math.PI) * (18 + (sp % 5) * 6) * scale;
      const sparkLen = (5 + (sp % 3) * 3) * scale * (1 - sparkPhase * 0.5);
      ctx.strokeStyle = sp % 3 === 0 ? '#FFFFFF' : sp % 3 === 1 ? '#7DD3FC' : '#C4B5FD';
      ctx.lineWidth = Math.max(1.4, (2.4 - sparkPhase * 1.2) * scale);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - sparkLen, sy + sparkLen * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  } else if (ult.vfxType === 'PhoenixAscension20F') {
    // ==================== 12. FENGHUANG (LIMITED UR): ALPHA-KEYED 20-FRAME PHOENIX ASCENSION VFX SHEET (5x4 ADDITIVE BLENDING) ====================
    const lifeFrac = Math.min(0.999, Math.max(0, ult.age / Math.max(0.12, ult.maxLife)));
    const frameIndex = Math.min(19, Math.floor(lifeFrac * 20));

    // Crimson-gold phoenix atmospheric glow across the enemy formation
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraGrad = ctx.createRadialGradient(
      enemyCenterX,
      enemyCenterY - 8 * scale,
      12 * scale,
      enemyCenterX,
      enemyCenterY - 8 * scale,
      138 * scale
    );
    auraGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.55 * fadeAlpha).toFixed(3)})`);
    auraGrad.addColorStop(0.4, `rgba(244, 63, 94, ${(0.42 * fadeAlpha).toFixed(3)})`);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(enemyCenterX, enemyCenterY - 8 * scale, 138 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const drawW = 248 * scale;
    const drawH = drawW * (896 / 1200);
    const sweepT = Math.min(1, lifeFrac / 0.45);
    const vfxCenterX = ox + (enemyCenterX - ox) * (0.35 + 0.65 * sweepT);
    const vfxCenterY = enemyCenterY - (10 + Math.sin(lifeFrac * Math.PI) * 14) * scale;

    // Pre-processed transparent offscreen canvas strictly wrapped in save -> lighter -> drawImage -> restore
    const drewPhoenixSheet = vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.fenghuang,
      frameIndex,
      5,
      4,
      vfxCenterX - drawW * 0.5,
      vfxCenterY - drawH * 0.52,
      drawW,
      drawH,
      { alpha: Math.min(1, fadeAlpha * 1.15), smoothing: true }
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!drewPhoenixSheet) {
      // Procedural golden-crimson phoenix flare fallback while image loads
      const r = (24 + lifeFrac * 96) * scale;
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.9 * fadeAlpha).toFixed(3)})`;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.arc(enemyCenterX, enemyCenterY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Floating glowing ember feathers around targets
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      for (let f = 0; f < 4; f++) {
        const ang = (f * Math.PI * 2) / 4 + ult.age * 7.2 + i * 1.3;
        const rad = (10 + ((ult.age * 50 + f * 8) % 28)) * scale;
        ctx.fillStyle = f % 2 === 0 ? '#FEF08A' : '#F43F5E';
        ctx.beginPath();
        ctx.ellipse(
          tgt.x + Math.cos(ang) * rad,
          tgt.y - Math.abs(Math.sin(ang)) * rad,
          3.2 * scale * fadeAlpha,
          1.4 * scale * fadeAlpha,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    // ==================== 5. SASUKE (UR): HYBRID 20F KIRIN LIGHTNING SHEET + MASSIVE CHIDORI SPEAR BEAM ====================
    const sasukeSheetW = 248 * scale;
    const sasukeSheetH = sasukeSheetW * (896 / 1200);
    vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.killua,
      hybridFrameIdx,
      5,
      4,
      enemyCenterX - sasukeSheetW * 0.5,
      enemyCenterY - sasukeSheetH * 0.52,
      sasukeSheetW,
      sasukeSheetH,
      { alpha: Math.min(1, fadeAlpha * 1.12), smoothing: true }
    );

    const beamEndX = ox + (rightEdgeX - ox) * extendT;
    const pulse = 1 + Math.sin(ult.age * 54) * 0.14;
    const outerH = 44 * scale * pulse * (isFollowThrough ? fadeAlpha : 1);
    const midH = outerH * 0.62;
    const coreH = outerH * 0.28;

    // Outer azure-indigo Chidori Spear beam sweeping left-to-right across the entire arena
    const outerGrad = ctx.createLinearGradient(0, oy - outerH, 0, oy + outerH);
    outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
    outerGrad.addColorStop(0.22, '#6366F1cc');
    outerGrad.addColorStop(0.5, '#38BDF8');
    outerGrad.addColorStop(0.78, '#6366F1cc');
    outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(ox, oy - outerH, beamEndX - ox, outerH * 2);

    // Mid high-voltage cyan beam
    ctx.fillStyle = '#38BDF8';
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 18 * scale;
    ctx.fillRect(ox, oy - midH * 0.5, beamEndX - ox, midH);

    // Blazing white Chidori Spear core
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ox, oy - coreH * 0.5, beamEndX - ox, coreH);

    // Chidori origin sphere at Sasuke's hand
    const flareR = outerH * 0.9;
    const flareGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, flareR);
    flareGrad.addColorStop(0, '#FFFFFF');
    flareGrad.addColorStop(0.35, '#7DD3FC');
    flareGrad.addColorStop(0.75, '#6366F199');
    flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = flareGrad;
    ctx.beginPath();
    ctx.arc(ox, oy, flareR, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping jagged Kirin lightning arcs along the full Chidori beam + sky-crash bolt
    for (let arc = 0; arc < 4; arc++) {
      ctx.beginPath();
      ctx.strokeStyle = arc % 2 === 0 ? '#FFFFFF' : '#7DD3FC';
      ctx.lineWidth = Math.max(1.8, (arc === 0 ? 2.6 : 1.7) * scale);
      const segments = 14;
      for (let s = 0; s <= segments; s++) {
        const px = ox + ((beamEndX - ox) * s) / segments;
        const jitter =
          s === 0
            ? 0
            : Math.sin(ult.age * 84 + s * 2.6 + arc * 4.3) * outerH * 0.72;
        const py = oy + jitter;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Kirin azure thunderbolt descending from top sky onto enemy center
    ctx.beginPath();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 6 * scale * fadeAlpha;
    for (let s = 0; s <= 8; s++) {
      const f = s / 8;
      const kx = enemyCenterX + (s === 0 || s === 8 ? 0 : Math.sin(ult.age * 70 + s * 3) * 18 * scale);
      const ky = skyTopY + (enemyCenterY - skyTopY) * f;
      if (s === 0) ctx.moveTo(kx, ky);
      else ctx.lineTo(kx, ky);
    }
    ctx.stroke();

    // Concentric azure shockwave rings rushing along the beam
    for (let i = 0; i < 4; i++) {
      const ringFrac = (ult.age * 4.0 + i * 0.25) % 1;
      const rx = ox + (beamEndX - ox) * ringFrac;
      const ry = outerH * (0.65 + ringFrac * 0.35);
      ctx.strokeStyle = i % 2 === 0 ? '#FFFFFF' : '#38BDF8';
      ctx.lineWidth = Math.max(2, 2.2 * scale);
      ctx.beginPath();
      ctx.ellipse(rx, oy, 5 * scale, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// ==================== 10 BESPOKE ELEMENTAL RAID BOSS VFX (5 SKILL 2 + 5 SKILL 3 CALAMITY) ====================
function drawBossSkillVfx(
  ctx: CanvasRenderingContext2D,
  vfx: BossSkillVfx,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  scale: number
) {
  const t = Math.min(1, vfx.age / Math.max(0.05, vfx.maxLife));
  const fadeAlpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
  const ox = toScreenX(vfx.originX);
  const oy = toScreenY(vfx.originY);
  const skyTopY = toScreenY(-12);
  const leftEdgeX = toScreenX(-16);
  const targets =
    vfx.targetCoords.length > 0
      ? vfx.targetCoords.map((pt) => ({ x: toScreenX(pt.x), y: toScreenY(pt.y) }))
      : [
          { x: toScreenX(96), y: toScreenY(112) },
          { x: toScreenX(116), y: toScreenY(144) },
        ];

  ctx.save();
  ctx.globalAlpha = fadeAlpha;
  ctx.globalCompositeOperation = 'lighter';

  // -------------------- HYBRID WORLD BOSS ULTIMATE: 20-FRAME COSMIC METEOR + GROUND FISSURES + EMBERS --------------------
  if (vfx.isWorldBossUlt) {
    const avgX =
      targets.reduce((sum, pt) => sum + pt.x, 0) / Math.max(1, targets.length);
    const avgY =
      targets.reduce((sum, pt) => sum + pt.y, 0) / Math.max(1, targets.length);
    const floorY = avgY + 12 * scale;
    const frameIdx = Math.min(19, Math.floor(t * 20));

    // 1. Canvas-drawn glowing crimson-violet ground fissures cracking beneath hero squad
    if (t >= 0.28) {
      const crackT = Math.min(1, (t - 0.28) / 0.25);
      const crackAlpha = fadeAlpha * (0.45 + 0.55 * Math.sin(crackT * Math.PI * 0.5));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = crackAlpha;

      // Dark-void crater glow under feet
      const craterGrad = ctx.createRadialGradient(
        avgX,
        floorY,
        4 * scale,
        avgX,
        floorY,
        92 * scale * crackT
      );
      craterGrad.addColorStop(0, 'rgba(255, 235, 245, 0.72)');
      craterGrad.addColorStop(0.32, 'rgba(244, 63, 94, 0.55)');
      craterGrad.addColorStop(0.68, 'rgba(147, 51, 234, 0.34)');
      craterGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = craterGrad;
      ctx.beginPath();
      ctx.ellipse(avgX, floorY, 92 * scale * crackT, 28 * scale * crackT, 0, 0, Math.PI * 2);
      ctx.fill();

      // 7 Jagged radiating magma-void ground fissures
      for (let f = 0; f < 7; f++) {
        const angle = (f / 7) * Math.PI * 2 + 0.35;
        const maxLen = (48 + (f % 3) * 18) * scale * crackT;
        const x1 = avgX + Math.cos(angle) * maxLen * 0.42;
        const y1 = floorY + Math.sin(angle) * maxLen * 0.14 + ((f % 2 === 0 ? 1 : -1) * 4 * scale);
        const x2 = avgX + Math.cos(angle) * maxLen * 0.76;
        const y2 = floorY + Math.sin(angle) * maxLen * 0.23 + ((f % 2 === 0 ? -1 : 1) * 3 * scale);
        const x3 = avgX + Math.cos(angle) * maxLen;
        const y3 = floorY + Math.sin(angle) * maxLen * 0.3;

        // Outer crimson-violet fissure glow
        ctx.strokeStyle = f % 2 === 0 ? '#E11D48' : '#A855F7';
        ctx.lineWidth = 4.2 * scale;
        ctx.beginPath();
        ctx.moveTo(avgX, floorY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.stroke();

        // Inner incandescent fissure core
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.moveTo(avgX, floorY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Primary 20-Frame Additive Cosmic Meteor / Void Explosion Sprite Sheet (5x4 grid, black-keyed alpha)
    const sheetW = 196 * scale;
    const sheetH = 148 * scale;
    const spriteY =
      frameIdx < 5
        ? avgY - 46 * scale
        : frameIdx < 10
          ? avgY - 22 * scale
          : avgY - 10 * scale;
    const drawnPrimary = vfxSpriteSheetManager.drawFrame(
      ctx,
      VFX_SHEET_URLS.worldBoss,
      frameIdx,
      5,
      4,
      Math.round(avgX - sheetW * 0.5),
      Math.round(spriteY - sheetH * 0.5),
      Math.round(sheetW),
      Math.round(sheetH),
      { alpha: Math.min(1, fadeAlpha * 1.15), smoothing: false }
    );

    // Secondary staggered impact bursts on hero flanks during detonation frames (10..18)
    if (drawnPrimary && frameIdx >= 10 && frameIdx <= 18 && targets.length > 1) {
      const subFrame = Math.min(19, frameIdx + 1);
      const subW = 92 * scale;
      const subH = 70 * scale;
      const leftTgt = targets[0];
      const rightTgt = targets[targets.length - 1];
      vfxSpriteSheetManager.drawFrame(
        ctx,
        VFX_SHEET_URLS.worldBoss,
        subFrame,
        5,
        4,
        Math.round(leftTgt.x - subW * 0.5),
        Math.round(leftTgt.y - subH * 0.54),
        Math.round(subW),
        Math.round(subH),
        { alpha: fadeAlpha * 0.72, smoothing: false }
      );
      if (rightTgt !== leftTgt) {
        vfxSpriteSheetManager.drawFrame(
          ctx,
          VFX_SHEET_URLS.worldBoss,
          subFrame,
          5,
          4,
          Math.round(rightTgt.x - subW * 0.5),
          Math.round(rightTgt.y - subH * 0.54),
          Math.round(subW),
          Math.round(subH),
          { alpha: fadeAlpha * 0.72, smoothing: false }
        );
      }
    }

    // 3. Expanding Shockwave Rings & 28 Dark-Ember / Crimson-Violet Spark Particles
    if (t >= 0.34) {
      const boomT = Math.min(1, (t - 0.34) / 0.66);
      const shockR = (18 + boomT * 112) * scale;

      ctx.strokeStyle = `rgba(244, 63, 94, ${(fadeAlpha * (1 - boomT * 0.8)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, (5.5 - boomT * 3.8) * scale);
      ctx.beginPath();
      ctx.ellipse(avgX, floorY, shockR, shockR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(192, 38, 211, ${(fadeAlpha * (1 - boomT * 0.7)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, (3.2 - boomT * 2.2) * scale);
      ctx.beginPath();
      ctx.ellipse(avgX, floorY, shockR * 0.78, shockR * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let p = 0; p < 28; p++) {
        const seed = (p * 37.7 + vfx.id * 11.3) % 100;
        const dirAngle = -Math.PI * 0.08 - ((seed / 100) * Math.PI * 0.84);
        const speed = (58 + (p % 5) * 26) * scale;
        const px = avgX + Math.cos(dirAngle) * speed * boomT + Math.sin(p * 2.1 + boomT * 8) * 6 * scale;
        const py = floorY + Math.sin(dirAngle) * speed * boomT * 0.92 + boomT * boomT * 26 * scale;
        const pAlpha = fadeAlpha * Math.max(0, 1 - boomT * 0.88);
        const pSize = Math.max(2, (4.4 - boomT * 2.4) * scale);
        ctx.fillStyle =
          p % 4 === 0
            ? `rgba(255, 240, 245, ${pAlpha.toFixed(3)})`
            : p % 4 === 1
              ? `rgba(244, 63, 94, ${pAlpha.toFixed(3)})`
              : p % 4 === 2
                ? `rgba(168, 85, 247, ${pAlpha.toFixed(3)})`
                : `rgba(251, 146, 60, ${pAlpha.toFixed(3)})`;
        ctx.fillRect(Math.round(px - pSize * 0.5), Math.round(py - pSize * 0.5), Math.round(pSize), Math.round(pSize));
      }
    }

    ctx.restore();
    return;
  }

  // -------------------- SKILL 2: SIGNATURE ELEMENTAL SKILLS --------------------
  if (vfx.skillTier === 2) {
    if (vfx.element === 'Fire') {
      // 3 Blazing Meteors descending diagonally from top-right onto targets + magma impact rings
      const impactT = Math.min(1, t / 0.45);
      for (let i = 0; i < targets.length; i++) {
        const tgt = targets[i];
        const startX = tgt.x + 88 * scale;
        const startY = skyTopY - i * 18 * scale;
        const mx = startX + (tgt.x - startX) * impactT;
        const my = startY + (tgt.y - startY) * impactT;

        // Fiery meteor trail
        const trailGrad = ctx.createLinearGradient(startX, startY, mx, my);
        trailGrad.addColorStop(0, 'rgba(249,115,22,0)');
        trailGrad.addColorStop(0.65, '#F97316cc');
        trailGrad.addColorStop(1, '#FEF08A');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 11 * scale * (1 - t * 0.4);
        ctx.beginPath();
        ctx.moveTo(mx + 34 * scale, my - 34 * scale);
        ctx.lineTo(mx, my);
        ctx.stroke();

        // Meteor core sphere
        const r = (10 + (1 - impactT) * 4) * scale;
        const mGrad = ctx.createRadialGradient(mx, my, 1, mx, my, r * 1.5);
        mGrad.addColorStop(0, '#FFFFFF');
        mGrad.addColorStop(0.45, '#FDE047');
        mGrad.addColorStop(0.8, '#EF4444');
        mGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(mx, my, r * 1.5, 0, Math.PI * 2);
        ctx.fill();

        if (impactT >= 0.85) {
          const ringR = (10 + (t - 0.35) * 44) * scale;
          ctx.strokeStyle = '#FB923C';
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          ctx.ellipse(tgt.x, tgt.y + 10 * scale, ringR, ringR * 0.36, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (vfx.element === 'Water') {
      // Swirling Hydro Whirlpools beneath frontline targets
      for (const tgt of targets) {
        for (let ring = 0; ring < 3; ring++) {
          const r = (14 + ring * 8 + Math.sin(vfx.age * 16 + ring) * 3) * scale;
          ctx.strokeStyle = ring === 0 ? '#E0F2FE' : ring === 1 ? '#38BDF8' : '#0284C7';
          ctx.lineWidth = (3.2 - ring * 0.7) * scale;
          ctx.beginPath();
          ctx.ellipse(
            tgt.x,
            tgt.y + 12 * scale - ring * 7 * scale,
            r,
            r * 0.34,
            0,
            vfx.age * 12 + ring * 2,
            vfx.age * 12 + ring * 2 + Math.PI * 1.55
          );
          ctx.stroke();
        }
      }
    } else if (vfx.element === 'Wind') {
      // Twin Emerald Mini-Tornadoes twisting over backline targets
      for (const tgt of targets) {
        for (let tier = 0; tier < 6; tier++) {
          const frac = tier / 5;
          const ry = tgt.y + 14 * scale - frac * 38 * scale;
          const rx = tgt.x + Math.sin(vfx.age * 24 + tier * 1.4) * 5 * scale;
          const rw = (6 + frac * 15) * scale;
          ctx.strokeStyle = tier % 2 === 0 ? '#34D399' : '#A7F3D0';
          ctx.lineWidth = 2.4 * scale;
          ctx.beginPath();
          ctx.ellipse(rx, ry, rw, rw * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (vfx.element === 'Light') {
      // Golden Light Prism Cage sealing the highest-ATK ally + Holy Halo on Boss
      for (const tgt of targets) {
        const pr = 19 * scale;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.8 * scale;
        ctx.beginPath();
        ctx.moveTo(tgt.x, tgt.y - pr * 1.4);
        ctx.lineTo(tgt.x + pr, tgt.y);
        ctx.lineTo(tgt.x, tgt.y + pr * 1.3);
        ctx.lineTo(tgt.x - pr, tgt.y);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
        ctx.fill();
      }
      // Holy shield pulse radiating around the Light Archangel boss
      const sr = (26 + t * 28) * scale;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3 * scale * (1 - t);
      ctx.beginPath();
      ctx.arc(ox + 16 * scale, oy, sr, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Dark: Billowing Eclipse Curse Mist + downward DEF-Break shards across heroes
      const cx = toScreenX(96);
      const cy = toScreenY(124);
      const mistGrad = ctx.createRadialGradient(cx, cy, 8 * scale, cx, cy, 86 * scale);
      mistGrad.addColorStop(0, 'rgba(192, 132, 252, 0.65)');
      mistGrad.addColorStop(0.55, 'rgba(88, 28, 135, 0.5)');
      mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 86 * scale, 0, Math.PI * 2);
      ctx.fill();
      for (const tgt of targets) {
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2.4 * scale;
        ctx.beginPath();
        ctx.moveTo(tgt.x - 10 * scale, tgt.y - 16 * scale);
        ctx.lineTo(tgt.x + 10 * scale, tgt.y + 8 * scale);
        ctx.moveTo(tgt.x + 10 * scale, tgt.y - 16 * scale);
        ctx.lineTo(tgt.x - 10 * scale, tgt.y + 8 * scale);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // -------------------- SKILL 3: BOSS CALAMITY ULTIMATES (FULL-ARENA) --------------------
  const sweepT = Math.min(1, vfx.age / 0.34);

  if (vfx.element === 'Fire') {
    // Fire Calamity: Giant Fire-Dragon Wave + Magma Ring Explosion sweeping right-to-left
    const headX = ox + (leftEdgeX - ox) * sweepT;
    const waveLen = Math.max(42 * scale, ox - headX);
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      ctx.strokeStyle = layer === 0 ? '#DC2626dd' : layer === 1 ? '#FB923C' : '#FEF08A';
      ctx.lineWidth = (layer === 0 ? 42 : layer === 1 ? 24 : 9) * scale * fadeAlpha;
      ctx.lineCap = 'round';
      for (let s = 0; s <= 16; s++) {
        const frac = s / 16;
        const px = ox - waveLen * frac;
        const py = oy + Math.sin(frac * Math.PI * 2.6 - vfx.age * 20) * 20 * scale;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Blazing Magma Ground Ring across hero squad
    const heroCx = toScreenX(96);
    const heroCy = toScreenY(134);
    const magR = (28 + t * 68) * scale;
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 5 * scale * fadeAlpha;
    ctx.beginPath();
    ctx.ellipse(heroCx, heroCy, magR, magR * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (vfx.element === 'Water') {
    // Water Calamity: Colossal Crashing Tsunami Tidal Wave across all heroes
    const crestX = ox + (leftEdgeX - ox) * sweepT;
    const waveGrad = ctx.createLinearGradient(crestX, toScreenY(42), ox, toScreenY(164));
    waveGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    waveGrad.addColorStop(0.32, 'rgba(56, 189, 248, 0.85)');
    waveGrad.addColorStop(0.78, 'rgba(2, 132, 199, 0.72)');
    waveGrad.addColorStop(1, 'rgba(12, 74, 110, 0.15)');
    ctx.fillStyle = waveGrad;
    ctx.beginPath();
    ctx.moveTo(ox + 20 * scale, toScreenY(164));
    ctx.lineTo(crestX - 24 * scale, toScreenY(164));
    ctx.quadraticCurveTo(crestX - 18 * scale, toScreenY(72), crestX + 26 * scale, toScreenY(52));
    ctx.quadraticCurveTo(crestX + 68 * scale, toScreenY(88), ox + 20 * scale, toScreenY(94));
    ctx.closePath();
    ctx.fill();

    // Foaming white tsunami crest arcs
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.2 * scale * fadeAlpha;
    ctx.beginPath();
    ctx.arc(crestX + 12 * scale, toScreenY(86), 34 * scale, Math.PI * 0.85, Math.PI * 1.65);
    ctx.stroke();
  } else if (vfx.element === 'Wind') {
    // Wind Calamity: Massive Twin Emerald Hurricane Vortexes + Multi-Hit Slashes
    const centers = [toScreenX(76), toScreenX(128)];
    for (let h = 0; h < centers.length; h++) {
      const hx = centers[h] + Math.sin(vfx.age * 11 + h * 2) * 14 * scale;
      for (let ring = 0; ring < 9; ring++) {
        const frac = ring / 8;
        const ry = toScreenY(158) - frac * 114 * scale;
        const rw = (12 + frac * 34) * scale;
        ctx.strokeStyle = ring % 2 === 0 ? '#10B981' : '#A7F3D0';
        ctx.lineWidth = (2.2 + frac * 2.2) * scale * fadeAlpha;
        ctx.beginPath();
        ctx.ellipse(hx, ry, rw, rw * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Multi-hit razor wind slashes across all heroes
    for (const tgt of targets) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6 * scale * fadeAlpha;
      ctx.beginPath();
      ctx.moveTo(tgt.x - 20 * scale, tgt.y - 16 * scale);
      ctx.lineTo(tgt.x + 22 * scale, tgt.y + 14 * scale);
      ctx.moveTo(tgt.x + 18 * scale, tgt.y - 16 * scale);
      ctx.lineTo(tgt.x - 18 * scale, tgt.y + 14 * scale);
      ctx.stroke();
    }
  } else if (vfx.element === 'Light') {
    // Light Calamity: Colossal Heaven-Piercing Golden Laser Beam sweeping full-screen left
    const beamEndX = ox + (leftEdgeX - ox) * sweepT;
    const beamH = 44 * scale * (1 + Math.sin(vfx.age * 45) * 0.12) * fadeAlpha;
    const beamGrad = ctx.createLinearGradient(0, oy - beamH, 0, oy + beamH);
    beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
    beamGrad.addColorStop(0.24, '#F59E0Bcc');
    beamGrad.addColorStop(0.5, '#FEF08A');
    beamGrad.addColorStop(0.76, '#F59E0Bcc');
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(beamEndX, oy - beamH, Math.max(0, ox - beamEndX), beamH * 2);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(beamEndX, oy - beamH * 0.28, Math.max(0, ox - beamEndX), beamH * 0.56);

    // Radiant solar halo at Archangel spear tip
    const flare = ctx.createRadialGradient(ox, oy, 2, ox, oy, 48 * scale);
    flare.addColorStop(0, '#FFFFFF');
    flare.addColorStop(0.45, '#FACC15');
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(ox, oy, 48 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Dark Calamity: Expanding Black-Hole Singularity + Erupting Shadow Spikes beneath all allies
    const bhX = toScreenX(118);
    const bhY = toScreenY(96);
    const bhR = (22 + Math.sin(t * Math.PI) * 44) * scale;

    const haloGrad = ctx.createRadialGradient(bhX, bhY, bhR * 0.25, bhX, bhY, bhR * 1.75);
    haloGrad.addColorStop(0, '#FFFFFF');
    haloGrad.addColorStop(0.28, '#C084FC');
    haloGrad.addColorStop(0.62, '#6D28D9cc');
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(bhX, bhY, bhR * 1.75, 0, Math.PI * 2);
    ctx.fill();

    // Dark singularity event horizon core
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fadeAlpha * 0.92;
    ctx.fillStyle = '#070210';
    ctx.beginPath();
    ctx.arc(bhX, bhY, bhR * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 3 * scale;
    ctx.stroke();
    ctx.restore();

    // Erupting violet-black shadow spikes piercing upward beneath every hero
    for (const tgt of targets) {
      const spikeH = 54 * scale * sweepT;
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.moveTo(tgt.x - 10 * scale, tgt.y + 18 * scale);
      ctx.lineTo(tgt.x, tgt.y + 18 * scale - spikeH);
      ctx.lineTo(tgt.x + 10 * scale, tgt.y + 18 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();
    }
  }

  ctx.restore();
}

// ==================== VISIBLY FLYING LOOT ORBS & TREASURE CHESTS ON BOSS DEFEAT ====================
function drawLootOrbs(
  ctx: CanvasRenderingContext2D,
  orbs: LootOrb[],
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  scale: number
) {
  for (const orb of orbs) {
    const t = Math.min(1, orb.age / Math.max(0.1, orb.maxLife));
    const alpha = t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
    const sx = toScreenX(orb.x);
    const sy = toScreenY(orb.y);
    const r = orb.size * scale;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = orb.color;
    ctx.shadowBlur = 10 * scale;

    if (orb.kind === 'chest') {
      // Pixel-art Golden Boss Treasure Chest
      const cw = r * 2.4;
      const ch = r * 1.8;
      ctx.fillStyle = '#92400E';
      ctx.fillRect(sx - cw / 2, sy - ch / 2, cw, ch);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sx - cw / 2, sy - ch / 2, cw, ch * 0.28);
      ctx.fillRect(sx - cw * 0.14, sy - ch * 0.12, cw * 0.28, ch * 0.34);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(1.5, scale * 0.8);
      ctx.strokeRect(sx - cw / 2, sy - ch / 2, cw, ch);
    } else if (orb.kind === 'gem' || orb.kind === 'stone') {
      // Glowing faceted Elemental Stone / Gem diamond
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 1.3);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx, sy + r * 1.3);
      ctx.lineTo(sx - r, sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx - r * 0.25, sy - r * 0.55, r * 0.5, r * 0.5);
    } else {
      // Glowing Gold / Trait / Star Loot Orb
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx - r * 0.28, sy - r * 0.28, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export const BattlefieldCanvas: React.FC<BattlefieldCanvasProps> = ({ worldRef }) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixelVfxBufferRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const off = document.createElement('canvas');
    off.width = WORLD_W;
    off.height = WORLD_H;
    pixelVfxBufferRef.current = off;

    let rafId = 0;

    const renderFrame = () => {
      const displayCanvas = displayCanvasRef.current;
      const vfxCanvas = pixelVfxBufferRef.current;
      const world = worldRef.current;

      if (displayCanvas && vfxCanvas && world) {
        const rect = displayCanvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));

        if (displayCanvas.width !== targetW || displayCanvas.height !== targetH) {
          displayCanvas.width = targetW;
          displayCanvas.height = targetH;
        }

        const vCtx = vfxCanvas.getContext('2d');
        const dCtx = displayCanvas.getContext('2d');

        if (vCtx && dCtx) {
          dCtx.clearRect(0, 0, targetW, targetH);
          dCtx.imageSmoothingEnabled = false;

          // Screen shake offset in integer logical pixels
          let shakeX = 0;
          let shakeY = 0;
          if (world.screenShakeTimer > 0) {
            const mag = world.screenShakeIntensity;
            shakeX = Math.round((Math.random() - 0.5) * 2 * mag);
            shakeY = Math.round((Math.random() - 0.5) * 2 * mag);
          }

          const scaleX = targetW / WORLD_W;
          const scaleY = targetH / WORLD_H;
          const scale = Math.min(scaleX, scaleY);
          const drawW = Math.round(WORLD_W * scale);
          const drawH = Math.round(WORLD_H * scale);
          const offsetX = Math.round((targetW - drawW) / 2);
          const offsetY = Math.round(targetH - drawH);

          const toScreenX = (wx: number) => offsetX + (wx + shakeX) * scale;
          const toScreenY = (wy: number) => offsetY + (wy + shakeY) * scale;

          // ==================== PASS 0: DRAMATIC UR ULTIMATE BATTLEFIELD DIM (rgba(5,5,18,0.58)) ====================
          if (world.ultDimTimer > 0) {
            const elapsed = world.ultDimDuration - world.ultDimTimer;
            const fadeIn = Math.min(1, elapsed / 0.1);
            const fadeOut = Math.min(1, world.ultDimTimer / 0.24);
            const dimAlpha = 0.58 * fadeIn * fadeOut;
            dCtx.fillStyle = `rgba(5, 5, 18, ${dimAlpha.toFixed(3)})`;
            dCtx.fillRect(0, 0, targetW, targetH);
          }

          // Sort units by Y for authentic 2.5D depth (active Ultimate casters & dashing units on top)
          const sortedUnits = [...world.heroes, ...world.enemies].sort((a, b) => {
            const aUlt = a.isUltimateStrike && a.state !== 'IDLE' ? 2 : 0;
            const bUlt = b.isUltimateStrike && b.state !== 'IDLE' ? 2 : 0;
            if (aUlt !== bUlt) return aUlt - bUlt;
            const aActive =
              a.state === 'DASH_IN' || a.state === 'STRIKE' || a.state === 'FOLLOW_THROUGH' || a.state === 'DASH_BACK'
                ? 1
                : 0;
            const bActive =
              b.state === 'DASH_IN' || b.state === 'STRIKE' || b.state === 'FOLLOW_THROUGH' || b.state === 'DASH_BACK'
                ? 1
                : 0;
            if (aActive !== bActive) return aActive - bActive;
            return a.y - b.y;
          });

          // ==================== PASS 1A: SPINNING ELEMENTAL MAGIC CIRCLE (ULTIMATE WINDUP) ====================
          for (const unit of sortedUnits) {
            if (unit.hp > 0 && unit.state === 'WINDUP' && unit.isUltimateStrike) {
              const progress = 1 - Math.max(0, unit.stateTimer / Math.max(0.05, unit.stateDuration));
              const sx = toScreenX(unit.x);
              const footY = toScreenY(unit.y + unit.spriteDrawSize * 0.42);
              const elemColor = ELEMENT_INFO[unit.element].colorHex;
              drawSpinningMagicCircle(
                dCtx,
                sx,
                footY,
                (unit.isElementalRaidBoss ? 52 : 34) * scale,
                unit.idlePhase * 6.5,
                elemColor,
                progress
              );
            }
          }

          // ==================== PASS 1B: FADING / GLOWING COL 4 DASH AFTERIMAGES ====================
          for (const ghost of world.afterimages) {
            const t = Math.min(1, ghost.age / Math.max(0.01, ghost.maxLife));
            const alpha = (1 - t) * (ghost.isUltimate ? 0.68 : 0.45);
            const gx = toScreenX(ghost.x);
            const gy = toScreenY(ghost.y);
            const ghostH = ghost.drawSize * (ghost.isUltimate ? 1.1 : 1) * scale;

            dCtx.save();
            dCtx.globalAlpha = alpha;
            if (ghost.isUltimate) {
              dCtx.shadowColor = ghost.color;
              dCtx.shadowBlur = 14;
            }
            if (ghost.bossElement) {
              bossSpriteSheetManager.drawBossFrame(
                dCtx,
                ghost.bossElement,
                ghost.col,
                gx,
                gy,
                ghostH,
                ghost.facing
              );
            } else {
              spriteSheetManager.drawFrame(
                dCtx,
                ghost.spriteRow,
                ghost.col,
                gx,
                gy,
                ghostH,
                ghost.facing,
                {
                  animTimeSec: ghost.age * 3,
                  isUltimate: ghost.isUltimate,
                }
              );
            }
            dCtx.restore();
          }

          // ==================== PASS 1C: HIGH-DETAIL 15x5 HEROES & 1x5 ELEMENTAL RAID BOSSES ====================
          for (const unit of sortedUnits) {
            const isDead = unit.hp <= 0;
            if (isDead && unit.isEnemy) continue;

            // Desynchronized idle breathing (slow ominous breath on Raid Bosses) + victory hop
            const breathRate = unit.isElementalRaidBoss ? 2.4 : 3.8;
            const breathScaleY =
              unit.state === 'IDLE' && !isDead
                ? 1 + Math.sin(unit.idlePhase * breathRate) * (unit.isElementalRaidBoss ? 0.036 : 0.032)
                : 1;
            const victoryHop =
              unit.state === 'VICTORY'
                ? -Math.abs(Math.sin(unit.idlePhase * 8.5)) * 4
                : 0;

            // Scale UR casting hero up by 1.25x during True Ultimate STRIKE (ease back in FOLLOW_THROUGH)
            let ultScale = 1;
            if (unit.isUltimateStrike && unit.state === 'STRIKE') {
              ultScale = unit.isElementalRaidBoss ? 1.14 : 1.25;
            } else if (unit.isUltimateStrike && unit.state === 'FOLLOW_THROUGH') {
              const ftFrac = Math.max(0, unit.stateTimer / Math.max(0.05, unit.stateDuration));
              ultScale = 1 + (unit.isElementalRaidBoss ? 0.14 : 0.25) * ftFrac;
            } else if (unit.isUltimateStrike && unit.state === 'WINDUP') {
              const wpFrac = 1 - Math.max(0, unit.stateTimer / Math.max(0.05, unit.stateDuration));
              ultScale = 1 + (unit.isElementalRaidBoss ? 0.08 : 0.12) * wpFrac;
            }

            const visualX = unit.x + unit.hitJitterX + unit.rangedRecoilX;
            const sx = toScreenX(visualX);
            const sy = toScreenY(unit.y + victoryHop);
            const footY = toScreenY(
              unit.y + unit.spriteDrawSize * (unit.isElementalRaidBoss ? 0.44 : 0.42)
            );
            const unitPixelH = unit.spriteDrawSize * scale * ultScale;
            const elemColor = ELEMENT_INFO[unit.element].colorHex;

            // Grounded shadow / menacing boss aura / Enrage Tier glow ring
            dCtx.save();
            const shadowRx = (unit.isElementalRaidBoss ? 52 : unit.isBoss ? 24 : 15) * scale * ultScale;
            const shadowRy = (unit.isElementalRaidBoss ? 11.5 : unit.isBoss ? 5.5 : 3.8) * scale * ultScale;
            dCtx.beginPath();
            dCtx.ellipse(sx, footY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
            dCtx.fillStyle = unit.isElementalRaidBoss
              ? `${elemColor}4c`
              : unit.isBoss
                ? 'rgba(244, 63, 94, 0.34)'
                : unit.isEnemy
                  ? 'rgba(139, 28, 72, 0.30)'
                  : 'rgba(15, 23, 42, 0.55)';
            dCtx.fill();

            if (
              unit.isBoss ||
              (unit.isUltimateStrike && (unit.state === 'STRIKE' || unit.state === 'FOLLOW_THROUGH'))
            ) {
              const enrageBoost = unit.isElementalRaidBoss ? unit.bossEnrageTier * 0.9 : 0;
              dCtx.lineWidth = Math.max(1.5, (scale * 0.85 + enrageBoost) * 1.15);
              dCtx.strokeStyle = unit.isElementalRaidBoss
                ? unit.bossEnrageTier >= 1
                  ? '#F43F5E'
                  : elemColor
                : unit.isBoss
                  ? '#FB7185'
                  : elemColor;
              dCtx.stroke();
            }

            if (isDead) {
              dCtx.globalAlpha = 0.28;
            }

            if (unit.isElementalRaidBoss) {
              dCtx.shadowColor = unit.bossEnrageTier >= 1 ? '#F43F5E' : elemColor;
              dCtx.shadowBlur = 18 + Math.min(20, unit.bossEnrageTier * 5);
            } else if (unit.isUltimateStrike && unit.state !== 'IDLE') {
              dCtx.shadowColor = elemColor;
              dCtx.shadowBlur = 14;
            }

            // Persistent unclipped world-space Divine Crimson-Gold Aura for Goku (God)
            if (!isDead && !unit.isEnemy && unit.heroId === 'GokuGod') {
              const t = unit.idlePhase;
              const auraR = (22 + Math.sin(t * 7.5) * 3.5) * scale * ultScale;
              dCtx.save();
              const godGlow = dCtx.createRadialGradient(
                sx,
                sy - 2 * scale,
                2 * scale,
                sx,
                sy - 2 * scale,
                auraR
              );
              godGlow.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
              godGlow.addColorStop(0.45, 'rgba(239, 68, 68, 0.26)');
              godGlow.addColorStop(0.85, 'rgba(185, 28, 28, 0.08)');
              godGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
              dCtx.fillStyle = godGlow;
              dCtx.beginPath();
              dCtx.arc(sx, sy - 2 * scale, auraR, 0, Math.PI * 2);
              dCtx.fill();

              // Subtle divine crimson-gold ground ring at feet
              dCtx.strokeStyle = `rgba(248, 113, 113, ${(0.42 + Math.sin(t * 6) * 0.14).toFixed(3)})`;
              dCtx.lineWidth = Math.max(1.2, 1.5 * scale);
              dCtx.beginPath();
              dCtx.ellipse(sx, footY, (18 + Math.sin(t * 5) * 2) * scale, 4.5 * scale, 0, 0, Math.PI * 2);
              dCtx.stroke();

              // 6 rising world-space fiery crimson-gold ki embers around Goku (never clipped by sprite bounds!)
              for (let p = 0; p < 6; p++) {
                const cycle = (t * 0.95 + p * 0.167) % 1;
                const px = sx + Math.sin(t * 4.2 + p * 1.9) * 14 * scale;
                const py = footY - cycle * 34 * scale;
                const alpha = Math.sin(cycle * Math.PI) * 0.85;
                dCtx.fillStyle =
                  p % 2 === 0
                    ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
                    : `rgba(239, 68, 68, ${alpha.toFixed(3)})`;
                const pSize = Math.max(1.5, (2.2 - cycle * 0.8) * scale);
                dCtx.fillRect(Math.round(px), Math.round(py), pSize, pSize);
              }
              dCtx.restore();
            }

            // Dark-Cosmic Flame Aura & Roar Shockwaves behind the 2.4x Global World Boss Colossus
            if (!isDead && unit.isWorldBoss) {
              const t = unit.idlePhase;
              const auraR = (54 + Math.sin(t * 4.5) * 6) * scale * ultScale;
              const centerY = footY - unitPixelH * 0.48;
              dCtx.save();
              // Deep obsidian-violet cosmic eclipse halo
              const cosmicGlow = dCtx.createRadialGradient(
                sx,
                centerY,
                8 * scale,
                sx,
                centerY,
                auraR
              );
              cosmicGlow.addColorStop(0, 'rgba(244, 63, 94, 0.36)');
              cosmicGlow.addColorStop(0.42, 'rgba(147, 51, 234, 0.32)');
              cosmicGlow.addColorStop(0.78, 'rgba(30, 10, 45, 0.24)');
              cosmicGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
              dCtx.fillStyle = cosmicGlow;
              dCtx.beginPath();
              dCtx.arc(sx, centerY, auraR, 0, Math.PI * 2);
              dCtx.fill();

              // Swirling cosmic rune ring at feet
              dCtx.strokeStyle = `rgba(217, 70, 239, ${(0.55 + Math.sin(t * 5) * 0.2).toFixed(3)})`;
              dCtx.lineWidth = Math.max(2, 2.4 * scale);
              dCtx.beginPath();
              dCtx.ellipse(
                sx,
                footY,
                (56 + Math.sin(t * 3.5) * 4) * scale,
                12 * scale,
                0,
                0,
                Math.PI * 2
              );
              dCtx.stroke();

              // Roar Shockwave rings when casting Skill 2 / Calamity Roar
              if (unit.state === 'STRIKE' || unit.state === 'WINDUP') {
                const roarProg =
                  unit.stateDuration > 0
                    ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration))
                    : 0.5;
                const waveR = (28 + roarProg * 78) * scale;
                dCtx.strokeStyle =
                  unit.isUltimateStrike
                    ? `rgba(244, 63, 94, ${(1 - roarProg * 0.85).toFixed(3)})`
                    : `rgba(192, 38, 211, ${(0.85 - roarProg * 0.7).toFixed(3)})`;
                dCtx.lineWidth = Math.max(2, (5 - roarProg * 3) * scale);
                dCtx.beginPath();
                dCtx.arc(sx, centerY, waveR, 0, Math.PI * 2);
                dCtx.stroke();
              }

              // 14 rising dark-cosmic magenta/crimson/gold flame embers
              for (let p = 0; p < 14; p++) {
                const cycle = (t * 0.85 + p * 0.071) % 1;
                const px = sx + Math.sin(t * 3.1 + p * 1.4) * 42 * scale;
                const py = footY - cycle * unitPixelH * 1.05;
                const alpha = Math.sin(cycle * Math.PI) * 0.9;
                dCtx.fillStyle =
                  p % 3 === 0
                    ? `rgba(244, 63, 94, ${alpha.toFixed(3)})`
                    : p % 3 === 1
                      ? `rgba(192, 38, 211, ${alpha.toFixed(3)})`
                      : `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
                const pSize = Math.max(2, (3.6 - cycle * 1.6) * scale);
                dCtx.fillRect(Math.round(px), Math.round(py), pSize, pSize);
              }
              dCtx.restore();
            }

            // Anchor idle breathing scaleY cleanly at feet so unit stays grounded
            if (breathScaleY !== 1) {
              dCtx.translate(sx, footY);
              dCtx.scale(1, breathScaleY);
              dCtx.translate(-sx, -footY);
            }

            // STRICT state-driven column slicing (Col 0..4 derived solely from unit.state!)
            const col = resolveUnitSpriteCol(unit);
            const drawY = unit.isElementalRaidBoss
              ? footY - unitPixelH * 0.48
              : sy - (ultScale - 1) * unit.spriteDrawSize * 0.32 * scale;

            if (unit.isWorldBoss && worldBossColossusImg && worldBossColossusImg.complete && worldBossColossusImg.naturalWidth > 0) {
              dCtx.save();
              dCtx.imageSmoothingEnabled = false;
              const cols = 4;
              const rows = 4;
              const cellW = worldBossColossusImg.naturalWidth / cols;
              const cellH = worldBossColossusImg.naturalHeight / rows;

              // State-driven 4x4 row selection (Row 0 = Idle, Row 1 = Claw Smash, Row 2 = Cosmic Roar/Ult, Row 3 = Hit-Recoil) at 14-18 FPS
              const isCastingUlt =
                unit.isUltimateStrike ||
                ((unit.state === 'WINDUP' || unit.state === 'STRIKE') && unit.castKind === 'ULTIMATE');
              const isClawAttack =
                unit.state === 'STRIKE' ||
                unit.state === 'DASH_IN' ||
                unit.state === 'FOLLOW_THROUGH' ||
                (unit.state === 'WINDUP' && unit.castKind !== 'ULTIMATE');
              const isHitRecoil = unit.hitJitterTimer > 0 && !isCastingUlt && !isClawAttack;

              let rowIdx = 0;
              let frameCol = 0;
              if (isCastingUlt) {
                rowIdx = 2; // Cosmic Roar / Ultimate Charge (frames 8..11)
                const animProg =
                  unit.stateDuration > 0
                    ? Math.max(0, Math.min(0.999, 1 - unit.stateTimer / unit.stateDuration))
                    : 0;
                frameCol =
                  unit.state === 'WINDUP'
                    ? Math.min(3, Math.floor(animProg * 4))
                    : Math.floor(unit.idlePhase * 16) % 4;
              } else if (isClawAttack) {
                rowIdx = 1; // Claw Smash (frames 4..7) at 17 FPS
                const animProg =
                  unit.stateDuration > 0
                    ? Math.max(0, Math.min(0.999, 1 - unit.stateTimer / unit.stateDuration))
                    : 0;
                frameCol =
                  unit.state === 'STRIKE'
                    ? Math.min(3, Math.floor(animProg * 4))
                    : Math.floor(unit.idlePhase * 17) % 4;
              } else if (isHitRecoil) {
                rowIdx = 3; // Hit-Recoil (frames 12..15) at 16 FPS
                frameCol = Math.floor(unit.idlePhase * 16) % 4;
              } else {
                rowIdx = 0; // Idle (frames 0..3) at 14 FPS
                frameCol = Math.floor(unit.idlePhase * 14) % 4;
              }

              const hoverY = Math.sin(unit.idlePhase * 2.6) * 2.4 * scale;
              const strikeLungeX =
                isClawAttack && unit.state === 'STRIKE'
                  ? -10 * scale
                  : isCastingUlt
                    ? -4 * scale
                    : unit.state === 'WINDUP'
                      ? 4 * scale
                      : 0;
              const drawSize = unitPixelH * 1.15;
              const dx = Math.round(sx + strikeLungeX - drawSize * 0.5);
              const dy = Math.round(drawY + hoverY - drawSize * 0.5);
              const srcImg =
                unit.hitFlashTimer > 0 && worldBossColossusWhiteCanvas
                  ? worldBossColossusWhiteCanvas
                  : worldBossColossusImg;

              dCtx.drawImage(
                srcImg,
                frameCol * cellW,
                rowIdx * cellH,
                cellW,
                cellH,
                dx,
                dy,
                Math.round(drawSize),
                Math.round(drawSize)
              );
              dCtx.restore();
            } else if (unit.isElementalRaidBoss && unit.bossElement) {
              const drawn = bossSpriteSheetManager.drawBossFrame(
                dCtx,
                unit.bossElement,
                col,
                sx,
                drawY,
                unitPixelH,
                'left',
                { whiteFlash: unit.hitFlashTimer > 0, maxWidth: unitPixelH * 1.38 }
              );
              if (!drawn) {
                spriteSheetManager.drawFrame(dCtx, unit.spriteRow, col, sx, drawY, unitPixelH, 'left', {
                  whiteFlash: unit.hitFlashTimer > 0,
                  enemyShadowTint: true,
                });
              }
            } else {
              const animProgress =
                unit.stateDuration > 0
                  ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration))
                  : 0;
              spriteSheetManager.drawFrame(
                dCtx,
                unit.spriteRow,
                col,
                sx,
                drawY,
                unitPixelH,
                unit.facing,
                {
                  whiteFlash: unit.hitFlashTimer > 0, // Crisp solid #FFFFFF flash on HIT
                  enemyShadowTint: unit.isEnemy,
                  animTimeSec: unit.idlePhase,
                  animProgress,
                  isUltimate: unit.isUltimateStrike || unit.castKind === 'SKILL',
                  isDead,
                }
              );
            }
            dCtx.restore();

            // Luminous Golden Light Shield Dome around boss when shieldHp > 0
            if (!isDead && unit.shieldHp > 0) {
              dCtx.save();
              const domeR = unit.spriteDrawSize * (unit.isElementalRaidBoss ? 0.48 : 0.56) * scale;
              dCtx.strokeStyle = '#FACC15';
              dCtx.lineWidth = Math.max(2, 2.4 * scale);
              dCtx.fillStyle = 'rgba(250, 204, 21, 0.14)';
              dCtx.shadowColor = '#FACC15';
              dCtx.shadowBlur = 14;
              dCtx.beginPath();
              dCtx.arc(sx, sy, domeR, 0, Math.PI * 2);
              dCtx.fill();
              dCtx.stroke();
              dCtx.restore();
            }
          }

          // ==================== PASS 2A: MASSIVE LAYERED FULL-WIDTH AoE ULTIMATE & BOSS VFX ====================
          for (const ult of world.massiveUlts) {
            drawMassiveUltimateVfx(dCtx, ult, toScreenX, toScreenY, scale, targetW);
          }
          for (const bVfx of world.bossSkillVfx) {
            drawBossSkillVfx(dCtx, bVfx, toScreenX, toScreenY, scale);
          }
          if (world.lootOrbs.length > 0) {
            drawLootOrbs(dCtx, world.lootOrbs, toScreenX, toScreenY, scale);
          }

          // Brief dramatic white impact flash on Ultimate release
          if (world.ultWhiteFlashTimer > 0) {
            const flashAlpha = Math.min(0.42, (world.ultWhiteFlashTimer / 0.11) * 0.42);
            dCtx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
            dCtx.fillRect(0, 0, targetW, targetH);
          }

          // ==================== PASS 2B: CRISP PIXEL-ART COMBAT VFX BUFFER (360x180) ====================
          vCtx.imageSmoothingEnabled = false;
          vCtx.clearRect(0, 0, WORLD_W, WORLD_H);
          vCtx.save();
          vCtx.translate(shakeX, shakeY);

          for (const unit of sortedUnits) {
            if (unit.hp > 0 && unit.state === 'WINDUP') {
              drawWindupChargeRing(vCtx, unit);
            }
          }
          for (const proj of world.projectiles) {
            drawPixelProjectile(vCtx, proj);
          }
          for (const slash of world.slashes) {
            drawSlashArc(vCtx, slash);
          }
          for (const impact of world.impacts) {
            drawImpactBurst(vCtx, impact);
          }
          // Dissipating FOLLOW_THROUGH smoke/sparks & WINDUP rising aura sparks
          for (const pt of world.smokeSparks) {
            const t = pt.age / Math.max(0.01, pt.maxLife);
            vCtx.save();
            vCtx.globalAlpha = Math.max(0, (1 - t) * (pt.isSmoke ? 0.55 : 0.92));
            vCtx.fillStyle = pt.color;
            vCtx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
            vCtx.restore();
          }
          vCtx.restore();

          // Blit crisp pixel VFX buffer over the sprites
          dCtx.imageSmoothingEnabled = false;
          dCtx.drawImage(vfxCanvas, 0, 0, WORLD_W, WORLD_H, offsetX, offsetY, drawW, drawH);

          // ==================== PASS 3: RAZOR-SHARP THAI NAMES, HP BARS & DAMAGE POPUPS ====================
          dCtx.textAlign = 'center';
          dCtx.textBaseline = 'bottom';

          for (const unit of sortedUnits) {
            if (unit.hp <= 0 && unit.isEnemy) continue;
            // Raid Boss uses the dedicated Top-Center Boss HP & Rage Gauge HUD (keep arena clean!)
            if (unit.isElementalRaidBoss) continue;

            const sx = toScreenX(unit.x + unit.hitJitterX + unit.rangedRecoilX);
            const topY = toScreenY(unit.y - unit.spriteDrawSize * 0.54);
            const barW = Math.round((unit.isBoss ? 52 : 28) * scale);
            const barH = Math.max(4, Math.round((unit.isBoss ? 3.5 : 2.3) * scale));
            const hpPct = Math.max(0, Math.min(1, unit.hp / Math.max(1, unit.maxHP)));

            const bx = Math.round(sx - barW / 2);
            const by = Math.round(topY - barH - 2 * dpr);
            dCtx.fillStyle = '#090C14';
            dCtx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
            dCtx.fillStyle = unit.isEnemy
              ? unit.isBoss
                ? '#F43F5E'
                : '#EF4444'
              : '#22C55E';
            dCtx.fillRect(bx, by, Math.round(barW * hpPct), barH);

            // Wind Barrier / Celestial Shield overlay on HP bar
            if (unit.shieldHp > 0) {
              const shieldPct = Math.max(0.05, Math.min(1, unit.shieldHp / Math.max(1, unit.maxHP)));
              const shieldW = Math.round(barW * shieldPct);
              dCtx.fillStyle = '#5EEAD4';
              dCtx.fillRect(bx + barW - shieldW, by, shieldW, barH);
            }

            const fontSize = Math.max(10, Math.round((unit.isBoss ? 5.0 : 4.0) * scale));
            dCtx.font = `700 ${fontSize}px "Chakra Petch", "IBM Plex Sans Thai", sans-serif`;
            const labelText = unit.nameThai;
            const textY = by - 3 * dpr;

            // Draw crisp pixel-art element icon beside every unit's nameplate (no plain Thai text prefix!)
            const elemImg = ELEMENT_ICON_IMAGES[unit.element];
            const iconSize = Math.max(11, Math.round(fontSize * 1.15));
            const iconGap = Math.max(2, Math.round(2.5 * dpr));
            const textWidth = dCtx.measureText(labelText).width;
            const hasIcon = Boolean(elemImg && elemImg.complete && elemImg.naturalWidth > 0);
            const totalW = hasIcon ? iconSize + iconGap + textWidth : textWidth;
            const startX = sx - totalW / 2;

            if (hasIcon && elemImg) {
              dCtx.save();
              dCtx.imageSmoothingEnabled = false;
              dCtx.drawImage(
                elemImg,
                Math.round(startX),
                Math.round(textY - iconSize + 1),
                iconSize,
                iconSize
              );
              dCtx.restore();
            }

            const textCenterX = hasIcon ? startX + iconSize + iconGap + textWidth / 2 : sx;
            dCtx.lineWidth = Math.max(2, Math.round(2 * dpr));
            dCtx.strokeStyle = 'rgba(8, 11, 20, 0.92)';
            dCtx.strokeText(labelText, textCenterX, textY);
            dCtx.fillStyle = unit.isBoss ? '#FCD34D' : unit.isEnemy ? '#E2E8F0' : '#F8FAFC';
            dCtx.fillText(labelText, textCenterX, textY);

            // Glowing golden stars (★) above Hero battle nameplate
            const heroStars = !unit.isEnemy ? Math.min(5, Math.max(0, unit.stars ?? 0)) : 0;
            let nextOverheadY = textY - fontSize - 1;
            if (heroStars > 0) {
              const starFontSize = Math.max(9, Math.round(3.6 * scale));
              const starsStr = '★'.repeat(heroStars);
              dCtx.save();
              dCtx.font = `800 ${starFontSize}px "Chakra Petch", sans-serif`;
              dCtx.lineWidth = Math.max(2, Math.round(1.8 * dpr));
              dCtx.strokeStyle = 'rgba(15, 10, 4, 0.95)';
              dCtx.strokeText(starsStr, sx, nextOverheadY);
              dCtx.shadowColor = 'rgba(251, 191, 36, 0.95)';
              dCtx.shadowBlur = Math.max(4, Math.round(4 * dpr));
              dCtx.fillStyle = '#FBBF24';
              dCtx.fillText(starsStr, sx, nextOverheadY);
              dCtx.restore();
              nextOverheadY -= starFontSize + 1;
            }

            // Compact active status-effect & buff tags above units
            const statusTags: string[] = [];
            if (unit.stunTimer > 0) statusTags.push('สตั๊น');
            if (unit.atkBuffTimer > 0) statusTags.push('กีอัส↑');
            if ((unit.aspdStacks ?? 0) > 0) statusTags.push(`วายุ×${unit.aspdStacks}`);
            if (!unit.isEnemy && unit.shieldHp > 0) statusTags.push('โล่วายุ');
            if (unit.burnTimer > 0) statusTags.push('เผา');
            if (unit.slowTimer > 0) statusTags.push('ช้า');
            if (unit.blindTimer > 0) statusTags.push('บอด');
            if (unit.silenceTimer > 0) statusTags.push('ใบ้');
            if (unit.defBreakTimer > 0) statusTags.push('แตก');
            if (unit.antiHealTimer > 0) statusTags.push('ตัดฮีล');
            if (statusTags.length > 0) {
              const tagSize = Math.max(8, Math.round(3.4 * scale));
              dCtx.font = `800 ${tagSize}px "Chakra Petch", "IBM Plex Sans Thai", sans-serif`;
              const tagStr = statusTags.join('·');
              dCtx.strokeText(tagStr, sx, nextOverheadY);
              dCtx.fillStyle =
                !unit.isEnemy && unit.stunTimer <= 0 && unit.defBreakTimer <= 0
                  ? (unit.shieldHp > 0 || (unit.aspdStacks ?? 0) > 0 ? '#5EEAD4' : '#FDE047')
                  : '#FB7185';
              dCtx.fillText(tagStr, sx, nextOverheadY);
            }
          }

          // Floating Damage Numbers + "สกิล!" Tag for < UR Active Skills (spawned STRICTLY on real impact frame!)
          for (const pop of world.popups) {
            const t = pop.age / pop.maxLife;
            const rise = t * 24 * scale;
            const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
            const sx = toScreenX(pop.x);
            const sy = toScreenY(pop.y) - rise;

            dCtx.save();
            dCtx.globalAlpha = alpha;
            const dmgFontSize = Math.max(
              12,
              Math.round((pop.isCrit ? 7.6 : 5.6) * scale)
            );

            if (pop.skillLabel) {
              const skillSize = Math.max(9, Math.round(4.4 * scale));
              dCtx.font = `800 ${skillSize}px "Chakra Petch", "IBM Plex Sans Thai", sans-serif`;
              dCtx.lineWidth = Math.max(2, Math.round(2 * dpr));
              dCtx.strokeStyle = '#090C14';
              dCtx.strokeText(pop.skillLabel, sx, sy - dmgFontSize - 1);
              dCtx.fillStyle = '#38BDF8';
              dCtx.fillText(pop.skillLabel, sx, sy - dmgFontSize - 1);
            }

            dCtx.font = `800 ${dmgFontSize}px "Silkscreen", "Chakra Petch", monospace`;
            const mainText = pop.isHeal
              ? `+${pop.damage}`
              : pop.isCrit
                ? `คริ! -${pop.damage}`
                : `-${pop.damage}`;

            dCtx.lineWidth = Math.max(2.5, Math.round(2.5 * dpr));
            dCtx.strokeStyle = '#090C14';
            dCtx.strokeText(mainText, sx, sy);
            dCtx.fillStyle = pop.isHeal
              ? '#4ADE80'
              : pop.isCrit
                ? '#FDE047'
                : '#FFFFFF';
            dCtx.fillText(mainText, sx, sy);

            if (pop.elementNote) {
              const isAdvantage = pop.elementNote.includes('แพ้ทาง');
              const isResist = pop.elementNote.includes('ต้านทาน');
              const noteSize = Math.max(9, Math.round((isAdvantage ? 4.8 : 4.0) * scale));
              dCtx.font = `${isAdvantage ? 800 : 700} ${noteSize}px "Chakra Petch", "IBM Plex Sans Thai", sans-serif`;
              dCtx.lineWidth = Math.max(2.2, Math.round(2.2 * dpr));
              dCtx.strokeStyle = '#090C14';
              if (isAdvantage) {
                dCtx.shadowColor = 'rgba(249, 115, 22, 0.85)';
                dCtx.shadowBlur = Math.max(4, Math.round(4 * dpr));
              }
              dCtx.strokeText(pop.elementNote, sx, sy + noteSize + 2);
              dCtx.fillStyle = isAdvantage
                ? '#FB923C'
                : isResist
                  ? '#94A3B8'
                  : '#E9D5FF';
              dCtx.fillText(pop.elementNote, sx, sy + noteSize + 2);
              dCtx.shadowBlur = 0;
            }
            dCtx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef]);

  return (
    <canvas
      ref={displayCanvasRef}
      className="pixelated pointer-events-none absolute inset-0 z-20 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
