import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { createStarterProfile, type PlayerProfile } from '../game/data';
import { soundFX } from '../game/sound';
import {
  extractUsernameFromUser,
  fetchCloudSave,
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
import { LanguageToggleButton, useLanguage } from '../i18n';
import { ChamferButton, ChamferedModalFrame, CurrencyKitIcon } from './ModernUiKit';

interface AuthModalProps {
  open: boolean;
  requireAuth?: boolean;
  onClose: () => void;
  session: CloudPlayerSession | null;
  currentProfile: PlayerProfile;
  cloudSyncing: boolean;
  lastCloudSyncAt: number | null;
  onAuthSuccess: (
    nextSession: CloudPlayerSession,
    loadedProfile: PlayerProfile | null,
    mode: 'login' | 'register'
  ) => void;
  onLogout: () => Promise<void>;
  onManualCloudSync: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  requireAuth = false,
  onClose,
  session,
  currentProfile,
  cloudSyncing,
  lastCloudSyncAt,
  onAuthSuccess,
  onLogout,
  onManualCloudSync,
}) => {
  const { lang, L } = useLanguage();
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const formatSyncTime = (ts: number | null): string => {
    if (!ts) return L('ยังไม่เคยซิงค์ในเซสชันนี้', 'Not synced yet this session');
    const d = new Date(ts);
    return d.toLocaleTimeString(lang === 'en' ? 'en-US' : 'th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'ยังไม่ได้เชื่อมต่อ Supabase Cloud (กรุณาตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY)'
      );
      return;
    }

    const cleanUsername = username.trim();
    const userErr = validateUsername(cleanUsername);
    if (userErr) {
      setErrorMsg(userErr);
      return;
    }

    const passErr = validatePassword(password);
    if (passErr) {
      setErrorMsg(passErr);
      return;
    }

    const syntheticEmail = usernameToSyntheticEmail(cleanUsername);
    setSubmitting(true);

    try {
      if (authTab === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: syntheticEmail,
          password,
          options: {
            data: {
              username: cleanUsername,
            },
          },
        });

        if (error) {
          setErrorMsg(translateSupabaseAuthError(error.message));
          return;
        }

        const user = data.user;
        if (!user) {
          setErrorMsg('ไม่สามารถสร้างบัญชีได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
          return;
        }

        if (!data.session) {
          setErrorMsg(
            'สร้างบัญชีสำเร็จแล้ว แต่ Supabase เปิด Confirm Email ไว้ — โปรดปิด Confirm Email ใน Supabase Auth แล้วเข้าสู่ระบบ'
          );
          return;
        }

        const nextSession: CloudPlayerSession = {
          id: user.id,
          username: cleanUsername,
        };

        // Newly registered Supabase accounts initialize with the exact clean starter state
        const freshStarter = createStarterProfile();
        const uploadRes = await uploadCloudSave(user.id, cleanUsername, freshStarter);
        if (!uploadRes.ok) {
          setInfoMsg('สมัครสำเร็จแล้ว! ระบบจะซิงค์ข้อมูลเซฟขึ้นคลาวด์ให้อัตโนมัติ');
        }

        soundFX.playConfirmChime();
        setPassword('');
        onAuthSuccess(nextSession, freshStarter, 'register');
        onClose();
        return;
      }

      // Login flow
      const { data, error } = await supabase.auth.signInWithPassword({
        email: syntheticEmail,
        password,
      });

      if (error) {
        setErrorMsg(translateSupabaseAuthError(error.message));
        return;
      }

      const user = data.user;
      if (!user) {
        setErrorMsg('ไม่พบข้อมูลผู้ใช้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      const resolvedUsername = extractUsernameFromUser(user) || cleanUsername;
      const cloudRes = await fetchCloudSave(user.id);

      let loadedProfile: PlayerProfile | null = cloudRes.profile;
      const finalUsername = cloudRes.username ?? resolvedUsername;

      // If this account has no cloud save row yet, preserve current progress by uploading it
      if (!loadedProfile && !cloudRes.error) {
        await uploadCloudSave(user.id, finalUsername, currentProfile);
      }

      soundFX.playConfirmChime();
      setPassword('');
      onAuthSuccess({ id: user.id, username: finalUsername }, loadedProfile, 'login');
      onClose();
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoutClick = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onLogout();
      soundFX.playUiClick();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080F]/86 p-2 sm:p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="บัญชีผู้เล่นและ Cloud Save"
      onClick={() => {
        if (!submitting && !requireAuth) {
          soundFX.playModalClose();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <ChamferedModalFrame className="flex max-h-[85dvh] w-full flex-col">
          {/* Compact Modal Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E6C786]/28 bg-[#0E1324]/95 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="ui-modal-plaque">
                <div className="ui-modal-plaque-inner !px-2.5 !py-1">
                  {session ? (
                    <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 text-[#E6C786]" />
                  )}
                  <h2 className="font-display text-xs font-bold tracking-wide text-[#FFF2CC] sm:text-sm">
                    {session
                      ? L('บัญชีผู้เล่น & Cloud Save', 'Account & Cloud Save')
                      : L('เข้าสู่ระบบ Supabase Cloud Save', 'Supabase Cloud Sign In')}
                  </h2>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <LanguageToggleButton size="sm" />
              {!requireAuth && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    soundFX.playModalClose();
                    onClose();
                  }}
                  aria-label={L('ปิดหน้าต่างบัญชี', 'Close account modal')}
                  className="ui-spring-btn flex h-7 w-7 items-center justify-center rounded-md border border-[#E6C786]/35 bg-[#12172B] text-slate-300 hover:border-[#E6C786] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Compact Body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {session ? (
              /* ================= LOGGED-IN ACCOUNT VIEW ================= */
              <div className="space-y-2.5">
                <div className="rounded-lg border border-emerald-400/45 bg-gradient-to-br from-[#102624]/80 via-[#11172B] to-[#0E1322] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-emerald-300">
                        {L('กำลังเชื่อมต่อ Cloud Save', 'Cloud Save Connected')}
                      </div>
                      <div className="truncate font-display text-base font-bold text-[#FFF2CC]">
                        {session.username}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                      <ShieldCheck className="h-3 w-3" />
                      {L('ออนไลน์', 'Online')}
                    </span>
                  </div>

                  {/* Quick Progress Snapshot */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-700/60 pt-2 font-mono text-[11px] tabular-nums">
                    <div className="rounded border border-slate-800 bg-[#0A0E1A] px-2 py-1 text-center">
                      <div className="text-[9px] text-slate-400">{L('เลเวล', 'Level')}</div>
                      <div className="font-bold text-[#FFF2CC]">Lv.{currentProfile.level}</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0A0E1A] px-2 py-1 text-center">
                      <div className="text-[9px] text-slate-400">{L('เพชร', 'Gems')}</div>
                      <div className="inline-flex items-center gap-1 font-bold text-sky-200">
                        <CurrencyKitIcon kind="gem" size={12} />
                        {currentProfile.gems.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0A0E1A] px-2 py-1 text-center">
                      <div className="text-[9px] text-slate-400">{L('ฮีโร่', 'Heroes')}</div>
                      <div className="font-bold text-amber-200">
                        {Object.keys(currentProfile.ownedHeroes).length}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{L('ซิงค์ล่าสุด:', 'Last Sync:')} {formatSyncTime(lastCloudSyncAt)}</span>
                    <span>{L('บันทึกอัตโนมัติทุก 5 วินาที', 'Auto-saves every 5s')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ChamferButton
                    variant="confirm"
                    disabled={cloudSyncing || submitting}
                    className="w-full"
                    innerClassName="w-full py-1.5 text-xs"
                    onClick={() => {
                      soundFX.playUiClick();
                      void onManualCloudSync();
                    }}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 text-[#FFF2CC] ${cloudSyncing ? 'animate-spin' : ''}`} />
                    <span>{cloudSyncing ? L('กำลังบันทึก...', 'Saving...') : L('ซิงค์ขึ้นคลาวด์ทันที', 'Sync Now')}</span>
                  </ChamferButton>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleLogoutClick()}
                    className="ui-spring-btn flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/55 bg-rose-950/50 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900/60 disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" />
                    )}
                    <span>{L('ออกจากระบบ', 'Sign Out')}</span>
                  </button>
                </div>
              </div>
            ) : (
              /* ================= GUEST LOGIN / REGISTER VIEW ================= */
              <div className="space-y-2.5">
                {!isSupabaseConfigured ? (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-400/45 bg-rose-950/35 px-2.5 py-2 text-[11px] text-rose-200">
                    <CloudOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                    <div>
                      {L(
                        'ยังไม่ได้ตั้งค่าคีย์ Supabase Cloud (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) — ข้อมูลในเซสชันนี้จะไม่ถูกบันทึกลงเครื่อง',
                        'Supabase Cloud keys are not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) — progress in this session will not persist.'
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg border border-sky-400/35 bg-sky-950/35 px-2.5 py-2 text-[11px] text-sky-100">
                    <Cloud className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                    <div>
                      {L(
                        <>
                          ระบบบันทึกข้อมูลเกมแบบ <strong>Cloud-Only (Supabase)</strong> — เข้าสู่ระบบเพื่อโหลดและบันทึกทีม ฮีโร่ อุปกรณ์ และประวัติการสุ่มข้ามอุปกรณ์ได้ปลอดภัย 100%
                        </>,
                        <>
                          <strong>Cloud-Only Save (Supabase)</strong> — Sign in to securely load and sync your squad, heroes, gear, and summon history across devices.
                        </>
                      )}
                    </div>
                  </div>
                )}

                {isSupabaseConfigured && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={async () => {
                        setErrorMsg(null);
                        setSubmitting(true);
                        const res = await signInWithGoogleOAuth();
                        if (!res.ok) {
                          setErrorMsg(res.error ?? L('ไม่สามารถล็อกอิน Google ได้', 'Google Sign-In failed'));
                          setSubmitting(false);
                        }
                      }}
                      className="ui-spring-btn flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 bg-white px-3 py-2 text-xs font-extrabold text-slate-900 shadow-md transition-all hover:bg-slate-100 disabled:opacity-50"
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
                      <span>{L('เข้าสู่ระบบด้วย Google (Google Sign-In)', 'Continue with Google')}</span>
                    </button>
                    <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                      <span className="h-px flex-1 bg-slate-700/70" />
                      <span>{L('หรือใช้ชื่อผู้ใช้และรหัสผ่าน', 'Or sign in with username & password')}</span>
                      <span className="h-px flex-1 bg-slate-700/70" />
                    </div>
                  </div>
                )}

                {/* Two Compact Tabs: Login / Register */}
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#E6C786]/25 bg-[#0A0E1B] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setAuthTab('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`ui-spring-btn flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-bold transition-colors ${
                      authTab === 'login'
                        ? 'ui-gold-bevel text-[#FFF2CC]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{L('เข้าสู่ระบบ', 'Log In')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setAuthTab('register');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`ui-spring-btn flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-bold transition-colors ${
                      authTab === 'register'
                        ? 'ui-gold-bevel text-[#FFF2CC]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{L('สมัครบัญชีใหม่', 'Sign Up')}</span>
                  </button>
                </div>

                {/* Compact Username & Password Form (No Email Field) */}
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2" noValidate>
                  <div>
                    <label
                      htmlFor="auth-username-input"
                      className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-200"
                    >
                      <span>{L('ชื่อผู้ใช้ (Username)', 'Username')}</span>
                      <span className="font-mono text-[10px] text-slate-400">a-z, 0-9, _ (3-16)</span>
                    </label>
                    <input
                      id="auth-username-input"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={16}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={L('เช่น shadow_king99', 'e.g. shadow_king99')}
                      className="w-full rounded-lg border border-[#E6C786]/35 bg-[#090D18] px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#E6C786] select-text"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password-input"
                      className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-200"
                    >
                      <span>{L('รหัสผ่าน (Password)', 'Password')}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {L('อย่างน้อย 6 ตัวอักษร', 'At least 6 characters')}
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={authTab === 'register' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={L('กรอกรหัสผ่านอย่างน้อย 6 ตัว', 'Enter at least 6 characters')}
                        className="w-full rounded-lg border border-[#E6C786]/35 bg-[#090D18] py-1.5 pr-9 pl-3 text-xs text-white placeholder-slate-500 outline-none focus:border-[#E6C786] select-text"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? L('ซ่อนรหัสผ่าน', 'Hide password') : L('แสดงรหัสผ่าน', 'Show password')}
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {authTab === 'register' && (
                    <div className="rounded-md border border-sky-400/30 bg-sky-950/30 px-2.5 py-1.5 text-[10px] text-sky-200">
                      {L(
                        `ไม่ต้องใช้อีเมลจริง! ข้อมูลปัจจุบันของคุณ (Lv.${currentProfile.level} · ${currentProfile.gems.toLocaleString()} เพชร · ${Object.keys(currentProfile.ownedHeroes).length} ฮีโร่) จะถูกอัปโหลดขึ้นคลาวด์ทันทีโดยไม่ถูกรีเซ็ต`,
                        `No email required! Your current progress (Lv.${currentProfile.level} · ${currentProfile.gems.toLocaleString()} Gems · ${Object.keys(currentProfile.ownedHeroes).length} Heroes) will upload to the cloud immediately.`
                      )}
                    </div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-md border border-rose-500/50 bg-rose-950/55 px-2.5 py-1.5 text-[11px] font-medium text-rose-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  {infoMsg && (
                    <div className="rounded-md border border-emerald-500/50 bg-emerald-950/55 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200">
                      {infoMsg}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5 pt-1">
                    <button
                      type="submit"
                      disabled={submitting || !isSupabaseConfigured}
                      className="ui-spring-btn ui-gold-sheen flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6C786]/80 bg-gradient-to-r from-[#8F6825] via-[#C69943] to-[#8F6825] py-1.5 text-xs font-bold text-[#FFF7DF] shadow-[0_0_14px_rgba(230,199,134,0.28)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFF2CC]" />
                          <span>
                            {authTab === 'login'
                              ? L('กำลังเข้าสู่ระบบ...', 'Signing in...')
                              : L('กำลังสมัครบัญชี...', 'Creating account...')}
                          </span>
                        </>
                      ) : authTab === 'login' ? (
                        <>
                          <LogIn className="h-3.5 w-3.5 text-[#FFF2CC]" />
                          <span>{L('เข้าสู่ระบบและโหลดเซฟคลาวด์', 'Log In & Load Cloud Save')}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5 text-[#FFF2CC]" />
                          <span>{L('สมัครบัญชีและบันทึกเซฟขึ้นคลาวด์', 'Sign Up & Save to Cloud')}</span>
                        </>
                      )}
                    </button>

                    {!requireAuth && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          soundFX.playUiClick();
                          onClose();
                        }}
                        className="w-full rounded-lg border border-slate-700/80 bg-[#0E1324] py-1.5 text-[11px] font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                      >
                        {L('ปิดหน้าต่าง', 'Close')}
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>
        </ChamferedModalFrame>
      </div>
    </div>
  );
};
