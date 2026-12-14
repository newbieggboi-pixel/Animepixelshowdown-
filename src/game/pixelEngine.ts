// High-detail 32x32 Pixel Art Composer with automatic 1px Dark Outline (#120e1a),
// 4-State Animation Poses (IDLE 2-frame, WINDUP, ATTACK, HIT solid white flash),
// 3/4 Side-Profile Chibi Anatomy, and HTML5 Canvas horizontal flipping (ctx.scale(-1, 1)).

export const GRID_SIZE = 32;
export const OUTLINE_COLOR = '#120e1a';

export type SpriteFacing = 'right' | 'left';
export type UnitAnimState = 'IDLE' | 'WINDUP' | 'ATTACK' | 'HIT';
export type SpritePose = 'idle0' | 'idle1' | 'windup' | 'attack';

export interface CompiledSprite {
  bgAura: (string | null)[];
  outlinedBody: (string | null)[];
  fgGlow: (string | null)[];
  offscreen: HTMLCanvasElement | null;
  whiteFlashOffscreen: HTMLCanvasElement | null;
}

export class PixelCanvas32 {
  // Primary silhouette pixels (automatically receive a 1px #120e1a outline)
  readonly body: (string | null)[];
  // Background aura & ground shadow (rendered underneath, NOT outlined)
  readonly bgAura: (string | null)[];
  // Foreground glowing energy / sparks (rendered on top, NOT outlined)
  readonly fgGlow: (string | null)[];

  constructor() {
    const total = GRID_SIZE * GRID_SIZE;
    this.body = new Array<string | null>(total).fill(null);
    this.bgAura = new Array<string | null>(total).fill(null);
    this.fgGlow = new Array<string | null>(total).fill(null);
  }

  private idx(x: number, y: number): number {
    return y * GRID_SIZE + x;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
  }

  px(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (this.inBounds(ix, iy)) {
      this.body[this.idx(ix, iy)] = color;
    }
  }

  erase(x: number, y: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (this.inBounds(ix, iy)) {
      this.body[this.idx(ix, iy)] = null;
    }
  }

  auraPx(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (this.inBounds(ix, iy)) {
      this.bgAura[this.idx(ix, iy)] = color;
    }
  }

