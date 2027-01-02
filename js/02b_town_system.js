// === [模組 2B] 2D 自由走動城鎮系統 v2（支援 FRLG NPC 外部 PNG、支線任務、小遊戲） ===
'use strict';

/* ============================================================
   1. 城鎮設定、建築物、NPC（含圖片路徑）與支線任務
   ============================================================ */
const TOWN_W = 640;
const TOWN_H = 360;
const TOWN_NPC_IMG_BASE = './assets/town_npcs';
const TOWN_IMG_BASE = './assets/town';

const _townAssetCache = new Map();
function getTownAssetImg(file) {
  if (!file) return null;
  if (_townAssetCache.has(file)) return _townAssetCache.get(file);
  const rec = { img: new Image(), ready: false, failed: false };
  rec.img.onload = () => { rec.ready = true; };
  rec.img.onerror = () => { rec.failed = true; };
  rec.img.src = `${TOWN_IMG_BASE}/${file}`;
  _townAssetCache.set(file, rec);
  return rec;
}

// 背景預載所有城鎮場景貼圖（含餐廳）
['town_bg.jpg', 'fountain.png', 'b_potion_shop.png', 'b_blacksmith.png', 'b_guild.png', 'b_minigame.png', 'b_restaurant.png']
  .forEach(getTownAssetImg);

const TOWN_BUILDING_IMGS = {
  potion_shop: 'b_potion_shop.png',
  blacksmith:  'b_blacksmith.png',
  restaurant:  'b_restaurant.png',
  guild:       'b_guild.png',
  minigame:    'b_minigame.png'
};

// 重新整頓 5 棟建築配置：北側中央為餐廳「黃銅小館」地標，四角對稱配置其餘設施，保留寬敞十字大道與莊園入口
const TOWN_BUILDINGS = [
  // hitbox 僅涵蓋建築「下半部牆基／地基」，屋頂上方可自由走過並被建築自然遮住
  { id: 'potion_shop', name: '煉金藥店',   icon: '🧪', x: 42,  y: 34,  w: 128, h: 86, roof: '#2d7a64', wall: '#d8cfb8', doorX: 106, doorY: 120, npcId: 'npc_alchemist',
    baseY: 106, hitbox: { x: 64,  y: 74,  w: 84,  h: 32 } },
  { id: 'restaurant',  name: '黃銅小館',   icon: '🍽️', x: 248, y: 12,  w: 144, h: 100, roof: '#a84a2a', wall: '#ebd8bd', doorX: 320, doorY: 108, npcId: 'npc_chef',
    baseY: 96,  hitbox: { x: 268, y: 64,  w: 104, h: 32 } },
  { id: 'blacksmith',  name: '蒸氣打鐵舖', icon: '⚒️', x: 470, y: 34,  w: 128, h: 86, roof: '#8c3b2b', wall: '#c7b8a3', doorX: 534, doorY: 120, npcId: 'npc_smith',
    baseY: 106, hitbox: { x: 492, y: 74,  w: 84,  h: 32 } },
  { id: 'guild',       name: '冒險者公會', icon: '📜', x: 44,  y: 214, w: 138, h: 90, roof: '#3a578c', wall: '#dfd5c0', doorX: 113, doorY: 304, npcId: 'npc_guild',
    baseY: 294, hitbox: { x: 64,  y: 256, w: 98,  h: 38 } },
  { id: 'minigame',    name: '科學遊樂場', icon: '🎯', x: 460, y: 214, w: 136, h: 90, roof: '#7a3f8c', wall: '#e2d4c8', doorX: 528, doorY: 304, npcId: 'npc_jester',
    baseY: 290, hitbox: { x: 480, y: 256, w: 96,  h: 34 } }
];

const TOWN_NPCS = [
  {
    id: 'npc_alchemist', name: '藥師・蜜莉亞', role: '煉金藥店', icon: '🧪',
    x: 106, y: 138, shirt: '#34a883', hair: '#f0c45a',
    spriteFile: 'npc_alchemist_milia.png', frames: 1, drawSize: 36,
    crop: { sx: 141, sy: 97, sw: 221, sh: 339 },
    greeting: '進地城前一定要把紅藍藥水補滿喔！',
    buildingId: 'potion_shop', questIds: []
  },
  {
    id: 'npc_chef', name: '主廚・蘿莎', role: '黃銅小館', icon: '🍽️',
    x: 320, y: 114, shirt: '#d96b43', hair: '#6e3422',
    spriteFile: 'npc_chef_rosa.png', frames: 1, drawSize: 40,
    crop: { sx: 151, sy: 69, sw: 210, sh: 367 },
    greeting: '歡迎光臨黃銅小館！熱騰騰的戰前餐只供內用、不能外帶喔，吃完立刻充滿幹勁！',
    buildingId: 'restaurant', questIds: []
  },
  {
    id: 'npc_smith', name: '鐵匠・布隆', role: '蒸氣打鐵舖', icon: '⚒️',
    x: 534, y: 138, shirt: '#b84a32', hair: '#4a3528',
    spriteFile: 'npc_blacksmith_bron.png', frames: 1, drawSize: 38,
    crop: { sx: 117, sy: 64, sw: 299, sh: 406 },
    greeting: '好武器是活著走出地下城的關鍵！要強化裝備、鍛造抽卡還是接委託？',
    buildingId: 'blacksmith',
    questIds: [
      'q_smith_kill_1', 'q_smith_kill_2',
      'q_smith_fine_slime', 'q_smith_fine_lizard',
      'q_smith_rare_lizard', 'q_smith_rare_robot',
      'q_smith_legend_slime', 'q_smith_legend_robot',
      'q_smith_epic_slime', 'q_smith_epic_lizard', 'q_smith_epic_robot', 'q_smith_epic_elite'
    ]
  },
  {
    id: 'npc_guild', name: '接待員・艾莉', role: '冒險者公會', icon: '📜',
    x: 113, y: 322, shirt: '#466db8', hair: '#d97b93',
    spriteFile: 'npc_guild_ellie.png', frames: 1, drawSize: 36,
    crop: { sx: 150, sy: 97, sw: 212, sh: 340 },
    greeting: '歡迎回到艾瑟利亞公會！這裡可以領取懸賞委託、招募隨從或免費休憩。',
    buildingId: 'guild',
    questIds: [
      'mq_explore_1', 'mq_explore_2', 'mq_explore_3', 'mq_explore_4',
      'mq_explore_5', 'mq_explore_6', 'mq_explore_7', 'mq_explore_8',
      'q_guild_quiz_1', 'q_guild_quiz_2', 'q_guild_minigame_1',
      'q_guild_chest_10', 'q_guild_chest_20', 'q_guild_chest_30'
    ]
  },
  {
    id: 'npc_jester', name: '機關師・奇奇', role: '科學遊樂場', icon: '🎯',
    x: 528, y: 322, shirt: '#8e4cb0', hair: '#5ce1e6',
    spriteFile: 'npc_jester_kiki.png', frames: 1, drawSize: 36,
    crop: { sx: 128, sy: 48, sw: 256, sh: 425 },
    greeting: '來挑戰 60 秒極速自然科搶答吧！連對越多獎金翻倍！',
    buildingId: 'minigame', questIds: []
  }
];

const TOWN_EXIT = { x: 320, y: 344, r: 28 };

const SIDE_QUESTS = {
  q_smith_kill_1: {
    id: 'q_smith_kill_1', giver: 'npc_smith',
    title: '史萊姆凝膠採集',
    desc: '在任意地下城擊敗 3 隻怪物，替鐵匠收集淬火材料。',
    type: 'kill', target: 3, reward: { gold: 300, exp: 120 }
  },
  q_smith_kill_2: {
    id: 'q_smith_kill_2', giver: 'npc_smith',
    title: '深層魔物討伐',
    desc: '在任意地下城累計擊敗 10 隻怪物，協助打造高階武具。',
    type: 'kill', target: 10, reward: { gold: 900, exp: 380 }
  },
  // === 鐵匠鋪限定怪物討伐支線（固定詞條・精良以上裝飾品報酬） ===
  q_smith_fine_slime: {
    id: 'q_smith_fine_slime', giver: 'npc_smith',
    title: '精良委託：史萊姆討伐',
    desc: '討伐 8 隻「史萊姆」（僅限史萊姆種類）。',
    type: 'kill', targetKind: 'slime', target: 8,
    reward: {
      gold: 250, exp: 100,
      accessory: {
        name: '見習守衛戒', rarity: '精良', level: 10,
        affixes: [{ key: 'defPct', label: '防禦力', unit: '%', val: 5 }]
      }
    }
  },
  q_smith_fine_lizard: {
    id: 'q_smith_fine_lizard', giver: 'npc_smith',
    title: '精良委託：蜥蜴人獵殺',
    desc: '討伐 10 隻「蜥蜴人」（僅限蜥蜴人種類）。',
    type: 'kill', targetKind: 'lizard', target: 10,
    reward: {
      gold: 350, exp: 150,
      accessory: {
        name: '尖牙戰士護符', rarity: '精良', level: 15,
        affixes: [{ key: 'atkPct', label: '攻擊力', unit: '%', val: 5 }]
      }
    }
  },
  q_smith_rare_lizard: {
    id: 'q_smith_rare_lizard', giver: 'npc_smith',
    title: '稀有委託：鱗甲蜥蜴清掃',
    desc: '討伐 18 隻「蜥蜴人」（僅限蜥蜴人種類）。',
    type: 'kill', targetKind: 'lizard', target: 18,
    reward: {
      gold: 700, exp: 300,
      accessory: {
        name: '蒼藍鐵壁徽章', rarity: '稀有', level: 25,
        affixes: [
          { key: 'defPct', label: '防禦力', unit: '%', val: 5 },
          { key: 'hpPct',  label: '最大HP', unit: '%', val: 5 }
        ]
      }
    }
  },
  q_smith_rare_robot: {
    id: 'q_smith_rare_robot', giver: 'npc_smith',
    title: '稀有委託：失控機甲拆解',
    desc: '討伐 20 隻「機器人」（僅限機器人種類）。',
    type: 'kill', targetKind: 'robot', target: 20,
    reward: {
      gold: 900, exp: 380,
      accessory: {
        name: '精準齒輪懷錶', rarity: '稀有', level: 30,
        affixes: [
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 5 },
          { key: 'critBonus', label: '爆擊率', unit: '%', val: 5 }
        ]
      }
    }
  },
  q_smith_legend_slime: {
    id: 'q_smith_legend_slime', giver: 'npc_smith',
    title: '傳說委託：王國黏液大掃除',
    desc: '討伐 30 隻「史萊姆」（僅限史萊姆種類）。',
    type: 'kill', targetKind: 'slime', target: 30, minLv: 30,
    reward: {
      gold: 1500, exp: 650,
      accessory: {
        name: '翡翠湧泉項鍊', rarity: '傳說', level: 45,
        affixes: [
          { key: 'hpPct', label: '最大HP', unit: '%', val: 9 },
          { key: 'mpPct', label: '最大MP', unit: '%', val: 9 }
        ]
      }
    }
  },
  q_smith_legend_robot: {
    id: 'q_smith_legend_robot', giver: 'npc_smith',
    title: '傳說委託：鋼鐵核心獵人',
    desc: '討伐 35 隻「機器人」（僅限機器人種類）。',
    type: 'kill', targetKind: 'robot', target: 35, minLv: 30,
    reward: {
      gold: 1800, exp: 780,
      accessory: {
        name: '熔爐破曉之戒', rarity: '傳說', level: 50,
        affixes: [
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 10 },
          { key: 'critBonus', label: '爆擊率', unit: '%', val: 9 }
        ]
      }
    }
  },
  // 史詩級裝飾品任務（4 種，各討伐 50 隻指定怪物）
  q_smith_epic_slime: {
    id: 'q_smith_epic_slime', giver: 'npc_smith',
    title: '史詩委託：史萊姆終結者',
    desc: '討伐 50 隻「史萊姆」（僅限史萊姆種類）。',
    type: 'kill', targetKind: 'slime', target: 50, minLv: 50,
    reward: {
      gold: 3000, exp: 1300,
      accessory: {
        name: '星界聖泉耳環', rarity: '史詩', level: 60,
        affixes: [
          { key: 'hpPct',  label: '最大HP', unit: '%', val: 10 },
          { key: 'mpPct',  label: '最大MP', unit: '%', val: 10 },
          { key: 'defPct', label: '防禦力', unit: '%', val: 9 }
        ]
      }
    }
  },
  q_smith_epic_lizard: {
    id: 'q_smith_epic_lizard', giver: 'npc_smith',
    title: '史詩委託：龍鱗屠戮者',
    desc: '討伐 50 隻「蜥蜴人」（僅限蜥蜴人種類）。',
    type: 'kill', targetKind: 'lizard', target: 50, minLv: 50,
    reward: {
      gold: 3200, exp: 1400,
      accessory: {
        name: '赤炎龍心項鍊', rarity: '史詩', level: 65,
        affixes: [
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 10 },
          { key: 'critBonus', label: '爆擊率', unit: '%', val: 10 },
          { key: 'hpPct',     label: '最大HP', unit: '%', val: 9 }
        ]
      }
    }
  },
  q_smith_epic_robot: {
    id: 'q_smith_epic_robot', giver: 'npc_smith',
    title: '史詩委託：機甲粉碎機',
    desc: '討伐 50 隻「機器人」（僅限機器人種類）。',
    type: 'kill', targetKind: 'robot', target: 50, minLv: 50,
    reward: {
      gold: 3500, exp: 1550,
      accessory: {
        name: '永動機甲懷錶', rarity: '史詩', level: 70,
        affixes: [
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 10 },
          { key: 'defPct',    label: '防禦力', unit: '%', val: 10 },
          { key: 'critBonus', label: '爆擊率', unit: '%', val: 9 }
        ]
      }
    }
  },
  q_smith_epic_elite: {
    id: 'q_smith_epic_elite', giver: 'npc_smith',
    title: '史詩委託：霸主獵殺令',
    desc: '討伐 50 隻「頭目／菁英魔物」（領主、中 Boss 或大 Boss）。',
    type: 'kill', targetKind: 'elite', target: 50, minLv: 50,
    reward: {
      gold: 4000, exp: 1800,
      accessory: {
        name: '王者星辰徽章', rarity: '史詩', level: 75,
        affixes: [
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 10 },
          { key: 'atkPct',    label: '攻擊力', unit: '%', val: 9 },
          { key: 'critBonus', label: '爆擊率', unit: '%', val: 10 }
        ]
      }
    }
  },
  q_guild_quiz_1: {
    id: 'q_guild_quiz_1', giver: 'npc_guild',
    title: '科學田野調查 I',
    desc: '在寶箱、戰鬥或遊樂場累計答對 5 題題目。',
    type: 'quiz', target: 5, reward: { gold: 350, exp: 150 }
  },
  q_guild_quiz_2: {
    id: 'q_guild_quiz_2', giver: 'npc_guild',
    title: '科學田野調查 II',
    desc: '累計答對 15 題題目，為公會編撰異世界百科。',
    type: 'quiz', target: 15, reward: { gold: 1000, exp: 450 }
  },
  q_guild_minigame_1: {
    id: 'q_guild_minigame_1', giver: 'npc_guild',
    title: '遊樂場搶答新星',
    desc: '在科學遊樂場的 60 秒搶答中完成 1 場挑戰（至少答對 3 題）。',
    type: 'minigame', target: 1, reward: { gold: 450, exp: 200 }
  },
  // === 公會地下城寶箱探索支線（大量經驗＋中量金幣） ===
  q_guild_chest_10: {
    id: 'q_guild_chest_10', giver: 'npc_guild',
    title: '寶藏獵人見習',
    desc: '在任意地下城累計開啟 10 個寶箱。',
    type: 'chest', target: 10, reward: { gold: 600, exp: 1200 }
  },
  q_guild_chest_20: {
    id: 'q_guild_chest_20', giver: 'npc_guild',
    title: '寶藏獵人熟手',
    desc: '在任意地下城累計開啟 20 個寶箱。',
    type: 'chest', target: 20, reward: { gold: 1200, exp: 2800 }
  },
  q_guild_chest_30: {
    id: 'q_guild_chest_30', giver: 'npc_guild',
    title: '寶藏獵人大師',
    desc: '在任意地下城累計開啟 30 個寶箱。',
    type: 'chest', target: 30, reward: { gold: 2000, exp: 5000 }
  },
  // === 公會八個主線任務【探索地下城】（漸進解鎖＋每次接取專屬對話＋大量經驗與金幣） ===
  mq_explore_1: {
    id: 'mq_explore_1', giver: 'npc_guild', isMain: true, chapter: 1, targetDungeonId: 1,
    title: '【探索地下城・其一】翠綠試煉洞窟',
    desc: '前往出城後「西南方」微風草原村郊，通關【#1 翠綠試煉洞窟】（擊敗最深層首領）。',
    type: 'dungeon_clear', target: 1, reward: { gold: 600, exp: 350 }
  },
  mq_explore_2: {
    id: 'mq_explore_2', giver: 'npc_guild', isMain: true, chapter: 2, targetDungeonId: 2,
    title: '【探索地下城・其二】迷霧叢林遺跡',
    desc: '前往出城後「正西方」迷霧沼澤林，通關【#2 迷霧叢林遺跡】調查底層異常結構。',
    type: 'dungeon_clear', target: 1, reward: { gold: 1200, exp: 900 }
  },
  mq_explore_3: {
    id: 'mq_explore_3', giver: 'npc_guild', isMain: true, chapter: 3, targetDungeonId: 3,
    title: '【探索地下城・其三】珊瑚深海神殿',
    desc: '前往出城後「西南方最南端海岸」陽光棕櫚海濱，通關【#3 珊瑚深海神殿】。',
    type: 'dungeon_clear', target: 1, reward: { gold: 2200, exp: 2000 }
  },
  mq_explore_4: {
    id: 'mq_explore_4', giver: 'npc_guild', isMain: true, chapter: 4, targetDungeonId: 4,
    title: '【探索地下城・其四】熾熱流沙金字塔',
    desc: '前往出城後「東南方沙漠」熾熱流沙沙漠，通關【#4 熾熱流沙金字塔】查明先遣隊線索。',
    type: 'dungeon_clear', target: 1, reward: { gold: 3800, exp: 4200 }
  },
  mq_explore_5: {
    id: 'mq_explore_5', giver: 'npc_guild', isMain: true, chapter: 5, targetDungeonId: 5,
    title: '【探索地下城・其五】齒輪蒸氣工坊',
    desc: '前往出城後「正東方」急流蒸氣溪谷，通關【#5 齒輪蒸氣工坊】平息失控機關。',
    type: 'dungeon_clear', target: 1, reward: { gold: 6000, exp: 8500 }
  },
  mq_explore_6: {
    id: 'mq_explore_6', giver: 'npc_guild', isMain: true, chapter: 6, targetDungeonId: 6,
    title: '【探索地下城・其六】霜雪冰晶洞穴',
    desc: '前往出城後「西北方雪山」霜雪山嶺，通關【#6 霜雪冰晶洞穴】追蹤地脈匯聚點。',
    type: 'dungeon_clear', target: 1, reward: { gold: 9500, exp: 16000 }
  },
  mq_explore_7: {
    id: 'mq_explore_7', giver: 'npc_guild', isMain: true, chapter: 7, targetDungeonId: 7,
    title: '【探索地下城・其七】熔岩火山鍛爐',
    desc: '前往出城後「北偏西方高地」熔岩火山脊，通關【#7 熔岩火山鍛爐】突破臨界防線。',
    type: 'dungeon_clear', target: 1, reward: { gold: 15000, exp: 30000 }
  },
  mq_explore_8: {
    id: 'mq_explore_8', giver: 'npc_guild', isMain: true, chapter: 8, targetDungeonId: 8,
    title: '【探索地下城・其八】虛空終焉神殿',
    desc: '前往出城後「東北方高台」虛空終焉高台，通關【#8 虛空終焉神殿】縫合世界主裂口。',
    type: 'dungeon_clear', target: 1, reward: { gold: 25000, exp: 55000 }
  }
};

