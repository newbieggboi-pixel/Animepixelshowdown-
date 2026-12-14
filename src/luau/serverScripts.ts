// Complete, production-ready Roblox Luau Server Scripts for ServerScriptService

export const DATA_MANAGER_SERVER_LUA = `--!strict
--[[
	ServerScriptService/DataManager.server.lua
	ระบบจัดเก็บข้อมูลผู้เล่นด้วย DataStoreService (มี pcall, Retry, Auto-Save และ BindToClose)
	พร้อมสร้างโฟลเดอร์ Remotes (RemoteEvent / RemoteFunction) ใน ReplicatedStorage อัตโนมัติ
]]

local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local HeroConfig = require(Modules:WaitForChild("HeroConfig"))
local GearConfig = require(Modules:WaitForChild("GearConfig"))
local TeamOptimizer = require(Modules:WaitForChild("TeamOptimizer"))

local DATASTORE_NAME = "AnimePixelMoonLegends_v5"
local AUTO_SAVE_INTERVAL = 90
local MAX_RETRIES = 3

local playerStore = DataStoreService:GetDataStore(DATASTORE_NAME)

-- ==================== สร้าง Remotes อัตโนมัติ ====================
local function ensureRemotes(): Folder
	local remotes = ReplicatedStorage:FindFirstChild("Remotes") :: Folder?
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end

	local function ensureRemote(className: "RemoteEvent" | "RemoteFunction", name: string)
		if not remotes:FindFirstChild(name) then
			local inst = Instance.new(className)
			inst.Name = name
			inst.Parent = remotes
		end
	end

	ensureRemote("RemoteEvent", "BattleEvent")
	ensureRemote("RemoteEvent", "SyncProfile")
	ensureRemote("RemoteEvent", "BattleCommand")
	ensureRemote("RemoteEvent", "NotifyClient")

	ensureRemote("RemoteFunction", "RequestInitialData")
	ensureRemote("RemoteFunction", "SummonHero")
	ensureRemote("RemoteFunction", "ManageHeroOrGear")

	return remotes
end

local Remotes = ensureRemotes()
local SyncProfileEvent = Remotes:WaitForChild("SyncProfile") :: RemoteEvent
local NotifyClientEvent = Remotes:WaitForChild("NotifyClient") :: RemoteEvent
local RequestInitialDataFn = Remotes:WaitForChild("RequestInitialData") :: RemoteFunction

export type PlayerProfile = {
	Gems: number,
	Gold: number,
	Level: number,
	Exp: number,
	PityCount: number, -- การันตี SSR ครบ 50 ครั้ง
	URPityCount: number, -- การันตี UR ครบ 150 ครั้ง
	TotalPulls: number,
	HighestWave: number,
	CampaignStage: number,
	LastActiveTime: number, -- Unix timestamp for Offline AFK rewards
	TraitTokens: number, -- หินสุ่มนิสัย
	SoulShards: number, -- เศษวิญญาณ
	StarFragments: number, -- เศษดาว
	ElementalStones: { [HeroConfig.ElementType]: number }, -- หินธาตุ 5 ธาตุ
	OwnedHeroes: { [string]: TeamOptimizer.OwnedHeroData },
	GearInventory: { GearConfig.GearInstance },
	EquippedSquad: { string },
	Settings: {
		Speed: number,
		AutoBattle: boolean,
		AutoSalvageRSR: boolean, -- ย่อยตัวซ้ำ R/SR อัตโนมัติ
	},
}

local function createDefaultProfile(): PlayerProfile
	local starterGear: { GearConfig.GearInstance } = {
		{
			Uid = HttpService:GenerateGUID(false),
			TemplateId = "wpn_vanguard_iron",
			Level = 0,
			LimitBroken = false,
			EquippedHeroId = "Tanjiri",
		},
		{
			Uid = HttpService:GenerateGUID(false),
			TemplateId = "arm_vanguard_iron",
			Level = 0,
			LimitBroken = false,
			EquippedHeroId = "Tanjiri",
		},
		{
			Uid = HttpService:GenerateGUID(false),
			TemplateId = "rel_vanguard_iron",
			Level = 0,
			LimitBroken = false,
			EquippedHeroId = "Tanjiri",
		},
		{
			Uid = HttpService:GenerateGUID(false),
			TemplateId = "wpn_arcane_mystic",
			Level = 0,
			LimitBroken = false,
			EquippedHeroId = "Cido",
		},
		{
			Uid = HttpService:GenerateGUID(false),
			TemplateId = "arm_arcane_mystic",
			Level = 0,
			LimitBroken = false,
			EquippedHeroId = "Goni",
		},
	}

	return {
		Gems = 900, -- เพชรเริ่มต้น 900 เพชร (พอสุ่ม 10x ได้ 1 รอบ)
		Gold = 1500,
		Level = 1,
		Exp = 0,
		PityCount = 0,
		URPityCount = 0,
		TotalPulls = 0,
		HighestWave = 1,
		CampaignStage = 1,
		LastActiveTime = os.time(),
		TraitTokens = 5,
		SoulShards = 20,
		StarFragments = 20,
		ElementalStones = {
			Fire = 4,
			Water = 4,
			Wind = 4,
			Light = 4,
			Dark = 4,
		},
		-- ทีมเริ่มต้นระดับ R/SR ล้วน เริ่มที่ Lv.1 ทุกตัว (ไม่แจก SSR/UR ตั้งแต่เริ่มเกม)
		OwnedHeroes = {
			Tanjiri = { Id = "Tanjiri", Level = 1, LevelCap = 20, Stars = 1, Copies = 0, TraitId = "tough" },
			Ayanokoju = { Id = "Ayanokoju", Level = 1, LevelCap = 20, Stars = 1, Copies = 0, TraitId = "swift" },
			Goni = { Id = "Goni", Level = 1, LevelCap = 20, Stars = 1, Copies = 0, TraitId = "strong" },
			Cido = { Id = "Cido", Level = 1, LevelCap = 20, Stars = 1, Copies = 0, TraitId = "precise" },
		},
		GearInventory = starterGear,
		EquippedSquad = {
			"Tanjiri",
			"Ayanokoju",
			"Goni",
			"Cido",
		},
		Settings = {
			Speed = 1,
			AutoBattle = true,
			AutoSalvageRSR = true,
		},
	}
end

local function normalizeLevelCap(cap: any): number
	local n = tonumber(cap) or 20
	if n >= 100 then
		return 100
	elseif n >= 80 then
		return 80
	elseif n >= 50 then
		return 50
	end
	return 20
end

local function reconcileProfile(loaded: any): PlayerProfile
	local defaults = createDefaultProfile()
	if type(loaded) ~= "table" then
		return defaults
	end

	defaults.Gems = tonumber(loaded.Gems) or defaults.Gems
	defaults.Gold = tonumber(loaded.Gold) or defaults.Gold
	defaults.Level = math.max(1, tonumber(loaded.Level) or defaults.Level)
	defaults.Exp = math.max(0, tonumber(loaded.Exp) or defaults.Exp)
	defaults.PityCount = math.max(0, tonumber(loaded.PityCount) or 0)
	defaults.URPityCount = math.max(0, tonumber(loaded.URPityCount) or 0)
	defaults.TotalPulls = math.max(0, tonumber(loaded.TotalPulls) or 0)
	defaults.HighestWave = math.max(1, tonumber(loaded.HighestWave) or 1)
	defaults.CampaignStage = math.max(1, tonumber(loaded.CampaignStage) or 1)
	defaults.LastActiveTime = tonumber(loaded.LastActiveTime) or os.time()
	defaults.TraitTokens = math.max(0, tonumber(loaded.TraitTokens) or defaults.TraitTokens)
	defaults.SoulShards = math.max(0, tonumber(loaded.SoulShards) or defaults.SoulShards)
	defaults.StarFragments = math.max(0, tonumber(loaded.StarFragments) or defaults.StarFragments)

	if type(loaded.ElementalStones) == "table" then
		for _, elem in ipairs({ "Fire", "Water", "Wind", "Light", "Dark" }) do
			defaults.ElementalStones[elem] = math.max(0, tonumber(loaded.ElementalStones[elem]) or 0)
		end
	end

	if type(loaded.OwnedHeroes) == "table" and next(loaded.OwnedHeroes) ~= nil then
		local validHeroes: { [string]: TeamOptimizer.OwnedHeroData } = {}
		for heroId, hData in pairs(loaded.OwnedHeroes) do
			if type(heroId) == "string" and type(hData) == "table" then
				local resolvedId = HeroConfig.ResolveHeroId(heroId)
				if HeroConfig.GetHero(resolvedId) then
					local cap = normalizeLevelCap(hData.LevelCap)
					local validTrait = (type(hData.TraitId) == "string" and HeroConfig.Traits[hData.TraitId]) and hData.TraitId or "strong"
					local lv = math.clamp(tonumber(hData.Level) or 1, 1, cap)
					local stars = math.clamp(tonumber(hData.Stars) or 1, 1, HeroConfig.MaxStars)
					local copies = math.max(0, tonumber(hData.Copies) or 0)
					local existing = validHeroes[resolvedId]
					if existing then
						existing.Level = math.max(existing.Level, lv)
						existing.LevelCap = math.max(existing.LevelCap, cap)
						existing.Stars = math.max(existing.Stars, stars)
						existing.Copies += copies + 1
					else
						validHeroes[resolvedId] = {
							Id = resolvedId,
							Level = lv,
							LevelCap = cap,
							Stars = stars,
							Copies = copies,
							TraitId = validTrait,
						}
					end
				end
			end
		end
		if next(validHeroes) ~= nil then
			defaults.OwnedHeroes = validHeroes
		end
	end

	if type(loaded.GearInventory) == "table" then
		local validGear: { GearConfig.GearInstance } = {}
		local usedSlotsByHero: { [string]: { [string]: boolean } } = {}
		for _, g in ipairs(loaded.GearInventory) do
			if type(g) == "table" and type(g.TemplateId) == "string" then
				local mappedId = GearConfig.LegacyTemplateMap[g.TemplateId] or g.TemplateId
				local tpl = GearConfig.GetTemplate(mappedId)
				if tpl then
					local lv = math.clamp(math.floor(tonumber(g.Level) or 0), 0, GearConfig.MaxGearLevel)
					local limitBroken = (g.LimitBroken == true) or (lv > GearConfig.LimitBreakLevel)
					local resolvedHeroId = (type(g.EquippedHeroId) == "string") and HeroConfig.ResolveHeroId(g.EquippedHeroId) or nil
					local equippedHeroId: string? = (resolvedHeroId and defaults.OwnedHeroes[resolvedHeroId]) and resolvedHeroId or nil
					if equippedHeroId then
						local heroSlots = usedSlotsByHero[equippedHeroId]
						if not heroSlots then
							heroSlots = {}
							usedSlotsByHero[equippedHeroId] = heroSlots
						end
						if heroSlots[tpl.Slot] then
							equippedHeroId = nil
						else
							heroSlots[tpl.Slot] = true
						end
					end
					table.insert(validGear, {
						Uid = type(g.Uid) == "string" and g.Uid or HttpService:GenerateGUID(false),
						TemplateId = mappedId,
						Level = lv,
						LimitBroken = limitBroken,
						EquippedHeroId = equippedHeroId,
					})
				end
			end
		end
		defaults.GearInventory = validGear
	end

	if type(loaded.EquippedSquad) == "table" then
		local validSquad: { string } = {}
		local seen: { [string]: boolean } = {}
		for _, heroId in ipairs(loaded.EquippedSquad) do
			if type(heroId) == "string" and #validSquad < 4 then
				local resolvedId = HeroConfig.ResolveHeroId(heroId)
				if defaults.OwnedHeroes[resolvedId] and not seen[resolvedId] then
					seen[resolvedId] = true
					table.insert(validSquad, resolvedId)
				end
			end
		end
		if #validSquad > 0 then
			defaults.EquippedSquad = validSquad
		end
	end

	if type(loaded.Settings) == "table" then
		local spd = tonumber(loaded.Settings.Speed) or 1
		defaults.Settings.Speed = (spd == 2 or spd == 3) and spd or 1
		defaults.Settings.AutoBattle = loaded.Settings.AutoBattle ~= false
		defaults.Settings.AutoSalvageRSR = loaded.Settings.AutoSalvageRSR ~= false
	end

	return defaults
end

local Profiles: { [number]: PlayerProfile } = {}
local LoadedFlags: { [number]: boolean } = {}

local function getStoreKey(userId: number): string
	return "Player_" .. tostring(userId)
end

local function loadPlayerProfile(player: Player): PlayerProfile
	local key = getStoreKey(player.UserId)
	local loadedData: any = nil

	for attempt = 1, MAX_RETRIES do
		local ok, result = pcall(function()
			return playerStore:GetAsync(key)
		end)
		if ok then
			loadedData = result
			break
		else
			warn(string.format("[DataManager] โหลดข้อมูลไม่สำเร็จ (ครั้งที่ %d) สำหรับ %s: %s", attempt, player.Name, tostring(result)))
			task.wait(attempt * 0.5)
		end
	end

	local profile = reconcileProfile(loadedData)
	Profiles[player.UserId] = profile
	LoadedFlags[player.UserId] = true
	return profile
end

local function savePlayerProfile(player: Player): boolean
	if not LoadedFlags[player.UserId] then
		return false
	end
	local profile = Profiles[player.UserId]
	if not profile then
		return false
	end

	profile.LastActiveTime = os.time()
	local key = getStoreKey(player.UserId)
	for attempt = 1, MAX_RETRIES do
		local ok, err = pcall(function()
			playerStore:SetAsync(key, profile)
		end)
		if ok then
			return true
		else
			warn(string.format("[DataManager] บันทึกข้อมูลไม่สำเร็จ (ครั้งที่ %d) สำหรับ %s: %s", attempt, player.Name, tostring(err)))
			task.wait(attempt * 0.5)
		end
	end
	return false
end

local function syncToClient(player: Player)
	local profile = Profiles[player.UserId]
	if profile then
		SyncProfileEvent:FireClient(player, profile)
	end
end

local function getExpNeeded(level: number): number
	return math.floor(100 * (level ^ 1.35))
end

local function addExpAndCheckLevelUp(profile: PlayerProfile, amount: number): boolean
	profile.Exp += amount
	local leveledUp = false
	while profile.Exp >= getExpNeeded(profile.Level) do
		profile.Exp -= getExpNeeded(profile.Level)
		profile.Level += 1
		profile.Gems += 50
		for _, heroData in pairs(profile.OwnedHeroes) do
			-- เคารพเพดานปลดลิมิตเลเวลของฮีโร่แต่ละตัว (20 / 50 / 80 / 100)
			heroData.Level = math.min(heroData.LevelCap or 20, math.max(heroData.Level, profile.Level))
		end
		leveledUp = true
	end
	return leveledUp
end

local ServerDataAPI = {}

function ServerDataAPI.GetProfile(player: Player): PlayerProfile?
	return Profiles[player.UserId]
end

function ServerDataAPI.WaitForProfile(player: Player): PlayerProfile?
	local elapsed = 0
	while not LoadedFlags[player.UserId] and player.Parent == Players and elapsed < 15 do
		task.wait(0.1)
		elapsed += 0.1
	end
	return Profiles[player.UserId]
end

function ServerDataAPI.Sync(player: Player)
	syncToClient(player)
end

function ServerDataAPI.AddRewards(player: Player, gold: number, gems: number, exp: number): boolean
	local profile = Profiles[player.UserId]
	if not profile then
		return false
	end
	profile.Gold += math.max(0, math.floor(gold))
	profile.Gems += math.max(0, math.floor(gems))
	local leveledUp = addExpAndCheckLevelUp(profile, math.max(0, math.floor(exp)))
	syncToClient(player)
	return leveledUp
end

function ServerDataAPI.AddProgressionDrops(player: Player, element: HeroConfig.ElementType?, stonesAmount: number, traitTokensAmount: number)
	local profile = Profiles[player.UserId]
	if not profile then
		return
	end
	if element and stonesAmount > 0 then
		profile.ElementalStones[element] = (profile.ElementalStones[element] or 0) + math.floor(stonesAmount)
	end
	if traitTokensAmount > 0 then
		profile.TraitTokens += math.floor(traitTokensAmount)
	end
	syncToClient(player)
end

function ServerDataAPI.AddGearDrop(player: Player, templateId: string): GearConfig.GearInstance?
	local profile = Profiles[player.UserId]
	if not profile or not GearConfig.GetTemplate(templateId) then
		return nil
	end
	local item: GearConfig.GearInstance = {
		Uid = HttpService:GenerateGUID(false),
		TemplateId = templateId,
		Level = 0,
		LimitBroken = false,
		EquippedHeroId = nil,
	}
	table.insert(profile.GearInventory, item)
	syncToClient(player)
	return item
end

function ServerDataAPI.Save(player: Player): boolean
	return savePlayerProfile(player)
end

(_G :: any).AnimePixelData = ServerDataAPI

Players.PlayerAdded:Connect(function(player: Player)
	local profile = loadPlayerProfile(player)
	-- Offline AFK Rewards (60s minimum, up to 12 hours max)
	local now = os.time()
	local elapsed = math.clamp(now - (profile.LastActiveTime or now), 0, 43200)
	if elapsed >= 60 then
		local mins = math.floor(elapsed / 60)
		local waveScale = math.max(1, profile.HighestWave or 1)
		local afkGold = math.floor(mins * (18 + waveScale * 6))
		local afkExp = math.floor(mins * (8 + waveScale * 3))
		profile.Gold += afkGold
		addExpAndCheckLevelUp(profile, afkExp)
		profile.LastActiveTime = now
		task.delay(1.8, function()
			if player.Parent == Players then
				NotifyClientEvent:FireClient(
					player,
					string.format("Offline AFK Rewards (%dm): +%d Coins · +%d EXP", mins, afkGold, afkExp),
					"Info"
				)
			end
		end)
	else
		profile.LastActiveTime = now
	end
	SyncProfileEvent:FireClient(player, profile)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	savePlayerProfile(player)
	Profiles[player.UserId] = nil
	LoadedFlags[player.UserId] = nil
end)

game:BindToClose(function()
	for _, player in ipairs(Players:GetPlayers()) do
		savePlayerProfile(player)
	end
end)

task.spawn(function()
	while true do
		task.wait(AUTO_SAVE_INTERVAL)
		for _, player in ipairs(Players:GetPlayers()) do
			savePlayerProfile(player)
		end
	end
end)

for _, player in ipairs(Players:GetPlayers()) do
	if not LoadedFlags[player.UserId] then
		task.spawn(function()
			local profile = loadPlayerProfile(player)
			SyncProfileEvent:FireClient(player, profile)
		end)
	end
end

RequestInitialDataFn.OnServerInvoke = function(player: Player)
	return ServerDataAPI.WaitForProfile(player)
end
`;

