import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FastForward,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useLanguage } from '../i18n';
import { soundFX } from '../game/sound';

export interface FirstBattleTutorialOverlayProps {
  open: boolean;
  step: number;
  onChangeStep: (nextStep: number) => void;
  onFinish: () => void;
}

const TOTAL_STEPS = 3;

export const FirstBattleTutorialOverlay: React.FC<FirstBattleTutorialOverlayProps> = ({
  open,
  step,
  onChangeStep,
  onFinish,
}) => {
  const { L } = useLanguage();

  if (!open) return null;

  const clampedStep = Math.max(0, Math.min(TOTAL_STEPS - 1, step));
  const isLastStep = clampedStep === TOTAL_STEPS - 1;

  const steps = [
    {
      indexLabel: '1 / 3',
      title: L('ลำดับเทิร์น & จังหวะการต่อสู้', 'Turn Order & Combat Pace'),
      body: L(
        'ดูลำดับการออกตัวที่แถบแนวตั้งด้านขวา (Turn(s) / Skills) ตัวที่อยู่บนสุดมีดาว NOW คือกำลังถึงเทิร์น และเมื่อถึงเทิร์นฮีโร่ของคุณ เกมจะหยุดรอให้คุณสั่งการเอง',
        'Check the vertical timeline on the right (Turn(s) / Skills). The top portrait marked NOW acts next, and combat pauses on each hero turn so you can choose their move.'
      ),
      tip: L(
        'แตะจุดสกิลหรือไอคอนตัวละครด้านล่างได้ทุกเมื่อ เพื่อดูหรือจัดคิวสกิลล่วงหน้าได้สูงสุด 3 สกิล',
        'Tap any hero or skill button below at any time to attack immediately or queue up to 3 skills.'
      ),
      icon: Clock,
      spotlightClass:
        'top-[52px] right-[6px] h-[275px] w-[114px] sm:h-[310px] sm:w-[122px] rounded-2xl',
      cardAnchorClass:
        'right-[130px] top-1/2 -translate-y-1/2 max-w-[360px] sm:right-[142px]',
      pointerBadge: L('ลำดับเทิร์นอยู่ตรงนี้ →', 'Turn Order Timeline →'),
    },
    {
      indexLabel: '2 / 3',
      title: L('แถบสกิล 7K & คอมโบ Kaelth × Lunaria', '7K Skill Bar & Debuff Synergy'),
      body: L(
        'แตะรูปฮีโร่ (ATK) เพื่อโจมตีปกติ, ปุ่มสกิล 1 และ 2 ด้านข้างเพื่อใช้สกิล, และปุ่มวงกลมใหญ่เพื่อปล่อย Ultimate เมื่อพลังงานเต็ม 100%',
        'Tap a hero portrait (ATK) for a Basic Attack, the stacked Skill 1 & 2 buttons beside them, or the large Ultimate circle at 100% Energy.'
      ),
      tip: L(
        'เคล็ดลับ: Lunaria (ทดลองใช้) จะป้ายดีบัพธาตุมืด (ลดเกราะ / รับดาเมจมืดแรงขึ้น) พร้อมเสริม ATK + CRIT ให้ Kaelth ปิดฉากได้รุนแรงกว่าเดิม!',
        'Tip: Trial guest Lunaria applies Dark debuffs (DEF Down & Dark Vulnerability) while boosting Kaelth’s ATK + CRIT for massive combo finishers!'
      ),
      icon: Sparkles,
      spotlightClass:
        'bottom-[4px] left-[6px] h-[88px] w-[320px] sm:h-[96px] sm:w-[390px] rounded-2xl',
      cardAnchorClass:
        'bottom-[104px] left-1/2 -translate-x-1/2 max-w-[420px] sm:left-[18px] sm:translate-x-0',
      pointerBadge: L('↓ แถบฮีโร่และปุ่มสกิล', '↓ Hero Portraits & Skills'),
    },
    {
      indexLabel: '3 / 3',
      title: L('โหมด MANUAL & ความเร็ว 1X', 'MANUAL Control & 1X Speed'),
      body: L(
        'ในช่วงเริ่มต้น ด่าน 1-1 ถึง 3-6 จะตั้งค่าเป็นโหมด MANUAL และความเร็ว 1X เพื่อให้คุณคุมจังหวะสกิลและสนุกกับการวางคอมโบด้วยตัวเอง',
        'Early stages (1-1 through 3-6) run in MANUAL mode at 1X speed so you can master skill timing and synergies.'
      ),
      tip: L(
        'ปุ่ม AUTO และความเร็ว 2X ที่มุมขวาล่างจะปลดล็อกถาวรทันทีเมื่อคุณเคลียร์ด่านสตอรี่ 3-6 — กดเริ่มต่อสู้เพื่อคว้าชัยและรับ Lunaria ฟรีหลังจบด่าน 1-1!',
        'AUTO and 2X Speed on the bottom-right unlock permanently after clearing Story Stage 3-6. Fight now and clear 1-1 to unlock Lunaria for free!'
      ),
      icon: FastForward,
      spotlightClass:
        'bottom-[4px] right-[6px] h-[54px] w-[236px] sm:w-[260px] rounded-full',
      cardAnchorClass:
        'bottom-[72px] right-[12px] max-w-[400px] sm:right-[18px]',
      pointerBadge: L('↓ ปุ่ม MANUAL & 1X (ปลดล็อกที่ 3-6)', '↓ MANUAL & 1X Controls (Unlocks at 3-6)'),
    },
  ];

  const current = steps[clampedStep];
  const StepIcon = current.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={L('แนะนำการต่อสู้เบื้องต้น', 'First-Battle Tutorial')}
      className="pointer-events-auto fixed inset-0 z-[110] overflow-hidden select-none"
    >
      {/* Spotlight Cutout Frame (transparent hole with dark backdrop shadow around real HUD element) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute border-2 border-amber-300/95 transition-all duration-300 ease-out ${current.spotlightClass}`}
        style={{
          boxShadow:
            '0 0 0 9999px rgba(5, 4, 14, 0.72), 0 0 26px rgba(251, 191, 36, 0.75)',
        }}
      />

      {/* Top-Right Always-Available Skip Tutorial Button */}
      <div className="safe-landscape-pad absolute top-2.5 right-3 z-20 sm:top-4 sm:right-5">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onFinish();
          }}
          className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/55 bg-slate-950/88 px-3 py-1.5 text-xs font-extrabold text-amber-100 whitespace-nowrap shrink-0 shadow-lg backdrop-blur-md transition hover:border-amber-200 hover:bg-amber-500/20"
        >
          <span>{L('ข้ามสอนเล่น', 'Skip Tutorial')}</span>
          <SkipForward className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      {/* Focused Tutorial Guidance Card */}
      <div
        className={`safe-landscape-pad absolute z-20 w-[calc(100vw-24px)] transition-all duration-300 ease-out ${current.cardAnchorClass}`}
      >
        <div className="rounded-2xl border border-amber-300/45 bg-[#0c0a18]/94 p-3.5 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.88)] backdrop-blur-md sm:p-4">
          {/* Header Line (Zero-pill clean metadata + single icon affordance) */}
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-300/40 bg-amber-500/15 text-amber-200">
                <StepIcon className="h-4 w-4" />
              </span>
              <span className="truncate font-display text-sm font-black tracking-wide text-amber-200 sm:text-[15px]">
                {current.title}
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {current.indexLabel}
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed font-medium text-slate-100 sm:text-[13.5px]">
            {current.body}
          </p>

          {/* Subtle Divider + Synergy / Progression Note */}
          <div className="mt-2.5 border-t border-white/10 pt-2 text-[11.5px] leading-snug text-violet-200/95">
            <span className="font-bold text-amber-300">
              {clampedStep === 1 ? L('คอมโบแนะนำ: ', 'Synergy: ') : L('หมายเหตุ: ', 'Note: ')}
            </span>
            <span>{current.tip}</span>
          </div>

          {/* Target Indicator + Step Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300/90">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>{current.pointerBadge}</span>
            </span>

            <div className="ml-auto flex items-center gap-1.5">
              {clampedStep > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onChangeStep(clampedStep - 1);
                  }}
                  className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-900/85 px-2.5 py-1.5 text-xs font-bold text-slate-200 whitespace-nowrap shrink-0 transition hover:border-white/35 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                  <span>{L('ย้อนกลับ', 'Back')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLastStep) {
                    soundFX.playConfirmChime();
                    onFinish();
                  } else {
                    soundFX.playUiClick();
                    onChangeStep(clampedStep + 1);
                  }
                }}
                className="flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/80 bg-gradient-to-r from-amber-500 to-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-950 whitespace-nowrap shrink-0 shadow-[0_4px_14px_rgba(245,158,11,0.4)] transition hover:brightness-110 active:scale-95"
              >
                {isLastStep ? (
                  <>
                    <Swords className="h-3.5 w-3.5 shrink-0" />
                    <span>{L('เริ่มต่อสู้!', 'Start Battle!')}</span>
                  </>
                ) : (
                  <>
                    <span>{L('ถัดไป', 'Next')}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
