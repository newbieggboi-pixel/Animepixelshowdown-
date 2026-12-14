// =========================================================
// supabase-save.js
// ระบบ Google OAuth (Gmail) + loadPlayerSave() + savePlayerSave(gameState)
// =========================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  getOAuthRedirectUrl,
  isInAppBrowser,
} from './supabase-config.js';

export const DEFAULT_GAME_STATE = Object.freeze({
  wave: 1,
  gold: 0,
  gems: 0,
  heroes: [],
  inventory: [],
});

const LOCAL_GUEST_KEY = 'rpg_mobile_guest_save_v1';

// สร้าง Supabase Client พร้อม PKCE Flow ที่เสถียรบน Safari มือถือ, Chrome และ GitHub Pages
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

let isSaving = false;
let pendingSaveState = null;

function normalizeGameState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    wave: Math.max(1, Math.floor(Number(src.wave) || 1)),
    gold: Math.max(0, Math.floor(Number(src.gold) || 0)),
    gems: Math.max(0, Math.floor(Number(src.gems) || 0)),
    heroes: Array.isArray(src.heroes) ? src.heroes : [],
    inventory: Array.isArray(src.inventory) ? src.inventory : [],
    updated_at: src.updated_at || null,
  };
}

export function loadGuestState() {
  try {
    const raw = localStorage.getItem(LOCAL_GUEST_KEY);
    if (!raw) return normalizeGameState(DEFAULT_GAME_STATE);
    return normalizeGameState(JSON.parse(raw));
  } catch {
    return normalizeGameState(DEFAULT_GAME_STATE);
  }
}

export function saveGuestState(gameState) {
  const normalized = normalizeGameState(gameState);
  try {
    localStorage.setItem(LOCAL_GUEST_KEY, JSON.stringify(normalized));
  } catch {
    // ละเว้นกรณี Private Mode บล็อก localStorage
  }
  return normalized;
}

/**
 * เข้าสู่ระบบด้วย Gmail ผ่าน Supabase Google OAuth
 */
export async function signInWithGmail() {
  if (isInAppBrowser()) {
    return {
      ok: false,
      error: 'กรุณาเปิดลิงก์เกมใน Chrome หรือ Safari ก่อนเข้าสู่ระบบด้วย Gmail',
    };
  }

  const redirectTo = getOAuthRedirectUrl();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * ออกจากระบบ
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * ดึงข้อมูลผู้ใช้ปัจจุบัน (คืนค่า null หากยังไม่ล็อกอิน)
 */
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * ล้าง query ?code=... หรือ #access_token=... ออกจากแถบ URL หลังกลับจาก OAuth
 */
export function cleanOAuthCallbackUrl() {
  const url = new URL(window.location.href);
  if (url.searchParams.has('code') || url.hash.includes('access_token')) {
    window.history.replaceState({}, document.title, getOAuthRedirectUrl());
  }
}

/**
 * loadPlayerSave()
 * ดึงข้อมูลเซฟจากตาราง player_saves ของผู้ใช้ที่ล็อกอินอยู่
 * หากยังไม่มีแถวในฐานข้อมูล จะสร้างแถวข้อมูลเริ่มต้นให้อัตโนมัติ
 */
export async function loadPlayerSave() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: true,
      isGuest: true,
      user: null,
      data: loadGuestState(),
    };
  }

  const { data, error } = await supabase
    .from('player_saves')
    .select('user_id, email, wave, gold, gems, heroes, inventory, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, isGuest: false, user, error: error.message, data: null };
  }

  // หากยังไม่มีข้อมูลเซฟ ให้สร้างข้อมูลเริ่มต้นอัตโนมัติ
  if (!data) {
    const initialRow = {
      user_id: user.id,
      email: user.email || '',
      wave: DEFAULT_GAME_STATE.wave,
      gold: DEFAULT_GAME_STATE.gold,
      gems: DEFAULT_GAME_STATE.gems,
      heroes: DEFAULT_GAME_STATE.heroes,
      inventory: DEFAULT_GAME_STATE.inventory,
    };

    const { data: created, error: insertError } = await supabase
      .from('player_saves')
      .upsert(initialRow, { onConflict: 'user_id' })
      .select('user_id, email, wave, gold, gems, heroes, inventory, updated_at')
      .single();

    if (insertError) {
      return { ok: false, isGuest: false, user, error: insertError.message, data: null };
    }

    return {
      ok: true,
      isGuest: false,
      created: true,
      user,
      data: normalizeGameState(created),
    };
  }

  return {
    ok: true,
    isGuest: false,
    created: false,
    user,
    data: normalizeGameState(data),
  };
}

/**
 * savePlayerSave(gameState)
 * บันทึก wave, gold, gems, heroes, inventory แบบ upsert ลง player_saves
 * มีระบบกันการยิงซ้อน (queue ล่าสุด) เพื่อรองรับการกดรัวบนมือถือ
 */
export async function savePlayerSave(gameState) {
  const normalized = normalizeGameState(gameState);
  const user = await getCurrentUser();

  // หากยังไม่ล็อกอิน เก็บลงเครื่องชั่วคราวและแจ้งเตือนให้ล็อกอิน Gmail
  if (!user) {
    saveGuestState(normalized);
    return {
      ok: false,
      isGuest: true,
      message: 'บันทึกชั่วคราวในเครื่องแล้ว — กรุณาเข้าสู่ระบบด้วย Gmail เพื่อเซฟข้อมูลถาวร',
      data: normalized,
    };
  }

  if (isSaving) {
    pendingSaveState = normalized;
    return { ok: true, queued: true, isGuest: false, data: normalized };
  }

  isSaving = true;
  try {
    let stateToSave = normalized;
    let lastSaved = null;

    while (stateToSave) {
      pendingSaveState = null;

      const payload = {
        user_id: user.id,
        email: user.email || '',
        wave: stateToSave.wave,
        gold: stateToSave.gold,
        gems: stateToSave.gems,
        heroes: stateToSave.heroes,
        inventory: stateToSave.inventory,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('player_saves')
        .upsert(payload, { onConflict: 'user_id' })
        .select('user_id, email, wave, gold, gems, heroes, inventory, updated_at')
        .single();

      if (error) {
        return { ok: false, isGuest: false, error: error.message, data: stateToSave };
      }

      lastSaved = normalizeGameState(data);
      stateToSave = pendingSaveState;
    }

    return {
      ok: true,
      isGuest: false,
      message: 'เซฟข้อมูลขึ้นคลาวด์สำเร็จ',
      data: lastSaved,
    };
  } finally {
    isSaving = false;
  }
}
