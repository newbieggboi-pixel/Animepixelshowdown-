// Complete, production-ready Roblox Luau ModuleScripts for ReplicatedStorage/Modules

export const SPRITE_CONFIG_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/SpriteConfig.lua
	Zero-Bleed 2D Sprite Configuration (4-Sheet 16-Character Roster + Legacy 2-Sheet Compatibility)
	- Roster Sheet 1 (121451152733839, 4x5): Sazuke, Tanjiri, Zenitso, Goju
	- Roster Sheet 2 (132148869649405, 4x5): Narito, Goko, Kenpach, Goni
	- Roster Sheet 3 (90448315235831,  4x5): Makimi, Megumim, Ayanokoju, Kaneko
	- Roster Sheet 4 (102616935462542, 4x5): Ichigu, Cido, Frierem, Himmek
	- Columns: 0 = Idle, 1 = Attack/Strike, 2 = Charge/Windup, 3 = Skill/Ultimate, 4 = Dash
]]

export type FacingDirection = "right" | "left"
export type FrameStateName = "IDLE" | "CHARGE" | "WINDUP" | "ATTACK" | "STRIKE" | "ULTIMATE" | "FOLLOW_THROUGH" | "DASH"

export type CharacterSkillProfile =
	"Rimuru"
	| "Gohan"
	| "Ichigo"
	| "SungJinWoo"
	| "Shizue"
	| "Kenpachi"
	| "Sazuke"
	| "Tanjiri"
	| "Zenitso"
	| "Goju"
	| "Narito"
	| "Goko"
	| "Kenpach"
	| "Goni"
	| "Makimi"
	| "Megumim"
	| "Ayanokoju"
	| "Kaneko"
	| "Ichigu"
	| "Cido"
	| "Frierem"
	| "Himmek"

export type CharacterFrameMap = {
	Idle: number,
	Attack: number,
	Charge: number,
	Skill: number,
	Dash: number,
}

export type CharacterSheetEntry = {
	TextureId: string,
	Row: number,
	Rows: number,
	Columns: number,
	Frames: CharacterFrameMap,
}

export type HeroSpriteInfo = {
	Profile: CharacterSkillProfile,
	CharacterSheet: string,
	VfxSheet: string,
	Row: number,
	VfxRow: number,
	TotalRows: number,
	CellWidth: number,
	CellHeight: number,
	AccentColor: Color3,
	SecondaryColor: Color3,
}

export type MultiSheetConfig = {
	SkillType: string,
	Sheets: {
		Base: string,
		Combat: string,
		Charge: string,
		Cast: string,
		VFX: string,
	},
	SheetSize: Vector2?,
	CellSize: Vector2,
	Rows: number?,
	Columns: number?,
}

local SpriteConfig = {}

-- Battle & Arena Background Image
SpriteConfig.Background = "rbxassetid://102474304732796"

-- Multi-Sheet Character Configurations (5 dedicated 2-row sheets per character)
local SASUKE_MULTI_SHEET: MultiSheetConfig = {
	SkillType = "Projectile", -- ยืนอยู่กับที่ เปลี่ยนแอนิเมชัน แล้วยิงโปรเจกไทล์
	Sheets = {
		Base   = "rbxassetid://114333827981632", -- แถว 1: ยืนปกติ | แถว 2: รูปหน้า UI
		Combat = "rbxassetid://97273356320442",  -- แถว 1: พุ่ง | แถว 2: โจมตีปกติ
		Charge = "rbxassetid://88686562884267",  -- แถว 1: เตรียมสกิล 1 | แถว 2: เตรียมสกิล 2
		Cast   = "rbxassetid://127042815597961", -- แถว 1: ปล่อยสกิล 1 | แถว 2: ท่ายิงโปรเจกไทล์
		VFX    = "rbxassetid://109990354564327", -- แถว 1: โปรเจกไทล์ | แถว 2: แรงระเบิด
	},
	-- ขนาดแผ่นหลังอัปขึ้น Roblox (1:1 สูงสุด 1024x1024) และขนาดต่อ 1 แถว (1 คอลัมน์ x 2 แถว = 1024x512)
	SheetSize = Vector2.new(1024, 1024),
	CellSize = Vector2.new(1024, 512),
	Rows = 2,
	Columns = 1,
}

SpriteConfig.Sasuke = SASUKE_MULTI_SHEET
SpriteConfig.MultiSheetCharacters = {
	Sasuke = SASUKE_MULTI_SHEET,
	Sazuke = SASUKE_MULTI_SHEET,
	UchihaSasuke = SASUKE_MULTI_SHEET,
} :: { [string]: MultiSheetConfig }

-- 4-Sheet 16-Character Roster Image Asset IDs (4 rows x 5 cols = 20 frames per sheet)
local ROSTER_SHEET_1_ID = "rbxassetid://121451152733839" -- Sazuke, Tanjiri, Zenitso, Goju
local ROSTER_SHEET_2_ID = "rbxassetid://132148869649405" -- Narito, Goko, Kenpach, Goni
local ROSTER_SHEET_3_ID = "rbxassetid://90448315235831"  -- Makimi, Megumim, Ayanokoju, Kaneko
local ROSTER_SHEET_4_ID = "rbxassetid://102616935462542" -- Ichigu, Cido, Frierem, Himmek

-- Legacy 2-Sheet Active Roster Compatibility IDs
local SHEET_1_ID = "rbxassetid://116947461263300" -- 1024x683 (4x5)
local SHEET_2_ID = "rbxassetid://112753166105112" -- 1024x576 (2x5)

-- ค่าสำรอง (Fallback) กรณีตัวละครใดไม่ได้ระบุ TextureId แยกไว้
SpriteConfig.TextureId = ROSTER_SHEET_1_ID

-- ขนาดตารางมาตรฐาน 4 แถว × 5 คอลัมน์ (รวม 20 เฟรมต่อแผ่น)
SpriteConfig.Rows = 4
SpriteConfig.TotalRows = 4
SpriteConfig.TotalCols = 5

-- คมชัดแบบ Pixel Art ไม่เบลอบนหน้าจอมือถือและเดสก์ท็อป
SpriteConfig.ResampleMode = Enum.ResamplerMode.Pixelated

SpriteConfig.CharacterSheets = {
	Sheet1 = SHEET_1_ID,
	Sheet2 = SHEET_2_ID,
	Roster1 = ROSTER_SHEET_1_ID,
	Roster2 = ROSTER_SHEET_2_ID,
	Roster3 = ROSTER_SHEET_3_ID,
	Roster4 = ROSTER_SHEET_4_ID,
}

SpriteConfig.VfxSheets = {
	Sheet1 = "rbxassetid://93238577646060", -- 1024x683 (4x5)
	Sheet2 = "rbxassetid://88026585436597", -- 1024x683 (4x5)
}

SpriteConfig.MasterSheetId = SHEET_1_ID

SpriteConfig.SheetWidth = 1024
SpriteConfig.SheetHeight = 683
SpriteConfig.StartX = 0
SpriteConfig.StartY = 0
SpriteConfig.CellWidth = 1024 / 5
SpriteConfig.CellHeight = 683 / 4
SpriteConfig.Sheet2Height = 576
SpriteConfig.Sheet2Rows = 2
SpriteConfig.Sheet2CellWidth = 1024 / 5
SpriteConfig.Sheet2CellHeight = 576 / 2

-- Updated Column Order: 0 = Idle, 1 = Attack/Strike, 2 = Charge/Windup, 3 = Skill/Ultimate, 4 = Dash
SpriteConfig.Columns = {
	IDLE = 0,
	ATTACK = 1,
	STRIKE = 1,
	CHARGE = 2,
	WINDUP = 2,
	ULTIMATE = 3,
	SKILL = 3,
	FOLLOW_THROUGH = 3,
	DASH = 4,
}

-- ดัชนีเฟรมต่อแถว: Row 1 = 1..5 | Row 2 = 6..10 | Row 3 = 11..15 | Row 4 = 16..20
SpriteConfig.Characters = {
	-- ชุดที่ 1: Sazuke (Multi-Sheet Sasuke Base: rbxassetid://114333827981632)
	["Sazuke"] = {
		TextureId = SASUKE_MULTI_SHEET.Sheets.Base,
		Row = 1,
		Rows = 2,
		Columns = 1,
		Frames = {
			Idle = 1,
			Attack = 1,
			Charge = 1,
			Skill = 1,
			Dash = 1,
		},
	},
	["Tanjiri"] = {
		TextureId = ROSTER_SHEET_1_ID,
		Row = 2,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 6,
			Attack = 7,
			Charge = 8,
			Skill = 9,
			Dash = 10,
		},
	},
	["Zenitso"] = {
		TextureId = ROSTER_SHEET_1_ID,
		Row = 3,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 11,
			Attack = 12,
			Charge = 13,
			Skill = 14,
			Dash = 15,
		},
	},
	["Goju"] = {
		TextureId = ROSTER_SHEET_1_ID,
		Row = 4,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 16,
			Attack = 17,
			Charge = 18,
			Skill = 19,
			Dash = 20,
		},
	},

	-- ชุดที่ 2: Narito (Row 1 Updated: rbxassetid://129685441104733)
	["Narito"] = {
		TextureId = "rbxassetid://129685441104733",
		Row = 1,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 1,
			Attack = 2,
			Charge = 3,
			Skill = 4,
			Dash = 5,
		},
	},
	["Goko"] = {
		TextureId = ROSTER_SHEET_2_ID,
		Row = 2,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 6,
			Attack = 7,
			Charge = 8,
			Skill = 9,
			Dash = 10,
		},
	},
	["Kenpach"] = {
		TextureId = ROSTER_SHEET_2_ID,
		Row = 3,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 11,
			Attack = 12,
			Charge = 13,
			Skill = 14,
			Dash = 15,
		},
	},
	["Goni"] = {
		TextureId = ROSTER_SHEET_2_ID,
		Row = 4,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 16,
			Attack = 17,
			Charge = 18,
			Skill = 19,
			Dash = 20,
		},
	},

	-- ชุดที่ 3: Makimi (Row 1 Updated: rbxassetid://114603781056829)
	["Makimi"] = {
		TextureId = "rbxassetid://114603781056829",
		Row = 1,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 1,
			Attack = 2,
			Charge = 3,
			Skill = 4,
			Dash = 5,
		},
	},
	["Megumim"] = {
		TextureId = ROSTER_SHEET_3_ID,
		Row = 2,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 6,
			Attack = 7,
			Charge = 8,
			Skill = 9,
			Dash = 10,
		},
	},
	["Ayanokoju"] = {
		TextureId = ROSTER_SHEET_3_ID,
		Row = 3,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 11,
			Attack = 12,
			Charge = 13,
			Skill = 14,
			Dash = 15,
		},
	},
	["Kaneko"] = {
		TextureId = ROSTER_SHEET_3_ID,
		Row = 4,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 16,
			Attack = 17,
			Charge = 18,
			Skill = 19,
			Dash = 20,
		},
	},

	-- ชุดที่ 4: Ichigu / Ichigo (Row 1 Updated: rbxassetid://86375117096243)
	["Ichigu"] = {
		TextureId = "rbxassetid://86375117096243",
		Row = 1,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 1,
			Attack = 2,
			Charge = 3,
			Skill = 4,
			Dash = 5,
		},
	},
	["Ichigo"] = {
		TextureId = "rbxassetid://86375117096243",
		Row = 1,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 1,
			Attack = 2,
			Charge = 3,
			Skill = 4,
			Dash = 5,
		},
	},
	["Cido"] = {
		TextureId = ROSTER_SHEET_4_ID,
		Row = 2,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 6,
			Attack = 7,
			Charge = 8,
			Skill = 9,
			Dash = 10,
		},
	},
	["Frierem"] = {
		TextureId = ROSTER_SHEET_4_ID,
		Row = 3,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 11,
			Attack = 12,
			Charge = 13,
			Skill = 14,
			Dash = 15,
		},
	},
	["Himmek"] = {
		TextureId = ROSTER_SHEET_4_ID,
		Row = 4,
		Rows = 4,
		Columns = 5,
		Frames = {
			Idle = 16,
			Attack = 17,
			Charge = 18,
			Skill = 19,
			Dash = 20,
		},
	},
} :: { [string]: CharacterSheetEntry }

local PROFILES: { [CharacterSkillProfile]: HeroSpriteInfo } = {
	Rimuru = {
		Profile = "Rimuru",
		CharacterSheet = SHEET_1_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet1,
		Row = 0,
		VfxRow = 3,
		TotalRows = 4,
		CellWidth = 1024 / 5,
		CellHeight = 683 / 4,
		AccentColor = Color3.fromRGB(56, 189, 248),
		SecondaryColor = Color3.fromRGB(224, 242, 254),
	},
	Gohan = {
		Profile = "Gohan",
		CharacterSheet = SHEET_1_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet2,
		Row = 1,
		VfxRow = 2,
		TotalRows = 4,
		CellWidth = 1024 / 5,
		CellHeight = 683 / 4,
		AccentColor = Color3.fromRGB(250, 204, 21),
		SecondaryColor = Color3.fromRGB(254, 249, 195),
	},
	Ichigo = {
		Profile = "Ichigo",
		CharacterSheet = SHEET_1_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet2,
		Row = 2,
		VfxRow = 0,
		TotalRows = 4,
		CellWidth = 1024 / 5,
		CellHeight = 683 / 4,
		AccentColor = Color3.fromRGB(168, 85, 247),
		SecondaryColor = Color3.fromRGB(244, 63, 94),
	},
	SungJinWoo = {
		Profile = "SungJinWoo",
		CharacterSheet = SHEET_1_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet2,
		Row = 3,
		VfxRow = 3,
		TotalRows = 4,
		CellWidth = 1024 / 5,
		CellHeight = 683 / 4,
		AccentColor = Color3.fromRGB(147, 51, 234),
		SecondaryColor = Color3.fromRGB(192, 132, 252),
	},
	Shizue = {
		Profile = "Shizue",
		CharacterSheet = SHEET_2_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet1,
		Row = 0,
		VfxRow = 0,
		TotalRows = 2,
		CellWidth = 1024 / 5,
		CellHeight = 576 / 2,
		AccentColor = Color3.fromRGB(249, 115, 22),
		SecondaryColor = Color3.fromRGB(254, 215, 170),
	},
	Kenpachi = {
		Profile = "Kenpachi",
		CharacterSheet = SHEET_2_ID,
		VfxSheet = SpriteConfig.VfxSheets.Sheet1,
		Row = 1,
		VfxRow = 1,
		TotalRows = 2,
		CellWidth = 1024 / 5,
		CellHeight = 576 / 2,
		AccentColor = Color3.fromRGB(239, 68, 68),
		SecondaryColor = Color3.fromRGB(253, 224, 71),
	},
}

-- Auto-register all 16 new 4x5 roster characters into PROFILES for full UIBuilder & BattleVisualizer support
local ROSTER_COLORS: { [string]: { Accent: Color3, Secondary: Color3, VfxSheet: string, VfxRow: number } } = {
	Sazuke = { Accent = Color3.fromRGB(129, 140, 248), Secondary = Color3.fromRGB(199, 210, 254), VfxSheet = SASUKE_MULTI_SHEET.Sheets.VFX, VfxRow = 0 },
	Tanjiri = { Accent = Color3.fromRGB(56, 189, 248), Secondary = Color3.fromRGB(249, 115, 22), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 0 },
	Zenitso = { Accent = Color3.fromRGB(250, 204, 21), Secondary = Color3.fromRGB(254, 249, 195), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 2 },
	Goju = { Accent = Color3.fromRGB(168, 85, 247), Secondary = Color3.fromRGB(96, 165, 250), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 3 },
	Narito = { Accent = Color3.fromRGB(251, 146, 60), Secondary = Color3.fromRGB(254, 240, 138), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 0 },
	Goko = { Accent = Color3.fromRGB(250, 204, 21), Secondary = Color3.fromRGB(56, 189, 248), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 2 },
	Kenpach = { Accent = Color3.fromRGB(239, 68, 68), Secondary = Color3.fromRGB(253, 224, 71), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 1 },
	Goni = { Accent = Color3.fromRGB(34, 197, 94), Secondary = Color3.fromRGB(250, 204, 21), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 1 },
	Makimi = { Accent = Color3.fromRGB(244, 63, 94), Secondary = Color3.fromRGB(254, 205, 211), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 0 },
	Megumim = { Accent = Color3.fromRGB(239, 68, 68), Secondary = Color3.fromRGB(251, 146, 60), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 0 },
	Ayanokoju = { Accent = Color3.fromRGB(148, 163, 184), Secondary = Color3.fromRGB(226, 232, 240), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 3 },
	Kaneko = { Accent = Color3.fromRGB(220, 38, 38), Secondary = Color3.fromRGB(147, 51, 234), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 0 },
	Ichigo = { Accent = Color3.fromRGB(168, 85, 247), Secondary = Color3.fromRGB(244, 63, 94), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 0 },
	Ichigu = { Accent = Color3.fromRGB(168, 85, 247), Secondary = Color3.fromRGB(244, 63, 94), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 0 },
	Cido = { Accent = Color3.fromRGB(168, 85, 247), Secondary = Color3.fromRGB(216, 180, 254), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 3 },
	Frierem = { Accent = Color3.fromRGB(96, 165, 250), Secondary = Color3.fromRGB(224, 242, 254), VfxSheet = SpriteConfig.VfxSheets.Sheet1, VfxRow = 3 },
	Himmek = { Accent = Color3.fromRGB(56, 189, 248), Secondary = Color3.fromRGB(253, 224, 71), VfxSheet = SpriteConfig.VfxSheets.Sheet2, VfxRow = 2 },
}

for charName, entry in pairs(SpriteConfig.Characters) do
	local palette = ROSTER_COLORS[charName]
	PROFILES[charName :: CharacterSkillProfile] = {
		Profile = charName :: CharacterSkillProfile,
		CharacterSheet = entry.TextureId,
		VfxSheet = palette and palette.VfxSheet or SpriteConfig.VfxSheets.Sheet1,
		Row = math.max(0, (entry.Row or 1) - 1),
		VfxRow = palette and palette.VfxRow or 0,
		TotalRows = entry.Rows or SpriteConfig.Rows,
		CellWidth = 1024 / (entry.Columns or SpriteConfig.TotalCols),
		CellHeight = 683 / (entry.Rows or SpriteConfig.Rows),
		AccentColor = palette and palette.Accent or Color3.fromRGB(129, 140, 248),
		SecondaryColor = palette and palette.Secondary or Color3.fromRGB(224, 242, 254),
	}
end

SpriteConfig.Profiles = PROFILES