const MAIN_QUEST_IDS = [
  'mq_explore_1', 'mq_explore_2', 'mq_explore_3', 'mq_explore_4',
  'mq_explore_5', 'mq_explore_6', 'mq_explore_7', 'mq_explore_8'
];

function isMainQuestUnlocked(q) {
  if (!q || !q.isMain) return true;
  if (q.chapter <= 1) return true;
  ensureQuestState();
  const prevQId = `mq_explore_${q.chapter - 1}`;
  if (G.quests.completed.includes(prevQId)) return true;
  const cleared = (G && Array.isArray(G.clearedDungeons)) ? G.clearedDungeons : [];
  return cleared.includes(q.chapter - 1);
}

/* ============================================================
   2. NPC 外部 PNG 圖片安全載入與快取
   ============================================================ */
const _townNpcImgCache = new Map();
const _townNpcOwImgCache = new Map();

function getTownNpcImage(npc) {
  if (!npc || !npc.spriteFile) return null;
  if (_townNpcImgCache.has(npc.id)) return _townNpcImgCache.get(npc.id);
  const rec = { img: new Image(), ready: false, failed: false, url: `${TOWN_NPC_IMG_BASE}/${npc.spriteFile}` };
  rec.img.onload = () => { rec.ready = true; };
  rec.img.onerror = () => { rec.failed = true; };
  rec.img.src = rec.url;
  _townNpcImgCache.set(npc.id, rec);
  return rec;
}

// 城鎮地面行走用：1:1 原生像素精靈（對齊主角像素顆粒度、雙眼銳利零閃爍；對話頭像仍保留 512×512 高清原圖）
function getTownNpcOverworldImage(npc) {
  if (!npc || !npc.spriteFile) return null;
  if (_townNpcOwImgCache.has(npc.id)) return _townNpcOwImgCache.get(npc.id);
  const rec = { img: new Image(), ready: false, failed: false, url: `${TOWN_NPC_IMG_BASE}/overworld/${npc.spriteFile}` };
  rec.img.onload = () => { rec.ready = true; };
  rec.img.onerror = () => { rec.failed = true; };
  rec.img.src = rec.url;
  _townNpcOwImgCache.set(npc.id, rec);
  return rec;
}

// 預先載入 5 位城鎮 NPC 的 512×512 高清去背立繪（透過離屏多階縮圖快取，與隨從同樣清晰穩定不閃爍）
TOWN_NPCS.forEach(npc => { getTownNpcImage(npc); });
const _townNpcScaledCache = new Map();

function getScaledTownNpcCanvas(npc, rec) {
  const targetH = npc.drawSize || 36;
  const frames = npc.frames || 1;
  const sx = npc.crop ? npc.crop.sx : 0;
  const sy = npc.crop ? npc.crop.sy : 0;
  const fw = npc.crop ? npc.crop.sw : (rec.img.naturalWidth / frames);
  const fh = npc.crop ? npc.crop.sh : rec.img.naturalHeight;
  const targetW = Math.max(1, Math.round(targetH * (fw / fh)));
  const cacheKey = `${npc.id}|${targetW}x${targetH}`;
  if (_townNpcScaledCache.has(cacheKey)) return _townNpcScaledCache.get(cacheKey);

  // 多階降採樣（512 -> 128 -> 目標尺寸×2），避免直接大幅縮圖造成眼睛缺點與閃爍
  let curW = Math.max(targetW * 2, Math.round(fw / 2));
  let curH = Math.max(targetH * 2, Math.round(fh / 2));
  let src = rec.img;
  let sx0 = sx, sy0 = sy, sw0 = fw, sh0 = fh;

  while (curW > targetW * 2.5 || curH > targetH * 2.5) {
    const tmp = document.createElement('canvas');
    tmp.width = curW;
    tmp.height = curH;
    const tc = tmp.getContext('2d');
    tc.imageSmoothingEnabled = true;
    tc.imageSmoothingQuality = 'high';
    tc.drawImage(src, sx0, sy0, sw0, sh0, 0, 0, curW, curH);
    src = tmp;
    sx0 = 0; sy0 = 0; sw0 = curW; sh0 = curH;
    curW = Math.max(targetW * 2, Math.round(curW / 2));
    curH = Math.max(targetH * 2, Math.round(curH / 2));
  }

  const out = document.createElement('canvas');
  out.width = targetW * 2;
  out.height = targetH * 2;
  const oc = out.getContext('2d');
  oc.imageSmoothingEnabled = true;
  oc.imageSmoothingQuality = 'high';
  oc.drawImage(src, sx0, sy0, sw0, sh0, 0, 0, out.width, out.height);
  const res = { canvas: out, w: targetW, h: targetH };
  _townNpcScaledCache.set(cacheKey, res);
  return res;
}

function getNpcPortraitHtml(npc) {
  const rec = getTownNpcImage(npc);
  if (!rec || rec.failed) {
    return `<div style="width:48px;height:48px;border-radius:8px;background:#2b1b11;border:1.5px solid #c9933b;display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;">${npc.icon}</div>`;
  }
  const bgSize = npc.frames > 1 ? `${npc.frames * 100}% auto` : 'contain';
  return `<div style="width:52px;height:52px;border-radius:8px;background:#26180f url('${rec.url}') no-repeat left center / ${bgSize};border:1.5px solid #e5b24c;image-rendering:pixelated;flex-shrink:0;"></div>`;
}

/* ============================================================
   3. 城鎮執行期狀態 (TW) 與進入函式
   ============================================================ */
let TW = null;
const townKeys = {};
const townJoy = { active: false, dx: 0, dy: 0, pointerId: null };
let townMinigameTimer = null;

function ensureQuestState() {
  if (!G) return;
  if (!G.quests) G.quests = { active: {}, completed: [] };
  if (!G.quests.active) G.quests.active = {};
  if (!Array.isArray(G.quests.completed)) G.quests.completed = [];
}

function getTownCamera(cvs) {
  const full = { visW: TOWN_W, visH: TOWN_H, camX: TOWN_W / 2, camY: TOWN_H / 2, offsetX: 0, offsetY: 0 };
  if (!TW || !cvs) return full;
  const rect = cvs.getBoundingClientRect();
  if (!rect || rect.width < 1 || rect.height < 1) return full;

  const boxAspect = rect.width / rect.height;
  const canvasAspect = cvs.width / cvs.height;
  const isCover = (getComputedStyle(cvs).objectFit === 'cover');

  let visW = TOWN_W;
  let visH = TOWN_H;
  if (isCover) {
    if (boxAspect < canvasAspect) {
      visW = TOWN_W * (boxAspect / canvasAspect);
    } else if (boxAspect > canvasAspect) {
      visH = TOWN_H * (canvasAspect / boxAspect);
    }
  }

  const halfW = visW / 2;
  const halfH = visH / 2;
  const targetX = Math.max(halfW, Math.min(TOWN_W - halfW, TW.player.x));
  const targetY = Math.max(halfH, Math.min(TOWN_H - halfH, TW.player.y));

  if (typeof TW.camX !== 'number' || typeof TW.camY !== 'number') {
    TW.camX = targetX;
    TW.camY = targetY;
  }
  const camX = Math.max(halfW, Math.min(TOWN_W - halfW, TW.camX));
  const camY = Math.max(halfH, Math.min(TOWN_H - halfH, TW.camY));
  return {
    visW, visH, camX, camY, targetX, targetY,
    offsetX: TOWN_W / 2 - camX,
    offsetY: TOWN_H / 2 - camY
  };
}

function enterTown(spawnOpts) {
  ensureQuestState();
  const sx = (spawnOpts && typeof spawnOpts.x === 'number') ? spawnOpts.x : 320;
  const sy = (spawnOpts && typeof spawnOpts.y === 'number') ? spawnOpts.y : 245;
  const sdir = (spawnOpts && spawnOpts.dir) ? spawnOpts.dir : 'up';
  // 清除殘留按鍵與搖桿狀態，確保切換／登出後鏡頭與角色穩定置中於城鎮
  for (const k in townKeys) delete townKeys[k];
  townJoy.active = false; townJoy.dx = 0; townJoy.dy = 0; townJoy.pointerId = null;
  if (typeof INPUT !== 'undefined' && INPUT.keys) INPUT.keys = {};
  if (townMinigameTimer) { clearInterval(townMinigameTimer); townMinigameTimer = null; }
  TW = {
    player: { x: sx, y: sy, dir: sdir, frame: 0, moving: false, running: false },
    camX: sx,
    camY: sy,
    trail: [],
    target: null,
    nearNpc: null,
    nearExit: false,
    tick: 0
  };
  for (let i = 0; i < 40; i++) TW.trail.push({ x: sx, y: sy + i * 0.5, dir: sdir });
  if (!(spawnOpts && spawnOpts.silent) && typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  setMode('town');
  updateTownHud();
  if (typeof maybeTriggerEndingStory === 'function') maybeTriggerEndingStory();
  setTimeout(() => {
    if (typeof maybeTriggerFairyWorldIntro === 'function') maybeTriggerFairyWorldIntro(false);
  }, 420);
}

function updateTownHud() {
  const btnRun = $('btnTownRun');
  if (btnRun && TW) {
    btnRun.classList.toggle('running', TW.player.running);
    btnRun.textContent = TW.player.running ? '🏃 奔跑中' : '🚶 走路';
  }
  const activeCount = (G && G.quests) ? Object.keys(G.quests.active || {}).length : 0;
  const badge = $('townQuestBadge');
  if (badge) badge.textContent = `📜 進行中任務：${activeCount}`;
}

/* ============================================================
   4. 支線任務狀態與進度推進（供戰鬥、答題與小遊戲呼叫）
   ============================================================ */
function getNpcQuestMarker(npcId) {
  ensureQuestState();
  const npc = TOWN_NPCS.find(n => n.id === npcId);
  if (!npc || !npc.questIds.length) return null;
  for (const qId of npc.questIds) {
    const q = SIDE_QUESTS[qId];
    if (q && G.quests.active[qId] !== undefined && G.quests.active[qId] >= q.target) {
      return { symbol: '?', color: '#58d68d' };
    }
  }
  for (const qId of npc.questIds) {
    const q = SIDE_QUESTS[qId];
    if (!q) continue;
    if (q.isMain && !isMainQuestUnlocked(q)) continue;
    if (G.quests.active[qId] === undefined && !G.quests.completed.includes(qId)) {
      return { symbol: '!', color: '#ffe066' };
    }
  }
  for (const qId of npc.questIds) {
    if (G.quests.active[qId] !== undefined) return { symbol: '…', color: '#cfd4e0' };
  }
  return null;
}

function updateQuestProgress(type, amount = 1, meta = null) {
  if (!G) return;
  ensureQuestState();
  let changed = false;
  for (const [qId, prog] of Object.entries(G.quests.active)) {
    const q = SIDE_QUESTS[qId];
    if (!q || q.type !== type || prog >= q.target) continue;
    if (q.type === 'dungeon_clear' && q.targetDungeonId) {
      if (!meta || Number(meta.dungeonId) !== Number(q.targetDungeonId)) continue;
    }
    // 若任務指定特定怪物種類（q.targetKind），則只累計相符的怪物
    if (q.targetKind) {
      if (!meta) continue;
      if (q.targetKind === 'elite') {
        if (!meta.isElite) continue;
      } else if (String(meta.kind || '').toLowerCase() !== q.targetKind) {
        continue;
      }
    }
    G.quests.active[qId] = Math.min(q.target, prog + amount);
    changed = true;
    if (G.quests.active[qId] >= q.target && typeof showToast === 'function') {
      showToast(`📜 ${q.isMain ? '主線' : '支線'}任務達成：「${q.title}」！請回城鎮找 NPC 領獎`);
    }
  }
  if (changed && typeof persist === 'function') persist();
}

function acceptSideQuest(qId) {
  ensureQuestState();
  const q = SIDE_QUESTS[qId];
  if (!q || G.quests.active[qId] !== undefined || G.quests.completed.includes(qId)) return;
  if (q.isMain && !isMainQuestUnlocked(q)) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
    if (typeof showToast === 'function') showToast('🔒 請先完成前一階段的主線【探索地下城】委託！');
    return;
  }
  if (q.minLv && (G.level || 1) < q.minLv) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
    if (typeof showToast === 'function') showToast(`🔒 等級不足！需要 Lv.${q.minLv} 才能接取「${q.title}」`);
    return;
  }
  const alreadyCleared = !!(q.type === 'dungeon_clear' && q.targetDungeonId && Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(q.targetDungeonId));
  G.quests.active[qId] = alreadyCleared ? q.target : 0;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') {
    showToast(alreadyCleared
      ? `📜 已接取${q.isMain ? '主線' : '支線'}任務：${q.title}（已通關，可直接領獎！）`
      : `📜 已接取${q.isMain ? '主線' : '支線'}任務：${q.title}`);
  }
  updateTownHud();

  // 主線任務【探索地下城】：每次接取觸發該章節專屬對話框劇情
  if (q.isMain && q.targetDungeonId && window.STORY_DATA && window.STORY_DATA.mainQuestAccept && typeof openStoryDialogue === 'function') {
    const pages = window.STORY_DATA.mainQuestAccept[q.targetDungeonId];
    if (Array.isArray(pages) && pages.length) {
      closeTownModal();
      openStoryDialogue(pages, () => {
        const reopenGuild = () => {
          const guildNpc = TOWN_NPCS.find(n => n.id === 'npc_guild');
          if (guildNpc && typeof MODE !== 'undefined' && MODE === 'town') openGuildModal(guildNpc, 'main');
        };
        if (q.targetDungeonId === 1 && typeof maybeTriggerContextualGuide === 'function' && maybeTriggerContextualGuide('townFacilities', reopenGuild, false)) {
          return;
        }
        reopenGuild();
      });
      return true;
    }
  }
  return false;
}

