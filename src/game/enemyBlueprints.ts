import {
  PixelCanvas32,
  drawSweptCapeLeft,
  getPoseOffsets,
  type CompiledSprite,
  type SpritePose,
} from './pixelEngine';
import type { ElementType } from './data';

const enemySpriteCache = new Map<string, CompiledSprite>();

// =========================================================================
// ALL MONSTERS & OVERLORD BOSSES AUTHORED IN CANONICAL SIDE-PROFILE FACING RIGHT
// WITH 4-STATE POSES (idle0 / idle1 breathing, windup coil, attack lunge).
// Mirrored via ctx.scale(-1, 1) to face LEFT toward player heroes!
// =========================================================================

// Dark Monster: Horned Shadow Demon Stalker
function buildDarkEnemy(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#2E1065', '#1E1B4B', '#6B21A8', ox, pose, oy);

  c.line(13 + ox, 8 + oy, 7 + ox, 3 + oy, '#E2E8F0');
  c.px(9 + ox, 4 + oy, '#C084FC');
  c.line(16 + ox, 8 + oy, 12 + ox, 2 + oy, '#CBD5E1');

  const lunge = isAttack ? 2 : isWindup ? -1 : 0;
  c.rect(9 + ox, 23, 3, 4, '#1E1B4B');
  c.rect(8 + ox, 27, 4, 2, '#0F172A');
  c.rect(16 + ox + lunge, 23, 3, 4, '#3B0764');
  c.rect(17 + ox + lunge, 27, 4, 2, '#0F172A');

  const torso = [
    '.shhhhh..',
    'ssbbbbbh.',
    'sbbccbbh.',
    '.sbbccbh.',
    '.ssbbbbh.',
    '..sssss..',
  ];
  c.stamp(10 + ox, 16 + oy, torso, {
    h: '#7E22CE',
    b: '#3B0764',
    s: '#1E1B4B',
    c: '#A855F7',
  });

  const head = [
    '..hhhhh...',
    '.sbbbbbh..',
    'ssbbbbbbh.',
    'ssbbbeebhn',
    '.ssbbbbbbn',
    '..ssbbwwh.',
    '...sssss..',
  ];
  c.stamp(10 + ox, 8 + oy, head, {
    h: '#6B21A8',
    b: '#2E1065',
    s: '#1E1B4B',
    e: '#E879F9',
    n: '#581C87',
    w: '#FFFFFF',
  });
  c.px(16 + ox, 11 + oy, '#FFFFFF');

  if (isWindup) {
    // Claw raised back overhead!
    c.rect(13 + ox, 13 + oy, 3, 4, '#4C1D95');
    c.line(14 + ox, 12 + oy, 11 + ox, 7 + oy, '#E879F9', 'glow');
  } else {
    const reach = isAttack ? 4 : 0;
    c.rect(17 + ox, 17 + oy, 5 + reach, 2, '#4C1D95');
    c.line(22 + ox + reach, 16 + oy, 29, 14 + oy, '#E879F9', 'glow');
    c.line(22 + ox + reach, 18 + oy, 30, 18 + oy, '#FFFFFF', 'glow');
    c.line(22 + ox + reach, 20 + oy, 29, 22 + oy, '#A855F7', 'glow');
  }
}

// Fire Monster: Obsidian Magma Golem
function buildFireEnemy(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  c.auraRect(9 + ox, 3 + oy, 5, 3, '#F97316');
  c.auraPx(7 + ox, 4 + oy, '#FACC15');
  c.auraPx(11 + ox, 2 + oy, '#FEF08A');

  const lunge = isAttack ? 2 : isWindup ? -1 : 0;
  c.rect(8 + ox, 22, 4, 5, '#1C1917');
  c.rect(7 + ox, 27, 5, 2, '#0C0A09');
  c.rect(16 + ox + lunge, 22, 4, 5, '#292524');
  c.rect(16 + ox + lunge, 27, 6, 2, '#1C1917');

  const torso = [
    '.hhhhhhhh..',
    'sbbffbbbbh.',
    'sbfyyfbbbh.',
    '.sbbffbbbh.',
    '.ssbbbbbbh.',
    '..sssssss..',
  ];
  c.stamp(9 + ox, 15 + oy, torso, {
    h: '#78716C',
    b: '#292524',
    s: '#1C1917',
    f: '#EF4444',
    y: '#FACC15',
  });

  const head = [
    'h...hh...',
    '.hhbbbbh.',
    '.sbbbbbbh',
    '.sbbeyybh',
    '.ssbbbbbh',
    '..ssssss.',
  ];
  c.stamp(10 + ox, 7 + oy, head, {
    h: '#78716C',
    b: '#292524',
    s: '#1C1917',
    e: '#EF4444',
    y: '#FEF08A',
  });

  if (isWindup) {
    // Magma cannon arm pulled back charging heat!
    c.rect(13 + ox, 14 + oy, 4, 3, '#44403C');
    c.oval(17 + ox, 15 + oy, 2, 2, '#FACC15', 'body');
    c.oval(17 + ox, 15 + oy, 3, 3, '#EF4444', 'glow');
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(17 + ox, 17 + oy, 5 + reach, 3, '#44403C');
    c.oval(23 + ox + reach, 18 + oy, 2, 2, '#F97316', 'body');
    c.px(24 + ox + reach, 18 + oy, '#FEF08A');
    c.oval(24 + ox + reach, 18 + oy, 3, 3, '#EF4444', 'glow');
  }
}

