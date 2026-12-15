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
        detectSessionInUrl: true,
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
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const candidateKeys = ['username', 'full_name', 'name', 'preferred_username'];
  for (const key of candidateKeys) {
    const val = meta?.[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }

  if (typeof user.email === 'string' && user.email.includes('@')) {
    return user.email.split('@')[0];
  }
  return 'Player';
}

export async function signInWithGoogleOAuth(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)' };
  }
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'ไม่สามารถเปิดหน้าล็อกอิน Google ได้ในขณะนี้' };
  }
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

// ==================== LIVE ONLINE LEADERBOARD (public.leaderboard) ====================
// Expected Supabase table schema:
// create table if not exists public.leaderboard (
//   user_id text primary key,
//   player_name text not null default 'Player',
//   avatar_hero_id text not null default 'GoldenWarrior',
//   highest_wave integer not null default 1,
//   highest_chapter integer not null default 1,
//   squad_power bigint not null default 0,
//   updated_at timestamptz not null default now()
// );

export const GUEST_DISPLAY_NAME = 'Guest';

export type LeaderboardSortBy = 'highest_wave' | 'squad_power';

export interface LeaderboardEntry {
  userId: string;
  playerName: string;
  avatarHeroId: string;
  highestWave: number;
  highestChapter: number;
  squadPower: number;
  updatedAt: string;
  isCurrentPlayer?: boolean;
}

interface LeaderboardRow {
  user_id?: string | null;
  id?: string | null;
  player_name?: string | null;
  username?: string | null;
  avatar_hero_id?: string | null;
  highest_wave?: number | null;
  highest_chapter?: number | null;
  squad_power?: number | null;
  updated_at?: string | null;
}

export interface UpsertLeaderboardParams {
  userId: string;
  playerName: string;
  avatarHeroId: string;
  highestWave: number;
  highestChapter: number;
  squadPower: number;
}

export async function upsertLeaderboardRecord(
  params: UpsertLeaderboardParams
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured' };
  }

  const safeName = params.playerName.trim().slice(0, 20) || 'Player';
  const safeAvatar = params.avatarHeroId.trim() || 'GoldenWarrior';
  const safeWave = Math.max(1, Math.floor(params.highestWave));
  const safeChapter = Math.max(1, Math.floor(params.highestChapter));
  const safePower = Math.max(0, Math.floor(params.squadPower));
  const nowIso = new Date().toISOString();

  try {
    const { error } = await supabase.from('leaderboard').upsert(
      {
        user_id: params.userId,
        player_name: safeName,
        avatar_hero_id: safeAvatar,
        highest_wave: safeWave,
        highest_chapter: safeChapter,
        squad_power: safePower,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      // Fallback for legacy schema that still uses `username` instead of `player_name`
      const lower = error.message.toLowerCase();
      if (lower.includes('player_name') || lower.includes('avatar_hero_id') || lower.includes('squad_power')) {
        const legacyRes = await supabase.from('leaderboard').upsert(
          {
            user_id: params.userId,
            username: safeName,
            highest_wave: safeWave,
            updated_at: nowIso,
          },
          { onConflict: 'user_id' }
        );
        if (!legacyRes.error) return { ok: true };
        return { ok: false, error: legacyRes.error.message };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'ไม่สามารถอัปเดตอันดับบน Supabase ได้' };
  }
}

export async function fetchLiveLeaderboard(options: {
  sortBy: LeaderboardSortBy;
  currentUserId?: string | null;
}): Promise<{
  entries: LeaderboardEntry[];
  totalCount: number;
  source: 'online' | 'offline';
  error?: string;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      entries: [],
      totalCount: 0,
      source: 'offline',
      error: 'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY',
    };
  }

  const orderColumn = options.sortBy === 'squad_power' ? 'squad_power' : 'highest_wave';

  try {
    let query = supabase
      .from('leaderboard')
      .select('*', { count: 'exact' })
      .order(orderColumn, { ascending: false, nullsFirst: false })
      .order('updated_at', { ascending: true })
      .limit(50);

    let { data, count, error } = await query;

    // If squad_power column doesn't exist yet on older table, retry sorting by highest_wave
    if (error && options.sortBy === 'squad_power' && error.message.toLowerCase().includes('squad_power')) {
      const retry = await supabase
        .from('leaderboard')
        .select('*', { count: 'exact' })
        .order('highest_wave', { ascending: false })
        .order('updated_at', { ascending: true })
        .limit(50);
      data = retry.data;
      count = retry.count;
      error = retry.error;
    }

    if (error) {
      return {
        entries: [],
        totalCount: 0,
        source: 'online',
        error: error.message,
      };
    }

    const rows = Array.isArray(data) ? (data as LeaderboardRow[]) : [];
    const normalized: LeaderboardEntry[] = [];

    for (const raw of rows) {
      const uid = String(raw.user_id ?? raw.id ?? '').trim();
      if (!uid) continue;
      const rawName =
        typeof raw.player_name === 'string' && raw.player_name.trim()
          ? raw.player_name.trim()
          : typeof raw.username === 'string' && raw.username.trim()
            ? raw.username.trim()
            : 'ผู้กล้า';

      normalized.push({
        userId: uid,
        playerName: rawName,
        avatarHeroId:
          typeof raw.avatar_hero_id === 'string' && raw.avatar_hero_id.trim()
            ? raw.avatar_hero_id.trim()
            : 'GoldenWarrior',
        highestWave: Math.max(1, Math.floor(Number(raw.highest_wave) || 1)),
        highestChapter: Math.max(1, Math.floor(Number(raw.highest_chapter) || 1)),
        squadPower: Math.max(0, Math.floor(Number(raw.squad_power) || 0)),
        updatedAt: raw.updated_at ?? '',
        isCurrentPlayer: Boolean(options.currentUserId && uid === options.currentUserId),
      });
    }

    if (options.sortBy === 'squad_power') {
      normalized.sort((a, b) => b.squadPower - a.squadPower || b.highestWave - a.highestWave);
    } else {
      normalized.sort((a, b) => b.highestWave - a.highestWave || b.squadPower - a.squadPower);
    }

    return {
      entries: normalized.slice(0, 50),
      totalCount: typeof count === 'number' ? count : normalized.length,
      source: 'online',
    };
  } catch {
    return {
      entries: [],
      totalCount: 0,
      source: 'online',
      error: 'ไม่สามารถเชื่อมต่อตาราง public.leaderboard ได้ในขณะนี้',
    };
  }
}

