import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { normalizeProfile, type PlayerProfile } from '../game/data';

const SYNTHETIC_EMAIL_DOMAIN = 'pixelshowdown.local';
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,16}$/;

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean = Boolean(
  rawUrl && rawAnonKey && isValidHttpUrl(rawUrl)
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export interface CloudPlayerSession {
  id: string;
  username: string;
}

export function validateUsername(username: string): string | null {
  const clean = username.trim();
  if (!clean) return 'กรุณากรอกชื่อผู้ใช้';
  if (clean.length < 3 || clean.length > 16) {
    return 'ชื่อผู้ใช้ต้องมี 3–16 ตัวอักษร';
  }
  if (!USERNAME_PATTERN.test(clean)) {
    return 'ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และขีดล่าง (_)';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'กรุณากรอกรหัสผ่าน';
  if (password.length < 6) {
    return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  }
  return null;
}

export function usernameToSyntheticEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function extractUsernameFromUser(user: User | null | undefined): string {
  if (!user) return '';
  const metaName =
    typeof user.user_metadata?.username === 'string'
      ? user.user_metadata.username.trim()
      : '';
  if (metaName) return metaName;

  if (typeof user.email === 'string' && user.email.includes('@')) {
    return user.email.split('@')[0];
  }
  return 'Player';
}

export function translateSupabaseAuthError(message: string | undefined | null): string {
  const raw = (message ?? '').toLowerCase();

  if (
    raw.includes('user already registered') ||
    raw.includes('already been registered') ||
    raw.includes('duplicate key')
  ) {
    return 'ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาเลือกชื่ออื่น';
  }
  if (
    raw.includes('invalid login credentials') ||
    raw.includes('invalid_credentials') ||
    raw.includes('wrong password')
  ) {
    return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
  }
  if (raw.includes('password should be at least')) {
    return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  }
  if (raw.includes('email not confirmed')) {
    return 'บัญชีนี้ยังไม่ได้ยืนยัน กรุณาปิด "Confirm email" ในการตั้งค่า Supabase Auth';
  }
  if (raw.includes('rate limit') || raw.includes('too many requests')) {
    return 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง';
  }
  if (raw.includes('signups not allowed')) {
    return 'ระบบปิดรับการสมัครสมาชิกชั่วคราว';
  }
  if (
    raw.includes('failed to fetch') ||
    raw.includes('networkerror') ||
    raw.includes('network request failed')
  ) {
    return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ต';
  }
  if (raw.includes('invalid email') || raw.includes('unable to validate email')) {
    return 'รูปแบบชื่อผู้ใช้ไม่ถูกต้อง กรุณาใช้ตัวอักษรภาษาอังกฤษ ตัวเลข หรือ _';
  }
  return 'เกิดข้อผิดพลาดในการยืนยันตัวตน กรุณาลองใหม่อีกครั้ง';
}

interface PlayerSaveRow {
  user_id: string;
  username: string | null;
  save_data: unknown;
  updated_at?: string;
}

export async function uploadCloudSave(
  userId: string,
  username: string,
  profile: PlayerProfile
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase Cloud Save' };
  }

  try {
    const { error } = await supabase.from('player_saves').upsert(
      {
        user_id: userId,
        username: username.trim(),
        save_data: profile,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'ไม่สามารถบันทึกข้อมูลขึ้นคลาวด์ได้ในขณะนี้' };
  }
}

export async function fetchCloudSave(userId: string): Promise<{
  profile: PlayerProfile | null;
  username: string | null;
  error?: string;
}> {
  if (!supabase) {
    return { profile: null, username: null, error: 'ยังไม่ได้ตั้งค่า Supabase Cloud Save' };
  }

  try {
    const { data, error } = await supabase
      .from('player_saves')
      .select('user_id, username, save_data')
      .eq('user_id', userId)
      .maybeSingle<PlayerSaveRow>();

    if (error) {
      return { profile: null, username: null, error: error.message };
    }
    if (!data || !data.save_data) {
      return { profile: null, username: data?.username ?? null };
    }
    return {
      profile: normalizeProfile(data.save_data),
      username: typeof data.username === 'string' && data.username.trim() ? data.username.trim() : null,
    };
  } catch {
    return { profile: null, username: null, error: 'ไม่สามารถโหลดข้อมูลจากคลาวด์ได้' };
  }
}

// ==================== WAVE LEADERBOARD (public.leaderboard) ====================
// Expected Supabase table schema:
// create table if not exists public.leaderboard (
//   user_id text primary key,
//   username text not null default 'gueast',
//   highest_wave integer not null default 1,
//   updated_at timestamptz not null default now()
// );

const GUEST_LEADERBOARD_ID_KEY = 'pixel_showdown_guest_id_v1';
export const GUEST_DISPLAY_NAME = 'gueast';

export interface LeaderboardEntry {
  userId: string;
  username: string;
  highestWave: number;
  updatedAt: string;
  isCurrentPlayer?: boolean;
}

interface LeaderboardRow {
  user_id?: string | null;
  id?: string | null;
  username?: string | null;
  highest_wave?: number | null;
  updated_at?: string | null;
}

export function getOrCreateGuestLeaderboardId(): string {
  if (typeof window === 'undefined') return 'guest_local';
  try {
    const existing = window.localStorage.getItem(GUEST_LEADERBOARD_ID_KEY);
    if (existing && existing.trim().length >= 6) return existing.trim();
    const generated = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(GUEST_LEADERBOARD_ID_KEY, generated);
    return generated;
  } catch {
    return 'guest_local';
  }
}

export function resolveLeaderboardIdentity(session: CloudPlayerSession | null): {
  userId: string;
  username: string;
  isGuest: boolean;
} {
  if (session && session.id) {
    return {
      userId: session.id,
      username: session.username.trim() || GUEST_DISPLAY_NAME,
      isGuest: false,
    };
  }
  return {
    userId: getOrCreateGuestLeaderboardId(),
    username: GUEST_DISPLAY_NAME,
    isGuest: true,
  };
}

export async function upsertLeaderboardWave(
  userId: string,
  username: string,
  highestWave: number
): Promise<{ ok: boolean; offline?: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, offline: true };
  }

  const safeWave = Math.max(1, Math.floor(highestWave));
  const safeName = username.trim() || GUEST_DISPLAY_NAME;

  try {
    const { error } = await supabase.from('leaderboard').upsert(
      {
        user_id: userId,
        username: safeName,
        highest_wave: safeWave,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, offline: true, error: 'ไม่สามารถอัปเดตอันดับบนคลาวด์ได้' };
  }
}

export async function fetchWaveLeaderboard(localPlayer: {
  userId: string;
  username: string;
  highestWave: number;
}): Promise<{
  entries: LeaderboardEntry[];
  source: 'cloud' | 'local';
  error?: string;
}> {
  const safeLocalWave = Math.max(1, Math.floor(localPlayer.highestWave));
  const safeLocalName = localPlayer.username.trim() || GUEST_DISPLAY_NAME;
  const localEntry: LeaderboardEntry = {
    userId: localPlayer.userId,
    username: safeLocalName,
    highestWave: safeLocalWave,
    updatedAt: new Date().toISOString(),
    isCurrentPlayer: true,
  };

  if (!supabase || !isSupabaseConfigured) {
    return {
      entries: [localEntry],
      source: 'local',
    };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('user_id, username, highest_wave, updated_at')
      .order('highest_wave', { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(50);

    if (error || !Array.isArray(data)) {
      return {
        entries: [localEntry],
        source: 'local',
        error: error?.message,
      };
    }

    const normalized: LeaderboardEntry[] = [];
    let matchedLocal = false;

    for (const raw of data as LeaderboardRow[]) {
      const uid = String(raw.user_id ?? raw.id ?? '').trim();
      if (!uid) continue;
      const isMe = uid === localPlayer.userId;
      const rawWave = Math.max(1, Math.floor(Number(raw.highest_wave) || 1));
      const rowName =
        typeof raw.username === 'string' && raw.username.trim()
          ? raw.username.trim()
          : GUEST_DISPLAY_NAME;

      if (isMe) {
        matchedLocal = true;
        normalized.push({
          userId: uid,
          username: safeLocalName,
          highestWave: Math.max(rawWave, safeLocalWave),
          updatedAt: raw.updated_at ?? new Date().toISOString(),
          isCurrentPlayer: true,
        });
      } else {
        normalized.push({
          userId: uid,
          username: rowName,
          highestWave: rawWave,
          updatedAt: raw.updated_at ?? '',
          isCurrentPlayer: false,
        });
      }
    }

    if (!matchedLocal) {
      normalized.push(localEntry);
    }

    normalized.sort((a, b) => b.highestWave - a.highestWave);

    return {
      entries: normalized.slice(0, 50),
      source: 'cloud',
    };
  } catch {
    return {
      entries: [localEntry],
      source: 'local',
    };
  }
}

