import React from 'react';
import {
  HEROES,
  HERO_CUTIN_ASSETS,
  ELEMENT_INFO,
  type ElementType,
  type UltimateVfxType,
} from '../game/data';
import { PixelHeroSprite } from '../game/pixelSprites';
import { SPRITE_COL } from '../game/spriteSheet';

export interface ActiveUltimateScene {
  id: number;
  heroId: string;
  heroNameThai: string;
  skillNameThai: string;
  element: ElementType;
  vfxType: UltimateVfxType;
}

interface UltimateVfxOverlayProps {
  scene: ActiveUltimateScene | null;
  enabled?: boolean;
}

// Sharp diagonal right-angled slash docked flush to the far-left edge
const SLANTED_LEFT_CLIP = 'polygon(0 0, 100% 18%, 72% 100%, 0 100%)';

const SPEED_LINES = [
  { top: '16%', width: '82%', height: 2, delay: '0ms', duration: '300ms' },
  { top: '34%', width: '94%', height: 2, delay: '60ms', duration: '280ms' },
  { top: '54%', width: '86%', height: 2, delay: '110ms', duration: '310ms' },
  { top: '74%', width: '74%', height: 2, delay: '40ms', duration: '290ms' },
];

/**
 * Compact Left-Edge Slanted Ultimate Skill Cut-In (w-36 h-56, 0.85s).
 * Never blocks the 2D battlefield — slides in cleanly from far-left edge and slides out smoothly after 0.85s.
 * Strictly routes Original AI-Created heroes (Fenghuang, LinYuexin, AureliaEmpress) to Splash Art
 * and Anime-Inspired heroes to crisp zoomed Pixel-Art (`image-rendering: pixelated`).
 */