  glowPx(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (this.inBounds(ix, iy)) {
      this.fgGlow[this.idx(ix, iy)] = color;
    }
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color);
      }
    }
  }

  auraRect(x: number, y: number, w: number, h: number, color: string): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.auraPx(x + dx, y + dy, color);
      }
    }
  }

  glowRect(x: number, y: number, w: number, h: number, color: string): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.glowPx(x + dx, y + dy, color);
      }
    }
  }

  line(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    target: 'body' | 'aura' | 'glow' = 'body'
  ): void {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    const dx = Math.abs(ex - cx);
    const dy = -Math.abs(ey - cy);
    const sx = cx < ex ? 1 : -1;
    const sy = cy < ey ? 1 : -1;
    let err = dx + dy;

    while (true) {
      if (target === 'body') this.px(cx, cy, color);
      else if (target === 'aura') this.auraPx(cx, cy, color);
      else this.glowPx(cx, cy, color);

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

  oval(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    target: 'body' | 'aura' | 'glow' = 'body'
  ): void {
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minY = Math.floor(cy - ry);
    const maxY = Math.ceil(cy + ry);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.0) {
          if (target === 'body') this.px(x, y, color);
          else if (target === 'aura') this.auraPx(x, y, color);
          else this.glowPx(x, y, color);
        }
      }
    }
  }

  stamp(
    ox: number,
    oy: number,
    rows: string[],
    palette: Record<string, string>,
    target: 'body' | 'aura' | 'glow' = 'body'
  ): void {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (!color) continue;
        if (target === 'body') this.px(ox + c, oy + r, color);
        else if (target === 'aura') this.auraPx(ox + c, oy + r, color);
        else this.glowPx(ox + c, oy + r, color);
      }
    }
  }

  drawGroundShadow(cx = 15, y = 29, rx = 8): void {
    for (let x = cx - rx; x <= cx + rx; x++) {
      this.auraPx(x, y, '#070913');
      if (Math.abs(x - cx) <= rx - 2) {
        this.auraPx(x, y + 1, '#070913');
      }
    }
  }

  // Automatic 1px Dark Outline (#120e1a) around the entire character silhouette
  private buildOutlinedBody(): (string | null)[] {
    const out = this.body.slice();
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (this.body[this.idx(x, y)] !== null) continue;
        let touchesBody = false;
        for (let d = 0; d < 4; d++) {
          const nx = x + dirs[d][0];
          const ny = y + dirs[d][1];
          if (this.inBounds(nx, ny) && this.body[this.idx(nx, ny)] !== null) {
            touchesBody = true;
            break;
          }
        }
        if (touchesBody) {
          out[this.idx(x, y)] = OUTLINE_COLOR;
        }
      }
    }
    return out;
  }

  compile(): CompiledSprite {
    const outlinedBody = this.buildOutlinedBody();
    const compiled: CompiledSprite = {
      bgAura: this.bgAura.slice(),
      outlinedBody,
      fgGlow: this.fgGlow.slice(),
      offscreen: null,
      whiteFlashOffscreen: null,
    };

    if (typeof document !== 'undefined') {
      // Standard full-color pixel sprite canvas
      const off = document.createElement('canvas');
      off.width = GRID_SIZE;
      off.height = GRID_SIZE;
      const ctx = off.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        const paintLayer = (grid: (string | null)[], alpha: number) => {
          ctx.globalAlpha = alpha;
          for (let y = 0; y < GRID_SIZE; y++) {
            let x = 0;
            while (x < GRID_SIZE) {
              const color = grid[y * GRID_SIZE + x];
              if (!color) {
                x++;
                continue;
              }
              let end = x + 1;
              while (end < GRID_SIZE && grid[y * GRID_SIZE + end] === color) {
                end++;
              }
              ctx.fillStyle = color;
              ctx.fillRect(x, y, end - x, 1);
              x = end;
            }
          }
        };

        paintLayer(compiled.bgAura, 0.72);
        paintLayer(compiled.outlinedBody, 1.0);
        paintLayer(compiled.fgGlow, 0.88);
        ctx.globalAlpha = 1.0;
      }
      compiled.offscreen = off;

      // Solid pure white (#ffffff) silhouette canvas for crisp HIT impact flash!
      const whiteOff = document.createElement('canvas');
      whiteOff.width = GRID_SIZE;
      whiteOff.height = GRID_SIZE;
      const wCtx = whiteOff.getContext('2d');
      if (wCtx) {
        wCtx.imageSmoothingEnabled = false;
        wCtx.fillStyle = '#FFFFFF';
        for (let y = 0; y < GRID_SIZE; y++) {
          let x = 0;
          while (x < GRID_SIZE) {
            if (!outlinedBody[y * GRID_SIZE + x]) {
              x++;
              continue;
            }
            let end = x + 1;
            while (end < GRID_SIZE && outlinedBody[y * GRID_SIZE + end]) {
              end++;
            }
            wCtx.fillRect(x, y, end - x, 1);
            x = end;
          }
        }
      }
      compiled.whiteFlashOffscreen = whiteOff;
    }

    return compiled;
  }
}

// Render a compiled 32x32 sprite onto a target 32x32 canvas with clean horizontal flipping
export function renderSpriteToCanvas(
  targetCanvas: HTMLCanvasElement,
  sprite: CompiledSprite,
  facing: SpriteFacing,
  whiteFlash = false
): void {
  const ctx = targetCanvas.getContext('2d');
  const source = whiteFlash ? sprite.whiteFlashOffscreen : sprite.offscreen;
  if (!ctx || !source) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, GRID_SIZE, GRID_SIZE);
  ctx.save();
  if (facing === 'left') {
    ctx.translate(GRID_SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0);
  ctx.restore();
}

