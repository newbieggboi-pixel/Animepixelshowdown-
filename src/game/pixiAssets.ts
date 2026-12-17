// PixiJS v8 (WebGL) Asset Preloader & Nearest-Neighbor Texture Cache
// Loads all hero sprite sheets, boss sprite sheets, stage backgrounds, 20-frame VFX sheets,
// and element icons via PIXI.Assets.load() into GPU Texture Cache before entering combat.

import { Assets, Rectangle, Texture, TextureStyle } from 'pixi.js';
import {
  ALL_STAGE_BACKGROUND_URLS,
  ELEMENT_ICON_URLS,
  WORLD_BOSS_CONFIG,
  type ElementType,
} from './data';
import {
  DEFAULT_MASTER_SHEET_URL,
  DEFAULT_PREVIEW_GRID,
  HERO_ROW_RENDER_SCALE,
  MASTER_HERO_ROWS,
  REF_SHEET_HEIGHT,
  REF_SHEET_WIDTH,
  SMART_COLUMN_BANDS_768,
  SPRITE_COL,
  STANDALONE_HERO_SHEETS,
  VFX_SHEET_URLS,
  spriteSheetManager,
  type SpriteFrameCol,
  type StandaloneAnimState,
} from './spriteSheet';
import {
  DEFAULT_BOSS_SHEET_URLS,
  bossSpriteSheetManager,
} from './bossSpriteSheet';

// Use smooth LINEAR filtering across WebGL textures for crisp hero & backdrop edges without jagged pixelation
TextureStyle.defaultOptions.scaleMode = 'linear';

export interface PreloadAssetEntry {
  url: string;
  categoryLabelThai: string;
  pixelArt: boolean;
}

export interface PreloadProgress {
  loadedCount: number;
  totalCount: number;
  percent: number;
  categoryLabelThai: string;
  done: boolean;
}

export interface ResolvedFrameTexture {
  texture: Texture;
  bodyAnchor: number;
  renderScale: number;
  aspect: number;
}

const loadedTextures = new Map<string, Texture>();
const subTextureCache = new Map<string, Texture>();
let preloadedComplete = false;
let activePreloadPromise: Promise<void> | null = null;

/** Build deduplicated manifest of every battlefield visual asset */
export function buildGameAssetManifest(): PreloadAssetEntry[] {
  const seen = new Set<string>();
  const entries: PreloadAssetEntry[] = [];

  const push = (url: string | undefined, categoryLabelThai: string, pixelArt: boolean) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    entries.push({ url, categoryLabelThai, pixelArt });
  };

  // 1. Stage Backgrounds
  for (const bgUrl of ALL_STAGE_BACKGROUND_URLS) {
    push(bgUrl, 'กำลังโหลดฉากหลังสนามรบ...', true);
  }

  // 2. Master & Standalone Hero Sprite Sheets (smooth LINEAR filtering)
  push(DEFAULT_MASTER_SHEET_URL, 'กำลังโหลดสไปรต์ชีตฮีโร่หลัก...', false);
  for (const cfg of Object.values(STANDALONE_HERO_SHEETS)) {
    push(cfg.imageUrl, 'กำลังโหลดสไปรต์ตัวละครฮีโร่...', false);
  }

  // 3. Elemental Raid Bosses & Global World Boss
  for (const bossUrl of Object.values(DEFAULT_BOSS_SHEET_URLS)) {
    push(bossUrl, 'กำลังโหลดสไปรต์บอสธาตุ...', true);
  }
  push(WORLD_BOSS_CONFIG.spriteUrl, 'กำลังโหลดสไปรต์บอสโลก...', true);

  // 4. All 20-Frame VFX Sprite Sheets (UR / SECRET / World Boss)
  for (const vfxUrl of Object.values(VFX_SHEET_URLS)) {
    push(vfxUrl, 'กำลังโหลดแผ่นเอฟเฟกต์ VFX 20 เฟรม...', false);
  }

  // 5. Element Icons
  for (const iconUrl of Object.values(ELEMENT_ICON_URLS)) {
    push(iconUrl, 'กำลังโหลดไอคอนธาตุ...', true);
  }

  return entries;
}

export function isGameAssetsPreloaded(): boolean {
  return preloadedComplete;
}

/**
 * Preload every game visual asset into PIXI.Assets GPU Texture Cache with live 0-100% progress.
 * Safe against individual 404/network errors so the preloader never stalls.
 */
