import { useEffect, useState } from 'react';

export type SpriteFacing = 'right' | 'left';
export type SpriteFrameCol = 0 | 1 | 2 | 3 | 4;

// 15-Hero x 5-Frame Master Sprite Sheet Columns:
// Col 0 = IDLE | Col 1 = WINDUP | Col 2 = STRIKE | Col 3 = FOLLOW_THROUGH | Col 4 = DASH
export const SPRITE_COL = {
  IDLE: 0 as SpriteFrameCol,
  WINDUP: 1 as SpriteFrameCol,
  STRIKE: 2 as SpriteFrameCol,
  FOLLOW_THROUGH: 3 as SpriteFrameCol,
  DASH: 4 as SpriteFrameCol,
} as const;

export const DEFAULT_MASTER_SHEET_URL = '/assets/aistudio/1796817178570_1af751c0.png';
export const ROBLOX_MASTER_SHEET_ASSET_ID = 'rbxassetid://76534252804516';

export const REF_SHEET_WIDTH = 768;
export const REF_SHEET_HEIGHT = 1024;
export const MASTER_HERO_ROWS = 15;
export const TOTAL_HERO_ROWS = 57;

// Per-row visual render scale overrides so Goku (SSR row 10), Goku (God row 33), GOKU (UI row 53),
// Fenghuang (row 54), Kaelth (row 55), and Lunaria (row 56) match the exact proportional body height of standard heroes across all views.
export const HERO_ROW_RENDER_SCALE: Record<number, number> = {
  10: 1.24, // GoldenWarrior (โกคู SSR on 15x5 master sheet)
  33: 1.05, // GokuGod (โกคู God UR)
  53: 1.03, // GokuUI (GOKU UI SECRET)
  54: 1.08, // Fenghuang (Limited UR Fire Swordswoman — 4x4 16-frame sheet)
  55: 1.08, // kaelth (Starter SR Dark Fighter — 4x4 16-frame transparent sprite sheet)
  56: 1.08, // lunaria (SR Dark Debuffer — 4x4 16-frame transparent sprite sheet)
};

export type StandaloneAnimState = 'idle' | 'run' | 'attack' | 'skill' | 'hit';

export interface StandaloneAnimSpec {
  row: number;
  frames: number;
  fps: number;
  bodyAnchor: number;
}

export interface StandaloneHeroSheetConfig {
  heroId: string;
  spriteRow: number;
  imageUrl: string;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  animations: Record<StandaloneAnimState, StandaloneAnimSpec>;
}

const STANDARD_4X5_ANIMS: Record<StandaloneAnimState, StandaloneAnimSpec> = {
  idle: { row: 0, frames: 4, fps: 6, bodyAnchor: 0.5 },
  run: { row: 1, frames: 4, fps: 10, bodyAnchor: 0.5 },
  attack: { row: 2, frames: 4, fps: 10, bodyAnchor: 0.38 },
  skill: { row: 3, frames: 4, fps: 8, bodyAnchor: 0.38 },
  hit: { row: 4, frames: 4, fps: 7, bodyAnchor: 0.5 },
};

function makeStandaloneHeroSheet(
  spriteRow: number,
  heroId: string,
  imageUrl = `/assets/heroes/${heroId}.png`
): StandaloneHeroSheetConfig {
  return {
    heroId,
    spriteRow,
    imageUrl,
    frameWidth: 128,
    frameHeight: 128,
    cols: 4,
    rows: 5,
    animations: STANDARD_4X5_ANIMS,
  };
}

