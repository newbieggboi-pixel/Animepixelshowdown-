import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloudOff,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { createStarterProfile, type PlayerProfile } from '../game/data';
import { preloadAllGameAssets } from '../game/pixiAssets';
import { soundFX } from '../game/sound';
import { LanguageToggleButton, useLanguage } from '../i18n';
import { CloudSaveService } from '../lib/cloudSaveService';
import {
  checkSupabaseOAuthUrlError,
  extractUsernameFromUser,
  isSupabaseConfigured,
  signInWithGoogleOAuth,
  supabase,
  translateSupabaseAuthError,
  uploadCloudSave,
  usernameToSyntheticEmail,
  validatePassword,
  validateUsername,
  type CloudPlayerSession,
} from '../lib/supabase';

export interface TitleBootResult {
  session: CloudPlayerSession | null;
  email: string | null;
  profile: PlayerProfile | null;
}

interface TitleLoadingScreenProps {
  onEnterGame: (result: TitleBootResult) => void;
  /** Skip the initial 0-100% boot sequence when returning from an in-game logout */
  skipBootAnimation?: boolean;
}

type EntryStage = 'loading' | 'auth' | 'ready';

const MIN_BOOT_DURATION_MS = 1750;
const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TITLE_BG_VIDEO_URL =
  'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/title-bg.mp4/lv_0_20261217174741.mp4';

function formatVisibleAccountEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  if (!trimmed || trimmed.endsWith('@pixelshowdown.local')) return null;
  return trimmed;
}