export function preloadAllGameAssets(
  onProgress?: (progress: PreloadProgress) => void
): Promise<void> {
  const manifest = buildGameAssetManifest();
  const totalCount = Math.max(1, manifest.length);

  if (preloadedComplete) {
    onProgress?.({
      loadedCount: totalCount,
      totalCount,
      percent: 100,
      categoryLabelThai: 'พร้อมเข้าสู่สนามรบ!',
      done: true,
    });
    return Promise.resolve();
  }

  if (activePreloadPromise) {
    return activePreloadPromise.then(() => {
      onProgress?.({
        loadedCount: totalCount,
        totalCount,
        percent: 100,
        categoryLabelThai: 'พร้อมเข้าสู่สนามรบ!',
        done: true,
      });
    });
  }

  activePreloadPromise = (async () => {
    let loadedCount = 0;
    const emit = (label: string, done = false) => {
      const percent = done ? 100 : Math.min(99, Math.round((loadedCount / totalCount) * 100));
      onProgress?.({
        loadedCount,
        totalCount,
        percent,
        categoryLabelThai: label,
        done,
      });
    };

    emit(manifest[0]?.categoryLabelThai ?? 'กำลังเตรียมทรัพยากรเกม...', false);

    // Load in controlled concurrent batches of 6 via PIXI.Assets.load()
    const CONCURRENCY = 6;
    let cursor = 0;

    const worker = async () => {
      while (cursor < manifest.length) {
        const idx = cursor++;
        const item = manifest[idx];
        try {
          const tex = await Assets.load<Texture>(item.url);
          if (tex && tex.source) {
            tex.source.scaleMode = item.pixelArt ? 'nearest' : 'linear';
            loadedTextures.set(item.url, tex);
          }
        } catch {
          // Keep going gracefully if any optional asset fails to load
        } finally {
          loadedCount += 1;
          emit(item.categoryLabelThai, false);
        }
      }
    };

    const workers: Promise<void>[] = [];
    for (let i = 0; i < Math.min(CONCURRENCY, manifest.length); i++) {
      workers.push(worker());
    }
    await Promise.all(workers);

    preloadedComplete = true;
    emit('พร้อมเข้าสู่สนามรบ!', true);
  })();

  return activePreloadPromise;
}

/** Synchronously fetch a preloaded Pixi Texture from cache (and trigger lazy load if missing) */
export function getCachedPixiTexture(
  url: string,
  scaleMode: 'nearest' | 'linear' = 'linear'
): Texture | null {
  if (!url) return null;
  const cached = loadedTextures.get(url);
  if (cached && cached.source) return cached;

  if (Assets.cache.has(url)) {
    const tex = Assets.cache.get<Texture>(url);
    if (tex && tex.source) {
      tex.source.scaleMode = scaleMode;
      loadedTextures.set(url, tex);
      return tex;
    }
  }

  // Trigger non-blocking background load if an asset URL wasn't in initial manifest
  void Assets.load<Texture>(url)
    .then((tex) => {
      if (tex && tex.source) {
        tex.source.scaleMode = scaleMode;
        loadedTextures.set(url, tex);
      }
    })
    .catch(() => {});

  return null;
}

/** Get or create a cached sub-Texture slice from a base sheet Texture (zero per-frame allocations) */
function getSlicedSubTexture(
  cacheKey: string,
  baseTex: Texture,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  scaleMode: 'nearest' | 'linear' = 'linear'
): Texture {
  const existing = subTextureCache.get(cacheKey);
  if (existing && existing.source === baseTex.source) {
    return existing;
  }
  const srcW = Math.max(1, baseTex.source.pixelWidth || baseTex.width);
  const srcH = Math.max(1, baseTex.source.pixelHeight || baseTex.height);
  const x = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
  const y = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
  const w = Math.max(1, Math.min(srcW - x, Math.floor(sw)));
  const h = Math.max(1, Math.min(srcH - y, Math.floor(sh)));

  baseTex.source.scaleMode = scaleMode;
  const sub = new Texture({
    source: baseTex.source,
    frame: new Rectangle(x, y, w, h),
  });
  subTextureCache.set(cacheKey, sub);
  return sub;
}

