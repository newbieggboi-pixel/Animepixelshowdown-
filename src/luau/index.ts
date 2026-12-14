import JSZip from 'jszip';
import {
  SPRITE_CONFIG_LUA,
  SPRITE_ANIMATOR_LUA,
  HERO_CONFIG_LUA,
  BOSS_CONFIG_LUA,
  GEAR_CONFIG_LUA,
  TEAM_OPTIMIZER_LUA,
} from './modules';
import {
  DATA_MANAGER_SERVER_LUA,
  GACHA_SERVICE_SERVER_LUA,
  COMBAT_ENGINE_SERVER_LUA,
} from './serverScripts';
import {
  SOUND_MANAGER_CLIENT_LUA,
  UI_BUILDER_CLIENT_LUA,
  BATTLE_VISUALIZER_CLIENT_LUA,
} from './clientScripts';

export interface LuauScriptFile {
  id: string;
  service: 'ReplicatedStorage/Modules' | 'ServerScriptService' | 'StarterPlayer/StarterPlayerScripts' | 'Rojo Project';
  scriptType: 'ModuleScript' | 'Script' | 'LocalScript' | 'JSON';
  filename: string;
  studioPath: string;
  rojoPath: string;
  summaryThai: string;
  code: string;
}

export const ROJO_PROJECT_JSON = `{
  "name": "AnimePixelMoonLegends",
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "$className": "ReplicatedStorage",
      "Modules": {
        "$path": "src/ReplicatedStorage/Modules"
      }
    },
    "ServerScriptService": {
      "$className": "ServerScriptService",
      "$path": "src/ServerScriptService"
    },
    "StarterPlayer": {
      "$className": "StarterPlayer",
      "StarterPlayerScripts": {
        "$className": "StarterPlayerScripts",
        "$path": "src/StarterPlayer/StarterPlayerScripts"
      }
    }
  }
}
`;

export const STUDIO_README_MD = `# ตำนานพิกเซลจันทราทมิฬ (Anime Pixel Moon Legends) — Roblox Luau Project

โค้ดเกมแนว 2D Pixel-Art Anime Auto-Battler / Wave Defense บน Roblox ที่รันทั้งหมดใน 2D ScreenGui พร้อมภาษาไทยครบทุกเมนู ชุด Fantasy RPG UI Asset Kit (\`rbxassetid://138819673915853\`), แผ่นปุ่มควบคุมและปุ่มอัญเชิญ (\`rbxassetid://136673251491201\`), แผ่นไอคอนอุปกรณ์และตั๋ว (\`rbxassetid://124664729841069\`), ระบบเสียง \`SoundManager.client.lua\`, บอสเรด 5 ธาตุ 1x5, อุปกรณ์ 3 ช่อง + ตีบวก/ปลดลิมิต/โบนัสเซ็ท 5 ชุด และตัดเฟรมตัวละครพื้นหลังโปร่งใสจาก Master Sprite Sheet 4x4 (\`rbxassetid://75482847292782\`, 1024x1024, ช่องละ 256x256)

## โครงสร้างไฟล์สำหรับ Roblox Studio / Rojo / Acode

1. \`ReplicatedStorage/Modules/SpriteConfig.lua\` (ModuleScript)
2. \`ReplicatedStorage/Modules/SpriteAnimator.lua\` (ModuleScript)
3. \`ReplicatedStorage/Modules/HeroConfig.lua\` (ModuleScript)
4. \`ReplicatedStorage/Modules/BossConfig.lua\` (ModuleScript — 5 Elemental Raid Bosses 1x5 Sheets + 2.45x Scale + Wave Scaling)
5. \`ReplicatedStorage/Modules/GearConfig.lua\` (ModuleScript)
6. \`ReplicatedStorage/Modules/TeamOptimizer.lua\` (ModuleScript)
7. \`ServerScriptService/DataManager.server.lua\` (Script)
8. \`ServerScriptService/GachaService.server.lua\` (Script)
9. \`ServerScriptService/CombatEngine.server.lua\` (Script)
10. \`StarterPlayer/StarterPlayerScripts/SoundManager.client.lua\` (LocalScript — SoundService UI SFX + Dynamic Campaign/BossRaid BGM + Mute Toggle)
11. \`StarterPlayer/StarterPlayerScripts/UIBuilder.client.lua\` (LocalScript — UIKitAtlas rbxassetid://138819673915853 ครบทั้ง 6 หมวด + Fullscreen IgnoreGuiInset=true)
12. \`StarterPlayer/StarterPlayerScripts/BattleVisualizer.client.lua\` (LocalScript — 2.45x Ground-Anchored Boss + Hit-and-Run + UR Cut-in)

## วิธีติดตั้งอย่างรวดเร็ว

### วิธีที่ 1: ใช้ Rojo (แนะนำสำหรับ Acode / GitHub / VS Code)
1. แตกไฟล์ ZIP นี้ลงในโฟลเดอร์โปรเจกต์
2. รันคำสั่ง \`rojo serve default.project.json\`
3. เชื่อมต่อผ่านปลั๊กอิน Rojo ใน Roblox Studio แล้วกด Play ได้ทันที

### วิธีที่ 2: วางสคริปต์ใน Roblox Studio ด้วยตนเอง
1. สร้าง Folder ชื่อ \`Modules\` ไว้ใน \`ReplicatedStorage\` แล้ววาง ModuleScript ทั้ง 6 ไฟล์
2. วาง Script ทั้ง 3 ไฟล์ไว้ใน \`ServerScriptService\`
3. วาง LocalScript ทั้ง 3 ไฟล์ไว้ใน \`StarterPlayer > StarterPlayerScripts\`
4. เปิดใช้งาน **Enable Studio Access to API Services** ใน Game Settings > Security เพื่อให้ \`DataStoreService\` บันทึกข้อมูลได้
5. ไม่ต้องสร้าง RemoteEvent/RemoteFunction หรือ ScreenGui เอง — เซิร์ฟเวอร์และ UIBuilder จะสร้างให้อัตโนมัติ!
`;

