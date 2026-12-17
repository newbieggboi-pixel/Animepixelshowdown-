import { useEffect, useState } from 'react';
import type { ElementType } from './data';
import type { SpriteFacing, SpriteFrameCol } from './spriteSheet';

// Exact verified 1x5 Boss Sprite Sheet URLs (1 Row x 5 Columns, facing RIGHT in source -> flipped LEFT in battle)
// Col 0 = IDLE | Col 1 = CHARGE/WINDUP | Col 2 = ATTACK/SKILL | Col 3 = POST-ATTACK | Col 4 = DASH
export const DEFAULT_BOSS_SHEET_URLS: Record<ElementType, string> = {
  Fire: '/assets/aistudio/1796822892725_ecc49e63.png',
  Water: '/assets/aistudio/1796822908945_f4b316d5.png',
  Wind: '/assets/aistudio/1796822919200_1784f858.png',
  Light: '/assets/aistudio/1796822928288_03bb2aad.png',
  Dark: '/assets/aistudio/1796822932826_38a6dd9c.png',
};

export const ROBLOX_BOSS_ASSET_IDS: Record<ElementType, string> = {
  Fire: 'rbxassetid://BOSS_FIRE_ID',
  Water: 'rbxassetid://BOSS_WATER_ID',
  Wind: 'rbxassetid://BOSS_WIND_ID',
  Light: 'rbxassetid://BOSS_LIGHT_ID',
  Dark: 'rbxassetid://BOSS_DARK_ID',
};

export const BOSS_FRAME_LABELS: Record<SpriteFrameCol, string> = {
  0: 'IDLE',
  1: 'CHARGE',
  2: 'ATTACK',
  3: 'RECOVER',
  4: 'DASH',
};

export interface BossFrameRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  bodyAnchor: number; // Horizontal body anchor in [0..1] for seamless transitions across wide Col 2 / Col 4
}

interface BossSheetEntry {
  source: HTMLImageElement | HTMLCanvasElement | null;
  loaded: boolean;
  url: string;
  isCustomUpload: boolean;
  naturalWidth: number;
  naturalHeight: number;
  frames: Record<SpriteFrameCol, BossFrameRect> | null;
}

export interface BossSpriteSnapshot {
  entries: Record<
    ElementType,
    {
      loaded: boolean;
      isCustomUpload: boolean;
      naturalWidth: number;
      naturalHeight: number;
    }
  >;
  version: number;
}

const ALL_ELEMENTS: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

// Default body anchors per column (Col 2 has weapon/VFX extending right, Col 4 has motion trail extending left)
const DEFAULT_COL_ANCHORS: Record<SpriteFrameCol, number> = {
  0: 0.5,
  1: 0.5,
  2: 0.36,
  3: 0.48,
  4: 0.62,
};

