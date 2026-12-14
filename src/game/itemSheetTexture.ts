import { useEffect, useState } from 'react';

export const DEFAULT_ITEM_SHEET_URL = '/assets/aistudio/1796835171028_899cabad.png';

const STORAGE_CUSTOM_ITEM_SHEET_KEY = 'anime_pixel_custom_item_sheet_v1';

// Measured pixel dimensions of Fantasy RPG Item Icon Collection sprite sheet (2496 x 1664)
export const ITEM_SHEET_REF_W = 2496;
export const ITEM_SHEET_REF_H = 1664;

export interface ItemSheetSlice {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ITEM_SHEET_SLICES = {
  // Row 1: WEAPON (R Blue, SR Purple, SSR Gold, UR Prismatic)
  r_wpn_0: { x: 287, y: 284, w: 152, h: 166 },
  r_wpn_1: { x: 451, y: 284, w: 150, h: 167 },
  r_wpn_2: { x: 611, y: 285, w: 153, h: 166 },
  r_wpn_3: { x: 777, y: 284, w: 158, h: 167 },
  sr_wpn_0: { x: 973, y: 285, w: 144, h: 165 },
  sr_wpn_1: { x: 1124, y: 285, w: 137, h: 166 },
  sr_wpn_2: { x: 1267, y: 285, w: 135, h: 166 },
  sr_wpn_3: { x: 1406, y: 286, w: 133, h: 165 },
  ssr_wpn_0: { x: 1565, y: 285, w: 139, h: 166 },
  ssr_wpn_1: { x: 1708, y: 285, w: 136, h: 170 },
  ssr_wpn_2: { x: 1847, y: 286, w: 142, h: 166 },
  ur_wpn_0: { x: 2022, y: 285, w: 126, h: 166 },
  ur_wpn_1: { x: 2151, y: 289, w: 115, h: 158 },
  ur_wpn_2: { x: 2268, y: 289, w: 105, h: 158 },
  ur_wpn_3: { x: 2372, y: 289, w: 92, h: 158 },

  // Row 2: ARMOR (R Blue, SR Purple, SSR Gold, UR Prismatic)
  r_arm_0: { x: 287, y: 491, w: 153, h: 164 },
  r_arm_1: { x: 452, y: 491, w: 152, h: 165 },
  r_arm_2: { x: 615, y: 491, w: 156, h: 165 },
  r_arm_3: { x: 783, y: 491, w: 156, h: 165 },
  sr_arm_0: { x: 974, y: 492, w: 145, h: 163 },
  sr_arm_1: { x: 1125, y: 492, w: 138, h: 163 },
  sr_arm_2: { x: 1269, y: 492, w: 136, h: 164 },
  sr_arm_3: { x: 1408, y: 493, w: 133, h: 163 },
  ssr_arm_0: { x: 1568, y: 492, w: 140, h: 163 },
  ssr_arm_1: { x: 1712, y: 492, w: 137, h: 164 },
  ssr_arm_2: { x: 1851, y: 492, w: 139, h: 164 },
  ur_arm_0: { x: 2022, y: 492, w: 128, h: 160 },
  ur_arm_1: { x: 2154, y: 492, w: 119, h: 164 },
  ur_arm_2: { x: 2275, y: 496, w: 94, h: 156 },
  ur_arm_3: { x: 2370, y: 496, w: 92, h: 160 },

  // Row 3: RELIC (R Blue, SR Purple, SSR Gold, UR Prismatic)
  r_rel_0: { x: 288, y: 695, w: 154, h: 152 },
  r_rel_1: { x: 456, y: 695, w: 152, h: 153 },
  r_rel_2: { x: 622, y: 695, w: 152, h: 152 },
  r_rel_3: { x: 788, y: 696, w: 151, h: 151 },
  sr_rel_0: { x: 974, y: 695, w: 146, h: 151 },
  sr_rel_1: { x: 1126, y: 695, w: 138, h: 152 },
  sr_rel_2: { x: 1269, y: 696, w: 137, h: 151 },
  sr_rel_3: { x: 1408, y: 696, w: 133, h: 152 },
  ssr_rel_0: { x: 1569, y: 695, w: 141, h: 152 },
  ssr_rel_1: { x: 1714, y: 696, w: 136, h: 151 },
  ssr_rel_2: { x: 1854, y: 696, w: 137, h: 152 },
  ur_rel_0: { x: 2024, y: 696, w: 128, h: 152 },
  ur_rel_1: { x: 2156, y: 698, w: 118, h: 150 },
  ur_rel_2: { x: 2275, y: 698, w: 94, h: 146 },
  ur_rel_3: { x: 2370, y: 698, w: 92, h: 150 },

  // Row 6: CHEST (Boss Chests across tiers)
  chest_r: { x: 293, y: 1276, w: 262, h: 159 },
  chest_sr: { x: 628, y: 1276, w: 246, h: 159 },
  chest_sr_plus: { x: 957, y: 1276, w: 241, h: 160 },
  chest_ssr: { x: 1296, y: 1275, w: 245, h: 169 },
  chest_raid: { x: 1635, y: 1272, w: 276, h: 170 },
  chest_ur: { x: 2024, y: 1271, w: 303, h: 173 },

