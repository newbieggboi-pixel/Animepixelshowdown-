// Reusable UI Asset Kit Texture Source & Pixel-Accurate Slicer
// Default source: user-attached transparent Fantasy RPG UI Asset Kit (2720 x 1530 RGBA PNG)

import { useEffect, useState } from 'react';

export const DEFAULT_UI_KIT_URL = '/assets/aistudio/1796832349877_a4cf348d.png';
export const UI_KIT_REF_W = 2720;
export const UI_KIT_REF_H = 1530;

export interface UiKitRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Exact alpha-measured bounding boxes in 2720 x 1530 reference space
export const UI_KIT_SLICES = {
  // Section 1: Winged VICTORY header emblem
  victoryHeader: { x: 966, y: 404, w: 444, h: 122 },

  // Section 2: Painted artwork of the 3 Mode Selection Cards (pure castle/altar/tower art)
  cardExpeditionArt: { x: 1510, y: 356, w: 326, h: 356 },
  cardElementalTrialArt: { x: 1898, y: 356, w: 338, h: 356 },
  cardVoidTowerArt: { x: 2300, y: 356, w: 326, h: 356 },

  // Section 2: Full cards (if ever needed)
  cardExpeditionFull: { x: 1504, y: 349, w: 338, h: 500 },
  cardElementalTrialFull: { x: 1868, y: 305, w: 398, h: 558 },
  cardVoidTowerFull: { x: 2294, y: 349, w: 338, h: 500 },

  // Section 3: Cosmic 4-Point Star Summon Emblem (transparent PNG)
  cosmicSummonEmblem: { x: 83, y: 992, w: 357, h: 283 },
  cosmicSummonFull: { x: 83, y: 992, w: 357, h: 376 },

  // Section 4: Ornate Dragon-Crest Boss Emblem (transparent PNG)
  dragonBossCrest: { x: 1069, y: 986, w: 143, h: 164 },

  // Section 5: 6 Role Diamond Badges (transparent PNG)
  roleStriker: { x: 1725, y: 991, w: 117, h: 116 },
  roleVanguard: { x: 1880, y: 991, w: 117, h: 116 },
  roleRanger: { x: 2033, y: 991, w: 117, h: 117 },
  roleHealer: { x: 1725, y: 1133, w: 117, h: 115 },
  roleArcane: { x: 1880, y: 1133, w: 117, h: 115 },
  roleSupport: { x: 2033, y: 1133, w: 117, h: 116 },

  // Section 5: 5 Glowing Element Orbs (transparent PNG)
  elemFire: { x: 1721, y: 1297, w: 81, h: 88 },
  elemWater: { x: 1802, y: 1296, w: 92, h: 88 },
  elemWind: { x: 1905, y: 1297, w: 81, h: 88 },
  elemLight: { x: 1993, y: 1296, w: 85, h: 90 },
  elemDark: { x: 2078, y: 1297, w: 91, h: 88 },

  // Section 6: 3 Currency Icons (transparent PNG)
  currGem: { x: 2243, y: 992, w: 62, h: 58 },
  currGold: { x: 2445, y: 991, w: 67, h: 61 },
  currShard: { x: 2246, y: 1086, w: 62, h: 55 },

  // Section 6: 6 Item Slot Icons (transparent PNG)
  itemPotion: { x: 2246, y: 1178, w: 112, h: 110 },
  itemCrystal: { x: 2384, y: 1178, w: 113, h: 110 },
  itemScroll: { x: 2521, y: 1178, w: 113, h: 110 },
  itemBook: { x: 2246, y: 1304, w: 112, h: 108 },
  itemRing: { x: 2384, y: 1304, w: 113, h: 108 },
  itemChest: { x: 2521, y: 1304, w: 113, h: 108 },
} as const satisfies Record<string, UiKitRect>;

export type UiKitSliceKey = keyof typeof UI_KIT_SLICES;

export interface UiKitTextureSnapshot {
  image: HTMLImageElement | null;
  url: string;
  loaded: boolean;
  isCustomUpload: boolean;
  version: number;
}

class UiKitTextureManager {
  private image: HTMLImageElement | null = null;
  private url: string = DEFAULT_UI_KIT_URL;
  private loaded = false;
  private isCustomUpload = false;
  private version = 0;
  private objectUrl: string | null = null;
  private listeners = new Set<() => void>();
  private snapshot: UiKitTextureSnapshot;

  constructor() {
    this.snapshot = this.buildSnapshot();
    if (typeof window !== 'undefined') {
      this.loadUrl(DEFAULT_UI_KIT_URL, false);
    }
  }

  private buildSnapshot(): UiKitTextureSnapshot {
    return {
      image: this.image,
      url: this.url,
      loaded: this.loaded,
      isCustomUpload: this.isCustomUpload,
      version: this.version,
    };
  }

  private emit(): void {
    this.version += 1;
    this.snapshot = this.buildSnapshot();
    this.listeners.forEach((cb) => cb());
  }

  private loadUrl(url: string, isCustom: boolean): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.image = img;
      this.url = url;
      this.loaded = true;
      this.isCustomUpload = isCustom;
      this.emit();
    };
    img.onerror = () => {
      if (isCustom) {
        this.loadUrl(DEFAULT_UI_KIT_URL, false);
      }
    };
    img.src = url;
  }

  public uploadFile(file: File): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    const nextUrl = URL.createObjectURL(file);
    this.objectUrl = nextUrl;
    this.loadUrl(nextUrl, true);
  }

  public resetToDefault(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.loadUrl(DEFAULT_UI_KIT_URL, false);
  }

  public getSnapshot(): UiKitTextureSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const uiKitTextureManager = new UiKitTextureManager();

export function useUiKitTexture(): UiKitTextureSnapshot {
  const [snap, setSnap] = useState<UiKitTextureSnapshot>(() => uiKitTextureManager.getSnapshot());
  useEffect(() => {
    setSnap(uiKitTextureManager.getSnapshot());
    return uiKitTextureManager.subscribe(() => {
      setSnap(uiKitTextureManager.getSnapshot());
    });
  }, []);
  return snap;
}
