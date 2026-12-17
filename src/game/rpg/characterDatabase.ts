// Phase 1 Turn-Based RPG Architecture: Complete Standardized Character Database
// Migrates all 55 existing heroes in HEROES + all Enemy Templates, Boss Templates,
// Elemental Raid Bosses, and World Boss into the unified CharacterData schema.
// Preserves 100% compatibility with existing sprites, VFX, voices, Gacha, and Supabase save_data.

import {
  BOSS_TEMPLATES,
  ELEMENTAL_RAID_BOSSES,
  ENEMY_TEMPLATES,
  HEROES,
  WORLD_BOSS_CONFIG,
  type AttackType,
  type ElementType,
  type HeroDefinition,
  type HeroRole,
  type ProjectileStyle,
  type RarityType,
} from '../data';
import type {
  CharacterData,
  CharacterSkillKit,
  HeroSkillLevels,
  PassiveDefinition,
  RpgClass,
  RpgElement,
  RpgRole,
  SkillDefinition,
  SkillTargetType,
  StatusEffectApplication,
} from './types';

export const MAX_SKILL_LEVEL = 10;

export const DEFAULT_HERO_SKILL_LEVELS: HeroSkillLevels = {
  basic: 1,
  active1: 1,
  active2: 1,
  ultimate: 1,
  passive: 1,
};

export function normalizeHeroSkillLevels(raw?: Partial<HeroSkillLevels> | null): HeroSkillLevels {
  const clamp = (v: unknown) => {
    const n = Math.floor(Number(v) || 1);
    return Math.max(1, Math.min(MAX_SKILL_LEVEL, n));
  };
  return {
    basic: clamp(raw?.basic),
    active1: clamp(raw?.active1),
    active2: clamp(raw?.active2),
    ultimate: clamp(raw?.ultimate),
    passive: clamp(raw?.passive),
  };
}

/** Upgrade cost in Gold & Enhancement Stones to advance a skill from currentLevel -> currentLevel + 1 */
export function getSkillUpgradeCost(currentLevel: number): { gold: number; stones: number } {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(currentLevel)));
  return {
    gold: Math.floor(250 * Math.pow(1.45, lv - 1)),
    stones: lv >= 3 ? Math.floor((lv - 1) * 1.5) : 0,
  };
}

/** Each skill level above Lv.1 scales damage multiplier by +8% */
export function getSkillEffectiveMultiplier(baseMultiplier: number, skillLevel = 1): number {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(skillLevel)));
  return Number((baseMultiplier * (1 + (lv - 1) * 0.08)).toFixed(3));
}

/** Each skill level above Lv.1 scales heal ratio by +6% */
export function getSkillEffectiveHealRatio(baseHealRatio: number, skillLevel = 1): number {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(skillLevel)));
  return Number((baseHealRatio * (1 + (lv - 1) * 0.06)).toFixed(3));
}

function mapLegacyRoleToRpgRole(hero: HeroDefinition): RpgRole {
  if (hero.role === 'tank') return 'Tank';
  if (hero.role === 'support') {
    return hero.ultimateTargetType === 'TeamHealAndStrike' ||
      hero.ultimateDescThai.includes('ฮีล') ||
      hero.ultimateDescThai.includes('ฟื้นฟู')
      ? 'Healer'
      : 'Support';
  }
  if (hero.role === 'caster') {
    if (
      hero.ultimateDescThai.includes('สตั๊น') ||
      hero.ultimateDescThai.includes('ลด') ||
      hero.passiveDescThai.includes('ลด')
    ) {
      return 'Debuffer';
    }
    return 'Main DPS';
  }
  if (hero.role === 'assassin') return hero.rarity === 'UR' || hero.rarity === 'SECRET' ? 'Main DPS' : 'Sub DPS';
  if (hero.role === 'marksman') return hero.rarity === 'SSR' || hero.rarity === 'UR' ? 'Main DPS' : 'Sub DPS';
  return hero.rarity === 'UR' || hero.rarity === 'SECRET' || hero.rarity === 'SSR' ? 'Main DPS' : 'Sub DPS';
}

function mapHeroToRpgClass(hero: HeroDefinition, rpgRole: RpgRole): RpgClass {
  if (hero.role === 'tank' || rpgRole === 'Tank') return 'Defender';
  if (hero.role === 'assassin') return 'Assassin';
  if (hero.role === 'marksman') return 'Ranger';
  if (hero.role === 'support' || rpgRole === 'Healer' || rpgRole === 'Support') return 'Support';
  if (rpgRole === 'Debuffer') return 'Debuffer';
  if (hero.role === 'caster') return 'Mage';
  return 'Warrior';
}

const LIGHTNING_HERO_IDS = new Set<string>([
  'GodspeedAssassin',
  'ShadowAvenger',
  'GreenSparkHero',
  'TempestSamurai',
]);

function mapLegacyElementToRpgElement(heroId: string, legacyElement: ElementType): RpgElement {
  if (LIGHTNING_HERO_IDS.has(heroId)) return 'Lightning';
  return legacyElement;
}

function mapUltTargetType(hero: HeroDefinition): SkillTargetType {
  if (hero.ultimateTargetType === 'AllEnemies' || hero.ultimateTargetType === 'LinePierce') {
    return 'ALL_ENEMIES';
  }
  if (hero.ultimateTargetType === 'TeamHealAndStrike') {
    return 'ALL_ENEMIES';
  }
  return 'SINGLE_ENEMY';
}

interface SignatureSkillKitInput {
  basicAttack: SkillDefinition;
  activeSkill: SkillDefinition;
  activeSkill2?: SkillDefinition;
  ultimate: SkillDefinition;
  passive: PassiveDefinition;
}

interface HeroKitOverride {
  element?: RpgElement;
  role?: RpgRole;
  rpgClass?: RpgClass;
  skills: SignatureSkillKitInput;
}

