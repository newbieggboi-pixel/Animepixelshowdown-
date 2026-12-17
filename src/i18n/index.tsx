import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ElementType, HeroDefinition, HeroRole } from '../game/data';
import type {
  BannerData,
  DifficultyTier,
  EquipmentSetId,
  EquipmentSlot,
  PassiveDefinition,
  RpgClass,
  RpgElement,
  RpgRole,
  SkillDefinition,
  StatusEffectType,
} from '../game/rpg/types';

export type LanguageCode = 'th' | 'en';

export const LANGUAGE_STORAGE_KEY = 'pixel_showdown_lang';

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  th: {
    // App & Nav
    'app.title': 'PIXEL SHOWDOWN',
    'app.studio.play': 'เล่นเกม',
    'app.studio.sprites': 'สไปรต์',
    'app.studio.roblox': 'Roblox',
    'app.language.label': 'ภาษา',
    'app.language.th': 'ไทย',
    'app.language.en': 'EN',

    // Title & Loading Screen
    'title.subtitle': 'ANIME PIXEL TURN-BASED RPG',
    'title.loading.boot': 'กำลังเตรียมระบบเกม...',
    'title.loading.auth': 'กำลังตรวจสอบเซสชันบัญชี...',
    'title.loading.assets': 'กำลังโหลดทรัพยากรสนามรบ...',
    'title.loading.cloud': 'กำลังซิงค์ข้อมูลเซฟจากคลาวด์...',
    'title.loading.ready': 'พร้อมออกผจญภัย!',
    'title.tapToStart': 'แตะหน้าจอเพื่อเข้าสู่เกม',
    'title.tapHint': 'แตะที่ใดก็ได้เพื่อเริ่มการผจญภัย',
    'title.playerTag': 'ผู้บัญชาการ',
    'title.switchAccount': 'สลับบัญชี',
    'title.signOut': 'ออกจากระบบ',
    'title.cloudSynced': 'เชื่อมต่อเซฟคลาวด์แล้ว',
    'title.auth.welcome': 'เข้าสู่ระบบเพื่อซิงค์ข้อมูลคลาวด์',
    'title.auth.signIn': 'เข้าสู่ระบบ',
    'title.auth.signUp': 'สมัครสมาชิก',
    'title.auth.email': 'อีเมล',
    'title.auth.password': 'รหัสผ่าน',
    'title.auth.passwordPlaceholder': 'อย่างน้อย 6 ตัวอักษร',
    'title.auth.submitSignIn': 'เข้าสู่ระบบและเล่นเกม',
    'title.auth.submitSignUp': 'สร้างบัญชีใหม่',
    'title.auth.loading': 'กำลังดำเนินการ...',
    'title.auth.noAccount': 'ยังไม่มีบัญชี? สมัครสมาชิก',
    'title.auth.hasAccount': 'มีบัญชีแล้ว? เข้าสู่ระบบ',
    'title.auth.cloudOnlyNote': 'ข้อมูลการเล่นทั้งหมดถูกบันทึกแบบ Cloud-Only บน Supabase อย่างปลอดภัย',

    // Battle HUD & Controls
    'battle.turns': 'Turn(s)',
    'battle.skills': 'Skills',
    'battle.manual': 'MANUAL',
    'battle.auto': 'AUTO',
    'battle.locked36': 'ปลดล็อกเมื่อผ่านด่านสตอรี่ 3-6',
    'battle.unlocked36': 'ปลดล็อกโหมด AUTO และความเร็ว 2x ถาวรแล้ว!',
    'battle.info': 'ข้อมูล',
    'battle.battleInfoTitle': 'ข้อมูลต่อสู้',
    'battle.settings': 'ตั้งค่า',
    'battle.settingsTitle': 'ตั้งค่าการต่อสู้',
    'battle.sound': 'เสียงเกม',
    'battle.cutin': 'คัตอิน',
    'battle.nextStage': 'ด่านถัดไป',
    'battle.repeatStage': 'เล่นซ้ำ',
    'battle.afkMode': 'AFK',
    'battle.oledMode': 'โหมดจอดำ OLED',
    'battle.formation': 'จัดทัพ',
    'battle.yourTurn': 'เทิร์นของคุณ',
    'battle.wave': 'เวฟ',
    'battle.stage': 'ด่าน',
    'battle.boss': 'บอส',
    'battle.victory': 'ชัยชนะ!',
    'battle.defeat': 'พ่ายแพ้',
    'battle.next': 'ด่านถัดไป',
    'battle.retry': 'สู้ใหม่อีกครั้ง',
    'battle.returnCamp': 'กลับฐาน',
    'battle.claim': 'รับรางวัล',
    'battle.close': 'ปิด',
    'battle.confirm': 'ยืนยัน',
    'battle.cancel': 'ยกเลิก',

    // Left Utility Drawer & Menus
    'menu.tools': 'เมนู',
    'menu.heroes': 'ฮีโร่',
    'menu.summon': 'อัญเชิญ',
    'menu.expedition': 'โหมดเล่น',
    'menu.shop': 'ร้านค้า',
    'menu.inventory': 'กระเป๋า & อุปกรณ์',
    'menu.missions': 'ภารกิจ',
    'menu.afk': 'ฟาร์ม AFK',
    'menu.arena': 'อารีน่า & บอสโลก',
    'menu.codes': 'โค้ดรางวัล',
    'menu.updates': 'อัปเดต',
    'menu.account': 'บัญชีคลาวด์',
    'menu.collection': 'สมุดภาพ',
    'menu.leaderboard': 'อันดับ',

    // Hero Detail & Equipment
    'hero.levelUp': 'อัปเลเวล',
    'hero.limitBreak': 'ปลดขีดจำกัด',
    'hero.starUp': 'อัปดาว',
    'hero.skills': 'สกิล 5 ช่อง',
    'hero.equipment': 'อุปกรณ์ 6 ช่อง',
    'hero.stats': 'ค่าพลัง',
    'hero.lore': 'ประวัติตัวละคร',
    'hero.basic': 'โจมตีปกติ',
    'hero.active1': 'สกิล 1',
    'hero.active2': 'สกิล 2',
    'hero.ultimate': 'อัลติเมต',
    'hero.passive': 'พาสซีฟ',
    'hero.equip': 'สวมใส่',
    'hero.unequip': 'ถอดออก',
    'hero.enhance': 'ตีบวก',
    'hero.autoEquip': 'สวมใส่อัตโนมัติ',
    'hero.deploy': 'ลงทีม',
    'hero.inSquad': 'อยู่ในทีม',

    // Gacha
    'gacha.title': 'วิหารอัญเชิญฮีโร่',
    'gacha.standard': 'ตู้ถาวร',
    'gacha.rateup': 'ตู้เรทอัป',
    'gacha.limited': 'ตู้พิเศษ / ลิมิเต็ด',
    'gacha.pull1': 'สุ่ม 1 ครั้ง',
    'gacha.pull10': 'สุ่ม 10 ครั้ง',
    'gacha.pity': 'การันตี',
    'gacha.mileage': 'ไมล์สะสม',
    'gacha.mileageShop': 'ร้านแลกไมล์',
    'gacha.history': 'ประวัติการสุ่ม',
    'gacha.rates': 'อัตราการออก',
    'gacha.preview': 'ดูสกิลฮีโร่',

    // PvE Modes
    'mode.adventure': 'ผจญภัยเนื้อเรื่อง',
    'mode.bossRaid': 'เรดบอส',
    'mode.elementDungeon': 'ดันเจี้ยนธาตุ',
    'mode.tower': 'หอคอยไร้ที่สิ้นสุด',
    'mode.worldBoss': 'บอสโลก',
    'mode.arena': 'อารีน่า PvP',
  },
  en: {
    // App & Nav
    'app.title': 'PIXEL SHOWDOWN',
    'app.studio.play': 'Play',
    'app.studio.sprites': 'Sprites',
    'app.studio.roblox': 'Roblox',
    'app.language.label': 'Language',
    'app.language.th': 'ไทย',
    'app.language.en': 'EN',

    // Title & Loading Screen
    'title.subtitle': 'ANIME PIXEL TURN-BASED RPG',
    'title.loading.boot': 'Initializing game systems...',
    'title.loading.auth': 'Checking cloud account session...',
    'title.loading.assets': 'Preloading battlefield assets...',
    'title.loading.cloud': 'Syncing cloud save profile...',
    'title.loading.ready': 'Ready for battle!',
    'title.tapToStart': 'TAP TO START',
    'title.tapHint': 'Tap anywhere to begin your adventure',
    'title.playerTag': 'Commander',
    'title.switchAccount': 'Switch Account',
    'title.signOut': 'Sign Out',
    'title.cloudSynced': 'Cloud Save Connected',
    'title.auth.welcome': 'Sign in to sync your cloud progress',
    'title.auth.signIn': 'Sign In',
    'title.auth.signUp': 'Sign Up',
    'title.auth.email': 'Email',
    'title.auth.password': 'Password',
    'title.auth.passwordPlaceholder': 'At least 6 characters',
    'title.auth.submitSignIn': 'Sign In & Play',
    'title.auth.submitSignUp': 'Create Account',
    'title.auth.loading': 'Please wait...',
    'title.auth.noAccount': "Don't have an account? Sign Up",
    'title.auth.hasAccount': 'Already have an account? Sign In',
    'title.auth.cloudOnlyNote': 'All game progress is securely persisted via Supabase Cloud Save.',

    // Battle HUD & Controls
    'battle.turns': 'Turn(s)',
    'battle.skills': 'Skills',
    'battle.manual': 'MANUAL',
    'battle.auto': 'AUTO',
    'battle.locked36': 'Unlocks after clearing Story Stage 3-6',
    'battle.unlocked36': 'AUTO Skill & 2x Speed permanently unlocked!',
    'battle.info': 'Info',
    'battle.battleInfoTitle': 'Battle Info',
    'battle.settings': 'Settings',
    'battle.settingsTitle': 'Battle Settings',
    'battle.sound': 'Audio',
    'battle.cutin': 'Cut-In',
    'battle.nextStage': 'Auto Next',
    'battle.repeatStage': 'Repeat',
    'battle.afkMode': 'AFK',
    'battle.oledMode': 'OLED Saver',
    'battle.formation': 'Formation',
    'battle.yourTurn': 'YOUR TURN',
    'battle.wave': 'Wave',
    'battle.stage': 'Stage',
    'battle.boss': 'BOSS',
    'battle.victory': 'VICTORY!',
    'battle.defeat': 'DEFEAT',
    'battle.next': 'Next Stage',
    'battle.retry': 'Retry Battle',
    'battle.returnCamp': 'Back',
    'battle.claim': 'Claim',
    'battle.close': 'Close',
    'battle.confirm': 'Confirm',
    'battle.cancel': 'Cancel',

    // Left Utility Drawer & Menus
    'menu.tools': 'Menu',
    'menu.heroes': 'Heroes',
    'menu.summon': 'Summon',
    'menu.expedition': 'Modes',
    'menu.shop': 'Shop',
    'menu.inventory': 'Inventory & Gear',
    'menu.missions': 'Missions',
    'menu.afk': 'AFK Rewards',
    'menu.arena': 'Arena & World Boss',
    'menu.codes': 'Redeem Code',
    'menu.updates': 'Patch Notes',
    'menu.account': 'Cloud Account',
    'menu.collection': 'Codex',
    'menu.leaderboard': 'Rankings',

    // Hero Detail & Equipment
    'hero.levelUp': 'Level Up',
    'hero.limitBreak': 'Limit Break',
    'hero.starUp': 'Star Up',
    'hero.skills': '5-Slot Skills',
    'hero.equipment': '6-Slot Gear',
    'hero.stats': 'Stats',
    'hero.lore': 'Character Lore',
    'hero.basic': 'Basic Attack',
    'hero.active1': 'Skill 1',
    'hero.active2': 'Skill 2',
    'hero.ultimate': 'Ultimate',
    'hero.passive': 'Passive',
    'hero.equip': 'Equip',
    'hero.unequip': 'Unequip',
    'hero.enhance': 'Enhance',
    'hero.autoEquip': 'Auto Equip',
    'hero.deploy': 'Deploy',
    'hero.inSquad': 'In Squad',

    // Gacha
    'gacha.title': 'Hero Summon',
    'gacha.standard': 'Standard',
    'gacha.rateup': 'Rate-Up',
    'gacha.limited': 'Special / Limited',
    'gacha.pull1': 'Summon x1',
    'gacha.pull10': 'Summon x10',
    'gacha.pity': 'Pity',
    'gacha.mileage': 'Mileage',
    'gacha.mileageShop': 'Mileage Shop',
    'gacha.history': 'History',
    'gacha.rates': 'Drop Rates',
    'gacha.preview': 'Hero Preview',

    // PvE Modes
    'mode.adventure': 'Story Adventure',
    'mode.bossRaid': 'Boss Raid',
    'mode.elementDungeon': 'Element Dungeon',
    'mode.tower': 'Infinite Tower',
    'mode.worldBoss': 'World Boss',
    'mode.arena': 'PvP Arena',
  },
};