// Helper to draw a compiled sprite directly into a world pixel canvas at integer coordinates
export function drawSpriteToWorld(
  ctx: CanvasRenderingContext2D,
  sprite: CompiledSprite,
  cx: number,
  cy: number,
  drawSize: number,
  facing: SpriteFacing,
  whiteFlash = false
): void {
  const source = whiteFlash ? sprite.whiteFlashOffscreen : sprite.offscreen;
  if (!source) return;

  const half = Math.round(drawSize / 2);
  const dx = Math.round(cx);
  const dy = Math.round(cy);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(dx, dy);
  if (facing === 'left') {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, -half, -half, drawSize, drawSize);
  ctx.restore();
}

// Pose offset helpers so every hero & enemy reacts authentically across IDLE (2-frame), WINDUP, and ATTACK
export function getPoseOffsets(pose: SpritePose): { ox: number; oy: number; isWindup: boolean; isAttack: boolean } {
  switch (pose) {
    case 'idle1':
      return { ox: 0, oy: 1, isWindup: false, isAttack: false };
    case 'windup':
      return { ox: -2, oy: 0, isWindup: true, isAttack: false };
    case 'attack':
      return { ox: 2, oy: 0, isWindup: false, isAttack: true };
    case 'idle0':
    default:
      return { ox: 0, oy: 0, isWindup: false, isAttack: false };
  }
}

// =========================================================================
// SHARED 3/4 SIDE-PROFILE ANATOMY HELPERS (Canonical Facing: RIGHT)
// =========================================================================
export interface ChibiSkinPalette {
  base: string;
  shadow: string;
  highlight: string;
}

export const ANIME_SKIN: ChibiSkinPalette = {
  base: '#FCD6B8',
  shadow: '#D99B78',
  highlight: '#FFF1E3',
};

export function drawSideProfileHead(
  c: PixelCanvas32,
  ox = 0,
  oy = 0,
  skin: ChibiSkinPalette = ANIME_SKIN
): void {
  const faceRows = [
    '..bbbbbbb..',
    '.ssssssssb.',
    '.ssbbbbbhb.',
    'esbbbbbbbh.',
    'esbbbbbbbh.',
    '.ssbbbbbbhn',
    '.ssbbbbbbh.',
    '..ssbbbbh..',
    '...sssss...',
  ];
  c.stamp(10 + ox, 7 + oy, faceRows, {
    b: skin.base,
    s: skin.shadow,
    h: skin.highlight,
    n: skin.highlight,
    e: skin.shadow,
  });
}

export function drawSideProfileEyes(
  c: PixelCanvas32,
  irisColor: string,
  ox = 0,
  oy = 0,
  options?: { fierce?: boolean; deadpan?: boolean; glowing?: boolean; grin?: boolean }
): void {
  const lash = '#14111F';
  const white = '#FFFFFF';
  const y = 11 + oy;

  if (options?.deadpan) {
    c.px(14 + ox, y, lash);
    c.px(15 + ox, y, lash);
    c.px(14 + ox, y + 1, white);
    c.px(15 + ox, y + 1, lash);
    c.px(18 + ox, y, lash);
    c.px(18 + ox, y + 1, lash);
    c.px(17 + ox, y + 3, '#7C4A3A');
    c.px(18 + ox, y + 3, '#7C4A3A');
    return;
  }

  c.px(14 + ox, y, options?.glowing ? irisColor : lash);
  c.px(15 + ox, y, options?.glowing ? white : lash);
  c.px(14 + ox, y + 1, white);
  c.px(15 + ox, y + 1, irisColor);

  c.px(18 + ox, y, options?.glowing ? white : lash);
  c.px(18 + ox, y + 1, irisColor);

  if (options?.fierce) {
    c.px(14 + ox, y - 1, lash);
    c.px(15 + ox, y, lash);
    c.px(18 + ox, y - 1, lash);
  }

  if (options?.grin) {
    c.px(17 + ox, y + 3, '#FFFFFF');
    c.px(18 + ox, y + 3, '#FFFFFF');
  } else {
    c.px(17 + ox, y + 3, '#8D5242');
    c.px(18 + ox, y + 3, '#7C4A3A');
  }
}