SpriteConfig.HeroSprites = {
	-- 6 Legacy Active Custom-Sprite Heroes
	Rimuru = PROFILES.Rimuru,
	Gohan = PROFILES.Gohan,
	Ichigo = PROFILES.Ichigo,
	SungJinWoo = PROFILES.SungJinWoo,
	Shizue = PROFILES.Shizue,
	Kenpachi = PROFILES.Kenpachi,

	-- 16 New 4-Sheet Roster Characters
	Sazuke = PROFILES.Sazuke,
	Tanjiri = PROFILES.Tanjiri,
	Zenitso = PROFILES.Zenitso,
	Goju = PROFILES.Goju,
	Narito = PROFILES.Narito,
	Goko = PROFILES.Goko,
	Kenpach = PROFILES.Kenpach,
	Goni = PROFILES.Goni,
	Makimi = PROFILES.Makimi,
	Megumim = PROFILES.Megumim,
	Ayanokoju = PROFILES.Ayanokoju,
	Kaneko = PROFILES.Kaneko,
	Ichigu = PROFILES.Ichigu,
	Cido = PROFILES.Cido,
	Frierem = PROFILES.Frierem,
	Himmek = PROFILES.Himmek,

	-- Legacy ID Aliases
	SlimeMonarch = PROFILES.Rimuru,
	GreenSparkHero = PROFILES.Rimuru,
	GoldenWarrior = PROFILES.Gohan,
	ShadowAvenger = PROFILES.Gohan,
	GodspeedAssassin = PROFILES.Gohan,
	BlackSwordsman = PROFILES.Ichigo,
	OneEyedGhoul = PROFILES.Kaneko,
	ShadowMonarch = PROFILES.SungJinWoo,
	FireDragonFighter = PROFILES.Shizue,
	FlameDragonFighter = PROFILES.Shizue,
	StrawHatFighter = PROFILES.Shizue,
	FlameHashira = PROFILES.Shizue,
	BlindfoldedSorcerer = PROFILES.Goju,
	ChainsawDevil = PROFILES.Kenpachi,
	ThreeBladeSwordsman = PROFILES.Kenpachi,
	AntiMagicKnight = PROFILES.Kenpachi,

	-- Direct Name Fallbacks
	Itadori = PROFILES.Shizue,
	ItadoriYuji = PROFILES.Shizue,
	Sukuna = PROFILES.Kenpachi,
	RyomenSukuna = PROFILES.Kenpachi,
	Sasuke = PROFILES.Sazuke,
	UchihaSasuke = PROFILES.Sazuke,
	Tanjiro = PROFILES.Tanjiri,
	Zenitsu = PROFILES.Zenitso,
	Gojo = PROFILES.Goju,
	Naruto = PROFILES.Narito,
	Goku = PROFILES.Goko,
	GokuSSJ3 = PROFILES.Goko,
	Gon = PROFILES.Goni,
	Makima = PROFILES.Makimi,
	Megumin = PROFILES.Megumim,
	Ayanokouji = PROFILES.Ayanokoju,
	Kaneki = PROFILES.Kaneko,
	Cid = PROFILES.Cido,
	Frieren = PROFILES.Frierem,
	Himmel = PROFILES.Himmek,
	Killua = PROFILES.Rimuru,
	KilluaZoldyck = PROFILES.Rimuru,
	Lelouch = PROFILES.SungJinWoo,
	LelouchViBritannia = PROFILES.SungJinWoo,
	Kizaru = PROFILES.Gohan,
	Borsalino = PROFILES.Gohan,
	Vegeta = PROFILES.Kenpachi,
} :: { [string]: HeroSpriteInfo }

SpriteConfig.HeroRows = {} :: { [string]: number }
for heroId, info in pairs(SpriteConfig.HeroSprites) do
	SpriteConfig.HeroRows[heroId] = info.Row
end

function SpriteConfig.GetSheetMetrics(sheetId: string?): (number, number, number)
	if sheetId == SHEET_2_ID then
		return SpriteConfig.Sheet2Rows, SpriteConfig.Sheet2CellWidth, SpriteConfig.Sheet2CellHeight
	end
	return SpriteConfig.TotalRows, SpriteConfig.CellWidth, SpriteConfig.CellHeight
end

function SpriteConfig.GetHeroSpriteInfo(heroId: string?, fallbackRow: number?, fallbackSheet: string?): HeroSpriteInfo
	if heroId and SpriteConfig.HeroSprites[heroId] then
		return SpriteConfig.HeroSprites[heroId]
	end
	if fallbackSheet == SHEET_2_ID then
		local row2 = math.floor(math.max(0, fallbackRow or 0)) % SpriteConfig.Sheet2Rows
		local order2: { CharacterSkillProfile } = { "Shizue", "Kenpachi" }
		return PROFILES[order2[row2 + 1] or "Shizue"]
	end
	if fallbackSheet == ROSTER_SHEET_1_ID then
		local r = math.floor(math.max(0, fallbackRow or 0)) % 4
		local ord: { CharacterSkillProfile } = { "Sazuke", "Tanjiri", "Zenitso", "Goju" }
		return PROFILES[ord[r + 1] or "Sazuke"]
	elseif fallbackSheet == ROSTER_SHEET_2_ID then
		local r = math.floor(math.max(0, fallbackRow or 0)) % 4
		local ord: { CharacterSkillProfile } = { "Narito", "Goko", "Kenpach", "Goni" }
		return PROFILES[ord[r + 1] or "Narito"]
	elseif fallbackSheet == ROSTER_SHEET_3_ID then
		local r = math.floor(math.max(0, fallbackRow or 0)) % 4
		local ord: { CharacterSkillProfile } = { "Makimi", "Megumim", "Ayanokoju", "Kaneko" }
		return PROFILES[ord[r + 1] or "Makimi"]
	elseif fallbackSheet == ROSTER_SHEET_4_ID then
		local r = math.floor(math.max(0, fallbackRow or 0)) % 4
		local ord: { CharacterSkillProfile } = { "Ichigu", "Cido", "Frierem", "Himmek" }
		return PROFILES[ord[r + 1] or "Ichigu"]
	end
	local row1 = math.floor(math.max(0, fallbackRow or 0)) % SpriteConfig.TotalRows
	local order1: { CharacterSkillProfile } = { "Rimuru", "Gohan", "Ichigo", "SungJinWoo" }
	return PROFILES[order1[row1 + 1] or "Rimuru"]
end

-- Zero-Bleed Inner Inset (8px horizontal, 6px vertical) to prevent neighbor cell bleed
function SpriteConfig.GetFrameRect(
	row: number,
	col: number,
	facing: FacingDirection?,
	totalRows: number?,
	cellW: number?,
	cellH: number?
): (Vector2, Vector2)
	local rows = math.max(1, totalRows or SpriteConfig.TotalRows)
	local cw = cellW or SpriteConfig.CellWidth
	local ch = cellH or SpriteConfig.CellHeight
	local clampedRow = math.floor(math.max(0, row)) % rows
	local clampedCol = math.clamp(math.floor(col), 0, SpriteConfig.TotalCols - 1)
	local insetX = 8
	local insetY = 6
	local innerW = math.max(1, cw - (insetX * 2))
	local innerH = math.max(1, ch - (insetY * 2))
	local offsetX = SpriteConfig.StartX + (clampedCol * cw) + insetX
	local offsetY = SpriteConfig.StartY + (clampedRow * ch) + insetY

	if facing == "left" then
		return Vector2.new(offsetX + innerW, offsetY), Vector2.new(-innerW, innerH)
	end
	return Vector2.new(offsetX, offsetY), Vector2.new(innerW, innerH)
end

function SpriteConfig.ApplyToImageLabel(
	imageLabel: ImageLabel,
	row: number,
	col: number,
	facing: FacingDirection?,
	sheetId: string?
)
	local resolvedSheet = sheetId or SpriteConfig.MasterSheetId
	local rows, cw, ch = SpriteConfig.GetSheetMetrics(resolvedSheet)
	local rectOffset, rectSize = SpriteConfig.GetFrameRect(row, col, facing, rows, cw, ch)
	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	imageLabel.Image = resolvedSheet
	imageLabel.ResampleMode = SpriteConfig.ResampleMode
	imageLabel.ScaleType = Enum.ScaleType.Fit
	imageLabel.ImageRectOffset = rectOffset
	imageLabel.ImageRectSize = rectSize
end

function SpriteConfig.ApplyHeroFrame(imageLabel: ImageLabel, heroId: string, col: number?, facing: FacingDirection?)
	local info = SpriteConfig.GetHeroSpriteInfo(heroId)
	local rectOffset, rectSize = SpriteConfig.GetFrameRect(
		info.Row,
		col or SpriteConfig.Columns.IDLE,
		facing or "right",
		info.TotalRows,
		info.CellWidth,
		info.CellHeight
	)
	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	imageLabel.Image = info.CharacterSheet
	imageLabel.ResampleMode = SpriteConfig.ResampleMode
	imageLabel.ScaleType = Enum.ScaleType.Fit
	imageLabel.ImageRectOffset = rectOffset
	imageLabel.ImageRectSize = rectSize
end

function SpriteConfig.GetMultiSheetConfig(characterName: string?): MultiSheetConfig?
	if not characterName then return nil end
	return SpriteConfig.MultiSheetCharacters[characterName]
end

-- ฟังก์ชันช่วยสลับรูปและเลือกแถว (row = 1 คือบน, row = 2 คือล่าง)
function SpriteConfig.SetSprite(
	imageLabel: ImageLabel,
	assetId: string,
	row: number,
	cellSize: Vector2,
	facing: FacingDirection?
)
	local safeRow = math.clamp(math.floor(row), 1, 2)
	local size = cellSize or Vector2.new(1024, 512)
	local offY = (safeRow - 1) * size.Y -- แถว 1 = 0, แถว 2 = 512
	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	if imageLabel.Image ~= assetId then
		imageLabel.Image = assetId
	end
	imageLabel.ScaleType = Enum.ScaleType.Fit
	imageLabel.ResampleMode = Enum.ResamplerMode.Pixelated
	if facing == "left" then
		imageLabel.ImageRectOffset = Vector2.new(size.X, offY)
		imageLabel.ImageRectSize = Vector2.new(-size.X, size.Y)
	else
		imageLabel.ImageRectOffset = Vector2.new(0, offY)
		imageLabel.ImageRectSize = size
	end
end

-- Helper เฉพาะแผ่น Combat ของ Sasuke (1024x1024, 1 คอลัมน์ x 2 แถว = 1024x512)
-- row = 1 คือแถวบน (ท่าพุ่ง), row = 2 คือแถวล่าง (ท่าฟันศัตรู)
function SpriteConfig.ApplySasukeCombatRow(imageLabel: ImageLabel, row: number, facing: FacingDirection?)
	SpriteConfig.SetSprite(
		imageLabel,
		SASUKE_MULTI_SHEET.Sheets.Combat,
		row,
		SASUKE_MULTI_SHEET.CellSize,
		facing
	)
end

function SpriteConfig.GetMultiSheetColumnCount(sheetId: string, cellSize: Vector2?, rowsOverride: number?, colsOverride: number?): number
	if colsOverride and colsOverride >= 1 then
		return math.floor(colsOverride)
	end
	return 1
end

function SpriteConfig.ApplyMultiSheetCell(
	imageLabel: ImageLabel,
	sheetId: string,
	rowZeroBased: number,
	colZeroBased: number,
	cellSize: Vector2?,
	facing: FacingDirection?,
	rowsOverride: number?,
	colsOverride: number?
)
	local rows = math.max(1, rowsOverride or 2)
	local cols = math.max(1, colsOverride or 1)
	local r = math.floor(math.max(0, rowZeroBased)) % rows
	local c = math.floor(math.max(0, colZeroBased)) % cols
	local size = cellSize or Vector2.new(1024, 512)

	if cols <= 1 then
		SpriteConfig.SetSprite(imageLabel, sheetId, r + 1, size, facing)
		return
	end

	local offX = c * size.X
	local offY = r * size.Y
	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	if imageLabel.Image ~= sheetId then
		imageLabel.Image = sheetId
	end
	imageLabel.ScaleType = Enum.ScaleType.Fit
	imageLabel.ResampleMode = Enum.ResamplerMode.Pixelated
	if facing == "left" then
		imageLabel.ImageRectSize = Vector2.new(-size.X, size.Y)
		imageLabel.ImageRectOffset = Vector2.new(offX + size.X, offY)
	else
		imageLabel.ImageRectSize = size
		imageLabel.ImageRectOffset = Vector2.new(offX, offY)
	end
end

function SpriteConfig.ApplyVfxFrame(
	imageLabel: ImageLabel,
	vfxSheetId: string,
	vfxRow: number,
	col: number,
	facing: FacingDirection?
)
	local rectOffset, rectSize = SpriteConfig.GetFrameRect(vfxRow, col, facing, 4, 1024 / 5, 683 / 4)
	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	imageLabel.Image = vfxSheetId
	imageLabel.ResampleMode = SpriteConfig.ResampleMode
	imageLabel.ScaleType = Enum.ScaleType.Fit
	imageLabel.ImageRectOffset = rectOffset
	imageLabel.ImageRectSize = rectSize
end

