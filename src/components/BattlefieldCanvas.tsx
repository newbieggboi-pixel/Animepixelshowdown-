import React, { useEffect, useRef } from 'react';
import {
  Application,
  ColorMatrixFilter,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
  TextureStyle,
  TilingSprite,
} from 'pixi.js';
import {
  ELEMENT_ICON_URLS,
  ELEMENT_INFO,
  type ElementType,
  type UltimateVfxType,
} from '../game/data';
import {
  SPRITE_COL,
  VFX_SHEET_URLS,
} from '../game/spriteSheet';
import {
  getCachedPixiTexture,
  getElementalBossFrameTexture,
  getHeroFrameTexture,
  getVfxFrameTexture,
  getWorldBossFrameTexture,
} from '../game/pixiAssets';
import {
  WORLD_W,
  WORLD_H,
  resolveUnitSpriteCol,
  type CombatWorldState,
  type CombatUnit,
  type MassiveUltimateVfx,
  type BossSkillVfx,
  type FloatingDamagePopup,
} from '../game/combatEngine';
import {
  STATUS_EFFECT_META,
  StatusEffectManager,
  type StatusEffectType,
} from '../game/rpg';

// Use smooth LINEAR filtering across WebGL hero & backdrop textures for crisp edges
TextureStyle.defaultOptions.scaleMode = 'linear';

interface BattlefieldCanvasProps {
  worldRef: React.MutableRefObject<CombatWorldState>;
  stageBgUrl?: string;
  stageIsBright?: boolean;
  battleSpeed?: number;
}

const MAX_STATUS_BADGES = 6;

type CanvasStatusKey = StatusEffectType | 'SPD_DOWN';

const STATUS_ICON_TEX_CACHE: Partial<Record<CanvasStatusKey, Texture>> = {};

