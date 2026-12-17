import { useState, useCallback, useEffect } from 'react';
import { Archive } from 'lucide-react';
import { PlayableGame } from './components/PlayableGame';
import { TitleLoadingScreen, type TitleBootResult } from './components/TitleLoadingScreen';
import { LuauExplorer } from './components/LuauExplorer';
import { SetupGuide } from './components/SetupGuide';
import { OfflineIndicator } from './components/PWAInstallButton';
import { LanguageToggleButton, useLanguage } from './i18n';
import { checkSupabaseOAuthUrlError } from './lib/supabase';
import { downloadRojoZip } from './luau';

type WorkspaceView = 'arena' | 'code' | 'guide';

export default function App() {
  const { L } = useLanguage();
  const [view, setView] = useState<WorkspaceView>('arena');
  const [exporting, setExporting] = useState(false);
  const [enteredGame, setEnteredGame] = useState<boolean>(false);
  const [returnedFromLogout, setReturnedFromLogout] = useState<boolean>(false);
  const [bootResult, setBootResult] = useState<TitleBootResult | null>(null);

  // Immediately inspect window.location.search & window.location.hash for Supabase OAuth errors
  useEffect(() => {
    checkSupabaseOAuthUrlError();
  }, []);

  const handleEnterGame = useCallback((result: TitleBootResult) => {
    setBootResult(result);
    setEnteredGame(true);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setBootResult(null);
    setReturnedFromLogout(true);
    setEnteredGame(false);
  }, []);

  const handleExportZip = async () => {
    setExporting(true);
    try {
      await downloadRojoZip();
    } finally {
      setExporting(false);
    }
  };

  // Unmounts TitleLoadingScreen (and its <video>) completely once the player enters the game
  if (!enteredGame) {
    return (
      <TitleLoadingScreen
        onEnterGame={handleEnterGame}
        skipBootAnimation={returnedFromLogout}
      />
    );
  }

  return (
    <div className="game-hub-enter flex h-dvh w-screen flex-col overflow-hidden bg-[#09090b] text-slate-100">
      {/* Top Studio Bar: Hidden in landscape arena mode so the battle fills 100dvh; accessible via Dev / Assets drawer */}
      <header
        className={`z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#0F1322] px-4 sm:h-14 sm:gap-8 sm:px-5 ${
          view === 'arena' ? 'landscape:hidden' : ''
        }`}
      >
        {/* Zone 1: Single-line Brand Wordmark */}
        <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg">
          {L('ตำนานพิกเซลจันทราทมิฬ', 'PIXEL SHOWDOWN')}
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
            {L('สนามรบ 2D', '2D Arena')}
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
            {L('โค้ด Roblox Luau', 'Roblox Luau')}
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
            {L('คู่มือติดตั้ง', 'Setup Guide')}
          </button>
        </nav>

        {/* Zone 3: Language Toggle & Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageToggleButton size="sm" />
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportZip}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-purple-500 whitespace-nowrap shrink-0 sm:px-4 sm:py-2"
          >
            <Archive className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {exporting ? L('กำลังบีบอัด...', 'Packing...') : L('ดาวน์โหลด Rojo ZIP', 'Download Rojo ZIP')}
            </span>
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
            initialSession={bootResult?.session ?? null}
            initialProfile={bootResult?.profile ?? null}
            onReturnToTitle={handleReturnToTitle}
          />
        )}
        {view === 'code' && <LuauExplorer />}
        {view === 'guide' && <SetupGuide />}
      </div>

      <OfflineIndicator />
    </div>
  );
}