// Water Monster: Cursed Abyssal Wraith
function buildWaterEnemy(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 7);

  const wraith = [
    '.....hhhhh....',
    '...hhbbbbbh...',
    '..sbbbbbbbbh..',
    '..sbbbbeebbh..',
    '...ssbbbbbbh..',
    '...hbbccbbbh..',
    '..hbbbccbbbbh.',
    '.sbbbbbbbbbbs.',
    'ssbbbbbbbbss..',
    'sss..sbbss....',
    '.s....ss......',
  ];
  c.stamp(7 + ox, 8 + oy, wraith, {
    h: '#38BDF8',
    b: '#0369A1',
    s: '#0C4A6E',
    e: '#E0F2FE',
    c: '#7DD3FC',
  });

  if (isWindup) {
    c.oval(18 + ox, 12 + oy, 3, 3, '#38BDF8', 'glow');
    c.oval(18 + ox, 12 + oy, 2, 2, '#FFFFFF', 'body');
  } else {
    const reach = isAttack ? 4 : 0;
    c.oval(22 + ox + reach, 17 + oy, 3, 3, '#38BDF8', 'glow');
    c.oval(22 + ox + reach, 17 + oy, 2, 2, '#0EA5E9', 'body');
    c.px(23 + ox + reach, 17 + oy, '#FFFFFF');
  }
}

// Wind Monster: Gale Tengu Oni
function buildWindEnemy(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  const wingFlap = isAttack ? -2 : isWindup ? 2 : oy;
  c.line(12 + ox, 15 + oy, 3 + ox, 7 + wingFlap, '#10B981');
  c.line(12 + ox, 17 + oy, 2 + ox, 11 + wingFlap, '#34D399');
  c.line(12 + ox, 19 + oy, 4 + ox, 16 + wingFlap, '#059669');

  const lunge = isAttack ? 2 : isWindup ? -1 : 0;
  c.rect(9 + ox, 23, 3, 4, '#064E3B');
  c.rect(8 + ox, 27, 4, 2, '#022C22');
  c.rect(16 + ox + lunge, 23, 3, 4, '#065F46');
  c.rect(17 + ox + lunge, 27, 4, 2, '#022C22');

  c.rect(11 + ox, 16 + oy, 7, 7, '#065F46');
  c.rect(14 + ox, 16 + oy, 4, 6, '#10B981');
  c.rect(11 + ox, 21 + oy, 7, 1, '#FEF08A');

  c.stamp(7 + ox, 7 + oy, [
    '..wwwwww.....',
    '.wwhhhhhh....',
    'ww.rrrrrrh...',
    'w..rrreeerrn.',
    '...srrrrrrnn.',
    '....ssssss...',
  ], {
    w: '#E2E8F0',
    h: '#34D399',
    r: '#DC2626',
    n: '#F87171',
    e: '#FEF08A',
    s: '#991B1B',
  });

  if (isWindup) {
    c.rect(12 + ox, 13 + oy, 3, 3, '#065F46');
    c.line(12 + ox, 12 + oy, 5 + ox, 6 + oy, '#34D399');
  } else {
    const reach = isAttack ? 4 : 0;
    c.rect(17 + ox, 17 + oy, 5 + reach, 2, '#065F46');
    c.line(22 + ox + reach, 17 + oy, 29, 11 + oy, '#34D399');
    c.line(23 + ox + reach, 16 + oy, 30, 10 + oy, '#A7F3D0', 'glow');
  }
}