export type TranslationKey = keyof typeof TRANSLATIONS.th;

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (next: LanguageCode) => void;
  toggleLang: () => void;
  t: (key: TranslationKey | string, vars?: Record<string, string | number>) => string;
  L: <T = string>(th: T, en: T) => T;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'th',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => TRANSLATIONS.th[key] ?? key,
  L: (th) => th,
});

function readInitialLanguage(): LanguageCode {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'th') return saved;
    }
  } catch {
    // ignore storage restrictions
  }
  return 'th';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(readInitialLanguage);

  const setLang = useCallback((next: LanguageCode) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'th' ? 'en' : 'th');
  }, [lang, setLang]);

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey | string, vars?: Record<string, string | number>) => {
      let text = TRANSLATIONS[lang][key] ?? TRANSLATIONS.th[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return text;
    },
    [lang]
  );

  const L = useCallback(<T = string,>(th: T, en: T): T => (lang === 'en' ? en : th), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, toggleLang, t, L }),
    [lang, setLang, toggleLang, t, L]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

/** Sleek, accessible bilingual toggle ("ไทย | EN") for Title Screen, Settings, and Headers */
export function LanguageToggleButton({
  size = 'md',
  className = '',
  onChange,
}: {
  size?: 'sm' | 'md';
  className?: string;
  onChange?: (next: LanguageCode) => void;
}) {
  const { lang, setLang } = useLanguage();

  const handleSelect = (next: LanguageCode, e: React.MouseEvent) => {
    e.stopPropagation();
    setLang(next);
    onChange?.(next);
  };

  const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]';

  return (
    <div
      role="group"
      aria-label="Language Selector"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center rounded-full border border-white/20 bg-slate-950/75 p-0.5 shadow-lg backdrop-blur-md ${className}`}
    >
      <button
        type="button"
        onClick={(e) => handleSelect('th', e)}
        className={`rounded-full font-black whitespace-nowrap transition ${pad} ${
          lang === 'th'
            ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-sm'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        ไทย
      </button>
      <button
        type="button"
        onClick={(e) => handleSelect('en', e)}
        className={`rounded-full font-black whitespace-nowrap transition ${pad} ${
          lang === 'en'
            ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 shadow-sm'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        EN
      </button>
    </div>
  );
}

// ==================== BILINGUAL GAME DATA LOCALIZERS ====================

function splitCamelId(id: string): string {
  if (!id) return '';
  if (id === 'kaelth') return 'Kaelth';
  if (id === 'lunaria') return 'Lunaria';
  if (id === 'GokuUI') return 'Goku (UI)';
  if (id === 'GokuGod') return 'Goku (God)';
  if (id === 'GoldenWarrior') return 'Goku (SSR)';
  if (id === 'LelouchViBritannia') return 'Lelouch vi Britannia';
  return id
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim();
}

export function getHeroDisplayName(hero: Pick<HeroDefinition, 'id' | 'nameThai' | 'nameEn'> | null | undefined, lang: LanguageCode): string {
  if (!hero) return '';
  if (lang === 'th') return hero.nameThai;
  if (hero.nameEn) return hero.nameEn;
  const paren = /\(([A-Za-z0-9\s.'-]+)\)/.exec(hero.nameThai);
  if (paren && paren[1]) return paren[1].trim();
  return splitCamelId(hero.id);
}

export function getHeroTitle(hero: Pick<HeroDefinition, 'titleThai' | 'titleEn' | 'element' | 'role'> | null | undefined, lang: LanguageCode): string {
  if (!hero) return '';
  if (lang === 'th') return hero.titleThai;
  if (hero.titleEn) return hero.titleEn;
  return `${getElementLabel(hero.element, 'en')} ${getRoleLabel(hero.role, 'en')}`;
}

export function getHeroLore(hero: Pick<HeroDefinition, 'loreThai' | 'loreEn'> | null | undefined, lang: LanguageCode): string | null {
  if (!hero) return null;
  if (lang === 'en') return hero.loreEn ?? hero.loreThai ?? null;
  return hero.loreThai ?? hero.loreEn ?? null;
}

export function getElementLabel(el: ElementType | RpgElement, lang: LanguageCode): string {
  if (lang === 'en') return el;
  const map: Record<string, string> = {
    Fire: 'ไฟ',
    Water: 'น้ำ',
    Wind: 'ลม',
    Lightning: 'สายฟ้า',
    Light: 'แสง',
    Dark: 'มืด',
  };
  return map[el] ?? el;
}

export function getRoleLabel(role: HeroRole | RpgRole | RpgClass, lang: LanguageCode): string {
  const th: Record<string, string> = {
    fighter: 'ไฟท์เตอร์',
    tank: 'แทงค์',
    assassin: 'แอสซาซิน',
    marksman: 'นักแม่นปืน',
    caster: 'จอมเวท',
    support: 'ซัพพอร์ต',
    'Main DPS': 'ดาเมจหลัก',
    'Sub DPS': 'ดาเมจรอง',
    Tank: 'แทงค์',
    Healer: 'ฮีลเลอร์',
    Support: 'สนับสนุน',
    Debuffer: 'ดีบัฟ',
    Warrior: 'ไฟท์เตอร์',
    Assassin: 'นักฆ่า',
    Mage: 'จอมเวท',
    Ranger: 'นักธนู',
    Defender: 'ผู้พิทักษ์',
  };
  const en: Record<string, string> = {
    fighter: 'Fighter',
    tank: 'Tank',
    assassin: 'Assassin',
    marksman: 'Marksman',
    caster: 'Mage',
    support: 'Support',
    'Main DPS': 'Main DPS',
    'Sub DPS': 'Sub DPS',
    Tank: 'Tank',
    Healer: 'Healer',
    Support: 'Support',
    Debuffer: 'Debuffer',
    Warrior: 'Fighter',
    Assassin: 'Assassin',
    Mage: 'Mage',
    Ranger: 'Ranger',
    Defender: 'Defender',
  };
  return (lang === 'en' ? en[role] : th[role]) ?? role;
}

export function getStatusLabel(type: StatusEffectType, lang: LanguageCode): string {
  const th: Record<StatusEffectType, string> = {
    ATK_UP: 'โจมตีเพิ่ม',
    DEF_UP: 'ป้องกันเพิ่ม',
    SPD_UP: 'ความเร็วเพิ่ม',
    CRIT_UP: 'คริติคอลเพิ่ม',
    SHIELD: 'โล่ป้องกัน',
    BURN: 'เผาไหม้',
    SHOCK: 'ช็อตไฟฟ้า',
    DEF_DOWN: 'ลดเกราะ',
    ATK_DOWN: 'ลดพลังโจมตี',
    STUN: 'สตัน',
    DARK_VULNERABILITY: 'จุดอ่อนความมืด',
    CORRUPTION: 'กัดกร่อน',
  };
  const en: Record<StatusEffectType, string> = {
    ATK_UP: 'ATK UP',
    DEF_UP: 'DEF UP',
    SPD_UP: 'SPD UP',
    CRIT_UP: 'CRIT UP',
    SHIELD: 'SHIELD',
    BURN: 'BURN',
    SHOCK: 'SHOCK',
    DEF_DOWN: 'DEF DOWN',
    ATK_DOWN: 'ATK DOWN',
    STUN: 'STUN',
    DARK_VULNERABILITY: 'DARK VULN',
    CORRUPTION: 'CORRUPTION',
  };
  return lang === 'en' ? en[type] : th[type];
}

export function getSkillDisplayName(skill: Pick<SkillDefinition, 'name' | 'nameThai'>, lang: LanguageCode): string {
  return lang === 'en' ? skill.name : skill.nameThai;
}

export function getSkillDisplayDesc(skill: SkillDefinition, lang: LanguageCode): string {
  if (lang === 'th') return skill.descriptionThai;
  if (skill.descriptionEn) return skill.descriptionEn;
  const pct = Math.round(skill.multiplier * 100);
  const targetText =
    skill.targetType === 'ALL_ENEMIES'
      ? 'all enemies'
      : skill.targetType === 'SINGLE_ENEMY'
        ? 'a single enemy'
        : skill.targetType === 'ALL_ALLIES'
          ? 'all allies'
          : skill.targetType === 'SINGLE_ALLY'
            ? 'an ally'
            : 'self';
  const parts: string[] = [];
  if (skill.healRatio && skill.healRatio > 0) {
    parts.push(`Heals ${targetText} (${Math.round(skill.healRatio * 100)}% ${skill.scalingStat})`);
  }
  if (skill.multiplier > 0 && (skill.targetType === 'SINGLE_ENEMY' || skill.targetType === 'ALL_ENEMIES')) {
    parts.push(`Deals ${pct}% ${skill.scalingStat} damage to ${targetText}`);
  }
  if (skill.defIgnore && skill.defIgnore > 0) {
    parts.push(`ignores ${Math.round(skill.defIgnore * 100)}% DEF`);
  }
  if (skill.statusEffects.length > 0) {
    const fx = skill.statusEffects
      .map((s) => {
        const who = s.applyTo === 'SELF' ? 'self' : s.applyTo === 'ALL_ALLIES' ? 'all allies' : 'target';
        return `${getStatusLabel(s.type, 'en')} (${s.duration}T) to ${who}`;
      })
      .join(', ');
    parts.push(`applies ${fx}`);
  }
  if (skill.energyGain && skill.energyGain > 0) {
    parts.push(`+${skill.energyGain} Energy`);
  }
  if (skill.synergyCondition?.bonusDamagePct) {
    const condText = skill.synergyCondition.anyDebuff
      ? 'any active debuff'
      : getStatusLabel(skill.synergyCondition.requiredStatus, 'en');
    parts.push(
      `+${Math.round(skill.synergyCondition.bonusDamagePct * 100)}% bonus damage when ${
        skill.synergyCondition.subject === 'TARGET' ? 'target' : 'caster'
      } has ${condText}`
    );
  }
  return parts.join(' · ') + '.';
}

export function getPassiveDisplayName(passive: Pick<PassiveDefinition, 'name' | 'nameThai'>, lang: LanguageCode): string {
  return lang === 'en' ? passive.name : passive.nameThai;
}

export function getPassiveDisplayDesc(passive: PassiveDefinition, lang: LanguageCode): string {
  if (lang === 'th') return passive.descriptionThai;
  if (passive.descriptionEn) return passive.descriptionEn;
  const triggerText: Record<PassiveDefinition['trigger'], string> = {
    onBattleStart: 'At battle start',
    onTurnStart: 'At turn start',
    onAttack: 'When attacking',
    onDamaged: 'When taking damage',
    onStatusApplied: 'When applying a status effect',
  };
  const parts: string[] = [triggerText[passive.trigger]];
  if (passive.statusEffects?.length) {
    parts.push(
      'grants ' +
        passive.statusEffects.map((s) => `${getStatusLabel(s.type, 'en')} (${s.duration}T)`).join(', ')
    );
  }
  if (passive.energyBonus) parts.push(`+${passive.energyBonus} Energy`);
  if (passive.healPct) parts.push(`heals ${Math.round(passive.healPct * 100)}% Max HP`);
  if (passive.cleanseDebuffCount) parts.push(`cleanses ${passive.cleanseDebuffCount} debuff(s)`);
  if (passive.synergyCondition?.bonusDamagePct) {
    parts.push(
      `+${Math.round(passive.synergyCondition.bonusDamagePct * 100)}% damage vs ${getStatusLabel(
        passive.synergyCondition.requiredStatus,
        'en'
      )}`
    );
  }
  return parts.join(' · ') + '.';
}

export function getEquipmentSlotLabel(slot: EquipmentSlot, lang: LanguageCode): string {
  const th: Record<EquipmentSlot, string> = {
    Weapon: 'อาวุธ',
    Armor: 'ชุดเกราะ',
    Helmet: 'หมวก',
    Boots: 'รองเท้า',
    Accessory1: 'แหวน',
    Accessory2: 'สร้อยคอ',
  };
  const en: Record<EquipmentSlot, string> = {
    Weapon: 'Weapon',
    Armor: 'Armor',
    Helmet: 'Helmet',
    Boots: 'Boots',
    Accessory1: 'Ring',
    Accessory2: 'Amulet',
  };
  return lang === 'en' ? en[slot] : th[slot];
}

export function getEquipmentSetLabel(setId: EquipmentSetId, lang: LanguageCode): string {
  const th: Record<EquipmentSetId, string> = {
    StormSet: 'เซ็ตพายุอัสนี',
    SwiftSet: 'เซ็ตสายลมว่องไว',
    VanguardSet: 'เซ็ตปราการเหล็ก',
    FurySet: 'เซ็ตคลั่งสังหาร',
  };
  const en: Record<EquipmentSetId, string> = {
    StormSet: 'Storm Set',
    SwiftSet: 'Swift Set',
    VanguardSet: 'Vanguard Set',
    FurySet: 'Fury Set',
  };
  return lang === 'en' ? en[setId] : th[setId];
}

export function getDifficultyLabel(diff: DifficultyTier, lang: LanguageCode): string {
  if (lang === 'en') return diff;
  return diff === 'Normal' ? 'ปกติ' : diff === 'Hard' ? 'ยาก' : 'ฝันร้าย';
}

export function getBannerDisplayTitle(banner: BannerData, lang: LanguageCode): string {
  return lang === 'en' ? banner.nameEn : banner.nameThai;
}

export function getBannerDisplaySubtitle(banner: BannerData, lang: LanguageCode): string {
  if (lang === 'th') return banner.subtitleThai;
  if (banner.type === 'limited') {
    return 'Limited UR Featured Hero · Uses Limited Tickets or Gems (50/50 Guarantee)';
  }
  if (banner.type === 'rateup') {
    return 'Boosted UR/SSR Featured Rate · Rotates periodically with Hard Pity';
  }
  return 'Permanent All-Element Hero Pool · Uses Standard Summon Tickets or Gems';
}
