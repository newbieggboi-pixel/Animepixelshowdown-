# PIXEL SHOWDOWN — MASTER TECHNICAL SPEC

## 1. Tech Stack & Core Constraints
- **Frontend UI:** React (Mobile-first vertical layout)
- **Game Engine:** PixiJS (WebGL, 60 FPS, `scaleMode: 'nearest'`, `antialias: false`)
- **Backend / Auth / Save:** Supabase (Google OAuth + Cloud Save)
- **Hosting:** Vercel / GitHub Pages
- **Golden Rule:** Keep PixiJS Game Loop (`app.ticker`) completely separate from React `useState`. Always `.destroy()` finished VFX and `.clear()` Pixi Graphics before redrawing.

## 2. Locked Game Design Decisions
- **Team Size:** 5 Characters (Front Row / Back Row Formation affects targeting & stat bonuses)
- **Combat Type:** Hybrid Turn-Based (Switch Auto/Manual anytime during battle)
- **Turn Order:** Speed Gauge (Higher SPD acts more frequently)
- **Progression Pace:** Balanced (Include Sweep & Idle Rewards to reduce repetitive grinding)

## 3. Data-Driven Architecture (DO NOT hardcode per character)
- **Elements (5):** Fire > Wind > Water > Fire; Light <-> Dark
- **Classes (7):** Warrior, Assassin, Mage, Ranger, Defender, Support, Debuffer
- **Rarity (5):** N, R, SR, SSR, UR (plus SECRET if applicable)
- **Skill Kit (5 Slots):** Basic Attack, Active Skill 1, Active Skill 2, Ultimate (Energy-based), Passive/Trait
- **Equipment (6 Slots):** Weapon, Armor, Helmet, Boots, Accessory 1, Accessory 2 (Main Stat + Substats + 4-pc Set Bonus)

## 4. Core Modules (Single Source of Truth)
- `CharacterData`: Unified schema for heroes & enemies
- `StatusEffectManager`: Centralized Buffs (`ATK_UP`, `DEF_UP`, `SPD_UP`, `CRIT_UP`, `SHIELD`), Debuffs (`BURN`, `SHOCK`, `DEF_DOWN`, `ATK_DOWN`, `STUN`)
- `CombatCalculator`: Pure damage, element, crit, shield, and synergy calculation
- `TurnManager`: Speed-based turn order + Turn Order Bar
- `CombatController`: State machine (`IDLE -> TURN_START -> EXECUTING_ACTION -> RESOLVING_VFX -> TURN_END -> NEXT_TURN`) + Skill Queue (max 3)
- `AutoBattleAI`: Priority logic (1. Heal/Shield < 50% HP -> 2. Buff/Debuff -> 3. Synergy DPS Finisher)

## 5. Strict AI Coding Rules
1. Read this spec before modifying any code.
2. NEVER create duplicate managers or rewrite the Combat Engine when adding new heroes/bosses.
3. All new characters/bosses must strictly follow `CharacterData` schema.
4. Preserve existing Supabase save compatibility, PixiJS 60 FPS optimizations, and mobile UI layout.
