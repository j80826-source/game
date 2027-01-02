// === [模組 1A] 外掛圖檔路徑清單 (External Assets Manifest) ===
// 所有圖片已解碼為獨立 PNG/JPG 檔存放於 ./assets/。
// 若需替換美術圖，直接覆蓋對應路徑圖檔即可，無需修改程式碼。

const SHOPKEEPER_IMG = "./assets/ui/shopkeeper.jpeg";
const FRLG_OW_BASE_URI = "./assets/hero/ow_base.png?v=20270101";
const FRLG_BACK_MALE_URI = "./assets/hero/back_male.png";
const FRLG_BACK_FEMALE_URI = "./assets/hero/back_female.png";

const FRLG_CLASS_OW_URIS = {
  "explorer": "./assets/hero/class_ow/explorer.png?v=20270101",
  "mage": "./assets/hero/class_ow/mage.png?v=20270101",
  "warrior": "./assets/hero/class_ow/warrior.png?v=20270101",
  "rogue": "./assets/hero/class_ow/rogue.png?v=20270101",
  "cleric": "./assets/hero/class_ow/cleric.png?v=20270101",
  "gunner": "./assets/hero/class_ow/gunner.png?v=20270101"
};

const FRLG_CLASS_BACK_MALE_URIS = {
  "explorer": "./assets/hero/class_back_male/explorer.png",
  "mage": "./assets/hero/class_back_male/mage.png",
  "warrior": "./assets/hero/class_back_male/warrior.png",
  "rogue": "./assets/hero/class_back_male/rogue.png",
  "cleric": "./assets/hero/class_back_male/cleric.png",
  "gunner": "./assets/hero/class_back_male/gunner.png"
};

const FRLG_CLASS_BACK_FEMALE_URIS = {
  "warrior": "./assets/hero/class_back_female/warrior.png",
  "rogue": "./assets/hero/class_back_female/rogue.png",
  "cleric": "./assets/hero/class_back_female/cleric.png",
  "gunner": "./assets/hero/class_back_female/gunner.png"
};

