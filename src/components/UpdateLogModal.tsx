import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, Flame, MoonStar, Package, Sparkles, X } from 'lucide-react';
import {
  LIMITED_BANNER_ART_URL,
  formatBannerCountdownThai,
} from '../game/data';
import { soundFX } from '../game/sound';

export const UPDATE_LOG_HIDE_TODAY_KEY = 'anime_pixel_update_log_hide_date_v2026_fenghuang';

interface UpdateLogModalProps {
  open: boolean;
  limitedBannerEndTimestamp: number;
  onClose: (dontShowToday: boolean) => void;
  onGoToLimitedBanner: (dontShowToday: boolean) => void;
}

const PATCH_NOTES = [
  {
    id: 'fenghuang',
    icon: Flame,
    accentClass: 'text-rose-300',
    category: '🔥 ฮีโร่ลิมิเต็ดใหม่:',
    title: 'Fenghuang (UR ธาตุไฟ)',
    detail:
      'พร้อมสไปรท์พิกเซลใหม่และเอฟเฟกต์เพลิงฟีนิกซ์ 20 เฟรม (เปิดให้สุ่มเพียง 7 วันเท่านั้น!).',
  },
  {
    id: 'gacha',
    icon: Sparkles,
    accentClass: 'text-amber-300',
    category: '🎰 ปรับโฉมตู้สุ่มกาชาใหม่:',
    title: '',
    detail: 'แยกแถบตู้ Limited / ตู้ถาวร / ตู้เรทอัพ UR หมุนเวียนทุก 1 ชม. พร้อมระบบนับการันตีร่วมกัน.',
  },
  {
    id: 'bag_cutin',
    icon: Package,
    accentClass: 'text-sky-300',
    category: '🎒 อัปเกรดกระเป๋า & คัตอิน:',
    title: '',
    detail: 'แยกหมวดอุปกรณ์ชัดเจน ระบุตัวละครที่สวมใส่ และเพิ่มคัตอินท่าไม้ตายขอบจอ.',
  },
  {
    id: 'afk',
    icon: MoonStar,
    accentClass: 'text-emerald-300',
    category: '💤 ระบบฟาร์ม AFK:',
    title: '',
    detail: 'เพิ่มหีบฟาร์มอัตโนมัติสูงสุด 12 ชม. และโหมดเปิดจอค้างประหยัดแบต.',
  },
] as const;

export const UpdateLogModal: React.FC<UpdateLogModalProps> = ({
  open,
  limitedBannerEndTimestamp,
  onClose,
  onGoToLimitedBanner,
}) => {
  const [dontShowToday, setDontShowToday] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const countdown = formatBannerCountdownThai(limitedBannerEndTimestamp, nowMs);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/82 p-2.5 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ประกาศอัปเดตเวอร์ชันใหม่และตู้ลิมิเต็ด"
      onClick={() => {
        soundFX.playModalClose();
        onClose(dontShowToday);
      }}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-amber-300/65 bg-[#0A0E1B] text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_40px_rgba(244,63,94,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HERO PROMO HEADER: Limited UR Fenghuang Banner Art */}
        <div className="relative shrink-0 overflow-hidden border-b border-white/15 bg-[#0D0712]">
          <img
            src={LIMITED_BANNER_ART_URL}
            alt="Limited UR Fenghuang Banner"
            referrerPolicy="no-referrer"
            className="h-40 w-full object-cover object-[62%_24%] sm:h-52"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0E1B] via-[#0A0E1B]/45 to-[#0A0E1B]/45" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0814]/90 via-[#0A0814]/45 to-transparent" />

          {/* Top-Right Close Button */}
          <button
            type="button"
            onClick={() => {
              soundFX.playModalClose();
              onClose(dontShowToday);
            }}
            aria-label="ปิดหน้าต่างประกาศ"
            className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-slate-200 backdrop-blur-sm transition-colors hover:border-rose-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header Content Overlaid Cleanly Over Measured Scrim */}
          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-between gap-2.5 p-3.5 sm:flex-row sm:items-end sm:p-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/80 bg-gradient-to-r from-rose-600 to-amber-500 px-2 py-0.5 font-mono text-[10.5px] font-black text-white shadow">
                  LIMITED UR
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-300/60 bg-black/75 px-2 py-0.5 font-mono text-[10.5px] font-bold text-amber-200 tabular-nums">
                  <Clock className="h-3 w-3 shrink-0 text-rose-400" />
                  {countdown.shortDaysText}
                </span>
              </div>
              <h2 className="font-display text-base font-black tracking-wide text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-xl">
                ประกาศอัปเดตเวอร์ชันใหม่ & ตู้ลิมิเต็ด!
              </h2>
              <p className="text-[11px] font-medium text-amber-100/90 drop-shadow">
                ต้อนรับจักรพรรดินีฟีนิกซ์ <strong className="text-rose-300">Fenghuang (UR ธาตุไฟ)</strong> พร้อมระบบตู้กาชาโฉมใหม่
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playConfirmChime();
                onGoToLimitedBanner(dontShowToday);
              }}
              className="ui-spring-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-300/90 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 px-4 py-2 font-display text-xs font-extrabold text-white shadow-[0_6px_22px_rgba(244,63,94,0.5)] hover:brightness-110 whitespace-nowrap"
            >
              <span>ไปที่ตู้สุ่มทันที</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* SCROLLABLE PATCH NOTES BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 py-3.5 sm:px-5">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-1.5">
            <h3 className="font-display text-xs font-extrabold tracking-wide text-[#FFF2CC] sm:text-sm">
              มีอะไรใหม่ในอัปเดตนี้
            </h3>
            <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
              {countdown.badgeText}
            </span>
          </div>

          <ul className="space-y-2.5">
            {PATCH_NOTES.map((note) => (
              <li
                key={note.id}
                className="rounded-xl border border-white/10 bg-[#11172A]/85 px-3 py-2.5 text-xs leading-relaxed text-slate-200"
              >
                <span className={`font-display font-extrabold ${note.accentClass}`}>
                  {note.category}
                </span>{' '}
                {note.title && <strong className="font-extrabold text-white">{note.title} </strong>}
                <span className="text-slate-200/95">{note.detail}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* FOOTER: Don't Show Today Checkbox + Enter Game CTA */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#070B16] px-4 py-3 sm:px-5">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-300 select-none hover:text-white">
            <input
              type="checkbox"
              checked={dontShowToday}
              onChange={(e) => {
                soundFX.playUiClick();
                setDontShowToday(e.target.checked);
              }}
              className="h-4 w-4 cursor-pointer rounded border-white/25 bg-slate-900 accent-amber-400"
            />
            <span>ไม่ต้องแสดงอีกในวันนี้</span>
          </label>

          <button
            type="button"
            onClick={() => {
              soundFX.playConfirmChime();
              onClose(dontShowToday);
            }}
            className="ui-spring-btn rounded-xl border border-amber-300/70 bg-gradient-to-r from-amber-500 to-yellow-400 px-5 py-2 font-display text-xs font-black text-slate-950 shadow-[0_4px_16px_rgba(251,191,36,0.35)] hover:brightness-105 whitespace-nowrap"
          >
            รับทราบ / เข้าสู่เกม
          </button>
        </div>
      </div>
    </div>
  );
};