function claimSideQuest(qId) {
  ensureQuestState();
  const q = SIDE_QUESTS[qId];
  if (!q || (G.quests.active[qId] || 0) < q.target) return;
  delete G.quests.active[qId];
  if (!G.quests.completed.includes(qId)) G.quests.completed.push(qId);
  G.gold = (G.gold || 0) + (q.reward.gold || 0);
  if (typeof gainExp === 'function') gainExp(q.reward.exp || 0);
  else G.exp = (G.exp || 0) + (q.reward.exp || 0);

  let accToast = '';
  if (q.reward.accessory) {
    if (!Array.isArray(G.accessories)) G.accessories = [];
    const tpl = q.reward.accessory;
    const newAcc = {
      id: 'acc_q_' + qId + '_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      name: tpl.name,
      rarity: tpl.rarity,
      level: tpl.level || G.level,
      affixes: tpl.affixes.map(a => ({ ...a }))
    };
    G.accessories.push(newAcc);
    accToast = `、💍「${newAcc.name}」(${newAcc.rarity})`;
  }

  if (typeof AudioSys !== 'undefined') AudioSys.sfxWin();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') {
    showToast(`🎉 任務完成！獲得 💰${q.reward.gold} 金幣、✨${q.reward.exp} EXP${accToast}`);
  }
  updateTownHud();

  // 主線任務領獎後觸發章節回報劇情與遠征隊擴編通知
  if (q.isMain && q.targetDungeonId && typeof maybeTriggerMainQuestReportStory === 'function') {
    closeTownModal();
    const played = maybeTriggerMainQuestReportStory(q.targetDungeonId, () => {
      const guildNpc = TOWN_NPCS.find(n => n.id === 'npc_guild');
      if (guildNpc && typeof MODE !== 'undefined' && MODE === 'town') openGuildModal(guildNpc, 'main');
    });
    if (played) return true;
  }
  return false;
}

/* ============================================================
   5. 2D 移動、碰撞與城鎮繪製
   ============================================================ */
function isTownBlocked(nx, ny) {
  if (nx < 18 || nx > TOWN_W - 18 || ny < 16 || ny > TOWN_H - 14) return true;
  // 中央噴水池：涵蓋整座石池與左右兩側範圍，避免角色卡入噴水池或切入左右後方
  const fdx = (nx - 320) / 40;
  const fdy = (ny - 182) / 22;
  if (fdx * fdx + fdy * fdy < 1) return true;
  // 四棟建築：僅阻擋牆基／地基範圍，讓角色可走過屋頂後方並正確被建物遮蔽
  for (const b of TOWN_BUILDINGS) {
    const hb = b.hitbox || { x: b.x, y: b.y + b.h * 0.5, w: b.w, h: b.h * 0.5 };
    if (nx > hb.x && nx < hb.x + hb.w && ny > hb.y && ny < hb.y + hb.h) return true;
  }
  return false;
}

function updateTown() {
  if (!TW) return;
  TW.tick++;

  const modalOpen = $('modalBackdrop') && $('modalBackdrop').classList.contains('open');
  if (modalOpen || (typeof isStoryDialogueOpen === 'function' && isStoryDialogueOpen())) return;

  let vx = 0, vy = 0;
  if (townKeys['ArrowUp'] || townKeys['KeyW']) vy -= 1;
  if (townKeys['ArrowDown'] || townKeys['KeyS']) vy += 1;
  if (townKeys['ArrowLeft'] || townKeys['KeyA']) vx -= 1;
  if (townKeys['ArrowRight'] || townKeys['KeyD']) vx += 1;

  if (townJoy.active && (Math.abs(townJoy.dx) > 0.1 || Math.abs(townJoy.dy) > 0.1)) {
    vx = townJoy.dx;
    vy = townJoy.dy;
    TW.target = null;
  } else if (vx !== 0 || vy !== 0) {
    TW.target = null;
  } else if (TW.target) {
    const dx = TW.target.x - TW.player.x;
    const dy = TW.target.y - TW.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) TW.target = null;
    else { vx = dx / dist; vy = dy / dist; }
  }

  const mag = Math.hypot(vx, vy);
  if (mag > 0.05) {
    const isRunningNow = townJoy.active ? !!townJoy.sprinting : !!TW.player.running;
    const dtScale = (typeof window !== 'undefined' && window.FRAME_DT_SCALE) ? window.FRAME_DT_SCALE : 1;
    const speed = (isRunningNow ? 3.2 : 1.95) * dtScale;
    const stepX = (vx / mag) * speed;
    const stepY = (vy / mag) * speed;
    TW.player.dir = Math.abs(stepX) > Math.abs(stepY)
      ? (stepX < 0 ? 'left' : 'right')
      : (stepY < 0 ? 'up' : 'down');

    let moved = false;
    if (!isTownBlocked(TW.player.x + stepX, TW.player.y)) { TW.player.x += stepX; moved = true; }
    if (!isTownBlocked(TW.player.x, TW.player.y + stepY)) { TW.player.y += stepY; moved = true; }
    if (!moved) TW.target = null;

    TW.player.moving = moved;
    if (moved && TW.tick % (isRunningNow ? 6 : 8) === 0) TW.player.frame = (TW.player.frame + 1) % 4;
    if (moved) {
      TW.trail.unshift({ x: TW.player.x, y: TW.player.y, dir: TW.player.dir });
      if (TW.trail.length > 50) TW.trail.pop();
    }
  } else {
    TW.player.moving = false;
    TW.player.frame = 0;
  }

  let closest = null, minDist = 46;
  for (const npc of TOWN_NPCS) {
    const d = Math.hypot(TW.player.x - npc.x, TW.player.y - npc.y);
    if (d < minDist) { minDist = d; closest = npc; }
  }
  TW.nearNpc = closest;
  TW.nearExit = Math.hypot(TW.player.x - TOWN_EXIT.x, TW.player.y - TOWN_EXIT.y) < TOWN_EXIT.r + 12;
  TW.nearHomestead = Math.hypot(TW.player.x - 22, TW.player.y - 178) < 34;

  const btnInt = $('btnTownInteract');
  if (btnInt) {
    if (TW.nearNpc) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = `${TW.nearNpc.icon} 與 ${TW.nearNpc.name} 對話 (E)`;
    } else if (TW.nearHomestead) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = '🌾 前往莊園／我的家 (E)';
    } else if (TW.nearExit) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = '🗺️ 離開城鎮回大地圖 (E)';
    } else {
      btnInt.style.display = 'none';
    }
  }
}

function drawTownNpc(c, npc, tick) {
  const x = Math.round(npc.x), y = Math.round(npc.y);
  const bob = Math.sin(tick * 0.07 + x) > 0.3 ? -1 : 0;

  // 腳底陰影
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath();
  c.ellipse(x, y + 6, 11, 4, 0, 0, Math.PI * 2);
  c.fill();

  const rec = getTownNpcImage(npc);
  const owRec = getTownNpcOverworldImage(npc);
  let labelTopY = y - 38;

  if (rec && rec.ready && !rec.failed && rec.img.naturalWidth > 0) {
    // 優先使用 512×512 高清去背圖＋離屏多階縮圖快取，確保雙眼對稱清晰、零閃爍
    const scaled = getScaledTownNpcCanvas(npc, rec);
    const dx = Math.round(x - scaled.w / 2);
    const dy = Math.round(y + 6 - scaled.h);
    const prevSmooth = c.imageSmoothingEnabled;
    const prevQuality = c.imageSmoothingQuality;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(scaled.canvas, dx, dy, scaled.w, scaled.h);
    c.imageSmoothingEnabled = prevSmooth;
    if (prevQuality) c.imageSmoothingQuality = prevQuality;
    labelTopY = dy - 15;
  } else if (owRec && owRec.ready && !owRec.failed && owRec.img.naturalWidth > 0) {
    const targetW = owRec.img.naturalWidth;
    const targetH = owRec.img.naturalHeight;
    const dx = Math.round(x - targetW / 2);
    const dy = Math.round(y + 6 - targetH);
    const prevSmooth = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = false;
    c.drawImage(owRec.img, dx, dy, targetW, targetH);
    c.imageSmoothingEnabled = prevSmooth;
    labelTopY = dy - 15;
  } else {
    // 載入中或尚未放圖片時的像素備援
    px(c, x - 6, y - 10 + bob, 12, 13, npc.shirt);
    px(c, x - 5, y - 20 + bob, 10, 10, '#f5d0a9');
    px(c, x - 6, y - 22 + bob, 12, 4, npc.hair);
    px(c, x - 3, y - 16 + bob, 2, 2, '#1f1612');
    px(c, x + 2, y - 16 + bob, 2, 2, '#1f1612');
  }

  // 名稱標籤
  c.font = 'bold 10px sans-serif';
  c.textAlign = 'center';
  c.fillStyle = 'rgba(20,14,10,0.8)';
  c.fillRect(x - 36, labelTopY, 72, 13);
  c.fillStyle = '#fff3d1';
  c.fillText(npc.name, x, labelTopY + 10);

  // 頭頂任務標記（黃色 ! 可接、綠色 ? 可領獎）
  const mk = getNpcQuestMarker(npc.id);
  if (mk) {
    const floatY = Math.round(Math.sin(tick * 0.14) * 2);
    c.font = 'bold 15px sans-serif';
    c.strokeStyle = '#1a1008';
    c.lineWidth = 3;
    c.strokeText(mk.symbol, x, labelTopY - 4 + floatY);
    c.fillStyle = mk.color;
    c.fillText(mk.symbol, x, labelTopY - 4 + floatY);
  }
}

function renderTown() {
  if (!TW || typeof ctx === 'undefined') return;
  updateTown();

  const cvs = ctx.canvas;
  const cam = getTownCamera(cvs);
  if (typeof cam.targetX === 'number' && typeof cam.targetY === 'number') {
    TW.camX += (cam.targetX - TW.camX) * 0.18;
    TW.camY += (cam.targetY - TW.camY) * 0.18;
    if (Math.abs(cam.targetX - TW.camX) < 0.3) TW.camX = cam.targetX;
    if (Math.abs(cam.targetY - TW.camY) < 0.3) TW.camY = cam.targetY;
  }
  const renderCam = getTownCamera(cvs);

  ctx.save();
  ctx.scale(cvs.width / TOWN_W, cvs.height / TOWN_H);
  ctx.translate(renderCam.offsetX, renderCam.offsetY);
  ctx.imageSmoothingEnabled = false;

// 1. 城鎮背景圖（載入失敗時自動退回原本的純色草地與道路）
  const bgRec = getTownAssetImg('town_bg.jpg');
  if (bgRec && bgRec.ready && !bgRec.failed) {
    ctx.drawImage(bgRec.img, 0, 0, TOWN_W, TOWN_H);
  } else {
    px(ctx, 0, 0, TOWN_W, TOWN_H, '#4f7d45');
    for (let gx = 12; gx < TOWN_W; gx += 32) {
      for (let gy = 12; gy < TOWN_H; gy += 28) px(ctx, gx, gy, 3, 2, '#5e8f52');
    }
    px(ctx, 276, 16, 88, TOWN_H - 16, '#9c8c74');
    px(ctx, 20, 146, TOWN_W - 40, 64, '#9c8c74');
    ctx.fillStyle = '#b3a38a';
    ctx.beginPath(); ctx.arc(320, 178, 72, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#73634e'; ctx.lineWidth = 3; ctx.stroke();
  }

  // 2. 正下方出城傳送地毯 & 左側莊園入口路標（地面層）
  px(ctx, 290, 332, 60, 26, '#c7963e');
  ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#24160b';
  ctx.fillText('▼ 出城', 320, 349);

  px(ctx, 4, 158, 34, 40, '#c7963e');
  px(ctx, 6, 161, 30, 34, '#d9ab52');
  ctx.font = 'bold 9.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#24160b';
  ctx.fillText('◀', 20, 174);
  ctx.fillText('莊園', 20, 187);

  // 3. 統一 2.5D Y 軸深度排序圖層：中央噴水池 + 4 棟建築 + NPC + 隨從 + 主角
  //    主角經過建築／噴水池後方（y < baseY）時會先被繪製而被自然遮住！
  const drawList = [];

  // 3a. 中央噴水池加入 Y 排序圖層
  drawList.push({
    y: 196,
    fn: () => {
      const fntRec = getTownAssetImg('fountain.png');
      if (fntRec && fntRec.ready && !fntRec.failed) {
        ctx.drawImage(fntRec.img, 320 - 44, 178 - 44, 88, 88);
      } else {
        ctx.fillStyle = '#6c7a89';
        ctx.beginPath(); ctx.arc(320, 178, 28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#48b8e0';
        ctx.beginPath(); ctx.arc(320, 178, 22, 0, Math.PI * 2); ctx.fill();
      }
    }
  });

  // 3b. 4 棟建築加入 Y 排序圖層（依地基前緣 baseY 排序）
  for (const b of TOWN_BUILDINGS) {
    drawList.push({
      y: b.baseY || (b.y + b.h),
      fn: () => {
        const bRec = getTownAssetImg(TOWN_BUILDING_IMGS[b.id]);
        if (bRec && bRec.ready && !bRec.failed) {
          ctx.drawImage(bRec.img, b.x - 10, b.y - 24, b.w + 20, b.h + 28);
        } else {
          px(ctx, b.x, b.y + 34, b.w, b.h - 34, b.wall);
          px(ctx, b.x - 6, b.y, b.w + 12, 38, b.roof);
          px(ctx, b.doorX - 13, b.y + b.h - 32, 26, 32, '#5c3a21');
        }
      }
    });
  }

  // 3c. NPC、隨從與主角
  TOWN_NPCS.forEach(npc => drawList.push({ y: npc.y, fn: () => drawTownNpc(ctx, npc, TW.tick) }));

  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = TW.trail[Math.min(TW.trail.length - 1, (idx + 1) * 14)] || TW.player;
    drawList.push({
      y: pt.y,
      fn: () => {
        if (typeof drawCompanionSprite === 'function') {
          drawCompanionSprite(ctx, pt.x - 14, pt.y - 22, 0.9, cid, TW.tick + idx * 8, pt.dir);
        }
      }
    });
  });

  drawList.push({
    y: TW.player.y,
    fn: () => {
      if (typeof drawHeroSprite === 'function') {
        drawHeroSprite(ctx, TW.player.x - 15, TW.player.y - 28, 1, G.gender, G.classId, TW.player.frame, null, null, TW.player.dir, false);
      } else {
        px(ctx, TW.player.x - 8, TW.player.y - 16, 16, 16, '#ffe066');
      }
    }
  });

  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(item => item.fn());

  // 5. 置頂建築招牌名牌（永遠在角色／建築上方，不會被遮住，且靠近時亮金框提示）
  for (const b of TOWN_BUILDINGS) {
    const near = Math.hypot(TW.player.x - b.doorX, TW.player.y - b.doorY) < 95;
    const signW = b.w - 44;
    const signX = Math.round(b.x + 22);
    const signY = Math.max(4, Math.round(b.y - 20));
    ctx.fillStyle = near ? 'rgba(38, 24, 12, 0.96)' : 'rgba(26, 16, 10, 0.84)';
    ctx.fillRect(signX, signY, signW, 17);
    ctx.strokeStyle = near ? '#ffe066' : '#e5b24c';
    ctx.lineWidth = near ? 1.8 : 1.2;
    ctx.strokeRect(signX, signY, signW, 17);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = near ? '#fff7cf' : '#fff4d2';
    ctx.fillText(`${b.icon} ${b.name}`, b.x + b.w / 2, signY + 13);
  }

  if (TW.target) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(TW.target.x, TW.target.y, 6 + Math.sin(TW.tick * 0.25) * 2, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();
}

/* ============================================================
   6. NPC 互動與 4 棟建築彈窗
   ============================================================ */
function triggerTownInteract() {
  if (!TW) return;
  if (TW.nearNpc) {
    openTownNpcModal(TW.nearNpc.id);
  } else if (TW.nearHomestead) {
    if (typeof enterHomestead === 'function') enterHomestead({ x: 582, y: 188, dir: 'left' });
  } else if (TW.nearExit) {
    if (typeof exitTownToWorld === 'function') exitTownToWorld();
    else setMode('world');
  }
}

function exitTownToWorld(skipGuide = false) {
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof closeTownModal === 'function') closeTownModal();
  if (typeof closeModal === 'function') closeModal();

  // 當玩家準備出城出發探險時：若下一個目標地下城尚未聽過公會出發方位提醒，自動以對話框告知出城後的方向
  if (!skipGuide && G && !G._isGuestPlaceholder && typeof getNextTargetDungeonInfo === 'function' && typeof openGuildDirectionDialogue === 'function' && typeof ensureStoryState === 'function') {
    const nextInfo = getNextTargetDungeonInfo();
    const st = ensureStoryState();
    if (nextInfo && st.lastGuidedDepartureDgId !== nextInfo.dgId) {
      st.lastGuidedDepartureDgId = nextInfo.dgId;
      if (typeof persist === 'function') persist();
      openGuildDirectionDialogue(() => exitTownToWorld(true), true);
      return;
    }
  }

  if (typeof DG !== 'undefined' && DG && DG._isWorldBattle) DG = null;
  if (typeof BT !== 'undefined') BT = null;
  if (typeof WM !== 'undefined') {
    if (!WM && typeof initWorldMapState === 'function') initWorldMapState();
    if (WM) {
      WM.player.x = WM_TOWN_POS.x;
      WM.player.y = WM_TOWN_POS.y + 72;
      WM.player.dir = 'down';
      WM.player.moving = false;
      WM.target = null;
      WM.nearbyInteract = null;
      WM.encounterCooldown = 90;
      if (G) G.worldPos = { x: Math.round(WM.player.x), y: Math.round(WM.player.y), v: 4 };
      if (typeof updateActiveSectors === 'function') updateActiveSectors();
      if (typeof updateWorldCamera === 'function') updateWorldCamera(true);
    }
  }
  if (typeof setMode === 'function') setMode('world');
}