function getStatusIconTexture(type: CanvasStatusKey): Texture {
  const existing = STATUS_ICON_TEX_CACHE[type];
  if (existing) return existing;

  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(2, 2); // Draw on a 16x16 logical grid for crispness
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (type) {
      case 'ATK_UP': {
        // Sword + Green Up Arrow
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(3, 13);
        ctx.lineTo(12.2, 3.8);
        ctx.moveTo(4.2, 9.5);
        ctx.lineTo(6.6, 11.9);
        ctx.stroke();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(6.2, 9.8);
        ctx.lineTo(12.4, 3.6);
        ctx.stroke();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(12.4, 13.2);
        ctx.lineTo(12.4, 8.1);
        ctx.moveTo(10.3, 10.2);
        ctx.lineTo(12.4, 8.1);
        ctx.lineTo(14.5, 10.2);
        ctx.stroke();
        break;
      }
      case 'DEF_UP': {
        // Shield + Green Up Arrow
        ctx.fillStyle = 'rgba(14,165,233,0.38)';
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(3.2, 3.5);
        ctx.lineTo(7.3, 2.3);
        ctx.lineTo(11.4, 3.5);
        ctx.lineTo(11.4, 7.4);
        ctx.quadraticCurveTo(11.4, 11.1, 7.3, 13.1);
        ctx.quadraticCurveTo(3.2, 11.1, 3.2, 7.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12.8, 13);
        ctx.lineTo(12.8, 7.8);
        ctx.moveTo(11, 9.7);
        ctx.lineTo(12.8, 7.8);
        ctx.lineTo(14.6, 9.7);
        ctx.stroke();
        break;
      }
      case 'SPD_UP': {
        // Winged Boot + Up Arrow
        ctx.fillStyle = 'rgba(52,211,153,0.38)';
        ctx.strokeStyle = '#A7F3D0';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(3.5, 5.2);
        ctx.lineTo(6.6, 5.2);
        ctx.lineTo(6.6, 9);
        ctx.lineTo(11.2, 10.5);
        ctx.lineTo(11.2, 12.6);
        ctx.lineTo(3.5, 12.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12.6, 10.6);
        ctx.lineTo(12.6, 4.6);
        ctx.moveTo(10.7, 6.6);
        ctx.lineTo(12.6, 4.6);
        ctx.lineTo(14.5, 6.6);
        ctx.stroke();
        break;
      }
      case 'CRIT_UP': {
        // Crosshair + Up Arrow
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(6.8, 8, 3.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(6.8, 3);
        ctx.lineTo(6.8, 5.2);
        ctx.moveTo(6.8, 10.8);
        ctx.lineTo(6.8, 13);
        ctx.moveTo(1.8, 8);
        ctx.lineTo(4, 8);
        ctx.moveTo(9.6, 8);
        ctx.lineTo(11.8, 8);
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(6.8, 8, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12.8, 11.5);
        ctx.lineTo(12.8, 5.5);
        ctx.moveTo(11, 7.4);
        ctx.lineTo(12.8, 5.5);
        ctx.lineTo(14.6, 7.4);
        ctx.stroke();
        break;
      }
      case 'SHIELD': {
        // Glowing Barrier Bubble
        ctx.fillStyle = 'rgba(6,182,212,0.36)';
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(8, 8, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(165,243,252,0.78)';
        ctx.beginPath();
        ctx.moveTo(8, 5);
        ctx.lineTo(10.6, 6.2);
        ctx.lineTo(10.6, 8.6);
        ctx.quadraticCurveTo(10.6, 10.7, 8, 11.8);
        ctx.quadraticCurveTo(5.4, 10.7, 5.4, 8.6);
        ctx.lineTo(5.4, 6.2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'ATK_DOWN': {
        // Sword + Red Down Arrow
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(3.2, 12.6);
        ctx.lineTo(5.4, 10.4);
        ctx.moveTo(4.3, 9.3);
        ctx.lineTo(6.5, 11.5);
        ctx.stroke();
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(5.6, 10.2);
        ctx.lineTo(11.2, 4.6);
        ctx.stroke();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(12.5, 5.2);
        ctx.lineTo(12.5, 11.6);
        ctx.moveTo(10.5, 9.6);
        ctx.lineTo(12.5, 11.6);
        ctx.lineTo(14.5, 9.6);
        ctx.stroke();
        break;
      }
      case 'DEF_DOWN': {
        // Cracked Shield + Down Arrow
        ctx.fillStyle = 'rgba(244,63,94,0.32)';
        ctx.strokeStyle = '#FDA4AF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(3, 3.6);
        ctx.lineTo(7, 2.4);
        ctx.lineTo(11, 3.6);
        ctx.lineTo(11, 7.5);
        ctx.quadraticCurveTo(11, 11, 7, 13);
        ctx.quadraticCurveTo(3, 11, 3, 7.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFE4E6';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(7.6, 3.8);
        ctx.lineTo(6.1, 6.8);
        ctx.lineTo(8.1, 8.4);
        ctx.lineTo(6.3, 11.4);
        ctx.stroke();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12.8, 5.2);
        ctx.lineTo(12.8, 11.8);
        ctx.moveTo(10.9, 9.8);
        ctx.lineTo(12.8, 11.8);
        ctx.lineTo(14.7, 9.8);
        ctx.stroke();
        break;
      }
      case 'SPD_DOWN': {
        ctx.fillStyle = 'rgba(192,132,252,0.35)';
        ctx.strokeStyle = '#F0ABFC';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(3.2, 5.2);
        ctx.lineTo(6.4, 5.2);
        ctx.lineTo(6.4, 9);
        ctx.lineTo(11.2, 10.5);
        ctx.lineTo(11.2, 12.5);
        ctx.lineTo(3.2, 12.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12.6, 5);
        ctx.lineTo(12.6, 11.6);
        ctx.moveTo(10.6, 9.6);
        ctx.lineTo(12.6, 11.6);
        ctx.lineTo(14.6, 9.6);
        ctx.stroke();
        break;
      }
      case 'BURN': {
        // Fire Flame
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#FDBA74';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(8.3, 2.2);
        ctx.bezierCurveTo(9, 4.8, 12, 6.2, 12, 9.4);
        ctx.bezierCurveTo(12, 11.8, 10.2, 13.7, 8, 13.7);
        ctx.bezierCurveTo(5.6, 13.7, 4.1, 11.8, 4.1, 9.5);
        ctx.bezierCurveTo(4.1, 7.6, 5.2, 6.1, 6.3, 5.2);
        ctx.quadraticCurveTo(6.3, 6.7, 7.3, 7.3);
        ctx.quadraticCurveTo(6.8, 5.2, 8.3, 2.2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(8, 10.9, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'SHOCK': {
        // Electric Bolt
        ctx.fillStyle = '#A855F7';
        ctx.strokeStyle = '#E9D5FF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(9.6, 2);
        ctx.lineTo(4.1, 8.7);
        ctx.lineTo(7.8, 8.7);
        ctx.lineTo(6.4, 14);
        ctx.lineTo(12.1, 7.1);
        ctx.lineTo(8.4, 7.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(9.1, 3.8);
        ctx.lineTo(5.6, 8.2);
        ctx.lineTo(8.4, 8.2);
        ctx.lineTo(7.4, 11.8);
        ctx.lineTo(10.9, 7.6);
        ctx.lineTo(8.1, 7.6);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'STUN': {
        // Dizzy Orbit + Stars
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(8, 8.4, 5.2, 2.4, -0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(5.1, 5.9, 1.7, 0, Math.PI * 2);
        ctx.arc(11.2, 9.7, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(4.5, 5.3, 1.1, 1.1);
        ctx.fillRect(10.6, 9.1, 1.1, 1.1);
        break;
      }
      case 'DARK_VULNERABILITY': {
        // Void Mark Crystal + Down Arrow
        ctx.fillStyle = 'rgba(126,34,206,0.48)';
        ctx.strokeStyle = '#E9D5FF';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(7.1, 2.4);
        ctx.lineTo(11, 7.2);
        ctx.lineTo(7.1, 12);
        ctx.lineTo(3.2, 7.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#C084FC';
        ctx.beginPath();
        ctx.arc(7.1, 7.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(12.7, 5.5);
        ctx.lineTo(12.7, 12);
        ctx.moveTo(10.9, 10.2);
        ctx.lineTo(12.7, 12);
        ctx.lineTo(14.5, 10.2);
        ctx.stroke();
        break;
      }
      case 'CORRUPTION': {
        // Dark Violet Corruption Petal
        ctx.fillStyle = '#9333EA';
        ctx.strokeStyle = '#F0ABFC';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(8.4, 2.2);
        ctx.bezierCurveTo(11, 4.6, 12.2, 6.8, 11.8, 9.6);
        ctx.bezierCurveTo(11.3, 12, 9.8, 13.6, 7.7, 13.6);
        ctx.bezierCurveTo(5.4, 13.6, 3.9, 11.7, 4.2, 9.1);
        ctx.bezierCurveTo(4.5, 6.8, 6.4, 5.1, 8.4, 2.2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E9D5FF';
        ctx.beginPath();
        ctx.arc(7.6, 9.8, 1.7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }

  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  STATUS_ICON_TEX_CACHE[type] = tex;
  return tex;
}

interface StatusBadgeVisual {
  root: Container;
  bg: Graphics;
  iconSprite: Sprite;
  turnText: Text;
  lastKey: string;
}

interface UnitVisual {
  root: Container;
  sprite: Sprite;
  uiRoot: Container;
  hpGfx: Graphics;
  elemSprite: Sprite;
  nameText: Text;
  starsText: Text;
  statusText: Text;
  statusBadgesRow: Container;
  statusBadges: StatusBadgeVisual[];
  lastName: string;
  lastFontSize: number;
  lastNameColor: number;
  lastStars: number;
  lastStatus: string;
  lastStatusColor: number;
  lastElem: ElementType | null;
}

interface PopupVisual {
  root: Container;
  mainText: Text;
  skillText: Text | null;
  noteText: Text | null;
}

const HEX_CACHE = new Map<string, number>();

function hexToNum(hex: string | undefined, fallback = 0xffffff): number {
  if (!hex) return fallback;
  const cached = HEX_CACHE.get(hex);
  if (cached !== undefined) return cached;
  const clean = hex.trim().replace(/^#/, '');
  const six = clean.length >= 6 ? clean.slice(0, 6) : clean;
  const parsed = Number.parseInt(six, 16);
  const val = Number.isFinite(parsed) ? parsed : fallback;
  HEX_CACHE.set(hex, val);
  return val;
}

/** Map every UR / SECRET Ultimate VFX type to its preloaded 20-frame (5x4) VFX sprite sheet URL */
function resolveUltimateSheetUrl(vfxType: UltimateVfxType): string | null {
  switch (vfxType) {
    case 'HollowPurpleSphere':
      return VFX_SHEET_URLS.gojo;
    case 'MegiddoWaterBeam':
      return VFX_SHEET_URLS.rimuru;
    case 'ShadowMonarchSlash':
      return VFX_SHEET_URLS.shadowMonarch;
    case 'GodspeedLightningBeam':
    case 'ChidoriLightningBeam':
      return VFX_SHEET_URLS.killua;
    case 'MalevolentShrineSlash':
      return VFX_SHEET_URLS.worldBoss;
    case 'AbsoluteGeassSigil':
      return VFX_SHEET_URLS.geass;
    case 'CrescentLotusSwordDance':
      return VFX_SHEET_URLS.lotusWind;
    case 'GodKamehamehaUltimate':
    case 'AutonomousKamehameha':
      return VFX_SHEET_URLS.kamehameha;
    case 'CelestialScalesOfJudgment':
      return VFX_SHEET_URLS.astraea;
    case 'PhoenixAscension20F':
      return VFX_SHEET_URLS.fenghuang;
    default:
      return null;
  }
}

/** Guard against NaN / Infinity or uninitialized (0, 0) world coordinates */
function isValidWorldCoord(wx: number, wy: number): boolean {
  return Number.isFinite(wx) && Number.isFinite(wy) && !(wx === 0 && wy === 0);
}

/**
 * PixiJS v8 safe arc stroker:
 * Always resets the active path via beginPath() and explicitly calls moveTo(startX, startY)
 * on the arc circumference so GraphicsContext._initNextPathLocation() can NEVER draw a stray
 * line from (0, 0) (or a previous subpath endpoint) to the arc start point.
 */
function strokeArcSafe(
  g: Graphics,
  cx: number,
  cy: number,
  r: number,
  startAng: number,
  endAng: number,
  strokeStyle: Parameters<Graphics['stroke']>[0]
) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(r) || r <= 0.1) return;
  const startX = cx + Math.cos(startAng) * r;
  const startY = cy + Math.sin(startAng) * r;
  if (!Number.isFinite(startX) || !Number.isFinite(startY)) return;
  g.beginPath().moveTo(startX, startY).arc(cx, cy, r, startAng, endAng).stroke(strokeStyle);
}

/** PixiJS v8 safe line segment stroker with explicit beginPath() + moveTo(x0, y0) */
function strokeLineSafe(
  g: Graphics,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  strokeStyle: Parameters<Graphics['stroke']>[0]
) {
  if (
    !Number.isFinite(x0) ||
    !Number.isFinite(y0) ||
    !Number.isFinite(x1) ||
    !Number.isFinite(y1)
  ) {
    return;
  }
  g.beginPath().moveTo(x0, y0).lineTo(x1, y1).stroke(strokeStyle);
}

/** Draw spinning elemental magic circle under a unit during Ultimate WINDUP */
function drawSpinningMagicCirclePixi(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  color: number,
  progress: number
) {
  const r = Math.max(4, radius * (0.65 + progress * 0.42));
  const ry = r * 0.32;
  const alpha = Math.min(0.95, 0.35 + progress * 0.65);

  g.beginPath().ellipse(cx, cy, r, ry).fill({ color, alpha: alpha * 0.16 });
  g.beginPath().ellipse(cx, cy, r, ry).stroke({ color, width: Math.max(1.5, r * 0.06), alpha });
  g.beginPath().ellipse(cx, cy, r * 0.72, ry * 0.72).stroke({
    color: 0xffffff,
    width: Math.max(1, r * 0.04),
    alpha: alpha * 0.85,
  });

  // Rotating 6-point hexagram projected into floor perspective
  for (let tri = 0; tri < 2; tri++) {
    const base = angle + (tri * Math.PI) / 3;
    const pts: number[] = [];
    for (let i = 0; i < 3; i++) {
      const a = base + (i * Math.PI * 2) / 3;
      pts.push(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * ry * 0.88);
    }
    g.beginPath().poly(pts, true).stroke({ color, width: Math.max(1.2, r * 0.045), alpha: alpha * 0.9 });
  }
}

/** Render layered GPU additive Graphics for each Hero Ultimate alongside its 20-frame additive VFX Sprite */
function drawMassiveUltimateGraphics(
  addGfx: Graphics,
  normGfx: Graphics,
  ult: MassiveUltimateVfx,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  scale: number,
  stageW: number
) {
  const totalT = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
  const isFollowThrough = ult.age > ult.strikeDuration;
  const fadeAlpha = isFollowThrough
    ? Math.max(
        0,
        1 - (ult.age - ult.strikeDuration) / Math.max(0.05, ult.maxLife - ult.strikeDuration)
      )
    : 1;
  const extendT = Math.min(1, ult.age / 0.12);

  const ox = toScreenX(ult.originX);
  const oy = toScreenY(ult.originY);
  const enemyCenterX = toScreenX(272);
  const enemyCenterY = toScreenY(124);
  const skyTopY = toScreenY(-10);
  const floorY = toScreenY(156);
  const rightEdgeX = Math.max(stageW + 24, toScreenX(WORLD_W + 20));
  const targets =
    ult.targetCoords.length > 0
      ? ult.targetCoords.map((pt) => ({ x: toScreenX(pt.x), y: toScreenY(pt.y) }))
      : [
          { x: toScreenX(248), y: toScreenY(108) },
          { x: toScreenX(292), y: toScreenY(126) },
          { x: toScreenX(244), y: toScreenY(144) },
        ];

  if (ult.vfxType === 'HollowPurpleSphere') {
    const travelT = Math.min(1, ult.age / 0.24);
    const orbX = ox + (enemyCenterX + 18 * scale - ox) * travelT;
    const orbY = oy + (enemyCenterY - 4 * scale - oy) * travelT;
    const orbR = (34 + Math.sin(totalT * Math.PI) * 38) * scale;

    // Convergence stream
    strokeLineSafe(addGfx, ox, oy, orbX, orbY, {
      color: 0xc084fc,
      width: Math.max(2, 12 * scale * fadeAlpha),
      alpha: 0.72 * fadeAlpha,
      cap: 'round',
    });
    // Glowing Hollow Purple singularity aura
    addGfx.beginPath().circle(orbX, orbY, orbR * 1.45).fill({ color: 0x7e22ce, alpha: 0.28 * fadeAlpha });
    addGfx.beginPath().circle(orbX, orbY, orbR * 0.92).fill({ color: 0xa855f7, alpha: 0.42 * fadeAlpha });
    addGfx.beginPath().circle(orbX, orbY, orbR * 0.46).fill({ color: 0xf5d0fe, alpha: 0.65 * fadeAlpha });

    // Void core
    normGfx.beginPath().circle(orbX, orbY, orbR * 0.3).fill({ color: 0x1e0638, alpha: 0.78 * fadeAlpha });
    normGfx.beginPath().circle(orbX, orbY, orbR * 0.3).stroke({ color: 0xf0abfc, width: Math.max(1.5, 2.2 * scale), alpha: fadeAlpha });

    // Expanding gravity shockwave rings
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const rFrac = (ult.age * 3.0 + rIdx * 0.25) % 1;
      addGfx.beginPath().circle(orbX, orbY, orbR * (0.65 + rFrac * 1.45)).stroke({
        color: rIdx === 0 ? 0xffffff : rIdx % 2 === 0 ? 0xe879f9 : 0xa855f7,
        width: Math.max(1.5, 2.6 * scale * (1 - rFrac)),
        alpha: (1 - rFrac * 0.7) * fadeAlpha,
      });
    }

    // Violet lightning arcs + Blue/Red convergence sparks
    for (let i = 0; i < 8; i++) {
      const baseAng = (Math.PI * 2 * i) / 8 + ult.age * 9.5;
      addGfx.beginPath().moveTo(orbX, orbY);
      for (let step = 1; step <= 4; step++) {
        const dist = orbR * (0.45 * step);
        const a = baseAng + Math.sin(ult.age * 62 + step * 3.1 + i * 1.7) * 0.32;
        addGfx.lineTo(orbX + Math.cos(a) * dist, orbY + Math.sin(a) * dist);
      }
      addGfx.stroke({
        color: i % 2 === 0 ? 0xffffff : 0xe879f9,
        width: Math.max(1.5, 2.0 * scale),
        alpha: 0.85 * fadeAlpha,
      });
    }
    for (let sp = 0; sp < 14; sp++) {
      const ang = (sp * Math.PI * 2) / 14 + ult.age * 8.2;
      const dist = orbR * (0.45 + ((ult.age * 2.4 + sp * 0.17) % 1) * 1.15);
      addGfx
        .circle(orbX + Math.cos(ang) * dist, orbY + Math.sin(ang) * dist, Math.max(1.5, 2.3 * scale))
        .fill({ color: sp % 3 === 0 ? 0x38bdf8 : sp % 3 === 1 ? 0xf43f5e : 0xf5d0fe, alpha: fadeAlpha });
    }
  } else if (ult.vfxType === 'MegiddoWaterBeam') {
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const lensY = skyTopY + 14 * scale + (i % 2) * 6 * scale;
      const beamBottomY = lensY + (tgt.y + 14 * scale - lensY) * extendT;
      const beamW = 16 * scale * (1 + Math.sin(ult.age * 52 + i * 2.1) * 0.14) * fadeAlpha;
      const h = Math.max(0, beamBottomY - lensY);

      addGfx.ellipse(tgt.x, lensY, 18 * scale, 6 * scale).stroke({ color: 0x67e8f9, width: Math.max(1.5, 2 * scale), alpha: fadeAlpha });
      addGfx.circle(tgt.x, lensY, 14 * scale).fill({ color: 0xfde047, alpha: 0.45 * fadeAlpha });

      addGfx.rect(tgt.x - beamW, lensY, beamW * 2, h).fill({ color: 0x0ea5e9, alpha: 0.45 * fadeAlpha });
      addGfx.rect(tgt.x - beamW * 0.45, lensY, beamW * 0.9, h).fill({ color: 0xfde047, alpha: 0.72 * fadeAlpha });
      addGfx.rect(tgt.x - beamW * 0.18, lensY, beamW * 0.36, h).fill({ color: 0xffffff, alpha: 0.92 * fadeAlpha });

      const ringR = (14 + totalT * 24) * scale;
      addGfx.ellipse(tgt.x, tgt.y + 12 * scale, ringR, ringR * 0.34).stroke({ color: 0xfde047, width: Math.max(1.5, 2.4 * scale), alpha: fadeAlpha });
      addGfx.ellipse(tgt.x, tgt.y + 12 * scale, ringR * 1.35, ringR * 0.45).stroke({ color: 0x38bdf8, width: Math.max(1.2, 1.8 * scale), alpha: 0.8 * fadeAlpha });
    }
    strokeLineSafe(addGfx, ox, oy, enemyCenterX, skyTopY + 14 * scale, {
      color: 0x38bdf8,
      width: Math.max(2, 3.6 * scale),
      alpha: 0.85 * fadeAlpha,
    });
    for (let sp = 0; sp < 14; sp++) {
      const spPhase = (ult.age * 2.8 + sp * 0.19) % 1;
      const sx = enemyCenterX + Math.cos(sp * 1.7 + ult.age * 6) * (24 + spPhase * 76) * scale;
      const sy = enemyCenterY + 14 * scale - spPhase * 66 * scale;
      addGfx.circle(sx, sy, Math.max(1.4, (2.5 - spPhase) * scale)).fill({
        color: sp % 3 === 0 ? 0xfde047 : sp % 3 === 1 ? 0x67e8f9 : 0xc084fc,
        alpha: fadeAlpha,
      });
    }
  } else if (ult.vfxType === 'ShadowMonarchSlash') {
    const pillarXs = [toScreenX(224), toScreenX(254), toScreenX(282), toScreenX(312)];
    for (let i = 0; i < pillarXs.length; i++) {
      const px = pillarXs[i];
      const pillarH = (114 + Math.sin(ult.age * 16 + i) * 14) * scale * extendT;
      const pw = (15 + (i % 2) * 5) * scale;
      normGfx.rect(px - pw * 0.6, floorY - pillarH, pw * 1.2, pillarH).fill({ color: 0x2e0652, alpha: 0.52 * fadeAlpha });
      addGfx.rect(px - pw * 0.72, floorY - pillarH, Math.max(2, 2.8 * scale), pillarH).fill({ color: 0xa855f7, alpha: 0.85 * fadeAlpha });
      addGfx.rect(px + pw * 0.72 - 2.8 * scale, floorY - pillarH, Math.max(2, 2.8 * scale), pillarH).fill({ color: 0xc084fc, alpha: 0.85 * fadeAlpha });
    }

    const headX = ox + (rightEdgeX - ox) * Math.min(1, ult.age / 0.24);
    const waveLen = Math.max(46 * scale, headX - ox);
    const layers = [
      { w: 32, col: 0x6d28d9, a: 0.62 },
      { w: 18, col: 0xc084fc, a: 0.82 },
      { w: 7, col: 0xffffff, a: 0.95 },
    ];
    for (const layer of layers) {
      addGfx.beginPath();
      for (let s = 0; s <= 14; s++) {
        const frac = s / 14;
        const px = ox + waveLen * frac;
        const py = oy + Math.sin(frac * Math.PI * 2.8 - ult.age * 22) * (18 * scale * (0.3 + frac * 0.75));
        if (s === 0) addGfx.moveTo(px, py);
        else addGfx.lineTo(px, py);
      }
      addGfx.stroke({ color: layer.col, width: Math.max(2, layer.w * scale * fadeAlpha), alpha: layer.a * fadeAlpha, cap: 'round', join: 'round' });
    }

    // Twin razor X-slashes
    strokeLineSafe(addGfx, enemyCenterX - 74 * scale, enemyCenterY - 46 * scale, enemyCenterX + 82 * scale, enemyCenterY + 42 * scale, {
      color: 0xffffff,
      width: Math.max(2, 3.4 * scale * fadeAlpha),
      alpha: fadeAlpha,
    });
    strokeLineSafe(addGfx, enemyCenterX - 64 * scale, enemyCenterY + 46 * scale, enemyCenterX + 78 * scale, enemyCenterY - 40 * scale, {
      color: 0xffffff,
      width: Math.max(2, 3.4 * scale * fadeAlpha),
      alpha: fadeAlpha,
    });

    for (let sp = 0; sp < 16; sp++) {
      const ph = (ult.age * 2.5 + sp * 0.13) % 1;
      const sx = enemyCenterX + Math.sin(sp * 3.1 + ult.age * 4) * 84 * scale;
      const sy = floorY - ph * 86 * scale;
      addGfx.beginPath().circle(sx, sy, Math.max(1.4, (2.4 - ph) * scale)).fill({ color: sp % 2 === 0 ? 0xc084fc : 0x38bdf8, alpha: fadeAlpha });
    }
  } else if (ult.vfxType === 'GodspeedLightningBeam') {
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      for (let bolt = 0; bolt < 2; bolt++) {
        addGfx.beginPath();
        for (let s = 0; s <= 8; s++) {
          const f = s / 8;
          const bx = tgt.x + (s === 0 || s === 8 ? 0 : Math.sin(ult.age * 95 + s * 3.7 + i * 2.9 + bolt * 5) * 14 * scale);
          const by = skyTopY + (tgt.y + 8 * scale - skyTopY) * f;
          if (s === 0) addGfx.moveTo(bx, by);
          else addGfx.lineTo(bx, by);
        }
        addGfx.stroke({
          color: bolt === 0 ? 0xffffff : 0x38bdf8,
          width: Math.max(1.8, (bolt === 0 ? 3.0 : 7.5) * scale * fadeAlpha),
          alpha: (bolt === 0 ? 0.95 : 0.65) * fadeAlpha,
        });
      }
      // Chain lightning from Killua
      addGfx.beginPath();
      for (let s = 0; s <= 9; s++) {
        const f = s / 9;
        const cx = ox + (tgt.x - ox) * f;
        const cy = oy + (tgt.y - oy) * f + (s === 0 || s === 9 ? 0 : Math.sin(ult.age * 110 + s * 4.3 + i * 3.1) * 15 * scale);
        if (s === 0) addGfx.moveTo(cx, cy);
        else addGfx.lineTo(cx, cy);
      }
      addGfx.stroke({ color: 0x7dd3fc, width: Math.max(1.8, 3.8 * scale * fadeAlpha), alpha: 0.85 * fadeAlpha });

      const sparkR = (16 + ((ult.age * 8 + i * 0.3) % 1) * 18) * scale;
      addGfx.beginPath().circle(tgt.x, tgt.y, sparkR).stroke({ color: 0xe0f2fe, width: Math.max(1.5, 2.2 * scale), alpha: fadeAlpha });
    }
    for (let sp = 0; sp < 14; sp++) {
      const ph = (ult.age * 4.2 + sp * 0.16) % 1;
      const sx = ox + (enemyCenterX - ox) * ph + Math.sin(sp * 5 + ult.age * 30) * 14 * scale;
      const sy = oy + Math.cos(sp * 4 + ult.age * 28) * 26 * scale;
      addGfx.beginPath().circle(sx, sy, Math.max(1.4, 2.1 * scale)).fill({ color: sp % 2 === 0 ? 0xffffff : 0x38bdf8, alpha: fadeAlpha });
    }
  } else if (ult.vfxType === 'MalevolentShrineSlash') {
    const domainR = (76 + extendT * 52) * scale;
    addGfx.circle(enemyCenterX, enemyCenterY, domainR).fill({ color: 0xe11d48, alpha: 0.25 * fadeAlpha });
    addGfx.circle(enemyCenterX, enemyCenterY, domainR * 0.55).fill({ color: 0xfb923c, alpha: 0.28 * fadeAlpha });

    // Crimson Torii gate silhouette
    const toriiW = 86 * scale;
    const toriiH = 56 * scale;
    const toriiTopY = enemyCenterY - toriiH * 0.72;
    addGfx
      .beginPath()
      .moveTo(enemyCenterX - toriiW * 0.56, toriiTopY)
      .quadraticCurveTo(enemyCenterX, toriiTopY + 7 * scale, enemyCenterX + toriiW * 0.56, toriiTopY)
      .moveTo(enemyCenterX - toriiW * 0.44, toriiTopY + 11 * scale)
      .lineTo(enemyCenterX + toriiW * 0.44, toriiTopY + 11 * scale)
      .moveTo(enemyCenterX - toriiW * 0.34, toriiTopY + 4 * scale)
      .lineTo(enemyCenterX - toriiW * 0.38, enemyCenterY + 34 * scale)
      .moveTo(enemyCenterX + toriiW * 0.34, toriiTopY + 4 * scale)
      .lineTo(enemyCenterX + toriiW * 0.38, enemyCenterY + 34 * scale)
      .stroke({ color: 0xe11d48, width: Math.max(2.5, 4 * scale), alpha: 0.78 * fadeAlpha });

    // Sweeping Divine Flame (Fuga)
    const flameEndX = ox + (rightEdgeX - ox) * extendT;
    const flameH = 22 * scale * (isFollowThrough ? fadeAlpha : 1);
    addGfx.beginPath().rect(ox, oy - flameH, Math.max(0, flameEndX - ox), flameH * 2).fill({ color: 0xe11d48, alpha: 0.38 * fadeAlpha });
    addGfx.beginPath().rect(ox, oy - flameH * 0.42, Math.max(0, flameEndX - ox), flameH * 0.84).fill({ color: 0xfb923c, alpha: 0.65 * fadeAlpha });

    // Dismantle & Cleave crimson-white X-slashes
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const slashRadius = (24 + ((ult.age * 12 + i * 0.37) % 1) * 18) * scale;
      for (let s = 0; s < 3; s++) {
        const ang = (s * Math.PI) / 3 + ult.age * 4.5 + i * 1.1;
        const dx = Math.cos(ang) * slashRadius;
        const dy = Math.sin(ang) * slashRadius;
        strokeLineSafe(addGfx, tgt.x - dx, tgt.y - dy, tgt.x + dx, tgt.y + dy, { color: 0xe11d48, width: Math.max(2.5, 4.8 * scale * fadeAlpha), alpha: fadeAlpha });
        strokeLineSafe(addGfx, tgt.x - dx * 0.9, tgt.y - dy * 0.9, tgt.x + dx * 0.9, tgt.y + dy * 0.9, { color: 0xfff1f2, width: Math.max(1.2, 1.8 * scale * fadeAlpha), alpha: fadeAlpha });
      }
    }
    strokeLineSafe(addGfx, enemyCenterX - 88 * scale, enemyCenterY - 54 * scale, enemyCenterX + 92 * scale, enemyCenterY + 50 * scale, {
      color: 0xfb923c,
      width: Math.max(3, 5.8 * scale * fadeAlpha),
      alpha: 0.9 * fadeAlpha,
    });
    strokeLineSafe(addGfx, enemyCenterX - 82 * scale, enemyCenterY + 52 * scale, enemyCenterX + 86 * scale, enemyCenterY - 48 * scale, {
      color: 0xfb923c,
      width: Math.max(3, 5.8 * scale * fadeAlpha),
      alpha: 0.9 * fadeAlpha,
    });
  } else if (ult.vfxType === 'AbsoluteGeassSigil') {
    const fieldR = (114 + extendT * 30) * scale;
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY, fieldR).fill({ color: 0x7e22ce, alpha: 0.24 * fadeAlpha });
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY, fieldR * 0.56).fill({ color: 0xf43f5e, alpha: 0.28 * fadeAlpha });

    // Floating Crimson Geass Eye Flare above Lelouch
    const eyeX = ox;
    const eyeY = oy - 24 * scale;
    addGfx.beginPath().circle(eyeX, eyeY, (20 + Math.sin(ult.age * 42) * 4) * scale * fadeAlpha).fill({ color: 0xf43f5e, alpha: 0.58 * fadeAlpha });
    strokeLineSafe(addGfx, eyeX - 24 * scale, eyeY, eyeX + 24 * scale, eyeY, { color: 0xffffff, width: Math.max(1.2, 1.8 * scale), alpha: 0.9 * fadeAlpha });
    strokeLineSafe(addGfx, eyeX, eyeY - 12 * scale, eyeX, eyeY + 12 * scale, { color: 0xffffff, width: Math.max(1.2, 1.8 * scale), alpha: 0.9 * fadeAlpha });

    // Branching dark-purple psychic lightning
    const drawBolt = (x0: number, y0: number, x1: number, y1: number, seed: number) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      addGfx.beginPath();
      for (let s = 0; s <= 8; s++) {
        const f = s / 8;
        const j = s === 0 || s === 8 ? 0 : Math.sin(ult.age * 88 + s * 4.1 + seed * 3.7) * 10 * scale;
        const px = x0 + dx * f + nx * j;
        const py = y0 + dy * f + ny * j;
        if (s === 0) addGfx.moveTo(px, py);
        else addGfx.lineTo(px, py);
      }
      addGfx.stroke({ color: 0x9333ea, width: Math.max(2.2, 4.8 * scale * fadeAlpha), alpha: 0.85 * fadeAlpha });
      addGfx.beginPath();
      for (let s = 0; s <= 8; s++) {
        const f = s / 8;
        const j = s === 0 || s === 8 ? 0 : Math.sin(ult.age * 88 + s * 4.1 + seed * 3.7) * 10 * scale;
        const px = x0 + dx * f + nx * j;
        const py = y0 + dy * f + ny * j;
        if (s === 0) addGfx.moveTo(px, py);
        else addGfx.lineTo(px, py);
      }
      addGfx.stroke({ color: 0xfda4af, width: Math.max(1.1, 1.8 * scale * fadeAlpha), alpha: 0.95 * fadeAlpha });
    };
    drawBolt(eyeX, eyeY, enemyCenterX, enemyCenterY, 1.1);
    for (let i = 0; i < targets.length; i++) {
      drawBolt(enemyCenterX, enemyCenterY, targets[i].x, targets[i].y, i * 2.3 + 4.1);
      addGfx.beginPath().circle(targets[i].x, targets[i].y, (15 + Math.sin(ult.age * 24 + i) * 3) * scale).stroke({
        color: 0xf43f5e,
        width: Math.max(1.6, 2.4 * scale),
        alpha: 0.9 * fadeAlpha,
      });
    }
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const waveT = (ult.age * 2.4 + rIdx * 0.25) % 1;
      addGfx.beginPath().circle(enemyCenterX, enemyCenterY, (22 + waveT * 104) * scale).stroke({
        color: rIdx % 3 === 1 ? 0xfacc15 : rIdx % 3 === 2 ? 0xc084fc : 0xf43f5e,
        width: Math.max(1.6, (4.2 - waveT * 2.4) * scale),
        alpha: (1 - waveT) * 0.85 * fadeAlpha,
      });
    }
  } else if (ult.vfxType === 'CrescentLotusSwordDance') {
    const windFieldR = (102 + extendT * 36) * scale;
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY, windFieldR).fill({ color: 0x0d9488, alpha: 0.24 * fadeAlpha });
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY, windFieldR * 0.55).fill({ color: 0x2dd4bf, alpha: 0.28 * fadeAlpha });

    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const progress = Math.min(1, extendT * (1.15 - cIdx * 0.14));
      const arcCx = ox + (enemyCenterX - ox + (cIdx - 1) * 32 * scale) * progress;
      const arcCy = oy + (cIdx - 1) * 20 * scale;
      const arcR = (38 + cIdx * 16) * scale;
      const rot = -0.65 + cIdx * 0.45 + ult.age * 2.4;
      strokeArcSafe(addGfx, arcCx, arcCy, arcR, rot - Math.PI * 0.48, rot + Math.PI * 0.48, {
        color: cIdx === 1 ? 0xf0fdfa : 0x2dd4bf,
        width: Math.max(2.5, (6.5 - cIdx * 1.2) * scale * fadeAlpha),
        alpha: fadeAlpha,
        cap: 'round',
      });
    }
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      for (let p = 0; p < 5; p++) {
        const pAng = (p * Math.PI * 2) / 5 + ult.age * 4.8 + i * 0.9;
        const dist = (14 + ((ult.age * 24 + p * 6) % 24)) * scale;
        const px = tgt.x + Math.cos(pAng) * dist;
        const py = tgt.y + Math.sin(pAng) * dist * 0.72 - ult.age * 10 * scale;
        addGfx.beginPath().ellipse(px, py, 4.2 * scale, 2.0 * scale).fill({ color: p % 2 === 0 ? 0xa7f3d0 : 0xf0fdfa, alpha: fadeAlpha });
      }
    }
  } else if (ult.vfxType === 'GodKamehamehaUltimate') {
    const lifeFrac = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
    const frontTgt = targets[0] ?? { x: enemyCenterX, y: enemyCenterY };
    const fullScreenRightX = Math.max(rightEdgeX + 40, stageW + 40);

    addGfx.circle(ox, oy - 4 * scale, (42 + Math.sin(ult.age * 38) * 7) * scale).fill({ color: 0xef4444, alpha: 0.34 * fadeAlpha });
    addGfx.circle(ox, oy - 4 * scale, 22 * scale).fill({ color: 0xfef08a, alpha: 0.45 * fadeAlpha });

    const dashFrac = Math.min(1, lifeFrac / 0.28);
    if (lifeFrac <= 0.56) {
      const streakFade = lifeFrac <= 0.28 ? 1 : Math.max(0, 1 - (lifeFrac - 0.28) / 0.28);
      addGfx
        .beginPath()
        .moveTo(ox, oy)
        .lineTo(ox + (frontTgt.x - ox) * 0.54, oy + (frontTgt.y - oy) * 0.44 - 14 * scale)
        .lineTo(ox + (frontTgt.x - ox) * dashFrac, oy + (frontTgt.y - oy) * dashFrac)
        .stroke({ color: 0xef4444, width: Math.max(3, 7 * scale), alpha: 0.75 * streakFade, cap: 'round' });
    }

    const beamProgress = Math.max(0, Math.min(1, (lifeFrac - 0.14) / 0.32));
    if (beamProgress > 0) {
      const castX = ox + 12 * scale;
      const castY = oy - 24 * scale;
      const curEndX = castX + (fullScreenRightX - castX) * beamProgress;
      const curEndY = castY + (enemyCenterY + 28 * scale - castY) * beamProgress;
      const beamW = (36 + Math.sin(ult.age * 54) * 5) * scale * (isFollowThrough ? fadeAlpha : 1);

      strokeLineSafe(addGfx, castX, castY, curEndX, curEndY, { color: 0xdc2626, width: Math.max(6, beamW), alpha: 0.65 * fadeAlpha, cap: 'round' });
      strokeLineSafe(addGfx, castX, castY, curEndX, curEndY, { color: 0xf97316, width: Math.max(4, beamW * 0.6), alpha: 0.85 * fadeAlpha, cap: 'round' });
      strokeLineSafe(addGfx, castX, castY, curEndX, curEndY, { color: 0xfef9c3, width: Math.max(2, beamW * 0.26), alpha: 0.98 * fadeAlpha, cap: 'round' });

      addGfx.beginPath().circle(castX, castY, (20 + Math.sin(ult.age * 46) * 3) * scale).fill({ color: 0xfacc15, alpha: 0.8 * fadeAlpha });
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const waveT = (ult.age * 2.6 + rIdx * 0.33) % 1;
        const rx = (30 + waveT * 106) * scale;
        addGfx.beginPath().ellipse(enemyCenterX, enemyCenterY + 18 * scale, rx, rx * 0.34).stroke({
          color: rIdx % 2 === 0 ? 0xfacc15 : 0xef4444,
          width: Math.max(1.8, (4.2 - waveT * 2.2) * scale),
          alpha: (1 - waveT) * 0.85 * fadeAlpha,
        });
      }
    }
  } else if (ult.vfxType === 'SolarEclipseCataclysm') {
    const lifeFrac = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
    const impactFrac = Math.min(1, lifeFrac / 0.42);
    const meteorX = enemyCenterX - (1 - impactFrac) * 62 * scale;
    const meteorY = enemyCenterY - (1 - impactFrac) * 118 * scale - 6 * scale;
    const orbR = (28 + Math.sin(ult.age * 36) * 3) * scale * (isFollowThrough ? fadeAlpha : 1);

    addGfx.beginPath().circle(meteorX, meteorY, orbR * 2.0).fill({ color: 0xf97316, alpha: 0.4 * fadeAlpha });
    addGfx.beginPath().circle(meteorX, meteorY, orbR * 1.15).fill({ color: 0xfef08a, alpha: 0.65 * fadeAlpha });
    normGfx.beginPath().circle(meteorX, meteorY, orbR * 0.66).fill({ color: 0x0f060c, alpha: 0.94 * fadeAlpha });
    normGfx.beginPath().circle(meteorX, meteorY, orbR * 0.66).stroke({ color: 0xfde047, width: Math.max(2, 3.8 * scale), alpha: fadeAlpha });

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const waveT = (ult.age * 2.4 + rIdx * 0.33) % 1;
      const rx = (24 + waveT * 102) * scale;
      addGfx.beginPath().ellipse(enemyCenterX, enemyCenterY + 14 * scale, rx, rx * 0.35).stroke({
        color: rIdx % 2 === 0 ? 0xfacc15 : 0xef4444,
        width: Math.max(1.8, (4.0 - waveT * 2.2) * scale),
        alpha: (1 - waveT) * 0.88 * fadeAlpha,
      });
    }
  } else if (ult.vfxType === 'CelestialScalesOfJudgment') {
    const cx = toScreenX(180);
    const cy = toScreenY(62);
    const pulse = 1 + Math.sin(ult.age * 16) * 0.05;
    addGfx.beginPath().circle(cx, cy, 126 * scale * pulse).fill({ color: 0xfacc15, alpha: 0.2 * fadeAlpha });
    addGfx.beginPath().circle(cx, cy, 56 * scale * pulse).stroke({ color: 0xfef9c3, width: Math.max(1.5, 2.2 * scale), alpha: 0.78 * fadeAlpha });
    addGfx.beginPath().circle(cx, cy, 42 * scale * pulse).stroke({ color: 0xfde047, width: Math.max(1.2, 1.8 * scale), alpha: 0.75 * fadeAlpha });

    // Golden Celestial Balance Scale
    strokeLineSafe(addGfx, cx, cy - 34 * scale, cx, cy + 30 * scale, { color: 0xfef08a, width: Math.max(2, 3.2 * scale), alpha: fadeAlpha });
    strokeLineSafe(addGfx, cx - 40 * scale, cy - 22 * scale, cx + 40 * scale, cy - 22 * scale, { color: 0xfef08a, width: Math.max(2, 3.2 * scale), alpha: fadeAlpha });

    // Pillars of White-Gold Judgment Light
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const bw = (16 + Math.sin(ult.age * 28 + i) * 3) * scale * fadeAlpha;
      addGfx.beginPath().rect(tgt.x - bw, 0, bw * 2, tgt.y + 18 * scale).fill({ color: 0xfef08a, alpha: 0.38 * fadeAlpha });
      addGfx.beginPath().rect(tgt.x - bw * 0.35, 0, bw * 0.7, tgt.y + 18 * scale).fill({ color: 0xffffff, alpha: 0.8 * fadeAlpha });
      addGfx.beginPath().ellipse(tgt.x, tgt.y + 12 * scale, 22 * scale, 7.5 * scale).stroke({ color: 0xfef08a, width: Math.max(1.5, 2.4 * scale), alpha: fadeAlpha });
    }
    for (let f = 0; f < 12; f++) {
      const fx = toScreenX(((f * 27 + ult.age * 16) % 330) + 15);
      const fy = toScreenY(((f * 17 + ult.age * 22) % 142) + 14);
      addGfx.beginPath().ellipse(fx, fy, 4 * scale, 1.6 * scale).fill({ color: f % 2 === 0 ? 0xffffff : 0xfef08a, alpha: fadeAlpha });
    }
  } else if (ult.vfxType === 'AutonomousKamehameha') {
    const beamEndX = ox + (rightEdgeX - ox) * extendT;
    const beamLen = Math.max(24 * scale, beamEndX - ox);
    const pulse = 1 + Math.sin(ult.age * 62) * 0.14;
    const outerH = 44 * scale * pulse * (isFollowThrough ? fadeAlpha : 1);

    addGfx.beginPath().rect(ox, oy - outerH, beamLen, outerH * 2).fill({ color: 0x6366f1, alpha: 0.28 * fadeAlpha });
    addGfx.beginPath().rect(ox, oy - outerH * 0.54, beamLen, outerH * 1.08).fill({ color: 0x38bdf8, alpha: 0.52 * fadeAlpha });
    addGfx.beginPath().rect(ox, oy - outerH * 0.22, beamLen, outerH * 0.44).fill({ color: 0xffffff, alpha: 0.94 * fadeAlpha });

    const chargeR = (28 + Math.sin(ult.age * 52) * 4) * scale * fadeAlpha;
    addGfx.beginPath().circle(ox, oy, chargeR * 1.4).fill({ color: 0x7dd3fc, alpha: 0.42 * fadeAlpha });
    addGfx.beginPath().circle(ox, oy, chargeR * 0.75).fill({ color: 0xffffff, alpha: 0.92 * fadeAlpha });

    // Traveling shockwave rings down beam
    for (let r = 0; r < 5; r++) {
      const rt = (ult.age * 4.2 + r * 0.2) % 1;
      const rx = ox + beamLen * rt;
      addGfx.beginPath().ellipse(rx, oy, (7 + rt * 5) * scale, outerH * (0.55 + rt * 0.5)).stroke({
        color: 0xe0f2fe,
        width: Math.max(1.6, (3.2 - rt * 1.4) * scale),
        alpha: (1 - rt * 0.65) * 0.9 * fadeAlpha,
      });
    }
    // Ground spark particles beneath beam
    for (let sp = 0; sp < 22; sp++) {
      const sparkPhase = (ult.age * 3.4 + sp * 0.137) % 1;
      const baseX = ox + ((sp * 31) % Math.max(60, Math.floor(beamLen / Math.max(0.5, scale)))) * scale;
      const sx = baseX + sparkPhase * 28 * scale;
      const sy = floorY - Math.sin(sparkPhase * Math.PI) * (18 + (sp % 5) * 6) * scale;
      const sparkLen = (5 + (sp % 3) * 3) * scale * (1 - sparkPhase * 0.5);
      strokeLineSafe(addGfx, sx, sy, sx - sparkLen, sy + sparkLen * 0.42, {
        color: sp % 3 === 0 ? 0xffffff : sp % 3 === 1 ? 0x7dd3fc : 0xc4b5fd,
        width: Math.max(1.2, (2.2 - sparkPhase) * scale),
        alpha: fadeAlpha,
      });
    }
  } else if (ult.vfxType === 'PhoenixAscension20F') {
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY - 8 * scale, 134 * scale).fill({ color: 0xf43f5e, alpha: 0.24 * fadeAlpha });
    addGfx.beginPath().circle(enemyCenterX, enemyCenterY - 8 * scale, 74 * scale).fill({ color: 0xfef08a, alpha: 0.28 * fadeAlpha });
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      for (let f = 0; f < 4; f++) {
        const ang = (f * Math.PI * 2) / 4 + ult.age * 7.2 + i * 1.3;
        const rad = (10 + ((ult.age * 50 + f * 8) % 28)) * scale;
        addGfx
          .beginPath()
          .ellipse(tgt.x + Math.cos(ang) * rad, tgt.y - Math.abs(Math.sin(ang)) * rad, 3.2 * scale, 1.4 * scale)
          .fill({ color: f % 2 === 0 ? 0xfef08a : 0xf43f5e, alpha: fadeAlpha });
      }
    }
  } else {
    // ChidoriLightningBeam (Sasuke UR)
    const beamEndX = ox + (rightEdgeX - ox) * extendT;
    const beamLen = Math.max(12 * scale, beamEndX - ox);
    const outerH = 38 * scale * (1 + Math.sin(ult.age * 54) * 0.14) * (isFollowThrough ? fadeAlpha : 1);

    addGfx.beginPath().rect(ox, oy - outerH, beamLen, outerH * 2).fill({ color: 0x6366f1, alpha: 0.32 * fadeAlpha });
    addGfx.beginPath().rect(ox, oy - outerH * 0.52, beamLen, outerH * 1.04).fill({ color: 0x38bdf8, alpha: 0.58 * fadeAlpha });
    addGfx.beginPath().rect(ox, oy - outerH * 0.22, beamLen, outerH * 0.44).fill({ color: 0xffffff, alpha: 0.92 * fadeAlpha });
    addGfx.beginPath().circle(ox, oy, outerH * 0.85).fill({ color: 0x7dd3fc, alpha: 0.6 * fadeAlpha });

    for (let arc = 0; arc < 3; arc++) {
      addGfx.beginPath();
      for (let s = 0; s <= 12; s++) {
        const px = ox + (beamLen * s) / 12;
        const py = oy + (s === 0 ? 0 : Math.sin(ult.age * 84 + s * 2.6 + arc * 4.3) * outerH * 0.7);
        if (s === 0) addGfx.moveTo(px, py);
        else addGfx.lineTo(px, py);
      }
      addGfx.stroke({ color: arc % 2 === 0 ? 0xffffff : 0x7dd3fc, width: Math.max(1.5, 2.2 * scale), alpha: fadeAlpha });
    }
    // Kirin sky bolt
    addGfx.beginPath();
    for (let s = 0; s <= 8; s++) {
      const f = s / 8;
      const kx = enemyCenterX + (s === 0 || s === 8 ? 0 : Math.sin(ult.age * 70 + s * 3) * 18 * scale);
      const ky = skyTopY + (enemyCenterY - skyTopY) * f;
      if (s === 0) addGfx.moveTo(kx, ky);
      else addGfx.lineTo(kx, ky);
    }
    addGfx.stroke({ color: 0xe0f2fe, width: Math.max(3, 5.5 * scale * fadeAlpha), alpha: fadeAlpha });
  }
}

