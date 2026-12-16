import {
  PixelCanvas32,
  ANIME_SKIN,
  getPoseOffsets,
  drawSideProfileHead,
  drawSideProfileEyes,
  drawStaggeredLegs,
  drawSideProfileTorso,
  drawLeadArmRight,
  drawRearArmLeft,
  drawSweptCapeLeft,
  drawSideKatana,
  drawSideEnergyOrb,
  type CompiledSprite,
  type SpritePose,
} from './pixelEngine';

const heroSpriteCache = new Map<string, CompiledSprite>();

// =========================================================================
// ALL 14 HEROES AUTHORED IN 3/4 SIDE-PROFILE ACTION STANCE FACING RIGHT
// WITH 4-STATE ANIMATION POSES:
// - idle0 / idle1: subtle 2-frame breathing/bobbing stance (feet planted)
// - windup: weapon/arms pulled back or raised to cast
// - attack: forward lunge with lead arm/weapon fully extended right
// =========================================================================

// 1. BLINDFOLDED SORCERER (จอมเวทย์ปิดตา - ssr_blindfold_mage)
function buildBlindfoldMage(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraPx(5, 13 + oy, '#38BDF8');
  c.auraPx(6, 16 + oy, '#A855F7');
  c.auraPx(25, 10 + oy, '#C084FC');

  drawStaggeredLegs(c, '#1C223A', '#111629', '#0F1322', '#3B486E', ox, pose);
  drawSideProfileTorso(c, '#1B223C', '#101528', '#334168', '#0C1020', '#273254', ox, oy);
  c.rect(11 + ox, 15 + oy, 7, 2, '#1B223C');
  c.px(13 + ox, 15 + oy, '#3E4F7D');
  c.px(17 + ox, 15 + oy, '#475569');
  c.px(16 + ox, 17 + oy, '#E2E8F0');

  drawRearArmLeft(c, '#101528', '#1B223C', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#1B223C', '#334168', ANIME_SKIN.base, ox, pose, oy);

  drawSideProfileHead(c, ox, oy);
  c.px(17 + ox, 14 + oy, '#8D5242');
  c.px(18 + ox, 14 + oy, '#7C4A3A');

  const blindfold = [
    '..ddffddddfd',
    'tdddddfddddd',
    '.t.ddffdddd.',
  ];
  c.stamp(8 + ox, 10 + oy, blindfold, {
    d: '#171B2C',
    f: '#3D4866',
    t: '#111424',
  });

  const sweptWhiteHair = [
    '..h...hh..h....',
    '.hh..hhhh.hh...',
    'hbbhhbbbbhbbh..',
    '.sbbbbbbbbbbbh.',
    'ssbbbbhbbhbbbhs',
    'ssbbbbbbbbbbbbs',
    '.sssbbssbbbbss.',
    '..sss..sbbb....',
    '...ss..........',
  ];
  c.stamp(6 + ox, 1 + oy, sweptWhiteHair, {
    h: '#FFFFFF',
    b: '#E2E8F0',
    s: '#94A3B8',
  });

  drawSideEnergyOrb(c, '#A855F7', '#38BDF8', '#FFFFFF', ox, pose, oy);
  if (isAttack) {
    c.glowPx(25 + ox, 14, '#38BDF8');
    c.glowPx(30, 16, '#F43F5E');
    c.glowPx(28, 20, '#C084FC');
  }
}

// 2. BALD CAPED HERO (ฮีโร่หมัดเดียว - ssr_one_punch_hero)
function buildOnePunchHero(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#F1F5F9', '#94A3B8', '#FFFFFF', ox, pose, oy);
  drawStaggeredLegs(c, '#EAB308', '#B45309', '#DC2626', '#F87171', ox, pose);
  drawSideProfileTorso(c, '#FACC15', '#CA8A04', '#FEF08A', '#FACC15', '#1E293B', ox, oy);
  c.rect(11 + ox, 16 + oy, 7, 1, '#FFFFFF');
  c.px(15 + ox, 17 + oy, '#1E293B');
  c.rect(15 + ox, 21 + oy, 2, 1, '#FBBF24');

  drawRearArmLeft(c, '#CA8A04', '#FACC15', '#DC2626', ox, pose, oy);

  if (isWindup) {
    // Coiled back Serious Punch cocked at the hip/shoulder!
    c.rect(8 + ox, 16 + oy, 4, 2, '#FACC15');
    c.rect(5 + ox, 15 + oy, 4, 4, '#DC2626');
    c.rect(6 + ox, 15 + oy, 2, 1, '#FCA5A5');
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(16 + ox, 17 + oy, 4 + reach, 2, '#FACC15');
    c.rect(17 + ox, 17 + oy, 3 + reach, 1, '#FEF08A');
    c.rect(20 + ox + reach, 16 + oy, 4, 4, '#DC2626');
    c.rect(21 + ox + reach, 16 + oy, 2, 1, '#FCA5A5');
    c.rect(20 + ox + reach, 19 + oy, 4, 1, '#991B1B');
    if (isAttack) {
      c.line(25 + ox + reach, 15, 31, 13, '#FACC15', 'glow');
      c.line(25 + ox + reach, 18, 31, 18, '#FFFFFF', 'glow');
      c.line(25 + ox + reach, 21, 31, 23, '#EF4444', 'glow');
    }
  }

  const baldDome = [
    '...bbhh...',
    '..sbbhhhb.',
    '.sbbbhhbb.',
    '.sbbbbbhb.',
  ];
  c.stamp(10 + ox, 4 + oy, baldDome, {
    b: ANIME_SKIN.base,
    s: ANIME_SKIN.shadow,
    h: '#FFFFFF',
  });
  drawSideProfileHead(c, ox, oy);
  c.rect(11 + ox, 8 + oy, 8, 2, ANIME_SKIN.base);
  c.px(11 + ox, 8 + oy, ANIME_SKIN.shadow);
  c.px(17 + ox, 6 + oy, '#FFFFFF');
  c.px(18 + ox, 7 + oy, '#FFF7ED');

  drawSideProfileEyes(c, '#1E293B', ox, oy, { deadpan: true });
}

// 3. STRAW-HAT FIGHTER (โจรสลัดหมวกฟาง - r_strawhat_pirate)
function buildStrawhatPirate(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawStaggeredLegs(c, '#2563EB', '#1D4ED8', '#A16207', '#FDE68A', ox, pose);
  c.rect(9 + ox, 24, 3, 1, '#F8FAFC');
  c.rect(16 + ox + (isAttack ? 2 : 0), 24, 3, 1, '#F8FAFC');

  drawSideProfileTorso(c, '#DC2626', '#991B1B', '#F87171', ANIME_SKIN.base, '#FACC15', ox, oy);
  c.px(14 + ox, 18 + oy, '#FACC15');
  c.px(14 + ox, 20 + oy, '#FACC15');

  drawRearArmLeft(c, ANIME_SKIN.shadow, ANIME_SKIN.base, ANIME_SKIN.base, ox, pose, oy);

  if (isWindup) {
    // Stretched fist pulled far back-left ready to snap forward!
    c.rect(5 + ox, 17 + oy, 6, 2, ANIME_SKIN.base);
    c.rect(3 + ox, 16 + oy, 3, 3, '#B91C1C');
    c.glowRect(2 + ox, 15 + oy, 5, 5, '#EF4444');
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(16 + ox, 17 + oy, 5 + reach, 2, ANIME_SKIN.base);
    c.rect(17 + ox, 17 + oy, 4 + reach, 1, ANIME_SKIN.highlight);
    c.rect(21 + ox + reach, 16 + oy, 3, 3, '#B91C1C');
    c.px(22 + ox + reach, 16 + oy, '#FCA5A5');
    c.glowRect(20 + ox + reach, 15 + oy, 5, 5, '#EF4444');
    if (isAttack) {
      c.line(25 + ox + reach, 17, 31, 17, '#FACC15', 'glow');
    }
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#1E293B', ox, oy, { fierce: true, grin: true });
  c.px(15 + ox, 13 + oy, '#7C2D12');

  c.stamp(7 + ox, 7 + oy, [
    '.bb..bbb..bb',
    'bb...b.b...b',
    'b...........',
  ], { b: '#171724' });

  const strawHat = [
    '....hhhhh......',
    '..hhbbbbbhh....',
    '.sbbbbbbbbbs...',
    '.srrrrrrrrrs...',
    'ssbbbbbbbbbbbss',
    '.ssbsssssssbss.',
  ];
  c.stamp(6 + ox, 2 + oy, strawHat, {
    h: '#FEF08A',
    b: '#F59E0B',
    s: '#B45309',
    r: '#DC2626',
  });
}

// 4. WATER SWORDSMAN (นักดาบปราณวารี - sr_water_swordsman)
function buildWaterSwordsman(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraPx(5, 19 + oy, '#38BDF8');
  c.auraPx(6, 17 + oy, '#7DD3FC');
  c.auraPx(4, 21 + oy, '#0EA5E9');

  drawStaggeredLegs(c, '#171923', '#0D0F18', '#E2E8F0', '#FFFFFF', ox, pose);
  drawSideProfileTorso(c, '#1E2233', '#111422', '#333C57', '#1E2233', '#F8FAFC', ox, oy);

  const haoriBack = [
    '...gkgkg',
    '..kgkgkg',
    '.gkgkgkg',
    'kgkgkgkg',
    'gkgkgkg.',
    'kgkgkg..',
    'gkgk....',
  ];
  c.stamp(5 + ox, 16 + oy, haoriBack, {
    g: '#10B981',
    k: '#111827',
  });
  c.stamp(16 + ox, 17 + oy, [
    'gk',
    'kg',
    'gk',
    'kg',
  ], {
    g: '#34D399',
    k: '#111827',
  });

  drawRearArmLeft(c, '#111827', '#10B981', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#10B981', '#34D399', ANIME_SKIN.base, ox, pose, oy);
  drawSideKatana(c, '#38BDF8', '#E0F2FE', '#1E293B', '#38BDF8', ox, pose, oy);

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#9F1239', ox, oy, { fierce: true });
  c.px(16 + ox, 9 + oy, '#9F1239');
  c.px(17 + ox, 9 + oy, '#BE123C');
  c.px(10 + ox, 13 + oy, '#FFFFFF');
  c.px(10 + ox, 14 + oy, '#EF4444');

  const hair = [
    '..s..hh..h....',
    '.sshhbbhhbh...',
    'sbbbbbbbbbbh..',
    'ssbbbssbbbbbh.',
    '.ssbb.sbb..bb.',
    '..sss..sb.....',
    '...ss.........',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    s: '#1D1220',
    b: '#4C1D2D',
    h: '#9F1239',
  });
}

// 5. GOLDEN-HAIRED WARRIOR (นักรบผมทองร่างเทพ - ur_golden_warrior)
function buildGoldenWarrior(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack, isWindup } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraRect(4, 6 + oy, 2, 18, '#FACC15');
  c.auraRect(23, 7 + oy, 2, 15, '#FACC15');
  c.auraPx(5, 4 + oy, '#FEF08A');
  c.auraPx(22, 5 + oy, '#FEF08A');
  c.auraPx(3, 14 + oy, '#F59E0B');

  drawStaggeredLegs(c, '#EA580C', '#C2410C', '#1D4ED8', '#FACC15', ox, pose);
  drawSideProfileTorso(c, '#F97316', '#C2410C', '#FDBA74', '#1D4ED8', '#1D4ED8', ox, oy);

  if (isWindup) {
    // Classic cupped two-hand Kamehameha charge pose at hip!
    c.rect(9 + ox, 17 + oy, 4, 3, '#F97316');
    c.rect(7 + ox, 18 + oy, 3, 2, '#1D4ED8');
    c.oval(11 + ox, 18 + oy, 3, 3, '#0EA5E9', 'glow');
    c.oval(11 + ox, 18 + oy, 2, 2, '#7DD3FC', 'body');
    c.px(11 + ox, 18 + oy, '#FFFFFF');
  } else {
    drawRearArmLeft(c, '#C2410C', '#F97316', '#1D4ED8', ox, pose, oy);
    drawLeadArmRight(c, '#F97316', '#FDBA74', '#1D4ED8', ox, pose, oy);
    c.px(21 + ox + (isAttack ? 3 : 0), 17 + oy, ANIME_SKIN.base);
    drawSideEnergyOrb(c, '#0EA5E9', '#7DD3FC', '#FFFFFF', ox, pose, oy);
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#22D3EE', ox, oy, { fierce: true, glowing: true });

  const goldenSpikes = [
    '...h..h..h....',
    '.h.hh.hh.hh...',
    'hhbbbbbbbhh...',
    '.hbbbhbbbbbh..',
    'sbbbhbbbbhbbh.',
    'ssbbbbbbbbbbh.',
    '.ssbsssbbssbs.',
    '..ss...sb.....',
  ];
  c.stamp(6 + ox, oy, goldenSpikes, {
    h: '#FEF9C3',
    b: '#FACC15',
    s: '#CA8A04',
  });
}

// 6. CURSE KING (ราชันย์คำสาป - ssr_curse_king)
function buildCurseKing(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraPx(5, 14 + oy, '#E11D48');
  c.auraPx(4, 17 + oy, '#881337');
  c.auraPx(25, 11 + oy, '#F43F5E');

  drawStaggeredLegs(c, '#1C1917', '#0C0A09', '#4C0519', '#E11D48', ox, pose);
  drawSideProfileTorso(c, '#F8FAFC', '#CBD5E1', '#FFFFFF', '#9F1239', '#1E1B2E', ox, oy);
  c.line(12 + ox, 16 + oy, 16 + ox, 20 + oy, '#E11D48');

  drawRearArmLeft(c, '#CBD5E1', '#F8FAFC', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#F8FAFC', '#FFFFFF', ANIME_SKIN.base, ox, pose, oy);

  if (isWindup) {
    // Hand sign raised with cursed crimson sparks
    c.glowPx(14 + ox, 10 + oy, '#F43F5E');
    c.glowPx(17 + ox, 10 + oy, '#FFFFFF');
  } else {
    const reach = isAttack ? 3 : 0;
    c.line(22 + ox + reach, 15 + oy, 30, 12 + oy, '#F43F5E', 'glow');
    c.line(22 + ox + reach, 18 + oy, 31, 17 + oy, '#FFFFFF', 'glow');
    c.line(22 + ox + reach, 20 + oy, 30, 22 + oy, '#E11D48', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#EF4444', ox, oy, { fierce: true, glowing: true, grin: true });
  c.px(16 + ox, 9 + oy, '#18181B');
  c.px(13 + ox, 13 + oy, '#18181B');
  c.px(14 + ox, 13 + oy, '#18181B');

  const hair = [
    '..h..hh..h....',
    '.hbbhbbhbbh...',
    'hbbbbbbbbbbh..',
    'ssbbbbhhbbbh..',
    '.ssbbssbbssb..',
    '..ss..........',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    h: '#FDA4AF',
    b: '#FB7185',
    s: '#BE123C',
  });
}

// 7. SUN GOD CAPTAIN (กัปตันร่างเทพตะวัน - ur_sun_captain)
function buildSunCaptain(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  const clouds = [
    '...gggggg.....',
    '.ggwwwwwwgg...',
    'gww......wwg..',
    'gw........wwg.',
    '.gw........wg.',
  ];
  c.stamp(5 + ox, 10 + oy, clouds, { w: '#FFFFFF', g: '#FDE047' }, 'aura');
  c.oval(6 + ox, 14 + oy, 2, 2, '#FFFFFF', 'body');
  c.oval(22 + ox, 13 + oy, 2, 2, '#FEF9C3', 'body');

  drawStaggeredLegs(c, '#F8FAFC', '#CBD5E1', '#F59E0B', '#FEF08A', ox, pose);
  drawSideProfileTorso(c, '#FFFFFF', '#CBD5E1', '#FEF9C3', ANIME_SKIN.base, '#F59E0B', ox, oy);

  drawRearArmLeft(c, '#E2E8F0', '#FFFFFF', '#FFFFFF', ox, pose, oy);

  if (isWindup) {
    // Giant golden sun fist hoisted overhead ready to slam!
    c.rect(11 + ox, 11 + oy, 3, 5, '#FFFFFF');
    c.rect(9 + ox, 6 + oy, 6, 5, '#FFFFFF');
    c.rect(10 + ox, 7 + oy, 4, 2, '#FEF08A');
    c.glowRect(8 + ox, 5 + oy, 8, 7, '#FACC15');
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(16 + ox, 17 + oy, 4 + reach, 2, '#FFFFFF');
    c.rect(20 + ox + reach, 15 + oy, 5, 5, '#FFFFFF');
    c.rect(21 + ox + reach, 16 + oy, 3, 2, '#FEF08A');
    c.rect(20 + ox + reach, 19 + oy, 5, 1, '#F59E0B');
    c.glowRect(19 + ox + reach, 14 + oy, 7, 7, '#FACC15');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#F43F5E', ox, oy, { glowing: true, grin: true });

  const flameWhiteHair = [
    '..h..hh..h....',
    '.hhbbhhbbhh...',
    'hbbbbbbbbbbh..',
    'sbbbhhbbhhbbh.',
    '.sbbbbbbbbbbh.',
    '..ssb..sbb..s.',
  ];
  c.stamp(6 + ox, 1 + oy, flameWhiteHair, {
    h: '#FFFFFF',
    b: '#F1F5F9',
    s: '#CBD5E1',
  });
}

// 8. CRESCENT MOON REAPER (ยมทูตดาบจันทร์เสี้ยว - ssr_crescent_reaper)
function buildCrescentReaper(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#18181B', '#09090B', '#3F3F46', ox, pose, oy);
  drawStaggeredLegs(c, '#18181B', '#09090B', '#F8FAFC', '#E11D48', ox, pose);
  drawSideProfileTorso(c, '#18181B', '#09090B', '#3F3F46', '#E11D48', '#F8FAFC', ox, oy);
  c.line(11 + ox, 17 + oy, 17 + ox, 21 + oy, '#F8FAFC');

  drawRearArmLeft(c, '#09090B', '#27272A', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#18181B', '#3F3F46', ANIME_SKIN.base, ox, pose, oy);

  if (isWindup) {
    // Massive black cleaver swung behind shoulder!
    c.rect(12 + ox, 11 + oy, 2, 2, '#E11D48');
    c.line(11 + ox, 10 + oy, 2 + ox, 3 + oy, '#18181B');
    c.line(12 + ox, 9 + oy, 3 + ox, 2 + oy, '#E2E8F0');
    c.line(10 + ox, 11 + oy, 1 + ox, 4 + oy, '#F43F5E', 'glow');
  } else if (isAttack) {
    c.rect(20 + ox, 17, 3, 2, '#E11D48');
    c.rect(23 + ox, 15, 8, 4, '#18181B');
    c.rect(23 + ox, 15, 8, 1, '#E2E8F0');
    c.line(23 + ox, 14, 31, 12, '#F43F5E', 'glow');
    c.line(23 + ox, 19, 31, 21, '#E11D48', 'glow');
  } else {
    c.rect(20 + ox, 18 + oy, 2, 2, '#E11D48');
    c.line(22 + ox, 17 + oy, 29, 8 + oy, '#18181B');
    c.line(23 + ox, 17 + oy, 30, 9 + oy, '#18181B');
    c.line(22 + ox, 16 + oy, 28, 7 + oy, '#E2E8F0');
    c.line(24 + ox, 16 + oy, 30, 8 + oy, '#F43F5E', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#D97706', ox, oy, { fierce: true });

  const hair = [
    '..h..hh..h....',
    '.hbbhbbhbbh...',
    'hbbbbbbbbbbh..',
    'sbbbbhhbbbbbh.',
    '.ssbb.sbb..bb.',
    '..ss..........',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    h: '#FDBA74',
    b: '#F97316',
    s: '#C2410C',
  });
}

// 9. THREE-SWORD MASTER (นักดาบสามดาบ - sr_three_sword_master)
function buildThreeSwordMaster(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawStaggeredLegs(c, '#14532D', '#052E16', '#0F172A', '#10B981', ox, pose);
  drawSideProfileTorso(c, '#065F46', '#064E3B', '#10B981', '#052E16', '#34D399', ox, oy);
  c.rect(11 + ox, 20 + oy, 7, 2, '#22C55E');

  drawRearArmLeft(c, '#064E3B', '#065F46', ANIME_SKIN.base, ox, pose, oy);
  c.line(8 + ox, 18 + oy, 2, 11 + oy, '#E2E8F0');
  c.line(7 + ox, 18 + oy, 1, 12 + oy, '#34D399', 'glow');

  drawLeadArmRight(c, '#065F46', '#10B981', ANIME_SKIN.base, ox, pose, oy);
  drawSideKatana(c, '#E2E8F0', '#FFFFFF', '#F59E0B', '#10B981', ox, pose, oy);

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#1E293B', ox, oy, { fierce: true });
  c.px(14 + ox, 10 + oy, '#64748B');

  // Mouth Katana
  c.rect(17 + ox, 14 + oy, 3, 1, '#FFFFFF');
  c.rect(20 + ox, 13 + oy, 1, 3, '#F59E0B');
  c.line(21 + ox, 14 + oy, 29, 14 + oy, '#E2E8F0');
  c.line(21 + ox, 13 + oy, 29, 13 + oy, '#34D399', 'glow');

  const hair = [
    '..h.hhh.h...',
    '.hbbbbbbbh..',
    'hbbbbhbbbbh.',
    'sbbbbbbbbbs.',
    '.ssb.sbb.sb.',
  ];
  c.stamp(8 + ox, 3 + oy, hair, {
    h: '#6EE7B7',
    b: '#10B981',
    s: '#047857',
  });
}

// 10. THUNDER SLAYER (นักล่าอสูรสายฟ้า - sr_thunder_slayer)
function buildThunderSlayer(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraPx(5, 14 + oy, '#FEF08A');
  c.auraPx(25, 20 + oy, '#FACC15');

  drawStaggeredLegs(c, '#1E1B2E', '#0F0E18', '#FACC15', '#FEF08A', ox, pose);
  drawSideProfileTorso(c, '#FACC15', '#EA580C', '#FEF08A', '#1E1B2E', '#F8FAFC', ox, oy);
  drawSweptCapeLeft(c, '#FACC15', '#EA580C', '#FEF08A', ox, pose, oy);
  c.px(7 + ox, 19 + oy, '#FFFFFF');
  c.px(12 + ox, 18 + oy, '#FFFFFF');
  c.px(16 + ox, 20 + oy, '#FFFFFF');

  drawRearArmLeft(c, '#EA580C', '#FACC15', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#FACC15', '#FEF08A', ANIME_SKIN.base, ox, pose, oy);
  drawSideKatana(c, '#FACC15', '#FFFFFF', '#EA580C', '#FEF08A', ox, pose, oy);

  if (!isWindup) {
    c.line(24 + ox, 12 + oy, 27 + ox, 14 + oy, '#FEF08A', 'glow');
    c.line(27 + ox, 14 + oy, 30, 11 + oy, '#FACC15', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#D97706', ox, oy, { fierce: true });

  const hair = [
    '..hhhhhhh...',
    '.hbbbbbbbh..',
    'hbbbbbbbbbh.',
    'sbbbbbhhbbbs',
    'osbb.sbb.sbo',
    '.oo.........',
  ];
  c.stamp(8 + ox, 3 + oy, hair, {
    h: '#FEF9C3',
    b: '#FACC15',
    s: '#F59E0B',
    o: '#EA580C',
  });
}

// 11. ALCHEMIST ARM (นักแปรธาตุแขนกล - sr_alchemist_arm)
function buildAlchemistArm(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#DC2626', '#991B1B', '#F87171', ox, pose, oy);
  drawStaggeredLegs(c, '#18181B', '#09090B', '#27272A', '#DC2626', ox, pose);
  drawSideProfileTorso(c, '#DC2626', '#991B1B', '#F87171', '#18181B', '#3F3F46', ox, oy);
  c.px(14 + ox, 21 + oy, '#FACC15');

  drawRearArmLeft(c, '#991B1B', '#DC2626', ANIME_SKIN.base, ox, pose, oy);

  if (isWindup) {
    // Clapping automail hands together in front of chest for Alchemy transmutation!
    c.rect(14 + ox, 14 + oy, 4, 3, '#94A3B8');
    c.rect(15 + ox, 14 + oy, 3, 1, '#F8FAFC');
    drawSideEnergyOrb(c, '#F97316', '#FACC15', '#FFFFFF', ox, pose, oy);
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(16 + ox, 17 + oy, 6 + reach, 2, '#94A3B8');
    c.rect(17 + ox, 17 + oy, 5 + reach, 1, '#F8FAFC');
    c.px(19 + ox, 18 + oy, '#475569');
    drawSideEnergyOrb(c, '#F97316', '#FACC15', '#FFFFFF', ox, pose, oy);
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#D97706', ox, oy, { fierce: true });

  const hair = [
    '.....h.......',
    '....hb.......',
    '..hhbbhh.....',
    '.hbbbbbbbh...',
    'sbbbbhbbbbs..',
    'ssbb.sbb.bbs.',
    'sss..........',
    'ss...........',
    's............',
  ];
  c.stamp(8 + ox, 1 + oy, hair, {
    h: '#FEF08A',
    b: '#FACC15',
    s: '#CA8A04',
  });
}

// 12. ORANGE FOX NINJA (นินจาจิ้งจอกส้ม - r_orange_fox_ninja)
function buildOrangeFoxNinja(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawStaggeredLegs(c, '#F97316', '#C2410C', '#1E293B', '#64748B', ox, pose);
  c.px(17 + ox + (isAttack ? 2 : 0), 25, '#F8FAFC');

  drawSideProfileTorso(c, '#F97316', '#EA580C', '#FDBA74', '#1E293B', '#1E293B', ox, oy);
  c.rect(11 + ox, 16 + oy, 7, 2, '#1E293B');
  c.px(16 + ox, 18 + oy, '#F8FAFC');

  drawRearArmLeft(c, '#1E293B', '#F97316', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#F97316', '#FDBA74', ANIME_SKIN.base, ox, pose, oy);
  drawSideEnergyOrb(c, '#34D399', '#38BDF8', '#FFFFFF', ox, pose, oy);

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#38BDF8', ox, oy, { fierce: true, grin: true });
  c.px(13 + ox, 13 + oy, '#B45309');
  c.px(14 + ox, 13 + oy, '#B45309');

  c.rect(10 + ox, 8 + oy, 10, 2, '#1E293B');
  c.rect(15 + ox, 8 + oy, 5, 2, '#CBD5E1');
  c.rect(16 + ox, 8 + oy, 3, 1, '#FFFFFF');
  c.line(9 + ox, 9 + oy, 5 + ox, 11 + oy, '#1E293B');
  c.line(9 + ox, 10 + oy, 6 + ox, 12 + oy, '#334155');

  const hair = [
    '.h..hh..h...',
    'hbbhbbhbbh..',
    'sbbbbhhbbbh.',
    '.sbbbbbbbbs.',
  ];
  c.stamp(8 + ox, 4 + oy, hair, {
    h: '#FEF9C3',
    b: '#FACC15',
    s: '#D97706',
  });
}

// 13. FROST ARCHER (พรานธนูเหมันต์ - r_frost_archer)
function buildFrostArcher(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#1E3A8A', '#172554', '#60A5FA', ox, pose, oy);
  drawStaggeredLegs(c, '#1E293B', '#0F172A', '#0284C7', '#BAE6FD', ox, pose);
  drawSideProfileTorso(c, '#1E40AF', '#1E3A8A', '#60A5FA', '#E0F2FE', '#38BDF8', ox, oy);

  drawRearArmLeft(c, '#1E3A8A', '#3B82F6', ANIME_SKIN.base, ox, pose, oy);
  drawLeadArmRight(c, '#1E40AF', '#60A5FA', ANIME_SKIN.base, ox, pose, oy);

  // Drawn Crystalline Frost Bow (string pulled taut back in WINDUP, snapped forward in ATTACK!)
  const bx = 23 + ox + (isAttack ? 2 : isWindup ? -1 : 0);
  c.line(bx - 1, 12 + oy, bx + 2, 16 + oy, '#38BDF8');
  c.line(bx + 2, 16 + oy, bx + 2, 20 + oy, '#BAE6FD');
  c.line(bx + 2, 20 + oy, bx - 1, 24 + oy, '#38BDF8');
  if (isWindup) {
    // Bowstring bent back with glowing frost arrow nocked!
    c.line(bx - 1, 13 + oy, bx - 4, 18 + oy, '#E2E8F0');
    c.line(bx - 4, 18 + oy, bx - 1, 23 + oy, '#E2E8F0');
    c.line(bx - 4, 18 + oy, bx + 4, 18 + oy, '#FFFFFF', 'glow');
  } else {
    c.line(bx - 1, 13 + oy, bx - 1, 23 + oy, '#E2E8F0');
    c.line(bx - 2, 18 + oy, bx + 5, 18 + oy, '#FFFFFF', 'glow');
  }
  c.glowPx(bx + 4, 17 + oy, '#7DD3FC');
  c.glowPx(bx + 4, 19 + oy, '#7DD3FC');

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#0EA5E9', ox, oy);

  const hair = [
    '..hhhhhh....',
    '.hbbbbbbh...',
    'sbbbbhbbbs..',
    'ssccccccccs.',
    'ssbb.sbb..s.',
    'sss.........',
    'ss..........',
  ];
  c.stamp(8 + ox, 3 + oy, hair, {
    h: '#E0F2FE',
    b: '#38BDF8',
    s: '#0284C7',
    c: '#F8FAFC',
  });
}

// 14. SHADOW MONARCH (นักเวทเงารัตติกาล - r_shadow_acolyte)
function buildShadowMonarch(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraRect(4, 11 + oy, 2, 13, '#7E22CE');
  c.auraPx(5, 9 + oy, '#C084FC');
  c.auraPx(3, 16 + oy, '#38BDF8');

  drawSweptCapeLeft(c, '#161326', '#090712', '#581C87', ox, pose, oy);
  drawStaggeredLegs(c, '#161326', '#0B0914', '#1E1B3A', '#A855F7', ox, pose);
  drawSideProfileTorso(c, '#1E1B38', '#0F0D21', '#4C1D95', '#0B0914', '#9333EA', ox, oy);
  c.rect(11 + ox, 15 + oy, 7, 2, '#1E1B38');
  c.px(13 + ox, 15 + oy, '#A855F7');
  c.px(17 + ox, 15 + oy, '#A855F7');

  drawRearArmLeft(c, '#0F0D21', '#1E1B38', '#C084FC', ox, pose, oy);
  drawLeadArmRight(c, '#1E1B38', '#4C1D95', ANIME_SKIN.base, ox, pose, oy);
  drawSideEnergyOrb(c, '#9333EA', '#38BDF8', '#FFFFFF', ox, pose, oy);

  if (isAttack) {
    c.line(23 + ox, 15, 31, 13, '#C084FC', 'glow');
    c.line(23 + ox, 20, 31, 22, '#38BDF8', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#38BDF8', ox, oy, { fierce: true, glowing: true });

  const hair = [
    '..h..hh..h....',
    '.hbbhbbhbbh...',
    'hbbbbbbbbbbh..',
    'sbbbbhhbbbbbh.',
    '.ssbb.sbb..bb.',
    '..sss.........',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    h: '#6B21A8',
    b: '#1E1B2E',
    s: '#0D0B16',
  });
}

// 15. LELOUCH VI BRITANNIA (ลูลูช วิทาเนีย - SECRET Event Hero fallback blueprint)
function buildLelouchViBritannia(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  // Imperial crimson-purple Geass aura
  c.auraRect(4, 10 + oy, 2, 14, '#E11D48');
  c.auraPx(5, 8 + oy, '#FACC15');
  c.auraPx(3, 15 + oy, '#A855F7');

  // Sweeping black-crimson imperial Zero cloak with gold trim
  drawSweptCapeLeft(c, '#11111B', '#7F1D1D', '#F59E0B', ox, pose, oy);
  drawStaggeredLegs(c, '#0F172A', '#090912', '#1E1B2E', '#F59E0B', ox, pose);
  drawSideProfileTorso(c, '#111827', '#090914', '#F59E0B', '#7F1D1D', '#E11D48', ox, oy);
  c.rect(11 + ox, 14 + oy, 7, 2, '#1E1B2E');
  c.px(13 + ox, 14 + oy, '#FACC15');
  c.px(16 + ox, 15 + oy, '#F43F5E');

  drawRearArmLeft(c, '#0F172A', '#1E1B2E', '#F59E0B', ox, pose, oy);
  drawLeadArmRight(c, '#111827', '#F59E0B', ANIME_SKIN.base, ox, pose, oy);
  drawSideEnergyOrb(c, '#E11D48', '#A855F7', '#FDE047', ox, pose, oy);

  if (isAttack) {
    c.line(22 + ox, 14, 31, 12, '#F43F5E', 'glow');
    c.line(22 + ox, 19, 31, 21, '#C084FC', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#F43F5E', ox, oy, { fierce: true, glowing: true });

  const hair = [
    '..hh.hhh......',
    '.hbbbbbbbh....',
    'sbbbbbbbbbbh..',
    'sbbbbhhbbbbbs.',
    '.ssbb.sbb..bb.',
    '..sss.........',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    h: '#4C1D95',
    b: '#181826',
    s: '#090912',
  });
}

// 16. LIN YUEXIN (หลิน เยว่ซิน - Original UR Chinese Swordswoman fallback blueprint)
function buildLinYuexin(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  // Swirling jade-cyan crescent wind petals
  c.auraRect(4, 11 + oy, 2, 13, '#14B8A6');
  c.auraPx(5, 8 + oy, '#A7F3D0');
  c.auraPx(3, 17 + oy, '#5EEAD4');

  // Flowing jade-teal & white silk Hanfu sleeves and robes with gold trim
  drawSweptCapeLeft(c, '#0F766E', '#115E59', '#FDE047', ox, pose, oy);
  drawStaggeredLegs(c, '#E2E8F0', '#94A3B8', '#0D9488', '#FDE047', ox, pose);
  drawSideProfileTorso(c, '#14B8A6', '#0F766E', '#FDE047', '#F8FAFC', '#2DD4BF', ox, oy);
  c.rect(11 + ox, 15 + oy, 7, 2, '#F8FAFC');
  c.px(14 + ox, 15 + oy, '#FACC15');

  drawRearArmLeft(c, '#F8FAFC', '#14B8A6', '#FDE047', ox, pose, oy);
  drawLeadArmRight(c, '#14B8A6', '#F8FAFC', ANIME_SKIN.base, ox, pose, oy);

  // Glowing Jade-Silver Jian Sword
  const swordY = isAttack ? 14 : 17;
  c.line(20 + ox, swordY + oy, 30, swordY - 3 + oy, '#5EEAD4', 'glow');
  c.line(21 + ox, swordY + oy, 29, swordY - 2 + oy, '#F0FDFA', 'glow');
  c.px(20 + ox, swordY + oy, '#FACC15');

  if (isAttack) {
    c.line(23 + ox, 10, 31, 16, '#2DD4BF', 'glow');
    c.line(22 + ox, 21, 31, 15, '#A7F3D0', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#2DD4BF', ox, oy, { fierce: false, glowing: true });

  const hair = [
    '....ss........',
    '..hhbbhh......',
    '.hbbbbbbbh....',
    'sbbbbbbbbbbh..',
    'sbb..bb..sbb..',
    'ss...s....ss..',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    s: '#E2E8F0', // silver hairpin highlight
    h: '#334155',
    b: '#0F172A',
  });
}

// Fenghuang (Limited UR Fire Swordswoman — Phoenix Empress fallback blueprint while 4x4 sheet loads)
function buildFenghuang(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  // Blazing golden-crimson phoenix wings unfurling during attack/ultimate
  if (isAttack) {
    c.line(10 + ox, 13 + oy, 2, 5 + oy, '#F97316', 'glow');
    c.line(9 + ox, 15 + oy, 3, 9 + oy, '#FDE047', 'glow');
    c.line(18 + ox, 12 + oy, 26, 4 + oy, '#F43F5E', 'glow');
    c.line(18 + ox, 14 + oy, 25, 8 + oy, '#FDE047', 'glow');
  } else {
    c.auraRect(4, 11 + oy, 2, 13, '#F43F5E');
    c.auraPx(5, 8 + oy, '#FEF08A');
  }

  // Flowing crimson-and-white celestial imperial gown with golden trim
  drawSweptCapeLeft(c, '#BE123C', '#881337', '#FBBF24', ox, pose, oy);
  drawStaggeredLegs(c, '#FFF1F2', '#FDA4AF', '#BE123C', '#FBBF24', ox, pose);
  drawSideProfileTorso(c, '#FFF1F2', '#BE123C', '#FBBF24', '#E11D48', '#FB7185', ox, oy);
  c.rect(11 + ox, 15 + oy, 7, 2, '#BE123C');
  c.px(14 + ox, 15 + oy, '#FDE047');

  drawRearArmLeft(c, '#FFF1F2', '#E11D48', '#FBBF24', ox, pose, oy);
  drawLeadArmRight(c, '#FFF1F2', '#BE123C', ANIME_SKIN.base, ox, pose, oy);

  // Flaming Phoenix Blade
  if (isAttack) {
    c.line(18 + ox, 17 + oy, 31, 9 + oy, '#F43F5E', 'glow');
    c.line(19 + ox, 18 + oy, 31, 12 + oy, '#FEF08A', 'glow');
    c.line(17 + ox, 16 + oy, 29, 14 + oy, '#F97316', 'glow');
  } else {
    c.line(17 + ox, 19 + oy, 29, 13 + oy, '#E11D48', 'glow');
    c.line(18 + ox, 19 + oy, 28, 14 + oy, '#FDE047', 'glow');
  }

  drawSideProfileHead(c, ox, oy);
  drawSideProfileEyes(c, '#F43F5E', ox, oy, { fierce: true, glowing: true });

  const hair = [
    '...rg.........',
    '..rhhhbb......',
    '.hbbbbbbbh....',
    'rbbbbbbbbbbh..',
    'rbb..bb..gbb..',
    'rr...r....rr..',
  ];
  c.stamp(6 + ox, 2 + oy, hair, {
    g: '#FDE047', // golden phoenix hairpin
    r: '#E11D48', // crimson camellia ornament
    h: '#3B1822',
    b: '#180A0F',
  });
}

const HERO_BUILDERS: Record<string, (c: PixelCanvas32, pose: SpritePose) => void> = {
  ssr_blindfold_mage: buildBlindfoldMage,
  ssr_one_punch_hero: buildOnePunchHero,
  r_strawhat_pirate: buildStrawhatPirate,
  sr_water_swordsman: buildWaterSwordsman,
  ur_golden_warrior: buildGoldenWarrior,
  ssr_curse_king: buildCurseKing,
  CurseKingSukuna: buildCurseKing,
  ur_sun_captain: buildSunCaptain,
  ssr_crescent_reaper: buildCrescentReaper,
  sr_three_sword_master: buildThreeSwordMaster,
  sr_thunder_slayer: buildThunderSlayer,
  sr_alchemist_arm: buildAlchemistArm,
  r_orange_fox_ninja: buildOrangeFoxNinja,
  r_frost_archer: buildFrostArcher,
  r_shadow_acolyte: buildShadowMonarch,
  // 10 New R-Rarity Anime Heroes (fallback blueprints when standalone PNGs preload)
  IgnisStriker: buildStrawhatPirate,
  AquaArcher: buildFrostArcher,
  GaleShinobi: buildOrangeFoxNinja,
  DawnSquire: buildAlchemistArm,
  DuskAcolyte: buildShadowMonarch,
  EmberRonin: buildThreeSwordMaster,
  FrostApprentice: buildWaterSwordsman,
  ZephyrScout: buildFrostArcher,
  SolarCleric: buildGoldenWarrior,
  NightRogue: buildCrescentReaper,
  // 5 New SR-Rarity Anime Heroes (fallback blueprints when standalone PNGs preload)
  CrimsonBlader: buildCurseKing,
  TidalSorceress: buildWaterSwordsman,
  TempestSamurai: buildThreeSwordMaster,
  RadiantValkyrie: buildGoldenWarrior,
  EclipseReaper: buildCrescentReaper,
  // Event Exclusive SECRET Hero
  LelouchViBritannia: buildLelouchViBritannia,
  // Original UR Hero
  LinYuexin: buildLinYuexin,
  // Evolution Exclusive UR Hero
  GokuGod: buildGoldenWarrior,
  // 10 New Fantasy R Heroes (fallback blueprints while standalone PNGs preload)
  ArthurSquire: buildAlchemistArm,
  LeoRanger: buildFrostArcher,
  MiaMage: buildWaterSwordsman,
  LilyPriestess: buildSunCaptain,
  KaiShadow: buildShadowMonarch,
  RenRonin: buildStrawhatPirate,
  BronSentinel: buildOnePunchHero,
  TimGunner: buildAlchemistArm,
  ZenShaman: buildShadowMonarch,
  NoahBard: buildOrangeFoxNinja,
  // 7 New Fantasy SR Heroes (fallback blueprints while standalone PNGs preload)
  IgnisGeneral: buildOnePunchHero,
  VesperMoon: buildCrescentReaper,
  SerenaTide: buildWaterSwordsman,
  FalconSky: buildFrostArcher,
  WolfBerserker: buildCurseKing,
  ElenaSaintess: buildSunCaptain,
  GaleGlacier: buildThreeSwordMaster,
  // 1 New Fantasy SSR Hero: Solar Eclipse Fire Empress Aurelia
  AureliaEmpress: buildGoldenWarrior,
  // Original UR Hero: 4-Winged Greco-Roman Light Goddess Astraea
  AstraeaGoddess: buildSunCaptain,
  // 2nd-Stage Evolution Exclusive SECRET Hero: GOKU (UI)
  GokuUI: buildGoldenWarrior,
  // Original AI-Created UR Hero: Fenghuang (Phoenix Empress Fire Swordswoman)
  Fenghuang: buildFenghuang,
};

export function getCompiledHeroSprite(
  heroId: string,
  pose: SpritePose | boolean = 'idle0'
): CompiledSprite {
  const resolvedPose: SpritePose =
    typeof pose === 'boolean' ? (pose ? 'attack' : 'idle0') : pose;
  const key = `${heroId}_${resolvedPose}`;
  const cached = heroSpriteCache.get(key);
  if (cached) return cached;

  const canvas = new PixelCanvas32();
  const builder = HERO_BUILDERS[heroId] ?? buildWaterSwordsman;
  builder(canvas, resolvedPose);
  const compiled = canvas.compile();
  heroSpriteCache.set(key, compiled);
  return compiled;
}