export const TitleLoadingScreen: React.FC<TitleLoadingScreenProps> = ({
  onEnterGame,
  skipBootAnimation = false,
}) => {
  const { lang, L } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Entry state machine: 'loading' -> ('auth' | 'ready')
  const [stage, setStage] = useState<EntryStage>(skipBootAnimation ? 'auth' : 'loading');
  const [loadingBarFading, setLoadingBarFading] = useState(false);
  const [exitingToGame, setExitingToGame] = useState(false);

  // Stage 1: Smooth progress state
  const [displayPercent, setDisplayPercent] = useState<number>(skipBootAnimation ? 100 : 0);
  const [statusKey, setStatusKey] = useState<'boot' | 'assets' | 'cloud' | 'google' | 'ready' | 'needAuth'>('boot');

  // Authenticated player state hydrated from Supabase
  const [cloudSession, setCloudSession] = useState<CloudPlayerSession | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [loadedProfile, setLoadedProfile] = useState<PlayerProfile | null>(null);
  const [hydratingSave, setHydratingSave] = useState<boolean>(false);

  // Stage 2A: Glassmorphism Login / Sign Up form state
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [identifier, setIdentifier] = useState(''); // Email or legacy username
  const [displayName, setDisplayName] = useState(''); // Optional display name on signup
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const stageRef = useRef<EntryStage>(stage);
  stageRef.current = stage;

  // Ensure video starts immediately on mobile browsers (Chrome/Safari) and releases GPU memory on unmount
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.play().catch(() => {});

    return () => {
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const hydrateUserSession = useCallback(
    async (
      user: SupabaseUser,
      options?: { isNewSignup?: boolean; preferredUsername?: string }
    ): Promise<{ session: CloudPlayerSession; email: string | null; profile: PlayerProfile | null }> => {
      const fallbackName =
        options?.preferredUsername?.trim() || extractUsernameFromUser(user) || 'Player';
      const visibleEmail = formatVisibleAccountEmail(user.email);

      setHydratingSave(true);
      try {
        if (options?.isNewSignup) {
          const freshStarter = createStarterProfile();
          freshStarter.playerName = fallbackName;
          await uploadCloudSave(user.id, fallbackName, freshStarter);
          const sess: CloudPlayerSession = { id: user.id, username: fallbackName };
          setCloudSession(sess);
          setAccountEmail(visibleEmail);
          setLoadedProfile(freshStarter);
          return { session: sess, email: visibleEmail, profile: freshStarter };
        }

        const cloudRes = await CloudSaveService.load(user.id);
        const resolvedUsername = cloudRes.username ?? fallbackName;
        const sess: CloudPlayerSession = { id: user.id, username: resolvedUsername };
        let resolvedProfile = cloudRes.profile;

        if (!resolvedProfile && !cloudRes.error) {
          const freshStarter = createStarterProfile();
          freshStarter.playerName = resolvedUsername;
          await uploadCloudSave(user.id, resolvedUsername, freshStarter);
          resolvedProfile = freshStarter;
        }

        setCloudSession(sess);
        setAccountEmail(visibleEmail);
        setLoadedProfile(resolvedProfile);
        return { session: sess, email: visibleEmail, profile: resolvedProfile };
      } finally {
        setHydratingSave(false);
      }
    },
    []
  );

  // Stage 1: Bootloader (Preload PixiJS Assets + Check Supabase Session + Smooth 1.75s Progress Bar)
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const oauthErr = checkSupabaseOAuthUrlError();
    if (oauthErr) {
      setErrorMsg(oauthErr.split('\n')[0] || 'ล็อกอิน Google ไม่สำเร็จ');
    }

    if (skipBootAnimation) {
      // Returned from logout: ensure assets are ready and remain on auth screen
      void preloadAllGameAssets();
      return;
    }

    const startTime = performance.now();
    let assetPct = 0;
    let assetsDone = false;
    let authDone = false;
    let detectedSession: Session | null = null;
    let bootSettled = false;

    // 1. Preload core PixiJS textures & game assets
    void preloadAllGameAssets((next) => {
      if (cancelled) return;
      assetPct = next.percent;
      if (!authDone) {
        setStatusKey('assets');
      }
      if (next.done) {
        assetsDone = true;
      }
    });

    // 2. Initialize Supabase auth session + cloud save
    const checkSupabaseBoot = async () => {
      const client = supabase;
      if (!client || !isSupabaseConfigured) {
        authDone = true;
        return;
      }

      try {
        CloudSaveService.markLoading();
        const { data } = await client.auth.getSession();
        if (cancelled) return;

        if (data.session?.user) {
          detectedSession = data.session;
          setStatusKey('cloud');
          await hydrateUserSession(data.session.user);
          if (!cancelled) authDone = true;
          return;
        }

        // Handle OAuth PKCE ?code= callback if returning from Google Sign-In
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const code = params.get('code');
          if (code) {
            setStatusKey('google');
            const { data: exchanged, error: exchangeErr } =
              await client.auth.exchangeCodeForSession(code);
            if (!cancelled && exchangeErr) {
              setErrorMsg(`Google Sign-In failed: ${exchangeErr.message}`);
            } else if (!cancelled && exchanged.session?.user) {
              try {
                window.history.replaceState(null, '', window.location.pathname);
              } catch {
                // Ignore history errors
              }
              detectedSession = exchanged.session;
              setStatusKey('cloud');
              await hydrateUserSession(exchanged.session.user);
              if (!cancelled) authDone = true;
              return;
            }
          }
        }

        CloudSaveService.markSignedOut();
        authDone = true;
      } catch {
        CloudSaveService.markSignedOut();
        authDone = true;
      }
    };

    void checkSupabaseBoot();

    // 3. Smooth animation loop (~1.75s minimum so progress feels crisp and intentional)
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const timeRatio = Math.min(1, elapsed / MIN_BOOT_DURATION_MS);
      // Ease-out curve for visual smoothness
      const easedTimePct = Math.round((1 - Math.pow(1 - timeRatio, 2.2)) * 100);
      const realWorkPct = Math.round(assetPct * 0.72 + (authDone ? 28 : 10));

      const bothReady = assetsDone && authDone && elapsed >= MIN_BOOT_DURATION_MS;
      const targetPct = bothReady
        ? 100
        : Math.min(96, Math.round(easedTimePct * 0.65 + realWorkPct * 0.35));

      setDisplayPercent((prev) => (targetPct > prev ? targetPct : prev));

      if (bothReady && !bootSettled) {
        bootSettled = true;
        setDisplayPercent(100);
        setStatusKey(detectedSession?.user ? 'ready' : 'needAuth');
        setLoadingBarFading(true);
        window.setTimeout(() => {
          if (cancelled) return;
          setLoadingBarFading(false);
          if (detectedSession?.user) {
            setStage('ready');
          } else {
            setStage('auth');
          }
        }, 320);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [hydrateUserSession, skipBootAnimation]);

  // Listen to live Supabase Auth state changes (e.g., Google OAuth session hydration)
  useEffect(() => {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return;

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        CloudSaveService.markSignedOut();
        setCloudSession(null);
        setAccountEmail(null);
        setLoadedProfile(null);
        if (stageRef.current !== 'loading') {
          setStage('auth');
        }
        return;
      }
      if (event === 'SIGNED_IN' && session?.user && stageRef.current === 'auth') {
        void hydrateUserSession(session.user).then(() => {
          setStage('ready');
        });
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [hydrateUserSession]);

  // Trigger smooth fade into Main Game Hub & unmount video cleanly
  const handleEnterGameClick = useCallback(() => {
    if (stage !== 'ready' || exitingToGame || hydratingSave || signingOut) return;
    soundFX.playConfirmChime();
    setExitingToGame(true);
    window.setTimeout(() => {
      onEnterGame({
        session: cloudSession,
        email: accountEmail,
        profile: loadedProfile,
      });
    }, 440);
  }, [stage, exitingToGame, hydratingSave, signingOut, onEnterGame, cloudSession, accountEmail, loadedProfile]);

  // Allow pressing Enter or Space on Stage 2B ("TAP TO START")
  useEffect(() => {
    if (stage !== 'ready' || exitingToGame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnterGameClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, exitingToGame, handleEnterGameClick]);

  const handleGoogleSignIn = async () => {
    soundFX.playUiClick();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const res = await signInWithGoogleOAuth();
    if (!res.ok) {
      setErrorMsg(res.error ?? 'ไม่สามารถล็อกอินด้วย Google ได้ในขณะนี้');
      setSubmitting(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase Cloud (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)'
      );
      return;
    }

    const rawId = identifier.trim();
    if (!rawId) {
      setErrorMsg('กรุณากรอกอีเมลหรือชื่อผู้ใช้');
      return;
    }

    const isEmailInput = rawId.includes('@');
    let authEmail = rawId.toLowerCase();
    let derivedUsername = displayName.trim();

    if (isEmailInput) {
      if (!BASIC_EMAIL_PATTERN.test(authEmail)) {
        setErrorMsg('รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
        return;
      }
      if (!derivedUsername) {
        derivedUsername = authEmail.split('@')[0].slice(0, 16) || 'Player';
      }
    } else {
      const userErr = validateUsername(rawId);
      if (userErr) {
        setErrorMsg(userErr);
        return;
      }
      authEmail = usernameToSyntheticEmail(rawId);
      if (!derivedUsername) derivedUsername = rawId;
    }

    const passErr = validatePassword(password);
    if (passErr) {
      setErrorMsg(passErr);
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: {
            data: {
              username: derivedUsername,
            },
          },
        });

        if (error) {
          setErrorMsg(translateSupabaseAuthError(error.message));
          return;
        }

        if (!data.user) {
          setErrorMsg('ไม่สามารถสร้างบัญชีได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
          return;
        }

        if (!data.session) {
          setInfoMsg(
            'สร้างบัญชีสำเร็จแล้ว! กรุณายืนยันอีเมลของคุณแล้วเข้าสู่ระบบ (หรือปิด Confirm Email ใน Supabase Auth)'
          );
          setAuthTab('login');
          return;
        }

        await hydrateUserSession(data.user, {
          isNewSignup: true,
          preferredUsername: derivedUsername,
        });
        soundFX.playConfirmChime();
        setPassword('');
        setStage('ready');
        return;
      }

      // Sign In flow
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password,
      });

      if (error) {
        setErrorMsg(translateSupabaseAuthError(error.message));
        return;
      }

      if (!data.user) {
        setErrorMsg('ไม่พบข้อมูลบัญชีผู้ใช้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      await hydrateUserSession(data.user, { preferredUsername: derivedUsername });
      soundFX.playConfirmChime();
      setPassword('');
      setStage('ready');
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccountLogout = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (signingOut || exitingToGame) return;
    soundFX.playUiClick();
    setSigningOut(true);
    try {
      CloudSaveService.markSignedOut();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setCloudSession(null);
      setAccountEmail(null);
      setLoadedProfile(null);
      setErrorMsg(null);
      setInfoMsg(null);
      setStage('auth');
    } finally {
      setSigningOut(false);
    }
  };

  const handleContinueOfflineDemo = () => {
    soundFX.playConfirmChime();
    setExitingToGame(true);
    window.setTimeout(() => {
      onEnterGame({
        session: null,
        email: null,
        profile: createStarterProfile(),
      });
    }, 400);
  };

  return (
    <div
      role={stage === 'ready' ? 'button' : undefined}
      tabIndex={stage === 'ready' ? 0 : undefined}
      aria-label={stage === 'ready' ? 'แตะที่ใดก็ได้เพื่อเข้าสู่เกม PIXEL SHOWDOWN' : undefined}
      onClick={stage === 'ready' ? handleEnterGameClick : undefined}
      className={`fixed inset-0 z-[100] isolate flex h-dvh w-screen flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0E0922] via-[#1C113A] to-[#080614] select-none transition-opacity duration-500 ${
        stage === 'ready' ? 'cursor-pointer' : 'cursor-default'
      } ${exitingToGame ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      {/* 1. STATIC FALLBACK GRADIENT LAYER BEHIND VIDEO (-z-10) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-75"
        style={{
          background:
            'radial-gradient(ellipse 72% 55% at 38% 36%, rgba(139,92,246,0.34) 0%, rgba(76,29,149,0.18) 48%, rgba(8,6,20,0) 78%), radial-gradient(ellipse 46% 36% at 76% 24%, rgba(245,158,11,0.22) 0%, rgba(0,0,0,0) 72%)',
        }}
      />

      {/* 2. FULLSCREEN LOOPING VIDEO BACKGROUND (Supabase Storage) — ALWAYS VISIBLE */}
      <video
        ref={videoRef}
        src={TITLE_BG_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onLoadedData={() => {
          videoRef.current?.play().catch(() => {});
        }}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-100"
      />

      {/* 3. MEASURED BOTTOM & SOFT TOP VIGNETTE SCRIMS (preserves center characters & floating castle) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-black/50 via-black/18 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[42%] bg-gradient-to-t from-black/88 via-black/42 to-transparent"
      />

      {/* ==================== TOP BAR: LANGUAGE + PLAYER BADGE (LEFT) & PIXEL SHOWDOWN LOGO (RIGHT) ==================== */}
      <div className="relative z-20 flex w-full items-start justify-between gap-3 px-4 pt-4 sm:px-7 sm:pt-6">
        {/* Left Controls: Prominent Language Toggle + Minimal Logged-In Player Badge */}
        <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
          <div className="pointer-events-auto shrink-0">
            <LanguageToggleButton size="md" />
          </div>

          {stage === 'ready' && cloudSession && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto inline-flex max-w-[min(86vw,320px)] items-center gap-2.5 rounded-xl border border-amber-300/35 bg-[#0D091D]/70 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md transition"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-300/60 bg-gradient-to-br from-purple-700/80 to-amber-500/40 text-amber-100">
                <UserCheck className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate font-display text-xs font-bold text-[#FFF2CC]">
                  {cloudSession.username}
                </div>
                {accountEmail && (
                  <div className="truncate text-[10px] text-slate-300/90">{accountEmail}</div>
                )}
              </div>
              <span aria-hidden="true" className="h-5 w-px shrink-0 bg-white/15" />
              <button
                type="button"
                disabled={signingOut}
                onClick={(e) => void handleSwitchAccountLogout(e)}
                title={L('สลับบัญชี / ออกจากระบบ', 'Switch Account / Sign Out')}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1 text-[10px] font-semibold text-slate-200 whitespace-nowrap transition hover:border-amber-300/55 hover:bg-amber-400/15 hover:text-amber-100 disabled:opacity-50"
              >
                {signingOut ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <LogOut className="h-3 w-3" />
                )}
                <span>{L('สลับบัญชี', 'Switch')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Stylized PIXEL SHOWDOWN Title Logo (Upper-Center / Top-Right) */}
        <div
          className={`pointer-events-none flex flex-col transition-all duration-500 ${
            stage === 'auth'
              ? 'items-end text-right opacity-95'
              : 'items-end text-right sm:pr-2'
          }`}
        >
          <div className="relative inline-flex flex-col items-end">
            <h1
              className="font-display text-2xl font-black tracking-[0.06em] whitespace-nowrap sm:text-4xl md:text-5xl"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #FFFDF2 0%, #FDE68A 44%, #F59E0B 78%, #B45309 100%)',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                filter:
                  'drop-shadow(0 3px 0 rgba(22,10,42,0.98)) drop-shadow(0 6px 18px rgba(168,85,247,0.55))',
              }}
            >
              PIXEL SHOWDOWN
            </h1>
            <div className="mt-1 flex items-center gap-2 text-[11px] font-bold tracking-wider text-amber-100/95 sm:text-xs">
              <span className="h-px w-6 bg-gradient-to-r from-transparent to-amber-300/80 sm:w-10" />
              <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                {L('ตำนานพิกเซลจันทราทมิฬ', 'ANIME PIXEL TURN-BASED RPG')}
              </span>
              <span className="h-1.5 w-1.5 rotate-45 bg-amber-300 shadow-[0_0_8px_#FDE047]" />
            </div>
          </div>
        </div>
      </div>

      {/* ==================== CENTER LAYER: STAGE 2A GLASSMORPHISM LOGIN / SIGN UP MODAL ==================== */}
      <div className="relative z-20 flex min-h-0 flex-1 items-center justify-center px-4 py-2">
        {stage === 'auth' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="title-modal-enter w-full max-w-[390px] overflow-hidden rounded-2xl border border-amber-300/35 bg-[#110B24]/74 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-md"
          >
            {/* Top Golden Hairline Accent */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-transparent via-amber-300/90 to-transparent"
            />

            <div className="max-h-[76dvh] overflow-y-auto p-4 sm:p-5">
              {/* Header */}
              <div className="mb-3.5 text-center">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200/90">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Supabase Cloud Save</span>
                </div>
                <h2 className="mt-0.5 font-display text-lg font-extrabold tracking-wide text-[#FFF7DF] sm:text-xl">
                  {authTab === 'login'
                    ? L('เข้าสู่ระบบผจญภัย', 'Sign In to Adventure')
                    : L('สร้างบัญชีผู้กล้าใหม่', 'Create New Account')}
                </h2>
              </div>

              {!isSupabaseConfigured ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-950/45 p-3 text-xs text-rose-100">
                    <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <div>
                      {L(
                        'ยังไม่ได้ตั้งค่าคีย์ Supabase Cloud ในระบบ — คุณสามารถทดลองเล่นในโหมดออฟไลน์ชั่วคราวได้',
                        'Supabase Cloud keys are not configured yet — you can continue in temporary offline demo mode.'
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleContinueOfflineDemo}
                    className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300/75 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_18px_rgba(245,158,11,0.35)] transition hover:brightness-110"
                  >
                    <span>{L('เข้าสู่เกม (โหมดทดลอง)', 'Enter Game (Demo Mode)')}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Sign in with Google */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/30 bg-white/95 px-4 py-2 text-xs font-extrabold text-slate-900 shadow-md transition hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>{L('เข้าสู่ระบบด้วย Google', 'Continue with Google')}</span>
                  </button>

                  {/* Divider */}
                  <div className="flex items-center gap-2.5 text-[10.5px] font-medium text-slate-300/80">
                    <span className="h-px flex-1 bg-white/15" />
                    <span>{L('หรือใช้อีเมลและรหัสผ่าน', 'or sign in with email & password')}</span>
                    <span className="h-px flex-1 bg-white/15" />
                  </div>

                  {/* Segmented Auth Tabs: Login / Create Account */}
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-amber-300/20 bg-black/40 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setAuthTab('login');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className={`flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                        authTab === 'login'
                          ? 'bg-gradient-to-r from-purple-700/90 via-indigo-700/90 to-purple-700/90 text-[#FFF2CC] ring-1 ring-amber-300/55 shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>{L('เข้าสู่ระบบ', 'Sign In')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setAuthTab('signup');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className={`flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                        authTab === 'signup'
                          ? 'bg-gradient-to-r from-purple-700/90 via-indigo-700/90 to-purple-700/90 text-[#FFF2CC] ring-1 ring-amber-300/55 shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>{L('สร้างบัญชีใหม่', 'Sign Up')}</span>
                    </button>
                  </div>

                  {/* Email / Password Form */}
                  <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="space-y-2.5" noValidate>
                    {authTab === 'signup' && (
                      <div>
                        <label
                          htmlFor="title-auth-displayname"
                          className="mb-1 block text-[11px] font-semibold text-amber-100/90"
                        >
                          {L('ชื่อตัวละคร (ไม่บังคับ)', 'Commander Name (Optional)')}
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            id="title-auth-displayname"
                            type="text"
                            maxLength={20}
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder={L('เช่น KnightLuna', 'e.g. KnightLuna')}
                            className="w-full rounded-xl border border-amber-300/25 bg-[#090617]/80 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-400/80 outline-none transition focus:border-amber-300/80 select-text"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="title-auth-email"
                        className="mb-1 flex items-center justify-between text-[11px] font-semibold text-amber-100/90"
                      >
                        <span>{L('อีเมล (หรือชื่อผู้ใช้เดิม)', 'Email (or Username)')}</span>
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          id="title-auth-email"
                          type="text"
                          inputMode="email"
                          autoComplete={authTab === 'signup' ? 'email' : 'username'}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder={L('hero@example.com หรือชื่อผู้ใช้', 'hero@example.com or username')}
                          className="w-full rounded-xl border border-amber-300/25 bg-[#090617]/80 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-400/80 outline-none transition focus:border-amber-300/80 select-text"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="title-auth-password"
                        className="mb-1 flex items-center justify-between text-[11px] font-semibold text-amber-100/90"
                      >
                        <span>{L('รหัสผ่าน', 'Password')}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {L('อย่างน้อย 6 ตัว', 'Min 6 chars')}
                        </span>
                      </label>
                      <div className="relative">
                        <input
                          id="title-auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-xl border border-amber-300/25 bg-[#090617]/80 py-2 pr-9 pl-3 text-xs text-white placeholder-slate-400/80 outline-none transition focus:border-amber-300/80 select-text"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? L('ซ่อนรหัสผ่าน', 'Hide password') : L('แสดงรหัสผ่าน', 'Show password')}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 transition hover:text-amber-200"
                        >
                          {showPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-lg border border-rose-400/50 bg-rose-950/65 px-3 py-2 text-[11px] font-medium text-rose-100"
                      >
                        {errorMsg}
                      </div>
                    )}

                    {infoMsg && (
                      <div className="rounded-lg border border-emerald-400/50 bg-emerald-950/65 px-3 py-2 text-[11px] font-medium text-emerald-100">
                        {infoMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-1 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#8F6520] via-[#D4A13F] to-[#8F6520] px-4 py-2 text-xs font-extrabold text-[#FFFDF2] shadow-[0_0_20px_rgba(245,158,11,0.38)] transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>
                            {authTab === 'login'
                              ? L('กำลังเข้าสู่ระบบ...', 'Signing in...')
                              : L('กำลังสร้างบัญชี...', 'Creating account...')}
                          </span>
                        </>
                      ) : authTab === 'login' ? (
                        <>
                          <LogIn className="h-4 w-4" />
                          <span>{L('เข้าสู่ระบบและโหลดเซฟ', 'Sign In & Load Cloud Save')}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" />
                          <span>{L('สร้างบัญชีและเริ่มผจญภัย', 'Create Account & Start')}</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ==================== BOTTOM LAYER: STAGE 1 LOADING BAR OR STAGE 2B "TAP TO START" ==================== */}
      <div className="relative z-20 flex w-full flex-col items-center px-5 pb-6 sm:pb-9">
        {/* Stage 1: Sleek Glowing Progress Bar (0% -> 100%) */}
        {stage === 'loading' && (
          <div
            className={`w-full max-w-lg transition-opacity duration-300 ${
              loadingBarFading ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-3 px-0.5 text-xs">
              <span className="truncate font-semibold text-amber-50/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                {statusKey === 'boot'
                  ? L('กำลังเชื่อมต่อระบบและโหลดทรัพยากรเกม...', 'Initializing game systems...')
                  : statusKey === 'assets'
                    ? L('กำลังโหลดทรัพยากรสนามรบและสไปรต์...', 'Preloading battlefield sprites & VFX...')
                    : statusKey === 'cloud'
                      ? L('กำลังโหลดข้อมูลเซฟจาก Supabase Cloud...', 'Loading Supabase Cloud Save...')
                      : statusKey === 'google'
                        ? L('กำลังยืนยันบัญชี Google...', 'Verifying Google account...')
                        : statusKey === 'ready'
                          ? L('พร้อมออกผจญภัยแล้ว!', 'Ready for adventure!')
                          : L('กรุณาเข้าสู่ระบบเพื่อเชื่อมต่อเซฟคลาวด์', 'Please sign in to connect Cloud Save')}
              </span>
              <span className="shrink-0 font-mono text-sm font-black text-amber-200 tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                {displayPercent}%
              </span>
            </div>

            {/* Glowing Progress Track */}
            <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-amber-300/45 bg-black/65 p-[2px] shadow-[0_0_22px_rgba(0,0,0,0.85)] backdrop-blur-xs">
              <div
                className="relative h-full rounded-full bg-gradient-to-r from-purple-500 via-amber-400 to-yellow-200 transition-[width] duration-150 ease-out shadow-[0_0_16px_rgba(251,191,36,0.9)]"
                style={{ width: `${Math.max(2, displayPercent)}%` }}
              >
                <span className="pointer-events-none absolute top-0 right-0 bottom-0 w-6 rounded-full bg-white/75 blur-[3px]" />
              </div>
            </div>
          </div>
        )}

        {/* Stage 2B: Clean Pulsing "TAP TO START" Prompt */}
        {stage === 'ready' && (
          <div className="title-modal-enter flex flex-col items-center text-center">
            <div className="title-tap-pulse flex items-center gap-3">
              <span className="h-px w-10 bg-gradient-to-r from-transparent via-amber-300/80 to-amber-200 sm:w-16" />
              <span
                className="font-display text-xl font-black tracking-[0.22em] text-[#FFF8DC] sm:text-2xl md:text-3xl"
                style={{
                  textShadow:
                    '0 2px 0 rgba(15,8,30,0.98), 0 0 18px rgba(251,191,36,0.85), 0 0 32px rgba(168,85,247,0.65)',
                }}
              >
                {lang === 'th' ? 'แตะหน้าจอเพื่อเข้าสู่เกม' : 'TAP TO START'}
              </span>
              <span className="h-px w-10 bg-gradient-to-l from-transparent via-amber-300/80 to-amber-200 sm:w-16" />
            </div>
            <p className="mt-1.5 text-xs font-semibold tracking-wide text-amber-100/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {hydratingSave
                ? L('กำลังซิงค์ข้อมูลเซฟคลาวด์...', 'Syncing cloud save data...')
                : L(
                    'แตะที่ใดก็ได้บนหน้าจอเพื่อเข้าสู่โลกแห่งการต่อสู้',
                    'Tap anywhere on the screen to enter the battlefield'
                  )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
