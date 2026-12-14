import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  FastForward,
  Bot,
  Swords,
  Users,
  Briefcase,
  Flag,
  Volume2,
  VolumeX,
  Crown,
  AlertTriangle,
  Upload,
  SlidersHorizontal,
  RotateCcw,
  X,
  Shield,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import {
  HEROES,
  HERO_LIST,
  LIMITED_UR_HERO_IDS,
  RARITY_INFO,
  ELEMENT_INFO,
  GAME_MODES,
  GEAR_TEMPLATES,
  GEAR_RARITY_INFO,
  TRAITS,
  ELEMENTAL_RAID_BOSSES,
  UR_PITY_THRESHOLD,
  SSR_PITY_THRESHOLD,
  MAX_HERO_STARS,
  rollRandomTrait,
  getStarUpgradeRequirement,
  getHeroLevelUpGoldCost,
  getBreakthroughRequirement,
  MAX_GEAR_LEVEL,
  GEAR_LIMIT_BREAK_LEVEL,
  getGearEnhanceCostGems,
  getGearEnhanceSuccessRate,
  getGearLimitBreakReq,
  rollWaveGearDrop,
  getRaidBossWaveLoot,
  rollRaidBossRelicDrop,
  autoEquipBestTeam,
  autoEquipBestGearForHero,
  getExpNeeded,
  createStarterProfile,
  loadSavedProfile,
  saveProfile,
  type PlayerProfile,
  type GameMode,
  type ElementType,
  type RarityType,
} from '../game/data';
import { soundFX } from '../game/sound';
import {
  HeroPortraitFrame,
  PixelHeroSprite,
  RarityBadge,
  ElementCrest,
  BossIdlePreview,
} from '../game/pixelSprites';
import {
  DEFAULT_PREVIEW_GRID,
  REF_SHEET_HEIGHT,
  REF_SHEET_WIDTH,
  ROBLOX_PRESET_GRID,
  SPRITE_COL,
  spriteSheetManager,
  useSpriteSheetStore,
  type SpriteFrameCol,
} from '../game/spriteSheet';
import {
  bossSpriteSheetManager,
  useBossSpriteStore,
} from '../game/bossSpriteSheet';
import {
  buildHeroCombatUnits,
  spawnWaveEnemies,
  spawnElementalRaidEnemies,
  createCombatWorld,
  stepCombatWorld,
  triggerHeroUltimate,
  type CombatWorldState,
  type UltimateCutInCallbackPayload,
  type BossWarningCallbackPayload,
} from '../game/combatEngine';
import { BattlefieldCanvas } from './BattlefieldCanvas';
import { GameModals, type GameTab, type SummonPullResult } from './GameModals';
import { UltimateVfxOverlay, type ActiveUltimateScene } from './UltimateVfxOverlay';
import {
  uiKitTextureManager,
  useUiKitTexture,
} from '../game/uiKitTexture';
import {
  itemSheetRegistry,
  useItemSheetTexture,
} from '../game/itemSheetTexture';
import {
  ChamferButton,
  ChamferedModalFrame,
  ChestSheetIcon,
  CosmicSummonButton,
  CurrencyKitIcon,
  DragonBossCrest,
  GlowingElementOrb,
  ItemKitIcon,
  ItemSheetIcon,
  RoleDiamondBadge,
  StarFlare,
  UltimateReadyBar,
  WaveOrbitalGauge,
  WingedVictoryBanner,
  resolveHeroRoleKind,
} from './ModernUiKit';

const NORMAL_ARENA_BG = '/src/assets/images/dark_mystic_arena_bg_1796804509371.jpg';
const BOSS_ARENA_BG = '/src/assets/images/boss_eclipse_backdrop_1796804510030.jpg';

interface SquadHudSnapshot {
  slotIndex: number;
  hp: number;
  maxHP: number;
  energy: number;
}

interface BossHudSnapshot {
  element: ElementType;
  nameThai: string;
  titleThai: string;
  wave: number;
  enrageTier: number;
  hp: number;
  maxHP: number;
  shieldHp: number;
  maxShieldHp: number;
  bossGauge: number;
  squadDebuffs: string[];
}

interface RaidVictoryLootState {
  element: ElementType;
  bossNameThai: string;
  raidNameThai: string;
  wave: number;
  stones: number;
  gems: number;
  gold: number;
  traitTokens: number;
  starFragments: number;
  droppedGearTemplateId: string | null;
}

const BOSS_ELEMENTS_ORDER: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];