export const GACHA_SERVICE_SERVER_LUA = `--!strict
--[[
	ServerScriptService/GachaService.server.lua
	ระบบอัญเชิญฮีโร่ฝั่งเซิร์ฟเวอร์ 100% พร้อมส่ง TitleThai และ Element ให้ Client แสดงคัตซีนกาชาตามระดับความหายาก
]]

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local HeroConfig = require(Modules:WaitForChild("HeroConfig"))

local function getOrCreateRemotes(): Folder
	local remotes = ReplicatedStorage:FindFirstChild("Remotes") :: Folder?
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	if not remotes:FindFirstChild("SummonHero") then
		local rf = Instance.new("RemoteFunction")
		rf.Name = "SummonHero"
		rf.Parent = remotes
	end
	if not remotes:FindFirstChild("NotifyClient") then
		local re = Instance.new("RemoteEvent")
		re.Name = "NotifyClient"
		re.Parent = remotes
	end
	return remotes
end

local Remotes = getOrCreateRemotes()
local SummonHeroFn = Remotes:WaitForChild("SummonHero") :: RemoteFunction
local NotifyClientEvent = Remotes:WaitForChild("NotifyClient") :: RemoteEvent

local COST_SINGLE = 100
local COST_TEN = 900
local SSR_PITY_THRESHOLD = HeroConfig.SSRPityThreshold -- 50 โรล การันตี SSR+
local UR_PITY_THRESHOLD = HeroConfig.URPityThreshold -- 150 โรล การันตี UR (13,500 เพชร เมื่อสุ่ม x10)
local MAX_STARS = HeroConfig.MaxStars -- อัปดาวสูงสุด 6★

local rng = Random.new()

-- เรทสมดุล: UR = 1.00% | SSR = 8.00% | SR = 31.00% | R = 60.00% (ดึงค่าตรงจาก HeroConfig.RarityInfo)
local function rollRarity(forceMinSR: boolean, hitSSRPity: boolean, hitURPity: boolean): HeroConfig.RarityType
	if hitURPity then
		return "UR"
	end
	if hitSSRPity then
		return (rng:NextNumber() <= 0.10) and "UR" or "SSR"
	end

	local urW = (HeroConfig.RarityInfo.UR and HeroConfig.RarityInfo.UR.GachaWeight) or 1.0
	local ssrW = (HeroConfig.RarityInfo.SSR and HeroConfig.RarityInfo.SSR.GachaWeight) or 8.0
	local srW = (HeroConfig.RarityInfo.SR and HeroConfig.RarityInfo.SR.GachaWeight) or 31.0
	local rW = (HeroConfig.RarityInfo.R and HeroConfig.RarityInfo.R.GachaWeight) or 60.0

	if forceMinSR then
		local srPlusTotal = urW + ssrW + srW
		local roll = rng:NextNumber() * srPlusTotal
		if roll <= urW then
			return "UR"
		elseif roll <= (urW + ssrW) then
			return "SSR"
		else
			return "SR"
		end
	end

	local totalW = urW + ssrW + srW + rW
	local roll = rng:NextNumber() * totalW
	if roll <= urW then
		return "UR"
	elseif roll <= (urW + ssrW) then
		return "SSR"
	elseif roll <= (urW + ssrW + srW) then
		return "SR"
	else
		return "R"
	end
end

local function collectHeroPool(rarity: HeroConfig.RarityType, bannerType: string): { string }
	if rarity == "UR" and bannerType == "Limited" then
		local limited: { string } = {}
		local seen: { [string]: boolean } = {}
		if HeroConfig.LimitedURPool then
			for _, id in ipairs(HeroConfig.LimitedURPool) do
				local def = HeroConfig.Heroes[id]
				if def and def.Rarity == "UR" and not seen[id] then
					seen[id] = true
					table.insert(limited, id)
				end
			end
		end
		if #limited == 0 then
			for id, def in pairs(HeroConfig.Heroes) do
				if def.Rarity == "UR" and not seen[id] then
					seen[id] = true
					table.insert(limited, id)
				end
			end
		end
		table.sort(limited)
		if #limited > 0 then
			return limited
		end
	end

	local pool: { string } = {}
	local seen: { [string]: boolean } = {}
	if HeroConfig.PoolByRarity and HeroConfig.PoolByRarity[rarity] then
		for _, id in ipairs(HeroConfig.PoolByRarity[rarity]) do
			local def = HeroConfig.Heroes[id]
			if def and def.Rarity == rarity and not seen[id] then
				seen[id] = true
				table.insert(pool, id)
			end
		end
	end
	for id, def in pairs(HeroConfig.Heroes) do
		if def.Rarity == rarity and not seen[id] then
			seen[id] = true
			table.insert(pool, id)
		end
	end
	table.sort(pool)
	return pool
end

local function pickRandomHeroId(rarity: HeroConfig.RarityType, bannerType: string): string
	local pool = collectHeroPool(rarity, bannerType)
	if #pool == 0 then
		-- หากพูลระดับที่สุ่มได้ว่าง ให้ fallback ไปยังระดับที่ต่ำที่สุดที่มีตัวละครอยู่ (R -> SR -> SSR -> UR)
		for _, fallbackRarity in ipairs({ "R", "SR", "SSR", "UR" } :: { HeroConfig.RarityType }) do
			pool = collectHeroPool(fallbackRarity, bannerType)
			if #pool > 0 then
				break
			end
		end
	end
	if #pool == 0 then
		return "Goni"
	end
	return pool[rng:NextInteger(1, #pool)]
end

local function getDataAPI()
	local elapsed = 0
	while not (_G :: any).AnimePixelData and elapsed < 10 do
		task.wait(0.05)
		elapsed += 0.05
	end
	return (_G :: any).AnimePixelData
end

export type SummonResultItem = {
	HeroId: string,
	SpriteKey: string,
	NameThai: string,
	TitleThai: string,
	Rarity: HeroConfig.RarityType,
	Element: HeroConfig.ElementType,
	IsNew: boolean,
	KeptAsCopy: boolean,
	WasSalvaged: boolean,
	SoulShardsGained: number,
	StarFragmentsGained: number,
}

SummonHeroFn.OnServerInvoke = function(player: Player, pullCount: any, bannerTypeArg: any)
	local DataAPI = getDataAPI()
	if not DataAPI then
		return { Success = false, Message = "ระบบข้อมูลยังไม่พร้อม กรุณาลองใหม่อีกครั้ง" }
	end

	local profile = DataAPI.WaitForProfile(player)
	if not profile then
		return { Success = false, Message = "ไม่พบข้อมูลผู้เล่น" }
	end

	local count = (pullCount == 10) and 10 or 1
	local bannerType = (bannerTypeArg == "Standard") and "Standard" or "Limited"
	local cost = (count == 10) and COST_TEN or COST_SINGLE

	if profile.Gems < cost then
		return {
			Success = false,
			Message = string.format("เพชรไม่เพียงพอ (ต้องการ %d เพชร)", cost),
		}
	end

	profile.Gems -= cost

	local results: { SummonResultItem } = {}
	local gotSRorHigher = false
	local autoSalvage = profile.Settings.AutoSalvageRSR ~= false

	for i = 1, count do
		profile.PityCount += 1
		profile.URPityCount = (profile.URPityCount or 0) + 1
		profile.TotalPulls += 1

		local hitURPity = profile.URPityCount >= UR_PITY_THRESHOLD
		local hitSSRPity = profile.PityCount >= SSR_PITY_THRESHOLD
		local forceSR = (count == 10 and i == 10 and not gotSRorHigher)
		local rarity = rollRarity(forceSR, hitSSRPity, hitURPity)

		if rarity == "UR" then
			profile.URPityCount = 0
			profile.PityCount = 0
			gotSRorHigher = true
		elseif rarity == "SSR" then
			profile.PityCount = 0
			gotSRorHigher = true
		elseif rarity == "SR" then
			gotSRorHigher = true
		end

		local heroId = pickRandomHeroId(rarity, bannerType)
		local heroDef = HeroConfig.GetHero(heroId)
		assert(heroDef ~= nil, "Hero definition missing for " .. heroId)

		local resolvedRarity: HeroConfig.RarityType = heroDef.Rarity
		local rInfo = HeroConfig.RarityInfo[resolvedRarity]
		local existing = profile.OwnedHeroes[heroId]
		local isNew = false
		local keptAsCopy = false
		local wasSalvaged = false
		local soulGained = 0
		local fragGained = 0

		if not existing then
			isNew = true
			local rolledTrait = HeroConfig.RollRandomTrait(rng)
			profile.OwnedHeroes[heroId] = {
				Id = heroId,
				Level = math.min(20, math.max(1, profile.Level)),
				LevelCap = 20,
				Stars = rInfo.BaseStars,
				Copies = 0,
				TraitId = rolledTrait.Id,
			}
		else
			local isMaxStar = existing.Stars >= MAX_STARS
			local shouldAutoSalvage = isMaxStar
				or (autoSalvage and (resolvedRarity == "R" or resolvedRarity == "SR") and (existing.Copies or 0) >= 1)

			if shouldAutoSalvage then
				wasSalvaged = true
				soulGained = rInfo.SalvageSoulShards
				fragGained = rInfo.SalvageStarFragments
				profile.SoulShards = (profile.SoulShards or 0) + soulGained
				profile.StarFragments = (profile.StarFragments or 0) + fragGained
			else
				keptAsCopy = true
				existing.Copies = (existing.Copies or 0) + 1
			end
		end

		table.insert(results, {
			HeroId = heroId,
			SpriteKey = heroDef.SpriteKey or heroId,
			NameThai = heroDef.NameThai,
			TitleThai = heroDef.TitleThai,
			Rarity = resolvedRarity,
			Element = heroDef.Element,
			IsNew = isNew,
			KeptAsCopy = keptAsCopy,
			WasSalvaged = wasSalvaged,
			SoulShardsGained = soulGained,
			StarFragmentsGained = fragGained,
		})
	end

	DataAPI.Sync(player)

	for _, item in ipairs(results) do
		if item.Rarity == "UR" or item.Rarity == "SSR" then
			local suffix = item.IsNew and " (ฮีโร่ใหม่!)" or (item.KeptAsCopy and " (ร่างซ้ำ +1 สำหรับอัปดาว!)" or " (ย่อยเป็นเศษดาว)")
			NotifyClientEvent:FireClient(
				player,
				string.format("ยินดีด้วย! อัญเชิญ [%s] %s%s", item.Rarity, item.NameThai, suffix),
				item.Rarity
			)
		end
	end

	return {
		Success = true,
		Results = results,
		RemainingGems = profile.Gems,
		PityCount = profile.PityCount,
		URPityCount = profile.URPityCount,
	}
end
`;