function showTownModal(html, venue = '') {
  const bd = $('modalBackdrop'), card = $('modalCard');
  if (!bd || !card) return;
  window._lastModalSwapMs = Date.now();
  if (venue) card.setAttribute('data-venue', venue);
  else card.removeAttribute('data-venue');
  card.innerHTML = html;
  bd.classList.add('open');
}

function closeTownModal() {
  clearInterval(townMinigameTimer);
  townMinigameTimer = null;
  const card = $('modalCard');
  if (card) card.removeAttribute('data-venue');
  if (typeof closeModal === 'function') closeModal();
  else if ($('modalBackdrop')) $('modalBackdrop').classList.remove('open');
}

function _npcIcon(key, size = 34) {
  return (typeof uiIconHtml === 'function') ? uiIconHtml(key, size) : '';
}

function renderNpcHeader(npc, extraRight = '') {
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <h3 style="margin:0;color:#ffe08a;">${npc.icon} ${npc.role} — ${npc.name}</h3>
      <button type="button" class="dg-btn" onclick="closeTownModal()">✖ 關閉</button>
    </div>
    <div style="display:flex;align-items:center;gap:10px;padding:8px;background:rgba(0,0,0,0.25);border:1px solid #6b4b24;border-radius:8px;margin-bottom:10px;">
      ${getNpcPortraitHtml(npc)}
      <div style="font-size:12px;color:#e6d7bd;line-height:1.5;">
        「${npc.greeting}」${extraRight}
      </div>
    </div>`;
}

function openTownNpcModal(npcId) {
  const npc = TOWN_NPCS.find(n => n.id === npcId);
  if (!npc) return;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  const openFacility = () => {
    if (npc.buildingId === 'potion_shop') return openPotionShopModal(npc);
    if (npc.buildingId === 'blacksmith')  return openBlacksmithModal(npc);
    if (npc.buildingId === 'restaurant')  return openRestaurantModal(npc);
    if (npc.buildingId === 'guild')       return openGuildModal(npc);
    if (npc.buildingId === 'minigame')    return openMinigameIntroModal(npc);
  };
  if (typeof openNpcStoryDialogue === 'function') {
    openNpcStoryDialogue(npc, openFacility);
  } else {
    openFacility();
  }
}

// --- 黃銅小館（餐廳：付費內用前 7 種戰前餐，不可外帶） ---
const RESTAURANT_MEAL_PRICES = {
  toast_herb:    120,
  skewer_fire:   200,
  pie_frost:     220,
  french_toast:  360,
  pasta_truffle: 420,
  feast_star:    680,
  sundae_star:   680
};

function getRestaurantMenuItems() {
  const catalog = (typeof RECIPES_CATALOG !== 'undefined' && Array.isArray(RECIPES_CATALOG)) ? RECIPES_CATALOG : [];
  return catalog
    .filter(r => r && r.mode === 'meal')
    .slice(0, 7)
    .map(r => ({ ...r, price: RESTAURANT_MEAL_PRICES[r.id] || 200 }));
}

function openRestaurantModal(npc, view = 'hub') {
  const chefNpc = npc || TOWN_NPCS.find(n => n.id === 'npc_chef');
  const activeMeal = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : null;

  if (view === 'hub') {
    const mealStatus = activeMeal
      ? `生效中：${activeMeal.name}（剩 ${activeMeal.battlesLeft} 場）`
      : '目前無生效中的戰前餐';
    showTownModal(`
      ${renderNpcHeader(chefNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>｜<span style="color:#ffcca3;">僅限內用，不可外帶</span>`)}
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-gold" onclick="openRestaurantModal(null, 'menu')">
          ${_npcIcon('restaurant', 42)}
          <div class="npc-hub-title">內用戰前餐</div>
          <div class="npc-hub-sub">瀏覽 7 道現做招牌料理，享用後立即套用戰前增益</div>
        </button>
        <button type="button" class="npc-hub-card tone-green" onclick="openRestaurantModal(null, 'status')">
          ${_npcIcon('heal', 42)}
          <div class="npc-hub-title">目前料理效果</div>
          <div class="npc-hub-sub">${mealStatus}</div>
        </button>
      </div>
    `, 'restaurant');
    return;
  }

  if (view === 'status') {
    const body = activeMeal
      ? `<div class="card-item selected" style="padding:12px;border-color:#7ef2c8;background:#1a362b !important;">
           <div style="font-size:15px;font-weight:800;color:#e6fff2;">${activeMeal.icon || ''} ${activeMeal.name}</div>
           <div style="font-size:12px;color:#b8f0cf;margin-top:4px;">剩餘場數：<strong>${activeMeal.battlesLeft}</strong> 場戰鬥</div>
           <div style="font-size:11.5px;color:#ffe6a3;margin-top:6px;">${(typeof RECIPE_BY_ID !== 'undefined' && RECIPE_BY_ID[activeMeal.id]) ? RECIPE_BY_ID[activeMeal.id].effectText : '效果生效中'}</div>
         </div>`
      : `<div class="card-item" style="text-align:center;padding:18px;color:var(--muted);">目前沒有生效中的戰前餐。<br><span style="font-size:11px;">點餐享用後會立即啟動增益效果！</span></div>`;
    showTownModal(`
      ${renderNpcHeader(chefNpc)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openRestaurantModal(null, 'hub')">← 返回黃銅小館</button>
        <span class="npc-sub-title">目前料理效果</span>
      </div>
      ${body}
    `, 'restaurant');
    return;
  }

  const menu = getRestaurantMenuItems();
  const activeHtml = activeMeal
    ? `<div style="padding:6px 9px;background:rgba(42,102,68,0.45);border:1px solid #7ef2c8;font-size:11.5px;color:#d8ffe4;margin-bottom:8px;">
        目前生效中：<strong>${activeMeal.icon || ''} ${activeMeal.name}</strong>（剩餘 ${activeMeal.battlesLeft} 場）｜點新餐點將覆蓋效果
      </div>`
    : `<div style="padding:6px 9px;background:rgba(36,24,16,0.68);border:1px solid #6b4b24;font-size:11.5px;color:#d9cca8;margin-bottom:8px;">
        <strong>內用限定（不可外帶）</strong>：點餐後效果立即套用至接下來數場戰鬥。
      </div>`;

  const cardsHtml = menu.map(item => {
    const canBuy = (G.gold || 0) >= item.price;
    const iconHtml = (typeof renderFoodIcon === 'function') ? renderFoodIcon(item.id, 38, false) : `<span style="font-size:26px;">${item.icon}</span>`;
    const rarColor = item.rarity === '傳說' ? '#ffe066' : item.rarity === '稀有' ? '#7cc0ff' : item.rarity === '精良' ? '#7ef2c8' : '#d6c5ae';
    return `<div class="card-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-color:#7a5832;font-size:11.5px;">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <div style="width:42px;height:42px;background:#21140d;border:1px solid ${rarColor};display:flex;align-items:center;justify-content:center;flex-shrink:0;">${iconHtml}</div>
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <strong style="color:#fff4cc;font-size:12.5px;">${item.name}</strong>
            <span class="badge" style="font-size:10px;border-color:${rarColor};color:${rarColor};">${item.rarity}</span>
          </div>
          <div style="color:#b8f0cf;font-size:10.5px;margin-top:2px;">${item.effectText}</div>
        </div>
      </div>
      <button type="button" class="dg-btn" style="flex-shrink:0;padding:6px 10px;font-size:11px;${canBuy ? 'background:#8a5620;border-color:#ffd885;color:#fff6d6;' : 'opacity:0.5;'}" ${canBuy ? '' : 'disabled'} onclick="dineInRestaurantMeal('${item.id}')">${item.price} 金<br>內用</button>
    </div>`;
  }).join('');

  showTownModal(`
    ${renderNpcHeader(chefNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>`)}
    <div class="npc-sub-bar">
      <button type="button" class="dg-btn" onclick="openRestaurantModal(null, 'hub')">← 返回黃銅小館</button>
      <span class="npc-sub-title">內用戰前餐菜單</span>
    </div>
    ${activeHtml}
    <div style="display:flex;flex-direction:column;gap:6px;max-height:310px;overflow-y:auto;padding-right:2px;">
      ${cardsHtml || '<div style="color:#9e9285;font-size:12px;">今日餐點準備中……</div>'}
    </div>
  `, 'restaurant');
}

function dineInRestaurantMeal(recipeId) {
  const menu = getRestaurantMenuItems();
  const r = menu.find(x => x.id === recipeId);
  if (!r) return;
  if ((G.gold || 0) < r.price) {
    if (typeof showToast === 'function') showToast(`💰 金幣不足！需要 ${r.price} 金幣。`);
    return;
  }
  const hs = (typeof ensureHomesteadState === 'function') ? ensureHomesteadState() : (G.homestead = G.homestead || {});
  const prev = (typeof getActiveMealBuff === 'function') ? getActiveMealBuff() : hs.activeMeal;
  G.gold -= r.price;
  // 僅限內用：直接啟用戰前餐 Buff，絕不增加背包外帶庫存 (hs.foodCounts)
  hs.activeMeal = {
    id: r.id, name: r.name, icon: r.icon,
    battlesLeft: r.battles || 3,
    buff: { ...(r.mealBuff || {}) }
  };
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxHeal) AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  const replaceMsg = prev ? `（已覆蓋原本的「${prev.name}」）` : '';
  if (typeof showToast === 'function') {
    showToast(`🍽️ 在黃銅小館享用了「${r.name}」！效果持續 ${r.battles || 3} 場戰鬥${replaceMsg}`);
  }
  openRestaurantModal(TOWN_NPCS.find(n => n.id === 'npc_chef'));
}

// --- 煉金藥店（兩大分類：藥水與強化 ／ 攻擊魔導具） ---
function openPotionShopModal(npc, category = 'hub') {
  const alchNpc = npc || TOWN_NPCS.find(n => n.id === 'npc_alchemist');
  if (category === 'hub') {
    showTownModal(`
      ${renderNpcHeader(alchNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>`)}
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-green" onclick="openPotionShopModal(null, 'potions')">
          ${_npcIcon('alchemy', 42)}
          <div class="npc-hub-title">藥水與強化</div>
          <div class="npc-hub-sub">回復／魔力藥水・高級藥水・攻防強化道具</div>
        </button>
        <button type="button" class="npc-hub-card tone-red" onclick="openPotionShopModal(null, 'magic')">
          ${_npcIcon('magic', 42)}
          <div class="npc-hub-title">攻擊魔導具</div>
          <div class="npc-hub-sub">單體／全體屬性口袋魔法（未來陷阱道具區）</div>
        </button>
        <button type="button" class="npc-hub-card wide tone-void" onclick="openPotionShopModal(null, 'cards')">
          ${_npcIcon('quest', 38)}
          <div>
            <div class="npc-hub-title">技能卡片（限購 1 次・不可出售）</div>
            <div class="npc-hub-sub">依等級解鎖 Lv.1／Lv.30／Lv.50 主動與強力被動技能卡</div>
          </div>
        </button>
      </div>
    `, 'alchemy');
    return;
  }

  if (category === 'cards') {
    const lo = (typeof ensureSkillLoadoutState === 'function') ? ensureSkillLoadoutState() : { learned: [], equipped: [] };
    const cardIds = (typeof SKILL_CARD_SHOP_IDS !== 'undefined') ? SKILL_CARD_SHOP_IDS : [];
    const tiers = [
      { minLv: 1,  title: '🔰 入門技能卡（Lv.1～29｜單張 1,000 金幣）' },
      { minLv: 30, title: '⚔️ 進階技能卡（Lv.30 以上｜單張 5,000 金幣）' },
      { minLv: 50, title: '🌌 終極技能卡（Lv.50 以上｜單張 10,000 金幣）' }
    ];
    const htmlTiers = tiers.map(t => {
      const items = cardIds.map(id => SKILLS[id]).filter(sk => sk && sk.cardMinLv === t.minLv);
      const rowsHtml = items.map(sk => {
        const owned = lo.learned.includes(sk.id);
        const lvLocked = (G.level || 1) < (sk.cardMinLv || 1);
        const classOk = (typeof canClassUseSkillCard === 'function') ? canClassUseSkillCard(G.classId, sk.id) : true;
        const canBuy = !owned && !lvLocked && classOk && (G.gold || 0) >= sk.cardPrice;
        const tag = sk.passive ? '<span class="badge" style="background:#3a2457;color:#e5c3ff;">被動</span>'
          : sk.cat === 'melee' ? '<span class="badge" style="background:#5c2020;color:#ffb4b4;">近戰</span>'
          : '<span class="badge" style="background:#1c3d5c;color:#a8dcff;">遠程</span>';
        const restrict = Array.isArray(sk.allowedClasses)
          ? (sk.allowedClasses.includes('mage') ? '<span style="color:#ffbe76;font-size:10px;">（僅限遠程職業）</span>' : '<span style="color:#ffbe76;font-size:10px;">（僅限近戰職業）</span>')
          : '';
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;background:rgba(255,255,255,0.05);border:1px solid ${owned ? '#5fb8a0' : '#78552a'};border-radius:8px;margin-bottom:6px;opacity:${(!owned && (lvLocked || !classOk)) ? 0.6 : 1};">
            <div style="flex:1;min-width:140px;">
              <strong>${sk.name}</strong> ${tag} ${restrict}
              <div style="font-size:11px;color:#cbbba0;margin-top:2px;">${sk.effect}</div>
            </div>
            <div style="flex-shrink:0;">
              ${owned
                ? `<span style="font-size:11px;color:#7ef2c8;font-weight:700;">✅ 已習得</span>`
                : lvLocked
                  ? `<button type="button" class="dg-btn" disabled>需 Lv.${sk.cardMinLv}</button>`
                  : !classOk
                    ? `<button type="button" class="dg-btn" disabled>職業不符</button>`
                    : `<button type="button" class="dg-btn" ${canBuy ? '' : 'disabled'} onclick="buySkillCard('${sk.id}')">💰 ${sk.cardPrice}</button>`}
            </div>
          </div>`;
      }).join('');
      return `<div style="margin-top:8px;"><div style="font-size:12px;font-weight:800;color:#ffe6a3;margin-bottom:5px;">${t.title}</div>${rowsHtml}</div>`;
    }).join('');
    showTownModal(`
      ${renderNpcHeader(alchNpc, `<br>目前金幣：<strong>💰 ${G.gold || 0}</strong>（每張技能卡限購 1 次・不可出售）`)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openPotionShopModal(null, 'hub')">← 返回煉金藥店</button>
        <span class="npc-sub-title">技能卡片商店</span>
      </div>
      <div style="max-height:330px;overflow-y:auto;padding-right:2px;">${htmlTiers}</div>
    `, 'alchemy');
    return;
  }

  const potionsCatalog = [
    { key: 'hpPot',     name: '❤️ 回復藥水',     desc: '回復 40% 最大 HP',     price: 40 },
    { key: 'mpPot',     name: '💙 魔力藥水',     desc: '回復 40% 最大 MP',     price: 40 },
    { key: 'hiHpPot',   name: '💖 高級回復藥水', desc: '回復 80% 最大 HP',     price: 120 },
    { key: 'hiMpPot',   name: '💎 高級魔力藥水', desc: '回復 80% 最大 MP',     price: 120 },
    { key: 'atkElixir', name: '⚔️ 攻擊強化藥',   desc: '戰鬥 3 回合攻擊 +30%', price: 150 },
    { key: 'defElixir', name: '🛡️ 防禦強化藥',   desc: '戰鬥 3 回合防禦 +30%', price: 150 }
  ];
  const magicCatalog = [
    { key: 'pocketWater',    name: '💧 水口袋魔法',       desc: '單體水屬性小傷（攻擊力×0.2・無視防禦）', price: 100 },
    { key: 'pocketFire',     name: '🔥 火口袋魔法',       desc: '單體火屬性小傷（攻擊力×0.2・無視防禦）', price: 100 },
    { key: 'pocketGrass',    name: '🌿 草口袋魔法',       desc: '單體草屬性小傷（攻擊力×0.2・無視防禦）', price: 100 },
    { key: 'pocketLight',    name: '✨ 光口袋魔法',       desc: '單體光屬性小傷（攻擊力×0.2・無視防禦）', price: 100 },
    { key: 'pocketDark',     name: '🌑 暗口袋魔法',       desc: '單體暗屬性小傷（攻擊力×0.2・無視防禦）', price: 100 },
    { key: 'pocketAoeWater', name: '💧 水全體口袋魔法',   desc: '全體水屬性小傷（攻擊力×0.2・無視防禦）', price: 250 },
    { key: 'pocketAoeFire',  name: '🔥 火全體口袋魔法',   desc: '全體火屬性小傷（攻擊力×0.2・無視防禦）', price: 250 },
    { key: 'pocketAoeGrass', name: '🌿 草全體口袋魔法',   desc: '全體草屬性小傷（攻擊力×0.2・無視防禦）', price: 250 },
    { key: 'pocketAoeLight', name: '✨ 光全體口袋魔法',   desc: '全體光屬性小傷（攻擊力×0.2・無視防禦）', price: 250 },
    { key: 'pocketAoeDark',  name: '🌑 暗全體口袋魔法',   desc: '全體暗屬性小傷（攻擊力×0.2・無視防禦）', price: 250 }
  ];

  const isMagic = (category === 'magic');
  const catalog = isMagic ? magicCatalog : potionsCatalog;
  const rows = catalog.map(it => {
    const owned = (G.items && G.items[it.key]) || 0;
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px;background:rgba(255,255,255,0.05);border:1px solid #78552a;border-radius:8px;margin-bottom:6px;">
        <div style="flex:1;min-width:140px;">
          <strong>${it.name}</strong> <span style="font-size:11px;color:#a8e6cf;">(持有: ${owned})</span>
          <div style="font-size:11px;color:#cbbba0;">${it.desc}（單價 💰${it.price}）</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <input type="number" min="1" max="99" value="1" id="townQty_${it.key}" aria-label="${it.name} 購買數量"
            oninput="updateTownPotPrice('${it.key}', ${it.price})"
            style="width:58px;padding:4px 6px;font-size:14px;text-align:center;background:#21150e;color:#f7ebd8;border:1.5px solid #96682b;border-radius:6px;">
          <button type="button" class="dg-btn" id="townBuy_${it.key}" onclick="buyTownPotion('${it.key}', ${it.price}, '${it.name}', '${category}')">💰 ${it.price}</button>
        </div>
      </div>`;
  }).join('');

  const trapNote = isMagic
    ? `<div style="font-size:11px;color:#cbbba0;margin-top:6px;padding:6px 8px;border:1px dashed #78552a;border-radius:6px;">🪤 <strong>陷阱道具專區</strong>：預留欄位，後續更新開放販售！</div>`
    : '';
  const navHtml = `
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
      <button type="button" class="dg-btn" onclick="openPotionShopModal(null, 'hub')">← 返回分類</button>
      <button type="button" class="skill-tab ${!isMagic?'active':''}" onclick="openPotionShopModal(null, 'potions')">🧪 藥水與強化</button>
      <button type="button" class="skill-tab ${isMagic?'active':''}" onclick="openPotionShopModal(null, 'magic')">🪄 攻擊魔導具</button>
    </div>`;

  showTownModal(renderNpcHeader(alchNpc, `<br>目前金幣：<strong>💰 ${G.gold || 0}</strong>（可輸入數量 1～99 批量購買）`) + navHtml + rows + trapNote);
}

function getClampedQty(rawVal) {
  const n = Math.floor(Number(rawVal));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(99, n);
}

function updateTownPotPrice(key, price) {
  const inp = document.getElementById('townQty_' + key);
  const btn = document.getElementById('townBuy_' + key);
  if (!inp || !btn) return;
  const qty = inp.value === '' ? 1 : getClampedQty(inp.value);
  if (inp.value !== '' && Number(inp.value) !== qty) inp.value = String(qty);
  const total = price * qty;
  btn.textContent = `💰 ${total}`;
  btn.disabled = (G.gold || 0) < total;
}

function buyTownPotion(key, price, label = '', category = 'potions') {
  const inp = document.getElementById('townQty_' + key);
  const qty = getClampedQty(inp ? inp.value : 1);
  const total = price * qty;
  if ((G.gold || 0) < total) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
    if (typeof showToast === 'function') showToast(`金幣不足！需要 💰${total}（目前 ${G.gold || 0}）`);
    return;
  }
  G.gold -= total;
  if (!G.items) G.items = {};
  G.items[key] = (G.items[key] || 0) + qty;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`🛒 已購買 ${label || key} ×${qty}（花費 💰${total}）`);
  openPotionShopModal(TOWN_NPCS.find(n => n.id === 'npc_alchemist'), category);
}

function buySkillCard(skillId) {
  const sk = (typeof SKILLS !== 'undefined') ? SKILLS[skillId] : null;
  if (!sk || !sk.isCard) return;
  const lo = (typeof ensureSkillLoadoutState === 'function') ? ensureSkillLoadoutState() : { learned: [], equipped: [] };
  if (lo.learned.includes(skillId)) return showToast('這張技能卡已經習得過了（限購 1 次）！');
  if ((G.level || 1) < (sk.cardMinLv || 1)) return showToast(`🔒 等級不足！需要 Lv.${sk.cardMinLv}`);
  if (typeof canClassUseSkillCard === 'function' && !canClassUseSkillCard(G.classId, skillId)) {
    return showToast('🔒 目前職業無法使用這張技能卡！');
  }
  if ((G.gold || 0) < sk.cardPrice) {
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
    return showToast(`金幣不足！需要 💰${sk.cardPrice}（目前 ${G.gold || 0}）`);
  }
  G.gold -= sk.cardPrice;
  G.learnedSkills.push(skillId);
  let equipMsg = '（技能欄已滿 8/8，已存入背包「技能調整」）';
  if (G.equippedSkills.length < (typeof MAX_EQUIPPED_SKILLS !== 'undefined' ? MAX_EQUIPPED_SKILLS : 8)) {
    G.equippedSkills.push(skillId);
    equipMsg = '（已自動裝備至技能欄！）';
  }
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  showToast(`📜 成功習得技能卡「${sk.name}」！${equipMsg}`);
  openPotionShopModal(TOWN_NPCS.find(n => n.id === 'npc_alchemist'), 'cards');
}

// --- 主線與支線任務列表渲染 ---
function renderQuestRowsByIds(qIdList, npcId, isMainBoard = false) {
  ensureQuestState();
  return qIdList.map(qId => {
    const q = SIDE_QUESTS[qId];
    if (!q) return '';
    const done = G.quests.completed.includes(qId);
    const active = G.quests.active[qId] !== undefined;
    const prog = active ? G.quests.active[qId] : 0;
    const mainLocked = q.isMain && !done && !active && !isMainQuestUnlocked(q);
    const lvLocked = !done && !active && !mainLocked && !!q.minLv && ((G.level || 1) < q.minLv);
    const targetView = isMainBoard ? 'main' : (npcId === 'npc_smith' ? 'quests' : 'side');
    let btnHtml = '';
    if (done) btnHtml = `<span style="font-size:11px;color:#7ef2c8;font-weight:700;">✅ 已完成</span>`;
    else if (active && prog >= q.target) btnHtml = `<button type="button" class="dg-btn" style="background:#2a6e54;border-color:#7ef2c8;" onclick="event.stopPropagation();if(!claimSideQuest('${qId}')) openGuildOrNpcAfterQuest('${npcId}','${targetView}')">🎁 領取獎勵</button>`;
    else if (active) btnHtml = `<span style="font-size:11px;color:#ffe066;font-weight:700;">調查中 (${prog}/${q.target})</span>`;
    else if (mainLocked) btnHtml = `<button type="button" class="dg-btn" disabled style="opacity:0.6;">🔒 待解鎖</button>`;
    else if (lvLocked) btnHtml = `<button type="button" class="dg-btn" disabled style="opacity:0.65;">🔒 需 Lv.${q.minLv}</button>`;
    else btnHtml = `<button type="button" class="dg-btn" style="${isMainBoard ? 'background:#7a4f16;border-color:#ffe066;color:#fff7d6;' : ''}" onclick="event.stopPropagation();if(!acceptSideQuest('${qId}')) openGuildOrNpcAfterQuest('${npcId}','${targetView}')">📜 接取${isMainBoard ? '主線' : ''}</button>`;

    const accRewardHtml = q.reward.accessory ? (() => {
      const a = q.reward.accessory;
      const rCol = (typeof rarityByName === 'function') ? rarityByName(a.rarity).color : '#ffe08a';
      const affTxt = a.affixes.map(f => `${f.label}+${f.val}${f.unit}`).join('｜');
      return `<div style="font-size:10px;color:${rCol};margin-top:2px;">💍 報酬飾品：<strong>${a.name}（${a.rarity}）</strong>｜${affTxt}</div>`;
    })() : '';

    const highlightMain = isMainBoard && !done && !mainLocked;
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;background:${highlightMain ? 'rgba(218,165,55,0.14)' : 'rgba(255,255,255,0.05)'};border:1px solid ${highlightMain ? '#e5b24c' : '#78552a'};border-radius:8px;margin-bottom:6px;opacity:${(lvLocked || mainLocked) ? 0.6 : 1};">
        <div>
          <strong style="color:${isMainBoard ? '#ffe066' : '#ffe699'};">${q.title}</strong>${q.minLv ? ` <span class="badge" style="font-size:9.5px;margin-left:4px;">需 Lv.${q.minLv}</span>` : ''}
          <div style="font-size:11px;color:#cbbba0;">${mainLocked ? '完成前一階段【探索地下城】主線委託後開放接取。' : q.desc}</div>
          <div style="font-size:10px;color:#a8e6cf;">獎勵：💰 ${q.reward.gold} 金幣、✨ ${q.reward.exp} EXP</div>
          ${accRewardHtml}
        </div>
        <div style="flex-shrink:0;">${btnHtml}</div>
      </div>`;
  }).join('');
}

function openGuildOrNpcAfterQuest(npcId, view = 'hub') {
  const npc = TOWN_NPCS.find(n => n.id === npcId);
  if (!npc) return;
  if (npc.buildingId === 'guild') return openGuildModal(npc, view);
  if (npc.buildingId === 'blacksmith') return openBlacksmithModal(npc, view === 'side' ? 'quests' : view);
  return openTownNpcModal(npcId);
}

function renderQuestRowsForNpc(npcId) {
  ensureQuestState();
  const npc = TOWN_NPCS.find(n => n.id === npcId);
  if (!npc || !npc.questIds.length) return '';
  const sideIds = npc.questIds.filter(id => !(SIDE_QUESTS[id] && SIDE_QUESTS[id].isMain));
  return renderQuestRowsByIds(sideIds, npcId, false);
}

// --- 蒸氣打鐵舖 ---
function hasUnlockedCalamityForge() {
  if (!G) return false;
  if (G.stats && (G.stats.calamityKills || 0) > 0) return true;
  if (G.items && (G.items.killerCore || 0) > 0) return true;
  if (Array.isArray(G.weapons) && G.weapons.some(w => w && w.calamity)) return true;
  if (Array.isArray(G.armors) && G.armors.some(a => a && a.calamity)) return true;
  return false;
}

function openBlacksmithModal(npc, view = 'hub') {
  const smithNpc = npc || TOWN_NPCS.find(n => n.id === 'npc_smith');
  const wep = (typeof getWeapon === 'function') ? getWeapon() : null;
  const arm = (typeof getArmor === 'function') ? getArmor() : null;
  const upgCost = (wep && typeof getWeaponUpgradeCost === 'function') ? getWeaponUpgradeCost(wep) * 25 : 150;
  const upgGain = (wep && typeof getWeaponUpgradeGain === 'function') ? getWeaponUpgradeGain(wep) : 3;
  const armUpgCost = (arm && typeof getArmorUpgradeCost === 'function') ? getArmorUpgradeCost(arm) * 25 : 150;
  const armUpgGain = (arm && typeof getArmorUpgradeGain === 'function') ? getArmorUpgradeGain(arm) : 3;
  const maxForgeLv = (typeof MAX_FORGE_LV !== 'undefined') ? MAX_FORGE_LV : 5;
  const isWepMaxed = wep && (wep.upgLv || 0) >= maxForgeLv;
  const isArmMaxed = arm && (arm.upgLv || 0) >= maxForgeLv;
  const calUnlocked = hasUnlockedCalamityForge();
  const coreCnt = (typeof getKillerCoreCount === 'function') ? getKillerCoreCount() : ((G.items && G.items.killerCore) || 0);
  const coreInfo = calUnlocked ? `｜暗夜魔核：<strong style="color:#e879f9;">${coreCnt}</strong>` : '';

  if (view === 'hub') {
    showTownModal(`
      ${renderNpcHeader(smithNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>${coreInfo}`)}
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-red" onclick="openBlacksmithModal(null, 'upgrade')">
          ${_npcIcon('anvil', 40)}
          <div class="npc-hub-title">裝備強化</div>
          <div class="npc-hub-sub">武器 (+${wep ? (wep.upgLv || 0) : 0}/${maxForgeLv})・防具 (+${arm ? (arm.upgLv || 0) : 0}/${maxForgeLv})</div>
        </button>
        <button type="button" class="npc-hub-card tone-blue" onclick="openBlacksmithModal(null, 'shop')">
          ${_npcIcon('shield', 40)}
          <div class="npc-hub-title">裝備商店</div>
          <div class="npc-hub-sub">武器購買／抽卡・防具購買</div>
        </button>
        ${calUnlocked ? `
        <button type="button" class="npc-hub-card tone-void" onclick="openBlacksmithModal(null, 'special')">
          ${_npcIcon('calamity', 40)}
          <div class="npc-hub-title">殺手限定與售出</div>
          <div class="npc-hub-sub">暗夜魔核限定鍛造・多餘裝備變現</div>
        </button>` : `
        <button type="button" class="npc-hub-card tone-gold" onclick="closeTownModal();if(typeof openBlacksmithShopModal==='function')openBlacksmithShopModal('sell')">
          ${_npcIcon('sell', 40)}
          <div class="npc-hub-title">裝備售出</div>
          <div class="npc-hub-sub">將多餘的武器、防具、飾品換成金幣</div>
        </button>`}
        <button type="button" class="npc-hub-card tone-gold" onclick="openBlacksmithModal(null, 'quests')">
          ${_npcIcon('quest', 40)}
          <div class="npc-hub-title">鐵匠委託</div>
          <div class="npc-hub-sub">討伐魔物領取固定詞條精良以上飾品</div>
        </button>
      </div>
    `, 'blacksmith');
    return;
  }

  if (view === 'upgrade') {
    showTownModal(`
      ${renderNpcHeader(smithNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>`)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openBlacksmithModal(null, 'hub')">← 返回鐵匠舖</button>
        <span class="npc-sub-title">武器與防具強化（上限 +${maxForgeLv} 級）</span>
      </div>
      <div class="card-item selected" style="padding:12px 14px;margin-bottom:10px;">
        <div style="font-size:14.5px;font-weight:800;color:#ffe6a3;">⚔️ ${wep ? `${wep.name} (+${wep.upgLv || 0}/${maxForgeLv})` : '未裝備武器'}</div>
        <div style="font-size:12px;color:#d6c8ad;margin:5px 0 10px;">${isWepMaxed ? `此武器已達最高鍛造上限 (+${maxForgeLv}級)` : `目前攻擊力 ${wep ? wep.atk : 0}｜強化後攻擊力 +${upgGain}（費用 ${upgCost} 金幣）`}</div>
        ${wep ? `<button type="button" class="btn btn-primary" style="width:100%;padding:10px;font-size:14px;" ${isWepMaxed ? 'disabled' : `onclick="forgeUpgradeCurrentWeapon(${upgCost}, ${upgGain})"`}>${isWepMaxed ? `已達上限 (+${maxForgeLv}級)` : `強化武器（${upgCost} 金幣）`}</button>` : ''}
      </div>
      <div class="card-item selected" style="padding:12px 14px;border-color:#5dade2;">
        <div style="font-size:14.5px;font-weight:800;color:#a8dcff;">🛡️ ${arm ? `${arm.name} (+${arm.upgLv || 0}/${maxForgeLv})` : '未裝備防具'}</div>
        <div style="font-size:12px;color:#d6c8ad;margin:5px 0 10px;">${isArmMaxed ? `此防具已達最高鍛造上限 (+${maxForgeLv}級)` : `目前防禦力 ${arm ? arm.def : 0}｜強化後防禦力 +${armUpgGain}（費用 ${armUpgCost} 金幣）`}</div>
        ${arm ? `<button type="button" class="btn btn-primary" style="width:100%;padding:10px;font-size:14px;" ${isArmMaxed ? 'disabled' : `onclick="forgeUpgradeCurrentArmor(${armUpgCost}, ${armUpgGain})"`}>${isArmMaxed ? `已達上限 (+${maxForgeLv}級)` : `強化防具（${armUpgCost} 金幣）`}</button>` : ''}
      </div>
    `, 'blacksmith');
    return;
  }

  if (view === 'shop' && typeof openBlacksmithShopModal === 'function') {
    showTownModal(`
      ${renderNpcHeader(smithNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>`)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openBlacksmithModal(null, 'hub')">← 返回鐵匠舖</button>
        <span class="npc-sub-title">武器與防具鍛造</span>
      </div>
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-red" onclick="closeTownModal();openBlacksmithShopModal('weapons')">
          ${_npcIcon('anvil', 42)}
          <div class="npc-hub-title">武器購買／抽卡</div>
          <div class="npc-hub-sub">選購武器與碎片鍛造抽卡</div>
        </button>
        <button type="button" class="npc-hub-card tone-blue" onclick="closeTownModal();openBlacksmithShopModal('armors')">
          ${_npcIcon('shield', 42)}
          <div class="npc-hub-title">防具購買</div>
          <div class="npc-hub-sub">選購各式職業護甲與強化特效</div>
        </button>
      </div>
    `, 'blacksmith');
    return;
  }

  if (view === 'special' && typeof openBlacksmithShopModal === 'function') {
    showTownModal(`
      ${renderNpcHeader(smithNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>｜暗夜魔核：<strong style="color:#e879f9;">${coreCnt}</strong>`)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openBlacksmithModal(null, 'hub')">← 返回鐵匠舖</button>
        <span class="npc-sub-title">殺手限定鍛造與裝備售出</span>
      </div>
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-void" onclick="closeTownModal();openBlacksmithShopModal('calamity')">
          ${_npcIcon('calamity', 42)}
          <div class="npc-hub-title">殺手限定鍛造</div>
          <div class="npc-hub-sub">消耗暗夜魔核打造套裝【殺手剋星】</div>
        </button>
        <button type="button" class="npc-hub-card tone-gold" onclick="closeTownModal();openBlacksmithShopModal('sell')">
          ${_npcIcon('sell', 42)}
          <div class="npc-hub-title">裝備售出</div>
          <div class="npc-hub-sub">將未裝備武器、防具、飾品換成金幣</div>
        </button>
      </div>
    `, 'blacksmith');
    return;
  }

  showTownModal(`
    ${renderNpcHeader(smithNpc)}
    <div class="npc-sub-bar">
      <button type="button" class="dg-btn" onclick="openBlacksmithModal(null, 'hub')">← 返回鐵匠舖</button>
      <span class="npc-sub-title">鐵匠委託任務</span>
    </div>
    <div style="max-height:330px;overflow-y:auto;padding-right:2px;">
      ${renderQuestRowsForNpc('npc_smith')}
    </div>
  `, 'blacksmith');
}

function forgeUpgradeCurrentWeapon(cost, gain) {
  const wep = (typeof getWeapon === 'function') ? getWeapon() : null;
  if (!wep) return;
  const maxForgeLv = (typeof MAX_FORGE_LV !== 'undefined') ? MAX_FORGE_LV : 5;
  if ((wep.upgLv || 0) >= maxForgeLv) {
    if (typeof showToast === 'function') showToast(`✅ 「${wep.name}」已達最高鍛造上限 (+${maxForgeLv})！`);
    return;
  }
  if ((G.gold || 0) < cost) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
    if (typeof showToast === 'function') showToast('金幣不足，無法強化！');
    return;
  }
  G.gold -= cost;
  wep.upgLv = Math.min(maxForgeLv, (wep.upgLv || 0) + 1);
  wep.atk = (wep.atk || 5) + gain;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`⚒️ 鍛造成功！${wep.name} 攻擊力 +${gain}！（+${wep.upgLv}/${maxForgeLv}）`);
  openBlacksmithModal(TOWN_NPCS.find(n => n.id === 'npc_smith'), 'upgrade');
}

function forgeUpgradeCurrentArmor(cost, gain) {
  const arm = (typeof getArmor === 'function') ? getArmor() : null;
  if (!arm) return;
  const maxForgeLv = (typeof MAX_FORGE_LV !== 'undefined') ? MAX_FORGE_LV : 5;
  if ((arm.upgLv || 0) >= maxForgeLv) {
    if (typeof showToast === 'function') showToast(`✅ 「${arm.name}」已達最高鍛造上限 (+${maxForgeLv})！`);
    return;
  }
  if ((G.gold || 0) < cost) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
    if (typeof showToast === 'function') showToast('金幣不足，無法強化防具！');
    return;
  }
  G.gold -= cost;
  arm.upgLv = Math.min(maxForgeLv, (arm.upgLv || 0) + 1);
  arm.def = (arm.def || 3) + gain;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`🛡️ 鍛造成功！${arm.name} 防禦力 +${gain}！（+${arm.upgLv}/${maxForgeLv}）`);
  openBlacksmithModal(TOWN_NPCS.find(n => n.id === 'npc_smith'), 'upgrade');
}

// --- 冒險者公會 ---
const JOB_CHANGER_PRICE = 8000;

function openGuildModal(npc, view = 'hub') {
  const guildNpc = npc || TOWN_NPCS.find(n => n.id === 'npc_guild');
  const jobCnt = (G.items && G.items.jobChanger) || 0;

  if (view === 'hub') {
    showTownModal(`
      ${renderNpcHeader(guildNpc)}
      <div class="npc-hub-grid">
        <button type="button" class="npc-hub-card tone-gold" onclick="openGuildModal(null, 'main')">
          ${_npcIcon('quest', 40)}
          <div class="npc-hub-title">主線任務</div>
          <div class="npc-hub-sub">【探索地下城】共 8 章劇情與豐厚賞金</div>
        </button>
        <button type="button" class="npc-hub-card tone-green" onclick="openGuildModal(null, 'side')">
          ${_npcIcon('bag', 40)}
          <div class="npc-hub-title">支線任務板</div>
          <div class="npc-hub-sub">科學調查・搶答挑戰・寶箱探索委託</div>
        </button>
        <button type="button" class="npc-hub-card tone-blue" onclick="closeTownModal();if(typeof openGuildGachaModal==='function')openGuildGachaModal()">
          ${_npcIcon('summon', 40)}
          <div class="npc-hub-title">星界隨從召喚</div>
          <div class="npc-hub-sub">每日免費單抽・答題十連保底 UR</div>
        </button>
        <button type="button" class="npc-hub-card tone-red" onclick="openGuildModal(null, 'services')">
          ${_npcIcon('homestead', 40)}
          <div class="npc-hub-title">公會設施與兌換</div>
          <div class="npc-hub-sub">休憩回滿・轉職憑證・家園裝飾・觀測檔案</div>
        </button>
        <button type="button" class="npc-hub-card wide tone-gold" onclick="closeTownModal();if(typeof openGuildDirectionDialogue==='function')openGuildDirectionDialogue(()=>exitTownToWorld(true),false)">
          ${_npcIcon('compass', 38)}
          <div>
            <div class="npc-hub-title">出發探險（詢問下個地下城方向並出城）</div>
            <div class="npc-hub-sub">由艾莉告訴你下一個目標地下城位於出城鎮後的哪個方位</div>
          </div>
        </button>
      </div>
    `, 'guild');
    return;
  }

  if (view === 'main') {
    showTownModal(`
      ${renderNpcHeader(guildNpc)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openGuildModal(null, 'hub')">← 返回公會</button>
        <span class="npc-sub-title">主線任務【探索地下城】</span>
      </div>
      <div style="max-height:330px;overflow-y:auto;padding-right:2px;">
        ${renderQuestRowsByIds(MAIN_QUEST_IDS, 'npc_guild', true)}
      </div>
    `, 'guild');
    return;
  }

  if (view === 'side') {
    showTownModal(`
      ${renderNpcHeader(guildNpc)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openGuildModal(null, 'hub')">← 返回公會</button>
        <span class="npc-sub-title">公會支線任務板</span>
      </div>
      <div style="max-height:330px;overflow-y:auto;padding-right:2px;">
        ${renderQuestRowsForNpc('npc_guild')}
      </div>
    `, 'guild');
    return;
  }

  // view === 'services'
  showTownModal(`
    ${renderNpcHeader(guildNpc)}
    <div class="npc-sub-bar">
      <button type="button" class="dg-btn" onclick="openGuildModal(null, 'hub')">← 返回公會</button>
      <span class="npc-sub-title">公會設施與兌換</span>
    </div>
    <div class="npc-hub-grid">
      <button type="button" class="npc-hub-card tone-green" onclick="townGuildRest()">
        ${_npcIcon('heal', 38)}
        <div class="npc-hub-title">免費休憩</div>
        <div class="npc-hub-sub">立即回滿全部 HP 與 MP</div>
      </button>
      ${typeof openHomesteadGuildModal === 'function' ? `<button type="button" class="npc-hub-card tone-gold" onclick="openHomesteadGuildModal('furniture')">
        ${_npcIcon('homestead', 38)}
        <div class="npc-hub-title">家園裝飾兌換</div>
        <div class="npc-hub-sub">地下城收集物兌換家具與圖鑑</div>
      </button>` : ''}
      ${typeof openStoryCodexModal === 'function' ? `<button type="button" class="npc-hub-card tone-void" onclick="openStoryCodexModal()">
        ${_npcIcon('quest', 38)}
        <div class="npc-hub-title">觀測檔案簿</div>
        <div class="npc-hub-sub">查閱各地下城 1F／8F 調查日誌</div>
      </button>` : ''}
      <button type="button" class="npc-hub-card tone-blue" onclick="closeTownModal();if(typeof openGuildDirectionDialogue==='function')openGuildDirectionDialogue(()=>openGuildModal(TOWN_NPCS.find(n=>n.id==='npc_guild'),'hub'),false)">
        ${_npcIcon('compass', 38)}
        <div class="npc-hub-title">詢問地下城方位</div>
        <div class="npc-hub-sub">只聽艾莉指引，暫不出城</div>
      </button>
      <button type="button" class="npc-hub-card wide tone-green" onclick="openExpeditionModal()">
        ${_npcIcon('comp', 38)}
        <div>
          <div class="npc-hub-title">隨從遠征隊 ${getExpeditionStatusBadgeHtml()}</div>
          <div class="npc-hub-sub">派遣最多 5 隻閒置隨從探索未知領域，帶回家具素材・碎片・食材・金幣</div>
        </div>
      </button>
    </div>
    <div class="card-item" style="margin-top:10px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <div style="font-size:12px;">
        <strong style="color:#ffe49e;">轉職憑證</strong>（持有 <strong style="color:#7ef2c8;">×${jobCnt}</strong>）<br>
        <span style="color:#cbb18e;font-size:11px;">使用 1 張可於「角色轉職」隨意更換職業</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="dg-btn" style="background:#8a621c;border-color:#ffd885;color:#fff6d6;" onclick="townBuyJobChanger()">購買憑證（${JOB_CHANGER_PRICE} 金）</button>
        ${typeof openCharModal === 'function' ? `<button type="button" class="dg-btn" onclick="closeTownModal();openCharModal()">前往轉職</button>` : ''}
      </div>
    </div>
  `, 'guild');
}

function townBuyJobChanger() {
  if ((G.gold || 0) < JOB_CHANGER_PRICE) {
    if (typeof showToast === 'function') showToast(`💰 金幣不足！需要 ${JOB_CHANGER_PRICE} 金幣（目前 ${G.gold || 0}）。`);
    return;
  }
  G.gold -= JOB_CHANGER_PRICE;
  if (!G.items) G.items = {};
  G.items.jobChanger = (G.items.jobChanger || 0) + 1;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`📜 購買成功！獲得「轉職憑證 ×1」（目前持有 ×${G.items.jobChanger}）`);
  const guildNpc = (typeof TOWN_NPCS !== 'undefined') ? TOWN_NPCS.find(n => n.id === 'npc_guild') : null;
  if (guildNpc) openGuildModal(guildNpc);
}

function townGuildRest() {
  if (typeof maxHpForLv === 'function') G.hp = maxHpForLv(G.level);
  if (typeof maxMpForLv === 'function') G.mp = maxMpForLv(G.level);
  if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast('✨ 在公會好好休息了一番，HP 與 MP 已完全恢復！');
}

// --- 科學遊樂場（60 秒極速搶答） ---
function getFlatQuestionPool() {
  const pool = [];
  if (typeof QUESTION_BANK !== 'undefined' && QUESTION_BANK) {
    Object.values(QUESTION_BANK).forEach(bank => {
      const arr = Array.isArray(bank) ? bank : (bank && Array.isArray(bank.qs) ? bank.qs : []);
      arr.forEach(q => { if (q && q.q && Array.isArray(q.opts)) pool.push(q); });
    });
  }
  if (!pool.length) {
    pool.push({ q: '水的化學式是什麼？', opts: ['H2O', 'CO2', 'O2', 'NaCl'], ans: 0 });
  }
  return pool;
}

function openMinigameIntroModal(npc, view = 'hub') {
  const mgNpc = npc || TOWN_NPCS.find(n => n.id === 'npc_jester');
  if (view === 'rules') {
    showTownModal(`
      ${renderNpcHeader(mgNpc)}
      <div class="npc-sub-bar">
        <button type="button" class="dg-btn" onclick="openMinigameIntroModal(null, 'hub')">← 返回遊樂場</button>
        <span class="npc-sub-title">60 秒搶答規則</span>
      </div>
      <ul style="font-size:12.5px;color:#dfd0b8;padding-left:18px;margin:8px 0 14px;line-height:1.7;">
        <li>限時 <strong>60 秒</strong>，每答對 1 題獲得 <strong>35 金幣＋15 EXP</strong>。</li>
        <li>連續答對可觸發 Combo 獎金加成！答錯不扣血但會重置連擊。</li>
      </ul>
      <button type="button" class="btn btn-primary" style="width:100%;padding:12px;font-size:15px;" onclick="startQuizRushMinigame()">開始挑戰！</button>
    `, 'minigame');
    return;
  }
  showTownModal(`
    ${renderNpcHeader(mgNpc)}
    <div class="npc-hub-grid">
      <button type="button" class="npc-hub-card tone-void" onclick="startQuizRushMinigame()">
        ${_npcIcon('gearbox', 42)}
        <div class="npc-hub-title">開始 60 秒搶答</div>
        <div class="npc-hub-sub">立即進入極速答題挑戰，連對賞金翻倍</div>
      </button>
      <button type="button" class="npc-hub-card tone-gold" onclick="openMinigameIntroModal(null, 'rules')">
        ${_npcIcon('quest', 42)}
        <div class="npc-hub-title">規則與獎勵說明</div>
        <div class="npc-hub-sub">檢視計分方式與連擊獎勵</div>
      </button>
    </div>
  `, 'minigame');
}

let _mgState = null;
function startQuizRushMinigame() {
  const pool = getFlatQuestionPool();
  _mgState = { pool, timeLeft: 60, correct: 0, combo: 0, goldEarned: 0, expEarned: 0, curQ: null };
  clearInterval(townMinigameTimer);
  townMinigameTimer = setInterval(() => {
    if (!_mgState) return clearInterval(townMinigameTimer);
    _mgState.timeLeft--;
    const tEl = $('mgTimeLeft');
    if (tEl) tEl.textContent = _mgState.timeLeft;
    if (_mgState.timeLeft <= 0) finishQuizRushMinigame();
  }, 1000);
  nextQuizRushQuestion();
}

function nextQuizRushQuestion() {
  if (!_mgState) return;
  const q = _mgState.pool[Math.floor(Math.random() * _mgState.pool.length)];
  _mgState.curQ = q;
  const optsHtml = q.opts.map((opt, idx) =>
    `<button type="button" class="quiz-opt-btn" onclick="answerQuizRush(${idx})">${String.fromCharCode(65 + idx)}. ${opt}</button>`
  ).join('');

  showTownModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="color:#ffe08a;">🎯 極速搶答｜⏱️ <span id="mgTimeLeft">${_mgState.timeLeft}</span> 秒</strong>
      <span style="font-size:12px;color:#7ef2c8;">答對 ${_mgState.correct} 題｜🔥 Combo ×${_mgState.combo}</span>
    </div>
    <div style="padding:10px;background:rgba(0,0,0,0.28);border-radius:8px;margin-bottom:10px;font-size:13px;line-height:1.5;">${q.q}</div>
    ${optsHtml}
    <div style="text-align:right;margin-top:6px;">
      <button type="button" class="dg-btn" onclick="finishQuizRushMinigame()">提前結算</button>
    </div>
  `);
}

function answerQuizRush(idx) {
  if (!_mgState || !_mgState.curQ) return;
  if (idx === _mgState.curQ.ans) {
    _mgState.correct++;
    _mgState.combo++;
    _mgState.goldEarned += 35 + Math.min(30, (_mgState.combo - 1) * 5);
    _mgState.expEarned += 15;
    if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
    updateQuestProgress('quiz', 1);
  } else {
    _mgState.combo = 0;
    if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
  }
  nextQuizRushQuestion();
}

function finishQuizRushMinigame() {
  clearInterval(townMinigameTimer);
  townMinigameTimer = null;
  if (!_mgState) return;
  const st = _mgState;
  _mgState = null;

  G.gold = (G.gold || 0) + st.goldEarned;
  if (typeof gainExp === 'function') gainExp(st.expEarned);
  else G.exp = (G.exp || 0) + st.expEarned;
  if (st.correct >= 3) updateQuestProgress('minigame', 1);
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();

  showTownModal(`
    <h3 style="margin:0 0 8px;color:#ffe08a;">🏆 挑戰結束！</h3>
    <p style="font-size:13px;line-height:1.7;">
      總答對題數：<strong>${st.correct} 題</strong><br>
      獲得獎勵：<strong>💰 ${st.goldEarned} 金幣</strong>、<strong>✨ ${st.expEarned} EXP</strong>
    </p>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button type="button" class="dg-btn" onclick="startQuizRushMinigame()">🔁 再玩一次</button>
      <button type="button" class="dg-btn" onclick="closeTownModal()">返回城鎮</button>
    </div>
  `);
}

/* ============================================================
   7. 事件綁定（鍵盤、虛擬搖桿、畫布點擊移動）
   ============================================================ */
(function bindTownControls() {
  window.addEventListener('keydown', (e) => {
    if (typeof MODE === 'undefined' || MODE !== 'town') return;
    townKeys[e.code] = true;
    if (e.code === 'KeyE' || e.code === 'Enter') {
      const modalOpen = $('modalBackdrop') && $('modalBackdrop').classList.contains('open');
      if (!modalOpen) triggerTownInteract();
    } else if (e.code === 'Space' && TW) {
      e.preventDefault();
      TW.player.running = !TW.player.running;
      updateTownHud();
    }
  });
  window.addEventListener('keyup', (e) => { townKeys[e.code] = false; });

  window.addEventListener('DOMContentLoaded', () => {
    const cvs = $('gameCanvas');
    if (cvs) {
      cvs.addEventListener('pointerdown', (e) => {
        if (typeof MODE === 'undefined' || MODE !== 'town' || !TW) return;
        const rect = cvs.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        const cam = getTownCamera(cvs);
        TW.target = {
          x: Math.max(12, Math.min(TOWN_W - 12, (cam.camX - cam.visW / 2) + nx * cam.visW)),
          y: Math.max(12, Math.min(TOWN_H - 12, (cam.camY - cam.visH / 2) + ny * cam.visH))
        };
      });
    }

    if ($('btnEnterTown'))    $('btnEnterTown').onclick = () => enterTown();
    const btnExit = $('btnExitTown');
if (btnExit) btnExit.onclick = (e) => { e.stopPropagation(); exitTownToWorld(); };
    if ($('btnTownInteract')) $('btnTownInteract').onclick = () => triggerTownInteract();
    if ($('btnTownRun'))      $('btnTownRun').onclick = () => { if (TW) { TW.player.running = !TW.player.running; updateTownHud(); } };

// 城鎮虛擬類比搖桿（與大地圖、地下城統一規格，含防長按複製與指標鎖定防誤觸）
    const zone = $('townJoystickZone');
    if (zone) {
      const base = zone.querySelector('.vjoy-base');
      const knob = zone.querySelector('.vjoy-knob');
      if (base && knob) {
        let activePointerId = null;
        let cachedCx = 0, cachedCy = 0, cachedMax = 30;
        let isSprinting = false;

        const resetStick = () => {
          activePointerId = null;
          isSprinting = false;
          base.classList.remove('dragging', 'sprinting');
          knob.style.transform = 'translate3d(0, 0, 0)';
          townJoy.active = false;
          townJoy.dx = 0;
          townJoy.dy = 0;
          townJoy.sprinting = false;
        };

        const cacheGeom = () => {
          const rect = base.getBoundingClientRect();
          cachedCx = rect.left + rect.width / 2;
          cachedCy = rect.top + rect.height / 2;
          cachedMax = Math.max(18, rect.width * 0.34);
        };

        const updateStick = (clientX, clientY) => {
          if (cachedMax <= 0) cacheGeom();
          let dx = clientX - cachedCx;
          let dy = clientY - cachedCy;
          const dist = Math.hypot(dx, dy);
          const clampedDist = Math.min(dist, cachedMax);
          const drawDx = dist > 0.001 ? (dx / dist) * clampedDist : 0;
          const drawDy = dist > 0.001 ? (dy / dist) * clampedDist : 0;
          knob.style.transform = `translate3d(${drawDx.toFixed(1)}px, ${drawDy.toFixed(1)}px, 0)`;

          const pullRatio = dist / cachedMax;
          if (pullRatio < 0.14 || dist < 0.001) {
            isSprinting = false;
            base.classList.remove('sprinting');
            townJoy.active = false;
            townJoy.dx = 0;
            townJoy.dy = 0;
            townJoy.sprinting = false;
          } else {
            if (!isSprinting && pullRatio >= 0.86) isSprinting = true;
            else if (isSprinting && pullRatio < 0.74) isSprinting = false;
            base.classList.toggle('sprinting', isSprinting);
            townJoy.active = true;
            townJoy.dx = dx / dist;
            townJoy.dy = dy / dist;
            townJoy.sprinting = isSprinting;
          }
        };

        base.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
        base.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
        base.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });

        base.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (activePointerId !== null) return;
          activePointerId = e.pointerId;
          cacheGeom();
          base.classList.add('dragging');
          try { base.setPointerCapture(e.pointerId); } catch {}
          updateStick(e.clientX, e.clientY);
        });
        base.addEventListener('pointermove', (e) => {
          if (activePointerId !== e.pointerId) return;
          e.preventDefault();
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        });
        const endStick = (e) => {
          if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
          resetStick();
        };
        base.addEventListener('pointerup', endStick);
        base.addEventListener('pointercancel', endStick);
        base.addEventListener('lostpointercapture', endStick);
        window.addEventListener('blur', resetStick);
      }
    }
  });
})();

/* ============================================================
   隨從遠征隊系統（方案 A：3 未知領域・屬性／稀有度加成・戰鬥加速）
   - 預設開放 1 隊（1～5 隻閒置隨從）
   - 第 2 隊需通關第 4 座地下城後，花費 10,000 金幣解鎖
   - 遠征時間配合莊園作息（3h / 3.5h / 4h），戰鬥勝利可加速
   ============================================================ */
const EXPEDITION_TEAM2_COST = 10000;
const EXPEDITION_MAX_PER_TEAM = 5;
const EXPEDITION_REALMS = [
  {
    id: 'mist_wilds',
    name: '晨霧荒野',
    icon: '🌾',
    durationSec: 10800, // 3 小時
    recElems: ['water', 'grass'],
    recLabel: '水／草',
    goldRange: [120, 300],
    collectibles: [
      { id: 'oakWood', min: 1, max: 3, rate: 0.90 },
      { id: 'linenCloth', min: 1, max: 3, rate: 0.85 }
    ],
    ingredients: [
      { id: 'wheat', min: 2, max: 4, rate: 0.90 },
      { id: 'sugarcane', min: 1, max: 3, rate: 0.70 },
      { id: 'herb', min: 1, max: 3, rate: 0.70 },
      { id: 'egg', min: 1, max: 2, rate: 0.35 },
      { id: 'milk', min: 1, max: 2, rate: 0.30 }
    ],
    shards: [
      { kind: 'rar', id: 'common', min: 1, max: 3, rate: 0.85 },
      { kind: 'rar', id: 'fine', min: 1, max: 2, rate: 0.45 },
      { kind: 'armor', min: 1, max: 2, rate: 0.55 }
    ],
    desc: '溫和的霧氣草原，盛產基礎建材、農作物與初階碎片。'
  },
  {
    id: 'rust_ruins',
    name: '鏽鐵廢墟',
    icon: '⚒️',
    durationSec: 12600, // 3.5 小時
    recElems: ['fire', 'light'],
    recLabel: '火／光',
    goldRange: [260, 550],
    collectibles: [
      { id: 'oakWood', min: 1, max: 2, rate: 0.65 },
      { id: 'copperGear', min: 1, max: 2, rate: 0.85 },
      { id: 'crystalLamp', min: 1, max: 1, rate: 0.32 }
    ],
    ingredients: [
      { id: 'firePepper', min: 1, max: 3, rate: 0.75 },
      { id: 'frostBerry', min: 1, max: 3, rate: 0.75 },
      { id: 'honey', min: 1, max: 2, rate: 0.45 }
    ],
    shards: [
      { kind: 'weapon', min: 1, max: 2, rate: 0.75 },
      { kind: 'armor', min: 1, max: 2, rate: 0.65 },
      { kind: 'rar', id: 'fine', min: 1, max: 3, rate: 0.80 },
      { kind: 'rar', id: 'rare', min: 1, max: 2, rate: 0.42 }
    ],
    desc: '舊時代蒸氣工場遺跡，富含齒輪、武器碎片與進階香料。'
  },
  {
    id: 'rift_edge',
    name: '裂隙邊境',
    icon: '🔮',
    durationSec: 14400, // 4 小時
    recElems: ['dark'],
    recLabel: '暗／全屬性',
    goldRange: [500, 1000],
    collectibles: [
      { id: 'crystalLamp', min: 1, max: 2, rate: 0.75 },
      { id: 'jadeTile', min: 1, max: 2, rate: 0.60 },
      { id: 'starRelic', min: 1, max: 1, rate: 0.20 }
    ],
    ingredients: [
      { id: 'starWheat', min: 1, max: 2, rate: 0.65 },
      { id: 'truffle', min: 1, max: 2, rate: 0.55 },
      { id: 'starMilk', min: 1, max: 1, rate: 0.38 }
    ],
    shards: [
      { kind: 'weapon', min: 1, max: 3, rate: 0.80 },
      { kind: 'armor', min: 1, max: 3, rate: 0.70 },
      { kind: 'rar', id: 'rare', min: 1, max: 3, rate: 0.78 },
      { kind: 'rar', id: 'epic', min: 1, max: 2, rate: 0.40 },
      { kind: 'rar', id: 'legend', min: 1, max: 1, rate: 0.14 }
    ],
    desc: '高危險的未知裂隙邊緣，有機會帶回傳說遺物、高階食材與大量碎片。'
  }
];
const EXPEDITION_REALM_BY_ID = Object.fromEntries(EXPEDITION_REALMS.map(r => [r.id, r]));

function ensureExpeditionState() {
  if (!G) return null;
  if (!G.expeditions || typeof G.expeditions !== 'object') {
    G.expeditions = { unlockedSlots: 1, teams: [] };
  }
  const ex = G.expeditions;
  ex.unlockedSlots = (ex.unlockedSlots >= 2) ? 2 : 1;
  if (!Array.isArray(ex.teams)) ex.teams = [];
  for (let id = 1; id <= 2; id++) {
    let t = ex.teams.find(x => x && Number(x.id) === id);
    if (!t) {
      t = { id, realmId: null, compIds: [], startAt: 0, endAt: 0 };
      ex.teams.push(t);
    }
    if (!Array.isArray(t.compIds)) t.compIds = [];
    t.endAt = Number(t.endAt) || 0;
    t.startAt = Number(t.startAt) || 0;
  }
  ex.teams.sort((a, b) => a.id - b.id);
  return ex;
}

function getExpeditionBusyCompIds() {
  const ex = ensureExpeditionState();
  const busy = new Set();
  if (!ex) return busy;
  ex.teams.forEach(t => {
    if (t.realmId && Array.isArray(t.compIds)) t.compIds.forEach(cid => busy.add(cid));
  });
  return busy;
}

function _formatExpRemain(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getExpeditionStatusBadgeHtml() {
  const ex = ensureExpeditionState();
  if (!ex) return '';
  const now = Date.now();
  const readyCnt = ex.teams.filter(t => t.id <= ex.unlockedSlots && t.realmId && t.endAt <= now).length;
  if (readyCnt > 0) return `<span class="badge" style="background:#2a6e54;color:#e8fff5;border-color:#7ef2c8;margin-left:6px;">可領取 ×${readyCnt}</span>`;
  const activeCnt = ex.teams.filter(t => t.id <= ex.unlockedSlots && t.realmId && t.endAt > now).length;
  if (activeCnt > 0) return `<span class="badge" style="background:#5c4318;color:#ffe699;border-color:#f0cf86;margin-left:6px;">探索中 ${activeCnt}/${ex.unlockedSlots}</span>`;
  return '';
}

function advanceExpeditionGrowth(accelSec) {
  const ex = ensureExpeditionState();
  if (!ex || !accelSec) return;
  const ms = Math.max(0, Number(accelSec) || 0) * 1000;
  let changed = false;
  ex.teams.forEach(t => {
    if (t.realmId && t.endAt > Date.now()) {
      t.endAt = Math.max(Date.now(), t.endAt - ms);
      changed = true;
    }
  });
  if (changed && typeof persist === 'function') persist(false);
}

function _getCompObjById(cid) {
  if (typeof COMPANION_POOL === 'undefined' || !Array.isArray(COMPANION_POOL)) return null;
  return COMPANION_POOL.find(c => c && c.id === cid) || null;
}

function calcExpeditionBonus(realm, compIds) {
  const count = Math.max(0, compIds.length);
  const qtyMult = 1 + Math.max(0, count - 1) * 0.20; // 每多 1 隻 +20% 數量與金幣
  const rarMap = { N: 0.01, R: 0.04, SR: 0.08, SSR: 0.14, UR: 0.22 };
  let rateBonus = 0;
  let matchCount = 0;
  compIds.forEach(cid => {
    const c = _getCompObjById(cid);
    if (!c) return;
    rateBonus += rarMap[c.rarity] || 0.02;
    if (realm && Array.isArray(realm.recElems) && realm.recElems.includes(c.element)) {
      rateBonus += 0.15;
      matchCount++;
    }
  });
  return { qtyMult, rateBonus, matchCount };
}

function unlockExpeditionTeam2() {
  const ex = ensureExpeditionState();
  if (!ex || ex.unlockedSlots >= 2) return;
  const clearedD4 = Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(4);
  if (!clearedD4) {
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
    return showToast('🔒 需先攻略完第 4 座地下城「熾熱流沙金字塔」才能開放第 2 隊！');
  }
  if ((G.gold || 0) < EXPEDITION_TEAM2_COST) {
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
    return showToast(`💰 金幣不足！需要 ${EXPEDITION_TEAM2_COST} 金幣（目前 ${G.gold || 0}）。`);
  }
  G.gold -= EXPEDITION_TEAM2_COST;
  ex.unlockedSlots = 2;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast('🎉 已解鎖「隨從遠征隊・第 2 隊」！');
  openExpeditionModal();
}

let _expDraftTeamId = 1;
let _expDraftRealmId = 'mist_wilds';
let _expDraftCompIds = [];

function openExpeditionModal() {
  const ex = ensureExpeditionState();
  const guildNpc = TOWN_NPCS.find(n => n.id === 'npc_guild');
  const clearedD4 = Array.isArray(G.clearedDungeons) && G.clearedDungeons.includes(4);
  const now = Date.now();

  const teamCards = ex.teams.map(t => {
    if (t.id === 2 && ex.unlockedSlots < 2) {
      return `
        <div class="card-item" style="padding:12px;border-style:dashed;opacity:${clearedD4 ? 1 : 0.72};margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <strong style="color:#d6c8ad;font-size:14px;">🔒 第 2 遠征隊（未解鎖）</strong>
              <div style="font-size:11.5px;color:#b9a98d;margin-top:3px;">
                解鎖條件：攻略完第 4 地下城「熾熱流沙金字塔」${clearedD4 ? '<span style="color:#7ef2c8;">（已達成）</span>' : '<span style="color:#ff9aa2;">（尚未達成）</span>'}＋ <strong>${EXPEDITION_TEAM2_COST} 金幣</strong>
              </div>
            </div>
            <button type="button" class="btn btn-primary" ${clearedD4 && (G.gold || 0) >= EXPEDITION_TEAM2_COST ? '' : 'disabled'} onclick="unlockExpeditionTeam2()">💰 ${EXPEDITION_TEAM2_COST} 解鎖</button>
          </div>
        </div>`;
    }
    if (t.realmId) {
      const realm = EXPEDITION_REALM_BY_ID[t.realmId] || EXPEDITION_REALMS[0];
      const rem = Math.max(0, t.endAt - now);
      const isReady = rem <= 0;
      const names = t.compIds.map(id => (_getCompObjById(id) || { name: id }).name).join('、');
      return `
        <div class="card-item ${isReady ? 'selected' : ''}" style="padding:12px;margin-bottom:10px;border-color:${isReady ? '#7ef2c8' : '#c9993f'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="flex:1;min-width:180px;">
              <strong style="color:${isReady ? '#7ef2c8' : '#ffe6a3'};font-size:14.5px;">${realm.icon} 第 ${t.id} 隊 — ${realm.name}</strong>
              <div style="font-size:11.5px;color:#d6c8ad;margin-top:3px;">出征成員（${t.compIds.length}/5）：${names || '—'}</div>
              <div style="font-size:12px;margin-top:4px;color:${isReady ? '#7ef2c8' : '#ffe08a'};font-weight:700;">
                ${isReady ? '✅ 遠征完成！可以領取戰利品囉' : `⏳ 剩餘時間：${_formatExpRemain(rem)}（每贏 1 場戰鬥加速 5 分鐘）`}
              </div>
            </div>
            ${isReady
              ? `<button type="button" class="btn btn-green" style="padding:9px 14px;font-weight:800;" onclick="claimExpedition(${t.id})">🎁 領取獎勵</button>`
              : `<button type="button" class="btn" disabled>探索中…</button>`}
          </div>
        </div>`;
    }
    return `
      <div class="card-item" style="padding:12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div>
            <strong style="color:#ffe6a3;font-size:14.5px;">🧭 第 ${t.id} 隊 — 待命中</strong>
            <div style="font-size:11.5px;color:#b9a98d;margin-top:3px;">尚未出發，最多可派遣 5 隻閒置隨從前往未知領域</div>
          </div>
          <button type="button" class="btn btn-primary" style="padding:9px 14px;" onclick="openExpeditionDispatch(${t.id})">派遣出發</button>
        </div>
      </div>`;
  }).join('');

  showTownModal(`
    ${renderNpcHeader(guildNpc, `<br>目前金幣：<strong>${G.gold || 0}</strong>｜遠征隊欄位：<strong>${ex.unlockedSlots}/2</strong>`)}
    <div class="npc-sub-bar">
      <button type="button" class="dg-btn" onclick="openGuildModal(null, 'services')">← 返回公會設施</button>
      <span class="npc-sub-title">隨從遠征隊</span>
    </div>
    ${teamCards}
    <div style="font-size:11.5px;color:#cbb18e;line-height:1.6;margin-top:6px;">
      ・派遣人數越多、稀有度越高，或符合領域<strong>推薦屬性</strong>，獲得的數量與稀有掉落率都會提升。<br>
      ・遠征時間依真實時間倒數（離線照常前進）；<strong>戰鬥勝利</strong>可加速（一般 +5 分鐘／Boss +10 分鐘）。
    </div>
  `, 'guild');
}

function openExpeditionDispatch(teamId) {
  _expDraftTeamId = teamId;
  _expDraftCompIds = _expDraftCompIds.filter(id => {
    const activeSet = new Set(G.activeCompanions || []);
    const busySet = getExpeditionBusyCompIds();
    return G.companions.includes(id) && !activeSet.has(id) && !busySet.has(id);
  });
  _renderExpeditionDispatch();
}

function _renderExpeditionDispatch() {
  const guildNpc = TOWN_NPCS.find(n => n.id === 'npc_guild');
  const activeSet = new Set(G.activeCompanions || []);
  const busySet = getExpeditionBusyCompIds();
  const idleComps = (G.companions || []).filter(id => !activeSet.has(id) && !busySet.has(id)).map(id => _getCompObjById(id)).filter(Boolean);
  const realm = EXPEDITION_REALM_BY_ID[_expDraftRealmId] || EXPEDITION_REALMS[0];
  const bonus = calcExpeditionBonus(realm, _expDraftCompIds);

  const realmBtns = EXPEDITION_REALMS.map(r => {
    const sel = r.id === realm.id;
    const hrs = (r.durationSec / 3600).toFixed(r.durationSec % 3600 === 0 ? 0 : 1);
    return `
      <button type="button" class="card-item ${sel ? 'selected' : ''}" onclick="_expDraftRealmId='${r.id}';_renderExpeditionDispatch()" style="text-align:left;cursor:pointer;padding:8px;width:100%;font-family:inherit;color:inherit;">
        <div style="font-weight:800;color:${sel ? '#ffe6a3' : '#e5d8c0'};font-size:13px;">${r.icon} ${r.name}（${hrs} 小時）</div>
        <div style="font-size:10.5px;color:#9cf0c4;margin-top:2px;">推薦：${r.recLabel}｜金幣 ${r.goldRange[0]}～${r.goldRange[1]}</div>
        <div style="font-size:10.5px;color:#cbbba0;margin-top:2px;">${r.desc}</div>
      </button>`;
  }).join('');

  const compBtns = idleComps.length ? idleComps.map(c => {
    const picked = _expDraftCompIds.includes(c.id);
    const matched = realm.recElems.includes(c.element);
    const e = (typeof elemById === 'function') ? elemById(c.element) : { icon: '', name: '' };
    return `
      <button type="button" class="btn ${picked ? 'btn-green' : ''}" onclick="toggleExpComp('${c.id}')" style="text-align:left;padding:6px 8px;font-size:11.5px;justify-content:flex-start;gap:4px;">
        <strong>${picked ? '✓ ' : ''}${c.name}</strong>
        <span class="badge" style="font-size:9.5px;">${c.rarity}</span>
        <span style="font-size:10.5px;color:${matched ? '#7ef2c8' : '#d6c8ad'};">${e.icon}${matched ? ' 推薦' : ''}</span>
      </button>`;
  }).join('') : `<div style="font-size:12px;color:#b9a98d;padding:10px;text-align:center;">目前沒有閒置隨從（出戰中的 2 隻與已派出的隨從無法重複派遣）。</div>`;

  showTownModal(`
    ${renderNpcHeader(guildNpc)}
    <div class="npc-sub-bar">
      <button type="button" class="dg-btn" onclick="openExpeditionModal()">← 返回隊伍</button>
      <span class="npc-sub-title">第 ${_expDraftTeamId} 隊 — 選擇領域與隨從</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr;gap:6px;margin-bottom:8px;">${realmBtns}</div>
    <div class="card-item" style="padding:8px;margin-bottom:8px;font-size:11.5px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
      <span>已選隨從：<strong style="color:#ffe066;">${_expDraftCompIds.length} / ${EXPEDITION_MAX_PER_TEAM}</strong></span>
      <span>數量加成：<strong style="color:#7ef2c8;">×${bonus.qtyMult.toFixed(2)}</strong>｜掉落加成：<strong style="color:#ffe08a;">+${Math.round(bonus.rateBonus * 100)}%</strong>（推薦屬性 ${bonus.matchCount} 隻）</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-height:150px;overflow-y:auto;margin-bottom:10px;">${compBtns}</div>
    <button type="button" class="btn btn-primary" style="width:100%;padding:11px;font-size:15px;" ${_expDraftCompIds.length ? '' : 'disabled'} onclick="launchExpedition()">🚀 派遣出發（${(realm.durationSec / 3600).toFixed(realm.durationSec % 3600 === 0 ? 0 : 1)} 小時）</button>
  `, 'guild');
}

function toggleExpComp(cid) {
  const idx = _expDraftCompIds.indexOf(cid);
  if (idx >= 0) {
    _expDraftCompIds.splice(idx, 1);
  } else {
    if (_expDraftCompIds.length >= EXPEDITION_MAX_PER_TEAM) {
      if (typeof AudioSys !== 'undefined' && AudioSys.sfxWrong) AudioSys.sfxWrong();
      return showToast(`最多只能派遣 ${EXPEDITION_MAX_PER_TEAM} 隻隨從！`);
    }
    _expDraftCompIds.push(cid);
  }
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxClick) AudioSys.sfxClick();
  _renderExpeditionDispatch();
}

function launchExpedition() {
  const ex = ensureExpeditionState();
  const team = ex.teams.find(t => t.id === _expDraftTeamId);
  const realm = EXPEDITION_REALM_BY_ID[_expDraftRealmId];
  if (!team || !realm || !_expDraftCompIds.length) return;
  const now = Date.now();
  team.realmId = realm.id;
  team.compIds = _expDraftCompIds.slice(0, EXPEDITION_MAX_PER_TEAM);
  team.startAt = now;
  team.endAt = now + realm.durationSec * 1000;
  _expDraftCompIds = [];
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`🧭 第 ${team.id} 隊已出發前往「${realm.name}」！`);
  openExpeditionModal();
}

function claimExpedition(teamId) {
  const ex = ensureExpeditionState();
  const team = ex.teams.find(t => t.id === teamId);
  if (!team || !team.realmId || Date.now() < team.endAt) return;
  const realm = EXPEDITION_REALM_BY_ID[team.realmId] || EXPEDITION_REALMS[0];
  const bonus = calcExpeditionBonus(realm, team.compIds);
  const hs = (typeof ensureHomesteadState === 'function') ? ensureHomesteadState() : null;
  const lootLines = [];

  // 1. 金幣
  const rawGold = realm.goldRange[0] + Math.random() * (realm.goldRange[1] - realm.goldRange[0]);
  const goldGain = Math.max(10, Math.round(rawGold * bonus.qtyMult));
  G.gold = (G.gold || 0) + goldGain;
  lootLines.push(`💰 金幣 +${goldGain}`);

  // 2. 家具素材
  if (hs && hs.collectibles) {
    realm.collectibles.forEach(entry => {
      if (Math.random() < Math.min(1, entry.rate + bonus.rateBonus)) {
        const amt = Math.max(1, Math.round((entry.min + Math.random() * (entry.max - entry.min)) * (0.85 + bonus.qtyMult * 0.25)));
        hs.collectibles[entry.id] = (hs.collectibles[entry.id] || 0) + amt;
        const meta = (typeof HOME_COLLECTIBLE_BY_ID !== 'undefined' && HOME_COLLECTIBLE_BY_ID[entry.id]) || { icon: '📦', name: entry.id };
        lootLines.push(`${meta.icon} ${meta.name} +${amt}`);
      }
    });
  }

  // 3. 廚房食材
  if (hs && hs.ingredients) {
    realm.ingredients.forEach(entry => {
      if (Math.random() < Math.min(1, entry.rate + bonus.rateBonus)) {
        const amt = Math.max(1, Math.round((entry.min + Math.random() * (entry.max - entry.min)) * (0.85 + bonus.qtyMult * 0.25)));
        hs.ingredients[entry.id] = (hs.ingredients[entry.id] || 0) + amt;
        const meta = (typeof INGREDIENT_BY_ID !== 'undefined' && INGREDIENT_BY_ID[entry.id]) || { icon: '🥗', name: entry.id };
        lootLines.push(`${meta.icon} ${meta.name} +${amt}`);
      }
    });
  }

  // 4. 強化／結晶碎片
  realm.shards.forEach(entry => {
    if (Math.random() < Math.min(1, entry.rate + bonus.rateBonus)) {
      const amt = Math.max(1, Math.round((entry.min + Math.random() * (entry.max - entry.min)) * (0.85 + bonus.qtyMult * 0.25)));
      if (entry.kind === 'weapon') {
        G.shards.weapon = (G.shards.weapon || 0) + amt;
        lootLines.push(`⚔️ 武器碎片 +${amt}`);
      } else if (entry.kind === 'armor') {
        G.shards.armor = (G.shards.armor || 0) + amt;
        lootLines.push(`🛡️ 防具碎片 +${amt}`);
      } else if (entry.kind === 'rar') {
        if (!G.shardsByRarity) G.shardsByRarity = {};
        G.shardsByRarity[entry.id] = (G.shardsByRarity[entry.id] || 0) + amt;
        const rMeta = (typeof RARITIES !== 'undefined') ? RARITIES.find(r => r.id === entry.id) : null;
        lootLines.push(`✨ ${rMeta ? rMeta.name : entry.id}碎片 +${amt}`);
      }
    }
  });

  // 5. 隱藏驚喜：裂隙邊境＋已解鎖殺手鍛造時，低機率帶回暗夜魔核 ×1
  if (realm.id === 'rift_edge' && hasUnlockedCalamityForge() && Math.random() < (0.08 + bonus.rateBonus * 0.15)) {
    if (!G.items) G.items = {};
    G.items.killerCore = (G.items.killerCore || 0) + 1;
    lootLines.push('☠️ 暗夜魔核 +1');
  }

  team.realmId = null;
  team.compIds = [];
  team.startAt = 0;
  team.endAt = 0;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxWin) AudioSys.sfxWin();
  if (typeof persist === 'function') persist(true);
  if (typeof updateTopHud === 'function') updateTopHud();
  showTownModal(`
    <div class="modal-header">
      <h2>🎁 遠征隊凱旋歸來！</h2>
      <button class="close-btn" onclick="openExpeditionModal()">✕</button>
    </div>
    <div class="card-item selected" style="padding:12px;margin-bottom:10px;">
      <div style="font-size:13px;font-weight:700;color:#ffe6a3;margin-bottom:6px;">${realm.icon} ${realm.name} — 獲得戰利品</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:12px;">
        ${lootLines.map(t => `<span class="badge" style="padding:4px 8px;font-size:12px;">${t}</span>`).join('')}
      </div>
    </div>
    <button type="button" class="btn btn-primary" style="width:100%;padding:10px;" onclick="openExpeditionModal()">返回遠征隊</button>
  `, 'guild');
}