// Detect if an image has an opaque white background (e.g. user-uploaded non-transparent PNG)
// and remove ONLY the border-connected white background via BFS flood-fill so Light Boss's white armor stays intact!
function stripBorderWhiteIfOpaque(img: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (w <= 0 || h <= 0) return img;

  const probe = document.createElement('canvas');
  probe.width = Math.min(w, 64);
  probe.height = Math.min(h, 32);
  const pCtx = probe.getContext('2d');
  if (!pCtx) return img;
  pCtx.drawImage(img, 0, 0, probe.width, probe.height);
  const pData = pCtx.getImageData(0, 0, probe.width, probe.height).data;

  const corners = [
    0,
    (probe.width - 1) * 4,
    (probe.height - 1) * probe.width * 4,
    (probe.height * probe.width - 1) * 4,
  ];
  let opaqueWhiteCorners = 0;
  for (const idx of corners) {
    const r = pData[idx];
    const g = pData[idx + 1];
    const b = pData[idx + 2];
    const a = pData[idx + 3];
    if (a > 240 && r > 240 && g > 240 && b > 240) {
      opaqueWhiteCorners++;
    }
  }

  // Already has transparent corners -> keep original high-res image untouched!
  if (opaqueWhiteCorners < 3) return img;

  // Work at capped processing resolution (max 1600px wide) so flood-fill is instant (<15ms)
  const scale = w > 1600 ? 1600 / w : 1;
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0, cw, ch);

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;
  const visited = new Uint8Array(cw * ch);
  const queue = new Int32Array(cw * ch);
  let head = 0;
  let tail = 0;

  const isNearWhite = (pIdx: number) => {
    const i = pIdx * 4;
    return data[i + 3] > 16 && data[i] > 236 && data[i + 1] > 236 && data[i + 2] > 236;
  };

  const enqueue = (x: number, y: number) => {
    const pIdx = y * cw + x;
    if (visited[pIdx]) return;
    if (!isNearWhite(pIdx)) return;
    visited[pIdx] = 1;
    queue[tail++] = pIdx;
  };

  for (let x = 0; x < cw; x++) {
    enqueue(x, 0);
    enqueue(x, ch - 1);
  }
  for (let y = 0; y < ch; y++) {
    enqueue(0, y);
    enqueue(cw - 1, y);
  }

  while (head < tail) {
    const pIdx = queue[head++];
    data[pIdx * 4 + 3] = 0;
    const x = pIdx % cw;
    const y = (pIdx - x) / cw;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < cw) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < ch) enqueue(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

// Compute tight vertical crop + clean 5-column horizontal bounds so all 5 poses align seamlessly with zero clipping
function computeBossFrameRects(
  source: HTMLImageElement | HTMLCanvasElement
): Record<SpriteFrameCol, BossFrameRect> {
  const swFull = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const shFull = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const uniformW = swFull / 5;

  const fallback: Record<SpriteFrameCol, BossFrameRect> = {
    0: { sx: 0, sy: 0, sw: uniformW, sh: shFull, bodyAnchor: DEFAULT_COL_ANCHORS[0] },
    1: { sx: uniformW, sy: 0, sw: uniformW, sh: shFull, bodyAnchor: DEFAULT_COL_ANCHORS[1] },
    2: { sx: uniformW * 2, sy: 0, sw: uniformW, sh: shFull, bodyAnchor: DEFAULT_COL_ANCHORS[2] },
    3: { sx: uniformW * 3, sy: 0, sw: uniformW, sh: shFull, bodyAnchor: DEFAULT_COL_ANCHORS[3] },
    4: { sx: uniformW * 4, sy: 0, sw: uniformW, sh: shFull, bodyAnchor: DEFAULT_COL_ANCHORS[4] },
  };

  // Downsample to 500px wide for ultra-fast alpha projection profiling
  const scanW = Math.min(500, Math.max(50, Math.round(swFull / 6)));
  const scanH = Math.max(20, Math.round((shFull / Math.max(1, swFull)) * scanW));
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const sCtx = scanCanvas.getContext('2d');
  if (!sCtx) return fallback;

  sCtx.clearRect(0, 0, scanW, scanH);
  sCtx.drawImage(source, 0, 0, scanW, scanH);
  const pixels = sCtx.getImageData(0, 0, scanW, scanH).data;

  // 1. Find global vertical bounds (minY..maxY) across all 5 frames so scale is 100% consistent
  let minY = scanH;
  let maxY = 0;
  const colActivity = new Uint32Array(scanW);

  for (let y = 0; y < scanH; y++) {
    for (let x = 0; x < scanW; x++) {
      const a = pixels[(y * scanW + x) * 4 + 3];
      if (a > 20) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        colActivity[x] += 1;
      }
    }
  }

  if (maxY <= minY) return fallback;

  // Add subtle 3% vertical padding so glow/tips never clip
  const padY = Math.max(2, Math.round((maxY - minY) * 0.03));
  const cropY0 = Math.max(0, minY - padY);
  const cropY1 = Math.min(scanH, maxY + padY);
  const sy = (cropY0 / scanH) * shFull;
  const sh = Math.max(1, ((cropY1 - cropY0) / scanH) * shFull);

  // 2. Find the 4 valley splits between the 5 boss poses (search around 20%, 40%, 60%, 80% of width)
  const splitXs: number[] = [0];
  for (let boundary = 1; boundary <= 4; boundary++) {
    const ideal = Math.round((scanW * boundary) / 5);
    const searchRadius = Math.round(scanW * 0.065);
    const lo = Math.max(1, ideal - searchRadius);
    const hi = Math.min(scanW - 2, ideal + searchRadius);

    let bestX = ideal;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let x = lo; x <= hi; x++) {
      // Slight bias toward ideal position when multiple empty columns exist
      const distPenalty = Math.abs(x - ideal) * 0.02;
      const score = colActivity[x] + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestX = x;
      }
    }
    splitXs.push(bestX);
  }
  splitXs.push(scanW);

  // 3. Tighten each column's horizontal bounds around opaque pixels within its band
  const rects = {} as Record<SpriteFrameCol, BossFrameRect>;
  for (let c = 0; c < 5; c++) {
    const bandStart = splitXs[c];
    const bandEnd = splitXs[c + 1];
    let left = bandStart;
    let right = bandEnd - 1;
    while (left < bandEnd && colActivity[left] === 0) left++;
    while (right > left && colActivity[right] === 0) right--;
    if (right <= left) {
      left = bandStart;
      right = bandEnd - 1;
    } else {
      left = Math.max(bandStart, left - 2);
      right = Math.min(bandEnd - 1, right + 2);
    }

    const sx = (left / scanW) * swFull;
    const sw = Math.max(1, ((right - left + 1) / scanW) * swFull);
    const colKey = c as SpriteFrameCol;
    rects[colKey] = {
      sx,
      sy,
      sw,
      sh,
      bodyAnchor: DEFAULT_COL_ANCHORS[colKey],
    };
  }

  return rects;
}