/** Resolve cached Pixi Texture for a 20-frame (5x4) VFX sprite sheet frame */
export function getVfxFrameTexture(
  url: string,
  frameIndex: number,
  cols = 5,
  rows = 4
): Texture | null {
  const baseTex = getCachedPixiTexture(url);
  if (!baseTex) return null;

  const total = Math.max(1, cols * rows);
  const idx = Math.max(0, Math.min(total - 1, Math.floor(frameIndex)));
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const srcW = baseTex.source.pixelWidth || baseTex.width;
  const srcH = baseTex.source.pixelHeight || baseTex.height;
  if (srcW <= 0 || srcH <= 0) return null;

  const cellW = srcW / cols;
  const cellH = srcH / rows;
  const key = `vfx|${url}|${cols}x${rows}|${idx}`;
  return getSlicedSubTexture(key, baseTex, col * cellW, row * cellH, cellW, cellH, 'nearest');
}

/** Resolve cached Pixi Texture for World Boss 4x4 sprite sheet */
export function getWorldBossFrameTexture(rowIdx: number, colIdx: number): Texture | null {
  const url = WORLD_BOSS_CONFIG.spriteUrl;
  const baseTex = getCachedPixiTexture(url);
  if (!baseTex) return null;

  const srcW = baseTex.source.pixelWidth || baseTex.width;
  const srcH = baseTex.source.pixelHeight || baseTex.height;
  if (srcW <= 0 || srcH <= 0) return null;

  const cellW = srcW / 4;
  const cellH = srcH / 4;
  const r = Math.max(0, Math.min(3, Math.floor(rowIdx)));
  const c = Math.max(0, Math.min(3, Math.floor(colIdx)));
  const key = `wb|${r}|${c}`;
  return getSlicedSubTexture(key, baseTex, c * cellW, r * cellH, cellW, cellH, 'nearest');
}

/** Resolve cached Pixi Texture for an Elemental Raid Boss 1x5 sprite sheet */
export function getElementalBossFrameTexture(
  element: ElementType,
  col: SpriteFrameCol
): ResolvedFrameTexture | null {
  const url = bossSpriteSheetManager.getBossSheetUrl(element);
  const baseTex = getCachedPixiTexture(url);
  if (!baseTex) return null;

  const srcW = baseTex.source.pixelWidth || baseTex.width;
  const srcH = baseTex.source.pixelHeight || baseTex.height;
  if (srcW <= 0 || srcH <= 0) return null;

  const rect = bossSpriteSheetManager.getBossFrameRect(element, col);
  const sx = rect ? rect.sx : (srcW / 5) * col;
  const sy = rect ? rect.sy : 0;
  const sw = rect ? rect.sw : srcW / 5;
  const sh = rect ? rect.sh : srcH;
  const bodyAnchor = rect ? rect.bodyAnchor : col === 2 ? 0.36 : col === 4 ? 0.62 : 0.5;
  const key = `boss|${element}|${url}|${col}|${Math.round(sx)}_${Math.round(sy)}_${Math.round(sw)}_${Math.round(sh)}`;
  const texture = getSlicedSubTexture(key, baseTex, sx, sy, sw, sh, 'nearest');
  return {
    texture,
    bodyAnchor,
    renderScale: 1,
    aspect: sw / Math.max(1, sh),
  };
}