return SpriteConfig
`;

export const SPRITE_ANIMATOR_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/SpriteAnimator.lua
	5-Column 2D Sprite Animator supporting:
	- Direct 1-based frame/action rendering via SpriteAnimator.ApplyFrame & SpriteAnimator.ApplyAction
	  for all 4-Sheet 16-Character Roster entries in SpriteConfig.Characters
	- OOP battle animation controller via SpriteAnimator.new (:SetState, :PlaySequence, :PlayOneShot, :Update)
	  - IDLE / VICTORY -> Col 0 (Idle)
	  - ATTACK / STRIKE -> Col 1 (Attack)
	  - CHARGE / WINDUP -> Col 2 (Charge)
	  - ULTIMATE / FOLLOW_THROUGH -> Col 3 (Skill / Ultimate)
	  - DASH / DASH_IN / DASH_BACK -> Col 4 (Dash)
]]

local TweenService = game:GetService("TweenService")
local SpriteConfig = require(script.Parent:WaitForChild("SpriteConfig"))

export type AnimState =
	"IDLE"
	| "CHARGE"
	| "WINDUP"
	| "ATTACK"
	| "STRIKE"
	| "ULTIMATE"
	| "FOLLOW_THROUGH"
	| "DASH"
	| "DASH_IN"
	| "DASH_BACK"
	| "VICTORY"

export type FacingDirection = SpriteConfig.FacingDirection

local SpriteAnimator = {}
SpriteAnimator.__index = SpriteAnimator

export type SpriteAnimatorType = {
	ImageLabel: ImageLabel,
	CharacterName: string?,
	SheetId: string,
	Row: number,
	Facing: FacingDirection,
	State: AnimState,
	BaseSize: UDim2,
	BaseYOffset: number,
	PhaseOffset: number,
	Elapsed: number,
	BusyElapsed: number,
	Playing: boolean,
	SetRow: (self: SpriteAnimatorType, row: number) -> (),
	SetSheet: (self: SpriteAnimatorType, sheetId: string) -> (),
	SetFacing: (self: SpriteAnimatorType, facing: FacingDirection) -> (),
	SetState: (self: SpriteAnimatorType, state: AnimState) -> (),
	PlaySequence: (self: SpriteAnimatorType, steps: { { State: AnimState, Duration: number } }, onComplete: (() -> ())?) -> (),
	PlayOneShot: (self: SpriteAnimatorType, state: AnimState, duration: number, onComplete: (() -> ())?) -> (),
	Update: (self: SpriteAnimatorType, dt: number) -> (),
	Stop: (self: SpriteAnimatorType) -> (),
}

local function getCharData(characterName: string): SpriteConfig.CharacterSheetEntry?
	local characters = SpriteConfig.Characters
	local charData = characters and characters[characterName] or nil
	if not charData then
		warn("[SpriteAnimator] ไม่พบตัวละครใน SpriteConfig.Characters: " .. tostring(characterName))
		return nil
	end
	return charData
end

local function getSheetDimensions(charData: SpriteConfig.CharacterSheetEntry): (number, number)
	local rows = math.max(1, tonumber(charData.Rows or SpriteConfig.Rows) or 4)
	local columns = math.max(1, tonumber(charData.Columns or SpriteConfig.TotalCols) or 5)
	return rows, columns
end

-- คำนวณ ImageRectSize และ ImageRectOffset แบบปัดลงให้ตรงพิกัดช่อง ไม่ให้ขอบข้างเคียงติดมา
function SpriteAnimator.ApplyFrame(
	imageLabel: ImageLabel,
	characterName: string,
	frameIndex: number,
	sheetWidth: number?,
	sheetHeight: number?,
	facing: FacingDirection?
): boolean
	if not imageLabel or not imageLabel:IsA("ImageLabel") then
		return false
	end

	local charData = getCharData(characterName)
	if not charData then
		return false
	end

	local rows, columns = getSheetDimensions(charData)
	local totalFrames = rows * columns
	local safeFrame = math.clamp(math.floor(tonumber(frameIndex) or 1), 1, totalFrames)

	-- กำหนด TextureId ของตัวละครนั้น ๆ ก่อน แล้วค่อย fallback ไปที่ SpriteConfig.TextureId
	local textureId = charData.TextureId or SpriteConfig.TextureId
	if imageLabel.Image ~= textureId then
		imageLabel.Image = textureId
	end

	if SpriteConfig.ResampleMode then
		imageLabel.ResampleMode = SpriteConfig.ResampleMode
	end

	-- ใช้ขนาดแผ่นจริงถ้าส่งมา มิฉะนั้นใช้ขนาดอ้างอิงจาก SpriteConfig (1024x683) หรือหารลงตัวตามคอลัมน์/แถว
	local imgW = (sheetWidth and sheetWidth > 0) and sheetWidth or (SpriteConfig.SheetWidth or (columns * 128))
	local imgH = (sheetHeight and sheetHeight > 0) and sheetHeight or (SpriteConfig.SheetHeight or (rows * 128))

	local cellW = math.floor(imgW / columns)
	local cellH = math.floor(imgH / rows)

	local zeroBased = safeFrame - 1
	local colIndex = zeroBased % columns -- 0 .. (columns - 1)
	local rowIndex = math.floor(zeroBased / columns) -- 0 .. (rows - 1)

	local insetX = 6
	local insetY = 4
	local innerW = math.max(1, cellW - (insetX * 2))
	local innerH = math.max(1, cellH - (insetY * 2))
	local offsetX = math.floor(colIndex * cellW) + insetX
	local offsetY = math.floor(rowIndex * cellH) + insetY

	imageLabel.BackgroundTransparency = 1
	imageLabel.BorderSizePixel = 0
	imageLabel.ScaleType = Enum.ScaleType.Fit
	if facing == "left" then
		imageLabel.ImageRectOffset = Vector2.new(offsetX + innerW, offsetY)
		imageLabel.ImageRectSize = Vector2.new(-innerW, innerH)
	else
		imageLabel.ImageRectOffset = Vector2.new(offsetX, offsetY)
		imageLabel.ImageRectSize = Vector2.new(innerW, innerH)
	end

	return true
end

local function resolveMultiSheetAction(multiCfg: SpriteConfig.MultiSheetConfig, actionName: string): (string, number)
	if actionName == "Face" or actionName == "Portrait" or actionName == "UIFace" then
		return multiCfg.Sheets.Base, 1 -- Base Row 2: UI Face Portrait
	elseif actionName == "Dash" or actionName == "DASH" or actionName == "DASH_IN" or actionName == "DASH_BACK" then
		return multiCfg.Sheets.Combat, 0 -- Combat Row 1: Dash
	elseif actionName == "Attack" or actionName == "ATTACK" or actionName == "STRIKE" then
		return multiCfg.Sheets.Combat, 1 -- Combat Row 2: Normal Attack
	elseif actionName == "Charge" or actionName == "CHARGE" or actionName == "Charge1" then
		return multiCfg.Sheets.Charge, 0 -- Charge Row 1: Charge Skill 1
	elseif actionName == "Charge2" or actionName == "WINDUP" then
		return multiCfg.Sheets.Charge, 1 -- Charge Row 2: Charge Skill 2
	elseif actionName == "Skill" or actionName == "Cast1" or actionName == "FOLLOW_THROUGH" then
		return multiCfg.Sheets.Cast, 0 -- Cast Row 1: Release Skill 1
	elseif actionName == "Ultimate" or actionName == "ULTIMATE" or actionName == "Cast2" or actionName == "ProjectileCast" then
		return multiCfg.Sheets.Cast, 1 -- Cast Row 2: Projectile Cast
	elseif actionName == "Projectile" then
		return multiCfg.Sheets.VFX, 0 -- VFX Row 1: Projectile
	elseif actionName == "Explosion" then
		return multiCfg.Sheets.VFX, 1 -- VFX Row 2: Explosion
	end
	return multiCfg.Sheets.Base, 0 -- Base Row 1: Standing Idle
end

-- ช่วยเรียกเฟรมตามชื่อท่าใน Frames เช่น "Idle", "Face", "Attack", "Charge", "Skill", "Ultimate", "Dash"
function SpriteAnimator.ApplyAction(
	imageLabel: ImageLabel,
	characterName: string,
	actionName: string,
	sheetWidth: number?,
	sheetHeight: number?,
	facing: FacingDirection?,
	colZeroBased: number?
): boolean
	local multiCfg = SpriteConfig.GetMultiSheetConfig and SpriteConfig.GetMultiSheetConfig(characterName) or nil
	if multiCfg then
		local sheetId, rowZero = resolveMultiSheetAction(multiCfg, actionName)
		SpriteConfig.ApplyMultiSheetCell(
			imageLabel,
			sheetId,
			rowZero,
			colZeroBased or 0,
			multiCfg.CellSize,
			facing,
			multiCfg.Rows,
			multiCfg.Columns
		)
		return true
	end

	local charData = getCharData(characterName)
	if not charData or not charData.Frames then
		return false
	end

	local framesMap = charData.Frames :: { [string]: number }
	local frameIndex = framesMap[actionName] or charData.Frames.Idle or 1
	return SpriteAnimator.ApplyFrame(imageLabel, characterName, frameIndex, sheetWidth, sheetHeight, facing)
end

-- ฟังก์ชันช่วยสลับรูปและเลือกแถว (row = 1 คือบน, row = 2 คือล่าง)
function SpriteAnimator.SetSprite(
	imageLabel: ImageLabel,
	assetId: string,
	row: number,
	cellSize: Vector2,
	facing: FacingDirection?
)
	SpriteConfig.SetSprite(imageLabel, assetId, row, cellSize, facing)
end

-- ท่าพุ่ง (row = 1) / ท่าฟันศัตรู (row = 2) สำหรับแผ่น Combat 1024x512 ของ Sasuke
function SpriteAnimator.ApplySasukeCombatRow(imageLabel: ImageLabel, row: number, facing: FacingDirection?)
	SpriteConfig.ApplySasukeCombatRow(imageLabel, row, facing)
end

-- เล่นแอนิเมชันสกิลแบบ Multi-Sheet (รองรับทั้ง Melee และ Projectile)
function SpriteAnimator.PlaySkill(
	attackerUI: ImageLabel,
	targetUI: GuiObject,
	charData: SpriteConfig.MultiSheetConfig,
	onHitCallback: (() -> ())?,
	moveContainer: GuiObject?,
	facing: FacingDirection?,
	speedMultiplier: number?
)
	local sheets = charData.Sheets
	local size = charData.CellSize
	local mover: GuiObject = moveContainer or attackerUI
	local startPos = mover.Position
	local speedDiv = math.max(1, speedMultiplier or 1)
	local dirSign = (facing == "left") and -1 or 1

	if charData.SkillType == "Melee" then
		-- 1. พุ่งเข้าหาศัตรู (รูป 2 แถว 1)
		SpriteConfig.SetSprite(attackerUI, sheets.Combat, 1, size, facing)
		local dashPos = targetUI.Position - UDim2.fromOffset(80 * dirSign, 0) -- หยุดหน้าศัตรู
		local dashTween = TweenService:Create(mover, TweenInfo.new(0.25 / speedDiv), { Position = dashPos })
		dashTween:Play()
		dashTween.Completed:Wait()

		-- 2. โจมตีปกติ + แสดงเอฟเฟกต์ข้างตัว/บนศัตรู (รูป 2 แถว 2 + รูป 5 แถว 2)
		if attackerUI.Parent then
			SpriteConfig.SetSprite(attackerUI, sheets.Combat, 2, size, facing)
		end

		local vfx = Instance.new("ImageLabel")
		vfx.BackgroundTransparency = 1
		vfx.BorderSizePixel = 0
		vfx.AnchorPoint = Vector2.new(0.5, 0.5)
		vfx.Size = UDim2.fromOffset(140, 140)
		vfx.Position = targetUI.Position
		vfx.ZIndex = 40
		vfx.Parent = mover.Parent
		SpriteConfig.SetSprite(vfx, sheets.VFX, 2, size, facing) -- เอฟเฟกต์ระเบิด/สกิล

		if onHitCallback then onHitCallback() end
		task.wait(0.35 / speedDiv)
		if vfx.Parent then vfx:Destroy() end

		-- 3. กลับจุดเดิมและยืนปกติ (รูป 1 แถว 1)
		if mover.Parent then
			local backTween = TweenService:Create(mover, TweenInfo.new(0.2 / speedDiv), { Position = startPos })
			backTween:Play()
			backTween.Completed:Wait()
		end
		if attackerUI.Parent then
			SpriteConfig.SetSprite(attackerUI, sheets.Base, 1, size, facing)
		end

	elseif charData.SkillType == "Projectile" then
		-- 1. ยืนอยู่กับที่ เตรียมปล่อยสกิล (รูป 3 แถว 1 -> แถว 2)
		SpriteConfig.SetSprite(attackerUI, sheets.Charge, 1, size, facing)
		task.wait(0.2 / speedDiv)
		if not attackerUI.Parent then return end
		SpriteConfig.SetSprite(attackerUI, sheets.Charge, 2, size, facing)
		task.wait(0.25 / speedDiv)
		if not attackerUI.Parent then return end

		-- 2. ปล่อยสกิล (รูป 4 แถว 1 -> แถว 2)
		SpriteConfig.SetSprite(attackerUI, sheets.Cast, 1, size, facing)
		task.wait(0.15 / speedDiv)
		if not attackerUI.Parent then return end
		SpriteConfig.SetSprite(attackerUI, sheets.Cast, 2, size, facing)

		-- 3. สร้างโปรเจกไทล์แล้วยิงไปหาศัตรู (รูป 5 แถว 1)
		local proj = Instance.new("ImageLabel")
		proj.BackgroundTransparency = 1
		proj.BorderSizePixel = 0
		proj.AnchorPoint = Vector2.new(0.5, 0.5)
		proj.Size = UDim2.fromOffset(120, 120)
		proj.Position = mover.Position + UDim2.fromOffset(60 * dirSign, 0)
		proj.ZIndex = 39
		proj.Parent = mover.Parent
		SpriteConfig.SetSprite(proj, sheets.VFX, 1, size, facing)

		local flyTween = TweenService:Create(proj, TweenInfo.new(0.35 / speedDiv, Enum.EasingStyle.Linear), {
			Position = targetUI.Position,
		})
		flyTween:Play()
		flyTween.Completed:Wait()

		-- 4. ชนศัตรู เปลี่ยนเป็นแรงระเบิด (รูป 5 แถว 2)
		if proj.Parent then
			SpriteConfig.SetSprite(proj, sheets.VFX, 2, size, facing)
		end
		if onHitCallback then onHitCallback() end
		task.wait(0.3 / speedDiv)
		if proj.Parent then proj:Destroy() end

		-- 5. กลับสู่ท่ายืนปกติ (รูป 1 แถว 1)
		if attackerUI.Parent then
			SpriteConfig.SetSprite(attackerUI, sheets.Base, 1, size, facing)
		end
	end
end

local function stateToColumn(state: AnimState): number
	if state == "ATTACK" or state == "STRIKE" then
		return SpriteConfig.Columns.ATTACK -- Col 1
	elseif state == "CHARGE" or state == "WINDUP" then
		return SpriteConfig.Columns.CHARGE -- Col 2
	elseif state == "ULTIMATE" or state == "FOLLOW_THROUGH" then
		return SpriteConfig.Columns.ULTIMATE -- Col 3
	elseif state == "DASH" or state == "DASH_IN" or state == "DASH_BACK" then
		return SpriteConfig.Columns.DASH -- Col 4
	end
	return SpriteConfig.Columns.IDLE -- Col 0
end

local function stateToActionName(state: AnimState): string
	if state == "ATTACK" or state == "STRIKE" then
		return "Attack"
	elseif state == "CHARGE" then
		return "Charge"
	elseif state == "WINDUP" then
		return "Charge2"
	elseif state == "FOLLOW_THROUGH" then
		return "Skill"
	elseif state == "ULTIMATE" then
		return "Ultimate"
	elseif state == "DASH" or state == "DASH_IN" or state == "DASH_BACK" then
		return "Dash"
	end
	return "Idle"
end

local function getSheetMaxRows(sheetId: string): number
	if SpriteConfig.GetSheetMetrics then
		local rows = SpriteConfig.GetSheetMetrics(sheetId)
		return rows
	end
	return (sheetId == SpriteConfig.CharacterSheets.Sheet2) and 2 or SpriteConfig.TotalRows
end

function SpriteAnimator.ApplyPortrait(imageLabel: ImageLabel, heroId: string, col: number?, facing: FacingDirection?)
	local multiCfg = SpriteConfig.GetMultiSheetConfig and SpriteConfig.GetMultiSheetConfig(heroId) or nil
	if multiCfg then
		local actionName = "Idle"
		if col == SpriteConfig.Columns.ATTACK then
			actionName = "Attack"
		elseif col == SpriteConfig.Columns.CHARGE then
			actionName = "Charge"
		elseif col == SpriteConfig.Columns.ULTIMATE then
			actionName = "Ultimate"
		elseif col == SpriteConfig.Columns.DASH then
			actionName = "Dash"
		end
		SpriteAnimator.ApplyAction(imageLabel, heroId, actionName, nil, nil, facing or "right", 0)
		return
	end
	if SpriteConfig.Characters and SpriteConfig.Characters[heroId] then
		local actionName = "Idle"
		if col == SpriteConfig.Columns.ATTACK then
			actionName = "Attack"
		elseif col == SpriteConfig.Columns.CHARGE then
			actionName = "Charge"
		elseif col == SpriteConfig.Columns.ULTIMATE then
			actionName = "Skill"
		elseif col == SpriteConfig.Columns.DASH then
			actionName = "Dash"
		end
		if SpriteAnimator.ApplyAction(imageLabel, heroId, actionName, SpriteConfig.SheetWidth, SpriteConfig.SheetHeight, facing or "right") then
			return
		end
	end
	SpriteConfig.ApplyHeroFrame(imageLabel, heroId, col or SpriteConfig.Columns.IDLE, facing or "right")
end

local function applyAnimatorPose(self: any, state: AnimState, frameCol: number?)
	local multiCfg = self.CharacterName and SpriteConfig.GetMultiSheetConfig and SpriteConfig.GetMultiSheetConfig(self.CharacterName) or nil
	if multiCfg then
		local sheetId, rowZero = resolveMultiSheetAction(multiCfg, stateToActionName(state))
		SpriteConfig.ApplyMultiSheetCell(
			self.ImageLabel,
			sheetId,
			rowZero,
			frameCol or 0,
			multiCfg.CellSize,
			self.Facing,
			multiCfg.Rows,
			multiCfg.Columns
		)
		return
	end
	if self.CharacterName and SpriteConfig.Characters and SpriteConfig.Characters[self.CharacterName] then
		if SpriteAnimator.ApplyAction(self.ImageLabel, self.CharacterName, stateToActionName(state), SpriteConfig.SheetWidth, SpriteConfig.SheetHeight, self.Facing) then
			return
		end
	end
	SpriteConfig.ApplyToImageLabel(self.ImageLabel, self.Row, stateToColumn(state), self.Facing, self.SheetId)
end

function SpriteAnimator.new(
	imageLabel: ImageLabel,
	row: number,
	facing: FacingDirection?,
	sheetId: string?,
	characterName: string?
): SpriteAnimatorType
	local resolvedFacing: FacingDirection = facing or "right"
	local resolvedChar: string? = (
		characterName
		and (
			(SpriteConfig.MultiSheetCharacters and SpriteConfig.MultiSheetCharacters[characterName])
			or (SpriteConfig.Characters and SpriteConfig.Characters[characterName])
		)
	) and characterName or nil
	local resolvedSheet = sheetId or (resolvedChar and SpriteConfig.Characters[resolvedChar] and SpriteConfig.Characters[resolvedChar].TextureId) or SpriteConfig.MasterSheetId
	local maxRows = getSheetMaxRows(resolvedSheet)
	local resolvedRow = math.floor(math.max(0, row)) % math.max(1, maxRows)
	imageLabel.BackgroundTransparency = 1
	imageLabel.ResampleMode = SpriteConfig.ResampleMode or Enum.ResamplerMode.Pixelated
	local self = setmetatable({
		ImageLabel = imageLabel,
		CharacterName = resolvedChar,
		SheetId = resolvedSheet,
		Row = resolvedRow,
		Facing = resolvedFacing,
		State = "IDLE" :: AnimState,
		BaseSize = imageLabel.Size,
		BaseYOffset = imageLabel.Position.Y.Offset,
		PhaseOffset = math.random() * math.pi * 2,
		Elapsed = 0,
		BusyElapsed = 0,
		LastFrameCol = 0,
		Playing = true,
	}, SpriteAnimator) :: any

	applyAnimatorPose(self, "IDLE", 0)
	return self
end

function SpriteAnimator:SetRow(row: number)
	local maxRows = getSheetMaxRows(self.SheetId)
	self.Row = math.floor(math.max(0, row)) % math.max(1, maxRows)
	applyAnimatorPose(self, self.State)
end

function SpriteAnimator:SetSheet(sheetId: string)
	self.SheetId = sheetId
	local maxRows = getSheetMaxRows(sheetId)
	self.Row = self.Row % math.max(1, maxRows)
	applyAnimatorPose(self, self.State)
end

function SpriteAnimator:SetFacing(facing: FacingDirection)
	self.Facing = facing
	applyAnimatorPose(self, self.State)
end

function SpriteAnimator:SetState(state: AnimState)
	self.State = state
	self.Elapsed = 0
	self.LastFrameCol = 0
	if state == "IDLE" or state == "VICTORY" then
		self.BusyElapsed = 0
	end
	self.Playing = true

	self.ImageLabel.BackgroundTransparency = 1
	self.ImageLabel.Size = self.BaseSize

	if state == "IDLE" or state == "VICTORY" then
		self.ImageLabel.Rotation = 0
	elseif state == "CHARGE" or state == "WINDUP" then
		self.ImageLabel.Rotation = (self.Facing == "right") and -4 or 4
	elseif state == "DASH" or state == "DASH_IN" then
		self.ImageLabel.Rotation = (self.Facing == "right") and 6 or -6
	elseif state == "DASH_BACK" then
		self.ImageLabel.Rotation = (self.Facing == "right") and -5 or 5
	elseif state == "ATTACK" or state == "STRIKE" then
		self.ImageLabel.Rotation = (self.Facing == "right") and 3 or -3
	elseif state == "ULTIMATE" or state == "FOLLOW_THROUGH" then
		self.ImageLabel.Rotation = (self.Facing == "right") and -2 or 2
	end

	applyAnimatorPose(self, state, 0)
end

function SpriteAnimator:PlaySequence(steps: { { State: AnimState, Duration: number } }, onComplete: (() -> ())?)
	task.spawn(function()
		for _, step in ipairs(steps) do
			if not self.Playing or not self.ImageLabel.Parent then return end
			self:SetState(step.State)
			task.wait(math.max(0.02, step.Duration))
		end
		if self.Playing and self.ImageLabel.Parent and self.State ~= "VICTORY" then
			self:SetState("IDLE")
		end
		if onComplete then onComplete() end
	end)
end

function SpriteAnimator:PlayOneShot(state: AnimState, duration: number, onComplete: (() -> ())?)
	self:SetState(state)
	task.delay(duration, function()
		if not self.Playing or not self.ImageLabel.Parent then return end
		if self.State == state then
			self:SetState("IDLE")
		end
		if onComplete then onComplete() end
	end)
end

function SpriteAnimator:Update(dt: number)
	if not self.Playing or not self.ImageLabel.Parent then return end
	self.Elapsed += dt
	local pos = self.ImageLabel.Position

	-- Multi-sheet characters smoothly animate across horizontal columns of the active state's row
	local multiCfg = self.CharacterName and SpriteConfig.GetMultiSheetConfig and SpriteConfig.GetMultiSheetConfig(self.CharacterName) or nil
	if multiCfg then
		local sheetId = select(1, resolveMultiSheetAction(multiCfg, stateToActionName(self.State)))
		local cols = SpriteConfig.GetMultiSheetColumnCount(sheetId, multiCfg.CellSize, multiCfg.Rows, multiCfg.Columns)
		if cols > 1 then
			local fps = (self.State == "IDLE" or self.State == "VICTORY") and 3.6 or 7.5
			local nextCol = math.floor(self.Elapsed * fps) % cols
			if nextCol ~= self.LastFrameCol then
				self.LastFrameCol = nextCol
				applyAnimatorPose(self, self.State, nextCol)
			end
		end
	end

	if self.State == "IDLE" then
		self.BusyElapsed = 0
		local breath = math.sin((self.Elapsed * 3.8) + self.PhaseOffset)
		local extraH = math.round(breath * 3)
		self.ImageLabel.Size = UDim2.new(
			self.BaseSize.X.Scale,
			self.BaseSize.X.Offset,
			self.BaseSize.Y.Scale,
			self.BaseSize.Y.Offset + extraH
		)
		self.ImageLabel.Position = UDim2.new(pos.X.Scale, pos.X.Offset, pos.Y.Scale, self.BaseYOffset - extraH)
	elseif self.State == "VICTORY" then
		self.BusyElapsed = 0
		self.ImageLabel.Size = self.BaseSize
		local hop = -math.round(math.abs(math.sin(self.Elapsed * 8.0)) * 6)
		self.ImageLabel.Position = UDim2.new(pos.X.Scale, pos.X.Offset, pos.Y.Scale, self.BaseYOffset + hop)
	else
		self.BusyElapsed += dt
		self.ImageLabel.Size = self.BaseSize
		self.ImageLabel.Position = UDim2.new(pos.X.Scale, pos.X.Offset, pos.Y.Scale, self.BaseYOffset)
	end
end

function SpriteAnimator:Stop()
	self.Playing = false
end

return SpriteAnimator
`;

export const HERO_CONFIG_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/HeroConfig.lua
	ฐานข้อมูลฮีโร่ 15 ตัวหลักที่ผูกตรงกับ 4x4 Transparent Master Sprite Sheet (rbxassetid://75482847292782)
	ธีม: แฟนตาซีอนิเมะพิกเซล (Dark Mystic Anime Legends) — ภาษาไทยทั้งหมด
]]

local SpriteConfig = require(script.Parent:WaitForChild("SpriteConfig"))

export type ElementType = "Fire" | "Water" | "Wind" | "Light" | "Dark"
export type RarityType = "R" | "SR" | "SSR" | "UR"
export type AttackType = "Melee" | "Ranged"
export type HeroRole = "Fighter" | "Marksman" | "Assassin" | "Mage" | "Magic" | "Tank" | "Support"
export type ProjectileStyle = "None" | "Arrow" | "Fireball" | "WindBlade" | "EnergyOrb" | "LightningBolt"
export type UltimateVfxType =
	"FireDragonWave"
	| "EmeraldSmashBurst"
	| "ChidoriLightningBeam"
	| "ShadowMonarchSlash"
	| "ChainsawCrimsonBurst"
	| "GodspeedLightningBeam"
	| "StarburstSlashWave"
	| "MegiddoWaterBeam"
	| "AntiMagicSlash"
	| "BloodSpearBurst"
	| "GoldenKamehamehaBeam"
	| "HollowPurpleSphere"
	| "RedHawkFlameBurst"
	| "EmeraldDragonTornado"
	| "RengokuFlameDragon"

export type UniquePassiveInfo = {
	Id: string,
	Name: string,
	Description: string,
}

export type HeroDefinition = {
	Id: string,
	SpriteKey: string?, -- Exact key matching SpriteConfig.Characters
	SpriteRow: number, -- 0-based row index on assigned character sprite sheet
	NameThai: string,
	TitleThai: string,
	Rarity: RarityType,
	Element: ElementType,
	AttackType: AttackType, -- Basic attack range: "Melee" or "Ranged"
	SkillAttackType: AttackType?, -- Skill/Ultimate range: "Melee" or "Ranged"
	ProjectileStyle: ProjectileStyle,
	Role: HeroRole,
	RoleThai: string,
	UniquePassive: UniquePassiveInfo?,
	BaseHP: number,
	BaseATK: number,
	BaseDEF: number,
	BaseSPD: number,
	CritRate: number,
	CritDamage: number,
	UltimateNameThai: string,
	UltimateDescThai: string,
	UltimateMultiplier: number,
	UltimateTargetType: "Single" | "LinePierce" | "AllEnemies" | "TeamHealAndStrike",
	UltimateVfx: UltimateVfxType,
	AccentColor: Color3,
	MasterSheetId: string,
}