// Standalone per-hero multi-row transparent pixel art sprite sheets (5 standard rows: Idle, Run, Attack, Skill/Ult, Hit/Death)
export const STANDALONE_HERO_SHEETS: Record<number, StandaloneHeroSheetConfig> = {
  15: makeStandaloneHeroSheet(15, 'CurseKingSukuna', '/assets/aistudio/sukuna_pixel_spritesheet.png'),
  // 10 New R-Rarity Anime Heroes (Rows 16..25)
  16: makeStandaloneHeroSheet(16, 'IgnisStriker'),
  17: makeStandaloneHeroSheet(17, 'AquaArcher'),
  18: makeStandaloneHeroSheet(18, 'GaleShinobi'),
  19: makeStandaloneHeroSheet(19, 'DawnSquire'),
  20: makeStandaloneHeroSheet(20, 'DuskAcolyte'),
  21: makeStandaloneHeroSheet(21, 'EmberRonin'),
  22: makeStandaloneHeroSheet(22, 'FrostApprentice'),
  23: makeStandaloneHeroSheet(23, 'ZephyrScout'),
  24: makeStandaloneHeroSheet(24, 'SolarCleric'),
  25: makeStandaloneHeroSheet(25, 'NightRogue'),
  // 5 New SR-Rarity Anime Heroes (Rows 26..30)
  26: makeStandaloneHeroSheet(26, 'CrimsonBlader'),
  27: makeStandaloneHeroSheet(27, 'TidalSorceress'),
  28: makeStandaloneHeroSheet(28, 'TempestSamurai'),
  29: makeStandaloneHeroSheet(29, 'RadiantValkyrie'),
  30: makeStandaloneHeroSheet(30, 'EclipseReaper'),
  // Event Exclusive SECRET-Rarity Hero (Row 31)
  31: makeStandaloneHeroSheet(31, 'LelouchViBritannia', '/assets/heroes/lelouch.png'),
  // Original UR-Rarity Chinese Swordswoman Hero (Row 32) — Upgraded Modern Anime Pixel Sprite Sheet
  32: makeStandaloneHeroSheet(32, 'LinYuexin', '/assets/heroes/lin_yuexin.png?v=2'),
  // Evolution Exclusive UR-Rarity Goku (God) Hero (Row 33) — 512x640 (4x5 x 128x128) rescaled to match Lelouch
  33: makeStandaloneHeroSheet(33, 'GokuGod', '/assets/heroes/goku_god.png?v=3'),
  // 10 New Fantasy R-Rarity Heroes (Rows 34..43)
  34: makeStandaloneHeroSheet(34, 'ArthurSquire'),
  35: makeStandaloneHeroSheet(35, 'LeoRanger'),
  36: makeStandaloneHeroSheet(36, 'MiaMage'),
  37: makeStandaloneHeroSheet(37, 'LilyPriestess'),
  38: makeStandaloneHeroSheet(38, 'KaiShadow'),
  39: makeStandaloneHeroSheet(39, 'RenRonin'),
  40: makeStandaloneHeroSheet(40, 'BronSentinel'),
  41: makeStandaloneHeroSheet(41, 'TimGunner'),
  42: makeStandaloneHeroSheet(42, 'ZenShaman'),
  43: makeStandaloneHeroSheet(43, 'NoahBard'),
  // 7 New Fantasy SR-Rarity Heroes (Rows 44..50)
  44: makeStandaloneHeroSheet(44, 'IgnisGeneral'),
  45: makeStandaloneHeroSheet(45, 'VesperMoon'),
  46: makeStandaloneHeroSheet(46, 'SerenaTide'),
  47: makeStandaloneHeroSheet(47, 'FalconSky'),
  48: makeStandaloneHeroSheet(48, 'WolfBerserker'),
  49: makeStandaloneHeroSheet(49, 'ElenaSaintess'),
  50: makeStandaloneHeroSheet(50, 'GaleGlacier'),
  // 1 New Fantasy SSR-Rarity Fire Empress Hero (Row 51)
  51: makeStandaloneHeroSheet(51, 'AureliaEmpress', '/assets/heroes/aurelia.png'),
  // Original UR-Rarity 4-Winged Greco-Roman Light Support Goddess (Row 52)
  52: makeStandaloneHeroSheet(52, 'AstraeaGoddess', '/assets/heroes/astraea.png'),
  // 2nd-Stage Evolution Exclusive SECRET-Rarity Hero: GOKU (UI) (Row 53)
  53: makeStandaloneHeroSheet(53, 'GokuUI', '/assets/heroes/goku_ui.png'),
  // Brand-New Limited UR Fire Swordswoman: Fenghuang - Phoenix Empress (Row 54, 4x4 16-frame sheet, 20-24 FPS)
  54: {
    heroId: 'Fenghuang',
    spriteRow: 54,
    imageUrl: '/assets/sprites/fenghuang_sheet.png',
    frameWidth: 192,
    frameHeight: 192,
    cols: 4,
    rows: 4,
    animations: {
      idle: { row: 0, frames: 4, fps: 8, bodyAnchor: 0.48 },
      run: { row: 1, frames: 4, fps: 20, bodyAnchor: 0.52 },
      attack: { row: 2, frames: 4, fps: 22, bodyAnchor: 0.36 },
      skill: { row: 3, frames: 4, fps: 24, bodyAnchor: 0.46 },
      hit: { row: 0, frames: 2, fps: 10, bodyAnchor: 0.48 },
    },
  },
  // Starter Hero: Kaelth (SR · Dark · Fighter) — Row 55, 4x4 16-frame transparent sprite sheet (Fenghuang pipeline)
  55: {
    heroId: 'kaelth',
    spriteRow: 55,
    imageUrl: '/assets/sprites/kaelth_sheet.png',
    frameWidth: 192,
    frameHeight: 192,
    cols: 4,
    rows: 4,
    animations: {
      idle: { row: 0, frames: 4, fps: 8, bodyAnchor: 0.48 },
      run: { row: 1, frames: 4, fps: 18, bodyAnchor: 0.52 },
      attack: { row: 2, frames: 4, fps: 20, bodyAnchor: 0.36 },
      skill: { row: 3, frames: 4, fps: 22, bodyAnchor: 0.48 },
      hit: { row: 0, frames: 2, fps: 10, bodyAnchor: 0.48 },
    },
  },
  // Stage 1-1 Partner Hero: Lunaria (SR · Dark · Debuffer) — Row 56, 4x4 16-frame transparent sprite sheet (Fenghuang/Kaelth pipeline)
  56: {
    heroId: 'lunaria',
    spriteRow: 56,
    imageUrl: '/assets/sprites/lunaria_sheet.png',
    frameWidth: 192,
    frameHeight: 192,
    cols: 4,
    rows: 4,
    animations: {
      idle: { row: 0, frames: 4, fps: 8, bodyAnchor: 0.48 },
      run: { row: 1, frames: 4, fps: 18, bodyAnchor: 0.52 },
      attack: { row: 2, frames: 4, fps: 20, bodyAnchor: 0.38 },
      skill: { row: 3, frames: 4, fps: 22, bodyAnchor: 0.48 },
      hit: { row: 0, frames: 2, fps: 10, bodyAnchor: 0.48 },
    },
  },
};