const FRLG_WEAPON_URIS = {
  "Common_01_Staff_ForestWood": "./assets/hero/weapons/Common_01_Staff_ForestWood.png",
  "Common_02_Sword_IronBroad": "./assets/hero/weapons/Common_02_Sword_IronBroad.png",
  "Common_04_Daggers_IronTwin": "./assets/hero/weapons/Common_04_Daggers_IronTwin.png",
  "Common_05_Katana_SteelBlade": "./assets/hero/weapons/Common_05_Katana_SteelBlade.png",
  "Rare_01_Staff_TidePearl": "./assets/hero/weapons/Rare_01_Staff_TidePearl.png",
  "Rare_02_Sword_FrostRune": "./assets/hero/weapons/Rare_02_Sword_FrostRune.png",
  "Rare_04_Daggers_VenomFang": "./assets/hero/weapons/Rare_04_Daggers_VenomFang.png",
  "Rare_05_Katana_ThunderViolet": "./assets/hero/weapons/Rare_05_Katana_ThunderViolet.png",
  "SSR_01_Staff_AstralGalaxy": "./assets/hero/weapons/SSR_01_Staff_AstralGalaxy.png",
  "SSR_02_Sword_MagmaDragon": "./assets/hero/weapons/SSR_02_Sword_MagmaDragon.png",
  "SSR_03_Gun_VoidDragon": "./assets/hero/weapons/SSR_03_Gun_VoidDragon.png",
  "SSR_04_Daggers_SeraphRune_PixelFix": "./assets/hero/weapons/SSR_04_Daggers_SeraphRune_PixelFix.png",
  "SSR_05_Katana_SolarFlame": "./assets/hero/weapons/SSR_05_Katana_SolarFlame.png",
  "W02_Staff_CelestialRuby": "./assets/hero/weapons/W02_Staff_CelestialRuby.png",
  "W04_Sword_MithrilRune": "./assets/hero/weapons/W04_Sword_MithrilRune.png",
  "W05_Gun_BrassFlintlock": "./assets/hero/weapons/W05_Gun_BrassFlintlock.png",
  "W06_Gun_MithrilRevolver": "./assets/hero/weapons/W06_Gun_MithrilRevolver.png",
  "W07_Daggers_ShadowSteel": "./assets/hero/weapons/W07_Daggers_ShadowSteel.png",
  "W08_Daggers_EmeraldFang": "./assets/hero/weapons/W08_Daggers_EmeraldFang.png",
  "W09_Katana_SilverUchigatana": "./assets/hero/weapons/W09_Katana_SilverUchigatana.png",
  "W10_Katana_CrimsonGuren": "./assets/hero/weapons/W10_Katana_CrimsonGuren.png",
  "W11_Daggers_CrimsonMoon": "./assets/hero/weapons/W11_Daggers_CrimsonMoon.png",
  "W12_Daggers_FrostCrystal": "./assets/hero/weapons/W12_Daggers_FrostCrystal.png",
  "SSR_06_Daggers_StarShadow": "./assets/hero/weapons/SSR_06_Daggers_StarShadow.png",
  "W13_Sword_SylvanKnight": "./assets/hero/weapons/W13_Sword_SylvanKnight.png",
  "W14_Sword_TideAzure": "./assets/hero/weapons/W14_Sword_TideAzure.png",
  "SSR_07_Sword_Dawnbreaker": "./assets/hero/weapons/SSR_07_Sword_Dawnbreaker.png",
  "W15_Staff_ArcaneVine": "./assets/hero/weapons/W15_Staff_ArcaneVine.png",
  "W16_Staff_FrostGlass": "./assets/hero/weapons/W16_Staff_FrostGlass.png",
  "W17_Staff_ShadowCrystal": "./assets/hero/weapons/W17_Staff_ShadowCrystal.png",
  "W18_Gun_SteamRepeater": "./assets/hero/weapons/W18_Gun_SteamRepeater.png",
  "W19_Gun_AzureArcCannon": "./assets/hero/weapons/W19_Gun_AzureArcCannon.png",
  "SSR_08_Gun_SolarCannon": "./assets/hero/weapons/SSR_08_Gun_SolarCannon.png",
  "Cal_Sword_Godslayer": "./assets/hero/weapons/Cal_Sword_Godslayer.png",
  "Cal_Daggers_AbyssFang": "./assets/hero/weapons/Cal_Daggers_AbyssFang.png",
  "Cal_Staff_ElderSeal": "./assets/hero/weapons/Cal_Staff_ElderSeal.png",
  "Cal_Gun_VoidTerminus": "./assets/hero/weapons/Cal_Gun_VoidTerminus.png",
  "Rift_Sword_Cleaver": "./assets/hero/weapons/Rift_Sword_Cleaver.png",
  "Rift_Daggers_ChaosEye": "./assets/hero/weapons/Rift_Daggers_ChaosEye.png",
  "Rift_Staff_Terminus": "./assets/hero/weapons/Rift_Staff_Terminus.png",
  "Rift_Gun_Collapse": "./assets/hero/weapons/Rift_Gun_Collapse.png"
};