export const COMBAT_ENGINE_SERVER_LUA = `--!strict
--[[
	ServerScriptService/CombatEngine.server.lua
	ระบบจำลองการต่อสู้แบบคลื่นฝั่งเซิร์ฟเวอร์ (Wave Defense & Auto-Battler)
	- รองรับ Melee (ตีใกล้) และ Ranged (ยิงไกล + ชนิดโปรเจกไทล์) สำหรับทั้งฮีโร่และศัตรู
	- ส่งข้อมูล UltimateVfx ประจำตัวฮีโร่แต่ละตัวไปยัง BattleVisualizer.client.lua
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local SpriteConfig = require(Modules:WaitForChild("SpriteConfig"))
local HeroConfig = require(Modules:WaitForChild("HeroConfig"))
local BossConfig = require(Modules:WaitForChild("BossConfig"))
local GearConfig = require(Modules:WaitForChild("GearConfig"))
local TeamOptimizer = require(Modules:WaitForChild("TeamOptimizer"))

local function getOrCreateRemotes(): Folder
	local remotes = ReplicatedStorage:FindFirstChild("Remotes") :: Folder?
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local function ensure(cls: "RemoteEvent" | "RemoteFunction", name: string)
		if not remotes:FindFirstChild(name) then
			local inst = Instance.new(cls)
			inst.Name = name
			inst.Parent = remotes
		end
	end
	ensure("RemoteEvent", "BattleEvent")
	ensure("RemoteEvent", "BattleCommand")
	ensure("RemoteEvent", "NotifyClient")
	ensure("RemoteFunction", "ManageHeroOrGear")
	return remotes
end

local Remotes = getOrCreateRemotes()
local BattleEvent = Remotes:WaitForChild("BattleEvent") :: RemoteEvent
local BattleCommand = Remotes:WaitForChild("BattleCommand") :: RemoteEvent
local NotifyClient = Remotes:WaitForChild("NotifyClient") :: RemoteEvent
local ManageHeroOrGearFn = Remotes:WaitForChild("ManageHeroOrGear") :: RemoteFunction

local function getDataAPI()
	local elapsed = 0
	while not (_G :: any).AnimePixelData and elapsed < 10 do
		task.wait(0.05)
		elapsed += 0.05
	end
	return (_G :: any).AnimePixelData
end

-- ==================== ข้อมูลศัตรูและบอส (ผูกแถว 0-3 จาก 4x4 Master Sprite Sheet) ====================
local ENEMY_TEMPLATES = {
	{ NameThai = "อสูรเงาจันทรา", Element = "Dark" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 2, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "หุ่นรบเพลิงทมิฬ", Element = "Fire" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 0, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "วิญญาณวารีต้องสาป", Element = "Water" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 3, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "ปีศาจสายลมคลั่ง", Element = "Wind" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 1, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "อัศวินแสงเสื่อมสลาย", Element = "Light" :: HeroConfig.ElementType, AttackType = "Ranged" :: HeroConfig.AttackType, ProjectileStyle = "EnergyOrb" :: HeroConfig.ProjectileStyle, SpriteRow = 1, SpriteId = SpriteConfig.MasterSheetId },
}

local BOSS_TEMPLATES = {
	{ NameThai = "ราชาสุริยุปราคา คาออส", Element = "Dark" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 2, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "มังกรเพลิงอเวจี บัลร็อก", Element = "Fire" :: HeroConfig.ElementType, AttackType = "Melee" :: HeroConfig.AttackType, ProjectileStyle = "None" :: HeroConfig.ProjectileStyle, SpriteRow = 0, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "จ้าวมหาสมุทรต้องห้าม", Element = "Water" :: HeroConfig.ElementType, AttackType = "Ranged" :: HeroConfig.AttackType, ProjectileStyle = "EnergyOrb" :: HeroConfig.ProjectileStyle, SpriteRow = 3, SpriteId = SpriteConfig.MasterSheetId },
	{ NameThai = "เทวทูตปีกหักแห่งรุ่งสาง", Element = "Light" :: HeroConfig.ElementType, AttackType = "Ranged" :: HeroConfig.AttackType, ProjectileStyle = "EnergyOrb" :: HeroConfig.ProjectileStyle, SpriteRow = 1, SpriteId = SpriteConfig.MasterSheetId },
}

type GameMode = "Endless" | "Campaign" | "Dungeon" | "ElementalTrial" | "VoidTower" | "ElementalRaid"

type CombatUnit = {
	UnitId: string,
	HeroId: string?,
	SpriteKey: string?,
	Rarity: HeroConfig.RarityType?,
	Role: HeroConfig.HeroRole?,
	UniquePassiveId: string?,
	DefIgnore: number,
	SlotIndex: number,
	NameThai: string,
	Element: HeroConfig.ElementType,
	AttackType: HeroConfig.AttackType,
	SkillAttackType: HeroConfig.AttackType?,
	ProjectileStyle: HeroConfig.ProjectileStyle,
	IsEnemy: boolean,
	IsBoss: boolean,
	MaxHP: number,
	HP: number,
	ATK: number,
	DEF: number,
	SPD: number,
	CritRate: number,
	CritDamage: number,
	UltDmgBonus: number,
	EnergyRegenMult: number,
	DmgReduction: number?,
	SkillDmgPct: number?,
	StatusResist: number?,
	Energy: number,
	AttackTimer: number,
	BasicAttackCount: number?,
	CritBuffTimer: number?,
	CritBuffAdd: number?,
	RulerStacks: number?,
	HasTaunt: boolean?,
	UltimateMultiplier: number,
	UltimateNameThai: string?,
	UltimateTargetType: string?,
	UltimateVfx: HeroConfig.UltimateVfxType?,
	SpriteRow: number,
	SpriteId: string,
	-- Elemental Raid Boss AI & Status Effects
	IsElementalRaidBoss: boolean?,
	BossWave: number?,
	BossEnrageTier: number?,
	BossTurnCount: number?,
	BossGauge: number?,
	ShieldHP: number?,
	MaxShieldHP: number?,
	ActiveGearSet: string?,
	InvulnTimer: number?,
	ArchangelReviveUsed: boolean?,
	BurnTimer: number?,
	BurnDps: number?,
	BleedTimer: number?,
	BleedDps: number?,
	StunTimer: number?,
	SlowTimer: number?,
	BlindTimer: number?,
	SilenceTimer: number?,
	DefBreakTimer: number?,
	ArmorBreakTimer: number?,
	AntiHealTimer: number?,
}

type BattleSession = {
	Player: Player,
	Mode: GameMode,
	RaidElement: HeroConfig.ElementType,
	RaidDifficulty: HeroConfig.RaidDifficulty,
	Wave: number,
	WaveElapsed: number,
	IsPaused: boolean,
	Speed: number,
	AutoBattle: boolean,
	Heroes: { CombatUnit },
	Enemies: { CombatUnit },
	Active: boolean,
	Rng: Random,
}

local Sessions: { [number]: BattleSession } = {}

local function getModeModifiers(mode: GameMode): { EnemyScale: number, GoldMult: number, GemBonus: number, ModeNameThai: string }
	if mode == "Campaign" then
		return { EnemyScale = 0.92, GoldMult = 1.15, GemBonus = 15, ModeNameThai = "Expedition" }
	elseif mode == "Dungeon" then
		return { EnemyScale = 1.14, GoldMult = 2.2, GemBonus = 10, ModeNameThai = "Gear Dungeon" }
	elseif mode == "ElementalTrial" then
		return { EnemyScale = 1.24, GoldMult = 1.9, GemBonus = 15, ModeNameThai = "Elemental Trial" }
	elseif mode == "VoidTower" then
		return { EnemyScale = 1.38, GoldMult = 2.6, GemBonus = 25, ModeNameThai = "Void Tower" }
	elseif mode == "ElementalRaid" then
		return { EnemyScale = 1.4, GoldMult = 1.5, GemBonus = 25, ModeNameThai = "Elemental Boss Raid" }
	else
		return { EnemyScale = 1.0, GoldMult = 1.0, GemBonus = 10, ModeNameThai = "Endless Wave" }
	end
end

local function isDungeonGearMode(mode: GameMode): boolean
	return mode == "Dungeon" or mode == "ElementalTrial" or mode == "VoidTower" or mode == "ElementalRaid"
end

local function buildHeroUnits(profile: any): { CombatUnit }
	local units: { CombatUnit } = {}
	for slotIndex, heroId in ipairs(profile.EquippedSquad) do
		local owned = profile.OwnedHeroes[heroId]
		local def = HeroConfig.GetHero(heroId)
		if owned and def then
			local stats = TeamOptimizer.CalculateHeroStats(owned, profile.GearInventory)
			local rInfo = HeroConfig.RarityInfo[def.Rarity]
			local passiveId = def.UniquePassive and def.UniquePassive.Id or nil
			table.insert(units, {
				UnitId = "hero_" .. tostring(slotIndex),
				HeroId = heroId,
				SpriteKey = def.SpriteKey or heroId,
				Rarity = def.Rarity,
				Role = def.Role,
				UniquePassiveId = passiveId,
				DefIgnore = (rInfo and rInfo.DefIgnore) or 0,
				SlotIndex = slotIndex,
				NameThai = def.NameThai,
				Element = def.Element,
				AttackType = def.AttackType,
				SkillAttackType = def.SkillAttackType or def.AttackType,
				ProjectileStyle = def.ProjectileStyle,
				IsEnemy = false,
				IsBoss = false,
				MaxHP = stats.HP,
				HP = stats.HP,
				ATK = stats.ATK,
				DEF = stats.DEF,
				SPD = stats.SPD,
				CritRate = stats.CritRate,
				CritDamage = stats.CritDamage,
				UltDmgBonus = stats.UltDmgBonus,
				EnergyRegenMult = stats.EnergyRegenMult,
				DmgReduction = stats.DmgReduction or 0,
				SkillDmgPct = stats.SkillDmgPct or 0,
				StatusResist = stats.StatusResist or 0,
				Energy = 35,
				AttackTimer = 0,
				BasicAttackCount = 0,
				CritBuffTimer = 0,
				CritBuffAdd = 0,
				RulerStacks = 0,
				HasTaunt = (passiveId == "unsealed_spiritual_pressure"
					or passiveId == "kagune_regeneration"
					or passiveId == "battle_frenzy_pressure"
					or passiveId == "bankai_resolve_guard")
					or (def.Role == "Tank"),
				UltimateMultiplier = def.UltimateMultiplier,
				UltimateNameThai = def.UltimateNameThai,
				UltimateTargetType = def.UltimateTargetType,
				UltimateVfx = def.UltimateVfx,
				SpriteRow = def.SpriteRow,
				SpriteId = def.MasterSheetId,
				ActiveGearSet = stats.ActiveSetId,
				ShieldHP = 0,
				MaxShieldHP = 0,
				InvulnTimer = 0,
				ArchangelReviveUsed = false,
			})
		end
	end
	return units
end

local function spawnElementalRaidEnemies(session: BattleSession): { CombatUnit }
	local elem = session.RaidElement
	local bossDef = BossConfig.Bosses[elem] or BossConfig.Bosses.Fire
	local scaled = BossConfig.GetScaledStats(elem, session.Wave)

	-- บอสเรดธาตุเดี่ยวขนาดยักษ์ 1.55x ใช้สูตรสเกล Wave W + Enrage ทุก 5 Wave
	local bossUnit: CombatUnit = {
		UnitId = "raid_boss_" .. elem .. "_" .. tostring(scaled.Wave),
		DefIgnore = 0,
		SlotIndex = 1,
		NameThai = bossDef.BossNameThai,
		Element = elem,
		AttackType = bossDef.AttackType,
		ProjectileStyle = bossDef.ProjectileStyle,
		IsEnemy = true,
		IsBoss = true,
		IsElementalRaidBoss = true,
		BossWave = scaled.Wave,
		BossEnrageTier = scaled.EnrageTier,
		BossTurnCount = 0,
		BossGauge = 0,
		ShieldHP = 0,
		MaxShieldHP = 0,
		MaxHP = scaled.HP,
		HP = scaled.HP,
		ATK = scaled.ATK,
		DEF = scaled.DEF,
		SPD = scaled.SPD,
		CritRate = 0.16,
		CritDamage = 1.65,
		UltDmgBonus = 0,
		EnergyRegenMult = 1.0,
		Energy = 0,
		AttackTimer = 0,
		UltimateMultiplier = 2.35,
		UltimateNameThai = bossDef.Skill3.NameThai,
		SpriteRow = 0,
		SpriteId = bossDef.SheetAssetId,
	}

	return { bossUnit }
end

local function spawnWaveEnemies(session: BattleSession): { CombatUnit }
	if session.Mode == "ElementalRaid" then
		return spawnElementalRaidEnemies(session)
	end

	local wave = session.Wave
	local isBossWave = (wave % 5 == 0)
	local modeMod = getModeModifiers(session.Mode)
	-- สเกลแบบ Exponential: Wave 1-15 ลื่นไหล, Wave 20-30 เริ่มตึงมือ, Wave 50+ ต้องอัปเกรด/ปลดลิมิตจริงจัง
	local hpScale = (1.12 ^ (wave - 1)) * modeMod.EnemyScale
	local statScale = (1.09 ^ (wave - 1)) * modeMod.EnemyScale
	local enemies: { CombatUnit } = {}

	if isBossWave then
		local bossIndex = ((math.floor(wave / 5) - 1) % #BOSS_TEMPLATES) + 1
		local bossTpl = BOSS_TEMPLATES[bossIndex]
		table.insert(enemies, {
			UnitId = "boss_" .. tostring(wave),
			DefIgnore = 0,
			SlotIndex = 1,
			NameThai = bossTpl.NameThai,
			Element = bossTpl.Element,
			AttackType = bossTpl.AttackType,
			ProjectileStyle = bossTpl.ProjectileStyle,
			IsEnemy = true,
			IsBoss = true,
			MaxHP = math.floor(1350 * hpScale),
			HP = math.floor(1350 * hpScale),
			ATK = math.floor(110 * statScale),
			DEF = math.floor(46 * statScale),
			SPD = 88,
			CritRate = 0.16,
			CritDamage = 1.65,
			UltDmgBonus = 0,
			EnergyRegenMult = 1.0,
			Energy = 0,
			AttackTimer = 0,
			UltimateMultiplier = 1.8,
			SpriteRow = bossTpl.SpriteRow,
			SpriteId = bossTpl.SpriteId,
		})
		for i = 1, 2 do
			local tpl = ENEMY_TEMPLATES[session.Rng:NextInteger(1, #ENEMY_TEMPLATES)]
			table.insert(enemies, {
				UnitId = "minion_" .. tostring(wave) .. "_" .. tostring(i),
				DefIgnore = 0,
				SlotIndex = i + 1,
				NameThai = tpl.NameThai,
				Element = tpl.Element,
				AttackType = tpl.AttackType,
				ProjectileStyle = tpl.ProjectileStyle,
				IsEnemy = true,
				IsBoss = false,
				MaxHP = math.floor(380 * hpScale),
				HP = math.floor(380 * hpScale),
				ATK = math.floor(54 * statScale),
				DEF = math.floor(22 * statScale),
				SPD = 82 + i * 4,
				CritRate = 0.08,
				CritDamage = 1.4,
				UltDmgBonus = 0,
				EnergyRegenMult = 1.0,
				Energy = 0,
				AttackTimer = 0,
				UltimateMultiplier = 1.0,
				SpriteRow = tpl.SpriteRow,
				SpriteId = tpl.SpriteId,
			})
		end
	else
		local count = math.clamp(2 + math.floor(wave / 3), 2, 4)
		for i = 1, count do
			local tpl = ENEMY_TEMPLATES[session.Rng:NextInteger(1, #ENEMY_TEMPLATES)]
			table.insert(enemies, {
				UnitId = "enemy_" .. tostring(wave) .. "_" .. tostring(i),
				DefIgnore = 0,
				SlotIndex = i,
				NameThai = tpl.NameThai,
				Element = tpl.Element,
				AttackType = tpl.AttackType,
				ProjectileStyle = tpl.ProjectileStyle,
				IsEnemy = true,
				IsBoss = false,
				MaxHP = math.floor(340 * hpScale),
				HP = math.floor(340 * hpScale),
				ATK = math.floor(50 * statScale),
				DEF = math.floor(20 * statScale),
				SPD = 78 + session.Rng:NextInteger(0, 14),
				CritRate = 0.08,
				CritDamage = 1.45,
				UltDmgBonus = 0,
				EnergyRegenMult = 1.0,
				Energy = 0,
				AttackTimer = 0,
				UltimateMultiplier = 1.0,
				SpriteRow = tpl.SpriteRow,
				SpriteId = tpl.SpriteId,
			})
		end
	end

	return enemies
end

local function serializeUnits(list: { CombatUnit })
	local out = {}
	for _, u in ipairs(list) do
		table.insert(out, {
			UnitId = u.UnitId,
			HeroId = u.HeroId,
			SpriteKey = u.SpriteKey,
			Rarity = u.Rarity,
			SlotIndex = u.SlotIndex,
			NameThai = u.NameThai,
			Element = u.Element,
			AttackType = u.AttackType,
			SkillAttackType = u.SkillAttackType or u.AttackType,
			ProjectileStyle = u.ProjectileStyle,
			IsEnemy = u.IsEnemy,
			IsBoss = u.IsBoss,
			IsElementalRaidBoss = u.IsElementalRaidBoss == true,
			BossWave = u.BossWave,
			BossEnrageTier = u.BossEnrageTier,
			BossGauge = math.floor(u.BossGauge or 0),
			ShieldHP = math.floor(u.ShieldHP or 0),
			MaxShieldHP = math.floor(u.MaxShieldHP or 0),
			MaxHP = u.MaxHP,
			HP = u.HP,
			Energy = math.floor(u.Energy),
			SpriteRow = u.SpriteRow,
			SpriteId = u.SpriteId,
		})
	end
	return out
end

local function collectSquadDebuffs(heroes: { CombatUnit }): { string }
	local set: { [string]: boolean } = {}
	for _, h in ipairs(heroes) do
		if h.HP > 0 then
			if (h.BurnTimer or 0) > 0 then set["เผาไหม้"] = true end
			if (h.SlowTimer or 0) > 0 then set["ลดความเร็ว"] = true end
			if (h.BlindTimer or 0) > 0 then set["ตาบอด"] = true end
			if (h.SilenceTimer or 0) > 0 then set["ใบ้"] = true end
			if (h.DefBreakTimer or 0) > 0 then set["เกราะแตก"] = true end
			if (h.AntiHealTimer or 0) > 0 then set["ตัดฮีล"] = true end
		end
	end
	local out = {}
	for tag in pairs(set) do
		table.insert(out, tag)
	end
	return out
end

local function syncBossHud(session: BattleSession)
	if session.Mode ~= "ElementalRaid" then return end
	local boss = session.Enemies[1]
	if not boss or not boss.IsElementalRaidBoss then return end
	BattleEvent:FireClient(session.Player, {
		Type = "BossHudSync",
		Element = boss.Element,
		BossNameThai = boss.NameThai,
		Wave = boss.BossWave or session.Wave,
		EnrageTier = boss.BossEnrageTier or math.floor(session.Wave / 5),
		HP = math.max(0, boss.HP),
		MaxHP = boss.MaxHP,
		ShieldHP = math.max(0, boss.ShieldHP or 0),
		MaxShieldHP = boss.MaxShieldHP or 0,
		BossGauge = math.clamp(math.floor(boss.BossGauge or 0), 0, 100),
		SquadDebuffs = collectSquadDebuffs(session.Heroes),
	})
end

local function applyDamageWithShield(target: CombatUnit, rawDamage: number): number
	if (target.InvulnTimer or 0) > 0 then
		return 0
	end
	local dmg = math.max(1, math.floor(rawDamage))
	if (target.ShieldHP or 0) > 0 then
		local absorbed = math.min(target.ShieldHP or 0, dmg)
		target.ShieldHP = math.max(0, (target.ShieldHP or 0) - absorbed)
		dmg -= absorbed
	end
	if dmg > 0 then
		target.HP = math.max(0, target.HP - dmg)
		if not target.IsEnemy and target.HP <= 0 and target.ActiveGearSet == "CelestialArchangel" and not target.ArchangelReviveUsed then
			target.ArchangelReviveUsed = true
			target.HP = math.max(1, math.floor(target.MaxHP * 0.01))
			local shieldAmt = math.floor(target.MaxHP * 0.35)
			target.ShieldHP = shieldAmt
			target.MaxShieldHP = shieldAmt
			target.InvulnTimer = 1.5
		end
	end
	return rawDamage
end

local function sendWaveStart(session: BattleSession)
	local isRaid = session.Mode == "ElementalRaid"
	local bossIn = (isRaid or session.Wave % 5 == 0) and 0 or (5 - (session.Wave % 5))
	BattleEvent:FireClient(session.Player, {
		Type = "WaveStart",
		Mode = session.Mode,
		RaidElement = session.RaidElement,
		RaidDifficulty = session.RaidDifficulty,
		Wave = session.Wave,
		BossIn = bossIn,
		IsBossWave = isRaid or (session.Wave % 5 == 0),
		Heroes = serializeUnits(session.Heroes),
		Enemies = serializeUnits(session.Enemies),
	})
	if isRaid then
		syncBossHud(session)
	end
end

local PASSIVE_GROUPS = {
	SquadSkillBoost = {
		ifrits_ember_veil = true,
		crimson_explosion_resonance = true,
		white_room_tactics = true,
		millennium_mana_suppression = true,
	},
	AmbushHighHP = {
		hollow_mask_awakening = true,
		thunderclap_ambush = true,
		phantom_violet_shot = true,
	},
	BleedOnBasic = {
		hollow_mask_awakening = true,
		thunderclap_ambush = true,
		phantom_violet_shot = true,
		bankai_resolve_guard = true,
	},
	BurnOnHit = {
		ifrits_ember_veil = true,
		crimson_explosion_resonance = true,
	},
	StackingArmorBreak = {
		rulers_authority = true,
		limitless_infinity = true,
		dominion_contract = true,
		heros_radiant_oath = true,
	},
	ArmorBreakOnly = {
		white_room_tactics = true,
	},
	MissingHpTank = {
		unsealed_spiritual_pressure = true,
		kagune_regeneration = true,
		battle_frenzy_pressure = true,
		bankai_resolve_guard = true,
	},
	LowHpDrainSpeed = {
		predators_gluttony = true,
		water_breathing_flow = true,
		nine_tails_chakra = true,
	},
	ThirdBasicEmpower = {
		hidden_saiyan_fury = "SAIYAN FURY!",
		sharingan_precision = "SHARINGAN!",
		saiyan_limit_breaker = "LIMIT BREAK!",
		nen_rock_paper = "JAJANKEN!",
		millennium_mana_suppression = "ZOLTRAAK!",
	},
}

local function hasAliveEmberVeil(heroes: { CombatUnit }?): boolean
	if not heroes then return false end
	for _, h in ipairs(heroes) do
		if h.HP > 0 and h.UniquePassiveId and PASSIVE_GROUPS.SquadSkillBoost[h.UniquePassiveId] then
			return true
		end
	end
	return false
end

local function selectHeroTargetWithTaunt(targets: { CombatUnit }, rng: Random): CombatUnit
	local tauntUnits: { CombatUnit } = {}
	for _, u in ipairs(targets) do
		if u.HP > 0 and u.HasTaunt then
			table.insert(tauntUnits, u)
		end
	end
	if #tauntUnits > 0 then
		return tauntUnits[rng:NextInteger(1, #tauntUnits)]
	end
	return targets[rng:NextInteger(1, #targets)]
end

local function canApplyDebuff(target: CombatUnit, rng: Random): boolean
	local resist = target.StatusResist or 0
	if resist > 0 and rng:NextNumber() <= resist then
		return false
	end
	return true
end

local function computeDamage(
	attacker: CombatUnit,
	defender: CombatUnit,
	skillMult: number,
	rng: Random,
	defIgnore: number?,
	waveElapsed: number?,
	isSkillOrUlt: boolean?,
	squadHeroes: { CombatUnit }?
): (number, boolean, string?)
	-- Blind check (-25% accuracy)
	if (attacker.BlindTimer or 0) > 0 and rng:NextNumber() <= 0.25 then
		return 0, false, "พลาด!"
	end

	local elemMult, elemLabel = HeroConfig.GetElementMultiplier(attacker.Element, defender.Element)

	-- Dynamic ATK / Crit modifiers from Unique Passives
	local atkBonusMult = 1.0
	local critRateBonus = ((attacker.CritBuffTimer or 0) > 0) and (attacker.CritBuffAdd or 0) or 0
	local critDmgBonus = 0
	local atkPassive = attacker.UniquePassiveId

	-- Ambush passives (+30% CRIT DMG & +20% ATK vs targets >60% HP)
	if atkPassive and PASSIVE_GROUPS.AmbushHighHP[atkPassive] and (defender.HP / math.max(1, defender.MaxHP)) > 0.60 then
		atkBonusMult += 0.20
		critDmgBonus += 0.30
	end

	-- Stacking authority passives (+8% ATK per stack, max 5 stacks)
	if atkPassive and PASSIVE_GROUPS.StackingArmorBreak[atkPassive] and (attacker.RulerStacks or 0) > 0 then
		atkBonusMult += math.min(5, attacker.RulerStacks or 0) * 0.08
	end

	-- Missing-HP tank/berserk passives (+1% ATK per 2% missing HP)
	if atkPassive and PASSIVE_GROUPS.MissingHpTank[atkPassive] then
		local missingPct = math.clamp((1 - (attacker.HP / math.max(1, attacker.MaxHP))) * 100, 0, 98)
		atkBonusMult += (missingPct / 2) * 0.01
	end

	-- Squad Skill / Fire aura (+15% squad Fire / Skill DMG while holder is alive)
	local skillBonusMult = 1.0 + (isSkillOrUlt and (attacker.SkillDmgPct or 0) or 0)
	if not attacker.IsEnemy and hasAliveEmberVeil(squadHeroes) and (attacker.Element == "Fire" or isSkillOrUlt) then
		skillBonusMult += 0.15
	end

	local effectiveCritRate = math.min(0.98, (attacker.CritRate or 0.05) + critRateBonus)
	local isCrit = rng:NextNumber() <= effectiveCritRate
	local critMult = isCrit and ((attacker.CritDamage or 1.5) + critDmgBonus) or 1.0

	local setDefIgnore = (attacker.ActiveGearSet == "ShadowMonarch") and 0.30 or 0
	local totalDefIgnore = math.clamp((defIgnore or 0) + setDefIgnore, 0, 0.9)
	local defBreakMult = 1.0
	if (defender.DefBreakTimer or 0) > 0 then
		defBreakMult *= 0.70
	end
	if (defender.ArmorBreakTimer or 0) > 0 then
		defBreakMult *= 0.80 -- Armor Break (-20% DEF)
	end
	local effectiveDef = (defender.DEF * defBreakMult) * (1 - totalDefIgnore)
	local mitigation = 100 / (100 + effectiveDef)
	local variance = 0.94 + rng:NextNumber() * 0.12

	local dmg = math.max(1, math.floor(attacker.ATK * atkBonusMult * skillMult * skillBonusMult * mitigation * elemMult * critMult * variance))

	-- Defender Damage Reduction (Tank Gear + Missing-HP DR + Limitless Infinity + VanguardIron)
	local totalDR = defender.DmgReduction or 0
	local defPassive = defender.UniquePassiveId
	if defPassive and PASSIVE_GROUPS.MissingHpTank[defPassive] then
		local missingPct = math.clamp((1 - (defender.HP / math.max(1, defender.MaxHP))) * 100, 0, 98)
		totalDR += (missingPct / 2) * 0.01
	end
	if defPassive == "limitless_infinity" then
		totalDR += 0.18
	end
	if defender.ActiveGearSet == "VanguardIron" and (waveElapsed or 0) <= 10 then
		totalDR += 0.10
	end
	totalDR = math.clamp(totalDR, 0, 0.75)
	if totalDR > 0 then
		dmg = math.max(1, math.floor(dmg * (1 - totalDR)))
	end

	return dmg, isCrit, elemLabel
end

local function applyHeroCombatPassivesOnHit(hero: CombatUnit, target: CombatUnit, dmg: number, isCrit: boolean, isBasicAttack: boolean): string?
	local statusTag: string? = nil
	local pId = hero.UniquePassiveId

	-- Low-HP Lifesteal (+25% Lifesteal when HP < 50%)
	if pId and PASSIVE_GROUPS.LowHpDrainSpeed[pId] and dmg > 0 and (hero.HP / math.max(1, hero.MaxHP)) < 0.50 then
		local antiHealMult = ((hero.AntiHealTimer or 0) > 0) and 0.50 or 1.0
		local heal = math.max(1, math.floor(dmg * 0.25 * antiHealMult))
		hero.HP = math.min(hero.MaxHP, hero.HP + heal)
	end

	-- Bleed DoT on basic attacks
	if pId and PASSIVE_GROUPS.BleedOnBasic[pId] and isBasicAttack and target.HP > 0 then
		target.BleedTimer = 3.0
		target.BleedDps = math.max(12, math.floor(hero.ATK * 0.25))
		statusTag = "BLEED!"
	end

	-- Stacking Authority + Armor Break (-20% DEF)
	if pId and PASSIVE_GROUPS.StackingArmorBreak[pId] then
		if target.HP > 0 then
			target.ArmorBreakTimer = 4.0
			statusTag = "ARMOR BREAK"
		end
		if target.HP <= 0 or target.IsBoss then
			hero.RulerStacks = math.min(5, (hero.RulerStacks or 0) + 1)
		end
	elseif pId and PASSIVE_GROUPS.ArmorBreakOnly[pId] and target.HP > 0 then
		target.ArmorBreakTimer = 4.0
		statusTag = "ARMOR BREAK"
	end

	-- Burn DoT on hit (35% ATK Fire DoT/s for 3s)
	if pId and PASSIVE_GROUPS.BurnOnHit[pId] and target.HP > 0 then
		target.BurnTimer = 3.0
		target.BurnDps = math.max(14, math.floor(hero.ATK * 0.35))
		statusTag = "BURN!"
	end

	-- SunfirePaladin set: crit bonus burn 25% ATK
	if hero.ActiveGearSet == "SunfirePaladin" and isCrit and target.HP > 0 then
		local burnDmg = math.max(1, math.floor(hero.ATK * 0.25))
		applyDamageWithShield(target, burnDmg)
	end
	-- ShadowMonarch set: 12% lifesteal vs targets < 50% HP
	if hero.ActiveGearSet == "ShadowMonarch" and dmg > 0 and (target.HP / math.max(1, target.MaxHP)) < 0.50 then
		local antiHealMult = ((hero.AntiHealTimer or 0) > 0) and 0.50 or 1.0
		local heal = math.max(1, math.floor(dmg * 0.12 * antiHealMult))
		hero.HP = math.min(hero.MaxHP, hero.HP + heal)
	end

	return statusTag
end

local function getAliveUnits(list: { CombatUnit }): { CombatUnit }
	local alive = {}
	for _, u in ipairs(list) do
		if u.HP > 0 then
			table.insert(alive, u)
		end
	end
	return alive
end

-- R/SR/SSR = ActiveSkill | UR = True Ultimate (5.5x AoE + 25% DEF Ignore + Cut-in)
local function castHeroUltimate(session: BattleSession, hero: CombatUnit)
	if hero.HP <= 0 or hero.Energy < 100 or (hero.SilenceTimer or 0) > 0 or (hero.StunTimer or 0) > 0 then
		return
	end
	local aliveEnemies = getAliveUnits(session.Enemies)
	if #aliveEnemies == 0 then
		return
	end

	hero.Energy = 0
	local hits = {}
	local heals = {}
	local effectiveMult = hero.UltimateMultiplier * (1 + (hero.UltDmgBonus or 0))
	local isUR = (hero.Rarity == "UR")

	if isUR then
		local defIgnore = (hero.DefIgnore and hero.DefIgnore > 0) and hero.DefIgnore or 0.25
		for _, enemy in ipairs(aliveEnemies) do
			local dmg, isCrit, elemLabel = computeDamage(hero, enemy, effectiveMult, session.Rng, defIgnore, session.WaveElapsed, true, session.Heroes)
			local statusTag: string? = nil
			if dmg > 0 then
				applyDamageWithShield(enemy, dmg)
				statusTag = applyHeroCombatPassivesOnHit(hero, enemy, dmg, isCrit, false)
			end
			table.insert(hits, {
				TargetId = enemy.UnitId,
				Damage = dmg,
				IsCrit = isCrit,
				ElementNote = elemLabel,
				StatusText = statusTag,
				RemainingHP = enemy.HP,
				MaxHP = enemy.MaxHP,
			})
		end
		if hero.UltimateTargetType == "TeamHealAndStrike" then
			for _, ally in ipairs(session.Heroes) do
				if ally.HP > 0 then
					local healMult = ((ally.AntiHealTimer or 0) > 0) and 0.50 or 1.0
					local heal = math.floor(ally.MaxHP * 0.20 * healMult)
					ally.HP = math.min(ally.MaxHP, ally.HP + heal)
					table.insert(heals, {
						TargetId = ally.UnitId,
						Amount = heal,
						RemainingHP = ally.HP,
					})
				end
			end
		end
		if hero.ActiveGearSet == "ArcaneMystic" then
			hero.Energy = math.min(100, hero.Energy + 15)
		end

		BattleEvent:FireClient(session.Player, {
			Type = "Ultimate",
			AttackerId = hero.UnitId,
			HeroId = hero.HeroId,
			SpriteKey = hero.SpriteKey,
			Rarity = "UR",
			HeroNameThai = hero.NameThai,
			AttackType = hero.SkillAttackType or hero.AttackType,
			ProjectileStyle = hero.ProjectileStyle,
			WindupDuration = 0.42,
			HitStopDuration = 0.06,
			DefIgnore = defIgnore,
			UltimateNameThai = hero.UltimateNameThai or "Signature Ultimate",
			UltimateVfx = hero.UltimateVfx or "ShadowMonarchSlash",
			Element = hero.Element,
			Hits = hits,
			Heals = heals,
			Heroes = serializeUnits(session.Heroes),
		})
	else
		local primary = aliveEnemies[1]
		local isLinePierce = (hero.UltimateTargetType == "LinePierce")
		local dmg1, isCrit1, elemLabel1 = computeDamage(hero, primary, effectiveMult, session.Rng, 0, session.WaveElapsed, true, session.Heroes)
		local status1: string? = nil
		if dmg1 > 0 then
			applyDamageWithShield(primary, dmg1)
			status1 = applyHeroCombatPassivesOnHit(hero, primary, dmg1, isCrit1, false)
		end
		table.insert(hits, {
			TargetId = primary.UnitId,
			Damage = dmg1,
			IsCrit = isCrit1,
			ElementNote = elemLabel1,
			StatusText = status1,
			SkillLabel = isLinePierce and "PIERCE!" or "SKILL!",
			RemainingHP = primary.HP,
			MaxHP = primary.MaxHP,
		})

		if isLinePierce and #aliveEnemies >= 2 then
			local secondary = aliveEnemies[2]
			local dmg2, isCrit2, elemLabel2 = computeDamage(hero, secondary, effectiveMult * 0.85, session.Rng, 0, session.WaveElapsed, true, session.Heroes)
			local status2: string? = nil
			if dmg2 > 0 then
				applyDamageWithShield(secondary, dmg2)
				status2 = applyHeroCombatPassivesOnHit(hero, secondary, dmg2, isCrit2, false)
			end
			table.insert(hits, {
				TargetId = secondary.UnitId,
				Damage = dmg2,
				IsCrit = isCrit2,
				ElementNote = elemLabel2,
				StatusText = status2,
				SkillLabel = "PIERCE!",
				RemainingHP = secondary.HP,
				MaxHP = secondary.MaxHP,
			})
		end

		if hero.UltimateTargetType == "TeamHealAndStrike" then
			for _, ally in ipairs(session.Heroes) do
				if ally.HP > 0 then
					local healMult = ((ally.AntiHealTimer or 0) > 0) and 0.50 or 1.0
					local heal = math.floor(ally.MaxHP * 0.15 * healMult)
					ally.HP = math.min(ally.MaxHP, ally.HP + heal)
					table.insert(heals, {
						TargetId = ally.UnitId,
						Amount = heal,
						RemainingHP = ally.HP,
					})
				end
			end
		end

		if hero.ActiveGearSet == "ArcaneMystic" then
			hero.Energy = math.min(100, hero.Energy + 15)
		end

		BattleEvent:FireClient(session.Player, {
			Type = "ActiveSkill",
			AttackerId = hero.UnitId,
			HeroId = hero.HeroId,
			SpriteKey = hero.SpriteKey,
			Rarity = hero.Rarity or "SR",
			HeroNameThai = hero.NameThai,
			AttackType = hero.SkillAttackType or hero.AttackType,
			ProjectileStyle = hero.ProjectileStyle,
			IsLinePierce = isLinePierce,
			WindupDuration = 0.14,
			SkillNameThai = hero.UltimateNameThai or "Active Skill",
			Element = hero.Element,
			Hits = hits,
			Heals = heals,
			Heroes = serializeUnits(session.Heroes),
		})
	end
end

local function startBattleLoop(player: Player)
	local DataAPI = getDataAPI()
	if not DataAPI then
		return
	end
	local profile = DataAPI.WaitForProfile(player)
	if not profile then
		return
	end

	local session: BattleSession = {
		Player = player,
		Mode = "Endless",
		RaidElement = "Fire",
		RaidDifficulty = "Normal",
		Wave = 1,
		WaveElapsed = 0,
		IsPaused = false,
		Speed = profile.Settings.Speed or 1,
		AutoBattle = profile.Settings.AutoBattle ~= false,
		Heroes = buildHeroUnits(profile),
		Enemies = {},
		Active = true,
		Rng = Random.new(),
	}
	session.Enemies = spawnWaveEnemies(session)
	Sessions[player.UserId] = session

	sendWaveStart(session)

	task.spawn(function()
		local TICK = 0.1
		while session.Active and player.Parent == Players do
			task.wait(TICK)
			if session.IsPaused then
				continue
			end

			local dt = TICK * session.Speed
			session.WaveElapsed += dt
			local aliveHeroes = getAliveUnits(session.Heroes)
			local aliveEnemies = getAliveUnits(session.Enemies)

			if #aliveEnemies == 0 then
				-- รอจังหวะสั้นๆ ให้โปรเจกไทล์/การพุ่งฟันครั้งสุดท้ายชนเป้าและแสดงตัวเลขดาเมจฝั่ง Client ให้จบสมบูรณ์ก่อนเปลี่ยนคลื่น
				task.wait(0.42 / math.max(1, session.Speed))
				if session.Mode == "ElementalRaid" then
					local rElem = session.RaidElement
					local bossDef = BossConfig.Bosses[rElem] or BossConfig.Bosses.Fire
					local loot = BossConfig.GetWaveLoot(rElem, session.Wave)

					DataAPI.AddRewards(player, loot.Gold, loot.Gems, 0)
					DataAPI.AddProgressionDrops(player, rElem, loot.Stones, loot.TraitTokens)
					local curProfile = DataAPI.GetProfile(player)
					if curProfile then
						curProfile.StarFragments = (curProfile.StarFragments or 0) + loot.StarFragments
					end

					local droppedTplId: string? = nil
					local dropNameThai: string? = nil
					local dropRarity: string? = nil
					if session.Rng:NextNumber() <= loot.RelicDropChance then
						droppedTplId = GearConfig.RollWaveDrop(session.Wave + 10, true, "Dungeon", session.Rng)
						if droppedTplId then
							DataAPI.AddGearDrop(player, droppedTplId)
							local tpl = GearConfig.GetTemplate(droppedTplId)
							if tpl then
								dropNameThai = tpl.NameThai
								dropRarity = tpl.Rarity
							end
						end
					end

					DataAPI.Sync(player)
					syncBossHud(session)

					NotifyClient:FireClient(
						player,
						string.format(
							"พิชิต %s Wave %d! +%d %s · +%d เพชร · +%d ทอง",
							bossDef.BossNameThai,
							session.Wave,
							loot.Stones,
							HeroConfig.ElementInfo[rElem].StoneNameThai,
							loot.Gems,
							loot.Gold
						),
						"RaidClear"
					)

					-- หยุดชั่วคราวเพื่อให้ผู้เล่นเลือก ท้าทาย Wave W+1 / ฟาร์มซ้ำ / เปลี่ยนบอส ใน Boss Victory Loot Modal
					session.IsPaused = true
					BattleEvent:FireClient(player, {
						Type = "BossVictoryLoot",
						Element = rElem,
						BossNameThai = bossDef.BossNameThai,
						RaidNameThai = bossDef.RaidNameThai,
						Wave = session.Wave,
						Stones = loot.Stones,
						Gems = loot.Gems,
						Gold = loot.Gold,
						TraitTokens = loot.TraitTokens,
						StarFragments = loot.StarFragments,
						GearDropThai = dropNameThai,
						GearDropRarity = dropRarity,
					})
					continue
				end

				local isBoss = (session.Wave % 5 == 0)
				local modeMod = getModeModifiers(session.Mode)
				local goldReward = math.floor((95 + session.Wave * 35) * (isBoss and 2.5 or 1.0) * modeMod.GoldMult)
				-- ปรับสมดุลเพชร: แจกเฉพาะเวฟบอสทุก 5 Wave (20 + โบนัสโหมด) เพื่อไม่ให้เก็บเพชรครบการันตี UR เร็วเกินไป
				local gemReward = isBoss and (20 + modeMod.GemBonus) or 0
				local expReward = math.floor((38 + session.Wave * 14) * (isBoss and 2.0 or 1.0))

				local currentProfile = DataAPI.GetProfile(player)
				if currentProfile then
					if session.Mode == "Endless" and session.Wave > currentProfile.HighestWave then
						currentProfile.HighestWave = session.Wave
					elseif session.Mode == "Campaign" and session.Wave >= currentProfile.CampaignStage then
						currentProfile.CampaignStage = session.Wave + 1
					end
				end

				DataAPI.AddRewards(player, goldReward, gemReward, expReward)

				if isBoss or session.Mode == "ElementalTrial" then
					local allElems: { HeroConfig.ElementType } = { "Fire", "Water", "Wind", "Light", "Dark" }
					local bonusElem = allElems[(session.Wave % #allElems) + 1]
					local stoneAmt = (session.Mode == "ElementalTrial") and (isBoss and 6 or 2) or 3
					DataAPI.AddProgressionDrops(player, bonusElem, stoneAmt, isBoss and 1 or 0)
				end

				-- Dungeon-Only Gear Drops: Regular Expedition/Campaign/Endless waves drop Coins/EXP/Gems ONLY!
				local dropNameThai: string? = nil
				if isDungeonGearMode(session.Mode) then
					local droppedTplId = GearConfig.RollWaveDrop(session.Wave, isBoss, session.Mode, session.Rng)
					if droppedTplId then
						DataAPI.AddGearDrop(player, droppedTplId)
						local tpl = GearConfig.GetTemplate(droppedTplId)
						if tpl then
							dropNameThai = tpl.NameThai
						end
					end
				end

				BattleEvent:FireClient(player, {
					Type = "WaveClear",
					Wave = session.Wave,
					Gold = goldReward,
					Gems = gemReward,
					Exp = expReward,
					GearDropThai = dropNameThai,
				})

				session.Wave += 1
				session.WaveElapsed = 0
				for _, h in ipairs(session.Heroes) do
					h.ArchangelReviveUsed = false
					h.InvulnTimer = 0
					h.ShieldHP = 0
					h.MaxShieldHP = 0
					if h.HP > 0 then
						h.HP = math.min(h.MaxHP, h.HP + math.floor(h.MaxHP * 0.25))
					else
						h.HP = math.floor(h.MaxHP * 0.4)
					end
				end
				task.wait(1.0 / session.Speed)
				session.Enemies = spawnWaveEnemies(session)
				sendWaveStart(session)
				continue
			end

			if #aliveHeroes == 0 then
				if session.Mode == "ElementalRaid" then
					NotifyClient:FireClient(player, "Defeated in Elemental Raid — reviving squad!", "Warning")
				else
					NotifyClient:FireClient(player, string.format("Defeated at Wave %d — reviving squad!", session.Wave), "Warning")
					session.Wave = math.max(1, session.Wave - 1)
				end
				session.WaveElapsed = 0
				local latestProfile = DataAPI.GetProfile(player)
				if latestProfile then
					session.Heroes = buildHeroUnits(latestProfile)
				end
				task.wait(1.2)
				session.Enemies = spawnWaveEnemies(session)
				sendWaveStart(session)
				continue
			end

			-- Update Hero status timers (Buffs, DoTs, Debuffs)
			for _, hero in ipairs(aliveHeroes) do
				if (hero.InvulnTimer or 0) > 0 then
					hero.InvulnTimer = math.max(0, (hero.InvulnTimer or 0) - dt)
				end
				if (hero.CritBuffTimer or 0) > 0 then
					hero.CritBuffTimer = math.max(0, (hero.CritBuffTimer or 0) - dt)
				end
				if (hero.BurnTimer or 0) > 0 then
					hero.BurnTimer = math.max(0, (hero.BurnTimer or 0) - dt)
					if (hero.InvulnTimer or 0) <= 0 then
						local burnTick = math.max(1, math.floor((hero.BurnDps or 12) * dt))
						hero.HP = math.max(1, hero.HP - burnTick)
					end
				end
				if (hero.BleedTimer or 0) > 0 then
					hero.BleedTimer = math.max(0, (hero.BleedTimer or 0) - dt)
					if (hero.InvulnTimer or 0) <= 0 then
						local bleedTick = math.max(1, math.floor((hero.BleedDps or 10) * dt))
						hero.HP = math.max(1, hero.HP - bleedTick)
					end
				end
				if (hero.StunTimer or 0) > 0 then hero.StunTimer = math.max(0, (hero.StunTimer or 0) - dt) end
				if (hero.SlowTimer or 0) > 0 then hero.SlowTimer = math.max(0, (hero.SlowTimer or 0) - dt) end
				if (hero.BlindTimer or 0) > 0 then hero.BlindTimer = math.max(0, (hero.BlindTimer or 0) - dt) end
				if (hero.SilenceTimer or 0) > 0 then hero.SilenceTimer = math.max(0, (hero.SilenceTimer or 0) - dt) end
				if (hero.DefBreakTimer or 0) > 0 then hero.DefBreakTimer = math.max(0, (hero.DefBreakTimer or 0) - dt) end
				if (hero.ArmorBreakTimer or 0) > 0 then hero.ArmorBreakTimer = math.max(0, (hero.ArmorBreakTimer or 0) - dt) end
				if (hero.AntiHealTimer or 0) > 0 then hero.AntiHealTimer = math.max(0, (hero.AntiHealTimer or 0) - dt) end
			end

			-- Update Enemy status timers (Burn, Bleed, Armor Break, Stun)
			for _, enemy in ipairs(aliveEnemies) do
				if (enemy.BurnTimer or 0) > 0 then
					enemy.BurnTimer = math.max(0, (enemy.BurnTimer or 0) - dt)
					local burnTick = math.max(1, math.floor((enemy.BurnDps or 12) * dt))
					applyDamageWithShield(enemy, burnTick)
				end
				if (enemy.BleedTimer or 0) > 0 and enemy.HP > 0 then
					enemy.BleedTimer = math.max(0, (enemy.BleedTimer or 0) - dt)
					local bleedTick = math.max(1, math.floor((enemy.BleedDps or 10) * dt))
					applyDamageWithShield(enemy, bleedTick)
				end
				if (enemy.ArmorBreakTimer or 0) > 0 then
					enemy.ArmorBreakTimer = math.max(0, (enemy.ArmorBreakTimer or 0) - dt)
				end
				if (enemy.StunTimer or 0) > 0 then
					enemy.StunTimer = math.max(0, (enemy.StunTimer or 0) - dt)
				end
			end

			for _, hero in ipairs(aliveHeroes) do
				if (hero.StunTimer or 0) > 0 then
					continue
				end
				if session.AutoBattle and hero.Energy >= 100 and (hero.SilenceTimer or 0) <= 0 then
					castHeroUltimate(session, hero)
					syncBossHud(session)
					continue
				end

				local slowMult = ((hero.SlowTimer or 0) > 0) and 0.75 or 1.0
				local spdMult = slowMult
				local heroPassive = hero.UniquePassiveId
				-- Low-HP ATK Speed boost (+35% ATK Speed when HP < 50%)
				if heroPassive and PASSIVE_GROUPS.LowHpDrainSpeed[heroPassive] and (hero.HP / math.max(1, hero.MaxHP)) < 0.50 then
					spdMult *= 1.35
				end
				-- Stacking Authority (+5% SPD per stack, max 5)
				if heroPassive and PASSIVE_GROUPS.StackingArmorBreak[heroPassive] and (hero.RulerStacks or 0) > 0 then
					spdMult *= (1 + math.min(5, hero.RulerStacks or 0) * 0.05)
				end
				local cooldown = math.max(0.38, 1.35 - ((hero.SPD * spdMult) / 220))
				hero.AttackTimer += dt
				if hero.AttackTimer >= cooldown then
					hero.AttackTimer = 0
					local targets = getAliveUnits(session.Enemies)
					if #targets > 0 then
						local target = targets[1]
						hero.BasicAttackCount = (hero.BasicAttackCount or 0) + 1
						local basicMult = 1.0
						local statusNote: string? = nil

						-- Every 3rd basic attack empowered (+45% DMG & +15% CRIT Rate for 4s)
						local thirdTag = heroPassive and PASSIVE_GROUPS.ThirdBasicEmpower[heroPassive] or nil
						if thirdTag and ((hero.BasicAttackCount or 0) % 3 == 0) then
							basicMult = 1.45
							hero.CritBuffTimer = 4.0
							hero.CritBuffAdd = 0.15
							statusNote = thirdTag
						end

						local dmg, isCrit, elemLabel = computeDamage(hero, target, basicMult, session.Rng, 0, session.WaveElapsed, false, session.Heroes)
						if dmg > 0 then
							applyDamageWithShield(target, dmg)
							local passiveTag = applyHeroCombatPassivesOnHit(hero, target, dmg, isCrit, true)
							if passiveTag and not statusNote then
								statusNote = passiveTag
							end
						end
						hero.Energy = math.min(100, hero.Energy + math.floor(22 * (hero.EnergyRegenMult or 1.0) + 0.5))

						BattleEvent:FireClient(player, {
							Type = "Attack",
							AttackerId = hero.UnitId,
							TargetId = target.UnitId,
							AttackType = hero.AttackType,
							ProjectileStyle = hero.ProjectileStyle,
							Element = hero.Element,
							WindupDuration = 0.20,
							HitStopDuration = 0.06,
							Damage = dmg,
							IsCrit = isCrit,
							ElementNote = elemLabel,
							StatusText = statusNote,
							RemainingHP = target.HP,
							MaxHP = target.MaxHP,
							AttackerEnergy = math.floor(hero.Energy),
						})
						syncBossHud(session)
					end
				end
			end

			for _, enemy in ipairs(getAliveUnits(session.Enemies)) do
				if (enemy.StunTimer or 0) > 0 then
					continue
				end
				local cooldown = math.max(0.75, 1.85 - (enemy.SPD / 240))
				enemy.AttackTimer += dt
				if enemy.AttackTimer >= cooldown then
					enemy.AttackTimer = 0
					local targets = getAliveUnits(session.Heroes)
					if #targets > 0 then
						-- ==================== 3-SKILL ELEMENTAL RAID BOSS AI ====================
						if enemy.IsElementalRaidBoss then
							local bDef = BossConfig.Bosses[enemy.Element] or BossConfig.Bosses.Fire
							enemy.BossTurnCount = (enemy.BossTurnCount or 0) + 1
							local gauge = enemy.BossGauge or 0

							if gauge >= 100 then
								enemy.BossGauge = 0
								BattleEvent:FireClient(player, {
									Type = "BossWarning",
									Element = enemy.Element,
									BossNameThai = bDef.BossNameThai,
									SkillNameThai = bDef.Skill3.NameThai,
								})
								task.wait(0.45 / math.max(1, session.Speed))

								local hits = {}
								for _, t in ipairs(getAliveUnits(session.Heroes)) do
									local dmg, isCrit, elemLabel = computeDamage(enemy, t, 2.35, session.Rng, 0, session.WaveElapsed, true, session.Heroes)
									local dealt = applyDamageWithShield(t, dmg)
									if dealt > 0 and canApplyDebuff(t, session.Rng) then
										if enemy.Element == "Fire" then
											t.BurnTimer = 4.0
											t.BurnDps = math.max(18, math.floor(enemy.ATK * 0.22))
										elseif enemy.Element == "Water" then
											t.SlowTimer = 4.0
										elseif enemy.Element == "Wind" then
											t.BlindTimer = 3.5
										elseif enemy.Element == "Light" then
											t.SilenceTimer = 2.5
										elseif enemy.Element == "Dark" then
											t.DefBreakTimer = 4.5
											t.AntiHealTimer = 4.5
										end
									end
									table.insert(hits, {
										TargetId = t.UnitId,
										Damage = dmg,
										IsCrit = isCrit,
										ElementNote = elemLabel,
										RemainingHP = t.HP,
										MaxHP = t.MaxHP,
									})
								end

								BattleEvent:FireClient(player, {
									Type = "BossUltimate",
									AttackerId = enemy.UnitId,
									Element = enemy.Element,
									BossNameThai = bDef.BossNameThai,
									SkillNameThai = bDef.Skill3.NameThai,
									Hits = hits,
									Heroes = serializeUnits(session.Heroes),
								})
								syncBossHud(session)
							elseif (enemy.BossTurnCount or 0) % 3 == 0 then
								enemy.BossGauge = math.min(100, gauge + 32)
								local skillTargets: { CombatUnit } = targets
								if enemy.Element == "Water" then
									local front = {}
									for _, u in ipairs(targets) do
										if u.SlotIndex <= 2 then table.insert(front, u) end
									end
									if #front > 0 then skillTargets = front end
								elseif enemy.Element == "Wind" then
									local back = {}
									for _, u in ipairs(targets) do
										if u.SlotIndex >= 3 then table.insert(back, u) end
									end
									if #back > 0 then skillTargets = back end
								elseif enemy.Element == "Light" then
									local highest = targets[1]
									for _, u in ipairs(targets) do
										if u.ATK > highest.ATK then highest = u end
									end
									skillTargets = { highest }
								end

								local hits = {}
								for _, t in ipairs(skillTargets) do
									local dmg, isCrit, elemLabel = computeDamage(enemy, t, 1.45, session.Rng, 0, session.WaveElapsed, true, session.Heroes)
									local dealt = applyDamageWithShield(t, dmg)
									if dealt > 0 and canApplyDebuff(t, session.Rng) then
										if enemy.Element == "Fire" then
											t.BurnTimer = 3.0
											t.BurnDps = math.max(14, math.floor(enemy.ATK * 0.16))
										elseif enemy.Element == "Water" then
											t.SlowTimer = 3.5
										elseif enemy.Element == "Wind" then
											t.BlindTimer = 3.0
										elseif enemy.Element == "Light" then
											t.SilenceTimer = 2.5
										elseif enemy.Element == "Dark" then
											t.DefBreakTimer = 4.0
											t.AntiHealTimer = 4.0
										end
									end
									table.insert(hits, {
										TargetId = t.UnitId,
										Damage = dmg,
										IsCrit = isCrit,
										ElementNote = elemLabel,
										RemainingHP = t.HP,
										MaxHP = t.MaxHP,
									})
								end
								if enemy.Element == "Light" then
									local shieldVal = math.floor(enemy.MaxHP * 0.15)
									enemy.ShieldHP = shieldVal
									enemy.MaxShieldHP = shieldVal
								end

								BattleEvent:FireClient(player, {
									Type = "BossSkill",
									AttackerId = enemy.UnitId,
									Element = enemy.Element,
									BossNameThai = bDef.BossNameThai,
									SkillNameThai = bDef.Skill2.NameThai,
									ShieldHP = enemy.ShieldHP or 0,
									Hits = hits,
									Heroes = serializeUnits(session.Heroes),
								})
								syncBossHud(session)
							else
								enemy.BossGauge = math.min(100, gauge + 24)
								local target = selectHeroTargetWithTaunt(targets, session.Rng)
								local dmg, isCrit, elemLabel = computeDamage(enemy, target, 1.0, session.Rng, 0, session.WaveElapsed, false, session.Heroes)
								applyDamageWithShield(target, dmg)
								target.Energy = math.min(100, target.Energy + math.floor(12 * (target.EnergyRegenMult or 1.0) + 0.5))

								BattleEvent:FireClient(player, {
									Type = "Attack",
									AttackerId = enemy.UnitId,
									TargetId = target.UnitId,
									AttackType = enemy.AttackType,
									ProjectileStyle = enemy.ProjectileStyle,
									Element = enemy.Element,
									WindupDuration = 0.22,
									HitStopDuration = 0.06,
									Damage = dmg,
									IsCrit = isCrit,
									ElementNote = elemLabel,
									RemainingHP = target.HP,
									MaxHP = target.MaxHP,
									TargetEnergy = math.floor(target.Energy),
								})
								syncBossHud(session)
							end
						else
							local target = selectHeroTargetWithTaunt(targets, session.Rng)
							local dmg, isCrit, elemLabel = computeDamage(enemy, target, 1.0, session.Rng, 0, session.WaveElapsed, false, session.Heroes)
							applyDamageWithShield(target, dmg)
							target.Energy = math.min(100, target.Energy + math.floor(12 * (target.EnergyRegenMult or 1.0) + 0.5))

							BattleEvent:FireClient(player, {
								Type = "Attack",
								AttackerId = enemy.UnitId,
								TargetId = target.UnitId,
								AttackType = enemy.AttackType,
								ProjectileStyle = enemy.ProjectileStyle,
								Element = enemy.Element,
								WindupDuration = 0.20,
								HitStopDuration = 0.06,
								Damage = dmg,
								IsCrit = isCrit,
								ElementNote = elemLabel,
								RemainingHP = target.HP,
								MaxHP = target.MaxHP,
								TargetEnergy = math.floor(target.Energy),
							})
						end
					end
				end
			end
		end
	end)
end

BattleCommand.OnServerEvent:Connect(function(player: Player, payload: any)
	local session = Sessions[player.UserId]
	if not session or type(payload) ~= "table" then
		return
	end

	local cmd = payload.Command
	if cmd == "TogglePause" then
		session.IsPaused = not session.IsPaused
		BattleEvent:FireClient(player, { Type = "StateSync", IsPaused = session.IsPaused, Speed = session.Speed, AutoBattle = session.AutoBattle })
	elseif cmd == "CycleSpeed" then
		session.Speed = (session.Speed == 1) and 2 or ((session.Speed == 2) and 3 or 1)
		local DataAPI = getDataAPI()
		local profile = DataAPI and DataAPI.GetProfile(player)
		if profile then
			profile.Settings.Speed = session.Speed
		end
		BattleEvent:FireClient(player, { Type = "StateSync", IsPaused = session.IsPaused, Speed = session.Speed, AutoBattle = session.AutoBattle })
	elseif cmd == "ToggleAuto" then
		session.AutoBattle = not session.AutoBattle
		local DataAPI = getDataAPI()
		local profile = DataAPI and DataAPI.GetProfile(player)
		if profile then
			profile.Settings.AutoBattle = session.AutoBattle
		end
		BattleEvent:FireClient(player, { Type = "StateSync", IsPaused = session.IsPaused, Speed = session.Speed, AutoBattle = session.AutoBattle })
	elseif cmd == "CastUltimate" and type(payload.SlotIndex) == "number" then
		local hero = session.Heroes[payload.SlotIndex]
		if hero then
			castHeroUltimate(session, hero)
		end
	elseif cmd == "SwitchMode" and (
		payload.Mode == "Endless"
		or payload.Mode == "Campaign"
		or payload.Mode == "Dungeon"
		or payload.Mode == "ElementalTrial"
		or payload.Mode == "VoidTower"
	) then
		session.IsPaused = false
		session.Mode = payload.Mode
		session.Wave = 1
		session.WaveElapsed = 0
		local DataAPI = getDataAPI()
		local profile = DataAPI and DataAPI.GetProfile(player)
		if profile then
			session.Heroes = buildHeroUnits(profile)
		end
		session.Enemies = spawnWaveEnemies(session)
		sendWaveStart(session)
		local modInfo = getModeModifiers(session.Mode)
		NotifyClient:FireClient(player, "Switched Mode: " .. modInfo.ModeNameThai, "Info")
	elseif cmd == "StartElementalRaid" and type(payload.Element) == "string" and BossConfig.Bosses[payload.Element] then
		local targetWave = math.clamp(math.floor(tonumber(payload.Wave) or 1), 1, 200)
		session.IsPaused = false
		session.Mode = "ElementalRaid"
		session.RaidElement = payload.Element
		session.Wave = targetWave
		session.WaveElapsed = 0
		local DataAPI = getDataAPI()
		local profile = DataAPI and DataAPI.GetProfile(player)
		if profile then
			session.Heroes = buildHeroUnits(profile)
		end
		session.Enemies = spawnWaveEnemies(session)
		sendWaveStart(session)
		local bossDef = BossConfig.Bosses[payload.Element]
		NotifyClient:FireClient(player, string.format("เข้าท้าทาย %s (Wave %d)!", bossDef.BossNameThai, targetWave), "Raid")
	end
end)

ManageHeroOrGearFn.OnServerInvoke = function(player: Player, action: any, payload: any)
	local DataAPI = getDataAPI()
	if not DataAPI then
		return { Success = false, Message = "ระบบยังไม่พร้อม" }
	end
	local profile = DataAPI.WaitForProfile(player)
	if not profile then
		return { Success = false, Message = "ไม่พบข้อมูลผู้เล่น" }
	end

	local function refreshSessionSquad()
		local session = Sessions[player.UserId]
		if session then
			session.Heroes = buildHeroUnits(profile)
			sendWaveStart(session)
		end
	end

	if action == "AutoEquipBestTeam" then
		local bestSquad, totalCP = TeamOptimizer.AutoEquipBestTeam(profile.OwnedHeroes, profile.GearInventory)
		profile.EquippedSquad = bestSquad
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("จัดตัวที่ดีที่สุดสำเร็จ! พลังรบรวม %d CP", totalCP),
			TotalCP = totalCP,
		}
	elseif action == "AutoEquipBestGear" and type(payload) == "table" and type(payload.HeroId) == "string" then
		if not profile.OwnedHeroes[payload.HeroId] then
			return { Success = false, Message = "คุณยังไม่มีฮีโร่ตัวนี้" }
		end
		local changed = TeamOptimizer.AutoEquipBestGearForHero(payload.HeroId, profile.GearInventory, true)
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = changed > 0 and string.format("สวมใส่อุปกรณ์ที่ดีที่สุดแล้ว (%d ชิ้น)", changed) or "สวมใส่อุปกรณ์ที่ดีที่สุดอยู่แล้ว",
		}
	elseif action == "RerollTrait" and type(payload) == "table" and type(payload.HeroId) == "string" then
		local owned = profile.OwnedHeroes[payload.HeroId]
		if not owned then
			return { Success = false, Message = "ไม่พบฮีโร่ตัวนี้" }
		end
		if (profile.TraitTokens or 0) < 1 then
			return { Success = false, Message = "หินสุ่มนิสัยไม่พอ (ฟาร์มได้จากโหมดเรดธาตุ)" }
		end
		profile.TraitTokens -= 1
		local rolled = HeroConfig.RollRandomTrait()
		owned.TraitId = rolled.Id
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			TraitId = rolled.Id,
			Message = string.format("สุ่มนิสัยใหม่สำเร็จ: [%s] (%s)", rolled.NameThai, rolled.DescThai),
		}
	elseif action == "UpgradeHeroStar" and type(payload) == "table" and type(payload.HeroId) == "string" then
		local owned = profile.OwnedHeroes[payload.HeroId]
		local def = HeroConfig.GetHero(payload.HeroId)
		if not owned or not def then
			return { Success = false, Message = "ไม่พบฮีโร่ตัวนี้" }
		end
		local req = HeroConfig.GetStarUpgradeRequirement(owned.Stars, def.Rarity)
		if not req then
			return { Success = false, Message = "ฮีโร่ตัวนี้อัปดาวถึงระดับสูงสุด 6★ แล้ว" }
		end
		if (owned.Copies or 0) < req.CopiesNeeded then
			return { Success = false, Message = string.format("ร่างซ้ำไม่พอ (ต้องการ %d ร่างซ้ำ)", req.CopiesNeeded) }
		end
		if (profile.StarFragments or 0) < req.StarFragmentsNeeded then
			return { Success = false, Message = string.format("เศษดาวไม่พอ (ต้องการ %d เศษดาว)", req.StarFragmentsNeeded) }
		end
		owned.Copies -= req.CopiesNeeded
		profile.StarFragments -= req.StarFragmentsNeeded
		owned.Stars = req.NextStar
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("อัปดาว %s ขึ้นสู่ระดับ ★%d สำเร็จ!", def.NameThai, owned.Stars),
		}
	elseif action == "SalvageHeroCopy" and type(payload) == "table" and type(payload.HeroId) == "string" then
		local owned = profile.OwnedHeroes[payload.HeroId]
		local def = HeroConfig.GetHero(payload.HeroId)
		if not owned or not def or (owned.Copies or 0) < 1 then
			return { Success = false, Message = "ไม่มีร่างซ้ำสำหรับย่อย" }
		end
		local rInfo = HeroConfig.RarityInfo[def.Rarity]
		owned.Copies -= 1
		profile.SoulShards = (profile.SoulShards or 0) + rInfo.SalvageSoulShards
		profile.StarFragments = (profile.StarFragments or 0) + rInfo.SalvageStarFragments
		DataAPI.Sync(player)
		return {
			Success = true,
			Message = string.format("ย่อยร่างซ้ำสำเร็จ! +%d เศษวิญญาณ · +%d เศษดาว", rInfo.SalvageSoulShards, rInfo.SalvageStarFragments),
		}
	elseif action == "LevelUpHero" and type(payload) == "table" and type(payload.HeroId) == "string" then
		local owned = profile.OwnedHeroes[payload.HeroId]
		local def = HeroConfig.GetHero(payload.HeroId)
		if not owned or not def then
			return { Success = false, Message = "ไม่พบฮีโร่ตัวนี้" }
		end
		local cap = owned.LevelCap or 20
		if owned.Level >= cap then
			return { Success = false, Message = string.format("ติดเพดาน Lv.%d กรุณาปลดลิมิตด้วย%s", cap, HeroConfig.ElementInfo[def.Element].StoneNameThai) }
		end
		local cost = HeroConfig.GetHeroLevelUpGoldCost(owned.Level)
		if profile.Gold < cost then
			return { Success = false, Message = string.format("ทองไม่พอ (ต้องการ %d ทอง)", cost) }
		end
		profile.Gold -= cost
		owned.Level += 1
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("อัปเลเวล %s เป็น Lv.%d สำเร็จ!", def.NameThai, owned.Level),
		}
	elseif action == "BreakthroughHero" and type(payload) == "table" and type(payload.HeroId) == "string" then
		local owned = profile.OwnedHeroes[payload.HeroId]
		local def = HeroConfig.GetHero(payload.HeroId)
		if not owned or not def then
			return { Success = false, Message = "ไม่พบฮีโร่ตัวนี้" }
		end
		local cap = owned.LevelCap or 20
		local req = HeroConfig.GetBreakthroughRequirement(cap, def.Element)
		if not req then
			return { Success = false, Message = "Max breakthrough cap reached (Lv.100)" }
		end
		if owned.Level < cap then
			return { Success = false, Message = string.format("ต้องอัปเลเวลถึง Lv.%d ก่อนปลดลิมิต", cap) }
		end
		local ownedStones = profile.ElementalStones[def.Element] or 0
		if ownedStones < req.StonesCost then
			return { Success = false, Message = string.format("%sไม่พอ (ต้องการ %d ชิ้น)", req.StoneNameThai, req.StonesCost) }
		end
		if profile.Gold < req.GoldCost then
			return { Success = false, Message = string.format("ทองไม่พอ (ต้องการ %d ทอง)", req.GoldCost) }
		end
		profile.Gold -= req.GoldCost
		profile.ElementalStones[def.Element] = ownedStones - req.StonesCost
		owned.LevelCap = req.ToCap
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("ปลดลิมิต %s สำเร็จ! ขยายเพดานเป็น Lv.%d", def.NameThai, owned.LevelCap),
		}
	elseif action == "ToggleAutoSalvage" then
		profile.Settings.AutoSalvageRSR = not (profile.Settings.AutoSalvageRSR ~= false)
		DataAPI.Sync(player)
		return {
			Success = true,
			Message = profile.Settings.AutoSalvageRSR and "เปิดย่อยตัวซ้ำ R/SR อัตโนมัติแล้ว" or "ปิดย่อยตัวซ้ำ R/SR อัตโนมัติแล้ว",
		}
	elseif action == "EquipGear" and type(payload) == "table" and type(payload.GearUid) == "string" and type(payload.HeroId) == "string" then
		if not profile.OwnedHeroes[payload.HeroId] then
			return { Success = false, Message = "คุณยังไม่มีฮีโร่ตัวนี้" }
		end
		local targetGear: GearConfig.GearInstance? = nil
		for _, g in ipairs(profile.GearInventory) do
			if g.Uid == payload.GearUid then
				targetGear = g
				break
			end
		end
		if not targetGear then
			return { Success = false, Message = "ไม่พบอุปกรณ์ในกระเป๋า" }
		end
		local tpl = GearConfig.GetTemplate(targetGear.TemplateId)
		if not tpl then
			return { Success = false, Message = "ข้อมูลอุปกรณ์ไม่ถูกต้อง" }
		end
		-- ถอดอุปกรณ์เดิมในช่องเดียวกันของฮีโร่เป้าหมาย
		for _, g in ipairs(profile.GearInventory) do
			if g.EquippedHeroId == payload.HeroId and g.Uid ~= targetGear.Uid then
				local otherTpl = GearConfig.GetTemplate(g.TemplateId)
				if otherTpl and otherTpl.Slot == tpl.Slot then
					g.EquippedHeroId = nil
				end
			end
		end
		targetGear.EquippedHeroId = payload.HeroId
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("สวมใส่ %s (%s) เรียบร้อยแล้ว", tpl.NameThai, GearConfig.SlotInfo[tpl.Slot].ShortThai),
		}
	elseif action == "UnequipGear" and type(payload) == "table" and type(payload.GearUid) == "string" then
		for _, g in ipairs(profile.GearInventory) do
			if g.Uid == payload.GearUid then
				g.EquippedHeroId = nil
				DataAPI.Sync(player)
				refreshSessionSquad()
				return { Success = true, Message = "ถอดอุปกรณ์เรียบร้อยแล้ว" }
			end
		end
		return { Success = false, Message = "ไม่พบอุปกรณ์ในกระเป๋า" }
	elseif action == "LimitBreakGear" and type(payload) == "table" and type(payload.GearUid) == "string" then
		local targetGear: GearConfig.GearInstance? = nil
		for _, g in ipairs(profile.GearInventory) do
			if g.Uid == payload.GearUid then
				targetGear = g
				break
			end
		end
		if not targetGear then
			return { Success = false, Message = "ไม่พบอุปกรณ์ในกระเป๋า" }
		end
		local tpl = GearConfig.GetTemplate(targetGear.TemplateId)
		if not tpl then
			return { Success = false, Message = "ข้อมูลอุปกรณ์ไม่ถูกต้อง" }
		end
		if (targetGear.Level or 0) < GearConfig.LimitBreakLevel then
			return { Success = false, Message = string.format("ต้องตีบวกถึง +%d ก่อนปลดลิมิต", GearConfig.LimitBreakLevel) }
		end
		if targetGear.LimitBroken then
			return { Success = false, Message = "อุปกรณ์ชิ้นนี้ปลดลิมิตแล้ว" }
		end
		local reqCopies = GearConfig.GetLimitBreakReq(tpl.Rarity)
		local dupIndices: { number } = {}
		for idx, g in ipairs(profile.GearInventory) do
			if g.Uid ~= targetGear.Uid and g.TemplateId == targetGear.TemplateId and g.EquippedHeroId == nil then
				table.insert(dupIndices, idx)
				if #dupIndices >= reqCopies then
					break
				end
			end
		end
		if #dupIndices < reqCopies then
			return {
				Success = false,
				Message = string.format("ชิ้นซ้ำที่ไม่ได้สวมใส่ไม่พอ (ต้องการ %d ชิ้น · มี %d)", reqCopies, #dupIndices),
			}
		end
		-- ลบชิ้นซ้ำจากด้านหลังเพื่อไม่ให้ index เคลื่อน
		for i = #dupIndices, 1, -1 do
			table.remove(profile.GearInventory, dupIndices[i])
		end
		targetGear.LimitBroken = true
		DataAPI.Sync(player)
		refreshSessionSquad()
		return {
			Success = true,
			Message = string.format("ปลดลิมิต %s สำเร็จ! ตีบวกต่อได้ถึง +%d", tpl.NameThai, GearConfig.MaxGearLevel),
		}
	elseif (action == "EnhanceGear" or action == "UpgradeGear") and type(payload) == "table" and type(payload.GearUid) == "string" then
		for _, gear in ipairs(profile.GearInventory) do
			if gear.Uid == payload.GearUid then
				local lv = gear.Level or 0
				if lv >= GearConfig.MaxGearLevel then
					return { Success = false, Message = string.format("อุปกรณ์ตีบวกถึงระดับสูงสุด +%d แล้ว", GearConfig.MaxGearLevel) }
				end
				if lv >= GearConfig.LimitBreakLevel and not gear.LimitBroken then
					local tpl = GearConfig.GetTemplate(gear.TemplateId)
					local req = tpl and GearConfig.GetLimitBreakReq(tpl.Rarity) or 3
					return { Success = false, Message = string.format("ติดเพดาน +%d! ต้องใช้ชิ้นซ้ำ %d ชิ้นปลดลิมิตก่อน", GearConfig.LimitBreakLevel, req) }
				end
				local cost = GearConfig.GetEnhanceCostGems(gear)
				if profile.Gems < cost then
					return { Success = false, Message = string.format("เพชรไม่พอ (ต้องการ %d เพชร)", cost) }
				end
				local rate = GearConfig.GetEnhanceSuccessRate(gear)
				profile.Gems -= cost
				local rng = Random.new()
				local succeeded = (rng:NextNumber() * 100) <= rate
				if succeeded then
					gear.Level = lv + 1
					DataAPI.Sync(player)
					refreshSessionSquad()
					return {
						Success = true,
						Succeeded = true,
						NewLevel = gear.Level,
						Message = string.format("ตีบวกสำเร็จ! เพิ่มระดับเป็น +%d (-%d เพชร)", gear.Level, cost),
					}
				else
					DataAPI.Sync(player)
					return {
						Success = true,
						Succeeded = false,
						NewLevel = lv,
						Message = string.format("ตีบวกไม่ติด! (-%d เพชร · คงระดับ +%d)", cost, lv),
					}
				end
			end
		end
		return { Success = false, Message = "ไม่พบอุปกรณ์ในกระเป๋า" }
	elseif action == "SetHeroInSquad" and type(payload) == "table" then
		local slotIdxArg = tonumber(payload.SlotIndex)
		if slotIdxArg then
			local slotIdx = math.clamp(math.floor(slotIdxArg), 1, 4)
			if payload.Remove == true then
				if #profile.EquippedSquad <= 1 then
					return { Success = false, Message = "Must keep at least 1 hero in squad!" }
				end
				if slotIdx <= #profile.EquippedSquad then
					table.remove(profile.EquippedSquad, slotIdx)
				end
				DataAPI.Sync(player)
				refreshSessionSquad()
				return { Success = true, Message = "Removed hero from Slot " .. tostring(slotIdx) }
			elseif type(payload.HeroId) == "string" then
				local heroId = payload.HeroId
				if not profile.OwnedHeroes[heroId] then
					return { Success = false, Message = "Hero not owned!" }
				end
				local existingIdx = table.find(profile.EquippedSquad, heroId)
				if existingIdx then
					if existingIdx ~= slotIdx then
						if slotIdx <= #profile.EquippedSquad then
							local temp = profile.EquippedSquad[slotIdx]
							profile.EquippedSquad[slotIdx] = heroId
							profile.EquippedSquad[existingIdx] = temp
						else
							table.remove(profile.EquippedSquad, existingIdx)
							table.insert(profile.EquippedSquad, heroId)
						end
					end
				else
					if slotIdx <= #profile.EquippedSquad then
						profile.EquippedSquad[slotIdx] = heroId
					else
						table.insert(profile.EquippedSquad, heroId)
					end
				end
				DataAPI.Sync(player)
				refreshSessionSquad()
				return { Success = true, Message = "Updated Squad Slot " .. tostring(slotIdx) }
			end
		elseif type(payload.HeroId) == "string" then
			local heroId = payload.HeroId
			if not profile.OwnedHeroes[heroId] then
				return { Success = false, Message = "ไม่พบฮีโร่ตัวนี้" }
			end
			local idx = table.find(profile.EquippedSquad, heroId)
			if idx then
				if #profile.EquippedSquad > 1 then
					table.remove(profile.EquippedSquad, idx)
				end
			else
				if #profile.EquippedSquad < 4 then
					table.insert(profile.EquippedSquad, heroId)
				else
					profile.EquippedSquad[4] = heroId
				end
			end
			DataAPI.Sync(player)
			refreshSessionSquad()
			return { Success = true, Message = "อัปเดตการจัดทีมเรียบร้อยแล้ว" }
		end
	end

	return { Success = false, Message = "คำสั่งไม่ถูกต้อง" }
end

Players.PlayerAdded:Connect(function(player: Player)
	task.spawn(startBattleLoop, player)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	local session = Sessions[player.UserId]
	if session then
		session.Active = false
		Sessions[player.UserId] = nil
	end
end)

for _, player in ipairs(Players:GetPlayers()) do
	if not Sessions[player.UserId] then
		task.spawn(startBattleLoop, player)
	end
end
`;