export interface SpriteGridConfig {
  startX: number;         // Reference 768px scale
  startY: number;         // Reference 1024px scale
  cellWidth: number;      // Reference 768px scale (used in Uniform Roblox Grid mode)
  cellHeight: number;     // Reference 1024px scale
  useSmartColumns: boolean; // True = exact per-column zero-clip bounds for Col 0..4 on 15x5 sheet
}

// Measured zero-clip column bands on the 1752x2336 (768x1024 ref) 15x5 PNG:
// Col 2 (STRIKE) is wider to preserve full flame dragons, beams, and Hollow Purple orbs with zero clipping!
export const SMART_COLUMN_BANDS_768: Record<
  SpriteFrameCol,
  { x0: number; x1: number; bodyAnchor: number }
> = {
  0: { x0: 154, x1: 244, bodyAnchor: 0.5 },  // IDLE (w=90)
  1: { x0: 244, x1: 331, bodyAnchor: 0.5 },  // WINDUP (w=87)
  2: { x0: 331, x1: 516, bodyAnchor: 0.27 }, // STRIKE + built-in VFX extending right (w=185)
  3: { x0: 518, x1: 618, bodyAnchor: 0.44 }, // FOLLOW_THROUGH (w=100)
  4: { x0: 620, x1: 752, bodyAnchor: 0.66 }, // DASH + trailing motion lines left (w=132)
};

