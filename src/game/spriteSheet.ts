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
export const TOTAL_HERO_ROWS = 15;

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

class SpriteSheetManager {
  private image: HTMLImageElement | null = null;
  private loaded = false;
  private imageUrl = DEFAULT_MASTER_SHEET_URL;
  private isCustomUpload = false;
  private grid: SpriteGridConfig = loadSavedGrid();
  private version = 1;
  private listeners = new Set<() => void>();
  private scratchCanvas: HTMLCanvasElement | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadImage(DEFAULT_MASTER_SHEET_URL, false);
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

  // Compute exact pixel source rectangle on the loaded 15x5 image using percentage coordinates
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

    const clampedRow = Math.max(0, Math.min(TOTAL_HERO_ROWS - 1, Math.floor(row)));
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

  // Draw a sliced frame from the 15x5 Master Sprite Sheet onto any 2D Canvas context
  // with ctx.imageSmoothingEnabled = false, body-anchored alignment (zero jump on wide STRIKE/DASH frames),
  // enemy horizontal flip, and exact alpha-masked solid #FFFFFF HIT flash!
  drawFrame(
    ctx: CanvasRenderingContext2D,
    row: number,
    col: SpriteFrameCol,
    centerX: number,
    centerY: number,
    drawHeight: number,
    facing: SpriteFacing = 'right',
    options?: {
      whiteFlash?: boolean;
      silhouette?: boolean;
      enemyShadowTint?: boolean;
      zoomPortrait?: boolean;
      centerCrop?: boolean;
      maxWidth?: number;
    }
  ): boolean {
    if (!this.image || !this.loaded) return false;
    const rect = this.getSourceRect(row, col);
    if (!rect) return false;

    const { sx, sy, sw, sh, bodyAnchor } = rect;
    const aspect = sw / sh;
    const zoom = options?.zoomPortrait ? 1.16 : 1.0;
    let dh = Math.round(drawHeight * zoom);
    let dw = Math.round(dh * aspect);

    // Clamp width for square portraits / preview thumbnails so wide Col 2/Col 4 frames never overflow
    if (options?.maxWidth && dw > options.maxWidth) {
      const ratio = options.maxWidth / dw;
      dw = Math.max(1, Math.round(dw * ratio));
      dh = Math.max(1, Math.round(dh * ratio));
    }

    const anchorX = options?.centerCrop ? 0.5 : bodyAnchor;
    const dx = -Math.round(dw * anchorX);
    const dy = -Math.round(dh / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(centerX), Math.round(centerY));
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }

    if (options?.whiteFlash || options?.silhouette) {
      const scratch = this.getScratchCanvas(dw, dh);
      const sCtx = scratch.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = false;
        sCtx.clearRect(0, 0, scratch.width, scratch.height);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(this.image, sx, sy, sw, sh, 0, 0, dw, dh);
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
        sCtx.imageSmoothingEnabled = false;
        sCtx.clearRect(0, 0, scratch.width, scratch.height);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(this.image, sx, sy, sw, sh, 0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-atop';
        sCtx.fillStyle = 'rgba(139, 28, 72, 0.22)';
        sCtx.fillRect(0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scratch, 0, 0, dw, dh, dx, dy, dw, dh);
      } else {
        ctx.drawImage(this.image, sx, sy, sw, sh, dx, dy, dw, dh);
      }
    } else {
      ctx.drawImage(this.image, sx, sy, sw, sh, dx, dy, dw, dh);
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
