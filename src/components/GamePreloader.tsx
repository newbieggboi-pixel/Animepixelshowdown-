import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  preloadAllGameAssets,
  type PreloadProgress,
} from '../game/pixiAssets';

interface GamePreloaderProps {
  onComplete: () => void;
}

const LOADING_TIPS_THAI = [
  'เคล็ดลับ: กดรับเพชรฟรีรายตัวได้ที่หน้า "คอลเล็กชัน" เมื่อปลดล็อกฮีโร่ใหม่',
  'เคล็ดลับ: ระบบ WebGL 60 FPS โหลด Texture ล่วงหน้าไว้บน GPU เพื่อลดอาการกระตุกตอนปล่อยอัลติ',
  'เคล็ดลับ: กดสกิลอัลติเมทของฮีโร่ UR & SECRET เพื่อปลดปล่อยเอฟเฟกต์ 20 เฟรมเต็มสนาม',
  'เคล็ดลับ: ใช้โค้ด KEY ในหน้าแลกโค้ด เพื่อรับกุญแจดันเจี้ยนฟรี ×5 ทันที',
];

export const GamePreloader: React.FC<GamePreloaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState<PreloadProgress>({
    loadedCount: 0,
    totalCount: 1,
    percent: 0,
    categoryLabelThai: 'กำลังเริ่มต้นเอนจิน PixiJS WebGL...',
    done: false,
  });
  const [fadingOut, setFadingOut] = useState(false);
  const [tipIndex] = useState(() => Math.floor(Math.random() * LOADING_TIPS_THAI.length));

  useEffect(() => {
    let cancelled = false;
    let finishTimer: number | null = null;

    void preloadAllGameAssets((next) => {
      if (cancelled) return;
      setProgress(next);
      if (next.done) {
        setFadingOut(true);
        finishTimer = window.setTimeout(() => {
          if (!cancelled) onComplete();
        }, 280);
      }
    });

    return () => {
      cancelled = true;
      if (finishTimer !== null) {
        window.clearTimeout(finishTimer);
      }
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#070914] via-[#10142A] to-[#06070F] px-6 text-slate-100 transition-opacity duration-300 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle crimson-gold atmospheric eclipse glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(244,63,94,0.45) 0%, rgba(168,85,247,0.28) 45%, rgba(0,0,0,0) 75%)',
        }}
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Emblem */}
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#E6C786]/75 bg-gradient-to-br from-[#2B1228] via-[#161B36] to-[#0B0E1D] shadow-[0_0_36px_rgba(244,63,94,0.4)]">
          <Sparkles className="h-8 w-8 animate-pulse text-[#FDE68A]" />
        </div>

        {/* Game Title */}
        <h1 className="font-display text-2xl font-black tracking-wide text-[#FFF2CC] drop-shadow-[0_2px_12px_rgba(244,63,94,0.45)] sm:text-3xl">
          ตำนานพิกเซลจันทราทมิฬ
        </h1>
        <p className="mt-1 font-mono text-[11px] font-bold tracking-[0.18em] text-amber-300/85 uppercase">
          PIXIJS WEBGL · 60 FPS PIXEL ENGINE
        </p>

        {/* Progress Bar Card */}
        <div className="mt-7 w-full rounded-xl border border-[#E6C786]/35 bg-[#0B0F1E]/90 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-sm">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-slate-200">
              {progress.categoryLabelThai}
            </span>
            <span className="shrink-0 font-mono text-sm font-black text-[#FDE68A] tabular-nums">
              {progress.percent}%
            </span>
          </div>

          {/* Track */}
          <div className="relative h-3.5 w-full overflow-hidden rounded-md border border-white/15 bg-slate-950 p-0.5">
            <div
              className="h-full rounded-xs bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-200 transition-[width] duration-150 ease-out shadow-[0_0_14px_rgba(251,191,36,0.75)]"
              style={{ width: `${Math.max(2, progress.percent)}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-slate-400 tabular-nums">
            <span>เตรียม Texture Cache บน GPU</span>
            <span>
              {progress.loadedCount} / {progress.totalCount} ไฟล์
            </span>
          </div>
        </div>

        {/* Helpful Tip */}
        <p className="mt-5 max-w-sm text-[11.5px] leading-relaxed text-slate-400">
          {LOADING_TIPS_THAI[tipIndex]}
        </p>
      </div>
    </div>
  );
};