// Default calibrated Smart Zero-Clip preset for the 15x5 Master Sprite Sheet
export const DEFAULT_PREVIEW_GRID: SpriteGridConfig = {
  startX: 154,
  startY: 33,
  cellWidth: 115,
  cellHeight: 65.5,
  useSmartColumns: true,
};

// Exact Roblox Studio Uniform Grid preset specified in SpriteConfig.lua
export const ROBLOX_PRESET_GRID: SpriteGridConfig = {
  startX: 185,
  startY: 8,
  cellWidth: 115,
  cellHeight: 67,
  useSmartColumns: false,
};

const GRID_STORAGE_KEY = 'anime_pixel_sprite_grid_15x5_v1';

function clampNum(v: unknown, min: number, max: number, fallback: number, decimals = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.max(min, Math.min(max, n));
  if (decimals > 0) {
    const f = Math.pow(10, decimals);
    return Math.round(clamped * f) / f;
  }
  return Math.round(clamped);
}

function loadSavedGrid(): SpriteGridConfig {
  try {
    const raw = localStorage.getItem(GRID_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREVIEW_GRID };
    const parsed = JSON.parse(raw) as Partial<SpriteGridConfig>;
    return {
      startX: clampNum(parsed.startX, 0, 320, DEFAULT_PREVIEW_GRID.startX),
      startY: clampNum(parsed.startY, 0, 120, DEFAULT_PREVIEW_GRID.startY),
      cellWidth: clampNum(parsed.cellWidth, 60, 200, DEFAULT_PREVIEW_GRID.cellWidth),
      cellHeight: clampNum(parsed.cellHeight, 40, 110, DEFAULT_PREVIEW_GRID.cellHeight, 1),
      useSmartColumns:
        typeof parsed.useSmartColumns === 'boolean'
          ? parsed.useSmartColumns
          : DEFAULT_PREVIEW_GRID.useSmartColumns,
    };
  } catch {
    return { ...DEFAULT_PREVIEW_GRID };
  }
}

export interface SpriteSheetSnapshot {
  image: HTMLImageElement | null;
  loaded: boolean;
  imageUrl: string;
  isCustomUpload: boolean;
  grid: SpriteGridConfig;
  version: number;
}

export interface DrawFrameOptions {
  whiteFlash?: boolean;
  silhouette?: boolean;
  enemyShadowTint?: boolean;
  zoomPortrait?: boolean;
  centerCrop?: boolean;
  maxWidth?: number;
  animTimeSec?: number;
  animProgress?: number; // 0..1 progress within active state (WINDUP / STRIKE / FOLLOW_THROUGH)
  isUltimate?: boolean;
  isDead?: boolean;
  linearSmoothing?: boolean;
}