// Staggered Martial-Arts Side-Profile Leg Stance reacting cleanly to IDLE / WINDUP / ATTACK
export function drawStaggeredLegs(
  c: PixelCanvas32,
  pantsBase: string,
  pantsShadow: string,
  bootBase: string,
  bootHighlight: string,
  ox = 0,
  pose: SpritePose = 'idle0'
): void {
  const lunge = pose === 'attack' ? 2 : pose === 'windup' ? -1 : 0;
  const backShift = pose === 'windup' ? -1 : 0;

  // Back leg planted firmly on ground (y=27..28)
  c.rect(10 + ox + backShift, 23, 3, 2, pantsShadow);
  c.rect(8 + ox + backShift, 25, 3, 2, pantsShadow);
  c.rect(7 + ox + backShift, 27, 4, 2, bootBase);
  c.px(10 + ox + backShift, 27, bootHighlight);

  // Front lead leg
  c.rect(15 + ox + lunge, 23, 3, 2, pantsBase);
  c.rect(16 + ox + lunge, 25, 3, 2, pantsBase);
  c.rect(17 + ox + lunge, 27, 4, 2, bootBase);
  c.px(19 + ox + lunge, 27, bootHighlight);
  c.px(20 + ox + lunge, 28, bootHighlight);
}

// 3/4 Side-Profile Angled Torso supporting subtle 1px breathing bob (oy)
export function drawSideProfileTorso(
  c: PixelCanvas32,
  jacketBase: string,
  jacketShadow: string,
  jacketHighlight: string,
  innerColor: string,
  beltColor: string,
  ox = 0,
  oy = 0
): void {
  const torsoRows = [
    '.shhcch.',
    'ssbbibbh',
    'ssbbibbh',
    '.sbbibhh',
    '.ssbbbhh',
    '.sddddd.',
    'ssbbbbhh',
  ];
  c.stamp(10 + ox, 16 + oy, torsoRows, {
    s: jacketShadow,
    b: jacketBase,
    h: jacketHighlight,
    c: jacketHighlight,
    i: innerColor,
    d: beltColor,
  });
}

// Lead arm: pulled back/raised in WINDUP, ready in IDLE, fully outstretched straight RIGHT in ATTACK!
export function drawLeadArmRight(
  c: PixelCanvas32,
  sleeveBase: string,
  sleeveHighlight: string,
  handColor: string,
  ox = 0,
  pose: SpritePose = 'idle0',
  oy = 0
): void {
  if (pose === 'windup') {
    // Raised / coiled back casting & windup arm!
    c.rect(14 + ox, 14 + oy, 3, 4, sleeveBase);
    c.rect(15 + ox, 13 + oy, 2, 3, sleeveHighlight);
    c.rect(14 + ox, 11 + oy, 3, 2, handColor);
    return;
  }
  const reach = pose === 'attack' ? 3 : 0;
  const y = 17 + oy;
  c.rect(16 + ox, y, 5 + reach, 2, sleeveBase);
  c.rect(17 + ox, y, 4 + reach, 1, sleeveHighlight);
  c.rect(20 + ox + reach, y, 2, 2, handColor);
}

// Rear arm: raised to assist casting in WINDUP, braced back in ATTACK
export function drawRearArmLeft(
  c: PixelCanvas32,
  sleeveShadow: string,
  sleeveBase: string,
  handColor: string,
  ox = 0,
  pose: SpritePose = 'idle0',
  oy = 0
): void {
  if (pose === 'windup') {
    // Both hands raised/pulled back for casting pose!
    c.rect(7 + ox, 14 + oy, 3, 3, sleeveShadow);
    c.px(8 + ox, 14 + oy, sleeveBase);
    c.rect(6 + ox, 12 + oy, 2, 2, handColor);
    return;
  }
  const backPull = pose === 'attack' ? -1 : 0;
  c.rect(8 + ox + backPull, 18 + oy, 3, 2, sleeveShadow);
  c.px(9 + ox + backPull, 18 + oy, sleeveBase);
  c.rect(7 + ox + backPull, 20 + oy, 2, 2, handColor);
}