/** Resolve cached Pixi Texture for any hero (standalone multi-row sheet OR 15x5 master sheet) */
export function getHeroFrameTexture(
  row: number,
  col: SpriteFrameCol,
  options?: {
    animTimeSec?: number;
    animProgress?: number;
    isUltimate?: boolean;
    isDead?: boolean;
    whiteFlash?: boolean;
  }
): ResolvedFrameTexture | null {
  const renderScale = HERO_ROW_RENDER_SCALE[row] ?? 1;

  // 1. Standalone hero sprite sheet (rows 15..54)
  const standaloneCfg = STANDALONE_HERO_SHEETS[row];
  if (standaloneCfg) {
    const baseTex = getCachedPixiTexture(standaloneCfg.imageUrl);
    if (!baseTex) return null;

    const nw = baseTex.source.pixelWidth || baseTex.width;
    const nh = baseTex.source.pixelHeight || baseTex.height;
    if (nw <= 0 || nh <= 0) return null;

    const cellW = nw / standaloneCfg.cols;
    const cellH = nh / standaloneCfg.rows;
    const t = options?.animTimeSec ?? 0;
    const progress = Math.max(0, Math.min(0.999, options?.animProgress ?? 0.5));

    let animKey: StandaloneAnimState = 'idle';
    let frameIdx = 0;

    if (options?.isDead) {
      animKey = 'hit';
      frameIdx = standaloneCfg.animations.hit.frames - 1;
    } else if (options?.whiteFlash && col === SPRITE_COL.IDLE) {
      animKey = 'hit';
      frameIdx = Math.floor(t * standaloneCfg.animations.hit.fps) % Math.max(1, standaloneCfg.animations.hit.frames);
    } else if (col === SPRITE_COL.DASH) {
      animKey = 'run';
      frameIdx = Math.floor(t * standaloneCfg.animations.run.fps) % Math.max(1, standaloneCfg.animations.run.frames);
    } else if (col === SPRITE_COL.WINDUP) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      frameIdx = 0;
    } else if (col === SPRITE_COL.STRIKE) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      const spec = standaloneCfg.animations[animKey];
      frameIdx =
        options?.animProgress !== undefined
          ? Math.min(spec.frames - 1, 1 + Math.floor(progress * Math.max(1, spec.frames - 1)))
          : Math.min(spec.frames - 1, 2);
    } else if (col === SPRITE_COL.FOLLOW_THROUGH) {
      animKey = options?.isUltimate ? 'skill' : 'attack';
      frameIdx = standaloneCfg.animations[animKey].frames - 1;
    } else {
      animKey = 'idle';
      frameIdx =
        options?.animTimeSec !== undefined
          ? Math.floor(t * standaloneCfg.animations.idle.fps) % Math.max(1, standaloneCfg.animations.idle.frames)
          : 0;
    }

    const spec = standaloneCfg.animations[animKey];
    const safeRow = Math.max(0, Math.min(standaloneCfg.rows - 1, spec.row));
    const safeCol = Math.max(0, Math.min(standaloneCfg.cols - 1, frameIdx));
    const key = `sh|${row}|${safeRow}|${safeCol}`;
    const texture = getSlicedSubTexture(
      key,
      baseTex,
      safeCol * cellW,
      safeRow * cellH,
      cellW,
      cellH,
      'linear'
    );
    return {
      texture,
      bodyAnchor: spec.bodyAnchor,
      renderScale,
      aspect: cellW / Math.max(1, cellH),
    };
  }

  // 2. 15x5 Master Sprite Sheet (rows 0..14)
  const snap = spriteSheetManager.getSnapshot();
  const baseTex = getCachedPixiTexture(snap.imageUrl || DEFAULT_MASTER_SHEET_URL, 'linear');
  if (!baseTex) return null;

  const nw = baseTex.source.pixelWidth || baseTex.width;
  const nh = baseTex.source.pixelHeight || baseTex.height;
  if (nw <= 0 || nh <= 0) return null;

  const grid = snap.grid;
  const clampedRow = Math.max(0, Math.min(MASTER_HERO_ROWS - 1, Math.floor(row)));
  const startYPct = grid.startY / REF_SHEET_HEIGHT;
  const cellHPct = grid.cellHeight / REF_SHEET_HEIGHT;
  const sh = Math.max(1, cellHPct * nh);
  const sy = Math.max(0, Math.min(nh - sh, (startYPct + clampedRow * cellHPct) * nh));

  let sx: number;
  let sw: number;
  let bodyAnchor = 0.5;

  if (grid.useSmartColumns) {
    const band = SMART_COLUMN_BANDS_768[col];
    const shiftX = grid.startX - DEFAULT_PREVIEW_GRID.startX;
    const refX0 = band.x0 + shiftX;
    const refW = band.x1 - band.x0;
    sw = Math.max(1, (refW / REF_SHEET_WIDTH) * nw);
    sx = Math.max(0, Math.min(nw - sw, (refX0 / REF_SHEET_WIDTH) * nw));
    bodyAnchor = band.bodyAnchor;
  } else {
    const startXPct = grid.startX / REF_SHEET_WIDTH;
    const cellWPct = grid.cellWidth / REF_SHEET_WIDTH;
    sw = Math.max(1, cellWPct * nw);
    sx = Math.max(0, Math.min(nw - sw, (startXPct + col * cellWPct) * nw));
  }

  const key = `ms|${snap.version}|${clampedRow}|${col}`;
  const texture = getSlicedSubTexture(key, baseTex, sx, sy, sw, sh, 'linear');
  return {
    texture,
    bodyAnchor,
    renderScale,
    aspect: sw / Math.max(1, sh),
  };
}