class SpriteSheetManager {
  private image: HTMLImageElement | null = null;
  private loaded = false;
  private imageUrl = DEFAULT_MASTER_SHEET_URL;
  private isCustomUpload = false;
  private grid: SpriteGridConfig = loadSavedGrid();
  private version = 1;
  private listeners = new Set<() => void>();
  private scratchCanvas: HTMLCanvasElement | null = null;
  private standaloneImages = new Map<number, { image: HTMLImageElement; loaded: boolean }>();

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadImage(DEFAULT_MASTER_SHEET_URL, false);
      this.preloadStandaloneSheets();
    }
  }

  private preloadStandaloneSheets() {
    for (const cfg of Object.values(STANDALONE_HERO_SHEETS)) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const entry = { image: img, loaded: false };
      this.standaloneImages.set(cfg.spriteRow, entry);
      img.onload = () => {
        entry.loaded = true;
        this.emit();
      };
      img.onerror = () => {
        entry.loaded = false;
      };
      img.src = cfg.imageUrl;
    }
  }

  private emit() {
    this.version += 1;
    for (const cb of this.listeners) {
      cb();
    }
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  getSnapshot(): SpriteSheetSnapshot {
    return {
      image: this.image,
      loaded: this.loaded,
      imageUrl: this.imageUrl,
      isCustomUpload: this.isCustomUpload,
      grid: this.grid,
      version: this.version,
    };
  }

  loadImage(url: string, isCustom: boolean) {
    if (this.isCustomUpload && this.imageUrl.startsWith('blob:') && this.imageUrl !== url) {
      URL.revokeObjectURL(this.imageUrl);
    }
    this.imageUrl = url;
    this.isCustomUpload = isCustom;
    this.loaded = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.image = img;
      this.loaded = true;
      this.emit();
    };
    img.onerror = () => {
      this.loaded = false;
      this.emit();
    };
    img.src = url;
    this.emit();
  }

  uploadFile(file: File) {
    const url = URL.createObjectURL(file);
    this.loadImage(url, true);
  }

  resetToDefault() {
    this.grid = { ...DEFAULT_PREVIEW_GRID };
    this.persistGrid();
    this.loadImage(DEFAULT_MASTER_SHEET_URL, false);
  }

  updateGrid(partial: Partial<SpriteGridConfig>) {
    this.grid = {
      startX: clampNum(partial.startX ?? this.grid.startX, 0, 320, this.grid.startX),
      startY: clampNum(partial.startY ?? this.grid.startY, 0, 120, this.grid.startY),
      cellWidth: clampNum(partial.cellWidth ?? this.grid.cellWidth, 60, 200, this.grid.cellWidth),
      cellHeight: clampNum(
        partial.cellHeight ?? this.grid.cellHeight,
        40,
        110,
        this.grid.cellHeight,
        1
      ),
      useSmartColumns:
        typeof partial.useSmartColumns === 'boolean'
          ? partial.useSmartColumns
          : this.grid.useSmartColumns,
    };
    this.persistGrid();
    this.emit();
  }

  private persistGrid() {
    try {
      localStorage.setItem(GRID_STORAGE_KEY, JSON.stringify(this.grid));
    } catch {
      // Ignore storage quota issues
    }
  }

  // Compute exact pixel source rectangle on the loaded 15x5 Master Sheet
  getSourceRect(
    row: number,
    col: SpriteFrameCol
  ): {
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    bodyAnchor: number;
  } | null {
    if (!this.image || !this.loaded) return null;
    const nw = this.image.naturalWidth;
    const nh = this.image.naturalHeight;
    if (nw <= 0 || nh <= 0) return null;

    const clampedRow = Math.max(0, Math.min(MASTER_HERO_ROWS - 1, Math.floor(row)));
    const startYPct = this.grid.startY / REF_SHEET_HEIGHT;
    const cellHPct = this.grid.cellHeight / REF_SHEET_HEIGHT;
    const sh = Math.max(1, cellHPct * nh);
    const sy = Math.max(0, Math.min(nh - sh, (startYPct + clampedRow * cellHPct) * nh));

    if (this.grid.useSmartColumns) {
      const band = SMART_COLUMN_BANDS_768[col];
      const shiftX = this.grid.startX - DEFAULT_PREVIEW_GRID.startX;
      const refX0 = band.x0 + shiftX;
      const refW = band.x1 - band.x0;
      const sw = Math.max(1, (refW / REF_SHEET_WIDTH) * nw);
      const sx = Math.max(0, Math.min(nw - sw, (refX0 / REF_SHEET_WIDTH) * nw));
      return { sx, sy, sw, sh, bodyAnchor: band.bodyAnchor };
    }

    const startXPct = this.grid.startX / REF_SHEET_WIDTH;
    const cellWPct = this.grid.cellWidth / REF_SHEET_WIDTH;
    const sw = Math.max(1, cellWPct * nw);
    const sx = Math.max(0, Math.min(nw - sw, (startXPct + col * cellWPct) * nw));
    return { sx, sy, sw, sh, bodyAnchor: 0.5 };
  }

  // Resolve exact frame on a standalone 5-row hero sprite sheet (Idle / Run / Attack / Skill / Hit-Death)
  private getStandaloneSource(
    row: number,
    col: SpriteFrameCol,
    options?: DrawFrameOptions
  ): {
    image: HTMLImageElement;
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    bodyAnchor: number;
  } | null {
    const cfg = STANDALONE_HERO_SHEETS[row];
    if (!cfg) return null;
    const entry = this.standaloneImages.get(row);
    if (!entry || !entry.loaded) return null;
    const nw = entry.image.naturalWidth;
    const nh = entry.image.naturalHeight;
    if (nw <= 0 || nh <= 0) return null;

    const cellW = nw / cfg.cols;
    const cellH = nh / cfg.rows;
    const t = options?.animTimeSec ?? 0;
    const progress = Math.max(0, Math.min(0.999, options?.animProgress ?? 0.5));

    let animKey: StandaloneAnimState = 'idle';
    let frameIdx = 0;

    if (options?.isDead) {
      animKey = 'hit';
      frameIdx = cfg.animations.hit.frames - 1;
    } else if (options?.whiteFlash && col === SPRITE_COL.IDLE) {
      animKey = 'hit';
      frameIdx = Math.floor(t * cfg.animations.hit.fps) % 2;
    } else if (col === SPRITE_COL.DASH) {
      animKey = 'run';
      frameIdx = Math.floor(t * cfg.animations.run.fps) % cfg.animations.run.frames;
    } else if (col === SPRITE_COL.WINDUP) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      frameIdx = 0;
    } else if (col === SPRITE_COL.STRIKE) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      const spec = cfg.animations[animKey];
      // Cycle smoothly across active strike frames (1..N-1) during STRIKE, or iconic mid-slash frame when static
      frameIdx =
        options?.animProgress !== undefined
          ? Math.min(spec.frames - 1, 1 + Math.floor(progress * Math.max(1, spec.frames - 1)))
          : Math.min(spec.frames - 1, 2);
    } else if (col === SPRITE_COL.FOLLOW_THROUGH) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      frameIdx = cfg.animations[animKey].frames - 1;
    } else {
      animKey = 'idle';
      frameIdx =
        options?.animTimeSec !== undefined
          ? Math.floor(t * cfg.animations.idle.fps) % cfg.animations.idle.frames
          : 0;
    }

    const spec = cfg.animations[animKey];
    const safeRow = Math.max(0, Math.min(cfg.rows - 1, spec.row));
    const safeCol = Math.max(0, Math.min(cfg.cols - 1, frameIdx));

    return {
      image: entry.image,
      sx: safeCol * cellW,
      sy: safeRow * cellH,
      sw: cellW,
      sh: cellH,
      bodyAnchor: spec.bodyAnchor,
    };
  }

  private getScratchCanvas(w: number, h: number): HTMLCanvasElement {
    if (!this.scratchCanvas) {
      this.scratchCanvas = document.createElement('canvas');
    }
    const iw = Math.max(1, Math.ceil(w));
    const ih = Math.max(1, Math.ceil(h));
    if (this.scratchCanvas.width !== iw || this.scratchCanvas.height !== ih) {
      this.scratchCanvas.width = iw;
      this.scratchCanvas.height = ih;
    }
    return this.scratchCanvas;
  }

  // Draw a sliced frame from either a Standalone 5-Row Hero Sheet or the 15x5 Master Sprite Sheet
  // onto any 2D Canvas context with ctx.imageSmoothingEnabled = false, body-anchored alignment,
  // horizontal flip, and exact alpha-masked solid #FFFFFF HIT flash or silhouette!
  drawFrame(
    ctx: CanvasRenderingContext2D,
    row: number,
    col: SpriteFrameCol,
    centerX: number,
    centerY: number,
    drawHeight: number,
    facing: SpriteFacing = 'right',
    options?: DrawFrameOptions
  ): boolean {
    let sourceImg: HTMLImageElement | null = null;
    let sx = 0;
    let sy = 0;
    let sw = 0;
    let sh = 0;
    let bodyAnchor = 0.5;
    let isStandalone = false;

    const standalone = this.getStandaloneSource(row, col, options);
    if (standalone) {
      sourceImg = standalone.image;
      sx = standalone.sx;
      sy = standalone.sy;
      sw = standalone.sw;
      sh = standalone.sh;
      bodyAnchor = standalone.bodyAnchor;
      isStandalone = true;
    } else {
      if (!this.image || !this.loaded) return false;
      const rect = this.getSourceRect(row, col);
      if (!rect) return false;
      sourceImg = this.image;
      sx = rect.sx;
      sy = rect.sy;
      sw = rect.sw;
      sh = rect.sh;
      bodyAnchor = rect.bodyAnchor;
    }

    const aspect = sw / sh;
    const baseZoom = options?.zoomPortrait ? (isStandalone ? 1.06 : 1.16) : 1.0;
    const rowScale = HERO_ROW_RENDER_SCALE[row] ?? 1.0;
    const zoom = baseZoom * rowScale;
    let dh = Math.round(drawHeight * zoom);
    let dw = Math.round(dh * aspect);

    // Clamp width for square portraits / preview thumbnails so wide frames never overflow
    if (options?.maxWidth && dw > options.maxWidth) {
      const ratio = options.maxWidth / dw;
      dw = Math.max(1, Math.round(dw * ratio));
      dh = Math.max(1, Math.round(dh * ratio));
    }

    const anchorX = options?.centerCrop ? 0.5 : bodyAnchor;
    const dx = -Math.round(dw * anchorX);
    // Keep feet anchored to the same ground baseline when rowScale > 1
    const baseDh = Math.round(drawHeight * baseZoom);
    const dy = -Math.round(dh / 2) - Math.round((dh - baseDh) * 0.35);

    const useSmooth = options?.linearSmoothing !== false;
    ctx.save();
    ctx.imageSmoothingEnabled = useSmooth;
    if (useSmooth) {
      ctx.imageSmoothingQuality = 'high';
    }
    ctx.translate(Math.round(centerX), Math.round(centerY));
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }

    if (options?.whiteFlash || options?.silhouette) {
      const scratch = this.getScratchCanvas(dw, dh);
      const sCtx = scratch.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = useSmooth;
        if (useSmooth) {
          sCtx.imageSmoothingQuality = 'high';
        }
        sCtx.clearRect(0, 0, scratch.width, scratch.height);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-in';
        sCtx.fillStyle = options.whiteFlash ? '#FFFFFF' : '#000000';
        sCtx.fillRect(0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scratch, 0, 0, dw, dh, dx, dy, dw, dh);
      }
    } else if (options?.enemyShadowTint) {
      const scratch = this.getScratchCanvas(dw, dh);
      const sCtx = scratch.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = useSmooth;
        if (useSmooth) {
          sCtx.imageSmoothingQuality = 'high';
        }
        sCtx.clearRect(0, 0, scratch.width, scratch.height);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-atop';
        sCtx.fillStyle = 'rgba(139, 28, 72, 0.22)';
        sCtx.fillRect(0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scratch, 0, 0, dw, dh, dx, dy, dw, dh);
      } else {
        ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
      }
    } else {
      ctx.drawImage(sourceImg, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    ctx.restore();
    return true;
  }
}