export type RaidDifficulty = "Normal" | "Hard" | "Hell"
export type TraitRarity = "Common" | "Rare" | "Epic" | "Mythic"

export type TraitDefinition = {
	Id: string,
	NameThai: string,
	Rarity: TraitRarity,
	DescThai: string,
	AtkPct: number?,
	HpPct: number?,
	DefPct: number?,
	SpdPct: number?,
	AllStatsPct: number?,
	CritRateAdd: number?,
	CritDmgAdd: number?,
	UltDmgPct: number?,
	EnergyRegenPct: number?,
}

local HeroConfig = {}

HeroConfig.URPityThreshold = 150
HeroConfig.SSRPityThreshold = 50
HeroConfig.MaxStars = 6
HeroConfig.MaxLevel = 100

HeroConfig.RarityOrder = {
	R = 1,
	SR = 2,
	SSR = 3,
	UR = 4,
}

-- รายชื่อฮีโร่ UR ตู้ลิมิเต็ด (จำกัดเฉพาะ 2 UR เท่านั้น: Rimuru และ SungJinWoo)
HeroConfig.LimitedURPool = {
	"Rimuru",
	"SungJinWoo",
}

HeroConfig.StarterSquad = {
	"Tanjiri",
	"Ayanokoju",
	"Goni",
	"Cido",
}

HeroConfig.LegacyHeroMap = {
	FireDragonFighter = "Shizue",
	FlameDragonFighter = "Shizue",
	StrawHatFighter = "Shizue",
	FlameHashira = "Shizue",
	GoldenWarrior = "Gohan",
	ShadowAvenger = "Gohan",
	GodspeedAssassin = "Gohan",
	BlackSwordsman = "Ichigo",
	OneEyedGhoul = "Ichigo",
	ShadowMonarch = "SungJinWoo",
	SlimeMonarch = "Rimuru",
	GreenSparkHero = "Rimuru",
	BlindfoldedSorcerer = "Kenpachi",
	ChainsawDevil = "Kenpachi",
	ThreeBladeSwordsman = "Kenpachi",
	AntiMagicKnight = "Kenpachi",
}

function HeroConfig.ResolveHeroId(heroId: string): string
	if HeroConfig.Heroes and HeroConfig.Heroes[heroId] then
		return heroId
	end
	return HeroConfig.LegacyHeroMap[heroId] or "Shizue"
end

HeroConfig.RarityInfo = {
	R = {
		Label = "R",
		NameThai = "ระดับ R",
		Color = Color3.fromRGB(148, 163, 184), -- Slate Silver
		AccentColor = Color3.fromRGB(203, 213, 225),
		BaseStars = 1,
		LevelGrowth = 0.07, -- +7%/เลเวล
		GachaWeight = 60.0, -- 60%
		SkillMultiplier = 1.6,
		DefIgnore = 0,
		ReadyLabelThai = "สกิลพร้อม",
		SkillCategoryThai = "สกิลพื้นฐาน",
		FragmentScale = 1.0,
		SalvageSoulShards = 15,
		SalvageStarFragments = 12,
	},
	SR = {
		Label = "SR",
		NameThai = "ระดับ SR",
		Color = Color3.fromRGB(16, 185, 129), -- Emerald / Blue
		AccentColor = Color3.fromRGB(56, 189, 248),
		BaseStars = 1,
		LevelGrowth = 0.085, -- +8.5%/เลเวล
		GachaWeight = 31.0, -- 31%
		SkillMultiplier = 2.1,
		DefIgnore = 0,
		ReadyLabelThai = "สกิลพร้อม",
		SkillCategoryThai = "สกิลใช้งาน",
		FragmentScale = 1.25,
		SalvageSoulShards = 35,
		SalvageStarFragments = 28,
	},
	SSR = {
		Label = "SSR",
		NameThai = "ระดับ SSR",
		Color = Color3.fromRGB(245, 158, 11), -- Radiant Gold
		AccentColor = Color3.fromRGB(253, 224, 71),
		BaseStars = 1,
		LevelGrowth = 0.105, -- +10.5%/เลเวล
		GachaWeight = 8.0, -- 8%
		SkillMultiplier = 2.8,
		DefIgnore = 0,
		ReadyLabelThai = "สกิลพร้อม",
		SkillCategoryThai = "สกิลขั้นสูง",
		FragmentScale = 1.6,
		SalvageSoulShards = 80,
		SalvageStarFragments = 65,
	},
	UR = {
		Label = "UR",
		NameThai = "ระดับ UR",
		Color = Color3.fromRGB(244, 63, 94), -- Prismatic Crimson-Violet
		AccentColor = Color3.fromRGB(168, 85, 247),
		BaseStars = 1,
		LevelGrowth = 0.14, -- +14%/เลเวล
		GachaWeight = 1.0, -- 1% + การันตี UR ที่ 150 โรล
		SkillMultiplier = 5.5,
		DefIgnore = 0.25, -- เจาะเกราะ 25%
		ReadyLabelThai = "อัลติเมทพร้อม",
		SkillCategoryThai = "ท่าอัลติเมท",
		FragmentScale = 2.0,
		SalvageSoulShards = 180,
		SalvageStarFragments = 140,
	},
}

HeroConfig.ElementInfo = {
	Fire = {
		NameThai = "ไฟ",
		StoneNameThai = "หินธาตุไฟ",
		Symbol = "🔥",
		Color = Color3.fromRGB(239, 68, 68),
	},
	Water = {
		NameThai = "น้ำ",
		StoneNameThai = "หินธาตุน้ำ",
		Symbol = "💧",
		Color = Color3.fromRGB(56, 189, 248),
	},
	Wind = {
		NameThai = "ลม",
		StoneNameThai = "หินธาตุลม",
		Symbol = "🌪",
		Color = Color3.fromRGB(52, 211, 153),
	},
	Light = {
		NameThai = "แสง",
		StoneNameThai = "หินธาตุแสง",
		Symbol = "✦",
		Color = Color3.fromRGB(250, 204, 21),
	},
	Dark = {
		NameThai = "มืด",
		StoneNameThai = "หินธาตุมืด",
		Symbol = "☾",
		Color = Color3.fromRGB(192, 132, 252),
	},
}

-- ==================== ระบบนิสัยตัวละคร (Hero Traits / Personalities) ====================
HeroConfig.TraitRarityInfo = {
	Common = { NameThai = "ธรรมดา", RatePct = 60, Color = Color3.fromRGB(148, 163, 184) },
	Rare = { NameThai = "หายาก", RatePct = 25, Color = Color3.fromRGB(56, 189, 248) },
	Epic = { NameThai = "มหากาพย์", RatePct = 12, Color = Color3.fromRGB(192, 132, 252) },
	Mythic = { NameThai = "ตำนานเทพ", RatePct = 3, Color = Color3.fromRGB(245, 158, 11) },
}

HeroConfig.Traits = {
	-- Common (60%)
	strong = { Id = "strong", NameThai = "แข็งแกร่ง", Rarity = "Common", DescThai = "+8% ATK", AtkPct = 0.08 },
	tough = { Id = "tough", NameThai = "อึดถึก", Rarity = "Common", DescThai = "+10% HP", HpPct = 0.10 },
	swift = { Id = "swift", NameThai = "ว่องไว", Rarity = "Common", DescThai = "+8% SPD", SpdPct = 0.08 },
	-- Rare (25%)
	berserk = { Id = "berserk", NameThai = "บ้าคลั่ง", Rarity = "Rare", DescThai = "+15% ATK, -5% DEF", AtkPct = 0.15, DefPct = -0.05 },
	precise = { Id = "precise", NameThai = "แม่นยำ", Rarity = "Rare", DescThai = "+12% CRIT Rate", CritRateAdd = 0.12 },
	iron_fortress = { Id = "iron_fortress", NameThai = "ปราการเหล็ก", Rarity = "Rare", DescThai = "+18% DEF", DefPct = 0.18 },
	-- Epic (12%)
	destroyer = { Id = "destroyer", NameThai = "จอมทำลายล้าง", Rarity = "Epic", DescThai = "+22% ATK, +15% CRIT DMG", AtkPct = 0.22, CritDmgAdd = 0.15 },
	arcane_emperor = { Id = "arcane_emperor", NameThai = "จักรพรรดิเวทย์", Rarity = "Epic", DescThai = "+20% Ultimate DMG & +15% Energy Regen", UltDmgPct = 0.20, EnergyRegenPct = 0.15 },
	-- Mythic (3%)
	undefeated_king = { Id = "undefeated_king", NameThai = "ราชันย์ไร้พ่าย", Rarity = "Mythic", DescThai = "+30% All Stats", AllStatsPct = 0.30 },
	god_of_war = { Id = "god_of_war", NameThai = "เทพเจ้าแห่งสงคราม", Rarity = "Mythic", DescThai = "+40% ATK & +25% CRIT DMG", AtkPct = 0.40, CritDmgAdd = 0.25 },
} :: { [string]: TraitDefinition }

HeroConfig.TraitsByRarity = {
	Common = { "strong", "tough", "swift" },
	Rare = { "berserk", "precise", "iron_fortress" },
	Epic = { "destroyer", "arcane_emperor" },
	Mythic = { "undefeated_king", "god_of_war" },
}

