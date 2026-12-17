import { useState, useCallback, useEffect } from 'react';
import { Archive } from 'lucide-react';
import { PlayableGame } from './components/PlayableGame';
import { GamePreloader } from './components/GamePreloader';
import { LuauExplorer } from './components/LuauExplorer';
import { SetupGuide } from './components/SetupGuide';
import { OfflineIndicator } from './components/PWAInstallButton';
import { isGameAssetsPreloaded } from './game/pixiAssets';
import { checkSupabaseOAuthUrlError } from './lib/supabase';
import { downloadRojoZip } from './luau';

type WorkspaceView = 'arena' | 'code' | 'guide';

export default function App() {
  const [view, setView] = useState<WorkspaceView>('arena');
  const [exporting, setExporting] = useState(false);
  const [assetsReady, setAssetsReady] = useState<boolean>(() => isGameAssetsPreloaded());

  // Immediately inspect window.location.search & window.location.hash for Supabase OAuth errors
  useEffect(() => {
    checkSupabaseOAuthUrlError();
  }, []);

  const handlePreloadComplete = useCallback(() => {
    setAssetsReady(true);
  }, []);

  const handleExportZip = async () => {
    setExporting(true);
    try {
      await downloadRojoZip();
    } finally {
      setExporting(false);
    }
  };

  if (!assetsReady) {
    return <GamePreloader onComplete={handlePreloadComplete} />;
  }

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#09090b] text-slate-100">
      {/* Top Studio Bar: Hidden in landscape arena mode so the battle fills 100dvh; accessible via Dev / Assets drawer */}
      <header
        className={`z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#0F1322] px-4 sm:h-14 sm:gap-8 sm:px-5 ${
          view === 'arena' ? 'landscape:hidden' : ''
        }`}
      >
        {/* Zone 1: Single-line Brand Wordmark */}
        <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg">
          ตำนานพิกเซลจันทราทมิฬ
        </span>

        {/* Zone 2: Clean Single-line Navigation Links */}
        <nav className="flex items-center gap-4 overflow-x-auto no-scrollbar text-xs font-medium sm:gap-6 sm:text-sm">
          <button
            type="button"
            onClick={() => setView('arena')}
            className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              view === 'arena'
                ? 'border-purple-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            สนามรบ 2D
          </button>
          <button
            type="button"
            onClick={() => setView('code')}
            className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              view === 'code'
                ? 'border-purple-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            โค้ด Roblox Luau
          </button>
          <button
            type="button"
            onClick={() => setView('guide')}
            className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              view === 'guide'
                ? 'border-purple-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            คู่มือติดตั้ง
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportZip}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-purple-500 whitespace-nowrap shrink-0 sm:px-4 sm:py-2"
          >
            <Archive className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{exporting ? 'กำลังบีบอัด...' : 'ดาวน์โหลด Rojo ZIP'}</span>
            <span className="sm:hidden">{exporting ? '...' : 'ZIP'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {view === 'arena' && (
          <PlayableGame
            onOpenRobloxCode={() => setView('code')}
            onOpenGuide={() => setView('guide')}
            onExportZip={handleExportZip}
            exportingZip={exporting}
          />
        )}
        {view === 'code' && <LuauExplorer />}
        {view === 'guide' && <SetupGuide />}
      </div>

      <OfflineIndicator />
    </div>
  );
}