export const spriteSheetManager = new SpriteSheetManager();

export function useSpriteSheetStore(): SpriteSheetSnapshot {
  const [snap, setSnap] = useState<SpriteSheetSnapshot>(() => spriteSheetManager.getSnapshot());

  useEffect(() => {
    return spriteSheetManager.subscribe(() => {
      setSnap(spriteSheetManager.getSnapshot());
    });
  }, []);

  return snap;
}

// ==================== ALPHA-KEYED VFX SPRITE SHEET MANAGER ====================
// Pre-processes every VFX sprite sheet (/assets/vfx/*) once on load into an offscreen
// <canvas> with true transparent alpha (black background keyed out cleanly with smooth
// anti-aliased luminance ramp) so additive rendering never produces a dark rectangular box.

export const VFX_SHEET_URLS = {
  fenghuang: '/assets/vfx/vfx_fenghuang_20f.png',
  geass: '/assets/vfx/vfx_geass_20f.png',
  kamehameha: '/assets/vfx/vfx_kamehameha_20f.png',
  worldBoss: '/assets/vfx/vfx_world_boss_20f.png',
  shadowMonarch: '/assets/vfx/vfx_shadow_monarch_20f.png',
  rimuru: '/assets/vfx/vfx_rimuru_20f.png',
  killua: '/assets/vfx/vfx_killua_20f.png',
  gojo: '/assets/vfx/vfx_gojo_20f.png',
  astraea: '/assets/vfx/vfx_astraea_20f.png',
  lotusWind: '/assets/vfx/vfx_lotus_wind_20f.png',
} as const;