class BossSpriteSheetManager {
  private entries: Record<ElementType, BossSheetEntry>;
  private version = 1;
  private listeners = new Set<() => void>();
  private scratchCanvas: HTMLCanvasElement | null = null;

  constructor() {
    this.entries = {
      Fire: this.createEmptyEntry(DEFAULT_BOSS_SHEET_URLS.Fire),
      Water: this.createEmptyEntry(DEFAULT_BOSS_SHEET_URLS.Water),
      Wind: this.createEmptyEntry(DEFAULT_BOSS_SHEET_URLS.Wind),
      Light: this.createEmptyEntry(DEFAULT_BOSS_SHEET_URLS.Light),
      Dark: this.createEmptyEntry(DEFAULT_BOSS_SHEET_URLS.Dark),
    };

    if (typeof window !== 'undefined') {
      for (const el of ALL_ELEMENTS) {
        this.loadBossImage(el, DEFAULT_BOSS_SHEET_URLS[el], false);
      }
    }
  }

  private createEmptyEntry(url: string): BossSheetEntry {
    return {
      source: null,
      loaded: false,
      url,
      isCustomUpload: false,
      naturalWidth: 0,
      naturalHeight: 0,
      frames: null,
    };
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

  getSnapshot(): BossSpriteSnapshot {
    return {
      entries: {
        Fire: {
          loaded: this.entries.Fire.loaded,
          isCustomUpload: this.entries.Fire.isCustomUpload,
          naturalWidth: this.entries.Fire.naturalWidth,
          naturalHeight: this.entries.Fire.naturalHeight,
        },
        Water: {
          loaded: this.entries.Water.loaded,
          isCustomUpload: this.entries.Water.isCustomUpload,
          naturalWidth: this.entries.Water.naturalWidth,
          naturalHeight: this.entries.Water.naturalHeight,
        },
        Wind: {
          loaded: this.entries.Wind.loaded,
          isCustomUpload: this.entries.Wind.isCustomUpload,
          naturalWidth: this.entries.Wind.naturalWidth,
          naturalHeight: this.entries.Wind.naturalHeight,
        },
        Light: {
          loaded: this.entries.Light.loaded,
          isCustomUpload: this.entries.Light.isCustomUpload,
          naturalWidth: this.entries.Light.naturalWidth,
          naturalHeight: this.entries.Light.naturalHeight,
        },
        Dark: {
          loaded: this.entries.Dark.loaded,
          isCustomUpload: this.entries.Dark.isCustomUpload,
          naturalWidth: this.entries.Dark.naturalWidth,
          naturalHeight: this.entries.Dark.naturalHeight,
        },
      },
      version: this.version,
    };
  }

  loadBossImage(element: ElementType, url: string, isCustom: boolean) {
    const prev = this.entries[element];
    if (prev.isCustomUpload && prev.url.startsWith('blob:') && prev.url !== url) {
      URL.revokeObjectURL(prev.url);
    }

    this.entries[element] = {
      source: null,
      loaded: false,
      url,
      isCustomUpload: isCustom,
      naturalWidth: 0,
      naturalHeight: 0,
      frames: null,
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const processed = stripBorderWhiteIfOpaque(img);
      const frames = computeBossFrameRects(processed);
      this.entries[element] = {
        source: processed,
        loaded: true,
        url,
        isCustomUpload: isCustom,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        frames,
      };
      this.emit();
    };
    img.onerror = () => {
      this.entries[element].loaded = false;
      this.emit();
    };
    img.src = url;
    this.emit();
  }

  uploadBossFile(element: ElementType, file: File) {
    const url = URL.createObjectURL(file);
    this.loadBossImage(element, url, true);
  }

  resetBossSheet(element: ElementType) {
    this.loadBossImage(element, DEFAULT_BOSS_SHEET_URLS[element], false);
  }

  resetAllBossSheets() {
    for (const el of ALL_ELEMENTS) {
      this.resetBossSheet(el);
    }
  }

  getBossFrameRect(element: ElementType, col: SpriteFrameCol): BossFrameRect | null {
    const entry = this.entries[element];
    if (!entry || !entry.loaded || !entry.frames) return null;
    return entry.frames[col] ?? null;
  }

  getBossSheetUrl(element: ElementType): string {
    return this.entries[element]?.url ?? DEFAULT_BOSS_SHEET_URLS[element];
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

  drawBossFrame(
    ctx: CanvasRenderingContext2D,
    element: ElementType,
    col: SpriteFrameCol,
    centerX: number,
    centerY: number,
    drawHeight: number,
    facing: SpriteFacing = 'left',
    options?: {
      whiteFlash?: boolean;
      maxWidth?: number;
      centerCrop?: boolean;
    }
  ): boolean {
    const entry = this.entries[element];
    if (!entry || !entry.loaded || !entry.source || !entry.frames) return false;

    const rect = entry.frames[col];
    if (!rect) return false;

    const { sx, sy, sw, sh, bodyAnchor } = rect;
    const aspect = sw / Math.max(1, sh);
    let dh = Math.round(drawHeight);
    let dw = Math.round(dh * aspect);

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
    // All 5 Boss sprite sheets face RIGHT by default -> flip horizontally when facing LEFT toward the player's squad!
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }

    if (options?.whiteFlash) {
      const scratch = this.getScratchCanvas(dw, dh);
      const sCtx = scratch.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = false;
        sCtx.clearRect(0, 0, scratch.width, scratch.height);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(entry.source, sx, sy, sw, sh, 0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-in';
        sCtx.fillStyle = '#FFFFFF';
        sCtx.fillRect(0, 0, dw, dh);
        sCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scratch, 0, 0, dw, dh, dx, dy, dw, dh);
      }
    } else {
      ctx.drawImage(entry.source, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    ctx.restore();
    return true;
  }
}

export const bossSpriteSheetManager = new BossSpriteSheetManager();

export function useBossSpriteStore(): BossSpriteSnapshot {
  const [snap, setSnap] = useState<BossSpriteSnapshot>(() => bossSpriteSheetManager.getSnapshot());

  useEffect(() => {
    return bossSpriteSheetManager.subscribe(() => {
      setSnap(bossSpriteSheetManager.getSnapshot());
    });
  }, []);

  return snap;
}