export const UltimateVfxOverlay: React.FC<UltimateVfxOverlayProps> = ({
  scene,
  enabled = true,
}) => {
  if (!scene || !enabled) return null;

  const hero = HEROES[scene.heroId];
  const cutInAsset = HERO_CUTIN_ASSETS[scene.heroId];
  const useSplashArt = Boolean(cutInAsset?.useSplashArt && cutInAsset.splashUrl);
  const splashUrl = useSplashArt ? cutInAsset?.splashUrl ?? null : null;

  const rarity = hero?.rarity ?? 'SSR';
  const isSecret = rarity === 'SECRET';
  const isUr = rarity === 'UR';
  const elem = ELEMENT_INFO[scene.element];
  const elemColor = cutInAsset?.primaryHex ?? (isSecret ? '#F43F5E' : elem.colorHex);
  const glowColor = cutInAsset?.glowHex ?? (isSecret ? '#FDE047' : elem.colorHex);

  const borderGradient = isSecret
    ? 'linear-gradient(155deg, #FDE047 0%, #F43F5E 40%, #9333EA 80%, #1E1B4B 100%)'
    : isUr
      ? `linear-gradient(155deg, #FEF08A 0%, ${elemColor} 45%, #A855F7 85%, #0F172A 100%)`
      : `linear-gradient(155deg, #FFFFFF 0%, ${elemColor} 55%, #0B0F1F 100%)`;

  return (
    <div
      key={scene.id}
      className="pointer-events-none absolute top-1/2 left-0 z-30 h-56 w-36 -translate-y-1/2"
    >
      <div
        className="animate-left-cut-in relative h-full w-full"
        style={{
          filter: `drop-shadow(0 0 12px ${elemColor}cc) drop-shadow(3px 6px 14px rgba(3, 5, 14, 0.94))`,
        }}
      >
        {/* Outer Dark + Glowing Slanted Frame */}
        <div
          className="relative h-full w-full p-[3px] pl-0"
          style={{
            clipPath: SLANTED_LEFT_CLIP,
            background: borderGradient,
          }}
        >
          {/* Inner Obsidian Cut-In Canvas */}
          <div
            className="relative h-full w-full overflow-hidden"
            style={{
              clipPath: SLANTED_LEFT_CLIP,
              background: `radial-gradient(circle at 42% 42%, ${elemColor}52 0%, #110B22 58%, #050611 100%)`,
            }}
          >
            {/* Portrait Visual: Splash Art for Original AI Heroes, Crisp Zoomed Pixel-Art for Anime Heroes */}
            {splashUrl ? (
              <img
                src={splashUrl}
                alt={scene.heroNameThai}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full scale-105 object-cover"
                style={{
                  objectPosition: cutInAsset?.splashObjectPosition ?? '50% 18%',
                  filter: cutInAsset?.splashFilter,
                }}
              />
            ) : (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pr-4 pb-6">
                <div
                  className="absolute h-24 w-24 rounded-full blur-xl opacity-75"
                  style={{ backgroundColor: elemColor }}
                />
                <div
                  className="pixelated relative z-10 scale-[1.35]"
                  style={{ imageRendering: 'pixelated' }}
                >
                  <PixelHeroSprite
                    heroId={scene.heroId}
                    size={112}
                    facing="right"
                    frameCol={SPRITE_COL.STRIKE}
                    zoomPortrait
                    isUltimate
                  />
                </div>
              </div>
            )}

            {/* Animated Speed Lines */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-70">
              {SPEED_LINES.map((line, idx) => (
                <div
                  key={idx}
                  className="absolute left-0"
                  style={{
                    top: line.top,
                    width: line.width,
                    height: line.height,
                    background: `linear-gradient(90deg, transparent 0%, ${glowColor}cc 55%, #FFFFFF 100%)`,
                    animation: `cutInSpeedLine ${line.duration} linear ${line.delay} infinite`,
                  }}
                />
              ))}
            </div>

            {/* Top-Left Compact Rarity + Element Tag */}
            <div className="relative z-20 flex items-center gap-1 px-2 pt-2">
              <span
                className="flex shrink-0 items-center justify-center rounded-sm px-1 py-[1px] font-mono text-[8.5px] font-black shadow"
                style={
                  isSecret
                    ? {
                        background: 'linear-gradient(135deg, #4C0519, #BE123C 45%, #7E22CE 80%, #F59E0B)',
                        border: '1px solid #FDE047',
                        color: '#FEF08A',
                      }
                    : isUr
                      ? {
                          background: 'linear-gradient(135deg, #F43F5E, #A855F7)',
                          border: '1px solid #F5D0FE',
                          color: '#FFFFFF',
                        }
                      : {
                          background: 'rgba(15, 23, 42, 0.92)',
                          border: `1px solid ${elemColor}`,
                          color: '#FFF2CC',
                        }
                }
              >
                {rarity}
              </span>
              <img
                src={elem.iconUrl}
                alt={`ธาตุ${elem.nameThai}`}
                referrerPolicy="no-referrer"
                style={{ width: 13, height: 13, imageRendering: 'pixelated' }}
                className="pixelated block shrink-0 object-contain"
              />
            </div>

            {/* Bottom-Left Skill Name Tag with High-Contrast Backdrop */}
            <div
              className="absolute inset-x-0 bottom-0 z-20 px-2 pt-6 pb-2.5 pr-7"
              style={{
                background:
                  'linear-gradient(180deg, rgba(5,7,16,0) 0%, rgba(5,7,16,0.86) 44%, rgba(5,7,16,0.98) 100%)',
              }}
            >
              <div
                className="truncate text-[9.5px] font-bold text-amber-200"
                style={{ textShadow: '0 1px 3px #000' }}
              >
                {scene.heroNameThai}
              </div>
              <div
                className="line-clamp-2 font-display text-[12px] leading-tight font-black text-white"
                style={{
                  textShadow: `0 1.5px 0 #05070E, 0 0 8px ${elemColor}cc`,
                }}
              >
                {scene.skillNameThai}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
