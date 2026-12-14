import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-600/25 font-bold text-emerald-100 transition-colors hover:bg-emerald-600/40 whitespace-nowrap shrink-0 ${
          compact ? 'h-8 px-2.5 text-[11px]' : 'w-full px-3 py-2 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>ติดตั้งแอป (PWA)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-600/20 font-bold text-sky-100 transition-colors hover:bg-sky-600/35 whitespace-nowrap shrink-0 ${
            compact ? 'h-8 px-2.5 text-[11px]' : 'w-full px-3 py-2 text-xs'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>เพิ่มลงหน้าจอ iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#E6C786]/50 bg-[#12182C] p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#FFF2CC]">
                  ติดตั้งแอปบน iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="ปิดคำแนะนำ"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#1B223B] text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-200">
                1. แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
                <br />
                2. เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-purple-600 py-2 text-xs font-bold text-white hover:bg-purple-500"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-2 left-2 z-[70] flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-950/95 px-2.5 py-1 text-[11px] font-semibold text-amber-200 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span>โหมดออฟไลน์ — ใช้ข้อมูลที่แคชไว้</span>
    </div>
  );
};
