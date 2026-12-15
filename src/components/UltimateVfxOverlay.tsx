import React from 'react';
import {
  HEROES,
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
}

const CUTIN_CLIP_PATH = 'polygon(0 0, 100% 8%, 88% 100%, 0% 100%)';

const SPEED_LINES = [
  { top: '14%', width: '78%', height: 2, delay: '0ms', duration: '360ms' },
  { top: '28%', width: '92%', height: 3, delay: '70ms', duration: '320ms' },
  { top: '44%', width: '84%', height: 2, delay: '130ms', duration: '340ms' },
  { top: '61%', width: '95%', height: 3, delay: '40ms', duration: '380ms' },
  { top: '76%', width: '72%', height: 2, delay: '160ms', duration: '310ms' },
];

const PIXEL_SPARKS = [
  { left: '12%', bottom: '18%', size: 4, delay: '0ms', duration: '620ms' },
  { left: '26%', bottom: '10%', size: 5, delay: '90ms', duration: '580ms' },
  { left: '42%', bottom: '22%', size: 3, delay: '150ms', duration: '640ms' },
  { left: '58%', bottom: '12%', size: 4, delay: '45ms', duration: '560ms' },
  { left: '72%', bottom: '20%', size: 5, delay: '120ms', duration: '600ms' },
  { left: '80%', bottom: '14%', size: 3, delay: '200ms', duration: '540ms' },
];

