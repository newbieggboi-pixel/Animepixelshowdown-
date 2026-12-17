import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { normalizeProfile, WORLD_BOSS_CONFIG, type PlayerProfile } from '../game/data';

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

export const GOOGLE_OAUTH_REDIRECT_URL = 'https://animepixelshowdown.vercel.app/';

let oauthUrlErrorAlerted = false;

/**
 * Inspect both window.location.search and window.location.hash for Supabase OAuth error parameters
 * (`error`, `error_code`, `error_description`). If present, alerts immediately and returns the message.
 */
export function checkSupabaseOAuthUrlError(): string | null {
  if (typeof window === 'undefined') return null;

  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const error = (searchParams.get('error') || hashParams.get('error') || '').trim();
  const errorCode = (searchParams.get('error_code') || hashParams.get('error_code') || '').trim();
  const errorDescription = (
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    ''
  ).trim();

  if (!error && !errorDescription) return null;

  const parts: string[] = [];
  if (error) parts.push(`Error: ${error.slice(0, 120)}`);
  if (errorCode) parts.push(`Code: ${errorCode.slice(0, 80)}`);
  if (errorDescription) parts.push(`รายละเอียด: ${errorDescription.slice(0, 400)}`);
  const fullMessage = `ล็อกอิน Google ไม่สำเร็จ (Supabase OAuth)\n${parts.join('\n')}`;

  if (!oauthUrlErrorAlerted) {
    oauthUrlErrorAlerted = true;
    try {
      window.alert(fullMessage);
    } catch {
      // Ignore if blocked in sandboxed iframe; caller can also display toast
    }
    try {
      // Remove stale OAuth error params from URL bar so refresh does not re-trigger
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // Ignore history errors
    }
  }

  return fullMessage;
}

export async function signInWithGoogleOAuth(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)' };
  }
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: GOOGLE_OAUTH_REDIRECT_URL,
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

// ==================== SYNCHRONIZED GLOBAL WORLD BOSS (public.world_boss & public.world_boss_damage) ====================
// Expected Supabase tables:
// create table if not exists public.world_boss (
//   id text primary key default 'global_colossus',
//   boss_name text not null default 'Obsidian Colossus',
//   current_hp bigint not null default 250000000,
//   max_hp bigint not null default 250000000,
//   respawn_at timestamptz null,
//   updated_at timestamptz not null default now()
// );
// create table if not exists public.world_boss_damage (
//   user_id text primary key,
//   player_name text not null default 'Player',
//   avatar_hero_id text not null default 'GoldenWarrior',
//   total_damage bigint not null default 0,
//   claimed_kill_reward boolean not null default false,
//   updated_at timestamptz not null default now()
// );



export interface WorldBossState {
  id: string;
  bossName: string;
  currentHp: number;
  maxHp: number;
  respawnAt: string | null;
  cycleId: string;
  updatedAt: string;
  source: 'online' | 'local';
  error?: string;
}

export interface WorldBossDamageEntry {
  userId: string;
  playerName: string;
  avatarHeroId: string;
  totalDamage: number;
  claimedKillReward: boolean;
  updatedAt: string;
  isCurrentPlayer?: boolean;
}

export interface WorldBossSnapshot {
  boss: WorldBossState;
  leaderboard: WorldBossDamageEntry[];
  playerEntry: WorldBossDamageEntry | null;
}

interface LocalWorldBossStore {
  boss: {
    id: string;
    bossName: string;
    currentHp: number;
    maxHp: number;
    respawnAt: string | null;
    updatedAt: string;
  };
  damageMap: Record<string, WorldBossDamageEntry>;
}

const LOCAL_WORLD_BOSS_KEY = 'anime_pixel_world_boss_sync_v2';

