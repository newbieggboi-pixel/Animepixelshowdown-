import React from 'react';
import { Sparkles, Swords } from 'lucide-react';
import { HEROES, RARITY_INFO } from '../game/data';
import { PixelHeroSprite } from '../game/pixelSprites';
import { soundFX } from '../game/sound';
import {
  getElementLabel,
  getHeroDisplayName,
  getHeroLore,
  getHeroTitle,
  useLanguage,
} from '../i18n';

export interface HeroUnlockModalProps {
  open: boolean;
  heroId: string;
  autoDeployed: boolean;
  onConfirm: () => void;
}

export const HeroUnlockModal: React.FC<HeroUnlockModalProps> = ({
  open,
  heroId,
  autoDeployed,
  onConfirm,
}) => {
  const { lang, L } = useLanguage();
  if (!open) return null;

  const hero = HEROES[heroId];
  if (!hero) return null;

  const rInfo = RARITY_INFO[hero.rarity];
  const displayName = getHeroDisplayName(hero, lang);
  const titleText = getHeroTitle(hero, lang);
  const loreText = getHeroLore(hero, lang);

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={L('ได้รับฮีโร่ใหม่!', 'New Hero Unlocked!')}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-purple-400/50 bg-[#0A0E1E] shadow-[0_24px_70px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Radiant Accent Hairline */}
        <div
          aria-hidden="true"
          className="h-1 w-full shrink-0 bg-gradient-to-r from-purple-600 via-fuchsia-300 to-indigo-500"
        />

        {/* Dedicated HeroInfo Portrait Showcase (No Splash Art) */}
        <div className="relative h-64 w-full shrink-0 overflow-hidden bg-slate-950 sm:h-72">
          {hero.heroInfoPortraitUrl ? (
            <img
              src={hero.heroInfoPortraitUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              draggable={false}
              className="block h-full w-full object-cover object-top select-none"
              style={{ objectPosition: hero.heroInfoObjectPosition ?? '50% 10%' }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-950 via-slate-950 to-indigo-950 pb-6">
              <PixelHeroSprite heroId={hero.id} size={136} facing="right" animated />
            </div>
          )}

          {/* Measured contrast scrim for header & bottom overlay text */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-transparent to-[#0A0E1E]"
          />

          {/* Top Celebratory Kicker */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3">
            <div className="flex items-center gap-1.5 font-display text-xs font-black tracking-wide text-amber-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>{L('ได้รับฮีโร่ใหม่!', 'New Hero Unlocked!')}</span>
            </div>
            <span
              className="font-mono text-xs font-black drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
              style={{ color: rInfo.colorHex }}
            >
              {hero.rarity}
            </span>
          </div>

          {/* Bottom Name & Metadata Over Scrim */}
          <div className="absolute inset-x-0 bottom-0 px-4 pb-3">
            <h2 className="font-display text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              {displayName}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-purple-200">
              <span>{titleText}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-400">
                ·
              </span>
              <span>{getElementLabel(hero.element, lang)}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-400">
                ·
              </span>
              <span>{L('ดีบัฟเฟอร์', 'Debuffer')}</span>
            </p>
          </div>
        </div>

        {/* Scrollable Content: Lore + Direct Kaelth Synergy Callout + Action */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-2 pb-4">
          {loreText && (
            <p className="text-center text-xs italic leading-relaxed text-purple-100/90">
              &ldquo;{loreText}&rdquo;
            </p>
          )}

          {/* Kaelth Direct Combat Synergy Hint */}
          <div className="rounded-xl border border-purple-400/30 bg-purple-950/30 p-3">
            <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-purple-200">
              <Swords className="h-3.5 w-3.5 shrink-0 text-fuchsia-300" />
              <span>
                {L(
                  'ซินเนอร์จีพิเศษคู่กับ Kaelth · พันธะแห่งชะตากรรม',
                  'Kaelth Direct Synergy · Fated Resonance'
                )}
              </span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-200">
              {L(
                'เมื่อจัดลูนาเรียลงทีมคู่กับ Kaelth ทั้งคู่จะได้รับ +15% ATK และ +10% Crit Rate ทันที และทุกครั้งที่ลูนาเรียสร้างดีบัฟให้ศัตรู Kaelth จะได้รับ +10 พลังงาน พร้อมปลดล็อกโบนัสดาเมจอัลติเมทของ Kaelth!',
                'When paired with Kaelth, both gain +15% ATK & +10% Crit Rate. Every debuff Lunaria inflicts grants Kaelth +10 Energy and primes his Ultimate bonus damage!'
              )}
            </p>
          </div>

          <p className="text-center text-[11px] font-medium text-emerald-300/95">
            {autoDeployed
              ? L(
                  'เพิ่มลูนาเรียเข้าสู่ทีมหลักและบันทึกขึ้นคลาวด์เรียบร้อยแล้ว',
                  'Lunaria has been added to your active party and synced to Cloud Save.'
                )
              : L(
                  'เพิ่มลูนาเรียเข้าสู่คลังฮีโร่และบันทึกขึ้นคลาวด์เรียบร้อยแล้ว',
                  'Lunaria has been permanently added to your hero roster and synced to Cloud Save.'
                )}
          </p>

          <button
            type="button"
            onClick={() => {
              soundFX.playConfirmChime();
              onConfirm();
            }}
            className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-purple-300/60 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 px-5 py-2.5 font-display text-sm font-black tracking-wide text-white shadow-[0_8px_24px_rgba(147,51,234,0.45)] transition hover:brightness-110 active:scale-[0.98]"
          >
            {L('ยืนยัน', 'Confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};