const FRLG_ARMOR_URIS = {
  "Adventurer_Common_ScoutVest": "./assets/hero/armors/Adventurer_Common_ScoutVest.png",
  "Adventurer_Rare_RangerMantle": "./assets/hero/armors/Adventurer_Rare_RangerMantle.png",
  "Adventurer_SSR_RelicHunterArmor": "./assets/hero/armors/Adventurer_SSR_RelicHunterArmor.png",
  "Cleric_Common_NoviceRobe": "./assets/hero/armors/Cleric_Common_NoviceRobe.png",
  "Cleric_Rare_HolyVestment": "./assets/hero/armors/Cleric_Rare_HolyVestment.png",
  "Cleric_SSR_SeraphArchbishopRobe": "./assets/hero/armors/Cleric_SSR_SeraphArchbishopRobe.png",
  "Gunner_Rare_BrassBandolierCoat": "./assets/hero/armors/Gunner_Rare_BrassBandolierCoat.png",
  "Gunner_SSR_RoyalSteamArmor": "./assets/hero/armors/Gunner_SSR_RoyalSteamArmor.png",
  "Mage_Common_ApprenticeRobe": "./assets/hero/armors/Mage_Common_ApprenticeRobe.png",
  "Mage_Rare_ArcanePurpleRobe": "./assets/hero/armors/Mage_Rare_ArcanePurpleRobe.png",
  "Mage_SSR_AstralArchmageRobe": "./assets/hero/armors/Mage_SSR_AstralArchmageRobe.png",
  "Rogue_Common_ShadowGarb": "./assets/hero/armors/Rogue_Common_ShadowGarb.png",
  "Rogue_Rare_ChainShinobi": "./assets/hero/armors/Rogue_Rare_ChainShinobi.png",
  "Rogue_SSR_OniCrimsonGarb": "./assets/hero/armors/Rogue_SSR_OniCrimsonGarb.png",
  "Universal_Rare_GaleCloak": "./assets/hero/armors/Universal_Rare_GaleCloak.png",
  "Universal_SSR_MorningstarMantle": "./assets/hero/armors/Universal_SSR_MorningstarMantle.png",
  "Warrior_Common_IronChainmail": "./assets/hero/armors/Warrior_Common_IronChainmail.png",
  "Warrior_Rare_SteelKnightPlate": "./assets/hero/armors/Warrior_Rare_SteelKnightPlate.png",
  "Warrior_SSR_DragonlordArmor": "./assets/hero/armors/Warrior_SSR_DragonlordArmor.png",
  "Cal_Armor_GodslayerPlate": "./assets/hero/armors/Cal_Armor_GodslayerPlate.png",
  "Cal_Armor_ElderWardRobe": "./assets/hero/armors/Cal_Armor_ElderWardRobe.png",
  "Rift_Armor_ChaosPlate": "./assets/hero/armors/Rift_Armor_ChaosPlate.png",
  "Rift_Armor_MyriadRobe": "./assets/hero/armors/Rift_Armor_MyriadRobe.png"
};

const FRLG_HEAD_MASK_URIS = {
  "male": "./assets/hero/head_masks/male.png",
  "female": "./assets/hero/head_masks/female.png"
};

const FRLG_HAND_MASK_URIS = {
  "male": "./assets/hero/hand_masks/male.png",
  "female": "./assets/hero/hand_masks/female.png"
};

const DP_SLIME_DATA_URI = {
  "slime_fire_hd": "./assets/creatures/slimes/slime_fire_hd.png",
  "slime_water_hd": "./assets/creatures/slimes/slime_water_hd.png",
  "slime_grass_hd": "./assets/creatures/slimes/slime_grass_hd.png",
  "slime_light_hd": "./assets/creatures/slimes/slime_light_hd.png",
  "slime_dark_hd": "./assets/creatures/slimes/slime_dark_hd.png",
  "slime_electric_hd": "./assets/creatures/slimes/slime_electric_hd.png"
};

const DP_LIZARDMAN_DATA_URI = {
  "lizardman_fire_hd": "./assets/creatures/lizardmen/lizardman_fire_hd.png",
  "lizardman_water_hd": "./assets/creatures/lizardmen/lizardman_water_hd.png",
  "lizardman_grass_hd": "./assets/creatures/lizardmen/lizardman_grass_hd.png",
  "lizardman_electric_hd": "./assets/creatures/lizardmen/lizardman_electric_hd.png",
  "lizardman_dark_hd": "./assets/creatures/lizardmen/lizardman_dark_hd.png"
};

const DP_ROBOT_DATA_URI = {
  "robot_fire_hd": "./assets/creatures/robots/robot_fire_hd.png",
  "robot_water_hd": "./assets/creatures/robots/robot_water_hd.png",
  "robot_grass_hd": "./assets/creatures/robots/robot_grass_hd.png",
  "robot_electric_hd": "./assets/creatures/robots/robot_electric_hd.png",
  "robot_dark_hd": "./assets/creatures/robots/robot_dark_hd.png"
};