function HeroConfig.RollRandomTrait(rng: Random?): TraitDefinition
	local random = rng or Random.new()
	local roll = random:NextNumber() * 100
	local tier: TraitRarity = "Common"
	if roll < 3 then
		tier = "Mythic"
	elseif roll < 15 then
		tier = "Epic"
	elseif roll < 40 then
		tier = "Rare"
	end
	local pool = HeroConfig.TraitsByRarity[tier]
	local pickedId = pool[random:NextInteger(1, #pool)]
	return HeroConfig.Traits[pickedId]
end

-- ==================== ระบบอัปดาว 1★ -> 6★ & ปลดลิมิตเลเวล 20/40/60 -> 80 ====================
local BASE_STAR_TABLE = {
	[2] = { Copies = 1, Fragments = 20 },
	[3] = { Copies = 1, Fragments = 50 },
	[4] = { Copies = 2, Fragments = 120 },
	[5] = { Copies = 3, Fragments = 250 },
	[6] = { Copies = 4, Fragments = 500 },
}

function HeroConfig.GetStarUpgradeRequirement(currentStars: number, rarity: RarityType): { NextStar: number, CopiesNeeded: number, StarFragmentsNeeded: number }?
	if currentStars >= HeroConfig.MaxStars then
		return nil
	end
	local nextStar = currentStars + 1
	local base = BASE_STAR_TABLE[nextStar]
	if not base then
		return nil
	end
	local mult = HeroConfig.RarityInfo[rarity].FragmentScale
	return {
		NextStar = nextStar,
		CopiesNeeded = base.Copies,
		StarFragmentsNeeded = math.floor(base.Fragments * mult + 0.5),
	}
end

function HeroConfig.GetHeroLevelUpGoldCost(level: number): number
	return math.floor(85 * (math.max(1, level) ^ 1.25))
end

function HeroConfig.GetBreakthroughRequirement(levelCap: number, element: ElementType): { FromCap: number, ToCap: number, GoldCost: number, StonesCost: number, Element: ElementType, StoneNameThai: string }?
	local stoneName = HeroConfig.ElementInfo[element].StoneNameThai
	if levelCap == 20 then
		return { FromCap = 20, ToCap = 50, GoldCost = 2000, StonesCost = 10, Element = element, StoneNameThai = stoneName }
	elseif levelCap == 50 then
		return { FromCap = 50, ToCap = 80, GoldCost = 6000, StonesCost = 25, Element = element, StoneNameThai = stoneName }
	elseif levelCap == 80 then
		return { FromCap = 80, ToCap = 100, GoldCost = 15000, StonesCost = 50, Element = element, StoneNameThai = stoneName }
	end
	return nil
end

-- ==================== โหมดเรดธาตุ (Elemental Raid Bosses & 3 ระดับความยาก) ====================
HeroConfig.ElementalRaidBosses = {
	Fire = { Element = "Fire", RaidNameThai = "เรดเพลิงอเวจี", BossNameThai = "จ้าวอสูรเพลิงอเวจี อิฟริต", AttackType = "Melee", ProjectileStyle = "None", SpriteRow = 0, SpriteId = SpriteConfig.MasterSheetId },
	Water = { Element = "Water", RaidNameThai = "เรดสมุทรต้องสาป", BossNameThai = "จักรพรรดิวารี ลิเวียธาน", AttackType = "Ranged", ProjectileStyle = "EnergyOrb", SpriteRow = 1, SpriteId = SpriteConfig.MasterSheetId },
	Wind = { Element = "Wind", RaidNameThai = "เรดพายุทมิฬ", BossNameThai = "ราชันย์วายุคลั่ง ฟูจิน", AttackType = "Melee", ProjectileStyle = "None", SpriteRow = 2, SpriteId = SpriteConfig.MasterSheetId },
	Light = { Element = "Light", RaidNameThai = "เรดแสงพิพากษา", BossNameThai = "เทวทูตสุริยัน เซราฟิม", AttackType = "Ranged", ProjectileStyle = "EnergyOrb", SpriteRow = 1, SpriteId = SpriteConfig.MasterSheetId },
	Dark = { Element = "Dark", RaidNameThai = "เรดจันทราทมิฬ", BossNameThai = "มหาเทพสุริยุปราคา คาออส", AttackType = "Melee", ProjectileStyle = "None", SpriteRow = 3, SpriteId = SpriteConfig.MasterSheetId },
}

HeroConfig.RaidDifficulties = {
	Normal = { Id = "Normal", NameThai = "ธรรมดา (Normal)", HPMult = 1.4, ATKMult = 1.1, StonesMin = 5, StonesMax = 8, TraitTokens = 1, GoldReward = 650, GemReward = 25 },
	Hard = { Id = "Hard", NameThai = "ยาก (Hard)", HPMult = 3.0, ATKMult = 1.85, StonesMin = 12, StonesMax = 16, TraitTokens = 2, GoldReward = 1600, GemReward = 45 },
	Hell = { Id = "Hell", NameThai = "นรก (Hell)", HPMult = 6.2, ATKMult = 2.8, StonesMin = 24, StonesMax = 32, TraitTokens = 4, GoldReward = 3800, GemReward = 80 },
}

-- Element Advantage Triangle: Fire > Wind > Water > Fire (1.35x / 0.80x) | Light <-> Dark (1.30x)
function HeroConfig.GetElementMultiplier(attacker: ElementType, defender: ElementType): (number, string?)
	if attacker == "Fire" and defender == "Wind" then
		return 1.35, "ได้เปรียบธาตุ!"
	elseif attacker == "Wind" and defender == "Water" then
		return 1.35, "ได้เปรียบธาตุ!"
	elseif attacker == "Water" and defender == "Fire" then
		return 1.35, "ได้เปรียบธาตุ!"
	elseif attacker == "Fire" and defender == "Water" then
		return 0.80, "เสียเปรียบธาตุ"
	elseif attacker == "Water" and defender == "Wind" then
		return 0.80, "เสียเปรียบธาตุ"
	elseif attacker == "Wind" and defender == "Fire" then
		return 0.80, "เสียเปรียบธาตุ"
	elseif (attacker == "Light" and defender == "Dark") or (attacker == "Dark" and defender == "Light") then
		return 1.30, "ธาตุขั้วตรงข้าม!"
	end
	return 1.0, nil
end

-- Full Hero Roster with scarce UR/SSR and expanded R/SR pools (60% R / 31% SR / 8% SSR / 1% UR)
HeroConfig.Heroes = {
	Rimuru = {
		Id = "Rimuru",
		SpriteRow = SpriteConfig.HeroRows.Rimuru,
		NameThai = "Lord Slime",
		TitleThai = "Ruler of Tempest",
		Rarity = "UR",
		Element = "Water",
		AttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Fighter",
		RoleThai = "Melee · Fighter",
		UniquePassive = {
			Id = "predators_gluttony",
			Name = "Predator's Gluttony",
			Description = "When HP drops below 50%, gains +25% Lifesteal and +35% ATK Speed.",
		},
		BaseHP = 3680,
		BaseATK = 362,
		BaseDEF = 150,
		BaseSPD = 132,
		CritRate = 0.31,
		CritDamage = 2.05,
		UltimateNameThai = "Tempest Water Vortex",
		UltimateDescThai = "Dashes into melee range with a swirling water-blade vortex hitting all enemies (550% ATK, 25% DEF Ignore) and heals squad for 20% Max HP.",
		UltimateMultiplier = 5.5,
		UltimateTargetType = "TeamHealAndStrike",
		UltimateVfx = "MegiddoWaterBeam",
		AccentColor = Color3.fromRGB(56, 189, 248),
		MasterSheetId = SpriteConfig.CharacterSheets.Sheet1,
	},
	Gohan = {
		Id = "Gohan",
		SpriteRow = SpriteConfig.HeroRows.Gohan,
		NameThai = "Half-Saiyan Prodigy",
		TitleThai = "Hidden Potential",
		Rarity = "SR",
		Element = "Light",
		AttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Marksman",
		RoleThai = "Ranged · Marksman",
		UniquePassive = {
			Id = "hidden_saiyan_fury",
			Name = "Hidden Saiyan Fury",
			Description = "Every 3rd basic attack fires an empowered ki blast dealing +45% Bonus Light DMG and granting +15% CRIT Rate for 4s.",
		},
		BaseHP = 1160,
		BaseATK = 122,
		BaseDEF = 50,
		BaseSPD = 124,
		CritRate = 0.23,
		CritDamage = 1.82,
		UltimateNameThai = "Beast Golden Kamehameha",
		UltimateDescThai = "Fires a long-range piercing energy beam from the backline striking front and back targets for 210% ATK.",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "GoldenKamehamehaBeam",
		AccentColor = Color3.fromRGB(250, 204, 21),
		MasterSheetId = SpriteConfig.CharacterSheets.Sheet1,
	},
	Ichigo = {
		Id = "Ichigo",
		SpriteKey = "Ichigu",
		SpriteRow = SpriteConfig.HeroRows.Ichigu,
		NameThai = "Substitute Shinigami",
		TitleThai = "Soul Reaper of Karakura",
		Rarity = "SR",
		Element = "Dark",
		AttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Assassin",
		RoleThai = "Melee · Assassin",
		UniquePassive = {
			Id = "hollow_mask_awakening",
			Name = "Hollow Mask Awakening",
			Description = "Gains +30% CRIT DMG and +20% ATK against targets above 60% HP; basic attacks apply Bleed DoT.",
		},
		BaseHP = 1140,
		BaseATK = 124,
		BaseDEF = 48,
		BaseSPD = 126,
		CritRate = 0.24,
		CritDamage = 1.84,
		UltimateNameThai = "Getsuga Tensho",
		UltimateDescThai = "Dashes forward with a crimson-black crescent slash striking front & back lines for 210% ATK.",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "StarburstSlashWave",
		AccentColor = Color3.fromRGB(168, 85, 247),
		MasterSheetId = SpriteConfig.Characters.Ichigu.TextureId,
	},
	SungJinWoo = {
		Id = "SungJinWoo",
		SpriteRow = SpriteConfig.HeroRows.SungJinWoo,
		NameThai = "Shadow Monarch",
		TitleThai = "Sovereign of Endless Shadows",
		Rarity = "UR",
		Element = "Dark",
		AttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Assassin",
		RoleThai = "Melee · Assassin",
		UniquePassive = {
			Id = "rulers_authority",
			Name = "Ruler's Authority",
			Description = "On killing or hitting a Boss, stacks +8% ATK & +5% SPD (up to 5 stacks) and inflicts Armor Break (-20% DEF).",
		},
		BaseHP = 3650,
		BaseATK = 376,
		BaseDEF = 148,
		BaseSPD = 138,
		CritRate = 0.34,
		CritDamage = 2.12,
		UltimateNameThai = "Monarch's Shadow Fang",
		UltimateDescThai = "Unleashes a rapid shadow-dash multi-slash storm hitting all enemies for 550% ATK (ignores 25% DEF).",
		UltimateMultiplier = 5.5,
		UltimateTargetType = "AllEnemies",
		UltimateVfx = "ShadowMonarchSlash",
		AccentColor = Color3.fromRGB(147, 51, 234),
		MasterSheetId = SpriteConfig.CharacterSheets.Sheet1,
	},
	Shizue = {
		Id = "Shizue",
		SpriteRow = SpriteConfig.HeroRows.Shizue,
		NameThai = "Conqueror of Flames",
		TitleThai = "Masked Flame Hero",
		Rarity = "SR",
		Element = "Fire",
		AttackType = "Ranged",
		ProjectileStyle = "Fireball",
		Role = "Mage",
		RoleThai = "Ranged · Mage",
		UniquePassive = {
			Id = "ifrits_ember_veil",
			Name = "Ifrit's Ember Veil",
			Description = "Basic attacks & skills inflict Burn (35% ATK Fire DoT/s for 3s) and boost squad Fire/Skill DMG by +15%.",
		},
		BaseHP = 1120,
		BaseATK = 121,
		BaseDEF = 50,
		BaseSPD = 122,
		CritRate = 0.22,
		CritDamage = 1.80,
		UltimateNameThai = "Crimson Flame Vortex",
		UltimateDescThai = "Channels a ranged crimson fire vortex blast from backline striking front and back targets for 210% ATK + Burn.",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "RengokuFlameDragon",
		AccentColor = Color3.fromRGB(249, 115, 22),
		MasterSheetId = SpriteConfig.CharacterSheets.Sheet2,
	},
	Kenpachi = {
		Id = "Kenpachi",
		SpriteKey = "Kenpachi",
		SpriteRow = SpriteConfig.HeroRows.Kenpachi,
		NameThai = "Battle Demon",
		TitleThai = "Berserk Captain",
		Rarity = "SR",
		Element = "Fire",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Tank",
		RoleThai = "Melee · Tank",
		UniquePassive = {
			Id = "unsealed_spiritual_pressure",
			Name = "Unsealed Spiritual Pressure",
			Description = "Gains +1% ATK and +1% DMG Reduction per 2% missing HP, plus +25% Max HP and Taunt priority.",
		},
		BaseHP = 1250,
		BaseATK = 118,
		BaseDEF = 62,
		BaseSPD = 118,
		CritRate = 0.22,
		CritDamage = 1.82,
		UltimateNameThai = "Nozarashi: Earth Splitter",
		UltimateDescThai = "Leaps forward to slam his notched blade down in a spiritual shockwave piercing enemy lines for 210% ATK.",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "FireDragonWave",
		AccentColor = Color3.fromRGB(239, 68, 68),
		MasterSheetId = SpriteConfig.CharacterSheets.Sheet2,
	},

	-- ==================== ชุดที่ 1: rbxassetid://121451152733839 ====================
	Sazuke = {
		Id = "Sazuke",
		SpriteKey = "Sazuke",
		SpriteRow = SpriteConfig.HeroRows.Sazuke,
		NameThai = "Sazuke",
		TitleThai = "เนตรวงแหวนสายฟ้าทมิฬ",
		Rarity = "SR",
		Element = "Dark",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "LightningBolt",
		Role = "Marksman",
		RoleThai = "Ranged · Marksman",
		UniquePassive = {
			Id = "sharingan_precision",
			Name = "เนตรวงแหวนเล็งจุดตาย",
			Description = "การโจมตีปกติทุกครั้งที่ 3 ยิงสายฟ้าทมิฬแรงขึ้น +45% และเพิ่ม CRIT Rate +15% นาน 4 วินาที",
		},
		BaseHP = 1130,
		BaseATK = 125,
		BaseDEF = 48,
		BaseSPD = 128,
		CritRate = 0.25,
		CritDamage = 1.85,
		UltimateNameThai = "พันปักษาศรอัสนี",
		UltimateDescThai = "ยิงศรสายฟ้าทมิฬระยะไกลเจาะทะลุศัตรูแนวหน้าและแนวหลัง 210% ATK",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "ChidoriLightningBeam",
		AccentColor = Color3.fromRGB(129, 140, 248),
		MasterSheetId = SpriteConfig.Characters.Sazuke.TextureId,
	},
	Tanjiri = {
		Id = "Tanjiri",
		SpriteKey = "Tanjiri",
		SpriteRow = SpriteConfig.HeroRows.Tanjiri,
		NameThai = "Tanjiri",
		TitleThai = "นักดาบปราณวารีตะวัน",
		Rarity = "R",
		Element = "Water",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Fighter",
		RoleThai = "Melee · Fighter",
		UniquePassive = {
			Id = "water_breathing_flow",
			Name = "กระแสปราณวารี",
			Description = "เมื่อ HP ต่ำกว่า 50% ดูดเลือด +25% จากความเสียหายและเพิ่มความเร็วโจมตี +35%",
		},
		BaseHP = 720,
		BaseATK = 75,
		BaseDEF = 36,
		BaseSPD = 114,
		CritRate = 0.16,
		CritDamage = 1.62,
		UltimateNameThai = "มังกรวารีผันแปร",
		UltimateDescThai = "พุ่งฟันคลื่นดาบวารีระยะประชิดทะลุศัตรูแนวหน้าและแนวหลัง 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "MegiddoWaterBeam",
		AccentColor = Color3.fromRGB(56, 189, 248),
		MasterSheetId = SpriteConfig.Characters.Tanjiri.TextureId,
	},
	Zenitso = {
		Id = "Zenitso",
		SpriteKey = "Zenitso",
		SpriteRow = SpriteConfig.HeroRows.Zenitso,
		NameThai = "Zenitso",
		TitleThai = "คมดาบอัสนีชั่วพริบตา",
		Rarity = "R",
		Element = "Light",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Assassin",
		RoleThai = "Melee · Assassin",
		UniquePassive = {
			Id = "thunderclap_ambush",
			Name = "อัสนีจู่โจมสายฟ้าแลบ",
			Description = "โจมตีศัตรูที่มี HP มากกว่า 60% แรงขึ้น +20% ATK และ +30% CRIT DMG พร้อมทำให้ติดเลือดไหล",
		},
		BaseHP = 660,
		BaseATK = 79,
		BaseDEF = 32,
		BaseSPD = 124,
		CritRate = 0.19,
		CritDamage = 1.68,
		UltimateNameThai = "ปราณอัสนี กระบวนท่าที่หนึ่ง",
		UltimateDescThai = "พุ่งฟันสายฟ้าความเร็วแสงระยะประชิดทะลุแนวศัตรู 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "GodspeedLightningBeam",
		AccentColor = Color3.fromRGB(250, 204, 21),
		MasterSheetId = SpriteConfig.Characters.Zenitso.TextureId,
	},
	Goju = {
		Id = "Goju",
		SpriteKey = "Goju",
		SpriteRow = SpriteConfig.HeroRows.Goju,
		NameThai = "Goju",
		TitleThai = "จอมเวทเนตรไร้ขีดจำกัด",
		Rarity = "SSR",
		Element = "Light",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Magic",
		RoleThai = "Ranged · Magic",
		UniquePassive = {
			Id = "limitless_infinity",
			Name = "ม่านอนันต์ไร้ขีดจำกัด",
			Description = "ลดความเสียหายที่ได้รับ 18% พร้อมลดเกราะศัตรู (-20% DEF) และสะสมพลังเวท +8% ATK / +5% SPD (สูงสุด 5 ขั้น)",
		},
		BaseHP = 2120,
		BaseATK = 218,
		BaseDEF = 88,
		BaseSPD = 134,
		CritRate = 0.30,
		CritDamage = 2.02,
		UltimateNameThai = "ไสยเวทสีม่วง: มหาสุญญากาศ",
		UltimateDescThai = "ปลดปล่อยทรงกลมสีม่วงจากแนวหลังทะลุศัตรูแนวหน้าและแนวหลัง 280% ATK",
		UltimateMultiplier = 2.8,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "HollowPurpleSphere",
		AccentColor = Color3.fromRGB(168, 85, 247),
		MasterSheetId = SpriteConfig.Characters.Goju.TextureId,
	},

	-- ==================== ชุดที่ 2: rbxassetid://90448315235831 ====================
	Makimi = {
		Id = "Makimi",
		SpriteKey = "Makimi",
		SpriteRow = SpriteConfig.HeroRows.Makimi,
		NameThai = "Makimi",
		TitleThai = "ผู้บงการพันธสัญญาปีศาจ",
		Rarity = "SSR",
		Element = "Dark",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Magic",
		RoleThai = "Ranged · Magic",
		UniquePassive = {
			Id = "dominion_contract",
			Name = "พันธสัญญาบงการ",
			Description = "ทุกการโจมตีทำลายเกราะเป้าหมาย (-20% DEF นาน 4 วิ) และสะสมพลังควบคุม +8% ATK / +5% SPD สูงสุด 5 ขั้น",
		},
		BaseHP = 2160,
		BaseATK = 214,
		BaseDEF = 86,
		BaseSPD = 132,
		CritRate = 0.29,
		CritDamage = 2.00,
		UltimateNameThai = "คำสั่งบดขยี้แห่งพันธสัญญา",
		UltimateDescThai = "บีบอัดแรงโน้มถ่วงทมิฬโจมตีระยะไกล 280% ATK พร้อมฟื้นฟูทีม 15% Max HP",
		UltimateMultiplier = 2.8,
		UltimateTargetType = "TeamHealAndStrike",
		UltimateVfx = "BloodSpearBurst",
		AccentColor = Color3.fromRGB(244, 63, 94),
		MasterSheetId = SpriteConfig.Characters.Makimi.TextureId,
	},
	Megumim = {
		Id = "Megumim",
		SpriteKey = "Megumim",
		SpriteRow = SpriteConfig.HeroRows.Megumim,
		NameThai = "Megumim",
		TitleThai = "จอมเวทมหาเบิ้มเพลิงแดง",
		Rarity = "SR",
		Element = "Fire",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "Fireball",
		Role = "Magic",
		RoleThai = "Ranged · Magic",
		UniquePassive = {
			Id = "crimson_explosion_resonance",
			Name = "มนตราเปลวเพลิงแดงฉาน",
			Description = "การโจมตีและสกิลเผาไหม้เป้าหมาย (35% ATK/วิ นาน 3 วิ) และเพิ่มดาเมจไฟ/สกิลให้ทั้งทีม +15%",
		},
		BaseHP = 1100,
		BaseATK = 125,
		BaseDEF = 46,
		BaseSPD = 116,
		CritRate = 0.24,
		CritDamage = 1.86,
		UltimateNameThai = "เอ็กซ์โพลชัน! กัมปนาทเพลิงอเวจี",
		UltimateDescThai = "ร่ายมหาเวทระเบิดเพลิงจากแนวหลังทะลุศัตรูแนวหน้าและแนวหลัง 210% ATK + เผาไหม้",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "RengokuFlameDragon",
		AccentColor = Color3.fromRGB(239, 68, 68),
		MasterSheetId = SpriteConfig.Characters.Megumim.TextureId,
	},
	Ayanokoju = {
		Id = "Ayanokoju",
		SpriteKey = "Ayanokoju",
		SpriteRow = SpriteConfig.HeroRows.Ayanokoju,
		NameThai = "Ayanokoju",
		TitleThai = "อัจฉริยะแห่งห้องสีขาว",
		Rarity = "R",
		Element = "Water",
		AttackType = "Melee",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Support",
		RoleThai = "Melee/Ranged · Support",
		UniquePassive = {
			Id = "white_room_tactics",
			Name = "กลยุทธ์ห้องสีขาว",
			Description = "เพิ่มดาเมจสกิลให้ทั้งทีม +15% ขณะมีชีวิตอยู่ และลดเกราะเป้าหมายที่ถูกโจมตี -20% DEF",
		},
		BaseHP = 730,
		BaseATK = 70,
		BaseDEF = 38,
		BaseSPD = 118,
		CritRate = 0.15,
		CritDamage = 1.60,
		UltimateNameThai = "หมากพิฆาตบงการสนามรบ",
		UltimateDescThai = "สั่งการจู่โจมระยะไกล 160% ATK พร้อมฟื้นฟูพลังชีวิตทั้งทีม 15% Max HP",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "TeamHealAndStrike",
		UltimateVfx = "MegiddoWaterBeam",
		AccentColor = Color3.fromRGB(148, 163, 184),
		MasterSheetId = SpriteConfig.Characters.Ayanokoju.TextureId,
	},
	Kaneko = {
		Id = "Kaneko",
		SpriteKey = "Kaneko",
		SpriteRow = SpriteConfig.HeroRows.Kaneko,
		NameThai = "Kaneko",
		TitleThai = "ราชันย์กูลตาเดียว",
		Rarity = "R",
		Element = "Dark",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Tank",
		RoleThai = "Melee · Tank",
		UniquePassive = {
			Id = "kagune_regeneration",
			Name = "การฟื้นฟูคาคุเนะ",
			Description = "ยั่วยุศัตรู (Taunt) และยิ่ง HP ลดลงยิ่งได้ +1% ATK และ +1% ลดดาเมจ ต่อทุก 2% HP ที่หายไป",
		},
		BaseHP = 750,
		BaseATK = 72,
		BaseDEF = 42,
		BaseSPD = 112,
		CritRate = 0.16,
		CritDamage = 1.62,
		UltimateNameThai = "หนวดคาคุจะพิฆาตสีเลือด",
		UltimateDescThai = "พุ่งเข้ากระหน่ำฟาดคาคุจะสีเลือดระยะประชิดทะลุศัตรู 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "BloodSpearBurst",
		AccentColor = Color3.fromRGB(220, 38, 38),
		MasterSheetId = SpriteConfig.Characters.Kaneko.TextureId,
	},

	-- ==================== ชุดที่ 3: rbxassetid://132148869649405 ====================
	Narito = {
		Id = "Narito",
		SpriteKey = "Narito",
		SpriteRow = SpriteConfig.HeroRows.Narito,
		NameThai = "Narito",
		TitleThai = "โฮคาเงะเซียนวายุเก้าหาง",
		Rarity = "SSR",
		Element = "Wind",
		AttackType = "Melee",
		SkillAttackType = "Ranged",
		ProjectileStyle = "WindBlade",
		Role = "Fighter",
		RoleThai = "Melee/Ranged · Fighter",
		UniquePassive = {
			Id = "nine_tails_chakra",
			Name = "จักระเก้าหางฟื้นฟู",
			Description = "เมื่อ HP ต่ำกว่า 50% ดูดเลือด +25% และเพิ่มความเร็วโจมตี +35% ต่อเนื่อง",
		},
		BaseHP = 2280,
		BaseATK = 210,
		BaseDEF = 92,
		BaseSPD = 133,
		CritRate = 0.29,
		CritDamage = 1.98,
		UltimateNameThai = "ดาวกระจายวงจักรวายุเก้าหาง",
		UltimateDescThai = "ขว้างดาวกระจายวงจักรวายุยักษ์ระยะไกลทะลุศัตรูแนวหน้าและแนวหลัง 280% ATK",
		UltimateMultiplier = 2.8,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "EmeraldDragonTornado",
		AccentColor = Color3.fromRGB(251, 146, 60),
		MasterSheetId = SpriteConfig.Characters.Narito.TextureId,
	},
	Goko = {
		Id = "Goko",
		SpriteKey = "Goko",
		SpriteRow = SpriteConfig.HeroRows.Goko,
		NameThai = "Goko",
		TitleThai = "นักรบไซย่าไร้ขีดจำกัด",
		Rarity = "R",
		Element = "Light",
		AttackType = "Melee",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Fighter",
		RoleThai = "Melee/Ranged · Fighter",
		UniquePassive = {
			Id = "saiyan_limit_breaker",
			Name = "พลังไซย่าไร้ขีดจำกัด",
			Description = "การโจมตีปกติทุกครั้งที่ 3 เสริมพลัง +45% Light DMG และเพิ่ม CRIT Rate +15% นาน 4 วินาที",
		},
		BaseHP = 740,
		BaseATK = 78,
		BaseDEF = 36,
		BaseSPD = 120,
		CritRate = 0.18,
		CritDamage = 1.66,
		UltimateNameThai = "คลื่นเต่าสะท้านฟ้าขั้นสูงสุด",
		UltimateDescThai = "ยิงคลื่นเต่าสีทองระยะไกลเจาะทะลุศัตรูแนวหน้าและแนวหลัง 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "GoldenKamehamehaBeam",
		AccentColor = Color3.fromRGB(250, 204, 21),
		MasterSheetId = SpriteConfig.Characters.Goko.TextureId,
	},
	Kenpach = {
		Id = "Kenpach",
		SpriteKey = "Kenpach",
		SpriteRow = SpriteConfig.HeroRows.Kenpach,
		NameThai = "Kenpach",
		TitleThai = "หัวหน้าหน่วยดาบคลั่งเพลิง",
		Rarity = "SR",
		Element = "Fire",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Tank",
		RoleThai = "Melee · Tank",
		UniquePassive = {
			Id = "battle_frenzy_pressure",
			Name = "แรงกดดันวิญญาณบ้าคลั่ง",
			Description = "ยั่วยุศัตรู (Taunt) พร้อมเพิ่ม +1% ATK และ +1% ลดดาเมจ ต่อทุก 2% HP ที่หายไป",
		},
		BaseHP = 1240,
		BaseATK = 117,
		BaseDEF = 60,
		BaseSPD = 116,
		CritRate = 0.22,
		CritDamage = 1.80,
		UltimateNameThai = "ดาบผ่าปฐพีคลั่งเพลิง",
		UltimateDescThai = "กระโดดฟันคลื่นดาบเพลิงระยะประชิดทะลุศัตรูแนวหน้าและแนวหลัง 210% ATK",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "FireDragonWave",
		AccentColor = Color3.fromRGB(239, 68, 68),
		MasterSheetId = SpriteConfig.Characters.Kenpach.TextureId,
	},
	Goni = {
		Id = "Goni",
		SpriteKey = "Goni",
		SpriteRow = SpriteConfig.HeroRows.Goni,
		NameThai = "Goni",
		TitleThai = "นักล่าเน็นสายเสริมพลัง",
		Rarity = "R",
		Element = "Wind",
		AttackType = "Melee",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Fighter",
		RoleThai = "Melee/Ranged · Fighter",
		UniquePassive = {
			Id = "nen_rock_paper",
			Name = "เน็นเสริมพลังเป่ายิ้งฉุบ",
			Description = "การโจมตีปกติทุกครั้งที่ 3 ชาร์จพลังเน็นแรงขึ้น +45% และเพิ่ม CRIT Rate +15% นาน 4 วินาที",
		},
		BaseHP = 710,
		BaseATK = 74,
		BaseDEF = 35,
		BaseSPD = 114,
		CritRate = 0.16,
		CritDamage = 1.62,
		UltimateNameThai = "จาจังเคน: กระดาษคลื่นพลัง",
		UltimateDescThai = "ปล่อยลูกบอลออร่าเน็นระยะไกลพุ่งชนเป้าหมาย 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "Single",
		UltimateVfx = "EmeraldSmashBurst",
		AccentColor = Color3.fromRGB(34, 197, 94),
		MasterSheetId = SpriteConfig.Characters.Goni.TextureId,
	},

	-- ==================== ชุดที่ 4: rbxassetid://102616935462542 ====================
	Ichigu = {
		Id = "Ichigu",
		SpriteKey = "Ichigu",
		SpriteRow = SpriteConfig.HeroRows.Ichigu,
		NameThai = "Ichigu",
		TitleThai = "ยมทูตจันทราทมิฬบังไค",
		Rarity = "SR",
		Element = "Dark",
		AttackType = "Melee",
		SkillAttackType = "Melee",
		ProjectileStyle = "None",
		Role = "Tank",
		RoleThai = "Melee · Tank",
		UniquePassive = {
			Id = "bankai_resolve_guard",
			Name = "เกราะวิญญาณบังไค",
			Description = "ยั่วยุศัตรู (Taunt) รับ +1% ATK และ +1% ลดดาเมจ ต่อทุก 2% HP ที่หายไป พร้อมตีปกติติดเลือดไหล",
		},
		BaseHP = 1230,
		BaseATK = 116,
		BaseDEF = 58,
		BaseSPD = 120,
		CritRate = 0.22,
		CritDamage = 1.80,
		UltimateNameThai = "เขี้ยวจันทราทมิฬผ่าวิญญาณ",
		UltimateDescThai = "พุ่งฟันคลื่นดาบจันทราทมิฬระยะประชิดทะลุแนวศัตรู 210% ATK",
		UltimateMultiplier = 2.1,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "StarburstSlashWave",
		AccentColor = Color3.fromRGB(168, 85, 247),
		MasterSheetId = SpriteConfig.Characters.Ichigu.TextureId,
	},
	Cido = {
		Id = "Cido",
		SpriteKey = "Cido",
		SpriteRow = SpriteConfig.HeroRows.Cido,
		NameThai = "Cido",
		TitleThai = "พลซุ่มยิงเงาม่วง",
		Rarity = "R",
		Element = "Dark",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "Arrow",
		Role = "Marksman",
		RoleThai = "Ranged · Marksman",
		UniquePassive = {
			Id = "phantom_violet_shot",
			Name = "กระสุนเงาสีม่วง",
			Description = "โจมตีเป้าหมายที่ HP สูงกว่า 60% แรงขึ้น +20% ATK และ +30% CRIT DMG พร้อมทำให้ติดเลือดไหล",
		},
		BaseHP = 650,
		BaseATK = 80,
		BaseDEF = 32,
		BaseSPD = 118,
		CritRate = 0.18,
		CritDamage = 1.66,
		UltimateNameThai = "ศรเงาม่วงเจาะทะลวง",
		UltimateDescThai = "ยิงกระสุนพลังงานสีม่วงระยะไกลเจาะทะลุศัตรูแนวหน้าและแนวหลัง 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "ShadowMonarchSlash",
		AccentColor = Color3.fromRGB(168, 85, 247),
		MasterSheetId = SpriteConfig.Characters.Cido.TextureId,
	},
	Frierem = {
		Id = "Frierem",
		SpriteKey = "Frierem",
		SpriteRow = SpriteConfig.HeroRows.Frierem,
		NameThai = "Frierem",
		TitleThai = "มหาจอมเวทเอลฟ์พันปี",
		Rarity = "SSR",
		Element = "Water",
		AttackType = "Ranged",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Magic",
		RoleThai = "Ranged · Magic",
		UniquePassive = {
			Id = "millennium_mana_suppression",
			Name = "ผนึกมานาพันปี",
			Description = "เพิ่มดาเมจสกิลให้ทั้งทีม +15% และทุกการโจมตีปกติครั้งที่ 3 ยิงเวทเสริมพลัง +45% DMG & +15% CRIT Rate",
		},
		BaseHP = 2140,
		BaseATK = 222,
		BaseDEF = 84,
		BaseSPD = 130,
		CritRate = 0.30,
		CritDamage = 2.04,
		UltimateNameThai = "มหาเวทโซลแทร็คพิพากษา",
		UltimateDescThai = "ร่ายวงเวทโบราณยิงลำแสงมานาฟ้าครามระยะไกลทะลุศัตรูแนวหน้าและแนวหลัง 280% ATK",
		UltimateMultiplier = 2.8,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "MegiddoWaterBeam",
		AccentColor = Color3.fromRGB(96, 165, 250),
		MasterSheetId = SpriteConfig.Characters.Frierem.TextureId,
	},
	Himmek = {
		Id = "Himmek",
		SpriteKey = "Himmek",
		SpriteRow = SpriteConfig.HeroRows.Himmek,
		NameThai = "Himmek",
		TitleThai = "ผู้กล้าดาบแสงอรุณ",
		Rarity = "R",
		Element = "Light",
		AttackType = "Melee",
		SkillAttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		Role = "Fighter",
		RoleThai = "Melee/Ranged · Fighter",
		UniquePassive = {
			Id = "heros_radiant_oath",
			Name = "คำสาบานแห่งผู้กล้า",
			Description = "การโจมตีทำลายเกราะเป้าหมาย (-20% DEF นาน 4 วิ) และสะสมพลังผู้กล้า +8% ATK / +5% SPD สูงสุด 5 ขั้น",
		},
		BaseHP = 725,
		BaseATK = 76,
		BaseDEF = 37,
		BaseSPD = 116,
		CritRate = 0.17,
		CritDamage = 1.64,
		UltimateNameThai = "คลื่นดาบแสงพิชิตอธรรม",
		UltimateDescThai = "ปลดปล่อยคลื่นดาบแสงสีทองระยะไกลทะลุแนวศัตรู 160% ATK",
		UltimateMultiplier = 1.6,
		UltimateTargetType = "LinePierce",
		UltimateVfx = "GoldenKamehamehaBeam",
		AccentColor = Color3.fromRGB(56, 189, 248),
		MasterSheetId = SpriteConfig.Characters.Himmek.TextureId,
	},
}

HeroConfig.PoolByRarity = {
	R = {},
	SR = {},
	SSR = {},
	UR = {},
}

for heroId, def in pairs(HeroConfig.Heroes) do
	if HeroConfig.PoolByRarity[def.Rarity] then
		table.insert(HeroConfig.PoolByRarity[def.Rarity], heroId)
	end
end

-- Sort rarity pools deterministically (R: 8 | SR: 8 | SSR: 4 | UR: 2)
for _, list in pairs(HeroConfig.PoolByRarity) do
	table.sort(list)
end

function HeroConfig.GetHero(heroId: string): HeroDefinition?
	if HeroConfig.Heroes[heroId] then
		return HeroConfig.Heroes[heroId]
	end
	local mapped = HeroConfig.LegacyHeroMap and HeroConfig.LegacyHeroMap[heroId]
	if mapped then
		return HeroConfig.Heroes[mapped]
	end
	return nil
end

return HeroConfig
`;

export const GEAR_CONFIG_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/GearConfig.lua
	ระบบอุปกรณ์สวมใส่ 3 ช่อง (อาวุธโจมตี, ชุดเกราะป้องกัน, เครื่องประดับ)
	รองรับไอคอนจาก Fantasy RPG Item Icon Collection, การตีบวกด้วยเพชร (+0..+10),
	การปลดลิมิตด้วยชิ้นซ้ำที่ +5 และโบนัสเซ็ท 3 ชิ้นทั้ง 5 เซ็ท
]]

export type GearSlot = "Weapon" | "Armor" | "Relic"
export type GearCategory = "Offense" | "Tank" | "Accessory"
export type GearRarity = "R" | "SR" | "SSR" | "UR"
export type GearSetId = "VanguardIron" | "ArcaneMystic" | "SunfirePaladin" | "ShadowMonarch" | "CelestialArchangel"

export type GearTemplate = {
	TemplateId: string,
	NameThai: string,
	DescriptionThai: string,
	Slot: GearSlot,
	Category: GearCategory,
	Rarity: GearRarity,
	SetId: GearSetId,
	IconOffset: Vector2,
	IconSize: Vector2,
	BaseHP: number,
	HpPct: number,
	BaseATK: number,
	AtkPct: number,
	BaseDEF: number,
	DmgReduction: number,
	CritRateAdd: number,
	CritDmgAdd: number,
	EnergyGainPct: number,
	SpdPct: number,
	SkillDmgPct: number,
	StatusResist: number,
}

export type GearInstance = {
	Uid: string,
	TemplateId: string,
	Level: number, -- +0 to +15
	LimitBroken: boolean, -- Limit break at +5 with duplicates to enhance up to +15
	EquippedHeroId: string?,
}

local GearConfig = {}

-- แผ่นรวมไอคอนอุปกรณ์และตั๋วอัญเชิญ (Gear & Ticket Item Icon Collection)
GearConfig.ItemSheetId = "rbxassetid://124664729841069"
GearConfig.TicketIcon = {
	Offset = Vector2.new(1238, 1473),
	Size = Vector2.new(159, 145),
}

GearConfig.Slots = { "Weapon", "Armor", "Relic" }

GearConfig.SlotInfo = {
	Weapon = { Category = "Offense", NameThai = "Offense (Weapon)", ShortThai = "Offense", FocusThai = "ATK · ATK% · CRIT Rate · CRIT DMG" },
	Armor = { Category = "Tank", NameThai = "Tank (Armor)", ShortThai = "Tank", FocusThai = "HP · HP% · DEF · DMG Reduction" },
	Relic = { Category = "Accessory", NameThai = "Accessory (Relic)", ShortThai = "Accessory", FocusThai = "Energy · SPD · Skill DMG · Status Resist" },
}

GearConfig.MaxGearLevel = 15
GearConfig.LimitBreakLevel = 5

GearConfig.EnhanceRates = {
	[1] = 100,
	[2] = 90,
	[3] = 80,
	[4] = 70,
	[5] = 60,
	[6] = 52,
	[7] = 46,
	[8] = 40,
	[9] = 35,
	[10] = 30,
	[11] = 26,
	[12] = 22,
	[13] = 18,
	[14] = 15,
	[15] = 12,
}

GearConfig.LimitBreakDuplicates = {
	UR = 1,
	SSR = 2,
	SR = 3,
	R = 5,
}

GearConfig.RarityInfo = {
	R = {
		NameThai = "R (Blue)",
		Color = Color3.fromRGB(56, 189, 248),
		BaseGemCost = 25,
		ScoreMultiplier = 1.0,
		ChestOffset = Vector2.new(293, 1276),
		ChestSize = Vector2.new(262, 159),
	},
	SR = {
		NameThai = "SR (Purple)",
		Color = Color3.fromRGB(192, 132, 252),
		BaseGemCost = 45,
		ScoreMultiplier = 1.7,
		ChestOffset = Vector2.new(628, 1276),
		ChestSize = Vector2.new(246, 159),
	},
	SSR = {
		NameThai = "SSR (Gold)",
		Color = Color3.fromRGB(251, 191, 36),
		BaseGemCost = 80,
		ScoreMultiplier = 2.8,
		ChestOffset = Vector2.new(1296, 1275),
		ChestSize = Vector2.new(245, 169),
	},
	UR = {
		NameThai = "UR (Prismatic)",
		Color = Color3.fromRGB(244, 114, 182),
		BaseGemCost = 130,
		ScoreMultiplier = 4.4,
		ChestOffset = Vector2.new(2024, 1271),
		ChestSize = Vector2.new(303, 173),
	},
}

GearConfig.Sets = {
	VanguardIron = {
		Id = "VanguardIron",
		NameThai = "เซ็ทอัศวินเริ่มต้น",
		Rarity = "R",
		Color = Color3.fromRGB(56, 189, 248),
		HpPct = 0.12,
		AtkPct = 0,
		DefPct = 0.12,
		CritRateAdd = 0,
		CritDmgAdd = 0,
		EnergyGainPct = 0,
		BonusDescThai = "+12% HP · +12% DEF",
		PassiveNameThai = "ปราการเริ่มต้น",
		PassiveDescThai = "ลดดาเมจที่ได้รับ -10% ในช่วง 10 วินาทีแรกของแต่ละคลื่น",
	},
	ArcaneMystic = {
		Id = "ArcaneMystic",
		NameThai = "เซ็ทจอมเวทลึกลับ",
		Rarity = "SR",
		Color = Color3.fromRGB(192, 132, 252),
		HpPct = 0,
		AtkPct = 0.16,
		DefPct = 0,
		CritRateAdd = 0,
		CritDmgAdd = 0,
		EnergyGainPct = 0.15,
		BonusDescThai = "+16% ATK · +15% Energy Gain",
		PassiveNameThai = "มนตราหวนคืน",
		PassiveDescThai = "คืนพลังงาน +15% ทันทีหลังใช้สกิลหรือท่าอัลติเมท",
	},
	SunfirePaladin = {
		Id = "SunfirePaladin",
		NameThai = "เซ็ทพาลาดินสุริยัน",
		Rarity = "SSR",
		Color = Color3.fromRGB(251, 191, 36),
		HpPct = 0.20,
		AtkPct = 0.22,
		DefPct = 0,
		CritRateAdd = 0,
		CritDmgAdd = 0,
		EnergyGainPct = 0,
		BonusDescThai = "+22% ATK · +20% HP",
		PassiveNameThai = "เพลิงคริติคอลสุริยัน",
		PassiveDescThai = "การโจมตีติดคริติคอลสร้างดาเมจเผาไหม้เพิ่มอีก 25% ของ ATK",
	},
	ShadowMonarch = {
		Id = "ShadowMonarch",
		NameThai = "เซ็ทจักรพรรดิเงาทมิฬ",
		Rarity = "UR",
		Color = Color3.fromRGB(232, 121, 249),
		HpPct = 0,
		AtkPct = 0.35,
		DefPct = 0,
		CritRateAdd = 0.18,
		CritDmgAdd = 0.25,
		EnergyGainPct = 0,
		BonusDescThai = "+35% ATK · +18% Crit Rate · +25% Crit DMG",
		PassiveNameThai = "คมเขี้ยวกลืนวิญญาณ",
		PassiveDescThai = "เจาะเกราะศัตรู 30% DEF และดูดเลือด 12% เมื่อศัตรูมี HP ต่ำกว่า 50%",
	},
	CelestialArchangel = {
		Id = "CelestialArchangel",
		NameThai = "เซ็ทเทวทูตสวรรค์",
		Rarity = "UR",
		Color = Color3.fromRGB(103, 232, 249),
		HpPct = 0.35,
		AtkPct = 0,
		DefPct = 0.30,
		CritRateAdd = 0,
		CritDmgAdd = 0,
		EnergyGainPct = 0.25,
		BonusDescThai = "+35% HP · +30% DEF · +25% Energy Gain",
		PassiveNameThai = "ปีกพิทักษ์สวรรค์",
		PassiveDescThai = "รอดจากดาเมจถึงตายครั้งแรกในคลื่น พร้อมโล่ 35% Max HP และอมตะ 1.5 วินาที",
	},
}

GearConfig.Templates = {
	-- 1. VanguardIron (R — Blue)
	wpn_vanguard_iron = {
		TemplateId = "wpn_vanguard_iron",
		NameThai = "Vanguard Iron Blade",
		DescriptionThai = "Offense gear forged for frontline warriors. Grants ATK, ATK%, CRIT Rate & CRIT DMG.",
		Slot = "Weapon",
		Category = "Offense",
		Rarity = "R",
		SetId = "VanguardIron",
		IconOffset = Vector2.new(287, 284),
		IconSize = Vector2.new(152, 166),
		BaseHP = 0, HpPct = 0, BaseATK = 48, AtkPct = 0.06, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0.04, CritDmgAdd = 0.08, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	arm_vanguard_iron = {
		TemplateId = "arm_vanguard_iron",
		NameThai = "Vanguard Iron Plate",
		DescriptionThai = "Tank armor forged of tempered steel. Grants HP, HP%, DEF & Damage Reduction.",
		Slot = "Armor",
		Category = "Tank",
		Rarity = "R",
		SetId = "VanguardIron",
		IconOffset = Vector2.new(287, 491),
		IconSize = Vector2.new(153, 164),
		BaseHP = 240, HpPct = 0.06, BaseATK = 0, AtkPct = 0, BaseDEF = 28, DmgReduction = 0.04, CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	rel_vanguard_iron = {
		TemplateId = "rel_vanguard_iron",
		NameThai = "Vanguard Crest",
		DescriptionThai = "Accessory emblem boosting Energy Regen, SPD, Skill DMG & Status Resist.",
		Slot = "Relic",
		Category = "Accessory",
		Rarity = "R",
		SetId = "VanguardIron",
		IconOffset = Vector2.new(288, 695),
		IconSize = Vector2.new(154, 152),
		BaseHP = 0, HpPct = 0, BaseATK = 0, AtkPct = 0, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0, CritDmgAdd = 0.05, EnergyGainPct = 0.08, SpdPct = 0.06, SkillDmgPct = 0.06, StatusResist = 0.06,
	},

	-- 2. ArcaneMystic (SR — Purple)
	wpn_arcane_mystic = {
		TemplateId = "wpn_arcane_mystic",
		NameThai = "Arcane Mystic Staff",
		DescriptionThai = "Offense arcane weapon amplifying ATK, CRIT Rate & CRIT DMG.",
		Slot = "Weapon",
		Category = "Offense",
		Rarity = "SR",
		SetId = "ArcaneMystic",
		IconOffset = Vector2.new(973, 285),
		IconSize = Vector2.new(144, 165),
		BaseHP = 0, HpPct = 0, BaseATK = 96, AtkPct = 0.10, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0.07, CritDmgAdd = 0.14, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	arm_arcane_mystic = {
		TemplateId = "arm_arcane_mystic",
		NameThai = "Arcane Mystic Robe",
		DescriptionThai = "Tank enchanted mantle reinforcing HP, DEF & Damage Reduction.",
		Slot = "Armor",
		Category = "Tank",
		Rarity = "SR",
		SetId = "ArcaneMystic",
		IconOffset = Vector2.new(974, 492),
		IconSize = Vector2.new(145, 163),
		BaseHP = 460, HpPct = 0.10, BaseATK = 0, AtkPct = 0, BaseDEF = 52, DmgReduction = 0.07, CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	rel_arcane_mystic = {
		TemplateId = "rel_arcane_mystic",
		NameThai = "Arcane Grimoire",
		DescriptionThai = "Accessory tome accelerating Energy Regen, SPD, Skill DMG & Status Resist.",
		Slot = "Relic",
		Category = "Accessory",
		Rarity = "SR",
		SetId = "ArcaneMystic",
		IconOffset = Vector2.new(974, 695),
		IconSize = Vector2.new(146, 151),
		BaseHP = 0, HpPct = 0, BaseATK = 0, AtkPct = 0, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0, CritDmgAdd = 0.10, EnergyGainPct = 0.15, SpdPct = 0.10, SkillDmgPct = 0.12, StatusResist = 0.10,
	},

	-- 3. SunfirePaladin (SSR — Gold)
	wpn_sunfire_paladin = {
		TemplateId = "wpn_sunfire_paladin",
		NameThai = "Sunfire Paladin Blade",
		DescriptionThai = "Radiant SSR Offense sword granting heavy ATK, CRIT Rate & CRIT DMG.",
		Slot = "Weapon",
		Category = "Offense",
		Rarity = "SSR",
		SetId = "SunfirePaladin",
		IconOffset = Vector2.new(1565, 285),
		IconSize = Vector2.new(139, 166),
		BaseHP = 0, HpPct = 0, BaseATK = 180, AtkPct = 0.15, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0.11, CritDmgAdd = 0.22, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	arm_sunfire_paladin = {
		TemplateId = "arm_sunfire_paladin",
		NameThai = "Sunfire Paladin Plate",
		DescriptionThai = "Radiant SSR Tank armor granting high HP, DEF & Damage Reduction.",
		Slot = "Armor",
		Category = "Tank",
		Rarity = "SSR",
		SetId = "SunfirePaladin",
		IconOffset = Vector2.new(1568, 492),
		IconSize = Vector2.new(140, 163),
		BaseHP = 880, HpPct = 0.15, BaseATK = 0, AtkPct = 0, BaseDEF = 96, DmgReduction = 0.11, CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	rel_sunfire_paladin = {
		TemplateId = "rel_sunfire_paladin",
		NameThai = "Sunfire Signet",
		DescriptionThai = "Radiant SSR Accessory boosting Energy Regen, SPD, Skill DMG & Status Resist.",
		Slot = "Relic",
		Category = "Accessory",
		Rarity = "SSR",
		SetId = "SunfirePaladin",
		IconOffset = Vector2.new(1569, 695),
		IconSize = Vector2.new(141, 152),
		BaseHP = 0, HpPct = 0, BaseATK = 0, AtkPct = 0, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0, CritDmgAdd = 0.16, EnergyGainPct = 0.22, SpdPct = 0.15, SkillDmgPct = 0.18, StatusResist = 0.16,
	},

	-- 4. ShadowMonarch (UR — Prismatic)
	wpn_shadow_monarch = {
		TemplateId = "wpn_shadow_monarch",
		NameThai = "Shadow Monarch Fang",
		DescriptionThai = "UR Offense weapon forged in abyssal shadow. Massive ATK, CRIT Rate & CRIT DMG.",
		Slot = "Weapon",
		Category = "Offense",
		Rarity = "UR",
		SetId = "ShadowMonarch",
		IconOffset = Vector2.new(2022, 285),
		IconSize = Vector2.new(126, 166),
		BaseHP = 0, HpPct = 0, BaseATK = 320, AtkPct = 0.22, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0.16, CritDmgAdd = 0.32, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	arm_shadow_monarch = {
		TemplateId = "arm_shadow_monarch",
		NameThai = "Shadow Monarch Mail",
		DescriptionThai = "UR Tank armor woven from sovereign aura. High HP, DEF & Damage Reduction.",
		Slot = "Armor",
		Category = "Tank",
		Rarity = "UR",
		SetId = "ShadowMonarch",
		IconOffset = Vector2.new(2022, 492),
		IconSize = Vector2.new(128, 160),
		BaseHP = 1550, HpPct = 0.20, BaseATK = 0, AtkPct = 0, BaseDEF = 165, DmgReduction = 0.15, CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	rel_shadow_monarch = {
		TemplateId = "rel_shadow_monarch",
		NameThai = "Shadow Monarch Stone",
		DescriptionThai = "UR Accessory relic maximizing Energy Regen, SPD, Skill DMG & Status Resist.",
		Slot = "Relic",
		Category = "Accessory",
		Rarity = "UR",
		SetId = "ShadowMonarch",
		IconOffset = Vector2.new(2024, 696),
		IconSize = Vector2.new(128, 152),
		BaseHP = 0, HpPct = 0, BaseATK = 0, AtkPct = 0, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0, CritDmgAdd = 0.24, EnergyGainPct = 0.30, SpdPct = 0.20, SkillDmgPct = 0.25, StatusResist = 0.22,
	},

	-- 5. CelestialArchangel (UR — Prismatic)
	wpn_celestial_archangel = {
		TemplateId = "wpn_celestial_archangel",
		NameThai = "Celestial Archangel Spear",
		DescriptionThai = "UR Offense holy spear radiating judgmental ATK, CRIT Rate & CRIT DMG.",
		Slot = "Weapon",
		Category = "Offense",
		Rarity = "UR",
		SetId = "CelestialArchangel",
		IconOffset = Vector2.new(2268, 289),
		IconSize = Vector2.new(105, 158),
		BaseHP = 0, HpPct = 0, BaseATK = 295, AtkPct = 0.18, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0.14, CritDmgAdd = 0.28, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	arm_celestial_archangel = {
		TemplateId = "arm_celestial_archangel",
		NameThai = "Celestial Archangel Aegis",
		DescriptionThai = "UR Tank divine armor providing peak Max HP, DEF & Damage Reduction.",
		Slot = "Armor",
		Category = "Tank",
		Rarity = "UR",
		SetId = "CelestialArchangel",
		IconOffset = Vector2.new(2275, 496),
		IconSize = Vector2.new(94, 156),
		BaseHP = 1850, HpPct = 0.25, BaseATK = 0, AtkPct = 0, BaseDEF = 195, DmgReduction = 0.18, CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
	},
	rel_celestial_archangel = {
		TemplateId = "rel_celestial_archangel",
		NameThai = "Celestial Crown",
		DescriptionThai = "UR Accessory diadem empowering Energy Regen, SPD, Skill DMG & Status Resist.",
		Slot = "Relic",
		Category = "Accessory",
		Rarity = "UR",
		SetId = "CelestialArchangel",
		IconOffset = Vector2.new(2275, 698),
		IconSize = Vector2.new(94, 146),
		BaseHP = 0, HpPct = 0, BaseATK = 0, AtkPct = 0, BaseDEF = 0, DmgReduction = 0, CritRateAdd = 0, CritDmgAdd = 0.20, EnergyGainPct = 0.32, SpdPct = 0.18, SkillDmgPct = 0.24, StatusResist = 0.26,
	},
}

GearConfig.LegacyTemplateMap = {
	wpn_iron_katana = "wpn_vanguard_iron",
	wpn_rune_sabre = "wpn_arcane_mystic",
	wpn_crimson_reaver = "wpn_sunfire_paladin",
	wpn_eclipse_sovereign = "wpn_shadow_monarch",
	arm_night_cloak = "arm_vanguard_iron",
	arm_obsidian_mail = "arm_arcane_mystic",
	arm_astral_plate = "arm_sunfire_paladin",
	arm_immortal_aegis = "arm_celestial_archangel",
	acc_silver_ring = "rel_vanguard_iron",
	acc_amethyst_pendant = "rel_arcane_mystic",
	acc_bloodmoon_earring = "rel_sunfire_paladin",
	acc_crown_of_void = "rel_shadow_monarch",
	rel_lantern_shard = "rel_vanguard_iron",
	rel_grimoire_page = "rel_arcane_mystic",
	rel_hourglass_dusk = "rel_sunfire_paladin",
	rel_heart_of_eclipse = "rel_celestial_archangel",
}

GearConfig.TemplatesByRarity = {
	R = {},
	SR = {},
	SSR = {},
	UR = {},
}

for templateId, tpl in pairs(GearConfig.Templates) do
	table.insert(GearConfig.TemplatesByRarity[tpl.Rarity], templateId)
end

function GearConfig.GetTemplate(templateId: string): GearTemplate?
	return GearConfig.Templates[templateId]
end

function GearConfig.GetScaleMultiplier(level: number): number
	local lv = math.clamp(math.floor(level), 0, GearConfig.MaxGearLevel)
	if lv <= GearConfig.LimitBreakLevel then
		return 1 + lv * 0.12 -- +0 = 1.00x .. +5 = 1.60x
	end
	return 1.60 + (lv - GearConfig.LimitBreakLevel) * 0.20 -- +6..+15 = 1.80x..3.60x
end

function GearConfig.GetGearStats(gear: GearInstance)
	local tpl = GearConfig.Templates[gear.TemplateId]
	if not tpl then
		return {
			HP = 0, HpPct = 0, ATK = 0, AtkPct = 0, DEF = 0, DmgReduction = 0,
			CritRateAdd = 0, CritDmgAdd = 0, EnergyGainPct = 0, SpdPct = 0, SkillDmgPct = 0, StatusResist = 0,
		}
	end
	local mult = GearConfig.GetScaleMultiplier(gear.Level or 0)
	local rateMult = 1 + (mult - 1) * 0.65
	return {
		HP = math.floor((tpl.BaseHP or 0) * mult),
		HpPct = (tpl.HpPct or 0) * mult,
		ATK = math.floor((tpl.BaseATK or 0) * mult),
		AtkPct = (tpl.AtkPct or 0) * mult,
		DEF = math.floor((tpl.BaseDEF or 0) * mult),
		DmgReduction = math.min(0.45, (tpl.DmgReduction or 0) * rateMult),
		CritRateAdd = (tpl.CritRateAdd or 0) * rateMult,
		CritDmgAdd = (tpl.CritDmgAdd or 0) * mult,
		EnergyGainPct = (tpl.EnergyGainPct or 0) * rateMult,
		SpdPct = (tpl.SpdPct or 0) * rateMult,
		SkillDmgPct = (tpl.SkillDmgPct or 0) * mult,
		StatusResist = math.min(0.60, (tpl.StatusResist or 0) * rateMult),
	}
end

function GearConfig.GetGearScore(gear: GearInstance): number
	local s = GearConfig.GetGearStats(gear)
	return math.floor(
		(s.HP or 0) * 0.28
		+ (s.HpPct or 0) * 1200
		+ (s.ATK or 0) * 2.5
		+ (s.AtkPct or 0) * 2400
		+ (s.DEF or 0) * 1.8
		+ (s.DmgReduction or 0) * 2200
		+ (s.CritRateAdd or 0) * 2200
		+ (s.CritDmgAdd or 0) * 900
		+ (s.EnergyGainPct or 0) * 1400
		+ (s.SpdPct or 0) * 1200
		+ (s.SkillDmgPct or 0) * 1600
		+ (s.StatusResist or 0) * 1100
	)
end

function GearConfig.GetEnhanceCostGems(gear: GearInstance): number
	local tpl = GearConfig.Templates[gear.TemplateId]
	if not tpl then
		return 999999
	end
	local info = GearConfig.RarityInfo[tpl.Rarity]
	local lv = math.max(0, math.floor(gear.Level or 0))
	return math.floor(info.BaseGemCost * (1 + lv * 0.42))
end

GearConfig.GetUpgradeCost = GearConfig.GetEnhanceCostGems

function GearConfig.GetEnhanceSuccessRate(gear: GearInstance): number
	local nextLv = math.clamp(math.floor(gear.Level or 0) + 1, 1, GearConfig.MaxGearLevel)
	return GearConfig.EnhanceRates[nextLv] or 12
end

function GearConfig.GetLimitBreakReq(rarity: GearRarity): number
	return GearConfig.LimitBreakDuplicates[rarity] or 3
end

function GearConfig.CountDuplicates(gear: GearInstance, gearInventory: { GearInstance }): number
	local count = 0
	for _, g in ipairs(gearInventory or {}) do
		if g.Uid ~= gear.Uid and g.TemplateId == gear.TemplateId and g.EquippedHeroId == nil then
			count += 1
		end
	end
	return count
end

function GearConfig.GetHeroSetStatus(heroId: string, gearInventory: { GearInstance }?)
	local slotMap: { [GearSlot]: GearInstance } = {}
	local setCounts: { [GearSetId]: number } = {}
	local templates = GearConfig.Templates or {}
	local sets = GearConfig.Sets or {}
	for _, gear in ipairs(gearInventory or {}) do
		if gear and gear.EquippedHeroId == heroId then
			local tpl = templates[gear.TemplateId]
			if tpl then
				slotMap[tpl.Slot] = gear
				setCounts[tpl.SetId] = (setCounts[tpl.SetId] or 0) + 1
			end
		end
	end
	local activeSetId: GearSetId? = nil
	for setId, cnt in pairs(setCounts) do
		if cnt >= 3 then
			activeSetId = setId
			break
		end
	end
	return {
		SlotMap = slotMap,
		SetCounts = setCounts,
		ActiveSetId = activeSetId,
		ActiveSet = activeSetId and sets[activeSetId] or nil,
	}
end

-- Dungeon-Only Gear Drops: Regular Expedition/Campaign/Endless waves NEVER drop gear!
function GearConfig.RollWaveDrop(wave: number, isBoss: boolean, mode: string, rng: Random?): string?
	local isDungeonMode = (mode == "Dungeon" or mode == "ElementalTrial" or mode == "VoidTower" or mode == "ElementalRaid")
	if not isDungeonMode then
		return nil
	end

	local random = rng or Random.new()
	local dropChance = isBoss and 1.0 or (mode == "VoidTower" and 0.80 or 0.65)
	if random:NextNumber() > dropChance then
		return nil
	end

	local roll = random:NextNumber() * 100
	local tierBonus = math.min(35, math.max(0, wave) * 1.15)
	local bossBonus = isBoss and 18 or 0
	local modeBonus = (mode == "VoidTower" or mode == "ElementalRaid") and 14 or 8
	local totalBonus = tierBonus + bossBonus + modeBonus

	local urRate = math.min(24, 3 + totalBonus * 0.30)
	local ssrRate = math.min(38, 14 + totalBonus * 0.42)
	local srRate = math.min(42, 30 + totalBonus * 0.20)

	local chosenRarity: GearRarity = "R"
	if roll <= urRate then
		chosenRarity = "UR"
	elseif roll <= urRate + ssrRate then
		chosenRarity = "SSR"
	elseif roll <= urRate + ssrRate + srRate then
		chosenRarity = "SR"
	end

	local pool = GearConfig.TemplatesByRarity[chosenRarity]
	if #pool == 0 then
		return "wpn_vanguard_iron"
	end
	return pool[random:NextInteger(1, #pool)]
end

return GearConfig
`;

export const TEAM_OPTIMIZER_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/TeamOptimizer.lua
	คำนวณค่าพลังรวม (CP) ของฮีโร่ พร้อมระบบ:
	- อุปกรณ์ 3 ช่อง (Weapon, Armor, Relic) และโบนัสเซ็ท 3 ชิ้น (5 Sets)
	- จัดตัวที่ดีที่สุด (Auto-Equip Best Team)
	- สวมใส่อุปกรณ์ที่ดีที่สุด (Auto-Equip Best Gear)
]]