/** Render Boss Skill 2, Elemental Calamity Skill 3, and World Boss Fissures/Embers on GPU Graphics */
function drawBossSkillGraphics(
  addGfx: Graphics,
  normGfx: Graphics,
  vfx: BossSkillVfx,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  scale: number
) {
  const t = Math.min(1, vfx.age / Math.max(0.05, vfx.maxLife));
  const fadeAlpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
  const ox = toScreenX(vfx.originX);
  const oy = toScreenY(vfx.originY);
  const leftEdgeX = toScreenX(-16);
  const targets =
    vfx.targetCoords.length > 0
      ? vfx.targetCoords.map((pt) => ({ x: toScreenX(pt.x), y: toScreenY(pt.y) }))
      : [
          { x: toScreenX(96), y: toScreenY(112) },
          { x: toScreenX(116), y: toScreenY(144) },
        ];

  if (vfx.isWorldBossUlt) {
    const avgX = targets.reduce((sum, pt) => sum + pt.x, 0) / Math.max(1, targets.length);
    const avgY = targets.reduce((sum, pt) => sum + pt.y, 0) / Math.max(1, targets.length);
    const floorY = avgY + 12 * scale;
    if (t >= 0.28) {
      const crackT = Math.min(1, (t - 0.28) / 0.25);
      addGfx.ellipse(avgX, floorY, 90 * scale * crackT, 26 * scale * crackT).fill({ color: 0xf43f5e, alpha: 0.34 * fadeAlpha });
      for (let f = 0; f < 7; f++) {
        const angle = (f / 7) * Math.PI * 2 + 0.35;
        const maxLen = (48 + (f % 3) * 18) * scale * crackT;
        addGfx
          .beginPath()
          .moveTo(avgX, floorY)
          .lineTo(avgX + Math.cos(angle) * maxLen * 0.5, floorY + Math.sin(angle) * maxLen * 0.16)
          .lineTo(avgX + Math.cos(angle) * maxLen, floorY + Math.sin(angle) * maxLen * 0.3)
          .stroke({ color: f % 2 === 0 ? 0xe11d48 : 0xa855f7, width: Math.max(2, 3.8 * scale), alpha: fadeAlpha });
      }
    }
    return;
  }

  if (vfx.skillTier === 2) {
    if (vfx.element === 'Fire') {
      for (const tgt of targets) {
        const h = (76 + Math.sin(vfx.age * 24) * 10) * scale * Math.min(1, t * 2.5);
        addGfx.rect(tgt.x - 14 * scale, tgt.y + 14 * scale - h, 28 * scale, h).fill({ color: 0xf97316, alpha: 0.62 * fadeAlpha });
        addGfx.rect(tgt.x - 6 * scale, tgt.y + 14 * scale - h, 12 * scale, h).fill({ color: 0xfef08a, alpha: 0.85 * fadeAlpha });
      }
    } else if (vfx.element === 'Water') {
      for (const tgt of targets) {
        for (let ring = 0; ring < 3; ring++) {
          const r = (14 + ring * 7 + t * 10) * scale;
          addGfx.ellipse(tgt.x, tgt.y + 8 * scale - ring * 5 * scale, r, r * 0.34).stroke({ color: ring === 0 ? 0xe0f2fe : 0x38bdf8, width: Math.max(1.5, 2.2 * scale), alpha: fadeAlpha });
        }
      }
    } else if (vfx.element === 'Wind') {
      for (const tgt of targets) {
        for (let tier = 0; tier < 6; tier++) {
          const frac = tier / 5;
          const ry = tgt.y + 14 * scale - frac * 38 * scale;
          const rx = tgt.x + Math.sin(vfx.age * 24 + tier * 1.4) * 5 * scale;
          const rw = (6 + frac * 15) * scale;
          addGfx.ellipse(rx, ry, rw, rw * 0.32).stroke({ color: tier % 2 === 0 ? 0x34d399 : 0xa7f3d0, width: Math.max(1.5, 2.2 * scale), alpha: fadeAlpha });
        }
      }
    } else if (vfx.element === 'Light') {
      for (const tgt of targets) {
        const pr = 19 * scale;
        addGfx
          .poly([tgt.x, tgt.y - pr * 1.4, tgt.x + pr, tgt.y, tgt.x, tgt.y + pr * 1.3, tgt.x - pr, tgt.y], true)
          .fill({ color: 0xfef08a, alpha: 0.25 * fadeAlpha })
          .stroke({ color: 0xfacc15, width: Math.max(1.8, 2.6 * scale), alpha: fadeAlpha });
      }
      addGfx.circle(ox + 16 * scale, oy, (26 + t * 28) * scale).stroke({ color: 0xfef08a, width: Math.max(1.8, 2.8 * scale * (1 - t)), alpha: fadeAlpha });
    } else {
      const cx = toScreenX(96);
      const cy = toScreenY(124);
      addGfx.circle(cx, cy, 82 * scale).fill({ color: 0x581c87, alpha: 0.38 * fadeAlpha });
      for (const tgt of targets) {
        strokeLineSafe(addGfx, tgt.x - 10 * scale, tgt.y - 16 * scale, tgt.x + 10 * scale, tgt.y + 8 * scale, {
          color: 0xf43f5e,
          width: Math.max(1.6, 2.4 * scale),
          alpha: fadeAlpha,
        });
        strokeLineSafe(addGfx, tgt.x + 10 * scale, tgt.y - 16 * scale, tgt.x - 10 * scale, tgt.y + 8 * scale, {
          color: 0xf43f5e,
          width: Math.max(1.6, 2.4 * scale),
          alpha: fadeAlpha,
        });
      }
    }
    return;
  }

  // Skill 3: Boss Calamity Ultimates
  const sweepT = Math.min(1, vfx.age / 0.34);
  if (vfx.element === 'Fire') {
    const headX = ox + (leftEdgeX - ox) * sweepT;
    const waveLen = Math.max(42 * scale, ox - headX);
    const layers = [
      { col: 0xdc2626, w: 38, a: 0.62 },
      { col: 0xfb923c, w: 22, a: 0.85 },
      { col: 0xfef08a, w: 8, a: 0.96 },
    ];
    for (const l of layers) {
      addGfx.beginPath();
      for (let s = 0; s <= 14; s++) {
        const frac = s / 14;
        const px = ox - waveLen * frac;
        const py = oy + Math.sin(frac * Math.PI * 2.6 - vfx.age * 20) * 18 * scale;
        if (s === 0) addGfx.moveTo(px, py);
        else addGfx.lineTo(px, py);
      }
      addGfx.stroke({ color: l.col, width: Math.max(2, l.w * scale * fadeAlpha), alpha: l.a * fadeAlpha, cap: 'round' });
    }
    const magR = (28 + t * 68) * scale;
    addGfx.beginPath().ellipse(toScreenX(96), toScreenY(134), magR, magR * 0.36).stroke({ color: 0xf97316, width: Math.max(2.5, 4.8 * scale * fadeAlpha), alpha: fadeAlpha });
  } else if (vfx.element === 'Water') {
    const crestX = ox + (leftEdgeX - ox) * sweepT;
    addGfx
      .beginPath()
      .moveTo(ox + 20 * scale, toScreenY(164))
      .lineTo(crestX - 24 * scale, toScreenY(164))
      .quadraticCurveTo(crestX - 18 * scale, toScreenY(72), crestX + 26 * scale, toScreenY(52))
      .quadraticCurveTo(crestX + 68 * scale, toScreenY(88), ox + 20 * scale, toScreenY(94))
      .closePath()
      .fill({ color: 0x38bdf8, alpha: 0.56 * fadeAlpha });
    strokeArcSafe(addGfx, crestX + 12 * scale, toScreenY(86), 34 * scale, Math.PI * 0.85, Math.PI * 1.65, {
      color: 0xffffff,
      width: Math.max(2.5, 4 * scale * fadeAlpha),
      alpha: fadeAlpha,
    });
  } else if (vfx.element === 'Wind') {
    const centers = [toScreenX(76), toScreenX(128)];
    for (let h = 0; h < centers.length; h++) {
      const hx = centers[h] + Math.sin(vfx.age * 11 + h * 2) * 14 * scale;
      for (let ring = 0; ring < 8; ring++) {
        const frac = ring / 7;
        const ry = toScreenY(158) - frac * 110 * scale;
        const rw = (12 + frac * 32) * scale;
        addGfx.ellipse(hx, ry, rw, rw * 0.28).stroke({ color: ring % 2 === 0 ? 0x10b981 : 0xa7f3d0, width: Math.max(1.8, (2 + frac * 2) * scale * fadeAlpha), alpha: fadeAlpha });
      }
    }
  } else if (vfx.element === 'Light') {
    const beamEndX = ox + (leftEdgeX - ox) * sweepT;
    const beamH = 42 * scale * (1 + Math.sin(vfx.age * 45) * 0.12) * fadeAlpha;
    const w = Math.max(0, ox - beamEndX);
    addGfx.rect(beamEndX, oy - beamH, w, beamH * 2).fill({ color: 0xf59e0b, alpha: 0.48 * fadeAlpha });
    addGfx.rect(beamEndX, oy - beamH * 0.5, w, beamH).fill({ color: 0xfef08a, alpha: 0.78 * fadeAlpha });
    addGfx.rect(beamEndX, oy - beamH * 0.25, w, beamH * 0.5).fill({ color: 0xffffff, alpha: 0.96 * fadeAlpha });
    addGfx.circle(ox, oy, 44 * scale).fill({ color: 0xfacc15, alpha: 0.55 * fadeAlpha });
  } else {
    const bhX = toScreenX(118);
    const bhY = toScreenY(96);
    const bhR = (22 + Math.sin(t * Math.PI) * 44) * scale;
    addGfx.circle(bhX, bhY, bhR * 1.65).fill({ color: 0x6d28d9, alpha: 0.45 * fadeAlpha });
    addGfx.circle(bhX, bhY, bhR * 0.95).fill({ color: 0xc084fc, alpha: 0.65 * fadeAlpha });
    normGfx.circle(bhX, bhY, bhR * 0.52).fill({ color: 0x070210, alpha: 0.92 * fadeAlpha });
    normGfx.circle(bhX, bhY, bhR * 0.52).stroke({ color: 0xf43f5e, width: Math.max(2, 2.8 * scale), alpha: fadeAlpha });
    for (const tgt of targets) {
      const spikeH = 52 * scale * sweepT;
      addGfx
        .poly([tgt.x - 10 * scale, tgt.y + 18 * scale, tgt.x, tgt.y + 18 * scale - spikeH, tgt.x + 10 * scale, tgt.y + 18 * scale], true)
        .fill({ color: 0xa855f7, alpha: 0.75 * fadeAlpha })
        .stroke({ color: 0xf43f5e, width: Math.max(1.5, 2 * scale), alpha: fadeAlpha });
    }
  }
}