const DP_BOSS_DATA_URI = {
  "boss_01_glacial_dragon_hd": "./assets/creatures/bosses/boss_01_glacial_dragon_hd.png",
  "boss_02_crimson_phoenix_hd": "./assets/creatures/bosses/boss_02_crimson_phoenix_hd.png",
  "boss_03_lich_king_hd": "./assets/creatures/bosses/boss_03_lich_king_hd.png",
  "boss_04_obsidian_golem_hd": "./assets/creatures/bosses/boss_04_obsidian_golem_hd.png",
  "boss_05_thunder_griffin_hd": "./assets/creatures/bosses/boss_05_thunder_griffin_hd.png"
};

const DP_BOSS_PART2_DATA_URI = {
  "boss_06_venom_hydra_hd": "./assets/creatures/bosses/boss_06_venom_hydra_hd.png",
  "boss_07_astral_unicorn_hd": "./assets/creatures/bosses/boss_07_astral_unicorn_hd.png",
  "boss_08_omega_mecha_titan_hd": "./assets/creatures/bosses/boss_08_omega_mecha_titan_hd.png",
  "boss_09_blighted_treant_king_hd": "./assets/creatures/bosses/boss_09_blighted_treant_king_hd.png",
  "boss_10_abyssal_leviathan_hd": "./assets/creatures/bosses/boss_10_abyssal_leviathan_hd.png"
};

const DP_CALAMITY_DATA_URI = {
  "angel_water_hd": "./assets/creatures/angels/angel_water_hd.png",
  "angel_fire_hd": "./assets/creatures/angels/angel_fire_hd.png",
  "angel_grass_hd": "./assets/creatures/angels/angel_grass_hd.png",
  "angel_light_hd": "./assets/creatures/angels/angel_light_hd.png",
  "angel_dark_hd": "./assets/creatures/angels/angel_dark_hd.png",
  "mawworm_water_hd": "./assets/creatures/mawworms/mawworm_water_hd.png",
  "mawworm_fire_hd": "./assets/creatures/mawworms/mawworm_fire_hd.png",
  "mawworm_grass_hd": "./assets/creatures/mawworms/mawworm_grass_hd.png",
  "mawworm_light_hd": "./assets/creatures/mawworms/mawworm_light_hd.png",
  "mawworm_dark_hd": "./assets/creatures/mawworms/mawworm_dark_hd.png",
  "elder_water_hd": "./assets/creatures/elders/elder_water_hd.png",
  "elder_fire_hd": "./assets/creatures/elders/elder_fire_hd.png",
  "elder_grass_hd": "./assets/creatures/elders/elder_grass_hd.png",
  "elder_light_hd": "./assets/creatures/elders/elder_light_hd.png",
  "elder_dark_hd": "./assets/creatures/elders/elder_dark_hd.png"
};

const DP_BATTLE_SPRITES_B64 = {
  "slime_fire": "./assets/creatures/battle_fallback/slime_fire.png",
  "slime_water": "./assets/creatures/battle_fallback/slime_water.png",
  "slime_grass": "./assets/creatures/battle_fallback/slime_grass.png",
  "slime_electric": "./assets/creatures/battle_fallback/slime_electric.png",
  "slime_dark": "./assets/creatures/battle_fallback/slime_dark.png",
  "robot_fire": "./assets/creatures/battle_fallback/robot_fire.png",
  "robot_water": "./assets/creatures/battle_fallback/robot_water.png",
  "robot_grass": "./assets/creatures/battle_fallback/robot_grass.png",
  "robot_electric": "./assets/creatures/battle_fallback/robot_electric.png",
  "robot_dark": "./assets/creatures/battle_fallback/robot_dark.png",
  "lizard_fire": "./assets/creatures/battle_fallback/lizard_fire.png",
  "lizard_water": "./assets/creatures/battle_fallback/lizard_water.png",
  "lizard_grass": "./assets/creatures/battle_fallback/lizard_grass.png",
  "lizard_electric": "./assets/creatures/battle_fallback/lizard_electric.png",
  "lizard_dark": "./assets/creatures/battle_fallback/lizard_dark.png"
};