local HeroConfig = require(script.Parent.HeroConfig)
local GearConfig = require(script.Parent.GearConfig)

export type OwnedHeroData = {
	Id: string,
	Level: number,
	LevelCap: number, -- 20, 50, 80, 100
	Stars: number, -- 1 to 6 Stars
	Copies: number, -- Awakening copies
	TraitId: string?, -- Rerollable Trait
}

export type EffectiveHeroStats = {
	HP: number,
	ATK: number,
	DEF: number,
	SPD: number,
	CritRate: number,
	CritDamage: number,
	UltDmgBonus: number,
	EnergyRegenMult: number,
	DmgReduction: number,
	SkillDmgPct: number,
	StatusResist: number,
	CombatPower: number,
	ActiveSetId: string?,
}

local TeamOptimizer = {}

function TeamOptimizer.GetHeroEquippedGear(heroId: string, gearInventory: { GearConfig.GearInstance }?): { [GearConfig.GearSlot]: GearConfig.GearInstance }
	local equipped: { [GearConfig.GearSlot]: GearConfig.GearInstance } = {}
	for _, gear in ipairs(gearInventory or {}) do
		if gear and gear.EquippedHeroId == heroId then
			local tpl = GearConfig.GetTemplate(gear.TemplateId)
			if tpl then
				equipped[tpl.Slot] = gear
			end
		end
	end
	return equipped