interface CachedVfxSheetEntry {
  canvas: HTMLCanvasElement | null;
  loading: boolean;
  failed: boolean;
}

class VfxSpriteSheetManager {
  private cache = new Map<string, CachedVfxSheetEntry>();

  constructor() {
    if (typeof window !== 'undefined') {
      Object.values(VFX_SHEET_URLS).forEach((url) => {
        this.preload(url);
      });
    }
  }

  /** Convert dark/black pixels to true transparent alpha once on an offscreen canvas */
  private processImageToAlphaCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w <= 0 || h <= 0) return null;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const offCtx = off.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return null;

    offCtx.clearRect(0, 0, w, h);
    offCtx.drawImage(img, 0, 0, w, h);

    try {
      const imgData = offCtx.getImageData(0, 0, w, h);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const origA = data[i + 3];
        if (origA === 0) continue;

        const maxChannel = Math.max(r, g, b);
        if (maxChannel < 28) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
        } else if (maxChannel < 85) {
          const keyedAlpha = Math.round(((maxChannel - 28) / 57) * 255);
          data[i + 3] = Math.round((keyedAlpha * origA) / 255);
        }
      }
      offCtx.putImageData(imgData, 0, 0);
      return off;
    } catch {
      // If cross-origin canvas read is blocked, return the drawn offscreen canvas as-is
      return off;
    }
  }

  preload(url: string) {
    if (typeof window === 'undefined' || !url) return;
    const existing = this.cache.get(url);
    if (existing && (existing.canvas || existing.loading)) return;

    const entry: CachedVfxSheetEntry = { canvas: null, loading: true, failed: false };
    this.cache.set(url, entry);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      entry.canvas = this.processImageToAlphaCanvas(img);
      entry.loading = false;
      entry.failed = !entry.canvas;
    };
    img.onerror = () => {
      entry.loading = false;
      entry.failed = true;
    };
    img.src = url;
  }

  getProcessedCanvas(url: string): HTMLCanvasElement | null {
    const entry = this.cache.get(url);
    if (!entry) {
      this.preload(url);
      return null;
    }
    return entry.canvas;
  }

  /**
   * Draw a single grid frame from a pre-processed transparent VFX sprite sheet.
   * Strictly wraps drawImage inside ctx.save() -> globalCompositeOperation = 'lighter' -> ctx.restore().
   */
  drawFrame(
    ctx: CanvasRenderingContext2D,
    url: string,
    frameIndex: number,
    cols: number,
    rows: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    options?: {
      alpha?: number;
      flipX?: boolean;
      smoothing?: boolean;
    }
  ): boolean {
    const sheetCanvas = this.getProcessedCanvas(url);
    if (!sheetCanvas || sheetCanvas.width <= 0 || sheetCanvas.height <= 0) return false;

    const totalFrames = Math.max(1, cols * rows);
    const clampedFrame = Math.max(0, Math.min(totalFrames - 1, Math.floor(frameIndex)));
    const col = clampedFrame % cols;
    const row = Math.floor(clampedFrame / cols);
    const cellW = sheetCanvas.width / cols;
    const cellH = sheetCanvas.height / rows;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (options?.alpha !== undefined) {
      ctx.globalAlpha = Math.max(0, Math.min(1, options.alpha));
    }
    ctx.imageSmoothingEnabled = options?.smoothing ?? true;

    if (options?.flipX) {
      ctx.translate(dx + dw * 0.5, dy + dh * 0.5);
      ctx.scale(-1, 1);
      ctx.drawImage(
        sheetCanvas,
        col * cellW,
        row * cellH,
        cellW,
        cellH,
        -dw * 0.5,
        -dh * 0.5,
        dw,
        dh
      );
    } else {
      ctx.drawImage(sheetCanvas, col * cellW, row * cellH, cellW, cellH, dx, dy, dw, dh);
    }

    ctx.restore();
    return true;
  }
}

export const vfxSpriteSheetManager = new VfxSpriteSheetManager();