export const BattlefieldCanvas: React.FC<BattlefieldCanvasProps> = ({
  worldRef,
  stageBgUrl,
  stageIsBright = false,
  battleSpeed = 1,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageBgUrlRef = useRef<string | undefined>(stageBgUrl);
  const stageIsBrightRef = useRef<boolean>(stageIsBright);
  const battleSpeedRef = useRef<number>(battleSpeed);

  // Sync stage & speed props into refs without restarting the WebGL Application
  stageBgUrlRef.current = stageBgUrl;
  stageIsBrightRef.current = stageIsBright;
  battleSpeedRef.current = Math.max(1, Math.min(3, battleSpeed || 1));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let destroyed = false;
    let appInstance: Application | null = null;

    // Shared GPU white hit-flash shader filter (turns any opaque pixel pure #FFFFFF while keeping exact alpha)
    const whiteFlashFilter = new ColorMatrixFilter();
    whiteFlashFilter.matrix = [
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 1, 0,
    ];

    const initPixi = async () => {
      const app = new Application();
      await app.init({
        resizeTo: host,
        preference: 'webgl',
        backgroundAlpha: 0,
        resolution: Math.min(window.devicePixelRatio || 1, 1.5),
        antialias: false,
        autoDensity: true,
        powerPreference: 'high-performance',
      });

      if (destroyed) {
        app.destroy(true, { children: true, texture: false, textureSource: false });
        return;
      }

      appInstance = app;
      app.canvas.style.width = '100%';
      app.canvas.style.height = '100%';
      app.canvas.style.display = 'block';
      app.canvas.style.imageRendering = 'pixelated';
      host.innerHTML = '';
      host.appendChild(app.canvas);

      // ==================== SCENE GRAPH LAYERS ====================
      const bgLayer = new Container();
      const bgPrevTiling = new TilingSprite({ texture: Texture.EMPTY, width: 1, height: 1 });
      bgPrevTiling.alpha = 0;
      const bgActiveTiling = new TilingSprite({ texture: Texture.EMPTY, width: 1, height: 1 });
      bgActiveTiling.alpha = 0.95;
      const bgOverlayGfx = new Graphics();
      bgLayer.addChild(bgPrevTiling, bgActiveTiling, bgOverlayGfx);

      const dimGfx = new Graphics();
      const groundGfx = new Graphics();
      const afterimageLayer = new Container();
      const unitLayer = new Container();
      unitLayer.sortableChildren = true;

      // Dedicated additive GPU layers for 20-frame VFX sprite sheets + glowing skill Graphics
      const vfxAddSpriteLayer = new Container();
      const vfxAddGfx = new Graphics();
      vfxAddGfx.blendMode = 'add';
      const vfxNormalGfx = new Graphics();
      const popupLayer = new Container();

      app.stage.addChild(
        bgLayer,
        dimGfx,
        groundGfx,
        afterimageLayer,
        unitLayer,
        vfxAddSpriteLayer,
        vfxAddGfx,
        vfxNormalGfx,
        popupLayer
      );

      // Managed entity pools keyed by stable IDs (destroyed immediately when removed/dead!)
      const unitVisuals = new Map<string, UnitVisual>();
      const afterimageSprites = new Map<number, Sprite>();
      const vfxSheetSprites = new Map<string, Sprite>();
      const popupVisuals = new Map<number, PopupVisual>();

      let currentBgUrl: string | undefined = undefined;
      let bgFadeProgress = 1;
      let bgScrollX = 0;
      let currentScrollSpeed = 24;

      const fitBgTiling = (ts: TilingSprite, w: number, h: number, scrollX: number) => {
        if (!ts.texture || ts.texture === Texture.EMPTY || ts.texture.width <= 0 || ts.texture.height <= 0) {
          ts.visible = false;
          return;
        }
        ts.visible = true;
        const texW = ts.texture.width;
        const texH = ts.texture.height;
        const coverScale = Math.max(w / texW, h / texH);
        ts.width = w;
        ts.height = h;
        ts.position.set(0, 0);
        ts.tileScale.set(coverScale, coverScale);
        const tileW = Math.max(1, texW * coverScale);
        // Wrap cleanly in [-tileW, 0] to prevent floating-point drift over long AFK sessions
        const wrappedX = (((scrollX % tileW) + tileW) % tileW) - tileW;
        ts.tilePosition.x = wrappedX;
        // Anchor ground seamlessly to the bottom edge of the viewport
        ts.tilePosition.y = h - texH * coverScale;
      };

      const createUnitVisual = (): UnitVisual => {
        const root = new Container();
        const sprite = new Sprite(Texture.EMPTY);
        sprite.anchor.set(0.5, 0.5);

        const uiRoot = new Container();
        const hpGfx = new Graphics();
        const elemSprite = new Sprite(Texture.EMPTY);
        elemSprite.anchor.set(0, 1);

        const nameText = new Text({
          text: '',
          style: {
            fontFamily: '"Chakra Petch", "IBM Plex Sans Thai", sans-serif',
            fontSize: 12,
            fontWeight: '700',
            fill: 0xf8fafc,
            stroke: { color: 0x080b14, width: 3 },
          },
        });
        nameText.anchor.set(0.5, 1);

        const starsText = new Text({
          text: '',
          style: {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: 10,
            fontWeight: '800',
            fill: 0xfbbf24,
            stroke: { color: 0x0f0a04, width: 2.5 },
          },
        });
        starsText.anchor.set(0.5, 1);

        const statusText = new Text({
          text: '',
          style: {
            fontFamily: '"Chakra Petch", "IBM Plex Sans Thai", sans-serif',
            fontSize: 9,
            fontWeight: '800',
            fill: 0xfb7185,
            stroke: { color: 0x080b14, width: 2.5 },
          },
        });
        statusText.anchor.set(0.5, 1);

        const statusBadgesRow = new Container();
        const statusBadges: StatusBadgeVisual[] = [];
        for (let bi = 0; bi < MAX_STATUS_BADGES; bi++) {
          const bRoot = new Container();
          bRoot.visible = false;
          const bg = new Graphics();
          const iconSprite = new Sprite(Texture.EMPTY);
          iconSprite.anchor.set(0.5, 0.5);
          const turnText = new Text({
            text: '',
            style: {
              fontFamily: '"Chakra Petch", sans-serif',
              fontSize: 8,
              fontWeight: '900',
              fill: 0xffffff,
              stroke: { color: 0x020617, width: 2.5 },
            },
          });
          turnText.anchor.set(1, 1);
          bRoot.addChild(bg, iconSprite, turnText);
          statusBadgesRow.addChild(bRoot);
          statusBadges.push({ root: bRoot, bg, iconSprite, turnText, lastKey: '' });
        }

        uiRoot.addChild(hpGfx, statusBadgesRow, elemSprite, nameText, starsText, statusText);
        root.addChild(sprite, uiRoot);
        unitLayer.addChild(root);

        return {
          root,
          sprite,
          uiRoot,
          hpGfx,
          elemSprite,
          nameText,
          starsText,
          statusText,
          statusBadgesRow,
          statusBadges,
          lastName: '',
          lastFontSize: 0,
          lastNameColor: 0xf8fafc,
          lastStars: 0,
          lastStatus: '',
          lastStatusColor: 0xfb7185,
          lastElem: null,
        };
      };

      const createPopupVisual = (pop: FloatingDamagePopup, scale: number): PopupVisual => {
        const root = new Container();
        const dmgFontSize = Math.max(12, Math.round((pop.isCrit ? 7.6 : 5.6) * scale));
        const mainStr = pop.isHeal
          ? `+${pop.damage}`
          : pop.isCrit
            ? `คริ! -${pop.damage}`
            : `-${pop.damage}`;

        const mainText = new Text({
          text: mainStr,
          style: {
            fontFamily: '"Silkscreen", "Chakra Petch", monospace',
            fontSize: dmgFontSize,
            fontWeight: '800',
            fill: pop.isHeal ? 0x4ade80 : pop.isCrit ? 0xfde047 : 0xffffff,
            stroke: { color: 0x090c14, width: 3 },
          },
        });
        mainText.anchor.set(0.5, 1);
        root.addChild(mainText);

        let skillText: Text | null = null;
        if (pop.skillLabel) {
          const skillSize = Math.max(9, Math.round(4.4 * scale));
          skillText = new Text({
            text: pop.skillLabel,
            style: {
              fontFamily: '"Chakra Petch", "IBM Plex Sans Thai", sans-serif',
              fontSize: skillSize,
              fontWeight: '800',
              fill: 0x38bdf8,
              stroke: { color: 0x090c14, width: 2.5 },
            },
          });
          skillText.anchor.set(0.5, 1);
          skillText.position.set(0, -dmgFontSize - 1);
          root.addChild(skillText);
        }

        let noteText: Text | null = null;
        if (pop.elementNote) {
          const isAdvantage = pop.elementNote.includes('แพ้ทาง');
          const isResist = pop.elementNote.includes('ต้านทาน');
          const noteSize = Math.max(9, Math.round((isAdvantage ? 4.8 : 4.0) * scale));
          noteText = new Text({
            text: pop.elementNote,
            style: {
              fontFamily: '"Chakra Petch", "IBM Plex Sans Thai", sans-serif',
              fontSize: noteSize,
              fontWeight: isAdvantage ? '800' : '700',
              fill: isAdvantage ? 0xfb923c : isResist ? 0x94a3b8 : 0xe9d5ff,
              stroke: { color: 0x090c14, width: 2.5 },
            },
          });
          noteText.anchor.set(0.5, 0);
          noteText.position.set(0, 2);
          root.addChild(noteText);
        }

        popupLayer.addChild(root);
        return { root, mainText, skillText, noteText };
      };

      // ==================== GPU 60 FPS PIXI TICKER LOOP (DECOUPLED FROM REACT) ====================
      app.ticker.add((ticker) => {
        if (destroyed) return;
        const world = worldRef.current;
        if (!world) return;

        const dtSec = Math.min(0.05, ticker.deltaMS / 1000) * battleSpeedRef.current;
        const stageW = Math.max(1, app.screen.width);
        const stageH = Math.max(1, app.screen.height);

        // Logical 360x180 world -> screen coordinate mapping + screen shake
        let shakeX = 0;
        let shakeY = 0;
        if (world.screenShakeTimer > 0) {
          const mag = world.screenShakeIntensity;
          shakeX = Math.round((Math.random() - 0.5) * 2 * mag);
          shakeY = Math.round((Math.random() - 0.5) * 2 * mag);
        }

        const scale = Math.min(stageW / WORLD_W, stageH / WORLD_H);
        const drawW = Math.round(WORLD_W * scale);
        const drawH = Math.round(WORLD_H * scale);
        const offsetX = Math.round((stageW - drawW) * 0.5);
        const offsetY = Math.round(stageH - drawH);

        const toScreenX = (wx: number) => offsetX + (wx + shakeX) * scale;
        const toScreenY = (wy: number) => offsetY + (wy + shakeY) * scale;

        // 0. GPU Stage Parallax Scrolling Background (PIXI.TilingSprite + smooth crossfade)
        const targetBgUrl = stageBgUrlRef.current;
        if (targetBgUrl) {
          const nextTex = getCachedPixiTexture(targetBgUrl);
          if (nextTex && targetBgUrl !== currentBgUrl) {
            if (bgActiveTiling.texture !== Texture.EMPTY) {
              bgPrevTiling.texture = bgActiveTiling.texture;
              bgPrevTiling.alpha = 0.95;
              bgFadeProgress = 0;
            } else {
              bgFadeProgress = 1;
            }
            bgActiveTiling.texture = nextTex;
            currentBgUrl = targetBgUrl;
          } else if (nextTex && bgActiveTiling.texture === Texture.EMPTY) {
            bgActiveTiling.texture = nextTex;
            currentBgUrl = targetBgUrl;
          }
        }
        if (bgFadeProgress < 1) {
          bgFadeProgress = Math.min(1, bgFadeProgress + dtSec * 2.2);
          bgActiveTiling.alpha = 0.95 * bgFadeProgress;
          bgPrevTiling.alpha = 0.95 * (1 - bgFadeProgress);
        } else {
          bgActiveTiling.alpha = 0.95;
          bgPrevTiling.alpha = 0;
        }

        // Dynamic parallax scroll speed driven by party pace (sprint on wave clear/stage run, smooth drift in combat)
        let aliveHeroCount = 0;
        let aliveEnemyCount = 0;
        let anyHeroDashing = false;
        let anyHeroStageRunning = world.stageRunTimer > 0;
        for (const h of world.heroes) {
          if (h.hp > 0) {
            aliveHeroCount += 1;
            if (h.state === 'STAGE_RUN') {
              anyHeroStageRunning = true;
            } else if (h.state === 'DASH_IN' || h.state === 'DASH_BACK') {
              anyHeroDashing = true;
            }
          }
        }
        for (const e of world.enemies) {
          if (e.hp > 0) aliveEnemyCount += 1;
        }

        let targetScrollSpeed = 0;
        if (aliveHeroCount === 0 || world.pendingWaveOutcome === 'LOSE') {
          targetScrollSpeed = 0;
        } else if (world.pendingWaveOutcome === 'WIN' || aliveEnemyCount === 0) {
          // Heroes advancing to the next wave: fast leftward scroll
          targetScrollSpeed = Math.max(145, 76 * scale);
        } else if (anyHeroStageRunning) {
          // Synchronized Stage / Wave Transition Run: fast leftward scroll as party sprints into combat
          targetScrollSpeed = Math.max(165, 86 * scale);
        } else if (world.waveElapsed < 0.45) {
          // Smooth arrival deceleration right as the next wave enters
          const arrivalFrac = 1 - Math.max(0, world.waveElapsed) / 0.45;
          targetScrollSpeed = Math.max(26, 14 * scale) + arrivalFrac * Math.max(96, 50 * scale);
        } else if (world.ultDimTimer > 0) {
          // Slow dramatic drift during UR Ultimate spotlight
          targetScrollSpeed = Math.max(6, 3.5 * scale);
        } else if (anyHeroDashing) {
          // Brisk forward motion when heroes dash into melee
          targetScrollSpeed = Math.max(36, 19 * scale);
        } else {
          // Gentle continuous parallax combat drift
          targetScrollSpeed = Math.max(22, 11.5 * scale);
        }

        currentScrollSpeed += (targetScrollSpeed - currentScrollSpeed) * Math.min(1, dtSec * 6.5);
        bgScrollX -= currentScrollSpeed * dtSec;

        fitBgTiling(bgPrevTiling, stageW, stageH, bgScrollX);
        fitBgTiling(bgActiveTiling, stageW, stageH, bgScrollX);

        // Subtle atmospheric darkening veil for crisp HUD & combat readability
        bgOverlayGfx.clear();
        const isBright = stageIsBrightRef.current;
        bgOverlayGfx.beginPath().rect(0, 0, stageW, stageH).fill({ color: 0x080b14, alpha: isBright ? 0.16 : 0.34 });
        bgOverlayGfx.beginPath().rect(0, stageH * 0.62, stageW, stageH * 0.38).fill({ color: 0x080b14, alpha: isBright ? 0.22 : 0.36 });

        // Clear ALL frame Graphics buffers cleanly before drawing this frame
        dimGfx.clear();
        groundGfx.clear();
        vfxAddGfx.clear();
        vfxNormalGfx.clear();

        // PASS 0: Dramatic UR Ultimate Battlefield Dim
        if (world.ultDimTimer > 0) {
          const elapsed = world.ultDimDuration - world.ultDimTimer;
          const fadeIn = Math.min(1, elapsed / 0.1);
          const fadeOut = Math.min(1, world.ultDimTimer / 0.24);
          dimGfx.rect(0, 0, stageW, stageH).fill({ color: 0x050512, alpha: 0.58 * fadeIn * fadeOut });
        }

        // Gather active units for 2.5D rendering
        const allUnits: CombatUnit[] = [...world.heroes, ...world.enemies];
        const activeUnitIds = new Set<string>();

        // PASS 1A & 1C: Ground Shadows, Magic Circles, Auras & Unit Sprites
        for (const unit of allUnits) {
          const isDead = unit.hp <= 0;
          if (isDead && unit.isEnemy) continue;

          activeUnitIds.add(unit.unitId);

          const isStageRunning = unit.state === 'STAGE_RUN' && !isDead;
          const breathRate = unit.isElementalRaidBoss ? 2.4 : 3.8;
          const breathScaleY =
            unit.state === 'IDLE' && !isDead
              ? 1 + Math.sin(unit.idlePhase * breathRate) * (unit.isElementalRaidBoss ? 0.036 : 0.032)
              : isStageRunning
                ? 1 + Math.sin(unit.idlePhase * 28) * 0.04
                : 1;
          const victoryHop =
            unit.state === 'VICTORY' ? -Math.abs(Math.sin(unit.idlePhase * 8.5)) * 4 : 0;
          const stageRunHop = isStageRunning
            ? -Math.abs(Math.sin(unit.idlePhase * 14)) * 2.8
            : 0;
          const stageRunFrac =
            world.stageRunDuration > 0
              ? Math.max(0, Math.min(1, world.stageRunTimer / world.stageRunDuration))
              : 0;
          const enemySlideOffsetX =
            unit.isEnemy && stageRunFrac > 0 ? Math.pow(stageRunFrac, 1.35) * 72 : 0;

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

          const visualX = unit.x + unit.hitJitterX + unit.rangedRecoilX + enemySlideOffsetX;
          const sx = toScreenX(visualX);
          const sy = toScreenY(unit.y + victoryHop + stageRunHop);
          const footY = toScreenY(
            unit.y + unit.spriteDrawSize * (unit.isElementalRaidBoss ? 0.44 : 0.42)
          );
          const unitPixelH = unit.spriteDrawSize * scale * ultScale;
          const elemHex = hexToNum(ELEMENT_INFO[unit.element].colorHex, 0x38bdf8);

          // Spinning Magic Circle during Ultimate WINDUP
          if (!isDead && unit.state === 'WINDUP' && unit.isUltimateStrike) {
            const progress = 1 - Math.max(0, unit.stateTimer / Math.max(0.05, unit.stateDuration));
            drawSpinningMagicCirclePixi(
              groundGfx,
              sx,
              footY,
              (unit.isElementalRaidBoss ? 52 : 34) * scale,
              unit.idlePhase * 6.5,
              elemHex,
              progress
            );
          }

          // Grounded ellipse shadow under feet (clean fill only for heroes; boss ring reserved for enemy bosses)
          const runShadowPulse = isStageRunning ? 0.9 + Math.abs(Math.cos(unit.idlePhase * 14)) * 0.18 : 1;
          const shadowRx = (unit.isElementalRaidBoss ? 52 : unit.isBoss ? 24 : 15) * scale * ultScale * runShadowPulse;
          const shadowRy = (unit.isElementalRaidBoss ? 11.5 : unit.isBoss ? 5.5 : 3.8) * scale * ultScale;
          groundGfx.beginPath().ellipse(sx, footY, shadowRx, shadowRy).fill({
            color: unit.isElementalRaidBoss
              ? elemHex
              : unit.isBoss
                ? 0xf43f5e
                : unit.isEnemy
                  ? 0x8b1c48
                  : 0x0f172a,
            alpha: unit.isElementalRaidBoss ? 0.3 : unit.isBoss ? 0.34 : unit.isEnemy ? 0.3 : 0.55,
          });

          if (unit.isBoss) {
            const enrageBoost = unit.isElementalRaidBoss ? unit.bossEnrageTier * 0.9 : 0;
            groundGfx.beginPath().ellipse(sx, footY, shadowRx, shadowRy).stroke({
              color:
                unit.isElementalRaidBoss && unit.bossEnrageTier >= 1
                  ? 0xf43f5e
                  : unit.isBoss && !unit.isElementalRaidBoss
                    ? 0xfb7185
                    : elemHex,
              width: Math.max(1.5, (scale * 0.85 + enrageBoost) * 1.15),
              alpha: 0.9,
            });
          }

          // Active Turn subtle pulsing floor diamond under the unit currently executing its turn
          if (!isDead && world.activeTurnUnitId === unit.unitId) {
            const pulse = 0.72 + Math.sin(unit.idlePhase * 9) * 0.25;
            const markColor = unit.isEnemy ? 0xf43f5e : 0xfacc15;
            const dY = footY + shadowRy + 3.5 * scale;
            const dSize = Math.max(3, 3.6 * scale);
            groundGfx
              .beginPath()
              .poly([sx, dY - dSize, sx + dSize * 1.25, dY, sx, dY + dSize * 0.7, sx - dSize * 1.25, dY], true)
              .fill({ color: markColor, alpha: pulse });
          }

          // Goku (God) subtle rising crimson-gold pixel embers (no stray circle/ellipse outline)
          if (!isDead && !unit.isEnemy && unit.heroId === 'GokuGod') {
            const t = unit.idlePhase;
            for (let p = 0; p < 5; p++) {
              const cycle = (t * 0.95 + p * 0.2) % 1;
              const px = sx + Math.sin(t * 4.2 + p * 1.9) * 14 * scale;
              const py = footY - cycle * 34 * scale;
              const pSize = Math.max(1.5, (2.2 - cycle * 0.8) * scale);
              vfxAddGfx.beginPath().rect(px, py, pSize, pSize).fill({ color: p % 2 === 0 ? 0xfef08a : 0xef4444, alpha: Math.sin(cycle * Math.PI) * 0.85 });
            }
          }

          // Kaelth dark-violet void aura particles & glowing cyan-violet slash VFX
          if (!isDead && !unit.isEnemy && unit.heroId === 'kaelth') {
            const t = unit.idlePhase;
            // Subtle rising dark-violet & cyan-violet void motes
            for (let p = 0; p < 6; p++) {
              const cycle = (t * 0.88 + p * 0.166) % 1;
              const px = sx + Math.sin(t * 3.4 + p * 1.8) * 15 * scale;
              const py = footY - cycle * 38 * scale;
              const pSize = Math.max(1.4, (2.3 - cycle * 0.9) * scale);
              const moteColor = p % 3 === 0 ? 0x38bdf8 : p % 3 === 1 ? 0xa855f7 : 0x6d28d9;
              vfxAddGfx
                .beginPath()
                .rect(px, py, pSize, pSize)
                .fill({ color: moteColor, alpha: Math.sin(cycle * Math.PI) * 0.82 });
            }

            // Glowing cyan-violet crescent slash burst during WINDUP / STRIKE
            if (unit.state === 'STRIKE' || unit.state === 'WINDUP') {
              const prog =
                unit.stateDuration > 0
                  ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration))
                  : 0.5;
              const dir = unit.facing === 'left' ? -1 : 1;
              const slashCx = sx + dir * (14 + prog * 18) * scale;
              const slashCy = footY - unitPixelH * 0.52;
              const slashR = (20 + prog * 18) * scale;
              const slashAlpha = Math.sin(prog * Math.PI) * (unit.isUltimateStrike ? 0.98 : 0.85);
              const startA = dir > 0 ? -1.15 : Math.PI - 1.15;
              const endA = dir > 0 ? 1.05 : Math.PI + 1.05;

              // Outer violet crescent aura
              vfxAddGfx
                .beginPath()
                .arc(slashCx, slashCy, slashR, startA, endA)
                .stroke({
                  color: 0x8b5cf6,
                  width: Math.max(3, (6.5 - prog * 2.5) * scale),
                  alpha: slashAlpha * 0.72,
                });
              // Inner bright cyan-white void blade core
              vfxAddGfx
                .beginPath()
                .arc(slashCx + dir * 2 * scale, slashCy, slashR * 0.92, startA + 0.12, endA - 0.12)
                .stroke({
                  color: 0x38bdf8,
                  width: Math.max(1.8, (3.2 - prog * 1.1) * scale),
                  alpha: slashAlpha,
                });
            }
          }

          // Lunaria swirling violet petal-and-void aura particles & twilight slash VFX
          if (!isDead && !unit.isEnemy && unit.heroId === 'lunaria') {
            const t = unit.idlePhase;
            // Swirling crystal-violet flower petals drifting upward around Lunaria
            for (let p = 0; p < 7; p++) {
              const cycle = (t * 0.78 + p * 0.143) % 1;
              const swirlAngle = t * 2.6 + p * 1.35;
              const px = sx + Math.cos(swirlAngle) * (12 + cycle * 9) * scale;
              const py = footY - cycle * 40 * scale + Math.sin(swirlAngle) * 2.5 * scale;
              const pW = Math.max(1.6, (2.8 - cycle * 0.9) * scale);
              const pH = Math.max(1.2, (1.6 - cycle * 0.4) * scale);
              const petalColor = p % 3 === 0 ? 0xf0abfc : p % 3 === 1 ? 0xc084fc : 0x7e22ce;
              vfxAddGfx
                .beginPath()
                .ellipse(px, py, pW, pH)
                .fill({ color: petalColor, alpha: Math.sin(cycle * Math.PI) * 0.85 });
            }

            // Swirling violet-lavender petal crescent slash burst during WINDUP / STRIKE
            if (unit.state === 'STRIKE' || unit.state === 'WINDUP') {
              const prog =
                unit.stateDuration > 0
                  ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration))
                  : 0.5;
              const dir = unit.facing === 'left' ? -1 : 1;
              const slashCx = sx + dir * (13 + prog * 20) * scale;
              const slashCy = footY - unitPixelH * 0.5;
              const slashR = (21 + prog * 20) * scale;
              const slashAlpha = Math.sin(prog * Math.PI) * (unit.isUltimateStrike ? 0.98 : 0.88);
              const startA = dir > 0 ? -1.3 : Math.PI - 1.3;
              const endA = dir > 0 ? 1.15 : Math.PI + 1.15;

              // Outer deep-violet eclipse wave
              vfxAddGfx
                .beginPath()
                .arc(slashCx, slashCy, slashR, startA, endA)
                .stroke({
                  color: 0x7e22ce,
                  width: Math.max(3.2, (7.0 - prog * 2.6) * scale),
                  alpha: slashAlpha * 0.78,
                });
              // Inner crystalline lavender-white edge
              vfxAddGfx
                .beginPath()
                .arc(slashCx + dir * 2 * scale, slashCy, slashR * 0.9, startA + 0.14, endA - 0.14)
                .stroke({
                  color: 0xe9d5ff,
                  width: Math.max(1.8, (3.1 - prog * 1.1) * scale),
                  alpha: slashAlpha,
                });
              // Bursting violet crystal petals along slash arc
              for (let bp = 0; bp < 5; bp++) {
                const a = startA + ((endA - startA) * (bp + 0.5)) / 5;
                const bpx = slashCx + Math.cos(a) * (slashR + 4 * scale);
                const bpy = slashCy + Math.sin(a) * (slashR + 4 * scale);
                vfxAddGfx
                  .beginPath()
                  .ellipse(bpx, bpy, 2.6 * scale, 1.4 * scale)
                  .fill({ color: bp % 2 === 0 ? 0xf5d0fe : 0xa855f7, alpha: slashAlpha * 0.92 });
              }
            }
          }

          // World Boss cosmic flame aura & roar shockwave
          if (!isDead && unit.isWorldBoss) {
            const t = unit.idlePhase;
            const centerY = footY - unitPixelH * 0.48;
            vfxAddGfx.beginPath().circle(sx, centerY, (52 + Math.sin(t * 4.5) * 6) * scale * ultScale).fill({ color: 0x9333ea, alpha: 0.22 });
            vfxAddGfx.beginPath().ellipse(sx, footY, (56 + Math.sin(t * 3.5) * 4) * scale, 12 * scale).stroke({ color: 0xd946ef, width: Math.max(2, 2.2 * scale), alpha: 0.58 });
            if (unit.state === 'STRIKE' || unit.state === 'WINDUP') {
              const roarProg = unit.stateDuration > 0 ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration)) : 0.5;
              vfxAddGfx.beginPath().circle(sx, centerY, (28 + roarProg * 78) * scale).stroke({
                color: unit.isUltimateStrike ? 0xf43f5e : 0xc026d3,
                width: Math.max(2, (4.8 - roarProg * 2.8) * scale),
                alpha: 1 - roarProg * 0.82,
              });
            }
            for (let p = 0; p < 12; p++) {
              const cycle = (t * 0.85 + p * 0.083) % 1;
              const px = sx + Math.sin(t * 3.1 + p * 1.4) * 42 * scale;
              const py = footY - cycle * unitPixelH * 1.05;
              const pSize = Math.max(2, (3.4 - cycle * 1.4) * scale);
              vfxAddGfx.beginPath().rect(px, py, pSize, pSize).fill({
                color: p % 3 === 0 ? 0xf43f5e : p % 3 === 1 ? 0xc026d3 : 0xfbbf24,
                alpha: Math.sin(cycle * Math.PI) * 0.88,
              });
            }
          }

          // Phase 4 Boss Mechanic visual telegraphs (Dragon Charging & Ancient King Phase 2)
          if (!isDead && unit.isBoss && !unit.isWorldBoss) {
            const t = unit.idlePhase;
            const bossY = sy - (ultScale - 1) * unit.spriteDrawSize * 0.32 * scale;
            if (unit.isBossCharging) {
              const chargeR = (30 + Math.sin(t * 9) * 5) * scale;
              vfxAddGfx.beginPath().circle(sx, bossY, chargeR).stroke({
                color: 0xf97316,
                width: Math.max(2, 2.4 * scale),
                alpha: 0.78,
              });
              vfxAddGfx.beginPath().ellipse(sx, footY, 34 * scale, 8 * scale).fill({
                color: 0xf97316,
                alpha: 0.22 + Math.sin(t * 8) * 0.08,
              });
            }
            if (unit.bossPhase === 2) {
              const p2R = (28 + Math.sin(t * 6) * 4) * scale;
              vfxAddGfx.beginPath().circle(sx, bossY, p2R).fill({ color: 0xd946ef, alpha: 0.16 });
              vfxAddGfx.beginPath().ellipse(sx, footY, 34 * scale, 8 * scale).stroke({
                color: 0xe879f9,
                width: Math.max(1.8, 2 * scale),
                alpha: 0.65,
              });
            }
          }

          // Get or create GPU UnitVisual
          let uv = unitVisuals.get(unit.unitId);
          if (!uv) {
            uv = createUnitVisual();
            unitVisuals.set(unit.unitId, uv);
          }

          // 2.5D depth sorting
          const ultBoost = unit.isUltimateStrike && unit.state !== 'IDLE' ? 2000 : 0;
          const actBoost =
            unit.state === 'DASH_IN' ||
            unit.state === 'STRIKE' ||
            unit.state === 'FOLLOW_THROUGH' ||
            unit.state === 'DASH_BACK'
              ? 1000
              : 0;
          uv.root.zIndex = ultBoost + actBoost + unit.y;

          const col = resolveUnitSpriteCol(unit);
          const drawY = unit.isElementalRaidBoss
            ? footY - unitPixelH * 0.48
            : sy - (ultScale - 1) * unit.spriteDrawSize * 0.32 * scale;

          // Resolve exact frame Texture from preloaded Pixi Texture Cache
          let frameTex: Texture | null = null;
          let targetW = unitPixelH;
          let targetH = unitPixelH;
          let anchorX = 0.5;
          let facingFlip = unit.facing === 'left' ? -1 : 1;
          let spriteOffsetX = 0;
          let spriteOffsetY = 0;

          if (unit.isWorldBoss) {
            const isCastingUlt =
              unit.isUltimateStrike ||
              ((unit.state === 'WINDUP' || unit.state === 'STRIKE') && unit.castKind === 'ULTIMATE');
            const isClawAttack =
              unit.state === 'STRIKE' ||
              unit.state === 'DASH_IN' ||
              unit.state === 'FOLLOW_THROUGH' ||
              (unit.state === 'WINDUP' && unit.castKind !== 'ULTIMATE');
            const isHitRecoil = unit.hitJitterTimer > 0 && !isCastingUlt && !isClawAttack;
            const animProg =
              unit.stateDuration > 0
                ? Math.max(0, Math.min(0.999, 1 - unit.stateTimer / unit.stateDuration))
                : 0;

            let rowIdx = 0;
            let frameCol = 0;
            if (isCastingUlt) {
              rowIdx = 2;
              frameCol = unit.state === 'WINDUP' ? Math.min(3, Math.floor(animProg * 4)) : Math.floor(unit.idlePhase * 16) % 4;
            } else if (isClawAttack) {
              rowIdx = 1;
              frameCol = unit.state === 'STRIKE' ? Math.min(3, Math.floor(animProg * 4)) : Math.floor(unit.idlePhase * 17) % 4;
            } else if (isHitRecoil) {
              rowIdx = 3;
              frameCol = Math.floor(unit.idlePhase * 16) % 4;
            } else {
              rowIdx = 0;
              frameCol = Math.floor(unit.idlePhase * 14) % 4;
            }
            frameTex = getWorldBossFrameTexture(rowIdx, frameCol);
            targetW = unitPixelH * 1.15;
            targetH = unitPixelH * 1.15;
            facingFlip = 1; // World Boss sprite naturally faces left
            spriteOffsetY = Math.sin(unit.idlePhase * 2.6) * 2.4 * scale;
            spriteOffsetX =
              isClawAttack && unit.state === 'STRIKE'
                ? -10 * scale
                : isCastingUlt
                  ? -4 * scale
                  : unit.state === 'WINDUP'
                    ? 4 * scale
                    : 0;
          } else if (unit.isElementalRaidBoss && unit.bossElement) {
            const bossFrame = getElementalBossFrameTexture(unit.bossElement, col);
            if (bossFrame) {
              frameTex = bossFrame.texture;
              anchorX = bossFrame.bodyAnchor;
              let dh = unitPixelH;
              let dw = dh * bossFrame.aspect;
              const maxW = unitPixelH * 1.38;
              if (dw > maxW) {
                const ratio = maxW / dw;
                dw *= ratio;
                dh *= ratio;
              }
              targetW = dw;
              targetH = dh;
              facingFlip = -1; // Boss sheets face right -> flip left
            }
          }

          if (!frameTex) {
            const animProgress =
              unit.stateDuration > 0
                ? Math.max(0, Math.min(1, 1 - unit.stateTimer / unit.stateDuration))
                : 0;
            const heroFrame = getHeroFrameTexture(unit.spriteRow, col, {
              animTimeSec: unit.idlePhase,
              animProgress,
              isUltimate: unit.isUltimateStrike || unit.castKind === 'SKILL',
              isDead,
              whiteFlash: unit.hitFlashTimer > 0,
            });
            if (heroFrame) {
              frameTex = heroFrame.texture;
              anchorX = heroFrame.bodyAnchor;
              targetH = unitPixelH * heroFrame.renderScale;
              targetW = targetH * heroFrame.aspect;
              facingFlip = unit.facing === 'left' ? -1 : 1;
            }
          }

          if (frameTex && frameTex.width > 0 && frameTex.height > 0) {
            uv.sprite.visible = true;
            if (uv.sprite.texture !== frameTex) {
              uv.sprite.texture = frameTex;
            }
            uv.sprite.anchor.set(anchorX, 0.5);
            const sxMag = targetW / frameTex.width;
            const syMag = (targetH * breathScaleY) / frameTex.height;
            uv.sprite.scale.set(sxMag * facingFlip, syMag);
            uv.sprite.rotation = isStageRunning ? 0.08 * facingFlip : 0;
            const breathShiftY = (1 - breathScaleY) * targetH * 0.5;
            uv.sprite.position.set(Math.round(sx + spriteOffsetX), Math.round(drawY + spriteOffsetY + breathShiftY));
            uv.sprite.alpha = isDead ? 0.28 : 1;
            uv.sprite.tint = unit.bossTintOverrideHex
              ? hexToNum(unit.bossTintOverrideHex)
              : unit.isBoss || unit.isElementalRaidBoss || unit.isWorldBoss || !unit.isEnemy
                ? 0xffffff
                : 0xd8b4fe;
            uv.sprite.filters = unit.hitFlashTimer > 0 ? [whiteFlashFilter] : null;
          } else {
            uv.sprite.visible = false;
          }

          // Unit overhead HP bar, crisp graphical Status Icons (with compact corner turn count), element icon, Thai nameplate & stars
          const activeStatuses = StatusEffectManager.getActiveStatuses(unit);
          const visibleBadgeCount = Math.min(MAX_STATUS_BADGES, activeStatuses.length);
          const badgeSize = Math.max(16, Math.round((unit.isElementalRaidBoss ? 6.8 : 6.0) * scale));
          const badgeGap = Math.max(2, Math.round(0.9 * scale));
          const turnFontSize = Math.max(8, Math.round(badgeSize * 0.46));

          const updateStatusBadges = (rowBottomY: number) => {
            if (visibleBadgeCount === 0) {
              uv!.statusBadgesRow.visible = false;
              return 0;
            }
            uv!.statusBadgesRow.visible = true;
            const totalRowW = visibleBadgeCount * badgeSize + (visibleBadgeCount - 1) * badgeGap;
            const startX = -Math.round(totalRowW * 0.5);
            const rowTopY = Math.round(rowBottomY - badgeSize);
            uv!.statusBadgesRow.position.set(0, rowTopY);

            for (let bi = 0; bi < MAX_STATUS_BADGES; bi++) {
              const badge = uv!.statusBadges[bi];
              if (bi >= visibleBadgeCount) {
                badge.root.visible = false;
                continue;
              }
              const st = activeStatuses[bi];
              const meta = STATUS_EFFECT_META[st.type];
              badge.root.visible = true;
              badge.root.position.set(startX + bi * (badgeSize + badgeGap), 0);

              const turnLabel = `${st.duration}`;
              const badgeKey = `${st.type}|${st.duration}|${st.stacks}|${badgeSize}`;
              if (badge.lastKey !== badgeKey) {
                badge.lastKey = badgeKey;
                badge.bg.clear();
                badge.bg.beginPath();
                badge.bg
                  .roundRect(0, 0, badgeSize, badgeSize, 4)
                  .fill({ color: meta.bgColorNum, alpha: 0.95 })
                  .stroke({ color: meta.borderColorNum, width: 1.35 });
                // Crisp top/bottom Buff vs Debuff tint strip
                badge.bg.beginPath();
                if (meta.kind === 'BUFF') {
                  badge.bg.rect(2, 1, badgeSize - 4, 1.5).fill({ color: meta.colorNum, alpha: 0.95 });
                } else {
                  badge.bg.rect(2, badgeSize - 2.5, badgeSize - 4, 1.5).fill({ color: meta.borderColorNum, alpha: 0.95 });
                }

                badge.iconSprite.texture = getStatusIconTexture(st.type);
                const iconDim = Math.max(12, Math.round(badgeSize * 0.84));
                badge.iconSprite.width = iconDim;
                badge.iconSprite.height = iconDim;
                badge.iconSprite.position.set(Math.round(badgeSize * 0.5), Math.round(badgeSize * 0.5));

                badge.turnText.text = turnLabel;
                badge.turnText.style.fontSize = turnFontSize;
                badge.turnText.style.fill = st.stacks > 1 ? 0xfde047 : 0xffffff;
                badge.turnText.position.set(badgeSize - 0.5, badgeSize + 0.5);
              }
            }
            return badgeSize + 3;
          };

          const usesTopBossBar =
            unit.isElementalRaidBoss || (unit.isBoss && unit.spriteDrawSize >= 70 && !unit.isWorldBoss);
          if (usesTopBossBar) {
            uv.hpGfx.clear();
            uv.elemSprite.visible = false;
            uv.nameText.visible = false;
            uv.starsText.visible = false;
            uv.statusText.visible = false;
            if (visibleBadgeCount > 0) {
              uv.uiRoot.visible = true;
              const bossTopY = toScreenY(unit.y - unit.spriteDrawSize * 0.44);
              uv.uiRoot.position.set(Math.round(sx), Math.round(bossTopY));
              updateStatusBadges(0);
            } else {
              uv.statusBadgesRow.visible = false;
              uv.uiRoot.visible = false;
            }
          } else {
            uv.uiRoot.visible = true;
            uv.nameText.visible = true;
            const topY = toScreenY(unit.y - unit.spriteDrawSize * 0.54);
            const barW = Math.round((unit.isBoss ? 52 : 28) * scale);
            const barH = Math.max(4, Math.round((unit.isBoss ? 3.5 : 2.3) * scale));
            const hpPct = Math.max(0, Math.min(1, unit.hp / Math.max(1, unit.maxHP)));

            uv.uiRoot.position.set(Math.round(sx), Math.round(topY));

            const bx = -Math.round(barW * 0.5);
            const by = -barH - 2;
            uv.hpGfx.clear();
            uv.hpGfx.rect(bx - 1, by - 1, barW + 2, barH + 2).fill({ color: 0x090c14 });
            const hpW = Math.round(barW * hpPct);
            if (hpW > 0) {
              uv.hpGfx.rect(bx, by, hpW, barH).fill({
                color: unit.isEnemy ? (unit.isBoss ? 0xf43f5e : 0xef4444) : 0x22c55e,
              });
            }
            if (unit.shieldHp > 0) {
              const shieldPct = Math.max(0.05, Math.min(1, unit.shieldHp / Math.max(1, unit.maxHP)));
              const shieldW = Math.round(barW * shieldPct);
              uv.hpGfx.rect(bx + barW - shieldW, by, shieldW, barH).fill({ color: 0x5eead4 });
            }

            // Render pooled Status Effect icon badges with turn counters directly above the HP bar
            const badgeStackH = updateStatusBadges(by - 3);

            const fontSize = Math.max(10, Math.round((unit.isBoss ? 5.0 : 4.0) * scale));
            const nameColor = unit.isBoss ? 0xfcd34d : unit.isEnemy ? 0xe2e8f0 : 0xf8fafc;
            if (uv.lastName !== unit.nameThai || uv.lastFontSize !== fontSize || uv.lastNameColor !== nameColor) {
              uv.nameText.text = unit.nameThai;
              uv.nameText.style.fontSize = fontSize;
              uv.nameText.style.fill = nameColor;
              uv.lastName = unit.nameThai;
              uv.lastFontSize = fontSize;
              uv.lastNameColor = nameColor;
            }

            const textY = by - 3 - badgeStackH;
            const elemTex = getCachedPixiTexture(ELEMENT_ICON_URLS[unit.element]);
            const iconSize = Math.max(11, Math.round(fontSize * 1.15));
            const iconGap = 3;
            if (elemTex && elemTex.width > 0) {
              if (uv.lastElem !== unit.element || uv.elemSprite.texture !== elemTex) {
                uv.elemSprite.texture = elemTex;
                uv.lastElem = unit.element;
              }
              uv.elemSprite.visible = true;
              uv.elemSprite.width = iconSize;
              uv.elemSprite.height = iconSize;
              const textW = uv.nameText.width;
              const totalW = iconSize + iconGap + textW;
              uv.elemSprite.position.set(-totalW * 0.5, textY);
              uv.nameText.position.set(-totalW * 0.5 + iconSize + iconGap + textW * 0.5, textY);
            } else {
              uv.elemSprite.visible = false;
              uv.nameText.position.set(0, textY);
            }

            // Golden stars (★)
            const heroStars = !unit.isEnemy ? Math.min(5, Math.max(0, unit.stars ?? 0)) : 0;
            let nextOverheadY = textY - fontSize - 1;
            if (heroStars > 0) {
              uv.starsText.visible = true;
              const starSize = Math.max(9, Math.round(3.6 * scale));
              if (uv.lastStars !== heroStars || uv.starsText.style.fontSize !== starSize) {
                uv.starsText.text = '★'.repeat(heroStars);
                uv.starsText.style.fontSize = starSize;
                uv.lastStars = heroStars;
              }
              uv.starsText.position.set(0, nextOverheadY);
              nextOverheadY -= starSize + 1;
            } else {
              uv.starsText.visible = false;
            }

            // Legacy-only special flags (Slow / Blind / Silence / Anti-Heal) or Stage 1-1 Trial Guest tag
            const statusTags: string[] = [];
            if (unit.isTrialGuest) statusTags.push('★ TRIAL');
            if (unit.slowTimer > 0) statusTags.push('ช้า');
            if (unit.blindTimer > 0) statusTags.push('บอด');
            if (unit.silenceTimer > 0) statusTags.push('ใบ้');
            if (unit.antiHealTimer > 0) statusTags.push('ตัดฮีล');

            if (statusTags.length > 0) {
              const tagStr = statusTags.join('·');
              const tagColor = unit.isTrialGuest && statusTags.length === 1 ? 0xe9d5ff : 0xfb7185;
              const tagSize = Math.max(8, Math.round(3.4 * scale));
              uv.statusText.visible = true;
              if (
                uv.lastStatus !== tagStr ||
                uv.lastStatusColor !== tagColor ||
                uv.statusText.style.fontSize !== tagSize
              ) {
                uv.statusText.text = tagStr;
                uv.statusText.style.fill = tagColor;
                uv.statusText.style.fontSize = tagSize;
                uv.lastStatus = tagStr;
                uv.lastStatusColor = tagColor;
              }
              uv.statusText.position.set(0, nextOverheadY);
            } else {
              uv.statusText.visible = false;
            }
          }
        }

        // STRICT MEMORY CLEANUP: Destroy dead/removed unit DisplayObjects immediately!
        for (const [id, uv] of unitVisuals.entries()) {
          if (!activeUnitIds.has(id)) {
            uv.root.removeFromParent();
            uv.root.destroy({ children: true, texture: false, textureSource: false });
            unitVisuals.delete(id);
          }
        }

        // PASS 1B: Fading Dash Afterimages (immediately destroyed when expired)
        const activeGhostIds = new Set<number>();
        for (const ghost of world.afterimages) {
          activeGhostIds.add(ghost.id);
          let spr = afterimageSprites.get(ghost.id);
          if (!spr) {
            spr = new Sprite(Texture.EMPTY);
            spr.anchor.set(0.5, 0.5);
            if (ghost.isUltimate) spr.blendMode = 'add';
            afterimageLayer.addChild(spr);
            afterimageSprites.set(ghost.id, spr);
          }
          const t = Math.min(1, ghost.age / Math.max(0.01, ghost.maxLife));
          const alpha = (1 - t) * (ghost.isUltimate ? 0.68 : 0.45);
          const ghostH = ghost.drawSize * (ghost.isUltimate ? 1.1 : 1) * scale;
          const resolved = ghost.bossElement
            ? getElementalBossFrameTexture(ghost.bossElement, ghost.col)
            : getHeroFrameTexture(ghost.spriteRow, ghost.col, {
                animTimeSec: ghost.age * 3,
                isUltimate: ghost.isUltimate,
              });
          if (resolved && resolved.texture.width > 0) {
            spr.visible = true;
            spr.texture = resolved.texture;
            spr.anchor.set(resolved.bodyAnchor, 0.5);
            const dh = ghostH * resolved.renderScale;
            const dw = dh * resolved.aspect;
            const flip = ghost.facing === 'left' ? -1 : 1;
            spr.scale.set((dw / resolved.texture.width) * flip, dh / resolved.texture.height);
            spr.position.set(toScreenX(ghost.x), toScreenY(ghost.y));
            spr.alpha = alpha;
            spr.tint = hexToNum(ghost.color, 0xffffff);
          } else {
            spr.visible = false;
          }
        }
        for (const [id, spr] of afterimageSprites.entries()) {
          if (!activeGhostIds.has(id)) {
            spr.removeFromParent();
            spr.destroy({ texture: false, textureSource: false });
            afterimageSprites.delete(id);
          }
        }

        // PASS 2A: Hybrid 20-Frame Additive VFX Sprite Sheets (blendMode = 'add') + GPU Procedural Graphics
        const activeVfxKeys = new Set<string>();
        const enemyCenterX = toScreenX(272);
        const enemyCenterY = toScreenY(124);
        const rightEdgeX = Math.max(stageW + 24, toScreenX(WORLD_W + 20));

        for (const ult of world.massiveUlts) {
          const totalT = Math.min(1, ult.age / Math.max(0.05, ult.maxLife));
          const isFollowThrough = ult.age > ult.strikeDuration;
          const fadeAlpha = isFollowThrough
            ? Math.max(
                0,
                1 - (ult.age - ult.strikeDuration) / Math.max(0.05, ult.maxLife - ult.strikeDuration)
              )
            : 1;
          const frameIndex = Math.min(19, Math.floor(Math.min(0.999, Math.max(0, totalT)) * 20));
          const sheetUrl = resolveUltimateSheetUrl(ult.vfxType);

          if (sheetUrl) {
            const key = `ult_${ult.id}`;
            activeVfxKeys.add(key);
            let spr = vfxSheetSprites.get(key);
            if (!spr) {
              spr = new Sprite(Texture.EMPTY);
              spr.blendMode = 'add'; // GPU Additive Blending: pure #000000 black becomes invisible automatically!
              spr.anchor.set(0.5, 0.5);
              vfxAddSpriteLayer.addChild(spr);
              vfxSheetSprites.set(key, spr);
            }
            const tex = getVfxFrameTexture(sheetUrl, frameIndex, 5, 4);
            if (tex && tex.width > 0) {
              spr.visible = true;
              if (spr.texture !== tex) spr.texture = tex;
              const ox = toScreenX(ult.originX);
              const oy = toScreenY(ult.originY);

              let cx = enemyCenterX;
              let cy = enemyCenterY - 4 * scale;
              let drawW = 252 * scale;
              let drawH = drawW * (896 / 1200);

              if (ult.vfxType === 'HollowPurpleSphere') {
                const travelT = Math.min(1, ult.age / 0.24);
                cx = ox + (enemyCenterX + 18 * scale - ox) * travelT;
                cy = oy + (enemyCenterY - 4 * scale - oy) * travelT;
                drawW = 258 * scale;
                drawH = drawW * (896 / 1200);
              } else if (ult.vfxType === 'AutonomousKamehameha' || ult.vfxType === 'GodKamehamehaUltimate') {
                drawW = Math.max(210 * scale, rightEdgeX - ox + 16 * scale);
                drawH = 144 * scale;
                cx = ox - 12 * scale + drawW * 0.5;
                cy = ult.vfxType === 'GodKamehamehaUltimate' ? enemyCenterY - 4 * scale : oy;
              } else if (ult.vfxType === 'PhoenixAscension20F') {
                const sweepT = Math.min(1, totalT / 0.45);
                cx = ox + (enemyCenterX - ox) * (0.35 + 0.65 * sweepT);
                cy = enemyCenterY - (10 + Math.sin(totalT * Math.PI) * 14) * scale;
              } else if (ult.vfxType === 'CelestialScalesOfJudgment') {
                drawW = 264 * scale;
                drawH = drawW * (896 / 1200);
                cy = enemyCenterY - 14 * scale;
              }

              spr.width = drawW;
              spr.height = drawH;
              spr.position.set(cx, cy);
              spr.alpha = Math.min(1, fadeAlpha * 1.15);
            } else {
              spr.visible = false;
            }
          }

          // Goku (UI) 4 Silver Afterimage Clones during AutonomousKamehameha
          if (ult.vfxType === 'AutonomousKamehameha') {
            const ox = toScreenX(ult.originX);
            const oy = toScreenY(ult.originY);
            const dashSettle = Math.min(1, ult.age / 0.22);
            const cloneSpecs = [
              { dx: -64, dy: -10, alpha: 0.22 },
              { dx: -46, dy: 6, alpha: 0.34 },
              { dx: -29, dy: -5, alpha: 0.48 },
              { dx: -13, dy: 3, alpha: 0.62 },
            ];
            for (let cIdx = 0; cIdx < cloneSpecs.length; cIdx++) {
              const spec = cloneSpecs[cIdx];
              const cKey = `ui_clone_${ult.id}_${cIdx}`;
              activeVfxKeys.add(cKey);
              let cspr = vfxSheetSprites.get(cKey);
              if (!cspr) {
                cspr = new Sprite(Texture.EMPTY);
                cspr.blendMode = 'add';
                cspr.anchor.set(0.5, 0.5);
                vfxAddSpriteLayer.addChild(cspr);
                vfxSheetSprites.set(cKey, cspr);
              }
              const heroFrame = getHeroFrameTexture(53, SPRITE_COL.DASH, {
                animTimeSec: ult.age * 4 + cIdx * 0.2,
                isUltimate: true,
              });
              if (heroFrame && heroFrame.texture.width > 0) {
                cspr.visible = true;
                cspr.texture = heroFrame.texture;
                const cloneH = 36 * scale * heroFrame.renderScale;
                cspr.width = cloneH * heroFrame.aspect;
                cspr.height = cloneH;
                cspr.position.set(
                  ox - 12 * scale + spec.dx * (1 - dashSettle * 0.35) * scale,
                  oy + 4 * scale + spec.dy * (1 - dashSettle * 0.25) * scale
                );
                cspr.alpha = spec.alpha * fadeAlpha;
                cspr.tint = 0xbae6fd;
              } else {
                cspr.visible = false;
              }
            }
          }

          drawMassiveUltimateGraphics(vfxAddGfx, vfxNormalGfx, ult, toScreenX, toScreenY, scale, stageW);
        }

        // World Boss 20-frame additive VFX sprite + Boss Skill procedural graphics
        for (const bVfx of world.bossSkillVfx) {
          if (bVfx.isWorldBossUlt) {
            const key = `wb_${bVfx.id}`;
            activeVfxKeys.add(key);
            const t = Math.min(1, bVfx.age / Math.max(0.05, bVfx.maxLife));
            const fadeAlpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
            const frameIdx = Math.min(19, Math.floor(Math.min(0.999, t) * 20));
            let spr = vfxSheetSprites.get(key);
            if (!spr) {
              spr = new Sprite(Texture.EMPTY);
              spr.blendMode = 'add';
              spr.anchor.set(0.5, 0.5);
              vfxAddSpriteLayer.addChild(spr);
              vfxSheetSprites.set(key, spr);
            }
            const tex = getVfxFrameTexture(VFX_SHEET_URLS.worldBoss, frameIdx, 5, 4);
            if (tex && tex.width > 0) {
              spr.visible = true;
              if (spr.texture !== tex) spr.texture = tex;
              const avgX =
                bVfx.targetCoords.length > 0
                  ? toScreenX(bVfx.targetCoords.reduce((s, p) => s + p.x, 0) / bVfx.targetCoords.length)
                  : toScreenX(104);
              const avgY =
                bVfx.targetCoords.length > 0
                  ? toScreenY(bVfx.targetCoords.reduce((s, p) => s + p.y, 0) / bVfx.targetCoords.length)
                  : toScreenY(122);
              const dw = 256 * scale;
              spr.width = dw;
              spr.height = dw * (896 / 1200);
              spr.position.set(avgX, avgY - 14 * scale);
              spr.alpha = Math.min(1, fadeAlpha * 1.15);
            } else {
              spr.visible = false;
            }
          }
          drawBossSkillGraphics(vfxAddGfx, vfxNormalGfx, bVfx, toScreenX, toScreenY, scale);
        }

        // STRICT MEMORY CLEANUP: Destroy finished VFX Sprites immediately!
        for (const [key, spr] of vfxSheetSprites.entries()) {
          if (!activeVfxKeys.has(key)) {
            spr.removeFromParent();
            spr.destroy({ texture: false, textureSource: false });
            vfxSheetSprites.delete(key);
          }
        }

        // PASS 2B: GPU Projectiles, Slash Arcs, Impact Bursts, Smoke/Sparks & Loot Orbs
        for (const proj of world.projectiles) {
          if (!isValidWorldCoord(proj.x, proj.y) || !Number.isFinite(proj.angle)) continue;
          const px = toScreenX(proj.x);
          const py = toScreenY(proj.y);
          const r = Math.max(
            2.5,
            (proj.isUltimate ? 7.2 : proj.castKind === 'SKILL' ? 5.2 : proj.radius || 3.6) * scale
          );
          const col = hexToNum(proj.color, 0x38bdf8);
          const coreCol = hexToNum(proj.coreColor, 0xffffff);
          const tailLen = r * 2.8;
          const tailDx = -Math.cos(proj.angle) * tailLen;
          const tailDy = -Math.sin(proj.angle) * tailLen;
          strokeLineSafe(vfxAddGfx, px, py, px + tailDx, py + tailDy, {
            color: col,
            width: r * 1.35,
            alpha: 0.55,
            cap: 'round',
          });
          vfxAddGfx.beginPath().circle(px, py, r * 1.45).fill({ color: col, alpha: 0.45 });
          vfxAddGfx.beginPath().circle(px, py, r * 0.72).fill({ color: coreCol, alpha: 0.95 });
        }

        for (const slash of world.slashes) {
          if (!isValidWorldCoord(slash.x, slash.y)) continue;
          const t = Math.min(1, slash.age / Math.max(0.01, slash.maxLife));
          const alpha = 1 - t;
          const sx = toScreenX(slash.x);
          const sy = toScreenY(slash.y);
          const r = Math.max(8, slash.radius * scale * (0.7 + t * 0.45));
          const col = hexToNum(slash.color, 0xfef08a);
          const dir = slash.facing === 'right' ? 1 : -1;
          const startAng = dir > 0 ? -Math.PI * 0.45 : Math.PI * 0.55;
          const endAng = dir > 0 ? Math.PI * 0.45 : Math.PI * 1.45;
          strokeArcSafe(vfxAddGfx, sx, sy, r, startAng, endAng, {
            color: col,
            width: Math.max(2, 4.4 * scale * alpha),
            alpha,
            cap: 'round',
          });
          strokeArcSafe(vfxAddGfx, sx, sy, r * 0.88, startAng, endAng, {
            color: 0xffffff,
            width: Math.max(1.2, 2.0 * scale * alpha),
            alpha,
            cap: 'round',
          });
        }

        for (const imp of world.impacts) {
          if (!isValidWorldCoord(imp.x, imp.y)) continue;
          const t = Math.min(1, imp.age / Math.max(0.01, imp.maxLife));
          const alpha = 1 - t;
          const ix = toScreenX(imp.x);
          const iy = toScreenY(imp.y);
          const col = hexToNum(imp.color, 0xfef08a);
          const maxR = Math.max(8, (imp.maxRadius || 16) * scale);
          vfxAddGfx.beginPath().circle(ix, iy, maxR * (0.35 + t * 0.85)).stroke({ color: col, width: Math.max(1.5, 2.6 * scale * alpha), alpha });
          const starR = maxR * (1 - t * 0.45);
          strokeLineSafe(vfxAddGfx, ix - starR, iy, ix + starR, iy, { color: 0xffffff, width: Math.max(1.2, 2.0 * scale * alpha), alpha });
          strokeLineSafe(vfxAddGfx, ix, iy - starR, ix, iy + starR, { color: 0xffffff, width: Math.max(1.2, 2.0 * scale * alpha), alpha });
          for (const sp of imp.sparks) {
            const spX = ix + sp.vx * imp.age * scale;
            const spY = iy + sp.vy * imp.age * scale;
            const spSz = Math.max(1.5, sp.size * scale * alpha);
            vfxAddGfx.beginPath().rect(spX, spY, spSz, spSz).fill({ color: hexToNum(sp.color, col), alpha });
          }
        }

        for (const pt of world.smokeSparks) {
          if (!isValidWorldCoord(pt.x, pt.y)) continue;
          const t = Math.min(1, pt.age / Math.max(0.01, pt.maxLife));
          const alpha = Math.max(0, (1 - t) * (pt.isSmoke ? 0.52 : 0.92));
          const px = toScreenX(pt.x);
          const py = toScreenY(pt.y);
          const sz = Math.max(1.5, pt.size * scale);
          const col = hexToNum(pt.color, 0xffffff);
          if (pt.isSmoke) {
            vfxNormalGfx.beginPath().rect(px, py, sz, sz).fill({ color: col, alpha });
          } else {
            vfxAddGfx.beginPath().rect(px, py, sz, sz).fill({ color: col, alpha });
          }
        }

        for (const orb of world.lootOrbs) {
          if (!isValidWorldCoord(orb.x, orb.y)) continue;
          const t = Math.min(1, orb.age / Math.max(0.1, orb.maxLife));
          const alpha = t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
          const sx = toScreenX(orb.x);
          const sy = toScreenY(orb.y);
          const r = orb.size * scale;
          const col = hexToNum(orb.color, 0xfacc15);

          if (orb.kind === 'chest') {
            const cw = r * 2.4;
            const ch = r * 1.8;
            vfxNormalGfx.beginPath().rect(sx - cw * 0.5, sy - ch * 0.5, cw, ch).fill({ color: 0x92400e, alpha });
            vfxNormalGfx.beginPath().rect(sx - cw * 0.5, sy - ch * 0.5, cw, ch * 0.28).fill({ color: 0xfacc15, alpha });
            vfxNormalGfx.beginPath().rect(sx - cw * 0.5, sy - ch * 0.5, cw, ch).stroke({ color: 0xfef08a, width: Math.max(1.2, scale * 0.8), alpha });
          } else if (orb.kind === 'gem' || orb.kind === 'stone') {
            vfxAddGfx.beginPath().poly([sx, sy - r * 1.3, sx + r, sy, sx, sy + r * 1.3, sx - r, sy], true).fill({ color: col, alpha });
            vfxAddGfx.beginPath().rect(sx - r * 0.25, sy - r * 0.55, r * 0.5, r * 0.5).fill({ color: 0xffffff, alpha });
          } else {
            vfxAddGfx.beginPath().circle(sx, sy, r).fill({ color: col, alpha });
            vfxAddGfx.beginPath().circle(sx - r * 0.28, sy - r * 0.28, r * 0.35).fill({ color: 0xffffff, alpha });
          }
        }

        // Dramatic white flash on Ultimate release
        if (world.ultWhiteFlashTimer > 0) {
          const flashAlpha = Math.min(0.42, (world.ultWhiteFlashTimer / 0.11) * 0.42);
          vfxNormalGfx.beginPath().rect(0, 0, stageW, stageH).fill({ color: 0xffffff, alpha: flashAlpha });
        }

        // PASS 3: Floating Damage Popups (created once per popup ID, destroyed immediately when expired!)
        const activePopupIds = new Set<number>();
        for (const pop of world.popups) {
          activePopupIds.add(pop.id);
          let pv = popupVisuals.get(pop.id);
          if (!pv) {
            pv = createPopupVisual(pop, scale);
            popupVisuals.set(pop.id, pv);
          }
          const t = pop.age / Math.max(0.05, pop.maxLife);
          const rise = t * 24 * scale;
          const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
          pv.root.position.set(Math.round(toScreenX(pop.x)), Math.round(toScreenY(pop.y) - rise));
          pv.root.alpha = alpha;
          if (pop.isCrit && t < 0.14) {
            const popScale = 1 + (1 - t / 0.14) * 0.26;
            pv.root.scale.set(popScale, popScale);
          } else {
            pv.root.scale.set(1, 1);
          }
        }
        for (const [id, pv] of popupVisuals.entries()) {
          if (!activePopupIds.has(id)) {
            pv.root.removeFromParent();
            pv.root.destroy({ children: true });
            popupVisuals.delete(id);
          }
        }
      });
    };

    void initPixi();

    return () => {
      destroyed = true;
      if (appInstance) {
        appInstance.destroy(true, { children: true, texture: false, textureSource: false });
        appInstance = null;
      }
      if (host) {
        host.innerHTML = '';
      }
    };
  }, [worldRef]);

  return (
    <div
      ref={hostRef}
      className="pixelated pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden bg-[#080B14]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