// Light Monster: Fallen Holy Paladin
function buildLightEnemy(c: PixelCanvas32, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 29, 8);

  drawSweptCapeLeft(c, '#CA8A04', '#713F12', '#FEF9C3', ox, pose, oy);

  const lunge = isAttack ? 2 : isWindup ? -1 : 0;
  c.rect(9 + ox, 23, 3, 4, '#334155');
  c.rect(8 + ox, 27, 4, 2, '#CA8A04');
  c.rect(16 + ox + lunge, 23, 3, 4, '#475569');
  c.rect(17 + ox + lunge, 27, 4, 2, '#FACC15');

  c.rect(11 + ox, 16 + oy, 7, 7, '#CA8A04');
  c.rect(14 + ox, 16 + oy, 4, 6, '#FEF08A');
  c.rect(13 + ox, 17 + oy, 2, 4, '#334155');

  c.stamp(9 + ox, 7 + oy, [
    'hh..hh....',
    '.hbbbbh...',
    '.sbbbbbh..',
    '.sbbbggbh.',
    '..ssbbbbh.',
    '...sssss..',
  ], {
    h: '#FEF9C3',
    b: '#EAB308',
    s: '#854D0E',
    g: '#38BDF8',
  });

  if (isWindup) {
    // Spear pulled back horizontally ready to thrust!
    c.line(8 + ox, 16 + oy, 22 + ox, 15 + oy, '#F8FAFC');
    c.rect(21 + ox, 14 + oy, 3, 3, '#FACC15');
  } else {
    const reach = isAttack ? 4 : 0;
    c.line(15 + ox, 18 + oy, 28 + ox + reach, 17 + oy, '#F8FAFC');
    c.rect(26 + ox + reach, 16 + oy, 3, 3, '#FACC15');
    c.glowPx(29 + ox, 17 + oy, '#FFFFFF');
  }
}