  // Row 7: OTHER (Summon Ticket)
  other_ticket: { x: 1238, y: 1473, w: 159, h: 145 },
} as const satisfies Record<string, ItemSheetSlice>;

export type ItemSheetSliceKey = keyof typeof ITEM_SHEET_SLICES;

export interface ItemSheetState {
  image: HTMLImageElement | null;
  loaded: boolean;
  isCustom: boolean;
  sourceUrl: string;
  version: number;
}

class ItemSheetRegistry {
  private image: HTMLImageElement | null = null;
  private loaded = false;
  private isCustom = false;
  private sourceUrl = DEFAULT_ITEM_SHEET_URL;
  private version = 0;
  private listeners = new Set<() => void>();
  private sliceCache = new Map<string, HTMLCanvasElement>();

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_CUSTOM_ITEM_SHEET_KEY);
      if (saved && saved.startsWith('data:image/')) {
        this.loadSource(saved, true);
      } else {
        this.loadSource(DEFAULT_ITEM_SHEET_URL, false);
      }
    }
  }

  private emit() {
    this.version += 1;
    this.listeners.forEach((fn) => fn());
  }

  private loadSource(url: string, isCustom: boolean) {
    this.sourceUrl = url;
    this.isCustom = isCustom;
    this.loaded = false;
    this.sliceCache.clear();

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.image = img;
      this.loaded = true;
      this.emit();
    };
    img.onerror = () => {
      if (isCustom && url !== DEFAULT_ITEM_SHEET_URL) {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(STORAGE_CUSTOM_ITEM_SHEET_KEY);
        }
        this.loadSource(DEFAULT_ITEM_SHEET_URL, false);
      }
    };
    img.src = url;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState(): ItemSheetState {
    return {
      image: this.image,
      loaded: this.loaded,
      isCustom: this.isCustom,
      sourceUrl: this.sourceUrl,
      version: this.version,
    };
  }

  // Edge flood-fill transparency cache: strips white outer canvas around each icon frame cleanly
  // without eating bright white specular glints inside weapons/armor/chests.
  getCleanIconCanvas(sliceKey: ItemSheetSliceKey): HTMLCanvasElement | null {
    if (!this.image || !this.loaded) return null;
    const cacheKey = `${this.version}_${sliceKey}`;
    const existing = this.sliceCache.get(cacheKey);
    if (existing) return existing;

    const rect = ITEM_SHEET_SLICES[sliceKey];
    const scaleX = this.image.naturalWidth / ITEM_SHEET_REF_W;
    const scaleY = this.image.naturalHeight / ITEM_SHEET_REF_H;
    const sx = Math.max(0, Math.floor(rect.x * scaleX) - 2);
    const sy = Math.max(0, Math.floor(rect.y * scaleY) - 2);
    const sw = Math.min(this.image.naturalWidth - sx, Math.ceil(rect.w * scaleX) + 4);
    const sh = Math.min(this.image.naturalHeight - sy, Math.ceil(rect.h * scaleY) + 4);

    if (sw <= 0 || sh <= 0) return null;

    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(this.image, sx, sy, sw, sh, 0, 0, sw, sh);

    try {
      const imgData = ctx.getImageData(0, 0, sw, sh);
      const data = imgData.data;
      const total = sw * sh;
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isExteriorBg = (idx: number): boolean => {
        const p = idx * 4;
        const a = data[p + 3];
        if (a < 25) return true;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        // White / near-white outer sheet background (#E8E8E8+ with low saturation)
        return minC >= 224 && maxC - minC <= 26;
      };

      const pushIfBg = (x: number, y: number) => {
        if (x < 0 || x >= sw || y < 0 || y >= sh) return;
        const idx = y * sw + x;
        if (visited[idx]) return;
        if (isExteriorBg(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < sw; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, sh - 1);
      }
      for (let y = 1; y < sh - 1; y++) {
        pushIfBg(0, y);
        pushIfBg(sw - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        data[idx * 4 + 3] = 0;
        const x = idx % sw;
        const y = (idx - x) / sw;
        pushIfBg(x + 1, y);
        pushIfBg(x - 1, y);
        pushIfBg(x, y + 1);
        pushIfBg(x, y - 1);
      }

      // Soft anti-alias fringe cleanup on pixels immediately bordering cleared white exterior
      for (let i = 0; i < total; i++) {
        if (visited[i]) continue;
        const x = i % sw;
        const y = (i - x) / sw;
        const hasClearedNeighbor =
          (x > 0 && visited[i - 1]) ||
          (x + 1 < sw && visited[i + 1]) ||
          (y > 0 && visited[i - sw]) ||
          (y + 1 < sh && visited[i + sw]);
        if (hasClearedNeighbor) {
          const p = i * 4;
          const minC = Math.min(data[p], data[p + 1], data[p + 2]);
          if (minC >= 198 && Math.max(data[p], data[p + 1], data[p + 2]) - minC <= 30) {
            data[p + 3] = Math.round(data[p + 3] * 0.32);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    } catch {
      // If canvas readback is tainted, leave drawn image intact
    }

    this.sliceCache.set(cacheKey, off);
    return off;
  }

  async uploadFile(file: File): Promise<boolean> {
    if (!file || !file.type.startsWith('image/')) return false;
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (!result) {
          resolve(false);
          return;
        }
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(STORAGE_CUSTOM_ITEM_SHEET_KEY, result);
          } catch {
            // Keep in memory if exceeding localStorage quota
          }
        }
        this.loadSource(result, true);
        resolve(true);
      };
      reader.onerror = () => resolve(false);
      reader.readAsDataURL(file);
    });
  }

  resetToDefault() {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_CUSTOM_ITEM_SHEET_KEY);
    }
    this.loadSource(DEFAULT_ITEM_SHEET_URL, false);
  }
}

export const itemSheetRegistry = new ItemSheetRegistry();

export function useItemSheetTexture(): ItemSheetState {
  const [state, setState] = useState<ItemSheetState>(() => itemSheetRegistry.getState());
  useEffect(() => {
    const sync = () => setState(itemSheetRegistry.getState());
    sync();
    return itemSheetRegistry.subscribe(sync);
  }, []);
  return state;
}