// Sleek Left-Side Anime Skill Cut-in Panel (0.85s)
// Anchored cleanly to left: 0, vertically centered, angled right edge, never blocks enemy battlefield
export const UltimateVfxOverlay: React.FC<UltimateVfxOverlayProps> = ({ scene }) => {
  if (!scene) return null;

  const hero = HEROES[scene.heroId];
  const isSecret = hero?.rarity === 'SECRET';
  const elem = ELEMENT_INFO[scene.element];
  const elemColor = isSecret ? '#F43F5E' : elem.colorHex;
  const accent = hero?.accentHex ?? elemColor;

  return (
    <div
      key={scene.id}
      className="pointer-events-none absolute top-1/2 left-0 z-30 -translate-y-1/2"
      style={{
        width: 'min(210px, 42%)',
        height: 190,
      }}
    >
      <div
        className="animate-left-cut-in relative h-full w-full"
        style={{
          filter: `drop-shadow(0 0 14px ${elemColor}aa) drop-shadow(4px 6px 12px rgba(4, 6, 14, 0.85))`,
        }}
      >
        {/* Outer Prismatic UR Glowing Border Frame (angled clip-path) */}
        <div
          className="relative h-full w-full p-[2.5px] pl-0"
          style={{
            clipPath: CUTIN_CLIP_PATH,
            background: isSecret
              ? 'linear-gradient(155deg, #F43F5E 0%, #F59E0B 35%, #7E22CE 72%, #BE123C 100%)'
              : `linear-gradient(155deg, #F43F5E 0%, #A855F7 48%, ${elemColor} 82%, #E879F9 100%)`,
          }}
        >
          {/* Inner Dark Obsidian Backdrop */}
          <div
            className="relative h-full w-full overflow-hidden"
            style={{
              clipPath: CUTIN_CLIP_PATH,
              background: `radial-gradient(circle at 46% 42%, ${elemColor}3d 0%, #110B22 56%, #060612 100%)`,
            }}
          >
            {/* Animated Elemental Speed Lines */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {SPEED_LINES.map((line, idx) => (
                <div
                  key={idx}
                  className="absolute left-0"
                  style={{
                    top: line.top,
                    width: line.width,
                    height: line.height,
                    background: `linear-gradient(90deg, transparent 0%, ${elemColor}cc 55%, #FFFFFF 100%)`,
                    animation: `cutInSpeedLine ${line.duration} linear ${line.delay} infinite`,
                  }}
                />
              ))}
            </div>

            {/* Glowing Elemental Aura Rings behind Hero Crop */}
            <div
              className="pointer-events-none absolute top-[44%] left-[44%] h-[126px] w-[126px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
              style={{
                borderColor: `${elemColor}aa`,
                boxShadow: `0 0 24px ${elemColor}88, inset 0 0 18px ${elemColor}55`,
                animation: 'cutInAuraPulse 0.42s ease-in-out infinite',
              }}
            />
            <div
              className="pointer-events-none absolute top-[44%] left-[44%] h-[92px] w-[92px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50"
              style={{
                boxShadow: `0 0 14px ${accent}99`,
              }}
            />

            {/* Rising Pixel Energy Sparks */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {PIXEL_SPARKS.map((sp, idx) => (
                <span
                  key={idx}
                  className="pixelated absolute block"
                  style={{
                    left: sp.left,
                    bottom: sp.bottom,
                    width: sp.size,
                    height: sp.size,
                    backgroundColor: idx % 2 === 0 ? '#FFFFFF' : elemColor,
                    boxShadow: `0 0 6px ${elemColor}`,
                    animation: `cutInSparkRise ${sp.duration} linear ${sp.delay} infinite`,
                  }}
                />
              ))}
            </div>

            {/* Top-Left UR Hero Tag */}
            <div className="relative z-10 flex items-center gap-1.5 px-2.5 pt-2">
              <span
                className="flex shrink-0 items-center justify-center rounded-sm px-1 py-[1px] font-mono text-[9px] font-black"
                style={
                  isSecret
                    ? {
                        background: 'linear-gradient(135deg, #4C0519, #BE123C 45%, #7E22CE 80%, #F59E0B)',
                        border: '1px solid #FDA4AF',
                        color: '#FEF08A',
                      }
                    : {
                        background: 'linear-gradient(135deg, #F43F5E, #A855F7)',
                        border: '1px solid #F5D0FE',
                        color: '#FFFFFF',
                      }
                }
              >
                {isSecret ? 'SECRET' : 'UR'}
              </span>
              <img
                src={elem.iconUrl}
                alt={`ธาตุ${elem.nameThai}`}
                referrerPolicy="no-referrer"
                style={{ width: 15, height: 15, imageRendering: 'pixelated' }}
                className="pixelated block shrink-0 object-contain"
              />
              <span
                className="truncate text-[11px] font-bold text-slate-100"
                style={{ textShadow: '0 1px 4px #05070E, 0 0 2px #05070E' }}
              >
                {scene.heroNameThai}
              </span>
            </div>

            {/* Large Sharp Pixelated Hero Crop from 15x5 Master Sprite Sheet (Column 2 STRIKE) */}
            <div className="pointer-events-none absolute inset-x-0 top-[14px] bottom-[34px] z-10 flex items-center justify-center pr-3">
              <PixelHeroSprite
                heroId={scene.heroId}
                size={134}
                facing="right"
                frameCol={SPRITE_COL.STRIKE}
                zoomPortrait
                isUltimate
                className="scale-110"
              />
            </div>

            {/* Bottom True Ultimate Name Strip with High-Contrast Dark Shadow */}
            <div
              className="absolute inset-x-0 bottom-0 z-20 px-2.5 pt-4 pb-2 pr-6"
              style={{
                background:
                  'linear-gradient(180deg, rgba(7,9,18,0) 0%, rgba(7,9,18,0.88) 42%, rgba(7,9,18,0.98) 100%)',
              }}
            >
              <div
                className="text-[9px] font-bold tracking-wider uppercase"
                style={{
                  color: isSecret ? '#FDA4AF' : '#F0ABFC',
                  textShadow: '0 1px 3px #000000',
                }}
              >
                {isSecret ? 'SECRET ULTIMATE · บัญชาลับแห่งกีอัส' : 'UR ULTIMATE · ท่าอัลติเมท'}
              </div>
              <div
                className="truncate font-display text-[15px] leading-tight font-black text-white"
                style={{
                  textShadow: `0 2px 0 #05070E, -1px -1px 0 #05070E, 1px -1px 0 #05070E, -1px 1px 0 #05070E, 1px 1px 0 #05070E, 0 0 10px ${elemColor}aa`,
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