function readLocalWorldBossStore(): LocalWorldBossStore {
  const fallback: LocalWorldBossStore = {
    boss: {
      id: WORLD_BOSS_CONFIG.id,
      bossName: WORLD_BOSS_CONFIG.nameThai,
      currentHp: WORLD_BOSS_CONFIG.defaultMaxHp,
      maxHp: WORLD_BOSS_CONFIG.defaultMaxHp,
      respawnAt: null,
      updatedAt: new Date().toISOString(),
    },
    damageMap: {},
  };
  try {
    const raw = localStorage.getItem(LOCAL_WORLD_BOSS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalWorldBossStore>;
    const b = parsed.boss;
    const maxHp = Math.max(100000, Math.floor(Number(b?.maxHp) || WORLD_BOSS_CONFIG.defaultMaxHp));
    let currentHp = Math.max(0, Math.min(maxHp, Math.floor(Number(b?.currentHp ?? maxHp))));
    let respawnAt = typeof b?.respawnAt === 'string' && b.respawnAt ? b.respawnAt : null;
    let damageMap: Record<string, WorldBossDamageEntry> =
      parsed.damageMap && typeof parsed.damageMap === 'object' ? { ...parsed.damageMap } : {};

    // Auto-respawn once 12-hour timer expires
    if (currentHp <= 0 && respawnAt && Date.now() >= new Date(respawnAt).getTime()) {
      currentHp = maxHp;
      respawnAt = null;
      damageMap = {};
      const resetStore: LocalWorldBossStore = {
        boss: {
          id: WORLD_BOSS_CONFIG.id,
          bossName: WORLD_BOSS_CONFIG.nameThai,
          currentHp,
          maxHp,
          respawnAt: null,
          updatedAt: new Date().toISOString(),
        },
        damageMap,
      };
      localStorage.setItem(LOCAL_WORLD_BOSS_KEY, JSON.stringify(resetStore));
      return resetStore;
    }

    return {
      boss: {
        id: b?.id || WORLD_BOSS_CONFIG.id,
        bossName: WORLD_BOSS_CONFIG.nameThai,
        currentHp,
        maxHp,
        respawnAt,
        updatedAt: b?.updatedAt || new Date().toISOString(),
      },
      damageMap,
    };
  } catch {
    return fallback;
  }
}

function writeLocalWorldBossStore(store: LocalWorldBossStore) {
  try {
    localStorage.setItem(LOCAL_WORLD_BOSS_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

function buildSnapshotFromLocal(currentUserId?: string | null, error?: string): WorldBossSnapshot {
  const store = readLocalWorldBossStore();
  const entries = Object.values(store.damageMap)
    .filter((e) => e && e.totalDamage > 0)
    .map((e) => ({
      ...e,
      isCurrentPlayer: Boolean(currentUserId && e.userId === currentUserId),
    }))
    .sort((a, b) => b.totalDamage - a.totalDamage);
  const playerEntry =
    currentUserId && store.damageMap[currentUserId]
      ? { ...store.damageMap[currentUserId], isCurrentPlayer: true }
      : null;

  return {
    boss: {
      id: store.boss.id,
      bossName: WORLD_BOSS_CONFIG.nameThai,
      currentHp: store.boss.currentHp,
      maxHp: store.boss.maxHp,
      respawnAt: store.boss.respawnAt,
      cycleId: store.boss.respawnAt ?? 'active',
      updatedAt: store.boss.updatedAt,
      source: 'local',
      error,
    },
    leaderboard: entries.slice(0, 20),
    playerEntry,
  };
}

interface WorldBossRow {
  id?: string | number | null;
  boss_name?: string | null;
  current_hp?: number | string | null;
  max_hp?: number | string | null;
  respawn_at?: string | null;
  updated_at?: string | null;
}

interface WorldBossDamageRow {
  player_key?: string | null;
  user_id?: string | null;
  player_name?: string | null;
  avatar_hero_id?: string | null;
  total_damage?: number | string | null;
  claimed_kill_reward?: boolean | null;
  updated_at?: string | null;
}

function resolveDbRowKey(id: string | number | null | undefined): string | number {
  if (typeof id === 'number' && Number.isFinite(id)) return id;
  const s = String(id ?? '1').trim();
  if (/^\d+$/.test(s)) return Number(s);
  return s || '1';
}

function extractDamageRowKey(r: WorldBossDamageRow): string {
  const pk = typeof r.player_key === 'string' ? r.player_key.trim() : '';
  if (pk) return pk;
  const uid = typeof r.user_id === 'string' ? r.user_id.trim() : '';
  return uid;
}

function normalizeWorldBossName(rawName: string | null | undefined): string {
  const trimmed = typeof rawName === 'string' ? rawName.trim() : '';
  if (!trimmed || trimmed.includes('Obsidian Colossus') || trimmed.includes('ออบซิเดียน')) {
    return WORLD_BOSS_CONFIG.nameThai;
  }
  return trimmed;
}

async function fetchPrimaryWorldBossRow(): Promise<{ row: WorldBossRow | null; error?: string }> {
  if (!supabase) return { row: null, error: 'no client' };

  // Prefer id = 1 if it exists (standard single-row world_boss schema)
  const byId1 = await supabase
    .from('world_boss')
    .select('*')
    .eq('id', 1)
    .maybeSingle<WorldBossRow>();

  if (!byId1.error && byId1.data) {
    return { row: byId1.data };
  }

  // Fallback to first available row regardless of id type (text or int)
  const anyRow = await supabase
    .from('world_boss')
    .select('*')
    .limit(1)
    .maybeSingle<WorldBossRow>();

  if (anyRow.error) {
    return { row: null, error: anyRow.error.message };
  }
  return { row: anyRow.data ?? null };
}

async function fetchWorldBossDamageRows(
  currentUserId?: string | null
): Promise<{ leaderboard: WorldBossDamageEntry[]; playerEntry: WorldBossDamageEntry | null }> {
  const leaderboard: WorldBossDamageEntry[] = [];
  let playerEntry: WorldBossDamageEntry | null = null;
  if (!supabase) return { leaderboard, playerEntry };

  const { data: dmgRowsRaw, error: dmgErr } = await supabase
    .from('world_boss_damage')
    .select('*')
    .order('total_damage', { ascending: false })
    .limit(20);

  if (!dmgErr && Array.isArray(dmgRowsRaw)) {
    for (const r of dmgRowsRaw as WorldBossDamageRow[]) {
      const uid = extractDamageRowKey(r);
      if (!uid) continue;
      const dmg = Math.max(0, Math.floor(Number(r.total_damage) || 0));
      const entry: WorldBossDamageEntry = {
        userId: uid,
        playerName:
          typeof r.player_name === 'string' && r.player_name.trim() ? r.player_name.trim() : 'ผู้กล้า',
        avatarHeroId:
          typeof r.avatar_hero_id === 'string' && r.avatar_hero_id.trim()
            ? r.avatar_hero_id.trim()
            : 'GoldenWarrior',
        totalDamage: dmg,
        claimedKillReward: Boolean(r.claimed_kill_reward),
        updatedAt: r.updated_at ?? '',
        isCurrentPlayer: Boolean(currentUserId && uid === currentUserId),
      };
      if (dmg > 0) leaderboard.push(entry);
      if (currentUserId && uid === currentUserId) {
        playerEntry = entry;
      }
    }
  }

  // Fetch current player's own row if outside top 20 (try player_key first, fallback to user_id)
  if (currentUserId && !playerEntry) {
    let ownRow: WorldBossDamageRow | null = null;
    const byPlayerKey = await supabase
      .from('world_boss_damage')
      .select('*')
      .eq('player_key', currentUserId)
      .maybeSingle<WorldBossDamageRow>();
    if (!byPlayerKey.error && byPlayerKey.data) {
      ownRow = byPlayerKey.data;
    } else {
      const byUserId = await supabase
        .from('world_boss_damage')
        .select('*')
        .eq('user_id', currentUserId)
        .maybeSingle<WorldBossDamageRow>();
      if (!byUserId.error && byUserId.data) {
        ownRow = byUserId.data;
      }
    }

    if (ownRow) {
      playerEntry = {
        userId: currentUserId,
        playerName: ownRow.player_name?.trim() || 'ผู้กล้า',
        avatarHeroId: ownRow.avatar_hero_id?.trim() || 'GoldenWarrior',
        totalDamage: Math.max(0, Math.floor(Number(ownRow.total_damage) || 0)),
        claimedKillReward: Boolean(ownRow.claimed_kill_reward),
        updatedAt: ownRow.updated_at ?? '',
        isCurrentPlayer: true,
      };
    }
  }

  return { leaderboard, playerEntry };
}

function mergeLocalIntoOnlineSnapshot(
  snap: WorldBossSnapshot,
  currentUserId?: string | null
): WorldBossSnapshot {
  const local = readLocalWorldBossStore();
  // Keep online HP unless local recorded a lower HP within the same active cycle (e.g. RLS blocked write)
  const sameActiveCycle = !snap.boss.respawnAt && !local.boss.respawnAt;
  const mergedHp =
    sameActiveCycle && local.boss.currentHp < snap.boss.currentHp
      ? local.boss.currentHp
      : snap.boss.currentHp;
  const mergedRespawnAt =
    mergedHp <= 0
      ? snap.boss.respawnAt ??
        local.boss.respawnAt ??
        new Date(Date.now() + WORLD_BOSS_CONFIG.respawnDurationMs).toISOString()
      : snap.boss.respawnAt;

  const entryMap = new Map<string, WorldBossDamageEntry>();
  for (const e of snap.leaderboard) {
    entryMap.set(e.userId, e);
  }
  if (snap.playerEntry) {
    entryMap.set(snap.playerEntry.userId, snap.playerEntry);
  }
  for (const [uid, locEntry] of Object.entries(local.damageMap)) {
    if (!locEntry || locEntry.totalDamage <= 0) continue;
    const existing = entryMap.get(uid);
    if (!existing || locEntry.totalDamage > existing.totalDamage) {
      entryMap.set(uid, {
        ...locEntry,
        claimedKillReward: Boolean(existing?.claimedKillReward || locEntry.claimedKillReward),
        isCurrentPlayer: Boolean(currentUserId && uid === currentUserId),
      });
    }
  }

  const mergedLeaderboard = Array.from(entryMap.values())
    .filter((e) => e.totalDamage > 0)
    .map((e) => ({
      ...e,
      isCurrentPlayer: Boolean(currentUserId && e.userId === currentUserId),
    }))
    .sort((a, b) => b.totalDamage - a.totalDamage)
    .slice(0, 20);

  const mergedPlayerEntry =
    currentUserId && entryMap.has(currentUserId)
      ? { ...entryMap.get(currentUserId)!, isCurrentPlayer: true }
      : snap.playerEntry;

  return {
    boss: {
      ...snap.boss,
      currentHp: mergedHp,
      respawnAt: mergedRespawnAt,
      cycleId: mergedRespawnAt ?? 'active',
    },
    leaderboard: mergedLeaderboard,
    playerEntry: mergedPlayerEntry,
  };
}

export async function fetchWorldBossStateAndBoard(
  currentUserId?: string | null
): Promise<WorldBossSnapshot> {
  if (!supabase || !isSupabaseConfigured) {
    return buildSnapshotFromLocal(currentUserId);
  }

  try {
    const { row: bossRowRaw, error: bossErr } = await fetchPrimaryWorldBossRow();

    if (bossErr) {
      return buildSnapshotFromLocal(currentUserId, bossErr);
    }

    let bossRow = bossRowRaw;
    const nowIso = new Date().toISOString();

    if (!bossRow) {
      const seedPayload = {
        id: 1,
        boss_name: WORLD_BOSS_CONFIG.nameThai,
        current_hp: WORLD_BOSS_CONFIG.defaultMaxHp,
        max_hp: WORLD_BOSS_CONFIG.defaultMaxHp,
        respawn_at: null,
        updated_at: nowIso,
      };
      const { data: inserted, error: insertErr } = await supabase
        .from('world_boss')
        .upsert(seedPayload, { onConflict: 'id' })
        .select('*')
        .maybeSingle<WorldBossRow>();
      if (insertErr) {
        return buildSnapshotFromLocal(currentUserId, insertErr.message);
      }
      bossRow = inserted ?? seedPayload;
    }

    const rowKey = resolveDbRowKey(bossRow.id);
    const rowIdStr = String(rowKey);
    const maxHp = Math.max(100000, Math.floor(Number(bossRow.max_hp) || WORLD_BOSS_CONFIG.defaultMaxHp));
    let currentHp = Math.max(0, Math.min(maxHp, Math.floor(Number(bossRow.current_hp ?? maxHp))));
    let respawnAt = typeof bossRow.respawn_at === 'string' && bossRow.respawn_at ? bossRow.respawn_at : null;

    // Auto-respawn check: once 12-hour respawn_at expires, restore full HP & reset cycle board
    if (currentHp <= 0 && respawnAt && Date.now() >= new Date(respawnAt).getTime()) {
      currentHp = maxHp;
      respawnAt = null;
      await supabase
        .from('world_boss')
        .update({
          boss_name: WORLD_BOSS_CONFIG.nameThai,
          current_hp: maxHp,
          respawn_at: null,
          updated_at: nowIso,
        })
        .eq('id', rowKey);
      await supabase
        .from('world_boss_damage')
        .update({
          total_damage: 0,
          claimed_kill_reward: false,
          updated_at: nowIso,
        })
        .gte('total_damage', 0);

      writeLocalWorldBossStore({
        boss: {
          id: rowIdStr,
          bossName: WORLD_BOSS_CONFIG.nameThai,
          currentHp: maxHp,
          maxHp,
          respawnAt: null,
          updatedAt: nowIso,
        },
        damageMap: {},
      });
    }

    const { leaderboard, playerEntry } = await fetchWorldBossDamageRows(currentUserId);

    const onlineSnap: WorldBossSnapshot = {
      boss: {
        id: rowIdStr,
        bossName: normalizeWorldBossName(bossRow.boss_name),
        currentHp,
        maxHp,
        respawnAt,
        cycleId: respawnAt ?? 'active',
        updatedAt: bossRow.updated_at ?? nowIso,
        source: 'online',
      },
      leaderboard,
      playerEntry,
    };

    return mergeLocalIntoOnlineSnapshot(onlineSnap, currentUserId);
  } catch {
    return buildSnapshotFromLocal(currentUserId, 'ไม่สามารถเชื่อมต่อตาราง World Boss ได้ ใช้โหมดซิงก์สำรองชั่วคราว');
  }
}

async function upsertWorldBossDamageRow(params: {
  playerKey: string;
  playerName: string;
  avatarHeroId: string;
  totalDamage: number;
  claimedKillReward: boolean;
  nowIso: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'no client' };

  const attempts: Array<{ payload: Record<string, unknown>; conflict: string }> = [
    {
      payload: {
        player_key: params.playerKey,
        player_name: params.playerName,
        avatar_hero_id: params.avatarHeroId,
        total_damage: params.totalDamage,
        claimed_kill_reward: params.claimedKillReward,
        updated_at: params.nowIso,
      },
      conflict: 'player_key',
    },
    {
      payload: {
        player_key: params.playerKey,
        player_name: params.playerName,
        total_damage: params.totalDamage,
      },
      conflict: 'player_key',
    },
    {
      payload: {
        user_id: params.playerKey,
        player_name: params.playerName,
        avatar_hero_id: params.avatarHeroId,
        total_damage: params.totalDamage,
        claimed_kill_reward: params.claimedKillReward,
        updated_at: params.nowIso,
      },
      conflict: 'user_id',
    },
    {
      payload: {
        user_id: params.playerKey,
        player_name: params.playerName,
        total_damage: params.totalDamage,
      },
      conflict: 'user_id',
    },
  ];

  let lastErr = '';
  for (const attempt of attempts) {
    const { error } = await supabase
      .from('world_boss_damage')
      .upsert(attempt.payload, { onConflict: attempt.conflict });
    if (!error) {
      return { ok: true };
    }
    lastErr = error.message;
  }
  return { ok: false, error: lastErr };
}

export async function submitWorldBossDamage(params: {
  userId: string;
  playerName: string;
  avatarHeroId: string;
  damageDealt: number;
}): Promise<WorldBossSnapshot> {
  const safeDamage = Math.max(1, Math.round(params.damageDealt));
  const safeName = params.playerName.trim().slice(0, 24) || 'ผู้กล้า';
  const safeAvatar = params.avatarHeroId.trim() || 'GoldenWarrior';
  const nowIso = new Date().toISOString();

  const updateLocalMirror = (baseBoss?: {
    id: string;
    currentHp: number;
    maxHp: number;
    respawnAt: string | null;
  }, basePrevDmg?: number, basePrevClaimed?: boolean): WorldBossSnapshot => {
    const store = readLocalWorldBossStore();
    const curHp = baseBoss ? baseBoss.currentHp : store.boss.currentHp;
    const maxHp = baseBoss ? baseBoss.maxHp : store.boss.maxHp;
    const nextHp = curHp > 0 ? Math.max(0, curHp - safeDamage) : 0;
    const nextRespawnAt =
      nextHp === 0
        ? baseBoss?.respawnAt ??
          store.boss.respawnAt ??
          new Date(Date.now() + WORLD_BOSS_CONFIG.respawnDurationMs).toISOString()
        : baseBoss?.respawnAt ?? store.boss.respawnAt;

    store.boss = {
      id: baseBoss?.id ?? store.boss.id,
      bossName: WORLD_BOSS_CONFIG.nameThai,
      currentHp: nextHp,
      maxHp,
      respawnAt: nextRespawnAt,
      updatedAt: nowIso,
    };

    const prevLocal = store.damageMap[params.userId];
    const effectivePrev = Math.max(prevLocal?.totalDamage ?? 0, basePrevDmg ?? 0);
    store.damageMap[params.userId] = {
      userId: params.userId,
      playerName: safeName,
      avatarHeroId: safeAvatar,
      totalDamage: effectivePrev + safeDamage,
      claimedKillReward: Boolean(prevLocal?.claimedKillReward || basePrevClaimed),
      updatedAt: nowIso,
    };
    writeLocalWorldBossStore(store);
    return buildSnapshotFromLocal(params.userId);
  };

  if (!supabase || !isSupabaseConfigured) {
    return updateLocalMirror();
  }

  try {
    const currentSnap = await fetchWorldBossStateAndBoard(params.userId);
    if (currentSnap.boss.source === 'local') {
      return updateLocalMirror();
    }

    const rowKey = resolveDbRowKey(currentSnap.boss.id);
    const latestHp = currentSnap.boss.currentHp;
    const newHp = latestHp > 0 ? Math.max(0, latestHp - safeDamage) : 0;
    const nextRespawnAt =
      newHp === 0
        ? currentSnap.boss.respawnAt ??
          new Date(Date.now() + WORLD_BOSS_CONFIG.respawnDurationMs).toISOString()
        : currentSnap.boss.respawnAt;

    // 1. Update local mirror immediately so UI is guaranteed to reflect the deducted HP & cumulative score
    const prevDmg = currentSnap.playerEntry?.totalDamage ?? 0;
    const prevClaimed = currentSnap.playerEntry?.claimedKillReward ?? false;
    updateLocalMirror(
      {
        id: currentSnap.boss.id,
        currentHp: latestHp,
        maxHp: currentSnap.boss.maxHp,
        respawnAt: currentSnap.boss.respawnAt,
      },
      prevDmg,
      prevClaimed
    );

    // 2. Persist HP deduction to public.world_boss and check for errors explicitly
    if (latestHp > 0) {
      const { error: hpErr } = await supabase
        .from('world_boss')
        .update({
          current_hp: newHp,
          respawn_at: nextRespawnAt,
          updated_at: nowIso,
        })
        .eq('id', rowKey);

      if (hpErr) {
        // Retry without updated_at in case table schema omits updated_at
        const { error: retryErr } = await supabase
          .from('world_boss')
          .update({
            current_hp: newHp,
            respawn_at: nextRespawnAt,
          })
          .eq('id', rowKey);
        if (retryErr) {
          console.warn('[WorldBoss] Failed to update public.world_boss HP:', retryErr.message);
        }
      }
    }

    // 3. Upsert cumulative player damage into public.world_boss_damage (supports player_key & user_id)
    const upsertRes = await upsertWorldBossDamageRow({
      playerKey: params.userId,
      playerName: safeName,
      avatarHeroId: safeAvatar,
      totalDamage: prevDmg + safeDamage,
      claimedKillReward: prevClaimed,
      nowIso,
    });
    if (!upsertRes.ok && upsertRes.error) {
      console.warn('[WorldBoss] Failed to upsert public.world_boss_damage:', upsertRes.error);
    }

    // 4. Re-fetch latest state (merged with local guarantee so HP & leaderboard update immediately!)
    return await fetchWorldBossStateAndBoard(params.userId);
  } catch (err) {
    console.warn('[WorldBoss] submitWorldBossDamage error:', err);
    return updateLocalMirror();
  }
}

export async function markWorldBossRewardClaimed(userId: string): Promise<void> {
  const nowIso = new Date().toISOString();
  const store = readLocalWorldBossStore();
  if (store.damageMap[userId]) {
    store.damageMap[userId].claimedKillReward = true;
    store.damageMap[userId].updatedAt = nowIso;
    writeLocalWorldBossStore(store);
  }

  if (!supabase || !isSupabaseConfigured) return;
  try {
    const byPlayerKey = await supabase
      .from('world_boss_damage')
      .update({
        claimed_kill_reward: true,
        updated_at: nowIso,
      })
      .eq('player_key', userId);
    if (byPlayerKey.error) {
      await supabase
        .from('world_boss_damage')
        .update({
          claimed_kill_reward: true,
          updated_at: nowIso,
        })
        .eq('user_id', userId);
    }
  } catch {
    // Local flag already protects against double claims
  }
}

export function subscribeWorldBossRealtime(onChange: () => void): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};
  try {
    const channel = supabase
      .channel('world-boss-global-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'world_boss' },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'world_boss_damage' },
        () => onChange()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}