end

function TeamOptimizer.CalculateHeroStats(ownedHero: OwnedHeroData, gearInventory: { GearConfig.GearInstance }?): EffectiveHeroStats
	local def = ownedHero and HeroConfig.GetHero(ownedHero.Id) or nil
	if not def then
		return {
			HP = 100,
			ATK = 10,
			DEF = 5,
			SPD = 50,
			CritRate = 0.05,
			CritDamage = 1.5,
			UltDmgBonus = 0,
			EnergyRegenMult = 1.0,
			DmgReduction = 0,
			SkillDmgPct = 0,
			StatusResist = 0,
			CombatPower = 0,
			ActiveSetId = nil,
		}
	end

	local rInfo = HeroConfig.RarityInfo and HeroConfig.RarityInfo[def.Rarity]
	local growthPerLvl = (rInfo and rInfo.LevelGrowth) or 0.085
	local levelCap = ownedHero.LevelCap or 20
	local maxStars = HeroConfig.MaxStars or 6
	local level = math.clamp(ownedHero.Level or 1, 1, levelCap)
	local stars = math.clamp(ownedHero.Stars or 1, 1, maxStars)
	local breakthroughTier = (levelCap >= 100 and 3) or (levelCap >= 80 and 2) or (levelCap >= 50 and 1) or 0
	local levelMult = 1 + ((level - 1) * growthPerLvl) + (breakthroughTier * 0.16)
	local starMult = 1 + ((stars - 1) * 0.22)
	local totalMult = levelMult * starMult

	local hp = math.floor((def.BaseHP or 100) * totalMult)
	local atk = math.floor((def.BaseATK or 10) * totalMult)
	local defStat = math.floor((def.BaseDEF or 5) * totalMult)
	local spd = math.floor((def.BaseSPD or 50) * (1 + ((stars - 1) * 0.05)))
	local critRate = def.CritRate or 0.05
	local critDamage = def.CritDamage or 1.5
	local ultDmgBonus = 0
	local energyRegenMult = 1.0
	local dmgReduction = 0
	local skillDmgPct = 0
	local statusResist = 0

	local gearHpPct = 0
	local gearAtkPct = 0
	local gearSpdPct = 0

	local inventory = gearInventory or {}
	local equipped = TeamOptimizer.GetHeroEquippedGear(ownedHero.Id, inventory)
	for _, gear in pairs(equipped) do
		local gStats = GearConfig.GetGearStats(gear) :: any
		if gStats then
			hp += (gStats.HP or 0)
			atk += (gStats.ATK or 0)
			defStat += (gStats.DEF or 0)
			spd += (gStats.SPD or 0)
			gearHpPct += (gStats.HpPct or 0)
			gearAtkPct += (gStats.AtkPct or 0)
			gearSpdPct += (gStats.SpdPct or 0)
			critRate += (gStats.CritRateAdd or 0)
			critDamage += (gStats.CritDmgAdd or 0)
			energyRegenMult += (gStats.EnergyGainPct or 0)
			dmgReduction += (gStats.DmgReduction or 0)
			skillDmgPct += (gStats.SkillDmgPct or 0)
			statusResist += (gStats.StatusResist or 0)
		end
	end

	local setStatus = GearConfig.GetHeroSetStatus and GearConfig.GetHeroSetStatus(ownedHero.Id, inventory) or nil
	local activeSet = (setStatus and setStatus.ActiveSet) :: any
	local setDefPct = (activeSet and activeSet.DefPct) or 0
	if activeSet then
		gearHpPct += (activeSet.HpPct or 0)
		gearAtkPct += (activeSet.AtkPct or 0)
		gearSpdPct += (activeSet.SpdPct or 0)
		critRate += (activeSet.CritRateAdd or 0)
		critDamage += (activeSet.CritDmgAdd or 0)
		energyRegenMult += (activeSet.EnergyGainPct or 0)
	end

	-- Kenpachi Unique Passive: +25% Max HP innate tank bonus
	if def.UniquePassive and def.UniquePassive.Id == "unsealed_spiritual_pressure" then
		gearHpPct += 0.25
	end

	hp = math.floor((hp or 0) * (1 + (gearHpPct or 0)))
	atk = math.floor((atk or 0) * (1 + (gearAtkPct or 0)))
	defStat = math.max(1, math.floor((defStat or 0) * (1 + (setDefPct or 0))))
	spd = math.floor((spd or 0) * (1 + (gearSpdPct or 0)))

	local trait = (ownedHero.TraitId and HeroConfig.Traits and HeroConfig.Traits[ownedHero.TraitId]) or nil
	if trait then
		local allPct = trait.AllStatsPct or 0
		hp = math.floor((hp or 0) * (1 + allPct + (trait.HpPct or 0)))
		atk = math.floor((atk or 0) * (1 + allPct + (trait.AtkPct or 0)))
		defStat = math.max(1, math.floor((defStat or 0) * (1 + allPct + (trait.DefPct or 0))))
		spd = math.floor((spd or 0) * (1 + allPct + (trait.SpdPct or 0)))
		critRate += (trait.CritRateAdd or 0)
		critDamage += (trait.CritDmgAdd or 0)
		ultDmgBonus += (trait.UltDmgPct or 0)
		energyRegenMult += (trait.EnergyRegenPct or 0)
	end

	critRate = math.min(0.95, critRate or 0)
	dmgReduction = math.min(0.65, dmgReduction or 0)
	statusResist = math.min(0.75, statusResist or 0)

	local ultMult = def.UltimateMultiplier or 1.0
	local cp = math.floor(
		(hp or 0) * 0.25
		+ (atk or 0) * 2.4
		+ (defStat or 0) * 1.6
		+ (spd or 0) * 1.8
		+ (ultMult + (ultDmgBonus or 0) + (skillDmgPct or 0)) * 120
		+ (critRate or 0) * 400
		+ (critDamage or 0) * 120
		+ (dmgReduction or 0) * 550
		+ (statusResist or 0) * 250
		+ (activeSet and 320 or 0)
	)

	return {
		HP = hp,
		ATK = atk,
		DEF = defStat,
		SPD = spd,
		CritRate = critRate,
		CritDamage = critDamage,
		UltDmgBonus = ultDmgBonus,
		EnergyRegenMult = energyRegenMult,
		DmgReduction = dmgReduction,
		SkillDmgPct = skillDmgPct,
		StatusResist = statusResist,
		CombatPower = cp,
		ActiveSetId = setStatus and setStatus.ActiveSetId or nil,
	}