export const PlayableGame: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadSavedProfile());
  const [mode, setMode] = useState<GameMode>('Endless');
  const [raidElement, setRaidElement] = useState<ElementType>('Fire');
  const [wave, setWave] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [activeTab, setActiveTab] = useState<GameTab>('Play');
  const [muted, setMuted] = useState(false);
  const [spritePanelOpen, setSpritePanelOpen] = useState(false);
  const [previewRowHeroId, setPreviewRowHeroId] = useState<string>('FireDragonFighter');
  const spriteUploadInputRef = useRef<HTMLInputElement | null>(null);
  const uiKitUploadInputRef = useRef<HTMLInputElement | null>(null);
  const itemSheetUploadInputRef = useRef<HTMLInputElement | null>(null);
  const bossUploadInputRef = useRef<HTMLInputElement | null>(null);
  const bossUploadTargetElementRef = useRef<ElementType>('Fire');
  const spriteSnap = useSpriteSheetStore();
  const uiKitSnap = useUiKitTexture();
  const itemSheetSnap = useItemSheetTexture();
  const bossSnap = useBossSpriteStore();

  // Authoritative 60 FPS collision-synced combat world ref
  const worldRef = useRef<CombatWorldState | null>(null);
  if (!worldRef.current) {
    worldRef.current = createCombatWorld(loadSavedProfile(), 1, 'Endless', 'Fire', 'Normal');
  }

  // Lightweight HUD snapshot for Bottom Squad Bar HP/Energy bars (synced ~15Hz)
  const [squadHud, setSquadHud] = useState<SquadHudSnapshot[]>(() =>
    (worldRef.current?.heroes ?? []).map((h) => ({
      slotIndex: h.slotIndex,
      hp: h.hp,
      maxHP: h.maxHP,
      energy: h.energy,
    }))
  );

  // Live Top-Center Elemental Raid Boss HUD snapshot
  const [bossHud, setBossHud] = useState<BossHudSnapshot | null>(null);
  const [bossWarning, setBossWarning] = useState<{
    id: number;
    element: ElementType;
    bossNameThai: string;
    skillNameThai: string;
  } | null>(null);
  const [raidVictoryLoot, setRaidVictoryLoot] = useState<RaidVictoryLootState | null>(null);

  const [waveBanner, setWaveBanner] = useState<{
    id: number;
    wave: number;
    isBoss: boolean;
    titleOverride?: string;
    subtitleOverride?: string;
  } | null>({
    id: 1,
    wave: 1,
    isBoss: false,
  });
  const [ultScene, setUltScene] = useState<ActiveUltimateScene | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [parallaxOffset, setParallaxOffset] = useState(0);

  const profileRef = useRef(profile);
  const waveRef = useRef(wave);
  const modeRef = useRef(mode);
  const raidElementRef = useRef(raidElement);
  const pausedRef = useRef(isPaused);
  const raidVictoryOpenRef = useRef(false);
  const fxIdRef = useRef(10);

  profileRef.current = profile;
  waveRef.current = wave;
  modeRef.current = mode;
  raidElementRef.current = raidElement;
  pausedRef.current = isPaused;
  raidVictoryOpenRef.current = raidVictoryLoot !== null;

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Unlock Web Audio cleanly on first user interaction & sync mute subscription
  useEffect(() => {
    const unlock = () => soundFX.unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    const unsub = soundFX.subscribe(() => setMuted(soundFX.muted));
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      unsub();
    };
  }, []);

  // Dynamically crossfade BGM between Ambient Fantasy Campaign and Intense Boss Raid percussion
  useEffect(() => {
    soundFX.setBgmMode(mode === 'ElementalRaid' ? 'boss_raid' : 'campaign');
  }, [mode]);

  const syncSquadHudNow = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    setSquadHud(
      world.heroes.map((h) => ({
        slotIndex: h.slotIndex,
        hp: h.hp,
        maxHP: h.maxHP,
        energy: h.energy,
      }))
    );

    const raidBossUnit = world.enemies.find((e) => e.isElementalRaidBoss && e.bossElement);
    if (raidBossUnit && raidBossUnit.bossElement) {
      const debuffSet = new Set<string>();
      for (const h of world.heroes) {
        if (h.hp <= 0) continue;
        if (h.burnTimer > 0) debuffSet.add('เผาไหม้');
        if (h.slowTimer > 0) debuffSet.add('ลดความเร็ว');
        if (h.blindTimer > 0) debuffSet.add('ตาบอด');
        if (h.silenceTimer > 0) debuffSet.add('ใบ้');
        if (h.defBreakTimer > 0) debuffSet.add('เกราะแตก');
        if (h.antiHealTimer > 0) debuffSet.add('ตัดฮีล');
      }
      const bDef = ELEMENTAL_RAID_BOSSES[raidBossUnit.bossElement];
      setBossHud({
        element: raidBossUnit.bossElement,
        nameThai: bDef.bossNameThai,
        titleThai: bDef.bossTitleThai,
        wave: raidBossUnit.bossWave,
        enrageTier: raidBossUnit.bossEnrageTier,
        hp: Math.max(0, raidBossUnit.hp),
        maxHP: raidBossUnit.maxHP,
        shieldHp: Math.max(0, raidBossUnit.shieldHp),
        maxShieldHp: raidBossUnit.maxShieldHp,
        bossGauge: Math.max(0, Math.min(100, Math.round(raidBossUnit.bossGauge))),
        squadDebuffs: Array.from(debuffSet),
      });
    } else {
      setBossHud(null);
    }
  }, []);

  const triggerWaveBanner = useCallback(
    (
      waveNum: number,
      opts?: { isBoss?: boolean; titleOverride?: string; subtitleOverride?: string }
    ) => {
      const isBoss = opts?.isBoss ?? waveNum % 5 === 0;
      const id = fxIdRef.current++;
      setWaveBanner({
        id,
        wave: waveNum,
        isBoss,
        titleOverride: opts?.titleOverride,
        subtitleOverride: opts?.subtitleOverride,
      });
      soundFX.playWaveBanner(isBoss);
      window.setTimeout(() => {
        setWaveBanner((prev) => (prev && prev.id === id ? null : prev));
      }, 1850);
    },
    []
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      setWaveBanner((prev) => (prev && prev.id === 1 ? null : prev));
    }, 1850);
    return () => window.clearTimeout(t);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const showCutInBanner = useCallback((payload: UltimateCutInCallbackPayload) => {
    const sceneId = fxIdRef.current++;
    setUltScene({
      id: sceneId,
      ...payload,
    });
    window.setTimeout(() => {
      setUltScene((prev) => (prev && prev.id === sceneId ? null : prev));
    }, 1300);
  }, []);

  const showBossWarningBanner = useCallback((payload: BossWarningCallbackPayload) => {
    const warnId = fxIdRef.current++;
    setBossWarning({
      id: warnId,
      ...payload,
    });
    window.setTimeout(() => {
      setBossWarning((prev) => (prev && prev.id === warnId ? null : prev));
    }, 1500);
  }, []);

  const castUltimate = useCallback(
    (slotIndex: number) => {
      const world = worldRef.current;
      if (!world) return;
      if (triggerHeroUltimate(world, slotIndex, showCutInBanner)) {
        syncSquadHudNow();
      }
    },
    [showCutInBanner, syncSquadHudNow]
  );

  // Wave / Elemental Raid Cleared Handler
  const handleWaveWin = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    const clearedWave = waveRef.current;
    const curMode = modeRef.current;
    soundFX.playWaveClear();

    // Clear all residual mid-air projectiles/ultimates before spawning next wave
    world.projectiles = [];
    world.massiveUlts = [];
    world.smokeSparks = [];
    world.slashes = [];
    world.ultDimTimer = 0;
    world.waveElapsed = 0;

    if (curMode === 'ElementalRaid') {
      const rElem = raidElementRef.current;
      const raidBoss = ELEMENTAL_RAID_BOSSES[rElem];
      const loot = getRaidBossWaveLoot(rElem, clearedWave);
      const droppedGearId = rollRaidBossRelicDrop(clearedWave);

      setProfile((prev) => {
        const nextGear = droppedGearId
          ? [
              ...prev.gearInventory,
              {
                uid: `raid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                templateId: droppedGearId,
                level: 0,
                limitBroken: false,
                equippedHeroId: null,
              },
            ]
          : prev.gearInventory;

        return {
          ...prev,
          gold: prev.gold + loot.gold,
          gems: prev.gems + loot.gems,
          traitTokens: prev.traitTokens + loot.traitTokens,
          starFragments: prev.starFragments + loot.starFragments,
          elementalStones: {
            ...prev.elementalStones,
            [rElem]: (prev.elementalStones[rElem] ?? 0) + loot.stones,
          },
          gearInventory: nextGear,
        };
      });

      world.afterimages = [];
      world.bossSkillVfx = [];
      for (const h of world.heroes) {
        h.x = h.homeX;
        h.y = h.homeY;
        h.state = 'VICTORY';
        h.stateTimer = 0;
        h.stateDuration = 0;
        h.isUltimateStrike = false;
        h.rangedRecoilX = 0;
        h.pendingAction = null;
        h.archangelReviveUsed = false;
        h.invulnTimer = 0;
        h.shieldHp = 0;
        h.maxShieldHp = 0;
      }

      setRaidVictoryLoot({
        element: rElem,
        bossNameThai: raidBoss.bossNameThai,
        raidNameThai: raidBoss.raidNameThai,
        wave: clearedWave,
        stones: loot.stones,
        gems: loot.gems,
        gold: loot.gold,
        traitTokens: loot.traitTokens,
        starFragments: loot.starFragments,
        droppedGearTemplateId: droppedGearId,
      });

      showToast(
        `พิชิต ${raidBoss.bossNameThai} Wave ${clearedWave}! +${loot.stones} ${ELEMENT_INFO[rElem].stoneNameThai} · +${loot.gems} เพชร`
      );
      syncSquadHudNow();
      return;
    }

    const isBoss = clearedWave % 5 === 0;
    const modeInfo = GAME_MODES[curMode];
    const goldReward = Math.floor((95 + clearedWave * 35) * (isBoss ? 2.5 : 1) * modeInfo.goldMult);
    const gemReward = isBoss ? 35 + modeInfo.gemBonus : clearedWave % 2 === 0 ? 10 : 0;
    const expReward = Math.floor((38 + clearedWave * 14) * (isBoss ? 2 : 1));
    const dropTplId = rollWaveGearDrop(clearedWave, isBoss, curMode);

    const allElems: ElementType[] = ['Fire', 'Water', 'Wind', 'Light', 'Dark'];
    const bonusStoneElem = allElems[clearedWave % allElems.length];
    const bonusStones = isBoss ? 3 : 0;
    const bonusTraitTokens = isBoss ? 1 : 0;

    setProfile((prev) => {
      let nextExp = prev.exp + expReward;
      let nextLevel = prev.level;
      let bonusGems = 0;
      const nextOwned = { ...prev.ownedHeroes };

      while (nextExp >= getExpNeeded(nextLevel)) {
        nextExp -= getExpNeeded(nextLevel);
        nextLevel += 1;
        bonusGems += 50;
        for (const key of Object.keys(nextOwned)) {
          const cur = nextOwned[key];
          nextOwned[key] = {
            ...cur,
            level: Math.min(cur.levelCap, Math.max(cur.level, nextLevel)),
          };
        }
      }

      const nextGear = dropTplId
        ? [
            ...prev.gearInventory,
            {
              uid: `drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              templateId: dropTplId,
              level: 0,
              limitBroken: false,
              equippedHeroId: null,
            },
          ]
        : prev.gearInventory;

      return {
        ...prev,
        gold: prev.gold + goldReward,
        gems: prev.gems + gemReward + bonusGems,
        level: nextLevel,
        exp: nextExp,
        traitTokens: prev.traitTokens + bonusTraitTokens,
        elementalStones:
          bonusStones > 0
            ? {
                ...prev.elementalStones,
                [bonusStoneElem]: (prev.elementalStones[bonusStoneElem] ?? 0) + bonusStones,
              }
            : prev.elementalStones,
        highestWave: curMode === 'Endless' ? Math.max(prev.highestWave, clearedWave) : prev.highestWave,
        campaignStage: curMode === 'Campaign' ? Math.max(prev.campaignStage, clearedWave + 1) : prev.campaignStage,
        ownedHeroes: nextOwned,
        gearInventory: nextGear,
      };
    });

    const dropNote = dropTplId ? ` · ดรอป ${GEAR_TEMPLATES[dropTplId]?.nameThai}` : '';
    const gemNote = gemReward > 0 ? ` · +${gemReward} เพชร` : '';
    const bossNote = isBoss
      ? ` · +${bonusStones} ${ELEMENT_INFO[bonusStoneElem].stoneNameThai} · +1 หินสุ่มนิสัย`
      : '';
    showToast(`ผ่านคลื่น ${clearedWave}! +${goldReward.toLocaleString()} ทอง${gemNote}${bossNote}${dropNote}`);

    const nextWave = clearedWave + 1;
    waveRef.current = nextWave;
    setWave(nextWave);
    triggerWaveBanner(nextWave);

    world.afterimages = [];
    for (const h of world.heroes) {
      h.hp = h.hp > 0 ? Math.min(h.maxHP, h.hp + Math.floor(h.maxHP * 0.25)) : Math.floor(h.maxHP * 0.45);
      h.x = h.homeX;
      h.y = h.homeY;
      h.state = 'IDLE';
      h.stateTimer = 0;
      h.stateDuration = 0;
      h.isUltimateStrike = false;
      h.rangedRecoilX = 0;
      h.pendingAction = null;
      h.archangelReviveUsed = false;
      h.invulnTimer = 0;
      h.shieldHp = 0;
      h.maxShieldHp = 0;
    }
    world.enemies = spawnWaveEnemies(nextWave, curMode);
    syncSquadHudNow();
  }, [showToast, syncSquadHudNow, triggerWaveBanner]);

  const handleWaveLose = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    const curProfile = profileRef.current;
    const curMode = modeRef.current;

    world.projectiles = [];
    world.massiveUlts = [];
    world.smokeSparks = [];
    world.slashes = [];
    world.ultDimTimer = 0;

    if (curMode === 'ElementalRaid') {
      const rElem = raidElementRef.current;
      showToast(
        `พ่ายแพ้ต่อ ${ELEMENTAL_RAID_BOSSES[rElem].bossNameThai} Wave ${waveRef.current} — ฟื้นฟูทีมเต็มพลังและท้าทายใหม่!`
      );
      world.bossSkillVfx = [];
      world.lootOrbs = [];
      world.heroes = buildHeroCombatUnits(curProfile);
      world.enemies = spawnElementalRaidEnemies(rElem, waveRef.current);
      syncSquadHudNow();
      return;
    }

    const retryWave = Math.max(1, waveRef.current - 1);
    showToast(`พ่ายแพ้ที่คลื่น ${waveRef.current} — ฟื้นฟูทีมและเริ่มคลื่น ${retryWave} ใหม่!`);
    waveRef.current = retryWave;
    setWave(retryWave);
    triggerWaveBanner(retryWave);
    world.heroes = buildHeroCombatUnits(curProfile);
    world.enemies = spawnWaveEnemies(retryWave, curMode);
    syncSquadHudNow();
  }, [showToast, syncSquadHudNow, triggerWaveBanner]);

  // Unified 60 FPS Combat Simulation + Parallax Scrolling Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && !raidVictoryOpenRef.current && worldRef.current) {
        const curProfile = profileRef.current;
        const speed = curProfile.settings.speed;
        const scaledDt = rawDt * speed;

        setParallaxOffset((prev) => (prev + rawDt * 24 * speed) % 1000);

        stepCombatWorld(worldRef.current, {
          dt: scaledDt,
          autoBattle: curProfile.settings.autoBattle,
          onCutIn: showCutInBanner,
          onBossWarning: showBossWarningBanner,
          onWaveWin: handleWaveWin,
          onWaveLose: handleWaveLose,
        });

        hudSyncAccum += rawDt;
        if (hudSyncAccum >= 0.065) {
          hudSyncAccum = 0;
          syncSquadHudNow();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [handleWaveLose, handleWaveWin, showBossWarningBanner, showCutInBanner, syncSquadHudNow]);

  const rebuildSquadInArena = (updatedProfile: PlayerProfile) => {
    if (!worldRef.current) return;
    worldRef.current.heroes = buildHeroCombatUnits(updatedProfile);
    worldRef.current.projectiles = [];
    worldRef.current.massiveUlts = [];
    worldRef.current.smokeSparks = [];
    worldRef.current.ultDimTimer = 0;
    syncSquadHudNow();
  };

  const handleAutoEquipBestTeam = () => {
    const { bestSquad, updatedInventory, totalCP } = autoEquipBestTeam(
      profile.ownedHeroes,
      profile.gearInventory
    );
    const updated: PlayerProfile = {
      ...profile,
      equippedSquad: bestSquad,
      gearInventory: updatedInventory,
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`จัดตัวที่ดีที่สุดสำเร็จ! พลังรบทีมรวม ${totalCP.toLocaleString()} CP`);
  };

  const handleAutoEquipBestGear = (heroId: string) => {
    const { updatedInventory, changedCount } = autoEquipBestGearForHero(
      heroId,
      profile.gearInventory,
      true
    );
    const updated: PlayerProfile = { ...profile, gearInventory: updatedInventory };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(
      changedCount > 0
        ? `สวมใส่อุปกรณ์ที่ดีที่สุดให้ ${HEROES[heroId]?.nameThai} แล้ว (${changedCount} ชิ้น)`
        : 'สวมใส่อุปกรณ์ที่ดีที่สุดอยู่แล้ว'
    );
  };

  const handleToggleHeroInSquad = (heroId: string) => {
    const exists = profile.equippedSquad.includes(heroId);
    let nextSquad = [...profile.equippedSquad];
    if (exists) {
      if (nextSquad.length <= 1) {
        showToast('ต้องมีฮีโร่อย่างน้อย 1 ตัวในทีมรบ');
        return;
      }
      nextSquad = nextSquad.filter((id) => id !== heroId);
    } else {
      if (nextSquad.length < 4) nextSquad.push(heroId);
      else nextSquad[3] = heroId;
    }
    const updated: PlayerProfile = { ...profile, equippedSquad: nextSquad };
    setProfile(updated);
    rebuildSquadInArena(updated);
    showToast('อัปเดตทีมรบเรียบร้อยแล้ว');
  };

  const handleEquipGear = (gearUid: string, heroId: string) => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    const heroDef = HEROES[heroId];
    if (!target || !tpl || !heroDef) return;

    const nextInv = profile.gearInventory.map((g) => {
      if (g.uid === gearUid) return { ...g, equippedHeroId: heroId };
      const gTpl = GEAR_TEMPLATES[g.templateId];
      if (g.equippedHeroId === heroId && gTpl && gTpl.slot === tpl.slot) {
        return { ...g, equippedHeroId: null };
      }
      return g;
    });
    const updated: PlayerProfile = { ...profile, gearInventory: nextInv };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`สวมใส่ ${tpl.nameThai} ให้ ${heroDef.nameThai} แล้ว`);
  };

  const handleUnequipGear = (gearUid: string) => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl || !target.equippedHeroId) return;

    const nextInv = profile.gearInventory.map((g) =>
      g.uid === gearUid ? { ...g, equippedHeroId: null } : g
    );
    const updated: PlayerProfile = { ...profile, gearInventory: nextInv };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUiClick();
    showToast(`ถอด ${tpl.nameThai} ออกจากฮีโร่แล้ว`);
  };

  const handleEnhanceGear = (gearUid: string): boolean => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl || target.level >= MAX_GEAR_LEVEL) return false;

    if (target.level === GEAR_LIMIT_BREAK_LEVEL && !target.limitBroken) {
      showToast('ติดเพดาน +5! กรุณากดปลดลิมิตด้วยอุปกรณ์ซ้ำก่อนตีบวกต่อ');
      return false;
    }

    const cost = getGearEnhanceCostGems(target);
    if (profile.gems < cost) {
      showToast(`เพชรไม่พอ (ต้องการ ${cost.toLocaleString()} เพชร)`);
      return false;
    }

    const rate = getGearEnhanceSuccessRate(target);
    const succeeded = Math.random() * 100 <= rate;

    if (succeeded) {
      const nextLv = target.level + 1;
      const nextInv = profile.gearInventory.map((g) =>
        g.uid === gearUid ? { ...g, level: nextLv } : g
      );
      const updated: PlayerProfile = {
        ...profile,
        gems: profile.gems - cost,
        gearInventory: nextInv,
      };
      setProfile(updated);
      rebuildSquadInArena(updated);
      soundFX.playEnhanceSuccess();
      showToast(`เสริมพลัง ${tpl.nameThai} เป็น +${nextLv} สำเร็จ! (-${cost} เพชร)`);
      return true;
    }

    // Fail: deduct Gems, play metallic clang, keep gear intact without downgrade
    const updated: PlayerProfile = {
      ...profile,
      gems: profile.gems - cost,
    };
    setProfile(updated);
    soundFX.playEnhanceFail();
    showToast(`ตีบวกไม่สำเร็จ (-${cost} เพชร) แต่อุปกรณ์ปลอดภัย!`);
    return false;
  };

  const handleLimitBreakGear = (gearUid: string) => {
    const target = profile.gearInventory.find((g) => g.uid === gearUid);
    const tpl = target ? GEAR_TEMPLATES[target.templateId] : null;
    if (!target || !tpl || target.limitBroken || target.level < GEAR_LIMIT_BREAK_LEVEL) return;

    const reqDupes = getGearLimitBreakReq(tpl.rarity);
    const unusedDupes = profile.gearInventory.filter(
      (g) => g.uid !== target.uid && g.templateId === target.templateId && g.equippedHeroId === null
    );
    if (unusedDupes.length < reqDupes) {
      showToast(
        `อุปกรณ์ซ้ำไม่พอ (ต้องการ ${reqDupes} ชิ้นที่ไม่ได้สวมใส่ มีอยู่ ${unusedDupes.length} ชิ้น)`
      );
      return;
    }

    const consumedUids = new Set(unusedDupes.slice(0, reqDupes).map((d) => d.uid));
    const nextInv = profile.gearInventory
      .filter((g) => !consumedUids.has(g.uid))
      .map((g) => (g.uid === gearUid ? { ...g, limitBroken: true } : g));

    const updated: PlayerProfile = {
      ...profile,
      gearInventory: nextInv,
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playLimitBreak();
    showToast(`ปลดลิมิต ${tpl.nameThai} สำเร็จ! (ใช้ซ้ำ ${reqDupes} ชิ้น · ตีบวกต่อได้ถึง +10)`);
  };

  const handleSummon = (
    count: 1 | 10,
    bannerType: 'limited' | 'standard' = 'limited'
  ): SummonPullResult[] | null => {
    const cost = count === 10 ? 900 : 100;
    if (profile.gems < cost) {
      showToast(`เพชรไม่เพียงพอ (ต้องการ ${cost} เพชร)`);
      return null;
    }

    let ssrPity = profile.pityCount;
    let urPity = profile.urPityCount;
    let totalPulls = profile.totalPulls;
    let soulShards = profile.soulShards;
    let starFragments = profile.starFragments;
    const autoSalvage = profile.settings.autoSalvageRSR;
    const nextOwned = { ...profile.ownedHeroes };
    const results: SummonPullResult[] = [];
    let gotSRPlus = false;

    // Exact Drop Rates: UR 1.5%, SSR 13.5%, SR 35.0%, R 50.0%
    const rollRarity = (forceSR: boolean, hitSSRPity: boolean, hitURPity: boolean): RarityType => {
      if (hitURPity) return 'UR';
      if (hitSSRPity) return Math.random() <= 0.1 ? 'UR' : 'SSR';
      if (forceSR) {
        const r = Math.random() * 50;
        if (r <= 1.5) return 'UR';
        if (r <= 15.0) return 'SSR';
        return 'SR';
      }
      const r = Math.random() * 100;
      if (r <= 1.5) return 'UR';
      if (r <= 15.0) return 'SSR';
      if (r <= 50.0) return 'SR';
      return 'R';
    };

    for (let i = 0; i < count; i++) {
      ssrPity += 1;
      urPity += 1;
      totalPulls += 1;
      const hitURPity = urPity >= UR_PITY_THRESHOLD;
      const hitSSRPity = ssrPity >= SSR_PITY_THRESHOLD;
      const forceSR = count === 10 && i === 9 && !gotSRPlus;
      const rarity = rollRarity(forceSR, hitSSRPity, hitURPity);

      if (rarity === 'UR') {
        urPity = 0;
        ssrPity = 0;
        gotSRPlus = true;
      } else if (rarity === 'SSR') {
        ssrPity = 0;
        gotSRPlus = true;
      } else if (rarity === 'SR') {
        gotSRPlus = true;
      }

      let pool =
        rarity === 'UR' && bannerType === 'limited'
          ? HERO_LIST.filter((h) => LIMITED_UR_HERO_IDS.includes(h.id))
          : HERO_LIST.filter((h) => h.rarity === rarity);
      if (pool.length === 0) {
        pool = HERO_LIST.filter((h) => h.rarity === 'SR');
      }
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? HERO_LIST[0];
      const resolvedRarity: RarityType = picked.rarity;
      const existing = nextOwned[picked.id];
      const rInfo = RARITY_INFO[resolvedRarity];

      if (!existing) {
        const rolledTrait = rollRandomTrait();
        nextOwned[picked.id] = {
          id: picked.id,
          level: Math.min(20, Math.max(1, profile.level)),
          levelCap: 20,
          stars: rInfo.baseStars,
          copies: 0,
          traitId: rolledTrait.id,
        };
        results.push({
          heroId: picked.id,
          nameThai: picked.nameThai,
          rarity: resolvedRarity,
          isNew: true,
          keptAsCopy: false,
          wasSalvaged: false,
          soulShardsGained: 0,
          starFragmentsGained: 0,
        });
      } else {
        const isMaxStar = existing.stars >= MAX_HERO_STARS;
        const shouldAutoSalvage =
          isMaxStar ||
          (autoSalvage && (resolvedRarity === 'R' || resolvedRarity === 'SR') && existing.copies >= 1);

        if (shouldAutoSalvage) {
          soulShards += rInfo.salvageSoulShards;
          starFragments += rInfo.salvageStarFragments;
          results.push({
            heroId: picked.id,
            nameThai: picked.nameThai,
            rarity: resolvedRarity,
            isNew: false,
            keptAsCopy: false,
            wasSalvaged: true,
            soulShardsGained: rInfo.salvageSoulShards,
            starFragmentsGained: rInfo.salvageStarFragments,
          });
        } else {
          nextOwned[picked.id] = {
            ...existing,
            copies: existing.copies + 1,
          };
          results.push({
            heroId: picked.id,
            nameThai: picked.nameThai,
            rarity: resolvedRarity,
            isNew: false,
            keptAsCopy: true,
            wasSalvaged: false,
            soulShardsGained: 0,
            starFragmentsGained: 0,
          });
        }
      }
    }

    const updated: PlayerProfile = {
      ...profile,
      gems: profile.gems - cost,
      pityCount: ssrPity,
      urPityCount: urPity,
      totalPulls,
      soulShards,
      starFragments,
      ownedHeroes: nextOwned,
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    return results;
  };

  const handleRerollTrait = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    if (!owned) return;
    if (profile.traitTokens < 1) {
      showToast('หินสุ่มนิสัยไม่พอ — ลงโหมดเรดธาตุหรือปราบบอสเพื่อรับเพิ่ม!');
      return;
    }
    const rolled = rollRandomTrait();
    const updated: PlayerProfile = {
      ...profile,
      traitTokens: profile.traitTokens - 1,
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: { ...owned, traitId: rolled.id },
      },
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(
      `${HEROES[heroId]?.nameThai} ได้รับนิสัยใหม่: [${rolled.nameThai}] (${rolled.descThai})`
    );
  };

  const handleUpgradeHeroStar = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) return;
    const req = getStarUpgradeRequirement(owned.stars, def.rarity);
    if (!req) {
      showToast('ฮีโร่ตัวนี้อัปดาวถึงระดับสูงสุด 6★ แล้ว!');
      return;
    }
    if (owned.copies < req.copiesNeeded) {
      showToast(`ร่างซ้ำไม่พอ (ต้องการ ${req.copiesNeeded} ร่างซ้ำ มีอยู่ ${owned.copies})`);
      return;
    }
    if (profile.starFragments < req.starFragmentsNeeded) {
      showToast(`เศษดาวไม่พอ (ต้องการ ${req.starFragmentsNeeded.toLocaleString()} เศษดาว)`);
      return;
    }
    const updated: PlayerProfile = {
      ...profile,
      starFragments: profile.starFragments - req.starFragmentsNeeded,
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: {
          ...owned,
          stars: req.nextStar,
          copies: owned.copies - req.copiesNeeded,
        },
      },
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`อัปดาว ${def.nameThai} ขึ้นสู่ระดับ ★${req.nextStar} สำเร็จ!`);
  };

  const handleSalvageHeroCopy = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def || owned.copies < 1) return;
    const rInfo = RARITY_INFO[def.rarity];
    const updated: PlayerProfile = {
      ...profile,
      soulShards: profile.soulShards + rInfo.salvageSoulShards,
      starFragments: profile.starFragments + rInfo.salvageStarFragments,
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: { ...owned, copies: owned.copies - 1 },
      },
    };
    setProfile(updated);
    soundFX.playUpgrade();
    showToast(
      `ย่อยร่างซ้ำ ${def.nameThai} สำเร็จ! +${rInfo.salvageSoulShards} เศษวิญญาณ · +${rInfo.salvageStarFragments} เศษดาว`
    );
  };

  const handleLevelUpHero = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) return;
    if (owned.level >= owned.levelCap) {
      showToast(`ติดเพดาน Lv.${owned.levelCap}! กรุณากดปลดลิมิตด้วย${ELEMENT_INFO[def.element].stoneNameThai}`);
      return;
    }
    const goldCost = getHeroLevelUpGoldCost(owned.level);
    if (profile.gold < goldCost) {
      showToast(`ทองไม่พอ (ต้องการ ${goldCost.toLocaleString()} ทอง)`);
      return;
    }
    const updated: PlayerProfile = {
      ...profile,
      gold: profile.gold - goldCost,
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: { ...owned, level: owned.level + 1 },
      },
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playUpgrade();
    showToast(`อัปเลเวล ${def.nameThai} เป็น Lv.${owned.level + 1} สำเร็จ!`);
  };

  const handleBreakthroughHero = (heroId: string) => {
    const owned = profile.ownedHeroes[heroId];
    const def = HEROES[heroId];
    if (!owned || !def) return;
    const req = getBreakthroughRequirement(owned.levelCap, def.element);
    if (!req) {
      showToast('ปลดลิมิตเลเวลถึงเพดานสูงสุด Lv.80 แล้ว!');
      return;
    }
    if (owned.level < owned.levelCap) {
      showToast(`ต้องอัปเลเวลให้ถึง Lv.${owned.levelCap} ก่อนจึงจะปลดลิมิตได้`);
      return;
    }
    const ownedStones = profile.elementalStones[def.element] ?? 0;
    if (ownedStones < req.stonesCost) {
      showToast(
        `${req.stoneNameThai}ไม่พอ (ต้องการ ${req.stonesCost} ชิ้น มีอยู่ ${ownedStones} ชิ้น — ลงโหมดเรดธาตุเพื่อฟาร์ม!)`
      );
      return;
    }
    if (profile.gold < req.goldCost) {
      showToast(`ทองไม่พอ (ต้องการ ${req.goldCost.toLocaleString()} ทอง)`);
      return;
    }
    const updated: PlayerProfile = {
      ...profile,
      gold: profile.gold - req.goldCost,
      elementalStones: {
        ...profile.elementalStones,
        [def.element]: ownedStones - req.stonesCost,
      },
      ownedHeroes: {
        ...profile.ownedHeroes,
        [heroId]: { ...owned, levelCap: req.toCap },
      },
    };
    setProfile(updated);
    rebuildSquadInArena(updated);
    soundFX.playWaveClear();
    showToast(`ปลดลิมิต ${def.nameThai} สำเร็จ! ขยายเพดานเลเวลเป็น Lv.${req.toCap}`);
  };

  const handleToggleAutoSalvage = () => {
    const nextVal = !profile.settings.autoSalvageRSR;
    setProfile((prev) => ({
      ...prev,
      settings: { ...prev.settings, autoSalvageRSR: nextVal },
    }));
    showToast(
      nextVal
        ? 'เปิดระบบย่อยตัวซ้ำ R/SR อัตโนมัติ (เก็บไว้ 1 ร่างซ้ำ ที่เหลือย่อยเป็นเศษดาว)'
        : 'ปิดระบบย่อยตัวซ้ำ R/SR อัตโนมัติแล้ว'
    );
  };

  const handleSwitchMode = (nextMode: Exclude<GameMode, 'ElementalRaid'>) => {
    setRaidVictoryLoot(null);
    setBossWarning(null);
    setMode(nextMode);
    modeRef.current = nextMode;
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1);
    worldRef.current = createCombatWorld(profile, 1, nextMode, raidElement, 'Normal');
    syncSquadHudNow();
    showToast(`เปลี่ยนโหมดเป็น: ${GAME_MODES[nextMode].nameThai}`);
  };

  const handleStartElementalRaid = (element: ElementType, targetWave: number) => {
    const safeWave = Math.max(1, Math.min(200, Math.floor(targetWave)));
    const enrageTier = Math.floor(safeWave / 5);
    setRaidVictoryLoot(null);
    setBossWarning(null);
    setIsPaused(false);
    pausedRef.current = false;
    setMode('ElementalRaid');
    modeRef.current = 'ElementalRaid';
    setRaidElement(element);
    raidElementRef.current = element;
    setWave(safeWave);
    waveRef.current = safeWave;

    const raidBoss = ELEMENTAL_RAID_BOSSES[element];
    triggerWaveBanner(safeWave, {
      isBoss: true,
      titleOverride: `RAID WAVE ${safeWave}`,
      subtitleOverride: `${raidBoss.bossNameThai}${enrageTier > 0 ? ` · Enrage Lv.${enrageTier}` : ''}`,
    });
    worldRef.current = createCombatWorld(profile, safeWave, 'ElementalRaid', element, 'Normal');
    syncSquadHudNow();
    showToast(`เข้าท้าทาย ${raidBoss.bossNameThai} (Wave ${safeWave})!`);
  };

  const handleResetSave = () => {
    const fresh = createStarterProfile();
    setProfile(fresh);
    setRaidVictoryLoot(null);
    setBossWarning(null);
    setMode('Endless');
    modeRef.current = 'Endless';
    setWave(1);
    waveRef.current = 1;
    triggerWaveBanner(1);
    worldRef.current = createCombatWorld(fresh, 1, 'Endless', 'Fire', 'Normal');
    syncSquadHudNow();
    showToast('รีเซ็ตเซฟเรียบร้อย! ได้รับเพชร 3,600 และหินสุ่มนิสัยเริ่มต้น 12 ชิ้น');
  };

  const isRaidMode = mode === 'ElementalRaid';
  const isBossWave = isRaidMode || wave % 5 === 0;
  const bossIn = isBossWave ? 0 : 5 - (wave % 5);
  const expNeeded = getExpNeeded(profile.level);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, expNeeded)) * 100));
  const summonBadge = Math.floor(profile.gems / 100);
  const unequippedGearBadge = profile.gearInventory.filter((g) => !g.equippedHeroId).length;
  const raidEnrageTier = Math.floor(wave / 5);

  const sidebarItems: { key: GameTab; label: string; icon?: React.ReactNode; badge?: number }[] = [
    { key: 'Play', label: 'เล่น', icon: <Swords className="h-5 w-5" /> },
    { key: 'Heroes', label: 'ฮีโร่', icon: <Users className="h-5 w-5" /> },
    { key: 'Bag', label: 'กระเป๋า', icon: <Briefcase className="h-5 w-5" />, badge: unequippedGearBadge },
    { key: 'Summon', label: 'อัญเชิญ', badge: summonBadge },
    { key: 'Modes', label: 'โหมดด่าน', icon: <Flag className="h-5 w-5" /> },
  ];

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0B0E17] select-none">
      {/* ==================== 1. MODERN DARK-OBSIDIAN & CHAMPAGNE-GOLD TOP HUD ==================== */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E6C786]/32 bg-gradient-to-b from-[#13182B] to-[#0B0E17] px-3 py-2 sm:px-4">
        {/* Player Level & EXP Obsidian-Gold Card */}
        <div className="ui-obsidian-pill flex items-center gap-2.5 rounded-lg px-3 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E6C786]/65 bg-[#191E35]">
            <Crown className="h-4 w-4 text-[#E6C786]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[#FFF2CC] whitespace-nowrap">
                เลเวล {profile.level}
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-300 tabular-nums whitespace-nowrap">
                {profile.exp}/{expNeeded}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#070910] sm:w-32">
              <div
                className="h-full bg-gradient-to-r from-[#B08B45] via-[#E6C786] to-[#FFF2CC] transition-all duration-200"
                style={{ width: `${expPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center Orbital WAVE Ring Gauge + Mode Status */}
        <div
          className={`ui-obsidian-pill flex items-center gap-3 rounded-xl px-3.5 py-1 ${
            isBossWave ? 'border-rose-400/75 shadow-[0_0_16px_rgba(244,63,94,0.28)]' : ''
          }`}
        >
          <WaveOrbitalGauge
            wave={wave}
            totalCycle={20}
            isBossWave={isBossWave}
            isRaidMode={isRaidMode}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-wide text-[#FFF2CC] tabular-nums whitespace-nowrap sm:text-base">
                {isRaidMode ? `RAID WAVE ${wave}` : `WAVE ${wave}`}
              </span>
              <span className="hidden text-xs font-medium text-slate-300 sm:inline whitespace-nowrap">
                {isRaidMode
                  ? `· ${ELEMENTAL_RAID_BOSSES[raidElement].bossNameThai}`
                  : `· ${GAME_MODES[mode].nameThai}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tabular-nums whitespace-nowrap">
              <AlertTriangle
                className={`h-3.5 w-3.5 shrink-0 ${isBossWave ? 'text-rose-400' : 'text-[#E6C786]'}`}
              />
              <span className={isBossWave ? 'text-rose-300' : 'text-[#E6C786]'}>
                {isRaidMode
                  ? raidEnrageTier > 0
                    ? `Enrage Lv.${raidEnrageTier} (+${raidEnrageTier * 10}% SPD)`
                    : 'บอสเรดธาตุ 5 ธาตุ'
                  : isBossWave
                    ? 'คลื่นบอสปรากฏตัว!'
                    : `บอสในอีก ${bossIn} คลื่น`}
              </span>
            </div>
          </div>
        </div>

        {/* Right Currency Pills & Tactical Controls (Auto Toggle, Speed 2x/3x Pill, Pause, Sprite Sheet, + UI Kit) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="ui-obsidian-pill flex items-center gap-3 rounded-full px-3.5 py-1.5 font-mono text-xs font-bold tabular-nums sm:text-sm">
            <span className="flex items-center gap-1.5 text-sky-200 whitespace-nowrap">
              <CurrencyKitIcon kind="gem" size={20} />
              {profile.gems.toLocaleString()}
            </span>
            <span className="text-[#E6C786]/35">|</span>
            <span className="flex items-center gap-1.5 text-[#FFF2CC] whitespace-nowrap">
              <CurrencyKitIcon kind="gold" size={20} />
              {profile.gold.toLocaleString()}
            </span>
            <span className="hidden text-[#E6C786]/35 md:inline">|</span>
            <span
              className="hidden items-center gap-1.5 text-purple-200 whitespace-nowrap md:flex"
              title="เศษดาว (Star Fragments)"
            >
              <CurrencyKitIcon kind="shard" size={19} />
              {profile.starFragments.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setIsPaused((p) => !p);
            }}
            className={`ui-spring-btn flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold whitespace-nowrap shrink-0 ${
              isPaused
                ? 'border-[#E6C786] bg-[#E6C786]/20 text-[#FFF2CC]'
                : 'ui-obsidian-pill text-slate-200'
            }`}
          >
            {isPaused ? <Play className="h-3.5 w-3.5 text-[#E6C786]" /> : <Pause className="h-3.5 w-3.5 text-[#E6C786]" />}
            {isPaused ? 'เล่นต่อ' : 'หยุด'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setProfile((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  speed: prev.settings.speed === 1 ? 2 : prev.settings.speed === 2 ? 3 : 1,
                },
              }));
            }}
            className="ui-spring-btn ui-obsidian-pill flex h-9 items-center gap-1 rounded-full px-3 font-mono text-xs font-bold text-[#FFF2CC] whitespace-nowrap shrink-0 tabular-nums"
          >
            <span>Speed {profile.settings.speed}x</span>
            <FastForward className="h-3.5 w-3.5 text-[#E6C786]" />
          </button>

          {/* Auto Toggle Switch styled like UI Kit Section 3 */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setProfile((prev) => ({
                ...prev,
                settings: { ...prev.settings, autoBattle: !prev.settings.autoBattle },
              }));
            }}
            className={`ui-spring-btn flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold whitespace-nowrap shrink-0 ${
              profile.settings.autoBattle
                ? 'border-[#E6C786]/80 bg-[#181D33] text-[#FFF2CC]'
                : 'border-slate-700 bg-[#0F1322] text-slate-400'
            }`}
          >
            <Bot className="h-3.5 w-3.5 text-[#E6C786]" />
            <span>Auto</span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full border transition-colors ${
                profile.settings.autoBattle
                  ? 'border-[#FFF2CC] bg-[#E6C786]/35'
                  : 'border-slate-600 bg-slate-900'
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full transition-transform ${
                  profile.settings.autoBattle
                    ? 'translate-x-3.5 bg-[#FFF2CC] shadow-[0_0_8px_#E6C786]'
                    : 'translate-x-0.5 bg-slate-500'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setSpritePanelOpen((open) => !open);
            }}
            className={`ui-spring-btn flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold whitespace-nowrap shrink-0 ${
              spritePanelOpen || spriteSnap.isCustomUpload
                ? 'ui-gold-bevel text-[#FFF2CC]'
                : 'ui-obsidian-pill text-slate-200'
            }`}
            title="อัปโหลด Master Sprite Sheet และปรับตำแหน่งตัดเฟรมแบบเรียลไทม์"
          >
            <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
            + Sprite Sheet
          </button>

          {/* Direct + UI Kit Upload Button right next to + Sprite Sheet */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                uiKitUploadInputRef.current?.click();
              }}
              className={`ui-spring-btn flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold whitespace-nowrap shrink-0 ${
                uiKitSnap.isCustomUpload
                  ? 'ui-gold-bevel text-[#FFF2CC]'
                  : 'ui-obsidian-pill text-[#FFF2CC] hover:border-[#E6C786]'
              }`}
              title="อัปโหลดภาพ Fantasy RPG UI Asset Kit PNG เพื่อตัดชิ้นส่วน UI ใหม่ทันที"
            >
              <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
              + UI Kit
            </button>
            {uiKitSnap.isCustomUpload && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  uiKitTextureManager.resetToDefault();
                  showToast('คืนค่าภาพ Fantasy RPG UI Asset Kit หลักแล้ว');
                }}
                aria-label="คืนค่า UI Kit เริ่มต้น"
                title="คืนค่า UI Kit เริ่มต้น"
                className="ui-spring-btn ui-obsidian-pill flex h-9 w-9 items-center justify-center rounded-full text-[#E6C786]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Direct + Item Sheet Upload Button right next to + UI Kit */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                itemSheetUploadInputRef.current?.click();
              }}
              className={`ui-spring-btn flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold whitespace-nowrap shrink-0 ${
                itemSheetSnap.isCustom
                  ? 'ui-gold-bevel text-[#FFF2CC]'
                  : 'ui-obsidian-pill text-[#FFF2CC] hover:border-[#E6C786]'
              }`}
              title="อัปโหลดภาพ Fantasy RPG Item Icon Collection PNG เพื่อตัดไอคอนอาวุธ เกราะ เครื่องประดับ และกล่องสมบัติใหม่"
            >
              <Upload className="h-3.5 w-3.5 text-[#E6C786]" />
              + Item Sheet
            </button>
            {itemSheetSnap.isCustom && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  itemSheetRegistry.resetToDefault();
                  showToast('คืนค่าภาพ Fantasy RPG Item Icon Collection หลักแล้ว');
                }}
                aria-label="คืนค่า Item Sheet เริ่มต้น"
                title="คืนค่า Item Sheet เริ่มต้น"
                className="ui-spring-btn ui-obsidian-pill flex h-9 w-9 items-center justify-center rounded-full text-[#E6C786]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden File Picker for Master Sprite Sheet PNG */}
      <input
        ref={spriteUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          spriteSheetManager.uploadFile(file);
          showToast(`อัปโหลด Sprite Sheet ฮีโร่ใหม่ (${file.name}) สำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for Fantasy RPG UI Asset Kit PNG */}
      <input
        ref={uiKitUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          uiKitTextureManager.uploadFile(file);
          showToast(`อัปโหลด UI Asset Kit ใหม่ (${file.name}) และตัดภาพอัตโนมัติสำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for Fantasy RPG Item Icon Collection PNG */}
      <input
        ref={itemSheetUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          itemSheetRegistry.uploadFile(file);
          showToast(`อัปโหลด Item Icon Sheet ใหม่ (${file.name}) และตัดไอคอนอัตโนมัติสำเร็จ!`);
          e.target.value = '';
        }}
      />

      {/* Hidden File Picker for 1x5 Boss Sprite Sheets */}
      <input
        ref={bossUploadInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const targetEl = bossUploadTargetElementRef.current;
          bossSpriteSheetManager.uploadBossFile(targetEl, file);
          showToast(
            `อัปโหลดชีตบอสธาตุ${ELEMENT_INFO[targetEl].nameThai} (${file.name}) สำเร็จ!`
          );
          e.target.value = '';
        }}
      />

      {/* Live Sprite Sheet Upload & Fine-Tune Crop Calibration Popover (Hero 15x5 + 5 Boss 1x5) */}
      {spritePanelOpen && (
        <div className="pixel-border absolute top-14 right-3 z-50 max-h-[82vh] w-[368px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-xl border-2 border-purple-400/85 bg-[#12182C]/98 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-purple-300" />
              <span className="font-display text-sm font-bold text-white">
                ตั้งค่า Master Sprite Sheet (15×5)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSpritePanelOpen(false)}
              aria-label="ปิดหน้าต่างตั้งค่า Sprite Sheet"
              className="flex h-6 w-6 items-center justify-center rounded border border-slate-600 bg-[#1B223B] text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => spriteUploadInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-emerald-400/80 bg-emerald-600/25 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-600/40"
            >
              <Upload className="h-3.5 w-3.5" />
              เลือกไฟล์ PNG ใหม่
            </button>
            <button
              type="button"
              onClick={() => {
                spriteSheetManager.resetToDefault();
                showToast('คืนค่า Master Sprite Sheet 15×5 และพิกัดเริ่มต้นแล้ว');
              }}
              className="flex items-center gap-1 rounded-md border border-slate-600 bg-[#1B223B] px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              รีเซ็ต
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              สถานะ: {spriteSnap.isCustomUpload ? 'ไฟล์ที่อัปโหลดเอง' : 'ชีตหลัก 15 ฮีโร่ (15×5)'}
            </span>
            <span className="font-mono text-slate-300 tabular-nums">
              {spriteSnap.image
                ? `${spriteSnap.image.naturalWidth}×${spriteSnap.image.naturalHeight}px`
                : 'กำลังโหลด...'}
            </span>
          </div>

          {/* 1-Click Grid Presets */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => spriteSheetManager.updateGrid(DEFAULT_PREVIEW_GRID)}
              className={`rounded border px-2 py-1 text-[11px] font-bold transition-colors ${
                spriteSnap.grid.useSmartColumns
                  ? 'border-purple-400 bg-purple-600/35 text-purple-100'
                  : 'border-purple-400/50 bg-[#1A213A] text-purple-200 hover:border-purple-400'
              }`}
            >
              Smart 15×5 (ไม่ตัดขอบ)
            </button>
            <button
              type="button"
              onClick={() => spriteSheetManager.updateGrid(ROBLOX_PRESET_GRID)}
              className={`rounded border px-2 py-1 text-[11px] font-bold transition-colors ${
                !spriteSnap.grid.useSmartColumns
                  ? 'border-sky-400 bg-sky-600/35 text-sky-100'
                  : 'border-sky-400/50 bg-[#1A213A] text-sky-200 hover:border-sky-400'
              }`}
            >
              Roblox Grid (185/8/115×67)
            </button>
          </div>

          {/* Fine-Tune Sliders (dragging switches to manual uniform grid calibration) */}
          <div className="mt-3 space-y-2.5 text-xs">
            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>StartX (ระยะขอบซ้าย)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.startX}px ({((spriteSnap.grid.startX / REF_SHEET_WIDTH) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={320}
                value={spriteSnap.grid.startX}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({
                    startX: Number(e.target.value),
                    useSmartColumns: false,
                  })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>CellWidth (ความกว้างช่อง)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.cellWidth}px ({((spriteSnap.grid.cellWidth / REF_SHEET_WIDTH) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={180}
                value={spriteSnap.grid.cellWidth}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({
                    cellWidth: Number(e.target.value),
                    useSmartColumns: false,
                  })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>CellHeight (ความสูงแถว)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.cellHeight}px ({((spriteSnap.grid.cellHeight / REF_SHEET_HEIGHT) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={45}
                max={95}
                step={0.5}
                value={spriteSnap.grid.cellHeight}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({ cellHeight: Number(e.target.value) })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>StartY (ระยะขอบบน)</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {spriteSnap.grid.startY}px ({((spriteSnap.grid.startY / REF_SHEET_HEIGHT) * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={spriteSnap.grid.startY}
                onChange={(e) =>
                  spriteSheetManager.updateGrid({ startY: Number(e.target.value) })
                }
                className="h-1.5 w-full accent-purple-400"
              />
            </label>
          </div>

          {/* Live 5-Frame Alignment Preview Strip */}
          <div className="mt-3 rounded-lg border border-slate-700/80 bg-[#0A0E1B] p-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-300">ตัวอย่างการตัด 5 เฟรมสด</span>
              <select
                value={previewRowHeroId}
                onChange={(e) => setPreviewRowHeroId(e.target.value)}
                className="rounded border border-slate-600 bg-[#151C33] px-1.5 py-0.5 text-[11px] text-slate-200"
              >
                {HERO_LIST.map((h) => (
                  <option key={h.id} value={h.id}>
                    แถว {h.spriteRow}: {h.nameThai}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { col: SPRITE_COL.IDLE, label: 'IDLE' },
                  { col: SPRITE_COL.WINDUP, label: 'WIND' },
                  { col: SPRITE_COL.STRIKE, label: 'STRIKE' },
                  { col: SPRITE_COL.FOLLOW_THROUGH, label: 'FOLLOW' },
                  { col: SPRITE_COL.DASH, label: 'DASH' },
                ] as { col: SpriteFrameCol; label: string }[]
              ).map((item) => (
                <div
                  key={item.col}
                  className="flex flex-col items-center rounded border border-slate-700/80 bg-[#131A2F] py-1"
                >
                  <PixelHeroSprite heroId={previewRowHeroId} size={46} frameCol={item.col} />
                  <span className="mt-0.5 font-mono text-[9px] font-bold text-slate-400">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Slot Elemental Boss Sprite Sheet Uploader (1x5 each) */}
          <div className="mt-3.5 border-t border-slate-700/80 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-xs font-bold text-amber-300">
                อัปโหลด Sprite Sheet บอสธาตุทั้ง 5 (1×5)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                5 ช่องแนวนอน
              </span>
            </div>
            <div className="space-y-1.5">
              {BOSS_ELEMENTS_ORDER.map((el) => {
                const bInfo = ELEMENTAL_RAID_BOSSES[el];
                const elInfo = ELEMENT_INFO[el];
                const slot = bossSnap.entries[el];
                return (
                  <div
                    key={el}
                    className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B1020] px-2 py-1.5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-slate-700 bg-[#141B31]">
                      <BossIdlePreview element={el} size={36} frameCol={0} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <ElementCrest element={el} size={13} />
                        <span className="truncate text-[11px] font-bold text-white">
                          {bInfo.bossNameThai}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        ธาตุ{elInfo.nameThai} ·{' '}
                        {slot.isCustomUpload ? (
                          <span className="text-emerald-300">อัปโหลดเอง</span>
                        ) : (
                          <span>ชีต 1×5 หลัก</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        bossUploadTargetElementRef.current = el;
                        bossUploadInputRef.current?.click();
                      }}
                      className="flex items-center gap-1 rounded border border-emerald-500/60 bg-emerald-600/20 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-600/35"
                    >
                      <Upload className="h-3 w-3" />
                      อัปโหลด
                    </button>
                    {slot.isCustomUpload && (
                      <button
                        type="button"
                        onClick={() => {
                          bossSpriteSheetManager.resetBossSheet(el);
                          showToast(`คืนค่าชีตบอสธาตุ${elInfo.nameThai}เริ่มต้นแล้ว`);
                        }}
                        aria-label={`รีเซ็ตบอสธาตุ${elInfo.nameThai}`}
                        className="flex h-6 w-6 items-center justify-center rounded border border-slate-600 bg-[#1A223A] text-slate-300 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. MIDDLE: LEFT SIDEBAR + 2D BATTLEFIELD ==================== */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <aside className="z-20 flex w-20 flex-col items-center justify-between border-r border-[#E6C786]/25 bg-gradient-to-b from-[#101526] to-[#0B0E17] py-3 sm:w-24">
          <div className="flex flex-col items-center gap-2">
            {sidebarItems.map((item) => {
              const active = activeTab === item.key;

              // Section 3: Direct-sliced Cosmic 4-Point Star Emblem for the Summon sidebar button
              if (item.key === 'Summon') {
                return (
                  <div key={item.key} className="relative">
                    <CosmicSummonButton
                      compact
                      gems={profile.gems}
                      onClick={() => {
                        soundFX.playConfirmChime();
                        setActiveTab('Summon');
                      }}
                    />
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="pointer-events-none absolute -top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#FFF2CC]/75 bg-rose-600 px-1 font-mono text-[10px] font-bold text-white tabular-nums shadow">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.key === 'Play') {
                      soundFX.playUiClick();
                    } else {
                      soundFX.playModalOpen();
                    }
                    setActiveTab(item.key);
                  }}
                  className="ui-spring-btn relative h-15 w-16 sm:w-18"
                >
                  <div
                    className={`ui-chamfer-card h-full w-full ${
                      active ? 'ui-chamfer-card-gold shadow-[0_0_16px_rgba(230,199,134,0.35)]' : ''
                    }`}
                  >
                    <div
                      className={`ui-chamfer-card-inner flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-bold ${
                        active
                          ? 'bg-gradient-to-b from-[#3A2D1C] to-[#1A1624] text-[#FFF2CC]'
                          : 'text-slate-300 hover:text-[#FFF2CC]'
                      }`}
                    >
                      <span className={active ? 'text-[#FFF2CC]' : 'text-[#E6C786]/85'}>
                        {item.icon}
                      </span>
                      <span className="whitespace-nowrap">{item.label}</span>
                    </div>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#FFF2CC]/60 bg-rose-600 px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Dedicated Speaker Mute / Unmute Toggle right on the Left Icon Bar (UI Kit Section 3) */}
          <button
            type="button"
            onClick={() => soundFX.toggleMute()}
            aria-label={muted ? 'เปิดเสียงและเพลงประกอบ' : 'ปิดเสียงและเพลงประกอบ'}
            title={muted ? 'เปิดเสียง SFX & BGM' : 'ปิดเสียง SFX & BGM'}
            className="ui-spring-btn h-11 w-16 sm:w-18"
          >
            <div className="ui-chamfer-card h-full w-full">
              <div
                className={`ui-chamfer-card-inner flex h-full w-full flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
                  muted ? 'bg-rose-950/70 text-rose-200' : 'text-[#E6C786]'
                }`}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{muted ? 'ปิดเสียง' : 'เสียงเปิด'}</span>
              </div>
            </div>
          </button>
        </aside>

        {/* Center 2D Parallax Battlefield + 60 FPS Collision-Synced Canvas */}
        <main className="relative flex-1 overflow-hidden bg-[#0E1324]">
          {/* Scrolling Parallax Background */}
          <div
            className="pixelated pointer-events-none absolute inset-0 bg-repeat-x bg-cover opacity-90 transition-opacity duration-500"
            style={{
              backgroundImage: `url(${isBossWave || mode === 'Dungeon' ? BOSS_ARENA_BG : NORMAL_ARENA_BG})`,
              backgroundPositionX: `-${Math.floor(parallaxOffset)}px`,
              backgroundPositionY: 'bottom',
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/80 via-transparent to-[#080B14]/45" />

          {/* 60 FPS Pixel-Art Combat & Collision-Synced VFX Canvas */}
          <BattlefieldCanvas worldRef={worldRef as React.MutableRefObject<CombatWorldState>} />

          {/* Top-Center Direct-Sliced Dragon-Crest BOSS Lv.X HP Bar + Shield + Rage Gauge HUD (UI Kit Section 4) */}
          {bossHud && activeTab === 'Play' && (
            <div className="pointer-events-none absolute top-3 left-1/2 z-25 w-[min(94%,600px)] -translate-x-1/2">
              <div className="relative flex items-center pl-6">
                {/* Direct-sliced Dragon-Crest Boss Emblem attached overlapping the left edge of the HP bar */}
                <div className="absolute -left-1 z-20">
                  <DragonBossCrest
                    size={62}
                    elementColor={ELEMENT_INFO[bossHud.element].colorHex}
                  />
                </div>

                <div className="ui-chamfer-card ui-chamfer-card-gold relative w-full shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
                  <div className="ui-chamfer-card-inner relative py-2.5 pr-4 pl-11 backdrop-blur-xs">
                    <StarFlare size={16} className="absolute -top-1.5 right-4 z-10" delayMs={150} />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <GlowingElementOrb element={bossHud.element} size={24} />
                        <span className="truncate font-display text-sm font-bold text-[#FFF2CC] sm:text-base">
                          BOSS W.{bossHud.wave} · {bossHud.nameThai}
                        </span>
                        {bossHud.enrageTier > 0 && (
                          <span className="font-mono text-[10px] font-bold text-rose-300 tabular-nums">
                            ENRAGE Lv.{bossHud.enrageTier}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold tabular-nums">
                        {bossHud.shieldHp > 0 && (
                          <span className="flex items-center gap-1 text-[#FFF2CC]">
                            <Shield className="h-3 w-3 text-[#E6C786]" />
                            {bossHud.shieldHp.toLocaleString()}
                          </span>
                        )}
                        <span className="text-rose-200">
                          {bossHud.hp.toLocaleString()} / {bossHud.maxHP.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Angled Slanted Crimson-Gold Boss HP Bar (Section 4 geometry) */}
                    <div
                      className="relative mt-1.5 h-3.5 w-full overflow-hidden border border-[#E6C786]/75 bg-[#090611] shadow-inner"
                      style={{
                        clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
                      }}
                    >
                      <div
                        className="h-full bg-gradient-to-r from-[#9F1239] via-[#E11D48] to-[#FB7185] transition-all duration-150"
                        style={{
                          width: `${Math.max(0, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHP)) * 100))}%`,
                        }}
                      />
                      {bossHud.shieldHp > 0 && bossHud.maxShieldHp > 0 && (
                        <div
                          className="absolute inset-y-0 right-0 bg-gradient-to-l from-[#FFF2CC] to-[#E6C786]/80 transition-all duration-150"
                          style={{
                            width: `${Math.max(2, Math.min(100, (bossHud.shieldHp / Math.max(1, bossHud.maxHP)) * 100))}%`,
                          }}
                        />
                      )}
                    </div>

                    {/* Boss Rage / Calamity Gauge (0–100%) + Active Debuffs */}
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-wide text-[#E6C786] whitespace-nowrap">
                        RAGE {bossHud.bossGauge}%
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-[#E6C786]/35 bg-[#080912]">
                        <div
                          className={`h-full transition-all duration-150 ${
                            bossHud.bossGauge >= 80
                              ? 'animate-pulse bg-gradient-to-r from-[#E6C786] via-orange-400 to-rose-500'
                              : 'bg-gradient-to-r from-[#B08B45] to-[#E6C786]'
                          }`}
                          style={{ width: `${bossHud.bossGauge}%` }}
                        />
                      </div>
                      {bossHud.squadDebuffs.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold text-rose-300">
                          {bossHud.squadDebuffs.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Crimson Boss Calamity Ultimate Warning Banner */}
          {bossWarning && (
            <div
              key={bossWarning.id}
              className="pointer-events-none absolute top-28 left-1/2 z-35 w-[min(92%,520px)] -translate-x-1/2 animate-pulse"
            >
              <div className="flex items-center justify-center gap-3 rounded-xl border border-[#E6C786]/85 bg-gradient-to-r from-[#3A0614]/95 via-[#6E0B22]/95 to-[#3A0614]/95 px-5 py-2.5 text-center shadow-[0_0_32px_rgba(244,63,94,0.65)]">
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#FFF2CC]" />
                <div>
                  <div className="font-display text-sm font-bold tracking-wide text-[#FFF2CC] sm:text-base">
                    คำเตือน: บอสกำลังใช้ท่าไม้ตาย!
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-white">
                    {bossWarning.bossNameThai} · {bossWarning.skillNameThai}
                  </div>
                </div>
                <AlertTriangle className="h-6 w-6 shrink-0 text-[#FFF2CC]" />
              </div>
            </div>
          )}

          {/* Chamfered Winged VICTORY Boss Loot Summary Modal (UI Kit Section 1) */}
          {raidVictoryLoot && activeTab === 'Play' && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#04060D]/80 p-4 backdrop-blur-xs">
              <ChamferedModalFrame className="w-full max-w-lg" surfaceClassName="p-6">
                <WingedVictoryBanner
                  subtitle={`${raidVictoryLoot.bossNameThai} · Wave ${raidVictoryLoot.wave} พิชิตสำเร็จ!`}
                />

                {/* Staggered Chamfered Reward Grid with Direct-Sliced Icons */}
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div
                    style={{ '--stagger-i': 0 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <GlowingElementOrb element={raidVictoryLoot.element} size={18} />
                        <span className="truncate">
                          {ELEMENT_INFO[raidVictoryLoot.element].stoneNameThai}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-[#FFF2CC] tabular-nums">
                        +{raidVictoryLoot.stones.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 1 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <CurrencyKitIcon kind="gem" size={18} />
                        <span>เพชร</span>
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-sky-200 tabular-nums">
                        +{raidVictoryLoot.gems.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 2 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <CurrencyKitIcon kind="gold" size={18} />
                        <span>ทอง</span>
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-[#E6C786] tabular-nums">
                        +{raidVictoryLoot.gold.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 3 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <ItemKitIcon kind="crystal" size={18} />
                        <span>หินสุ่มนิสัย</span>
                      </div>
                      <div className="mt-1 font-mono text-base font-bold text-purple-200 tabular-nums">
                        +{raidVictoryLoot.traitTokens}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 4 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        <CurrencyKitIcon kind="shard" size={18} />
                        <span>เศษดาว</span>
                      </div>
                      <div className="mt-1 font-mono text-base font-bold text-fuchsia-200 tabular-nums">
                        +{raidVictoryLoot.starFragments}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ '--stagger-i': 5 } as React.CSSProperties}
                    className="ui-card-stagger ui-chamfer-card"
                  >
                    <div className="ui-chamfer-card-inner p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                        {raidVictoryLoot.droppedGearTemplateId &&
                        GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId] ? (
                          <ItemSheetIcon
                            slice={GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId].iconSlice}
                            rarity={GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId].rarity}
                            size={22}
                          />
                        ) : (
                          <ChestSheetIcon slice="chest_raid" rarity="SSR" size={22} />
                        )}
                        <span>โบนัสหีบอุปกรณ์</span>
                      </div>
                      {raidVictoryLoot.droppedGearTemplateId &&
                      GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId] ? (
                        <div
                          className={`mt-1 truncate text-xs font-bold ${
                            GEAR_RARITY_INFO[
                              GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId].rarity
                            ].textClass
                          }`}
                        >
                          [{GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId].rarity}]{' '}
                          {GEAR_TEMPLATES[raidVictoryLoot.droppedGearTemplateId].nameThai}
                        </div>
                      ) : (
                        <div className="mt-1 text-xs font-semibold text-slate-500">
                          ไม่ดรอปในรอบนี้
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pointed Hexagonal Confirm / Cancel Action Buttons (UI Kit Section 3) */}
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <ChamferButton
                    variant="confirm"
                    shimmer
                    className="w-full"
                    innerClassName="w-full py-2.5 px-3"
                    onClick={() => {
                      soundFX.playConfirmChime();
                      handleStartElementalRaid(
                        raidVictoryLoot.element,
                        raidVictoryLoot.wave + 1
                      );
                    }}
                  >
                    <span>ท้าทาย Wave {raidVictoryLoot.wave + 1}</span>
                    <ChevronRight className="h-4 w-4 text-[#FFF2CC]" />
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-2.5 px-3 text-sky-200"
                    onClick={() => {
                      soundFX.playUiClick();
                      handleStartElementalRaid(
                        raidVictoryLoot.element,
                        raidVictoryLoot.wave
                      );
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-sky-300" />
                    <span>ฟาร์ม W.{raidVictoryLoot.wave} ซ้ำ</span>
                  </ChamferButton>
                  <ChamferButton
                    variant="cancel"
                    className="w-full"
                    innerClassName="w-full py-2.5 px-3"
                    onClick={() => {
                      soundFX.playModalOpen();
                      setRaidVictoryLoot(null);
                      setActiveTab('Modes');
                    }}
                  >
                    <Flag className="h-3.5 w-3.5 text-[#E6C786]" />
                    <span>เลือกโหมดอื่น</span>
                  </ChamferButton>
                </div>
              </ChamferedModalFrame>
            </div>
          )}

          {/* Large Center "WAVE X" Arcade Banner */}
          {waveBanner && (
            <div
              key={waveBanner.id}
              className="animate-wave-banner pointer-events-none absolute top-10 left-1/2 z-30 flex flex-col items-center text-center"
            >
              <div
                className={`pixel-border rounded-lg border-2 px-8 py-3 shadow-2xl ${
                  waveBanner.isBoss
                    ? 'border-rose-400 bg-[#3B0A1A]/95'
                    : 'border-amber-400 bg-[#141B34]/92'
                }`}
              >
                <div className="flex items-center justify-center gap-2.5">
                  {waveBanner.isBoss && <AlertTriangle className="h-7 w-7 text-rose-400" />}
                  <span
                    className={`font-display text-3xl font-bold tracking-wider sm:text-5xl ${
                      waveBanner.isBoss ? 'text-rose-200' : 'text-white'
                    }`}
                  >
                    {waveBanner.titleOverride ??
                      (waveBanner.isBoss ? `BOSS WAVE ${waveBanner.wave}` : `WAVE ${waveBanner.wave}`)}
                  </span>
                </div>
                <div
                  className={`mt-1 font-display text-sm font-bold sm:text-base ${
                    waveBanner.isBoss ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {waveBanner.subtitleOverride ??
                    (waveBanner.isBoss
                      ? `คลื่นบอสที่ ${waveBanner.wave} · เตรียมรับการโจมตีรุนแรง!`
                      : `คลื่น ${waveBanner.wave} · ${
                          mode === 'ElementalRaid'
                            ? ELEMENTAL_RAID_BOSSES[raidElement].raidNameThai
                            : GAME_MODES[mode].nameThai
                        }`)}
                </div>
              </div>
            </div>
          )}

          {/* Crisp Top Anime Cut-In Banner */}
          <UltimateVfxOverlay scene={ultScene} />

          {/* Toast Notification */}
          {toast && (
            <div className="pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-lg border border-amber-400/70 bg-[#141A2E]/95 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg whitespace-nowrap">
              {toast}
            </div>
          )}

          {/* In-Game Modal Overlays */}
          <GameModals
            activeTab={activeTab}
            onClose={() => setActiveTab('Play')}
            profile={profile}
            currentMode={mode}
            currentRaidElement={raidElement}
            currentRaidWave={wave}
            onAutoEquipBestTeam={handleAutoEquipBestTeam}
            onAutoEquipBestGear={handleAutoEquipBestGear}
            onToggleHeroInSquad={handleToggleHeroInSquad}
            onRerollTrait={handleRerollTrait}
            onUpgradeHeroStar={handleUpgradeHeroStar}
            onSalvageHeroCopy={handleSalvageHeroCopy}
            onLevelUpHero={handleLevelUpHero}
            onBreakthroughHero={handleBreakthroughHero}
            onToggleAutoSalvage={handleToggleAutoSalvage}
            onEquipGear={handleEquipGear}
            onUnequipGear={handleUnequipGear}
            onEnhanceGear={handleEnhanceGear}
            onLimitBreakGear={handleLimitBreakGear}
            onSummon={handleSummon}
            onSwitchMode={handleSwitchMode}
            onStartElementalRaid={handleStartElementalRaid}
            onResetSave={handleResetSave}
          />
        </main>
      </div>

      {/* ==================== 3. BOTTOM SQUAD BAR + COSMIC STAR SUMMON BUTTON ==================== */}
      <div className="z-20 flex items-stretch gap-3 border-t border-[#E6C786]/30 bg-gradient-to-t from-[#090C14] to-[#111626] px-4 py-2.5">
        <div className="grid flex-1 grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[0, 1, 2, 3].map((slot) => {
            const heroId = profile.equippedSquad[slot];
            const owned = heroId ? profile.ownedHeroes[heroId] : null;
            const def = heroId ? HEROES[heroId] : null;
            const liveUnit = squadHud.find((h) => h.slotIndex === slot);

            if (!owned || !def || !liveUnit) {
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    soundFX.playModalOpen();
                    setActiveTab('Heroes');
                  }}
                  className="ui-spring-btn flex items-center justify-center rounded-xl border border-dashed border-[#E6C786]/35 bg-[#0E1322] p-3 text-xs text-slate-400 hover:border-[#E6C786] hover:text-[#FFF2CC]"
                >
                  + เพิ่มฮีโร่ช่องที่ {slot + 1}
                </button>
              );
            }

            const hpPct = Math.max(0, Math.min(100, (liveUnit.hp / Math.max(1, liveUnit.maxHP)) * 100));
            const enPct = Math.max(0, Math.min(100, liveUnit.energy));
            const ultReady = enPct >= 100 && liveUnit.hp > 0;
            const isUR = def.rarity === 'UR';
            const rInfo = RARITY_INFO[def.rarity];
            const elem = ELEMENT_INFO[def.element];

            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  if (ultReady) {
                    soundFX.playConfirmChime();
                    castUltimate(slot);
                  }
                }}
                className={`ui-spring-btn text-left ${ultReady ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div
                  className={`ui-chamfer-card h-full w-full ${
                    ultReady
                      ? 'ui-chamfer-card-gold shadow-[0_0_20px_rgba(230,199,134,0.36)]'
                      : ''
                  }`}
                >
                  <div
                    className={`ui-chamfer-card-inner relative flex h-full items-center gap-2.5 p-2.5 ${
                      ultReady && isUR
                        ? 'bg-gradient-to-br from-[#2B153A] via-[#1C1634] to-[#101424]'
                        : ''
                    }`}
                  >
                    <HeroPortraitFrame heroId={def.id} size={52} facing="right" frameCol={SPRITE_COL.IDLE} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <RoleDiamondBadge role={resolveHeroRoleKind(def)} size={20} />
                          <RarityBadge rarity={def.rarity} compact />
                          <span className={`truncate font-display text-sm font-bold ${rInfo.textClass}`}>
                            {def.nameThai}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-[#E6C786] tabular-nums">
                          ★{owned.stars}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-slate-400">
                        <span className="truncate">
                          {elem.nameThai} Lv.{owned.level}/{owned.levelCap}
                          {owned.traitId && TRAITS[owned.traitId] ? ` · ${TRAITS[owned.traitId].nameThai}` : ''}
                        </span>
                      </div>

                      {/* Sleek Obsidian-Gold HP Bar */}
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#E6C786]/25 bg-[#080B14]">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-150"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>

                      {/* Pointed Hexagonal ULTIMATE READY Bar (Section 4) when full, else Energy Gauge */}
                      {ultReady ? (
                        <UltimateReadyBar
                          className="mt-1"
                          isUR={isUR}
                          label={isUR ? 'ULTIMATE READY' : rInfo.readyLabelThai}
                        />
                      ) : (
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#080B14]">
                          <div
                            className={`h-full transition-all duration-150 ${
                              isUR ? 'bg-purple-400/85' : 'bg-sky-400/85'
                            }`}
                            style={{ width: `${enPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Cosmic Star SUMMON Button with Opposing Rotating Rings & Twinkling Sparkles */}
        <CosmicSummonButton
          gems={profile.gems}
          onClick={() => {
            soundFX.playConfirmChime();
            setActiveTab('Summon');
          }}
        />
      </div>
    </div>
  );
};