export const LUAU_SCRIPTS: LuauScriptFile[] = [
  {
    id: 'sprite-config',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'SpriteConfig.lua',
    studioPath: 'ReplicatedStorage/Modules/SpriteConfig.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/SpriteConfig.lua',
    summaryThai: 'ตั้งค่า Sprite Sheet 4 ชุด 16 ตัวละคร (4x5 20 เฟรมต่อแผ่น: 121451152733839 / 132148869649405 / 90448315235831 / 102616935462542) พร้อม ResampleMode.Default และรองรับชีตเดิมครบ',
    code: SPRITE_CONFIG_LUA,
  },
  {
    id: 'sprite-animator',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'SpriteAnimator.lua',
    studioPath: 'ReplicatedStorage/Modules/SpriteAnimator.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/SpriteAnimator.lua',
    summaryThai: 'ควบคุมแอนิเมชัน 5 คอลัมน์ (Idle, Attack, Charge, Skill/Ultimate, Dash) พร้อม ApplyFrame / ApplyAction ตัดเฟรมตรงพิกัดไม่ติดขอบและ OOP Controller ครบชุด',
    code: SPRITE_ANIMATOR_LUA,
  },
  {
    id: 'hero-config',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'HeroConfig.lua',
    studioPath: 'ReplicatedStorage/Modules/HeroConfig.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/HeroConfig.lua',
    summaryThai: 'ฐานข้อมูลฮีโร่ 22 ตัว แบ่งระดับสมดุล (UR 2: Rimuru/SungJinWoo · SSR 4 · SR 8 · R 8) พร้อมเรต 60/31/8/1% และเชื่อม SpriteKey ตรงกับ SpriteConfig',
    code: HERO_CONFIG_LUA,
  },
  {
    id: 'boss-config',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'BossConfig.lua',
    studioPath: 'ReplicatedStorage/Modules/BossConfig.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/BossConfig.lua',
    summaryThai: 'บอสเรดธาตุทั้ง 5 ตัว (ชีต 1x5 BossSheets, สกิล 2/3 ครบ 5 ธาตุ และสูตรดรอปตาม Wave)',
    code: BOSS_CONFIG_LUA,
  },
  {
    id: 'gear-config',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'GearConfig.lua',
    studioPath: 'ReplicatedStorage/Modules/GearConfig.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/GearConfig.lua',
    summaryThai: 'ระบบอุปกรณ์ 3 ช่อง (อาวุธ, ชุดเกราะ, เครื่องประดับ) ใช้แผ่นไอคอน rbxassetid://124664729841069 ตีบวกเพชร +0..+10 ปลดลิมิต +5 และโบนัสเซ็ท 3 ชิ้น 5 ชุด',
    code: GEAR_CONFIG_LUA,
  },
  {
    id: 'team-optimizer',
    service: 'ReplicatedStorage/Modules',
    scriptType: 'ModuleScript',
    filename: 'TeamOptimizer.lua',
    studioPath: 'ReplicatedStorage/Modules/TeamOptimizer.lua',
    rojoPath: 'src/ReplicatedStorage/Modules/TeamOptimizer.lua',
    summaryThai: 'คำนวณพลังรบ (CP) ตามอัตราเติบโตแยกแรงก์ (+7%/+8.5%/+10.5%/+14%/Lv) และจัดตัว/อุปกรณ์ที่ดีที่สุด',
    code: TEAM_OPTIMIZER_LUA,
  },
  {
    id: 'data-manager',
    service: 'ServerScriptService',
    scriptType: 'Script',
    filename: 'DataManager.server.lua',
    studioPath: 'ServerScriptService/DataManager.server.lua',
    rojoPath: 'src/ServerScriptService/DataManager.server.lua',
    summaryThai: 'จัดเก็บข้อมูลด้วย DataStoreService (pcall + Auto-Save + BindToClose) เริ่มต้น 900 เพชร / 1,500 ทอง / ทีม R-SR Lv.1 และเพดานเลเวล 20/50/80/100',
    code: DATA_MANAGER_SERVER_LUA,
  },
  {
    id: 'gacha-service',
    service: 'ServerScriptService',
    scriptType: 'Script',
    filename: 'GachaService.server.lua',
    studioPath: 'ServerScriptService/GachaService.server.lua',
    rojoPath: 'src/ServerScriptService/GachaService.server.lua',
    summaryThai: 'ระบบกาชาฝั่งเซิร์ฟเวอร์ (R 60% · SR 31% · SSR 8% · UR 1%) ดึงเรตจาก HeroConfig.RarityInfo ครบทุกระดับพร้อมตู้ Limited 2 UR และ fallback R -> SR',
    code: GACHA_SERVICE_SERVER_LUA,
  },
  {
    id: 'combat-engine',
    service: 'ServerScriptService',
    scriptType: 'Script',
    filename: 'CombatEngine.server.lua',
    studioPath: 'ServerScriptService/CombatEngine.server.lua',
    rojoPath: 'src/ServerScriptService/CombatEngine.server.lua',
    summaryThai: 'เอนจินต่อสู้สเกลศัตรูแบบ Exponential (HP 1.12^w, ATK/DEF 1.09^w) รางวัลเพชรเวฟบอสสมดุล, Passive ครบ 16 ฮีโร่ใหม่ และแยก ActiveSkill / UR Ultimate',
    code: COMBAT_ENGINE_SERVER_LUA,
  },
  {
    id: 'sound-manager',
    service: 'StarterPlayer/StarterPlayerScripts',
    scriptType: 'LocalScript',
    filename: 'SoundManager.client.lua',
    studioPath: 'StarterPlayer/StarterPlayerScripts/SoundManager.client.lua',
    rojoPath: 'src/StarterPlayer/StarterPlayerScripts/SoundManager.client.lua',
    summaryThai: 'ระบบเสียง SoundService ครบชุด (UIClick, ButtonBounce, ModalPop, SummonChime, BossWarning, VictoryFanfare และ Crossfade Campaign/BossRaid BGM + ปุ่ม Mute)',
    code: SOUND_MANAGER_CLIENT_LUA,
  },
  {
    id: 'ui-builder',
    service: 'StarterPlayer/StarterPlayerScripts',
    scriptType: 'LocalScript',
    filename: 'UIBuilder.client.lua',
    studioPath: 'StarterPlayer/StarterPlayerScripts/UIBuilder.client.lua',
    rojoPath: 'src/StarterPlayer/StarterPlayerScripts/UIBuilder.client.lua',
    summaryThai: '2D ScreenGui Fullscreen เชื่อม SpriteAnimator + SpriteKey ครบทั้ง 16 ฮีโร่ใหม่, รองรับบทบาท Magic, Preload ชีตใหม่ทั้ง 4 แผ่น และคงตัวแปร local < 150',
    code: UI_BUILDER_CLIENT_LUA,
  },
  {
    id: 'battle-visualizer',
    service: 'StarterPlayer/StarterPlayerScripts',
    scriptType: 'LocalScript',
    filename: 'BattleVisualizer.client.lua',
    studioPath: 'StarterPlayer/StarterPlayerScripts/BattleVisualizer.client.lua',
    rojoPath: 'src/StarterPlayer/StarterPlayerScripts/BattleVisualizer.client.lua',
    summaryThai: 'แสดงแอนิเมชันสไปรต์ 4x5 ผ่าน SpriteAnimator ครบทั้ง 16 ฮีโร่ใหม่ รองรับตีใกล้-สกิลไกล, UR Cut-in และ VFX ตามธาตุ',
    code: BATTLE_VISUALIZER_CLIENT_LUA,
  },
  {
    id: 'rojo-project',
    service: 'Rojo Project',
    scriptType: 'JSON',
    filename: 'default.project.json',
    studioPath: 'default.project.json',
    rojoPath: 'default.project.json',
    summaryThai: 'ไฟล์ตั้งค่า Rojo สำหรับซิงก์สคริปต์ทั้ง 12 ไฟล์จาก Acode/GitHub เข้า Roblox Studio โดยตรง',
    code: ROJO_PROJECT_JSON,
  },
];

export async function downloadRojoZip(): Promise<void> {
  const zip = new JSZip();
  for (const script of LUAU_SCRIPTS) {
    zip.file(script.rojoPath, script.code);
  }
  zip.file('README.md', STUDIO_README_MD);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'AnimePixelMoonLegends-Roblox-Rojo.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadSingleScript(script: LuauScriptFile): void {
  const blob = new Blob([script.code], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = script.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