// =========================================================================
// TOWERING 32x32 OVERLORD BOSSES (4-State Animation Poses)
// =========================================================================
function buildOverlordBoss(c: PixelCanvas32, element: ElementType, pose: SpritePose): void {
  const { ox, oy, isWindup, isAttack } = getPoseOffsets(pose);
  c.drawGroundShadow(15 + ox, 30, 11);

  const palettes: Record<
    ElementType,
    { main: string; dark: string; hi: string; glow: string; eye: string; horn: string }
  > = {
    Dark: {
      main: '#4C1D95',
      dark: '#1E1B4B',
      hi: '#A855F7',
      glow: '#F43F5E',
      eye: '#F43F5E',
      horn: '#FACC15',
    },
    Fire: {
      main: '#991B1B',
      dark: '#450A0A',
      hi: '#F97316',
      glow: '#FACC15',
      eye: '#FEF08A',
      horn: '#F59E0B',
    },
    Water: {
      main: '#0369A1',
      dark: '#0C4A6E',
      hi: '#38BDF8',
      glow: '#7DD3FC',
      eye: '#E0F2FE',
      horn: '#22D3EE',
    },
    Light: {
      main: '#B45309',
      dark: '#451A03',
      hi: '#FACC15',
      glow: '#FEF08A',
      eye: '#38BDF8',
      horn: '#FFFFFF',
    },
    Wind: {
      main: '#065F46',
      dark: '#022C22',
      hi: '#34D399',
      glow: '#A7F3D0',
      eye: '#FEF08A',
      horn: '#FDE047',
    },
  };

  const p = palettes[element] ?? palettes.Dark;

  c.oval(13 + ox, 11 + oy, 9, 8, p.glow, 'aura');
  c.line(11 + ox, 14 + oy, 1, 5 + oy, p.hi);
  c.line(10 + ox, 16 + oy, 1, 9 + oy, p.main);
  c.line(10 + ox, 18 + oy, 2, 14 + oy, p.dark);
  c.line(11 + ox, 20 + oy, 3, 19 + oy, p.dark);

  const lunge = isAttack ? 2 : isWindup ? -1 : 0;
  c.rect(8 + ox, 23, 4, 5, p.dark);
  c.rect(9 + ox, 23, 2, 4, p.main);
  c.rect(6 + ox, 27, 6, 2, p.horn);

  c.rect(16 + ox + lunge, 23, 4, 5, p.dark);
  c.rect(17 + ox + lunge, 23, 3, 4, p.main);
  c.rect(16 + ox + lunge, 27, 6, 2, p.horn);

  const chest = [
    '.shhhhhhhh..',
    'ssbbbbbbbbh.',
    'sbbbggggbbh.',
    'sbbggwwggbh.',
    '.sbbbggggbh.',
    '.ssbbbbbbbh.',
    '..ssbbhhbb..',
    '...ssssss...',
  ];
  c.stamp(9 + ox, 15 + oy, chest, {
    h: p.hi,
    b: p.main,
    s: p.dark,
    g: p.glow,
    w: '#FFFFFF',
  });

  c.line(13 + ox, 8 + oy, 6 + ox, 2 + oy, p.horn);
  c.line(14 + ox, 8 + oy, 7 + ox, 2 + oy, p.hi);
  c.line(18 + ox, 8 + oy, 15 + ox, 2 + oy, p.horn);
  c.rect(15 + ox, 3 + oy, 2, 4, p.horn);

  const bossHead = [
    '..hhhhhh...',
    '.sbbbbbbh..',
    'ssbbbbbbbh.',
    'ssbbbeebeh.',
    '.ssbbbeebhn',
    '..ssbbwwhh.',
    '...ssssss..',
  ];
  c.stamp(10 + ox, 7 + oy, bossHead, {
    h: p.hi,
    b: p.dark,
    s: '#09090B',
    e: p.eye,
    w: p.glow,
    n: p.hi,
  });
  c.px(16 + ox, 10 + oy, '#FFFFFF');

  if (isWindup) {
    // Runic Greatsword raised high behind shoulder!
    c.rect(13 + ox, 13 + oy, 4, 3, p.main);
    c.rect(11 + ox, 11 + oy, 3, 2, p.horn);
    c.line(10 + ox, 10 + oy, 2 + ox, 2 + oy, p.dark);
    c.line(11 + ox, 9 + oy, 3 + ox, 1 + oy, '#FFFFFF');
    c.line(9 + ox, 11 + oy, 1 + ox, 3 + oy, p.glow, 'glow');
  } else {
    const reach = isAttack ? 3 : 0;
    c.rect(17 + ox, 17 + oy, 5 + reach, 3, p.main);
    c.rect(22 + ox + reach, 15 + oy, 2, 6, p.horn);
    if (isAttack) {
      c.rect(24 + ox + reach, 16, 7, 4, p.dark);
      c.rect(24 + ox + reach, 16, 7, 1, '#FFFFFF');
      c.line(23 + ox, 15, 31, 14, p.glow, 'glow');
      c.line(23 + ox, 20, 31, 21, p.glow, 'glow');
    } else {
      c.line(23 + ox, 16 + oy, 29, 6 + oy, p.dark);
      c.line(24 + ox, 16 + oy, 30, 7 + oy, p.hi);
      c.line(25 + ox, 15 + oy, 30, 6 + oy, '#FFFFFF');
      c.line(26 + ox, 14 + oy, 30, 5 + oy, p.glow, 'glow');
    }
  }
}

export function getCompiledEnemySprite(
  element: ElementType,
  isBoss: boolean,
  pose: SpritePose | boolean = 'idle0'
): CompiledSprite {
  const resolvedPose: SpritePose =
    typeof pose === 'boolean' ? (pose ? 'attack' : 'idle0') : pose;
  const key = `${isBoss ? 'boss' : 'mob'}_${element}_${resolvedPose}`;
  const cached = enemySpriteCache.get(key);
  if (cached) return cached;

  const canvas = new PixelCanvas32();
  if (isBoss) {
    buildOverlordBoss(canvas, element, resolvedPose);
  } else {
    switch (element) {
      case 'Fire':
        buildFireEnemy(canvas, resolvedPose);
        break;
      case 'Water':
        buildWaterEnemy(canvas, resolvedPose);
        break;
      case 'Wind':
        buildWindEnemy(canvas, resolvedPose);
        break;
      case 'Light':
        buildLightEnemy(canvas, resolvedPose);
        break;
      case 'Dark':
      default:
        buildDarkEnemy(canvas, resolvedPose);
        break;
    }
  }

  const compiled = canvas.compile();
  enemySpriteCache.set(key, compiled);
  return compiled;
}