const SIGNATURE_HERO_OVERRIDES: Record<string, HeroKitOverride> = {
  // ==================== STARTER HERO (SR · DARK · FIGHTER) ====================
  kaelth: {
    element: 'Dark',
    role: 'Main DPS',
    rpgClass: 'Warrior',
    skills: {
      basicAttack: {
        id: 'kaelth_basic',
        name: 'Void Edge',
        nameThai: 'คมดาบสูญญากาศ',
        descriptionThai: 'ฟันดาบธาตุมืดใส่ศัตรู 1 ตัว (100% ATK) และฟื้นฟูพลังงาน +20',
        descriptionEn: 'Strikes a single enemy with a dark void slash (100% ATK) and restores +20 Energy.',
        scalingStat: 'ATK',
        multiplier: 1.0,
        targetType: 'SINGLE_ENEMY',
        energyGain: 20,
        statusEffects: [],
      },
      activeSkill: {
        id: 'kaelth_void_slash',
        name: 'Void Slash',
        nameThai: 'ฟันสูญญากาศ',
        descriptionThai: 'ฟันดาบสูญญากาศระยะประชิดธาตุมืดอย่างรุนแรงใส่ศัตรูเดี่ยว (175% ATK) และติดสถานะลดเกราะ (DEF_DOWN -25%) 2 เทิร์น',
        descriptionEn: 'Single-target Dark melee strike (175% ATK) that inflicts DEF_DOWN (-25%) for 2 turns.',
        scalingStat: 'ATK',
        multiplier: 1.75,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 25,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
        ],
      },
      activeSkill2: {
        id: 'kaelth_phantom_cleave',
        name: 'Phantom Cleave',
        nameThai: 'คลื่นดาบมายา',
        descriptionThai: 'ปลดปล่อยคลื่นดาบธาตุมืดกวาดศัตรูทั้งหมด (135% ATK) และมอบบัพเพิ่มพลังโจมตีให้ตนเอง (ATK_UP +25%) 2 เทิร์น',
        descriptionEn: 'Unleashes a multi-target Dark sword wave (135% ATK) and grants self ATK_UP (+25%) for 2 turns.',
        scalingStat: 'ATK',
        multiplier: 1.35,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 28,
        statusEffects: [
          { type: 'ATK_UP', duration: 2, value: 0.25, chance: 1.0, applyTo: 'SELF' },
        ],
      },
      ultimate: {
        id: 'kaelth_eclipse_severance',
        name: 'Eclipse Severance',
        nameThai: 'ดาบสะบั้นสุริยคราส',
        descriptionThai:
          'ฟาดฟันดาบปิดฉากธาตุมืด 285% ATK (เจาะเกราะ 15%) สร้างความเสียหายเพิ่ม +35% หากเป้าหมายติดสถานะดีบัฟใดก็ได้',
        descriptionEn:
          'High-impact Dark finisher slash (285% ATK, 15% DEF Ignore). Deals +35% bonus damage if the target has any active debuff.',
        scalingStat: 'ATK',
        multiplier: 2.85,
        targetType: 'SINGLE_ENEMY',
        energyCost: 100,
        defIgnore: 0.15,
        hitCount: 3,
        statusEffects: [],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          anyDebuff: true,
          bonusDamagePct: 0.35,
          labelThai: 'สุริยคราสขยี้เป้าหมายติดดีบัฟ +35%',
          labelEn: 'Eclipse Finisher +35%',
        },
      },
      passive: {
        id: 'kaelth_amnesiacs_resolve',
        name: "Amnesiac's Resolve",
        nameThai: 'ปณิธานผู้ไร้ความทรงจำ',
        descriptionThai: 'เมื่อสร้างความเสียหาย เพิ่มอัตราคริติคอลตนเอง (CRIT_UP +15% · 2 เทิร์น) และฟื้นฟูพลังงานโบนัส +8',
        descriptionEn: 'When dealing damage, grants self CRIT_UP (+15% for 2 turns) and restores +8 bonus Energy.',
        trigger: 'onAttack',
        energyBonus: 8,
        statusEffects: [
          { type: 'CRIT_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'SELF' },
        ],
      },
    },
  },

  // ==================== STAGE 1-1 PARTNER HERO (SR · DARK · DEBUFFER) ====================
  lunaria: {
    element: 'Dark',
    role: 'Debuffer',
    rpgClass: 'Debuffer',
    skills: {
      basicAttack: {
        id: 'lunaria_basic',
        name: 'Twilight Slash',
        nameThai: 'คมดาบอัสดง',
        descriptionThai: 'ฟันดาบธาตุมืดใส่ศัตรู 1 ตัว (95% ATK) มีโอกาส 45% ติดกัดกร่อน 2 เทิร์น และฟื้นฟูพลังงาน +20',
        descriptionEn: 'Strikes a single enemy with a Dark blade (95% ATK), 45% chance to inflict Corruption (2 turns), +20 Energy.',
        scalingStat: 'ATK',
        multiplier: 0.95,
        targetType: 'SINGLE_ENEMY',
        energyGain: 20,
        statusEffects: [
          { type: 'CORRUPTION', duration: 2, value: 0.3, stacks: 1, chance: 0.45, applyTo: 'TARGET' },
        ],
      },
      activeSkill: {
        id: 'lunaria_void_mark',
        name: 'Void Mark',
        nameThai: 'รอยสลักแห่งความว่างเปล่า',
        descriptionThai:
          'ฟันดาบธาตุมืดใส่ศัตรูเดี่ยว (155% ATK) ทำให้ติดลดเกราะ (DEF_DOWN -25% · 2 เทิร์น) และจุดอ่อนความมืด (รับดาเมจธาตุมืดเพิ่ม +20% · 2 เทิร์น)',
        descriptionEn:
          'Single-target Dark strike (155% ATK) that inflicts DEF_DOWN (-25%, 2 turns) and Dark Vulnerability (+20% Dark DMG taken, 2 turns).',
        scalingStat: 'ATK',
        multiplier: 1.55,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 25,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
          { type: 'DARK_VULNERABILITY', duration: 2, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
        ],
      },
      activeSkill2: {
        id: 'lunaria_twilight_blossom',
        name: 'Twilight Blossom',
        nameThai: 'บุปผาอัสดง',
        descriptionThai:
          'กวาดคลื่นดาบกลีบดอกไม้ธาตุมืดใส่ศัตรูทั้งหมด (125% ATK) ทำให้ติดลดพลังโจมตี (ATK_DOWN -20% · 2 เทิร์น) และกัดกร่อนต่อเนื่อง (CORRUPTION 35% ATK/เทิร์น · 2 เทิร์น)',
        descriptionEn:
          'AoE Dark sword-petal sweep (125% ATK) hitting all enemies, applying ATK_DOWN (-20%, 2 turns) and Corruption DoT (35% ATK/turn, 2 turns).',
        scalingStat: 'ATK',
        multiplier: 1.25,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 28,
        statusEffects: [
          { type: 'ATK_DOWN', duration: 2, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'CORRUPTION', duration: 2, value: 0.35, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
        ],
      },
      ultimate: {
        id: 'lunaria_eclipse_requiem',
        name: 'Eclipse Requiem',
        nameThai: 'บทเพลงคราสจันทรา',
        descriptionThai:
          'ปิดฉากธาตุมืดใส่ศัตรูทั้งหมด 220% ATK (เจาะเกราะ 20%) สร้างความเสียหายเพิ่ม +18% ต่อดีบัฟแต่ละชนิดบนศัตรู และยืดระยะเวลาดีบัฟทั้งหมดบนศัตรู +1 เทิร์น',
        descriptionEn:
          'Heavy AoE Dark finisher (220% ATK, 20% DEF Ignore) dealing +18% bonus damage per active debuff on each enemy and extending all enemy debuffs by +1 turn.',
        scalingStat: 'ATK',
        multiplier: 2.2,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.2,
        hitCount: 3,
        bonusDamagePerDebuffPct: 0.18,
        extendDebuffTurns: 1,
        statusEffects: [],
      },
      passive: {
        id: 'lunaria_fated_resonance',
        name: 'Fated Resonance',
        nameThai: 'พันธะแห่งชะตากรรม',
        descriptionThai:
          'เพิ่มอัตราติดดีบัฟ +25% · ซินเนอร์จี Kaelth: เมื่ออยู่ในทีมเดียวกับ Kaelth ทั้งคู่ได้รับ +15% ATK และ +10% Crit Rate และทุกครั้งที่ลูนาเรียติดดีบัฟ Kaelth จะได้รับ +10 พลังงาน',
        descriptionEn:
          'Increases Effect Hit Rate by +25%. Kaelth Synergy: When deployed alongside Kaelth, both gain +15% ATK & +10% Crit Rate, and whenever Lunaria inflicts a debuff, Kaelth gains +10 Energy.',
        trigger: 'onBattleStart',
        effectHitRateBonus: 0.25,
        partnerSynergy: {
          partnerHeroId: 'kaelth',
          atkBonusPct: 0.15,
          critRateBonus: 0.1,
          energyOnDebuff: 10,
          labelThai: 'พันธะแห่งชะตากรรม (Kaelth +15% ATK / +10% CRIT)',
          labelEn: 'Fated Resonance (Kaelth +15% ATK / +10% CRIT)',
        },
      },
    },
  },

  // ==================== SECRET TIER ====================
  GokuUI: {
    element: 'Light',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'goku_ui_basic',
        name: 'Instinctive Flurry',
        nameThai: 'หมัดอัตนิยมไร้ลักษณ์',
        descriptionThai: 'โจมตีเดี่ยวด้วยพลังอัตนิยม ฟื้นฟูพลังงาน +26 และเพิ่มความเร็วให้ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.1,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'SPD_UP', duration: 2, value: 0.12, stacks: 1, chance: 0.65, applyTo: 'SELF' }],
      },
      activeSkill: {
        id: 'goku_ui_active',
        name: 'Silver Gale Impact',
        nameThai: 'คลื่นกระแทกสีเงิน',
        descriptionThai: 'ซัดคลื่นพลังทะลุเกราะ 20% ใส่ศัตรู สร้างสถานะช็อตไฟฟ้า และเร่งคริติคอลตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.95,
        targetType: 'SINGLE_ENEMY',
        cooldown: 3,
        energyGain: 30,
        defIgnore: 0.2,
        statusEffects: [
          { type: 'SHOCK', duration: 2, value: 0.42, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'CRIT_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'ATTACKER',
          requiredStatus: 'SPD_UP',
          bonusDamagePct: 0.25,
          labelThai: 'อัตนิยมเร่งสปีด +25%',
        },
      },
      ultimate: {
        id: 'goku_ui_ult',
        name: 'Autonomous Kamehameha',
        nameThai: 'คลื่นเต่าอัตนิยมสมบูรณ์แบบ',
        descriptionThai: 'ปลดปล่อยคลื่นเต่าสีเงินใส่ศัตรูทั้งสนาม ทะลุเกราะ 35% และสตั๊นศัตรู (แรงขึ้น +35% เมื่อมีบัฟความเร็ว)',
        scalingStat: 'ATK',
        multiplier: 7.4,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.35,
        statusEffects: [
          { type: 'STUN', duration: 1, value: 1, chance: 0.85, applyTo: 'TARGET' },
          { type: 'SHIELD', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'ATTACKER',
          requiredStatus: 'SPD_UP',
          bonusDamagePct: 0.35,
          bonusCritRate: 0.15,
          labelThai: 'ประสานอัตนิยม +35%',
        },
      },
      passive: {
        id: 'goku_ui_passive',
        name: 'Autonomous Ultra Instinct',
        nameThai: 'สัญชาตญาณอัตนิยม',
        descriptionThai: 'เริ่มเทิร์นเพิ่มความเร็ว (SPD_UP) และคริติคอล (CRIT_UP) ให้ตนเองโดยอัตโนมัติ',
        trigger: 'onTurnStart',
        statusEffects: [
          { type: 'SPD_UP', duration: 2, value: 0.1, stacks: 1, chance: 0.7, applyTo: 'SELF' },
          { type: 'CRIT_UP', duration: 2, value: 0.15, chance: 0.7, applyTo: 'SELF' },
        ],
      },
    },
  },

  LelouchViBritannia: {
    element: 'Dark',
    role: 'Debuffer',
    skills: {
      basicAttack: {
        id: 'lelouch_basic',
        name: 'Geass Command Bolt',
        nameThai: 'ลำแสงบัญชาการ',
        descriptionThai: 'ยิงคลื่นจิตโจมตีเดี่ยว มีโอกาส 65% ลดพลังโจมตีศัตรู (ATK_DOWN) 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 0.95,
        targetType: 'SINGLE_ENEMY',
        energyGain: 28,
        statusEffects: [{ type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.65, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'lelouch_active',
        name: 'Checkmate Gambit',
        nameThai: 'หมากรุกจักรพรรดิ',
        descriptionThai: 'ลดเกราะศัตรูทั้งหมด (DEF_DOWN -25%) และลดพลังโจมตี (ATK_DOWN -20%) พร้อมบัฟ ATK ให้ทีม',
        scalingStat: 'ATK',
        multiplier: 1.35,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 32,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'ALL_ENEMIES' },
          { type: 'ATK_DOWN', duration: 2, value: 0.2, chance: 0.85, applyTo: 'ALL_ENEMIES' },
          { type: 'ATK_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      ultimate: {
        id: 'lelouch_ult',
        name: 'Absolute Geass Order',
        nameThai: 'คำสั่งกีอัสสมบูรณ์',
        descriptionThai: 'สั่งหยุดศัตรูทั้งสนาม (STUN) ลดเกราะ -25% และบัญชาทีมเพิ่ม ATK +35% & คริ +20%',
        scalingStat: 'ATK',
        multiplier: 4.5,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.25,
        statusEffects: [
          { type: 'STUN', duration: 1, value: 1, chance: 0.95, applyTo: 'TARGET' },
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 3, value: 0.35, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'CRIT_UP', duration: 3, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          bonusDamagePct: 0.3,
          labelThai: 'รุกฆาตเกราะแตก +30%',
        },
      },
      passive: {
        id: 'lelouch_passive',
        name: 'Tactical Supremacy',
        nameThai: 'กลยุทธ์อัจฉริยะซีโร่',
        descriptionThai: 'เริ่มการต่อสู้ เพิ่มความเร็ว (SPD_UP) และพลังโจมตี (ATK_UP) ให้ทั้งทีม 2 เทิร์น',
        trigger: 'onBattleStart',
        statusEffects: [
          { type: 'SPD_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'ATK_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
    },
  },

  // ==================== LIMITED UR & CORE UR ====================
  Fenghuang: {
    element: 'Fire',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'fenghuang_basic',
        name: 'Crimson Feather Slash',
        nameThai: 'คมขนนกเพลิงหงส์',
        descriptionThai: 'ฟันเปลวเพลิงใส่ศัตรูเดี่ยว มีโอกาส 65% ติดเผาไหม้ (BURN) 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 1.08,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.38, stacks: 1, chance: 0.65, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'fenghuang_active',
        name: 'Ashes of Dawn',
        nameThai: 'ปีกหงส์เผาผลาญ',
        descriptionThai: 'สะบัดปีกเพลิงใส่ศัตรูทั้งแถว ติดเผาไหม้ (BURN) 2 เทิร์น และเพิ่มคริ (CRIT_UP) ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.85,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 30,
        statusEffects: [
          { type: 'BURN', duration: 2, value: 0.45, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'CRIT_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.35,
          labelThai: 'จุดระเบิดเพลิง +35%',
        },
      },
      ultimate: {
        id: 'fenghuang_ult',
        name: 'Phoenix Ascension',
        nameThai: 'ทะยานฟ้า (หงส์เพลิงจุติ)',
        descriptionThai: 'พญาหงส์เพลิงโหมกระหน่ำ 3 จังหวะ ทะลุเกราะ 35% แรงขึ้น +40% หากศัตรูติดเผาไหม้ (BURN)',
        scalingStat: 'ATK',
        multiplier: 6.8,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.35,
        hitCount: 3,
        statusEffects: [
          { type: 'BURN', duration: 3, value: 0.52, stacks: 2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.25, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.4,
          bonusCritRate: 0.15,
          labelThai: 'หงส์เพลิงเผาผลาญ +40%',
        },
      },
      passive: {
        id: 'fenghuang_passive',
        name: 'Rebirth from Embers',
        nameThai: 'เพลิงจุตินิรันดร์',
        descriptionThai: 'เมื่อโจมตีศัตรูที่ติดเผาไหม้ สร้างโบนัสดาเมจ +20% และเร่งพลังโจมตีตนเอง',
        trigger: 'onAttack',
        statusEffects: [{ type: 'ATK_UP', duration: 2, value: 0.15, chance: 0.5, applyTo: 'SELF' }],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.2,
          labelThai: 'เชื้อเพลิงหงส์ +20%',
        },
      },
    },
  },

  GodspeedAssassin: {
    element: 'Lightning',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'killua_basic',
        name: 'Lightning Palm',
        nameThai: 'ฝ่ามือสายฟ้า',
        descriptionThai: 'โจมตีสายฟ้าความเร็วสูง มีโอกาส 65% ทำให้ศัตรูติดช็อตไฟฟ้า (SHOCK)',
        scalingStat: 'ATK',
        multiplier: 1.05,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'SHOCK', duration: 2, value: 0.36, stacks: 1, chance: 0.65, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'killua_active',
        name: 'Thunderbolt Strike',
        nameThai: 'อัสนีกระชาก',
        descriptionThai: 'ฟาดสายฟ้าติดช็อตไฟฟ้า 100% พร้อมเร่งสปีด (SPD_UP) ให้ตนเอง 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 1.85,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 28,
        statusEffects: [
          { type: 'SHOCK', duration: 3, value: 0.44, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'SPD_UP', duration: 2, value: 0.22, stacks: 1, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'SHOCK',
          bonusDamagePct: 0.3,
          labelThai: 'กระแสช็อต +30%',
        },
      },
      ultimate: {
        id: 'killua_ult',
        name: 'Godspeed Whirlwind',
        nameThai: 'ก๊อดสปีด ความเร็วแสง',
        descriptionThai: 'ทะลวงสายฟ้าทั่วสนาม แรงขึ้น +40% และคริ +20% หากศัตรูติดช็อตไฟฟ้า (SHOCK) พร้อมสตั๊น',
        scalingStat: 'ATK',
        multiplier: 5.8,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.28,
        statusEffects: [
          { type: 'SHOCK', duration: 2, value: 0.48, stacks: 2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'STUN', duration: 1, value: 1, chance: 0.6, applyTo: 'TARGET' },
          { type: 'SPD_UP', duration: 2, value: 0.25, stacks: 1, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'SHOCK',
          bonusDamagePct: 0.4,
          bonusCritRate: 0.2,
          labelThai: 'ประสานช็อตไฟฟ้า +40%',
        },
      },
      passive: {
        id: 'killua_passive',
        name: 'Kanmuru Reflex',
        nameThai: 'ประสาทอัสนีคัมมุรุ',
        descriptionThai: 'เริ่มการต่อสู้ได้รับความเร็วสูง (SPD_UP) และคริ +15% เป็นเวลา 3 เทิร์น',
        trigger: 'onBattleStart',
        statusEffects: [
          { type: 'SPD_UP', duration: 3, value: 0.2, stacks: 1, chance: 1.0, applyTo: 'SELF' },
          { type: 'CRIT_UP', duration: 3, value: 0.15, chance: 1.0, applyTo: 'SELF' },
        ],
      },
    },
  },

  ShadowAvenger: {
    element: 'Lightning',
    role: 'Sub DPS',
    skills: {
      basicAttack: {
        id: 'sasuke_basic',
        name: 'Chidori Blade',
        nameThai: 'คมดาบพันปักษา',
        descriptionThai: 'ฟันสายฟ้าใส่ศัตรูเดี่ยว มีโอกาส 60% ติดช็อตไฟฟ้า (SHOCK)',
        scalingStat: 'ATK',
        multiplier: 1.04,
        targetType: 'SINGLE_ENEMY',
        energyGain: 25,
        statusEffects: [{ type: 'SHOCK', duration: 2, value: 0.35, stacks: 1, chance: 0.6, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'sasuke_active',
        name: 'Chidori Nagashi',
        nameThai: 'พันปักษาไหลเวียน',
        descriptionThai: 'ปล่อยสายฟ้าทำลายเกราะ (DEF_DOWN -22%) และติดช็อตไฟฟ้า (SHOCK) ใส่ศัตรู',
        scalingStat: 'ATK',
        multiplier: 1.75,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 28,
        statusEffects: [
          { type: 'SHOCK', duration: 2, value: 0.4, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'DEF_DOWN', duration: 2, value: 0.22, chance: 0.9, applyTo: 'TARGET' },
        ],
      },
      ultimate: {
        id: 'sasuke_ult',
        name: 'Kirin Thunderfall',
        nameThai: 'อัสนีเทพกิเลน',
        descriptionThai: 'เรียกมังกรสายฟ้าถล่มทั้งสนาม แรงขึ้น +40% & ทะลุเกราะเพิ่ม +20% ต่อศัตรูที่ติด SHOCK',
        scalingStat: 'ATK',
        multiplier: 5.7,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.25,
        statusEffects: [
          { type: 'SHOCK', duration: 3, value: 0.46, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'SHOCK',
          bonusDamagePct: 0.4,
          defIgnoreBonus: 0.2,
          labelThai: 'กิเลนผ่าช็อต +40%',
        },
      },
      passive: {
        id: 'sasuke_passive',
        name: 'Sharingan Insight',
        nameThai: 'เนตรวงแหวนอ่านทาง',
        descriptionThai: 'เริ่มต่อสู้เพิ่มคริติคอล (CRIT_UP +20%) และโจมตีศัตรูที่ติด SHOCK แรงขึ้น +20%',
        trigger: 'onBattleStart',
        statusEffects: [{ type: 'CRIT_UP', duration: 3, value: 0.2, chance: 1.0, applyTo: 'SELF' }],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'SHOCK',
          bonusDamagePct: 0.2,
          labelThai: 'เนตรอัสนี +20%',
        },
      },
    },
  },

  ShadowMonarch: {
    element: 'Dark',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'jinwoo_basic',
        name: 'Kasaka Dagger Slash',
        nameThai: 'มีดสั้นราชันย์เงา',
        descriptionThai: 'จู่โจมรวดเร็ว มีโอกาส 50% ทำลายเกราะ (DEF_DOWN) 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 1.08,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'DEF_DOWN', duration: 2, value: 0.18, chance: 0.5, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'jinwoo_active',
        name: 'Mutilate of Shadows',
        nameThai: 'คมเขี้ยวทะลวงเงา',
        descriptionThai: 'ฟันทำลายเกราะ -25% พร้อมเพิ่มพลังโจมตี (ATK_UP +25%) ให้ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.95,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 30,
        defIgnore: 0.2,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.25, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          bonusDamagePct: 0.35,
          labelThai: 'สังหารเกราะแตก +35%',
        },
      },
      ultimate: {
        id: 'jinwoo_ult',
        name: 'Arise: Shadow Legion',
        nameThai: 'จงตื่นขึ้น: กองทัพเงา',
        descriptionThai: 'ฟันราชันย์เงาพร้อมทหารเงาจู่โจม แรงขึ้น +45% และทะลุเกราะเพิ่ม +20% ต่อเป้าหมายที่เกราะแตก',
        scalingStat: 'ATK',
        multiplier: 7.4,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.3,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
          { type: 'CRIT_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          bonusDamagePct: 0.45,
          defIgnoreBonus: 0.2,
          labelThai: 'ประหารเกราะแตก +45%',
        },
      },
      passive: {
        id: 'jinwoo_passive',
        name: 'Monarch Domain',
        nameThai: 'อาณาเขตจักรพรรดิเงา',
        descriptionThai: 'ทุกครั้งที่โจมตีเพิ่มคริติคอล (CRIT_UP) ให้ตนเอง และโจมตีเป้าหมายเกราะแตกแรงขึ้น +15%',
        trigger: 'onAttack',
        statusEffects: [{ type: 'CRIT_UP', duration: 2, value: 0.15, chance: 0.55, applyTo: 'SELF' }],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          bonusDamagePct: 0.15,
          labelThai: 'เงาล่าเหยื่อ +15%',
        },
      },
    },
  },

  BlindfoldedSorcerer: {
    element: 'Dark',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'gojo_basic',
        name: 'Cursed Energy Lapse: Blue',
        nameThai: 'อาคมหมุนตาม: สีฟ้า',
        descriptionThai: 'โจมตีดึงดูดมิติ ลดพลังโจมตีศัตรู (ATK_DOWN) 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 1.05,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'ATK_DOWN', duration: 2, value: 0.16, chance: 0.55, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'gojo_active',
        name: 'Cursed Reversal: Red',
        nameThai: 'อาคมหมุนทวน: สีแดง',
        descriptionThai: 'ยิงคลื่นผลักมิติใส่ศัตรู ลดเกราะ -22% และสร้างม่านมุเก็น (SHIELD) ให้ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.85,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 30,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.22, chance: 1.0, applyTo: 'TARGET' },
          { type: 'SHIELD', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
        ],
      },
      ultimate: {
        id: 'gojo_ult',
        name: 'Hollow Technique: Purple',
        nameThai: 'ไสยเวทสีม่วง (มุเก็น)',
        descriptionThai: 'ลบทุกสิ่งด้วยทรงกลมสีม่วง ทะลุเกราะ 30% แรงขึ้น +40% หากศัตรูติดลดพลังโจมตี (ATK_DOWN)',
        scalingStat: 'ATK',
        multiplier: 6.2,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.3,
        statusEffects: [
          { type: 'ATK_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
          { type: 'SHIELD', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'ATK_DOWN',
          bonusDamagePct: 0.4,
          labelThai: 'มุเก็นบดขยี้ +40%',
        },
      },
      passive: {
        id: 'gojo_passive',
        name: 'Limitless Infinity',
        nameThai: 'ม่านไร้ขีดจำกัด (มุเก็น)',
        descriptionThai: 'เริ่มการต่อสู้สร้างโล่มุเก็น 24% Max HP และเพิ่มป้องกัน (DEF_UP) ให้ตนเอง',
        trigger: 'onBattleStart',
        statusEffects: [
          { type: 'SHIELD', duration: 3, value: 0.24, chance: 1.0, applyTo: 'SELF' },
          { type: 'DEF_UP', duration: 3, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
      },
    },
  },

  CurseKingSukuna: {
    element: 'Fire',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'sukuna_basic',
        name: 'Dismantle Slash',
        nameThai: 'คมมีดสับแหลก',
        descriptionThai: 'ฟันคำสาปใส่ศัตรู มีโอกาส 60% ติดเผาไหม้ (BURN)',
        scalingStat: 'ATK',
        multiplier: 1.08,
        targetType: 'SINGLE_ENEMY',
        energyGain: 25,
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.4, stacks: 1, chance: 0.6, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'sukuna_active',
        name: 'Cleave & Furnace',
        nameThai: 'ผ่าแยกและเตาเพลิง',
        descriptionThai: 'ผ่าทำลายเกราะ -25% พร้อมจุดเพลิงเผาไหม้ (BURN) แรงขึ้น +30% ต่อศัตรูที่ติดเผาไหม้',
        scalingStat: 'ATK',
        multiplier: 1.9,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 28,
        defIgnore: 0.2,
        statusEffects: [
          { type: 'BURN', duration: 2, value: 0.45, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 0.9, applyTo: 'TARGET' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.3,
          labelThai: 'เตาเพลิงคำสาป +30%',
        },
      },
      ultimate: {
        id: 'sukuna_ult',
        name: 'Malevolent Shrine',
        nameThai: 'กางอาณาเขต: อารามซ่อนมาร',
        descriptionThai: 'ห่าคมมีดคำสาปถล่มทั้งสนาม ทะลุเกราะ 32% แรงขึ้น +40% ต่อเป้าหมายที่ติด BURN',
        scalingStat: 'ATK',
        multiplier: 6.4,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.32,
        statusEffects: [
          { type: 'BURN', duration: 3, value: 0.5, stacks: 2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.25, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.4,
          labelThai: 'อารามแผดเผา +40%',
        },
      },
      passive: {
        id: 'sukuna_passive',
        name: 'King of Curses',
        nameThai: 'ราชันย์แห่งคำสาป',
        descriptionThai: 'เมื่อโจมตีมีโอกาสเร่ง ATK_UP ให้ตนเอง 2 เทิร์น และเผาศัตรูที่เกราะแตกแรงขึ้น +18%',
        trigger: 'onAttack',
        statusEffects: [{ type: 'ATK_UP', duration: 2, value: 0.2, chance: 0.5, applyTo: 'SELF' }],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'DEF_DOWN',
          bonusDamagePct: 0.18,
          labelThai: 'ชำแหละเกราะ +18%',
        },
      },
    },
  },

  SlimeMonarch: {
    element: 'Water',
    role: 'Healer',
    skills: {
      basicAttack: {
        id: 'rimuru_basic',
        name: 'Water Blade Pulse',
        nameThai: 'คมวารีกลืนกิน',
        descriptionThai: 'ปล่อยคลื่นน้ำโจมตีศัตรู ฟื้นฟูพลังงาน +28 และลดพลังโจมตีศัตรูเล็กน้อย',
        scalingStat: 'ATK',
        multiplier: 0.96,
        targetType: 'SINGLE_ENEMY',
        energyGain: 28,
        statusEffects: [{ type: 'ATK_DOWN', duration: 2, value: 0.15, chance: 0.5, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'rimuru_active',
        name: 'Raphael Barrier',
        nameThai: 'ม่านพลังราฟาเอล',
        descriptionThai: 'ฟื้นฟู HP เพื่อนร่วมทีมทั้งหมด มอบโล่วารี (SHIELD) และเพิ่มป้องกัน (DEF_UP) 2 เทิร์น',
        scalingStat: 'HP',
        multiplier: 1.2,
        targetType: 'ALL_ALLIES',
        cooldown: 3,
        energyGain: 30,
        healRatio: 0.16,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'DEF_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      ultimate: {
        id: 'rimuru_ult',
        name: 'Megiddo: Wrath of the Gods',
        nameThai: 'เมกิดโด (แสงพิพากษาวารี)',
        descriptionThai: 'ยิงลำแสงวารีทั้งสนาม ลดเกราะศัตรู (DEF_DOWN) พร้อมฮีลทีมทั้งหมด 20% Max HP และมอบ ATK_UP',
        scalingStat: 'ATK',
        multiplier: 5.2,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.25,
        healRatio: 0.2,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.22, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      passive: {
        id: 'rimuru_passive',
        name: 'Wisdom King Raphael',
        nameThai: 'มหาปราชญ์ราฟาเอล',
        descriptionThai: 'เริ่มเทิร์นล้างดีบัฟ 1 อย่างให้เพื่อนร่วมทีม และฟื้นพลังงานให้ตนเอง +6',
        trigger: 'onTurnStart',
        energyBonus: 6,
        cleanseDebuffCount: 1,
      },
    },
  },

  AstraeaGoddess: {
    element: 'Light',
    role: 'Healer',
    skills: {
      basicAttack: {
        id: 'astraea_basic',
        name: 'Pure Light Verdict',
        nameThai: 'แสงพิพากษาบริสุทธิ์',
        descriptionThai: 'ยิงลำแสงโจมตีศัตรูพร้อมฮีลเพื่อนที่ HP ต่ำสุดและมอบ DEF_UP',
        scalingStat: 'ATK',
        multiplier: 0.94,
        targetType: 'SINGLE_ENEMY',
        energyGain: 28,
        healRatio: 0.1,
        statusEffects: [{ type: 'DEF_UP', duration: 2, value: 0.15, chance: 0.65, applyTo: 'LOWEST_ALLY' }],
      },
      activeSkill: {
        id: 'astraea_active',
        name: 'Scales of Sanctuary',
        nameThai: 'ตราชั่งคุ้มครองสวรรค์',
        descriptionThai: 'ฮีลเพื่อนร่วมทีมทั้งหมด มอบโล่แสง (SHIELD) และเพิ่มป้องกัน (DEF_UP +22%)',
        scalingStat: 'HP',
        multiplier: 1.1,
        targetType: 'ALL_ALLIES',
        cooldown: 3,
        energyGain: 32,
        healRatio: 0.18,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.14, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'DEF_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      ultimate: {
        id: 'astraea_ult',
        name: 'Celestial Scales of Judgment',
        nameThai: 'ตราชั่งพิพากษาแห่งสวรรค์',
        descriptionThai: 'พิพากษาศัตรูทั้งสนาม ฟื้นฟู HP ทีม + โล่แสง + บัฟ ATK_UP & CRIT_UP +25%',
        scalingStat: 'ATK',
        multiplier: 4.2,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.2,
        healRatio: 0.21,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'ATK_UP', duration: 3, value: 0.25, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'CRIT_UP', duration: 3, value: 0.25, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      passive: {
        id: 'astraea_passive',
        name: 'Heavenly Equilibrium',
        nameThai: 'สมดุลแห่งสวรรค์',
        descriptionThai: 'เริ่มการต่อสู้มอบ DEF_UP +18% ให้ทั้งทีม 3 เทิร์น และล้างดีบัฟอัตโนมัติ',
        trigger: 'onBattleStart',
        statusEffects: [{ type: 'DEF_UP', duration: 3, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' }],
        cleanseDebuffCount: 1,
      },
    },
  },

  LinYuexin: {
    element: 'Wind',
    role: 'Sub DPS',
    skills: {
      basicAttack: {
        id: 'lin_basic',
        name: 'Jade Wind Flurry',
        nameThai: 'เพลงกระบี่สายลมพลิ้ว',
        descriptionThai: 'ฟันกระบี่สายลม 2 จังหวะ และสะสมความเร็ว (SPD_UP) ให้ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.08,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'SPD_UP', duration: 2, value: 0.1, stacks: 1, chance: 1.0, applyTo: 'SELF' }],
      },
      activeSkill: {
        id: 'lin_active',
        name: 'Lotus Gale Cut',
        nameThai: 'กระบี่กลีบบัวผ่าเกราะ',
        descriptionThai: 'แทงกระบี่ทำลายเกราะ (DEF_DOWN -20%) และกางโล่วายุให้เพื่อน HP ต่ำสุด',
        scalingStat: 'ATK',
        multiplier: 1.75,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 28,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 2, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'SHIELD', duration: 2, value: 0.18, chance: 1.0, applyTo: 'LOWEST_ALLY' },
        ],
        synergyCondition: {
          subject: 'ATTACKER',
          requiredStatus: 'SPD_UP',
          bonusDamagePct: 0.28,
          labelThai: 'กระบี่วายุเร็ว +28%',
        },
      },
      ultimate: {
        id: 'lin_ult',
        name: 'Crescent Lotus Sword Dance',
        nameThai: 'รำกระบี่กลีบบัวจันทรา',
        descriptionThai: 'ร่ายรำกระบี่ทั้งสนาม ลดเกราะศัตรู -20% กางโล่วายุ 25% ให้เพื่อน แรงขึ้น +35% เมื่อมี SPD_UP',
        scalingStat: 'ATK',
        multiplier: 5.6,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.25,
        statusEffects: [
          { type: 'DEF_DOWN', duration: 3, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
          { type: 'SHIELD', duration: 2, value: 0.25, chance: 1.0, applyTo: 'LOWEST_ALLY' },
        ],
        synergyCondition: {
          subject: 'ATTACKER',
          requiredStatus: 'SPD_UP',
          bonusDamagePct: 0.35,
          bonusCritRate: 0.15,
          labelThai: 'รำกระบี่สายลม +35%',
        },
      },
      passive: {
        id: 'lin_passive',
        name: 'Zephyr Blade Tempo',
        nameThai: 'ท่วงทำนองวายุ',
        descriptionThai: 'ทุกครั้งที่โจมตีเร่งความเร็ว (SPD_UP) สะสมได้สูงสุด 3 ขั้น',
        trigger: 'onAttack',
        statusEffects: [{ type: 'SPD_UP', duration: 3, value: 0.1, stacks: 1, chance: 1.0, applyTo: 'SELF' }],
      },
    },
  },

  GokuGod: {
    element: 'Light',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'gokugod_basic',
        name: 'God Ki Strike',
        nameThai: 'หมัดเพลิงเทพเจ้า',
        descriptionThai: 'ต่อยพลังคิเทพเจ้า สร้างพลังงาน +26 และเพิ่มพลังโจมตีตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.06,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'ATK_UP', duration: 2, value: 0.15, chance: 0.55, applyTo: 'SELF' }],
      },
      activeSkill: {
        id: 'gokugod_active',
        name: 'Crimson God Fist',
        nameThai: 'กำปั้นเทพเจ้าเพลิงแดง',
        descriptionThai: 'กระหน่ำหมัดเพลิงศักดิ์สิทธิ์ ติดเผาไหม้ (BURN) และเพิ่มคริ (CRIT_UP +20%) ให้ตนเอง',
        scalingStat: 'ATK',
        multiplier: 1.9,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 28,
        statusEffects: [
          { type: 'BURN', duration: 2, value: 0.4, stacks: 1, chance: 0.85, applyTo: 'TARGET' },
          { type: 'CRIT_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
      },
      ultimate: {
        id: 'gokugod_ult',
        name: 'Limit-Breaker God Kamehameha',
        nameThai: 'เทพเจ้าคลื่นเต่าสะท้านภพ',
        descriptionThai: 'ยิงคลื่นเต่าพลังเทพเจ้าทั่วสนาม สตั๊นศัตรู แรงขึ้น +35% เมื่อตนเองมี ATK_UP',
        scalingStat: 'ATK',
        multiplier: 6.4,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.3,
        statusEffects: [
          { type: 'STUN', duration: 1, value: 1, chance: 0.7, applyTo: 'TARGET' },
          { type: 'BURN', duration: 2, value: 0.45, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
        ],
        synergyCondition: {
          subject: 'ATTACKER',
          requiredStatus: 'ATK_UP',
          bonusDamagePct: 0.35,
          labelThai: 'พลังคิเทพเจ้า +35%',
        },
      },
      passive: {
        id: 'gokugod_passive',
        name: 'Saiyan God Aura',
        nameThai: 'ออร่าเทพเจ้าชาวไซย่า',
        descriptionThai: 'เริ่มการต่อสู้มอบ ATK_UP +20% และ CRIT_UP +15% ให้ตนเอง 3 เทิร์น',
        trigger: 'onBattleStart',
        statusEffects: [
          { type: 'ATK_UP', duration: 3, value: 0.2, chance: 1.0, applyTo: 'SELF' },
          { type: 'CRIT_UP', duration: 3, value: 0.15, chance: 1.0, applyTo: 'SELF' },
        ],
      },
    },
  },

  // ==================== SIGNATURE SSR / SR / R HEROES ====================
  AureliaEmpress: {
    element: 'Fire',
    role: 'Support',
    skills: {
      basicAttack: {
        id: 'aurelia_basic',
        name: 'Solar Flare Bolt',
        nameThai: 'ลูกไฟสุริยัน',
        descriptionThai: 'ยิงเปลวสุริยัน มีโอกาส 65% ติดเผาไหม้ (BURN)',
        scalingStat: 'ATK',
        multiplier: 1.0,
        targetType: 'SINGLE_ENEMY',
        energyGain: 26,
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.36, stacks: 1, chance: 0.65, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'aurelia_active',
        name: 'Crown of Radiance',
        nameThai: 'มงกุฎสุริยคราส',
        descriptionThai: 'เผาศัตรูทั้งแถวด้วย BURN พร้อมมอบ ATK_UP +20% ให้ทั้งทีม 2 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 1.55,
        targetType: 'ALL_ENEMIES',
        cooldown: 3,
        energyGain: 30,
        statusEffects: [
          { type: 'BURN', duration: 2, value: 0.4, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      ultimate: {
        id: 'aurelia_ult',
        name: 'Solar Eclipse Cataclysm',
        nameThai: 'สุริยคราสทำลายล้าง',
        descriptionThai: 'เรียกอุกกาบาตสุริยันเผาไหม้ทั้งสนาม และบัฟพลังโจมตีทีม +25% 3 เทิร์น',
        scalingStat: 'ATK',
        multiplier: 3.9,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: 0.15,
        statusEffects: [
          { type: 'BURN', duration: 3, value: 0.44, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 3, value: 0.25, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.3,
          labelThai: 'สุริยันแผดเผา +30%',
        },
      },
      passive: {
        id: 'aurelia_passive',
        name: 'Empress of the Sun',
        nameThai: 'รัศมีจักรพรรดินี',
        descriptionThai: 'เริ่มการต่อสู้มอบ ATK_UP +15% ให้ทั้งทีม 2 เทิร์น',
        trigger: 'onBattleStart',
        statusEffects: [{ type: 'ATK_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' }],
      },
    },
  },

  FlameHashira: {
    element: 'Fire',
    role: 'Main DPS',
    skills: {
      basicAttack: {
        id: 'rengoku_basic',
        name: 'Unknowing Fire',
        nameThai: 'ปราณเพลิงกระบวนท่าที่ 1',
        descriptionThai: 'ฟันเพลิงรุนแรง มีโอกาส 65% ติดเผาไหม้ (BURN)',
        scalingStat: 'ATK',
        multiplier: 1.05,
        targetType: 'SINGLE_ENEMY',
        energyGain: 25,
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.36, stacks: 1, chance: 0.65, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'rengoku_active',
        name: 'Blooming Flame Undulation',
        nameThai: 'คลื่นเพลิงพิฆาต',
        descriptionThai: 'ฟันคลื่นเพลิงติด BURN แรงขึ้น +35% หากเป้าหมายติดเผาไหม้อยู่แล้ว',
        scalingStat: 'ATK',
        multiplier: 1.85,
        targetType: 'SINGLE_ENEMY',
        cooldown: 2,
        energyGain: 28,
        statusEffects: [
          { type: 'BURN', duration: 2, value: 0.42, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
          { type: 'ATK_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
        ],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.35,
          labelThai: 'ปราณเพลิงระเบิด +35%',
        },
      },
      ultimate: {
        id: 'rengoku_ult',
        name: 'Ninth Form: Rengoku',
        nameThai: 'กระบวนท่าที่ 9: เร็นโกคุ',
        descriptionThai: 'มังกรเพลิงทะลวงแนวหน้า แรงขึ้น +40% ต่อเป้าหมายที่ติด BURN',
        scalingStat: 'ATK',
        multiplier: 3.1,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        statusEffects: [{ type: 'BURN', duration: 3, value: 0.46, stacks: 2, chance: 1.0, applyTo: 'TARGET' }],
        synergyCondition: {
          subject: 'TARGET',
          requiredStatus: 'BURN',
          bonusDamagePct: 0.4,
          labelThai: 'มังกรเร็นโกคุ +40%',
        },
      },
      passive: {
        id: 'rengoku_passive',
        name: 'Set Your Heart Ablaze',
        nameThai: 'จงจุดไฟในหัวใจ',
        descriptionThai: 'เริ่มการต่อสู้มอบ ATK_UP +18% ให้ตนเอง 3 เทิร์น',
        trigger: 'onBattleStart',
        statusEffects: [{ type: 'ATK_UP', duration: 3, value: 0.18, chance: 1.0, applyTo: 'SELF' }],
      },
    },
  },

  IgnisGeneral: {
    element: 'Fire',
    role: 'Tank',
    skills: {
      basicAttack: {
        id: 'ignisgen_basic',
        name: 'Molten Shield Bash',
        nameThai: 'กระแทกโล่ลาวา',
        descriptionThai: 'โจมตีตามค่า DEF และมีโอกาสติดเผาไหม้ (BURN)',
        scalingStat: 'DEF',
        multiplier: 1.25,
        targetType: 'SINGLE_ENEMY',
        energyGain: 25,
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.3, stacks: 1, chance: 0.55, applyTo: 'TARGET' }],
      },
      activeSkill: {
        id: 'ignisgen_active',
        name: 'Blazing Bulwark',
        nameThai: 'ปราการเกราะเพลิง',
        descriptionThai: 'สร้างโล่ป้องกัน (SHIELD 22% HP) ให้ตนเอง และมอบ DEF_UP +25% ให้ทั้งทีม',
        scalingStat: 'DEF',
        multiplier: 1.5,
        targetType: 'SELF',
        cooldown: 3,
        energyGain: 28,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.22, chance: 1.0, applyTo: 'SELF' },
          { type: 'DEF_UP', duration: 2, value: 0.25, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      ultimate: {
        id: 'ignisgen_ult',
        name: 'Volcanic Fortress Slam',
        nameThai: 'กระแทกป้อมภูเขาไฟ',
        descriptionThai: 'ทุบโล่เพลิงตามค่า DEF สร้างโล่ให้ทั้งทีม 16% HP และลดพลังโจมตีศัตรู (ATK_DOWN)',
        scalingStat: 'DEF',
        multiplier: 2.6,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'ATK_DOWN', duration: 2, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
        ],
      },
      passive: {
        id: 'ignisgen_passive',
        name: 'Cinder Armor Retaliation',
        nameThai: 'เกราะสะท้อนเพลิง',
        descriptionThai: 'เมื่อถูกโจมตีมีโอกาส 45% สะท้อนเผาไหม้ (BURN) ใส่ศัตรู',
        trigger: 'onDamaged',
        statusEffects: [{ type: 'BURN', duration: 2, value: 0.3, stacks: 1, chance: 0.45, applyTo: 'TARGET' }],
      },
    },
  },

  ElenaSaintess: {
    element: 'Light',
    role: 'Healer',
    skills: {
      basicAttack: {
        id: 'elena_basic',
        name: 'Blessing Ray',
        nameThai: 'แสงอวยพร',
        descriptionThai: 'โจมตีแสงศักดิ์สิทธิ์พร้อมฟื้นพลังงาน +28',
        scalingStat: 'ATK',
        multiplier: 0.92,
        targetType: 'SINGLE_ENEMY',
        energyGain: 28,
        statusEffects: [],
      },
      activeSkill: {
        id: 'elena_active',
        name: 'Purifying Prayer',
        nameThai: 'คำอธิษฐานชำระล้าง',
        descriptionThai: 'ฟื้นฟู HP ทั้งทีม 16% และมอบ DEF_UP +20% 2 เทิร์น',
        scalingStat: 'HP',
        multiplier: 1.0,
        targetType: 'ALL_ALLIES',
        cooldown: 3,
        energyGain: 30,
        healRatio: 0.16,
        statusEffects: [{ type: 'DEF_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' }],
      },
      ultimate: {
        id: 'elena_ult',
        name: 'Saintess Sanctuary',
        nameThai: 'วิหารแห่งนักบุญ',
        descriptionThai: 'ฮีลเพื่อนร่วมทีมทั้งหมด 20% HP พร้อมมอบโล่แสง (SHIELD) และ CRIT_UP',
        scalingStat: 'HP',
        multiplier: 1.8,
        targetType: 'ALL_ALLIES',
        energyCost: 100,
        healRatio: 0.2,
        statusEffects: [
          { type: 'SHIELD', duration: 2, value: 0.14, chance: 1.0, applyTo: 'ALL_ALLIES' },
          { type: 'CRIT_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
        ],
      },
      passive: {
        id: 'elena_passive',
        name: 'Grace of Purity',
        nameThai: 'พรชำระมลทิน',
        descriptionThai: 'เริ่มเทิร์นล้างดีบัฟ 1 อย่างให้เพื่อนร่วมทีม',
        trigger: 'onTurnStart',
        cleanseDebuffCount: 1,
      },
    },
  },
};

/** Handcrafted Active Skill 2 definitions for all 16 signature heroes (complementary team synergy) */
const SIGNATURE_ACTIVE_SKILL_2: Record<string, SkillDefinition> = {
  GokuUI: {
    id: 'goku_ui_active2',
    name: 'Autonomous Aura Burst',
    nameThai: 'ออร่าอัตนิยมปะทุ',
    descriptionThai: 'ปลดปล่อยออร่าสีเงินใส่ศัตรูทั้งหมด เพิ่ม ATK_UP +22% และ SPD_UP +18% ให้ตนเอง 2 เทิร์น',
    scalingStat: 'ATK',
    multiplier: 1.68,
    targetType: 'ALL_ENEMIES',
    cooldown: 4,
    energyGain: 32,
    defIgnore: 0.15,
    statusEffects: [
      { type: 'ATK_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'SELF' },
      { type: 'SPD_UP', duration: 2, value: 0.18, stacks: 1, chance: 1.0, applyTo: 'SELF' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'SHOCK',
      bonusDamagePct: 0.3,
      labelThai: 'อัตนิยมช็อต +30%',
    },
  },
  LelouchViBritannia: {
    id: 'lelouch_active2',
    name: 'Checkmate Command',
    nameThai: 'คำสั่งรุกฆาตทั้งกระดาน',
    descriptionThai: 'สั่งการทีมทั้งหมดรับ ATK_UP +22% และ CRIT_UP +18% พร้อมลดเกราะศัตรู (DEF_DOWN -20%)',
    scalingStat: 'ATK',
    multiplier: 1.35,
    targetType: 'ALL_ENEMIES',
    cooldown: 4,
    energyGain: 32,
    statusEffects: [
      { type: 'ATK_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'CRIT_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'DEF_DOWN', duration: 2, value: 0.2, chance: 0.9, applyTo: 'TARGET' },
    ],
  },
  Fenghuang: {
    id: 'fenghuang_active2',
    name: 'Crimson Feather Tempest',
    nameThai: 'พายุขนนกหงส์เพลิง',
    descriptionThai: 'สาดพายุขนนกเพลิงใส่ศัตรูทั้งหมด เผาไหม้ BURN 2 เทิร์น และทำดาเมจเพิ่ม +35% หากศัตรูติด BURN',
    scalingStat: 'ATK',
    multiplier: 1.82,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'BURN', duration: 2, value: 0.45, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
      { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'BURN',
      bonusDamagePct: 0.35,
      labelThai: 'เพลิงหงส์เผาซ้ำ +35%',
    },
  },
  GodspeedAssassin: {
    id: 'killua_active2',
    name: 'Whirlwind Volt Dash',
    nameThai: 'สายฟ้าก้าวพริบตา',
    descriptionThai: 'พุ่งฟาดสายฟ้าทะลวงศัตรูเดี่ยว เร่ง SPD_UP +22% ให้ทั้งทีม และเพิ่มโอกาสติด STUN หากเป้าหมายติด SHOCK',
    scalingStat: 'ATK',
    multiplier: 1.75,
    targetType: 'SINGLE_ENEMY',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'SHOCK', duration: 2, value: 0.42, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
      { type: 'SPD_UP', duration: 2, value: 0.22, stacks: 1, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'SHOCK',
      bonusDamagePct: 0.35,
      bonusStatus: { type: 'STUN', duration: 1, value: 1, chance: 0.5, applyTo: 'TARGET' },
      labelThai: 'สายฟ้าช็อตสตั๊น +35%',
    },
  },
  ShadowAvenger: {
    id: 'sasuke_active2',
    name: 'Amaterasu Black Flame',
    nameThai: 'เปลวเพลิงทมิฬอามาเทราสึ',
    descriptionThai: 'เผาผลาญเป้าหมายด้วยไฟทมิฬ (BURN) และทำลายเกราะ (DEF_DOWN -25%) 2 เทิร์น',
    scalingStat: 'ATK',
    multiplier: 1.85,
    targetType: 'SINGLE_ENEMY',
    cooldown: 3,
    energyGain: 30,
    defIgnore: 0.2,
    statusEffects: [
      { type: 'BURN', duration: 3, value: 0.48, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
      { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 1.0, applyTo: 'TARGET' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'SHOCK',
      bonusDamagePct: 0.3,
      labelThai: 'เพลิงสายฟ้า +30%',
    },
  },
  ShadowMonarch: {
    id: 'jinwoo_active2',
    name: 'Monarch Domain Arise',
    nameThai: 'อาณาเขตจักรพรรดิเงา',
    descriptionThai: 'ปลุกกองทัพเงาเพิ่ม ATK_UP +22% ให้ทั้งทีม และลดเกราะศัตรูทั้งหมด (DEF_DOWN -22%)',
    scalingStat: 'ATK',
    multiplier: 1.72,
    targetType: 'ALL_ENEMIES',
    cooldown: 4,
    energyGain: 32,
    statusEffects: [
      { type: 'ATK_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'DEF_DOWN', duration: 2, value: 0.22, chance: 1.0, applyTo: 'TARGET' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'DEF_DOWN',
      bonusDamagePct: 0.3,
      labelThai: 'เงาขยี้เกราะแตก +30%',
    },
  },
  BlindfoldedSorcerer: {
    id: 'gojo_active2',
    name: 'Cursed Technique Red',
    nameThai: 'อาคมหมุนทวนสีแดง',
    descriptionThai: 'ซัดแรงผลักสีแดงใส่ศัตรูทั้งหมด สร้างโล่มุเก็น (SHIELD 16% HP) และลด ATK ศัตรู',
    scalingStat: 'ATK',
    multiplier: 1.78,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 30,
    defIgnore: 0.2,
    statusEffects: [
      { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'SELF' },
      { type: 'ATK_DOWN', duration: 2, value: 0.22, chance: 0.9, applyTo: 'TARGET' },
    ],
  },
  CurseKingSukuna: {
    id: 'sukuna_active2',
    name: 'Divine Flame Fuga',
    nameThai: 'ศรเพลิงต้องสาปฟูกะ',
    descriptionThai: 'ยิงศรเพลิงทำลายล้างเผาไหม้ศัตรู (BURN 2 สแตก) และทะลุเกราะเพิ่มเมื่อศัตรูติด DEF_DOWN',
    scalingStat: 'ATK',
    multiplier: 1.92,
    targetType: 'SINGLE_ENEMY',
    cooldown: 3,
    energyGain: 30,
    defIgnore: 0.22,
    statusEffects: [
      { type: 'BURN', duration: 2, value: 0.46, stacks: 2, chance: 1.0, applyTo: 'TARGET' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'DEF_DOWN',
      bonusDamagePct: 0.35,
      labelThai: 'เพลิงคำสาป +35%',
    },
  },
  SlimeMonarch: {
    id: 'rimuru_active2',
    name: 'Raphael Tactical Shield',
    nameThai: 'เกราะวิเคราะห์ราฟาเอล',
    descriptionThai: 'สร้างโล่ให้ทั้งทีม (SHIELD 15% HP) ฮีล 12% HP และเพิ่ม SPD_UP +16% 2 เทิร์น',
    scalingStat: 'HP',
    multiplier: 1.0,
    targetType: 'ALL_ALLIES',
    cooldown: 3,
    energyGain: 30,
    healRatio: 0.12,
    statusEffects: [
      { type: 'SHIELD', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'SPD_UP', duration: 2, value: 0.16, stacks: 1, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
  },
  AstraeaGoddess: {
    id: 'astraea_active2',
    name: 'Starlight Aegis',
    nameThai: 'เกราะดาราพิทักษ์',
    descriptionThai: 'มอบโล่แสงดารา (SHIELD 16% HP) และเพิ่ม ATK_UP +18% ให้ทั้งทีม 2 เทิร์น',
    scalingStat: 'HP',
    multiplier: 1.0,
    targetType: 'ALL_ALLIES',
    cooldown: 3,
    energyGain: 30,
    healRatio: 0.12,
    statusEffects: [
      { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
  },
  LinYuexin: {
    id: 'lin_active2',
    name: 'Moonlit Sword Lotus',
    nameThai: 'บัวกระบี่จันทร์กระจ่าง',
    descriptionThai: 'รำกระบี่ใส่ศัตรูทั้งหมด เพิ่ม CRIT_UP +22% ให้ทั้งทีม และลดเกราะศัตรู (DEF_DOWN -18%)',
    scalingStat: 'ATK',
    multiplier: 1.65,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'CRIT_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'DEF_DOWN', duration: 2, value: 0.18, chance: 0.85, applyTo: 'TARGET' },
    ],
  },
  GokuGod: {
    id: 'goku_god_active2',
    name: 'God Ki Surge',
    nameThai: 'ปะทุพลังคิเทพเจ้า',
    descriptionThai: 'ฟาดคลื่นคิเทพเจ้าเผาไหม้ศัตรูทั้งหมด และเพิ่ม ATK_UP +20% + CRIT_UP +18% ให้ตนเอง',
    scalingStat: 'ATK',
    multiplier: 1.7,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'BURN', duration: 2, value: 0.4, stacks: 1, chance: 0.9, applyTo: 'TARGET' },
      { type: 'ATK_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'SELF' },
      { type: 'CRIT_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
    ],
  },
  AureliaEmpress: {
    id: 'aurelia_active2',
    name: 'Imperial Golden Decree',
    nameThai: 'ราชโองการจักรพรรดินี',
    descriptionThai: 'ปลุกขวัญทั้งทีมด้วย ATK_UP +24% และ DEF_UP +18% พร้อมโล่ทองคำ',
    scalingStat: 'HP',
    multiplier: 1.0,
    targetType: 'ALL_ALLIES',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'ATK_UP', duration: 2, value: 0.24, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'DEF_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'SHIELD', duration: 2, value: 0.12, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
  },
  FlameHashira: {
    id: 'rengoku_active2',
    name: 'Flame Breathing: Blooming Undulation',
    nameThai: 'ปราณเพลิงกระบวนท่าที่ 4',
    descriptionThai: 'ฟันวนเพลิงปกป้องทั้งทีม มอบ ATK_UP +18% และเผาไหม้ศัตรูทั้งหมด (BURN)',
    scalingStat: 'ATK',
    multiplier: 1.65,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 30,
    statusEffects: [
      { type: 'BURN', duration: 2, value: 0.42, stacks: 1, chance: 1.0, applyTo: 'TARGET' },
      { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
    synergyCondition: {
      subject: 'TARGET',
      requiredStatus: 'BURN',
      bonusDamagePct: 0.3,
      labelThai: 'หัวใจเพลิง +30%',
    },
  },
  IgnisGeneral: {
    id: 'ignisgen_active2',
    name: 'Magma Provocation Slam',
    nameThai: 'กระแทกแมกมายั่วยุ',
    descriptionThai: 'ทุบพื้นแมกมาตามค่า DEF ลด ATK ศัตรูทั้งหมด (ATK_DOWN -22%) และเผาไหม้ (BURN)',
    scalingStat: 'DEF',
    multiplier: 1.6,
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 28,
    statusEffects: [
      { type: 'ATK_DOWN', duration: 2, value: 0.22, chance: 1.0, applyTo: 'TARGET' },
      { type: 'BURN', duration: 2, value: 0.34, stacks: 1, chance: 0.9, applyTo: 'TARGET' },
    ],
  },
  ElenaSaintess: {
    id: 'elena_active2',
    name: 'Halo of Radiance',
    nameThai: 'วงแหวนแสงศักดิ์สิทธิ์',
    descriptionThai: 'มอบโล่ศักดิ์สิทธิ์ (SHIELD 16% HP) และเพิ่ม CRIT_UP +16% + SPD_UP +14% ให้ทั้งทีม',
    scalingStat: 'HP',
    multiplier: 1.0,
    targetType: 'ALL_ALLIES',
    cooldown: 3,
    energyGain: 30,
    healRatio: 0.11,
    statusEffects: [
      { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'CRIT_UP', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'SPD_UP', duration: 2, value: 0.14, stacks: 1, chance: 1.0, applyTo: 'ALL_ALLIES' },
    ],
  },
};

function buildComplementaryActiveSkill2(
  idPrefix: string,
  rpgElement: RpgElement,
  rpgRole: RpgRole,
  rpgClass: RpgClass,
  rarity: RarityType
): SkillDefinition {
  const rarityBonus =
    rarity === 'SECRET' ? 0.35 : rarity === 'UR' ? 0.25 : rarity === 'SSR' ? 0.15 : rarity === 'SR' ? 0.08 : 0;

  if (rpgClass === 'Defender' || rpgRole === 'Tank') {
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Bastion Taunt`,
      nameThai: 'แรงกระแทกพิทักษ์ทัพ',
      descriptionThai: 'โจมตีหมู่ตามค่า DEF ลดพลังโจมตีศัตรู (ATK_DOWN -20%) และเสริมโล่ให้ทั้งทีม',
      scalingStat: 'DEF',
      multiplier: Number((1.42 + rarityBonus).toFixed(2)),
      targetType: 'ALL_ENEMIES',
      cooldown: 4,
      energyGain: 28,
      statusEffects: [
        { type: 'ATK_DOWN', duration: 2, value: 0.2, chance: 0.9, applyTo: 'TARGET' },
        { type: 'SHIELD', duration: 2, value: 0.12, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  }

  if (rpgRole === 'Healer' || rpgClass === 'Support') {
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Tactical Blessing`,
      nameThai: 'พรเสริมกำลังรบ',
      descriptionThai: 'ฟื้นฟู 11% HP พร้อมมอบ CRIT_UP +16% และ SPD_UP +14% ให้เพื่อนร่วมทีมทั้งหมด 2 เทิร์น',
      scalingStat: 'HP',
      multiplier: 1.0,
      targetType: 'ALL_ALLIES',
      cooldown: 4,
      energyGain: 30,
      healRatio: 0.11,
      statusEffects: [
        { type: 'CRIT_UP', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
        { type: 'SPD_UP', duration: 2, value: 0.14, stacks: 1, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  }

  if (rpgClass === 'Debuffer' || rpgRole === 'Debuffer') {
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Disruption Pulse`,
      nameThai: 'คลื่นรบกวนสมดุล',
      descriptionThai: 'ยิงคลื่นกดดันศัตรูทั้งหมด มีโอกาสสตั๊น (STUN) และเพิ่มพลังโจมตีให้ทั้งทีม',
      scalingStat: 'ATK',
      multiplier: Number((1.38 + rarityBonus).toFixed(2)),
      targetType: 'ALL_ENEMIES',
      cooldown: 4,
      energyGain: 28,
      statusEffects: [
        { type: 'STUN', duration: 1, value: 1, chance: 0.35, applyTo: 'TARGET' },
        { type: 'ATK_UP', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  }

  if (rpgClass === 'Assassin') {
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Shadow Ambush`,
      nameThai: 'ลอบสังหารจุดตาย',
      descriptionThai: 'พุ่งแทงทะลุเกราะ 20% เพิ่ม CRIT_UP +22% และ SPD_UP +16% ให้ตนเอง',
      scalingStat: 'ATK',
      multiplier: Number((1.72 + rarityBonus).toFixed(2)),
      targetType: 'SINGLE_ENEMY',
      cooldown: 3,
      energyGain: 28,
      defIgnore: 0.2,
      statusEffects: [
        { type: 'CRIT_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'SELF' },
        { type: 'SPD_UP', duration: 2, value: 0.16, stacks: 1, chance: 1.0, applyTo: 'SELF' },
      ],
      synergyCondition: {
        subject: 'TARGET',
        requiredStatus: rpgElement === 'Lightning' ? 'SHOCK' : 'DEF_DOWN',
        bonusDamagePct: 0.3,
        labelThai: 'สังหารจุดตาย +30%',
      },
    };
  }

  if (rpgClass === 'Ranger') {
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Piercing Volley`,
      nameThai: 'ห่าศรเจาะเกราะ',
      descriptionThai: 'ยิงศรต่อเนื่องใส่ศัตรูทั้งหมด ลดเกราะเป้าหมาย (DEF_DOWN -18%) และเพิ่ม SPD_UP ตนเอง',
      scalingStat: 'ATK',
      multiplier: Number((1.52 + rarityBonus).toFixed(2)),
      targetType: 'ALL_ENEMIES',
      cooldown: 3,
      energyGain: 28,
      statusEffects: [
        { type: 'DEF_DOWN', duration: 2, value: 0.18, chance: 0.85, applyTo: 'TARGET' },
        { type: 'SPD_UP', duration: 2, value: 0.14, stacks: 1, chance: 1.0, applyTo: 'SELF' },
      ],
    };
  }

  if (rpgClass === 'Mage') {
    const dotType = rpgElement === 'Fire' ? 'BURN' : rpgElement === 'Lightning' ? 'SHOCK' : 'DEF_DOWN';
    return {
      id: `${idPrefix}_active2`,
      name: `${idPrefix} Arcane Resonance`,
      nameThai: 'วงเวทสะท้อนธาตุ',
      descriptionThai: `ร่ายเวทหมู่ธาตุ ${rpgElement} สร้างสถานะ ${dotType} และเสริม ATK_UP +18% ตนเอง`,
      scalingStat: 'ATK',
      multiplier: Number((1.55 + rarityBonus).toFixed(2)),
      targetType: 'ALL_ENEMIES',
      cooldown: 3,
      energyGain: 30,
      statusEffects: [
        { type: dotType, duration: 2, value: dotType === 'DEF_DOWN' ? 0.2 : 0.38, stacks: 1, chance: 0.9, applyTo: 'TARGET' },
        { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
      ],
      synergyCondition: {
        subject: 'TARGET',
        requiredStatus: dotType,
        bonusDamagePct: 0.28,
        labelThai: 'เวทประสานธาตุ +28%',
      },
    };
  }

  // Warrior default Active Skill 2
  return {
    id: `${idPrefix}_active2`,
    name: `${idPrefix} Valor Cleave`,
    nameThai: 'ฟาดฟันปลุกใจ',
    descriptionThai: 'ฟันกวาดศัตรูทั้งหมด เสริม ATK_UP +18% และ DEF_UP +15% ให้ตนเอง 2 เทิร์น',
    scalingStat: 'ATK',
    multiplier: Number((1.56 + rarityBonus).toFixed(2)),
    targetType: 'ALL_ENEMIES',
    cooldown: 3,
    energyGain: 28,
    statusEffects: [
      { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
      { type: 'DEF_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'SELF' },
    ],
  };
}

function buildDefaultHeroSkillKit(
  hero: HeroDefinition,
  rpgElement: RpgElement,
  rpgRole: RpgRole,
  rpgClass: RpgClass
): CharacterSkillKit {
  const idPrefix = hero.id.toLowerCase();
  const isTank = rpgRole === 'Tank';
  const isHealer = rpgRole === 'Healer';
  const isSupport = rpgRole === 'Support';
  const isDebuffer = rpgRole === 'Debuffer';
  const scalingStat: 'ATK' | 'DEF' | 'HP' = isTank ? 'DEF' : isHealer ? 'HP' : 'ATK';

  // Choose element-signature debuff & synergy so EVERY hero participates in elemental combos!
  const elemDebuff: StatusEffectApplication =
    rpgElement === 'Fire'
      ? { type: 'BURN', duration: 2, value: 0.34, stacks: 1, chance: 0.55, applyTo: 'TARGET' }
      : rpgElement === 'Lightning'
        ? { type: 'SHOCK', duration: 2, value: 0.34, stacks: 1, chance: 0.6, applyTo: 'TARGET' }
        : rpgElement === 'Wind'
          ? { type: 'DEF_DOWN', duration: 2, value: 0.18, chance: 0.55, applyTo: 'TARGET' }
          : rpgElement === 'Dark'
            ? { type: 'DEF_DOWN', duration: 2, value: 0.2, chance: 0.6, applyTo: 'TARGET' }
            : rpgElement === 'Water'
              ? { type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.55, applyTo: 'TARGET' }
              : { type: 'ATK_DOWN', duration: 2, value: 0.16, chance: 0.5, applyTo: 'TARGET' };

  const synergyReq =
    rpgElement === 'Fire'
      ? ({ requiredStatus: 'BURN', labelThai: 'ประสานเพลิง +30%' } as const)
      : rpgElement === 'Lightning'
        ? ({ requiredStatus: 'SHOCK', labelThai: 'ประสานช็อต +35%' } as const)
        : rpgElement === 'Dark' || rpgElement === 'Wind'
          ? ({ requiredStatus: 'DEF_DOWN', labelThai: 'ทะลวงเกราะแตก +30%' } as const)
          : rpgElement === 'Water'
            ? ({ requiredStatus: 'ATK_DOWN', labelThai: 'ต้านพลังโจมตี +25%' } as const)
            : ({ requiredStatus: 'DEF_DOWN', labelThai: 'แสงพิพากษา +30%' } as const);

  const basicAttack: SkillDefinition = {
    id: `${idPrefix}_basic`,
    name: `${hero.id} Basic Attack`,
    nameThai: isTank ? 'กระแทกแนวหน้า' : isHealer ? 'แสงฟื้นฟู' : 'โจมตีพื้นฐาน',
    descriptionThai: `โจมตีศัตรูเดี่ยวด้วยพลังธาตุ ${rpgElement} และสะสมพลังงาน +24`,
    scalingStat,
    multiplier: isTank ? 1.15 : 1.0,
    targetType: 'SINGLE_ENEMY',
    energyGain: isSupport || isHealer ? 28 : 24,
    statusEffects: isTank
      ? [{ type: 'DEF_UP', duration: 2, value: 0.15, chance: 0.45, applyTo: 'SELF' }]
      : isHealer
        ? [{ type: 'DEF_UP', duration: 2, value: 0.12, chance: 0.45, applyTo: 'LOWEST_ALLY' }]
        : [{ ...elemDebuff, chance: 0.4 }],
  };

  let activeSkill: SkillDefinition;
  if (isTank) {
    activeSkill = {
      id: `${idPrefix}_active`,
      name: `${hero.id} Iron Guard`,
      nameThai: 'เกราะปราการเหล็ก',
      descriptionThai: 'โจมตีตามค่า DEF สร้างโล่ป้องกัน (SHIELD) และเพิ่มป้องกัน (DEF_UP) 2 เทิร์น',
      scalingStat: 'DEF',
      multiplier: 1.55,
      targetType: 'SINGLE_ENEMY',
      cooldown: 3,
      energyGain: 26,
      statusEffects: [
        { type: 'SHIELD', duration: 2, value: 0.16, chance: 1.0, applyTo: 'SELF' },
        { type: 'DEF_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  } else if (isHealer) {
    activeSkill = {
      id: `${idPrefix}_active`,
      name: `${hero.id} Healing Wave`,
      nameThai: 'คลื่นฟื้นฟูทีม',
      descriptionThai: 'ฟื้นฟู HP เพื่อนร่วมทีมทั้งหมด 14% และมอบโล่ป้องกัน (SHIELD)',
      scalingStat: 'HP',
      multiplier: 1.0,
      targetType: 'ALL_ALLIES',
      cooldown: 3,
      energyGain: 28,
      healRatio: 0.14,
      statusEffects: [
        { type: 'SHIELD', duration: 2, value: 0.12, chance: 1.0, applyTo: 'ALL_ALLIES' },
        { type: 'DEF_UP', duration: 2, value: 0.15, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  } else if (isSupport) {
    activeSkill = {
      id: `${idPrefix}_active`,
      name: `${hero.id} Battle Anthem`,
      nameThai: 'เพลงปลุกพลังทีม',
      descriptionThai: 'มอบ ATK_UP +18% และ SPD_UP +14% ให้เพื่อนร่วมทีมทั้งหมด 2 เทิร์น',
      scalingStat: 'ATK',
      multiplier: 1.35,
      targetType: 'ALL_ALLIES',
      cooldown: 3,
      energyGain: 28,
      statusEffects: [
        { type: 'ATK_UP', duration: 2, value: 0.18, chance: 1.0, applyTo: 'ALL_ALLIES' },
        { type: 'SPD_UP', duration: 2, value: 0.14, stacks: 1, chance: 1.0, applyTo: 'ALL_ALLIES' },
      ],
    };
  } else if (isDebuffer) {
    activeSkill = {
      id: `${idPrefix}_active`,
      name: `${hero.id} Tactical Hex`,
      nameThai: 'คำสาปสลายเกราะ',
      descriptionThai: 'โจมตีศัตรูพร้อมลดเกราะ (DEF_DOWN -20%) และลดพลังโจมตี (ATK_DOWN -18%)',
      scalingStat: 'ATK',
      multiplier: 1.55,
      targetType: 'ALL_ENEMIES',
      cooldown: 3,
      energyGain: 28,
      statusEffects: [
        { type: 'DEF_DOWN', duration: 2, value: 0.2, chance: 1.0, applyTo: 'TARGET' },
        { type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.85, applyTo: 'TARGET' },
      ],
    };
  } else {
    activeSkill = {
      id: `${idPrefix}_active`,
      name: `${hero.id} Tactical Strike`,
      nameThai: 'ท่าโจมตีจู่โจมธาตุ',
      descriptionThai: `โจมตีจู่โจมธาตุ ${rpgElement} สร้างสถานะดีบัฟและเร่งพลังโจมตีตนเอง`,
      scalingStat: 'ATK',
      multiplier: hero.rarity === 'SSR' ? 1.75 : hero.rarity === 'SR' ? 1.58 : 1.42,
      targetType: hero.ultimateTargetType === 'LinePierce' ? 'ALL_ENEMIES' : 'SINGLE_ENEMY',
      cooldown: 2,
      energyGain: 26,
      statusEffects: [
        { ...elemDebuff, chance: 0.9 },
        { type: rpgRole === 'Sub DPS' ? 'CRIT_UP' : 'ATK_UP', duration: 2, value: 0.16, chance: 0.85, applyTo: 'SELF' },
      ],
      synergyCondition: {
        subject: 'TARGET',
        requiredStatus: synergyReq.requiredStatus,
        bonusDamagePct: 0.28,
        labelThai: synergyReq.labelThai,
      },
    };
  }

  const ultStatuses: StatusEffectApplication[] = [];
  if (isTank) {
    ultStatuses.push(
      { type: 'SHIELD', duration: 2, value: 0.18, chance: 1.0, applyTo: 'SELF' },
      { type: 'DEF_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.8, applyTo: 'TARGET' }
    );
  } else if (isHealer) {
    ultStatuses.push(
      { type: 'SHIELD', duration: 2, value: 0.14, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'DEF_UP', duration: 2, value: 0.2, chance: 1.0, applyTo: 'ALL_ALLIES' }
    );
  } else if (isSupport) {
    ultStatuses.push(
      { type: 'ATK_UP', duration: 2, value: 0.22, chance: 1.0, applyTo: 'ALL_ALLIES' },
      { type: 'CRIT_UP', duration: 2, value: 0.16, chance: 1.0, applyTo: 'ALL_ALLIES' }
    );
  } else {
    ultStatuses.push({ ...elemDebuff, duration: 3, chance: 1.0 });
    if (hero.rarity === 'SSR' || hero.rarity === 'UR') {
      ultStatuses.push({ type: 'ATK_UP', duration: 2, value: 0.18, chance: 0.8, applyTo: 'SELF' });
    }
  }

  const ultimate: SkillDefinition = {
    id: `${idPrefix}_ult`,
    name: `${hero.id} Ultimate`,
    nameThai: hero.ultimateNameThai,
    descriptionThai: hero.ultimateDescThai,
    scalingStat,
    multiplier: hero.ultimateMultiplier,
    targetType: mapUltTargetType(hero),
    energyCost: 100,
    defIgnore: hero.rarity === 'UR' || hero.rarity === 'SECRET' ? 0.25 : hero.rarity === 'SSR' ? 0.1 : 0,
    healRatio: hero.ultimateTargetType === 'TeamHealAndStrike' ? 0.16 : undefined,
    statusEffects: ultStatuses,
    synergyCondition:
      !isHealer && !isTank
        ? {
            subject: 'TARGET',
            requiredStatus: synergyReq.requiredStatus,
            bonusDamagePct: rpgElement === 'Lightning' ? 0.35 : 0.3,
            labelThai: synergyReq.labelThai,
          }
        : undefined,
  };

  let passive: PassiveDefinition;
  if (isTank) {
    passive = {
      id: `${idPrefix}_passive`,
      name: `${hero.id} Guard Passive`,
      nameThai: hero.passiveNameThai,
      descriptionThai: hero.passiveDescThai,
      trigger: 'onDamaged',
      statusEffects: [{ type: 'DEF_UP', duration: 2, value: 0.15, chance: 0.45, applyTo: 'SELF' }],
    };
  } else if (isHealer || isSupport) {
    passive = {
      id: `${idPrefix}_passive`,
      name: `${hero.id} Support Passive`,
      nameThai: hero.passiveNameThai,
      descriptionThai: hero.passiveDescThai,
      trigger: 'onBattleStart',
      statusEffects: [
        {
          type: isHealer ? 'DEF_UP' : 'SPD_UP',
          duration: 2,
          value: 0.14,
          chance: 1.0,
          applyTo: 'ALL_ALLIES',
        },
      ],
    };
  } else if (isDebuffer) {
    passive = {
      id: `${idPrefix}_passive`,
      name: `${hero.id} Debuff Passive`,
      nameThai: hero.passiveNameThai,
      descriptionThai: hero.passiveDescThai,
      trigger: 'onStatusApplied',
      energyBonus: 6,
    };
  } else {
    passive = {
      id: `${idPrefix}_passive`,
      name: `${hero.id} Combat Passive`,
      nameThai: hero.passiveNameThai,
      descriptionThai: hero.passiveDescThai,
      trigger: 'onAttack',
      statusEffects: [
        {
          type: rpgElement === 'Lightning' || rpgElement === 'Wind' ? 'SPD_UP' : 'CRIT_UP',
          duration: 2,
          value: 0.1,
          stacks: 1,
          chance: 0.35,
          applyTo: 'SELF',
        },
      ],
      synergyCondition: {
        subject: 'TARGET',
        requiredStatus: synergyReq.requiredStatus,
        bonusDamagePct: 0.15,
        labelThai: synergyReq.labelThai,
      },
    };
  }

  const activeSkill2 = buildComplementaryActiveSkill2(
    idPrefix,
    rpgElement,
    rpgRole,
    rpgClass,
    hero.rarity
  );

  return {
    basicAttack,
    activeSkill1: activeSkill,
    activeSkill,
    activeSkill2,
    ultimate,
    passive,
  };
}

function migrateHeroToCharacterData(hero: HeroDefinition): CharacterData {
  const override = SIGNATURE_HERO_OVERRIDES[hero.id];
  const element = override?.element ?? mapLegacyElementToRpgElement(hero.id, hero.element);
  const role = override?.role ?? mapLegacyRoleToRpgRole(hero);
  const rpgClass = override?.rpgClass ?? mapHeroToRpgClass(hero, role);

  const skills: CharacterSkillKit = override?.skills
    ? {
        basicAttack: override.skills.basicAttack,
        activeSkill1: override.skills.activeSkill,
        activeSkill: override.skills.activeSkill,
        activeSkill2:
          override.skills.activeSkill2 ??
          SIGNATURE_ACTIVE_SKILL_2[hero.id] ??
          buildComplementaryActiveSkill2(hero.id.toLowerCase(), element, role, rpgClass, hero.rarity),
        ultimate: override.skills.ultimate,
        passive: override.skills.passive,
      }
    : buildDefaultHeroSkillKit(hero, element, role, rpgClass);

  return {
    id: hero.id,
    name: hero.id,
    nameThai: hero.nameThai,
    rarity: hero.rarity,
    element,
    role,
    rpgClass,
    isEnemy: false,
    isBoss: false,
    stats: {
      hp: hero.baseHP,
      atk: hero.baseATK,
      def: hero.baseDEF,
      spd: hero.baseSPD,
      critRate: hero.critRate,
      critDmg: hero.critDamage,
    },
    skills,
    spriteRow: hero.spriteRow,
    attackType: hero.attackType,
    projectileStyle: hero.projectileStyle,
    ultimateVfx: hero.ultimateVfx,
    accentHex: hero.accentHex,
    secondaryHex: hero.secondaryHex,
    voiceRef: hero.id,
    legacyElement: hero.element,
    legacyRole: hero.role,
  };
}

/** Complete migrated database of all 55 playable heroes */
export const HERO_CHARACTER_DATA: Record<string, CharacterData> = Object.fromEntries(
  Object.values(HEROES).map((hero) => [hero.id, migrateHeroToCharacterData(hero)])
);

export interface EnemyCharacterFactoryParams {
  id: string;
  nameThai: string;
  rarity: RarityType;
  element: ElementType;
  rpgElement?: RpgElement;
  role?: RpgRole;
  isBoss?: boolean;
  spriteRow: number;
  attackType: AttackType;
  projectileStyle: ProjectileStyle;
  accentHex: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  ultimateNameThai?: string;
  ultimateMultiplier?: number;
  bossMechanics?: import('./types').BossMechanicSpec[];
}

/** Build a standardized CharacterData instance for any enemy, raid boss, story boss, or World Boss */
export function buildEnemyCharacterData(params: EnemyCharacterFactoryParams): CharacterData {
  const rpgElement: RpgElement = params.rpgElement ?? params.element;
  const role: RpgRole = params.role ?? (params.isBoss ? 'Main DPS' : 'Sub DPS');
  const elemStatus: StatusEffectApplication =
    rpgElement === 'Fire'
      ? { type: 'BURN', duration: 2, value: 0.34, stacks: 1, chance: 0.75, applyTo: 'TARGET' }
      : rpgElement === 'Lightning'
        ? { type: 'SHOCK', duration: 2, value: 0.34, stacks: 1, chance: 0.75, applyTo: 'TARGET' }
        : rpgElement === 'Dark'
          ? { type: 'DEF_DOWN', duration: 2, value: 0.25, chance: 0.85, applyTo: 'TARGET' }
          : rpgElement === 'Light'
            ? { type: 'SHIELD', duration: 2, value: 0.14, chance: 1.0, applyTo: 'SELF' }
            : { type: 'ATK_DOWN', duration: 2, value: 0.18, chance: 0.75, applyTo: 'TARGET' };

  const ultMult = params.ultimateMultiplier ?? (params.isBoss ? 2.1 : 1.35);

  const enemyActive1: SkillDefinition = {
    id: `${params.id}_active`,
    name: 'Enemy Signature Skill',
    nameThai: params.isBoss ? 'สกิลธาตุบอส' : 'โจมตีหนัก',
    descriptionThai: 'ปล่อยพลังธาตุและสร้างสถานะผิดปกติใส่ฝ่ายฮีโร่',
    scalingStat: 'ATK',
    multiplier: params.isBoss ? 1.45 : 1.25,
    targetType: params.isBoss ? 'ALL_ENEMIES' : 'SINGLE_ENEMY',
    cooldown: params.isBoss ? 3 : 4,
    energyGain: 26,
    statusEffects: [elemStatus],
  };

  const enemyActive2: SkillDefinition = {
    id: `${params.id}_active2`,
    name: 'Enemy Rally Assault',
    nameThai: params.isBoss ? 'คลื่นกดดันจอมบอส' : 'คำรามเสริมพลัง',
    descriptionThai: 'เพิ่มพลังโจมตีให้ตนเองและโจมตีฝ่ายฮีโร่',
    scalingStat: 'ATK',
    multiplier: params.isBoss ? 1.55 : 1.15,
    targetType: params.isBoss ? 'ALL_ENEMIES' : 'SINGLE_ENEMY',
    cooldown: params.isBoss ? 4 : 5,
    energyGain: 24,
    statusEffects: [{ type: 'ATK_UP', duration: 2, value: 0.14, chance: 0.85, applyTo: 'SELF' }],
  };

  const enemyClass: RpgClass =
    role === 'Tank'
      ? 'Defender'
      : role === 'Healer' || role === 'Support'
        ? 'Support'
        : role === 'Debuffer'
          ? 'Debuffer'
          : params.attackType === 'Ranged'
            ? 'Mage'
            : 'Warrior';

  return {
    id: params.id,
    name: params.id,
    nameThai: params.nameThai,
    rarity: params.rarity,
    element: rpgElement,
    role,
    rpgClass: enemyClass,
    isEnemy: true,
    isBoss: Boolean(params.isBoss),
    stats: {
      hp: params.hp,
      atk: params.atk,
      def: params.def,
      spd: params.spd,
      critRate: params.critRate,
      critDmg: params.critDmg,
    },
    skills: {
      basicAttack: {
        id: `${params.id}_basic`,
        name: 'Enemy Strike',
        nameThai: 'โจมตีพื้นฐาน',
        descriptionThai: 'โจมตีฮีโร่แนวหน้า',
        scalingStat: 'ATK',
        multiplier: 1.0,
        targetType: 'SINGLE_ENEMY',
        energyGain: 22,
        statusEffects: params.isBoss ? [{ ...elemStatus, chance: 0.35 }] : [],
      },
      activeSkill1: enemyActive1,
      activeSkill: enemyActive1,
      activeSkill2: enemyActive2,
      ultimate: {
        id: `${params.id}_ult`,
        name: 'Enemy Calamity Ultimate',
        nameThai: params.ultimateNameThai ?? 'ท่าไม้ตายทำลายล้าง',
        descriptionThai: 'ปลดปล่อยพลังทำลายล้างใส่ฝ่ายฮีโร่ทั้งหมด',
        scalingStat: 'ATK',
        multiplier: ultMult,
        targetType: 'ALL_ENEMIES',
        energyCost: 100,
        defIgnore: params.isBoss ? 0.15 : 0,
        statusEffects: [
          elemStatus,
          ...(params.isBoss
            ? [{ type: 'ATK_UP' as const, duration: 2, value: 0.15, chance: 0.8, applyTo: 'SELF' as const }]
            : []),
        ],
      },
      passive: {
        id: `${params.id}_passive`,
        name: params.isBoss ? 'Boss Presence' : 'Enemy Instinct',
        nameThai: params.isBoss ? 'แรงกดดันจอมบอส' : 'สัญชาตญาณอสูร',
        descriptionThai: params.isBoss
          ? 'เริ่มการต่อสู้เพิ่ม DEF_UP +12% ให้ตนเอง'
          : 'เพิ่มพลังโจมตีเล็กน้อยเมื่อศัตรูเกราะแตก',
        trigger: params.isBoss ? 'onBattleStart' : 'onAttack',
        statusEffects: params.isBoss
          ? [{ type: 'DEF_UP', duration: 2, value: 0.12, chance: 1.0, applyTo: 'SELF' }]
          : [],
      },
    },
    spriteRow: params.spriteRow,
    attackType: params.attackType,
    projectileStyle: params.projectileStyle,
    accentHex: params.accentHex,
    secondaryHex: params.accentHex,
    legacyElement: params.element,
    bossMechanics: params.bossMechanics,
  };
}

/** Pre-registered Enemy, Boss, Elemental Raid Boss, and World Boss CharacterData entries */
export const ENEMY_CHARACTER_DATA: Record<string, CharacterData> = (() => {
  const map: Record<string, CharacterData> = {};

  ENEMY_TEMPLATES.forEach((tpl, idx) => {
    const id = `enemy_tpl_${idx}`;
    map[id] = buildEnemyCharacterData({
      id,
      nameThai: tpl.nameThai,
      rarity: 'R',
      element: tpl.element,
      rpgElement: tpl.nameThai.includes('สายฟ้า') ? 'Lightning' : tpl.element,
      isBoss: false,
      spriteRow: tpl.spriteRow,
      attackType: tpl.attackType,
      projectileStyle: tpl.projectileStyle,
      accentHex: tpl.accentHex,
      hp: 340,
      atk: 44,
      def: 18,
      spd: 82,
      critRate: 0.08,
      critDmg: 1.45,
    });
  });

  BOSS_TEMPLATES.forEach((boss, idx) => {
    const id = `boss_tpl_${idx}`;
    map[id] = buildEnemyCharacterData({
      id,
      nameThai: boss.nameThai,
      rarity: 'SSR',
      element: boss.element,
      isBoss: true,
      spriteRow: boss.spriteRow,
      attackType: boss.attackType,
      projectileStyle: boss.projectileStyle,
      accentHex: boss.accentHex,
      hp: 1450,
      atk: 98,
      def: 42,
      spd: 88,
      critRate: 0.15,
      critDmg: 1.6,
      ultimateMultiplier: 1.8,
    });
  });

  (Object.keys(ELEMENTAL_RAID_BOSSES) as ElementType[]).forEach((el) => {
    const raid = ELEMENTAL_RAID_BOSSES[el];
    const id = `raid_boss_${el}`;
    map[id] = buildEnemyCharacterData({
      id,
      nameThai: raid.bossNameThai,
      rarity: 'UR',
      element: el,
      isBoss: true,
      spriteRow: raid.spriteRow,
      attackType: raid.attackType,
      projectileStyle: raid.projectileStyle,
      accentHex: raid.accentHex,
      hp: raid.baseHP,
      atk: raid.baseATK,
      def: raid.baseDEF,
      spd: raid.baseSPD,
      critRate: 0.16,
      critDmg: 1.65,
      ultimateNameThai: raid.skill3.nameThai,
      ultimateMultiplier: 2.35,
    });
  });

  // Phase 4: 5 Distinct Boss Raid Encounters with Data-Driven Mechanics
  map.raid_boss_dragon = buildEnemyCharacterData({
    id: 'raid_boss_dragon',
    nameThai: 'มังกรเพลิงพิโรธ อิ๊กนิส',
    rarity: 'UR',
    element: 'Fire',
    role: 'Main DPS',
    isBoss: true,
    spriteRow: 14,
    attackType: 'Melee',
    projectileStyle: 'None',
    accentHex: '#F97316',
    hp: 9800,
    atk: 410,
    def: 110,
    spd: 102,
    critRate: 0.18,
    critDmg: 1.7,
    ultimateNameThai: 'มังกรพิโรธ: ลมหายใจอัคคี',
    ultimateMultiplier: 2.45,
    bossMechanics: [
      {
        id: 'DRAGON_CHARGE_BREATH',
        nameThai: 'ชาร์จลมหายใจมังกร',
        summaryThai: 'ชาร์จพลังล่วงหน้า 1 เทิร์น แล้วปล่อยไฟ AoE + เผาไหม้ BURN รุนแรงทั้งทีม',
        counterTipThai: 'เตรียมโล่ SHIELD หรือเก็บฮีลไว้ใช้ในเทิร์นถัดไปทันทีที่ขึ้นเตือน',
        threshold: 1,
        accentHex: '#F97316',
      },
    ],
  });

  map.raid_boss_golem = buildEnemyCharacterData({
    id: 'raid_boss_golem',
    nameThai: 'โกเลมศิลาอมตะ ไททัน',
    rarity: 'UR',
    element: 'Wind',
    role: 'Tank',
    isBoss: true,
    spriteRow: 13,
    attackType: 'Melee',
    projectileStyle: 'None',
    accentHex: '#F59E0B',
    hp: 12400,
    atk: 365,
    def: 165,
    spd: 86,
    critRate: 0.14,
    critDmg: 1.6,
    ultimateNameThai: 'พสุธาถล่มปฐพี',
    ultimateMultiplier: 2.15,
    bossMechanics: [
      {
        id: 'GOLEM_STONE_ARMOR',
        nameThai: 'เกราะศิลา (-65% DMG)',
        summaryThai: 'ลดดาเมจที่ได้รับ 65% ตลอดเวลา จนกว่าจะติดดีบัฟ DEF_DOWN (เกราะแตก +25% DMG)',
        counterTipThai: 'ใช้สกิลลดเกราะ DEF_DOWN เพื่อทำลายเกราะศิลา',
        threshold: 0.65,
        accentHex: '#D97706',
      },
    ],
  });

  map.raid_boss_phantom = buildEnemyCharacterData({
    id: 'raid_boss_phantom',
    nameThai: 'ภูตเงาลวงตา น็อกทิส',
    rarity: 'UR',
    element: 'Dark',
    role: 'Sub DPS',
    isBoss: true,
    spriteRow: 3,
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#A855F7',
    hp: 10800,
    atk: 455,
    def: 120,
    spd: 118,
    critRate: 0.24,
    critDmg: 1.75,
    ultimateNameThai: 'คมมีดมายาราตรี',
    ultimateMultiplier: 2.25,
    bossMechanics: [
      {
        id: 'PHANTOM_EVASION',
        nameThai: 'เงาหลบหลีก (หลบโจมตีเดี่ยว)',
        summaryThai: 'มีโอกาสหลบ 40% หรือลดดาเมจ 45% ต่อสกิลเป้าหมายเดี่ยว · แพ้ทางสกิล AoE และ SHOCK (+35% DMG)',
        counterTipThai: 'เน้นสกิลโจมตีหมู่ (ALL_ENEMIES) หรือแปะสถานะ SHOCK',
        threshold: 0.4,
        accentHex: '#A855F7',
      },
    ],
  });

  map.raid_boss_ancient_king = buildEnemyCharacterData({
    id: 'raid_boss_ancient_king',
    nameThai: 'ราชันย์โบราณ เซราฟิม',
    rarity: 'SECRET',
    element: 'Light',
    role: 'Main DPS',
    isBoss: true,
    spriteRow: 10,
    attackType: 'Ranged',
    projectileStyle: 'LightningBolt',
    accentHex: '#FACC15',
    hp: 14500,
    atk: 495,
    def: 145,
    spd: 112,
    critRate: 0.22,
    critDmg: 1.8,
    ultimateNameThai: 'พระอาญาแห่งราชันย์นิรันดร์',
    ultimateMultiplier: 2.55,
    bossMechanics: [
      {
        id: 'ANCIENT_KING_PHASE_SHIFT',
        nameThai: 'ราชันย์คลั่ง (เปลี่ยนเฟส <50% HP)',
        summaryThai: 'เมื่อ HP ต่ำกว่า 50% ล้างดีบัฟทั้งหมด บัฟ ATK+SPD และปล่อยท่าหมู่มหาประลัย',
        counterTipThai: 'เร่งปิดฉากหรือเตรียมดีบัฟ/โล่ชุดใหม่หลังบอสเข้าเฟส 2',
        threshold: 0.5,
        accentHex: '#E879F9',
      },
    ],
  });

  map.raid_boss_void_beast = buildEnemyCharacterData({
    id: 'raid_boss_void_beast',
    nameThai: 'อสูรมิติสุญญตา ออบลิเวียน',
    rarity: 'SECRET',
    element: 'Water',
    role: 'Debuffer',
    isBoss: true,
    spriteRow: 7,
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#EC4899',
    hp: 16800,
    atk: 520,
    def: 155,
    spd: 114,
    critRate: 0.22,
    critDmg: 1.85,
    ultimateNameThai: 'กลืนกินห้วงอเวจี (Void Cataclysm)',
    ultimateMultiplier: 2.5,
    bossMechanics: [
      {
        id: 'VOID_BEAST_CORRUPTION',
        nameThai: 'อสูรสุญญตา (สะสมดีบัฟ DoT)',
        summaryThai: 'โจมตีแปะ BURN, ATK_DOWN และ STUN ต่อเนื่อง กดดันแนวหน้าและจังหวะเทิร์น',
        counterTipThai: 'พกฮีลเลอร์/ตัวล้างดีบัฟ หรือเร่งเบิร์สดาเมจด้วยคริติคอล',
        threshold: 0.35,
        accentHex: '#EC4899',
      },
    ],
  });

  map.world_boss_colossus = buildEnemyCharacterData({
    id: 'world_boss_colossus',
    nameThai: WORLD_BOSS_CONFIG.nameThai,
    rarity: 'SECRET',
    element: 'Dark',
    role: 'Main DPS',
    isBoss: true,
    spriteRow: 3,
    attackType: 'Ranged',
    projectileStyle: 'EnergyOrb',
    accentHex: '#C026D3',
    hp: WORLD_BOSS_CONFIG.defaultMaxHp,
    atk: 1980,
    def: 175,
    spd: 112,
    critRate: 0.24,
    critDmg: 1.85,
    ultimateNameThai: 'อุกกาบาตกลืนดารา (Abyssal Meteor)',
    ultimateMultiplier: 3.5,
  });

  return map;
})();

/** Unified lookup across all playable heroes and enemy templates */
export const CHARACTER_DATABASE: Record<string, CharacterData> = {
  ...HERO_CHARACTER_DATA,
  ...ENEMY_CHARACTER_DATA,
};

export function getCharacterData(id: string): CharacterData | undefined {
  return CHARACTER_DATABASE[id];
}
