// =========================================================
// supabase-config.js
// แยกค่าตั้งค่า Supabase และตัวช่วย Redirect URL สำหรับ GitHub Pages / มือถือ
// =========================================================

export const SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

/**
 * คืนค่า URL หน้าปัจจุบันแบบไม่มี query (?code=...) และ hash (#...)
 * รองรับทั้ง GitHub Pages (เช่น https://user.github.io/repo-name/)
 * และ localhost โดยไม่หลุดออกจาก subpath ของโปรเจกต์
 */
export function getOAuthRedirectUrl() {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return url.toString();
}

/**
 * ตรวจจับ In-App Browser (LINE / Facebook / Instagram)
 * ซึ่ง Google OAuth มักบล็อกเพื่อความปลอดภัย
 */
export function isInAppBrowser() {
  const ua = navigator.userAgent || '';
  return /\b(Line|FBAN|FBAV|Instagram|MicroMessenger)\b/i.test(ua);
}