// Swept-back cape / coat tails billowing to the LEFT
export function drawSweptCapeLeft(
  c: PixelCanvas32,
  base: string,
  shadow: string,
  highlight: string,
  ox = 0,
  pose: SpritePose = 'idle0',
  oy = 0
): void {
  const wind = pose === 'attack' ? -2 : pose === 'windup' ? 1 : pose === 'idle1' ? -1 : 0;
  const rows = [
    '......hhb',
    '.....hbbb',
    '....hbbbs',
    '...hbbbss',
    '..hbbbbss',
    '.hbbbsbss',
    'hbbbssbs.',
    'hbbss..s.',
    'hbss.....',
  ];
  c.stamp(2 + ox + wind, 16 + oy, rows, { b: base, s: shadow, h: highlight });
}

// Katana with distinct IDLE, WINDUP (pulled overhead/back), and ATTACK (extended horizontal lunge)!
export function drawSideKatana(
  c: PixelCanvas32,
  bladeColor: string,
  edgeHighlight: string,
  guardColor: string,
  auraColor: string | null,
  ox = 0,
  pose: SpritePose = 'idle0',
  oy = 0
): void {
  if (pose === 'windup') {
    // Pulled back overhead behind shoulder ready to cleave!
    c.rect(13 + ox, 12 + oy, 2, 2, '#1E293B');
    c.rect(12 + ox, 11 + oy, 2, 1, guardColor);
    c.line(12 + ox, 10 + oy, 3 + ox, 3 + oy, edgeHighlight);
    c.line(11 + ox, 11 + oy, 2 + ox, 4 + oy, bladeColor);
    if (auraColor) {
      c.line(10 + ox, 9 + oy, 2 + ox, 2 + oy, auraColor, 'glow');
    }
    return;
  }

  if (pose === 'attack') {
    // Full-extension horizontal lunge slash straight toward enemy!
    c.rect(21 + ox, 17, 2, 2, '#1E293B');
    c.rect(23 + ox, 15, 1, 5, guardColor);
    c.line(24 + ox, 16, 31, 15, edgeHighlight);
    c.line(24 + ox, 17, 31, 16, bladeColor);
    if (auraColor) {
      c.line(24 + ox, 14, 31, 13, auraColor, 'glow');
      c.line(24 + ox, 18, 31, 18, auraColor, 'glow');
    }
    return;
  }

  // Idle guard pointing right-up (subtle breathing shift oy)
  c.px(19 + ox, 19 + oy, '#1E293B');
  c.px(20 + ox, 18 + oy, '#1E293B');
  c.rect(21 + ox, 17 + oy, 2, 2, guardColor);
  c.line(22 + ox, 16 + oy, 30, 10 + oy, edgeHighlight);
  c.line(23 + ox, 16 + oy, 30, 11 + oy, bladeColor);
  if (auraColor) {
    c.line(23 + ox, 14 + oy, 30, 9 + oy, auraColor, 'glow');
    c.glowPx(29, 13 + oy, auraColor);
  }
}

// Energy orb reacting to IDLE, WINDUP (charged near raised hands), and ATTACK (thrust forward!)
export function drawSideEnergyOrb(
  c: PixelCanvas32,
  outerColor: string,
  innerColor: string,
  coreColor: string,
  ox = 0,
  pose: SpritePose = 'idle0',
  oy = 0
): void {
  if (pose === 'windup') {
    // Gathering tight energy core above raised casting hands
    const cx = 18 + ox;
    const cy = 12 + oy;
    c.oval(cx, cy, 3, 3, outerColor, 'glow');
    c.oval(cx, cy, 2, 2, innerColor, 'body');
    c.px(cx, cy, coreColor);
    return;
  }
  const cx = pose === 'attack' ? 27 + ox : 24 + ox;
  const cy = pose === 'attack' ? 16 : 18 + oy;
  const r = pose === 'attack' ? 3 : 2;
  c.oval(cx, cy, r + 1, r + 1, outerColor, 'glow');
  c.oval(cx, cy, r, r, outerColor, 'body');
  c.oval(cx, cy, Math.max(1, r - 1), Math.max(1, r - 1), innerColor, 'body');
  c.px(cx, cy, coreColor);
}