end

function TeamOptimizer.AutoEquipBestGearForHero(
	heroId: string,
	gearInventory: { GearConfig.GearInstance },
	allowSwapFromOthers: boolean
): number
	local changedCount = 0
	local usable: { GearConfig.GearInstance } = {}
	for _, gear in ipairs(gearInventory or {}) do
		if gear and (gear.EquippedHeroId == nil or gear.EquippedHeroId == heroId or allowSwapFromOthers) then
			table.insert(usable, gear)
		end
	end

	local bestSetLoadout: { [GearConfig.GearSlot]: GearConfig.GearInstance }? = nil
	local bestSetScore = -1
	for setId, _ in pairs(GearConfig.Sets or {}) do
		local loadout: { [GearConfig.GearSlot]: GearConfig.GearInstance } = {}
		local complete = true
		local scoreSum = 950
		for _, slot in ipairs(GearConfig.Slots or {}) do
			local bestPiece: GearConfig.GearInstance? = nil
			local pieceScore = -1
			for _, g in ipairs(usable) do
				local tpl = GearConfig.GetTemplate(g.TemplateId)
				if tpl and tpl.Slot == slot and tpl.SetId == setId then
					local sc = GearConfig.GetGearScore(g) or 0
					if sc > pieceScore then
						pieceScore = sc
						bestPiece = g
					end
				end
			end
			if bestPiece then
				loadout[slot] = bestPiece
				scoreSum += (pieceScore or 0)
			else
				complete = false
				break
			end
		end
		if complete and scoreSum > bestSetScore then
			bestSetScore = scoreSum
			bestSetLoadout = loadout
		end
	end

	local bestIndividual: { [GearConfig.GearSlot]: GearConfig.GearInstance } = {}
	local individualScore = 0
	for _, slot in ipairs(GearConfig.Slots or {}) do
		local bestPiece: GearConfig.GearInstance? = nil
		local pieceScore = -1
		for _, g in ipairs(usable) do
			local tpl = GearConfig.GetTemplate(g.TemplateId)
			if tpl and tpl.Slot == slot then
				local sc = GearConfig.GetGearScore(g) or 0
				if sc > pieceScore then
					pieceScore = sc
					bestPiece = g
				end
			end
		end
		if bestPiece then
			bestIndividual[slot] = bestPiece
			individualScore += (pieceScore or 0)
		end
	end

	local chosenBySlot = (bestSetLoadout and bestSetScore >= individualScore) and bestSetLoadout or bestIndividual

	for _, slot in ipairs(GearConfig.Slots or {}) do
		local bestGear = chosenBySlot[slot]
		local currentEquipped: GearConfig.GearInstance? = nil
		for _, g in ipairs(gearInventory or {}) do
			local tpl = GearConfig.GetTemplate(g.TemplateId)
			if g.EquippedHeroId == heroId and tpl and tpl.Slot == slot then
				currentEquipped = g
				break
			end
		end
		if bestGear and bestGear ~= currentEquipped then
			if currentEquipped then
				currentEquipped.EquippedHeroId = nil
			end
			bestGear.EquippedHeroId = heroId
			changedCount += 1
		end
	end

	return changedCount
end

function TeamOptimizer.AutoEquipBestTeam(
	ownedHeroes: { [string]: OwnedHeroData },
	gearInventory: { GearConfig.GearInstance }
): ({ string }, number)
	local heroes = ownedHeroes or {}
	local inventory = gearInventory or {}
	local ranked: { { Id: string, BaseCP: number } } = {}

	for heroId, data in pairs(heroes) do
		local baseStats = TeamOptimizer.CalculateHeroStats(data, {})
		table.insert(ranked, {
			Id = heroId,
			BaseCP = baseStats.CombatPower or 0,
		})
	end

	table.sort(ranked, function(a, b)
		if a.BaseCP == b.BaseCP then
			return a.Id < b.Id
		end
		return a.BaseCP > b.BaseCP
	end)

	local bestSquad: { string } = {}
	for i = 1, math.min(4, #ranked) do
		table.insert(bestSquad, ranked[i].Id)
	end

	for _, gear in ipairs(inventory) do
		if gear then
			gear.EquippedHeroId = nil
		end
	end

	for _, heroId in ipairs(bestSquad) do
		TeamOptimizer.AutoEquipBestGearForHero(heroId, inventory, false)
	end

	local totalTeamCP = 0
	for _, heroId in ipairs(bestSquad) do
		local heroData = heroes[heroId]
		if heroData then
			totalTeamCP += (TeamOptimizer.CalculateHeroStats(heroData, inventory).CombatPower or 0)
		end
	end

	return bestSquad, totalTeamCP
end

return TeamOptimizer
`;

export const BOSS_CONFIG_LUA = `--!strict
--[[
	ReplicatedStorage/Modules/BossConfig.lua
	ฐานข้อมูลบอสเรดธาตุทั้ง 5 (1x5 Boss Sprite Sheets) พร้อมสูตรสเกลพลังและดรอปรางวัลตาม Wave W
	- สัดส่วนภาพชีตบอสแต่ละธาตุ: 1 แถว x 5 คอลัมน์แนวนอน (3061x1312)
	  Col 0: IDLE (ท่ายืนเตรียมสู้)
	  Col 1: WINDUP (ชาร์จพลัง / ร่ายวงเวท)
	  Col 2: STRIKE (ปล่อยสกิล / ท่าไม้ตาย)
	  Col 3: FOLLOW_THROUGH (จังหวะสะท้อนหลังโจมตี)
	  Col 4: DASH (พุ่งทะยานโจมตี)
	- หันซ้ายเข้าหาฝั่งผู้เล่นด้วย ImageRectSize.X เป็นค่าลบ (-CellW)
]]

export type ElementType = "Fire" | "Water" | "Wind" | "Light" | "Dark"

export type BossSkillDef = {
	NameThai: string,
	DescThai: string,
	StatusTagThai: string?,
}

export type ElementalBossDef = {
	Element: ElementType,
	BossNameThai: string,
	BossTitleThai: string,
	RaidNameThai: string,
	SheetAssetId: string,
	SheetWidth: number,
	SheetHeight: number,
	ScaleMultiplier: number,
	CounterElement: ElementType,
	AttackType: "Melee" | "Ranged",
	ProjectileStyle: "None" | "EnergyOrb" | "SlashWave",
	AccentColor: Color3,
	BaseHP: number,
	BaseATK: number,
	BaseDEF: number,
	BaseSPD: number,
	Skill1: BossSkillDef,
	Skill2: BossSkillDef,
	Skill3: BossSkillDef,
}

local BossConfig = {}

BossConfig.WaveTiers = { 1, 5, 10, 20, 50 }
BossConfig.ElementOrder = { "Fire", "Water", "Wind", "Light", "Dark" }
BossConfig.Columns = {
	IDLE = 0,
	WINDUP = 1,
	STRIKE = 2,
	FOLLOW_THROUGH = 3,
	DASH = 4,
}

-- เปลี่ยนรหัส rbxassetid:// ของชีตบอส 1x5 ทั้ง 5 ธาตุได้ที่ตารางนี้จุดเดียว
BossConfig.BossSheets = {
	Fire = "rbxassetid://BOSS_FIRE_ID",
	Water = "rbxassetid://BOSS_WATER_ID",
	Wind = "rbxassetid://BOSS_WIND_ID",
	Light = "rbxassetid://BOSS_LIGHT_ID",
	Dark = "rbxassetid://BOSS_DARK_ID",
}

BossConfig.Bosses = {
	Fire = {
		Element = "Fire",
		BossNameThai = "จักรพรรดิมังกรเพลิง",
		BossTitleThai = "ราชันย์แห่งเปลวเพลิงอเวจี",
		RaidNameThai = "วิหารมังกรเพลิง",
		SheetAssetId = BossConfig.BossSheets.Fire,
		SheetWidth = 3061,
		SheetHeight = 1312,
		ScaleMultiplier = 2.45,
		CounterElement = "Water",
		AttackType = "Melee",
		ProjectileStyle = "None",
		AccentColor = Color3.fromRGB(249, 115, 22),
		BaseHP = 3400,
		BaseATK = 148,
		BaseDEF = 58,
		BaseSPD = 92,
		Skill1 = {
			NameThai = "ดาบคู่เพลิงอเวจี",
			DescThai = "พุ่งฟันดาบคู่ลาวาใส่เป้าหมายเดี่ยวอย่างรุนแรง",
		},
		Skill2 = {
			NameThai = "พายุอุกกาบาตเผาผลาญ",
			DescThai = "เรียกอุกกาบาตเพลิง 3 ลูกถล่มทีมและติดสถานะเผาไหม้ (Burn) 3 วินาที",
			StatusTagThai = "เผาไหม้ 3 วิ",
		},
		Skill3 = {
			NameThai = "มังกรเพลิงกัมปนาท",
			DescThai = "ปลดปล่อยคลื่นหัวมังกรเพลิงเผาผลาญทั้งสนามรบ!",
			StatusTagThai = "เผาไหม้รุนแรง",
		},
	},
	Water = {
		Element = "Water",
		BossNameThai = "ราชันย์สมุทรเลเวียธาน",
		BossTitleThai = "เจ้าแห่งเกลียวคลื่นอเวจี",
		RaidNameThai = "หุบเหวมหาสมุทร",
		SheetAssetId = BossConfig.BossSheets.Water,
		SheetWidth = 3061,
		SheetHeight = 1312,
		ScaleMultiplier = 2.45,
		CounterElement = "Wind",
		AttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		AccentColor = Color3.fromRGB(56, 189, 248),
		BaseHP = 3650,
		BaseATK = 140,
		BaseDEF = 66,
		BaseSPD = 88,
		Skill1 = {
			NameThai = "หอกตรีศูลวารี",
			DescThai = "ซัดคลื่นน้ำแรงดันสูงจากตรีศูลใส่เป้าหมายแนวหน้า",
		},
		Skill2 = {
			NameThai = "คุกวังวนน้ำลึก",
			DescThai = "สร้างน้ำวนดูดกลืนแนวหน้าและลดความเร็วการโจมตี 25% นาน 3.5 วินาที",
			StatusTagThai = "ช้าลง -25%",
		},
		Skill3 = {
			NameThai = "มหาสึนามิกลืนพิภพ",
			DescThai = "เรียคคลื่นยักษ์สึนามิถล่มทั้งสนามพร้อมกระแทกและหน่วงความเร็ว!",
			StatusTagThai = "ช้าลง 25%",
		},
	},
	Wind = {
		Element = "Wind",
		BossNameThai = "ราชันย์ครุฑวายุ",
		BossTitleThai = "พญาครุฑแห่งพายุเขียวมรกต",
		RaidNameThai = "ยอดเขาวายุคลั่ง",
		SheetAssetId = BossConfig.BossSheets.Wind,
		SheetWidth = 3061,
		SheetHeight = 1312,
		ScaleMultiplier = 2.45,
		CounterElement = "Fire",
		AttackType = "Melee",
		ProjectileStyle = "None",
		AccentColor = Color3.fromRGB(16, 185, 129),
		BaseHP = 3150,
		BaseATK = 152,
		BaseDEF = 52,
		BaseSPD = 108,
		Skill1 = {
			NameThai = "เคียวคู่ตัดสายลม",
			DescThai = "โฉบพุ่งฟันเคียวคู่มรกตความเร็วสูงใส่เป้าหมายเดี่ยว",
		},
		Skill2 = {
			NameThai = "กรงเล็บพายุหมุน",
			DescThai = "ปล่อยพายุทอร์นาโดมรกตคู่ใส่แนวหลังทำให้ตาบอด (ลดแม่นยำ -25%) นาน 3 วินาที",
			StatusTagThai = "ตาบอด -25%",
		},
		Skill3 = {
			NameThai = "มหาพายุเฮอริเคนครุฑ",
			DescThai = "เรียกพายุทอร์นาโดยักษ์คู่และคมดาบลมกวาดล้างทั้งสนาม!",
			StatusTagThai = "ตาบอด 3 วิ",
		},
	},
	Light = {
		Element = "Light",
		BossNameThai = "อัครเทวทูตแห่งแสง",
		BossTitleThai = "ผู้พิพากษาแห่งสรวงสวรรค์",
		RaidNameThai = "วิหารแสงพิพากษา",
		SheetAssetId = BossConfig.BossSheets.Light,
		SheetWidth = 3061,
		SheetHeight = 1312,
		ScaleMultiplier = 2.45,
		CounterElement = "Dark",
		AttackType = "Ranged",
		ProjectileStyle = "EnergyOrb",
		AccentColor = Color3.fromRGB(250, 204, 21),
		BaseHP = 3550,
		BaseATK = 146,
		BaseDEF = 68,
		BaseSPD = 94,
		Skill1 = {
			NameThai = "ดาบแสงพิพากษา",
			DescThai = "ฟาดคลื่นลำแสงสีทองจากดาบศักดิ์สิทธิ์ใส่เป้าหมายเดี่ยว",
		},
		Skill2 = {
			NameThai = "วงแหวนผนึกศักดิ์สิทธิ์",
			DescThai = "ใบ้ฮีโร่ที่ ATK สูงสุด 2.5 วินาที และสร้างโล่แสง 15% MaxHP ให้บอส",
			StatusTagThai = "ใบ้ 2.5 วิ + โล่ 15%",
		},
		Skill3 = {
			NameThai = "ลำแสงพิพากษาจากฟากฟ้า",
			DescThai = "ปลดปล่อยเสาลำแสงสีทองผ่าฟากฟ้ากวาดล้างทั้งสนามรบ!",
			StatusTagThai = "ใบ้ + โล่แสง",
		},
	},
	Dark = {
		Element = "Dark",
		BossNameThai = "จักรพรรดิปีศาจสุริยคราส",
		BossTitleThai = "จอมอสูรผู้กลืนกินดวงตะวัน",
		RaidNameThai = "บัลลังก์สุริยคราส",
		SheetAssetId = BossConfig.BossSheets.Dark,
		SheetWidth = 3061,
		SheetHeight = 1312,
		ScaleMultiplier = 2.45,
		CounterElement = "Light",
		AttackType = "Melee",
		ProjectileStyle = "None",
		AccentColor = Color3.fromRGB(168, 85, 247),
		BaseHP = 3750,
		BaseATK = 158,
		BaseDEF = 62,
		BaseSPD = 96,
		Skill1 = {
			NameThai = "คมเคียวสุริยคราส",
			DescThai = "ฟาดคลื่นความมืดรูปกากบาทใส่เป้าหมายแนวหน้า",
		},
		Skill2 = {
			NameThai = "คำสาปสุริยคราส",
			DescThai = "ปล่อยหมอกมืดลดเกราะ 30% และลดการฟื้นฟู 50% นาน 4 วินาที",
			StatusTagThai = "เกราะแตก -30% + ตัดฮีล -50%",
		},
		Skill3 = {
			NameThai = "หลุมดำสุริยคราสกลืนมิติ",
			DescThai = "เปิดหลุมดำยักษ์ใจกลางสนามพร้อมหนามเงาปะทุทั่วทั้งสนาม!",
			StatusTagThai = "เกราะแตก + ตัดฮีล",
		},
	},
}

-- สูตรสเกลพลังบอสตาม Wave W (ตรงกัน 100% ระหว่าง Web Preview และ Roblox Luau)
function BossConfig.GetScaledStats(element: ElementType, wave: number)
	local b = BossConfig.Bosses[element] or BossConfig.Bosses.Fire
	local w = math.max(1, math.floor(wave))
	local enrageTier = math.floor(w / 5)
	return {
		Wave = w,
		EnrageTier = enrageTier,
		HP = math.floor(b.BaseHP * (1 + (w - 1) * 0.45) * (1.08 ^ (w - 1))),
		ATK = math.floor(b.BaseATK * (1 + (w - 1) * 0.25)),
		DEF = math.floor(b.BaseDEF * (1 + (w - 1) * 0.20)),
		SPD = math.floor(b.BaseSPD * (1 + enrageTier * 0.10)),
	}
end

-- สูตรรางวัลสเกลตาม Wave W
function BossConfig.GetWaveLoot(element: ElementType, wave: number)
	local w = math.max(1, math.floor(wave))
	return {
		Element = element,
		Wave = w,
		Stones = math.floor(3 + w * 1.8),
		Gems = math.floor(40 + w * 15),
		Gold = math.floor(500 + w * 250),
		TraitTokens = 1 + math.floor(w / 3),
		StarFragments = 2 + math.floor(w / 2),
		RelicDropChance = math.min(0.85, 0.15 + w * 0.03),
	}
end

-- ตัดเฟรมจาก 1x5 Boss Sprite Sheet พร้อมกลับด้านหันซ้ายเมื่อ facing == "left"
function BossConfig.ApplyBossFrame(imageLabel: ImageLabel, element: ElementType, col: number, facing: ("left" | "right")?)
	local b = BossConfig.Bosses[element] or BossConfig.Bosses.Fire
	local clampedCol = math.clamp(math.floor(col), 0, 4)
	local cellW = b.SheetWidth / 5
	local cellH = b.SheetHeight
	local offsetX = clampedCol * cellW

	imageLabel.Image = BossConfig.BossSheets[element] or b.SheetAssetId
	imageLabel.ResampleMode = Enum.ResamplerMode.Default
	imageLabel.ScaleType = Enum.ScaleType.Fit

	if facing == "left" then
		imageLabel.ImageRectOffset = Vector2.new(offsetX + cellW, 0)
		imageLabel.ImageRectSize = Vector2.new(-cellW, cellH)
	else
		imageLabel.ImageRectOffset = Vector2.new(offsetX, 0)
		imageLabel.ImageRectSize = Vector2.new(cellW, cellH)
	end
end

-- ตัวควบคุมแอนิเมชัน 1x5 สำหรับบอสเรดธาตุ (สเกลยักษ์ 2.45x ยึดพื้นด้านขวา)
function BossConfig.CreateBossAnimator(imageLabel: ImageLabel, element: ElementType, facing: ("left" | "right")?)
	local resolvedFacing: "left" | "right" = facing or "left"
	local baseSize = imageLabel.Size
	local baseYOffset = imageLabel.Position.Y.Offset

	local anim = {
		ImageLabel = imageLabel,
		Element = element,
		Facing = resolvedFacing,
		State = "IDLE",
		Elapsed = 0,
		BusyElapsed = 0,
		Playing = true,
	}

	local function stateToCol(state: string): number
		if state == "WINDUP" then return 1
		elseif state == "STRIKE" then return 2
		elseif state == "FOLLOW_THROUGH" then return 3
		elseif state == "DASH_IN" then return 4
		end
		return 0
	end

	function anim:SetState(state: string)
		self.State = state
		self.Elapsed = 0
		if state == "IDLE" or state == "VICTORY" then
			self.BusyElapsed = 0
		end
		self.ImageLabel.Size = baseSize
		self.ImageLabel.Rotation = (state == "WINDUP") and 3 or ((state == "DASH_IN") and -4 or 0)
		BossConfig.ApplyBossFrame(self.ImageLabel, self.Element, stateToCol(state), self.Facing)
	end

	function anim:Update(dt: number)
		if not self.Playing or not self.ImageLabel.Parent then return end
		self.Elapsed += dt
		if self.State == "IDLE" then
			self.BusyElapsed = 0
			-- หายใจช้าอย่างน่าเกรงขามสำหรับบอสขนาดยักษ์ 2.45x
			local breath = math.sin(self.Elapsed * 2.2)
			self.ImageLabel.Position = UDim2.new(
				self.ImageLabel.Position.X.Scale,
				self.ImageLabel.Position.X.Offset,
				self.ImageLabel.Position.Y.Scale,
				baseYOffset + math.floor(breath * 4)
			)
		else
			self.BusyElapsed += dt
		end
	end

	function anim:Stop()
		self.Playing = false
	end

	BossConfig.ApplyBossFrame(imageLabel, element, 0, resolvedFacing)
	return anim
end

return BossConfig
`;

