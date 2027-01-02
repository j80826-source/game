// === [模組 2C] 莊園系統：農田預留區・奇幻牧場預留區・主角的家・自由佈置・公會兌換與圖鑑 ===
/* ============================================================
   1. 地下城專屬家園收集物、家具目錄、地板／牆紙主題
   ============================================================ */
const HOMESTEAD_COLLECTIBLES = [
  { id: 'oakWood',     name: '橡木原材', icon: '🪵', rarity: '普通', color: '#c4b8a8', source: '地下城一般魔物／寶箱' },
  { id: 'linenCloth',  name: '亞麻織布', icon: '🧵', rarity: '普通', color: '#d8cfb8', source: '地下城一般魔物／升級寶箱' },
  { id: 'copperGear',  name: '黃銅齒輪', icon: '⚙️', rarity: '精良', color: '#64d291', source: '地下城菁英怪／中Boss／高級寶箱' },
  { id: 'crystalLamp', name: '水晶燈芯', icon: '🔮', rarity: '稀有', color: '#5fa4f5', source: '地下城菁英怪／高級寶箱／大Boss' },
  { id: 'jadeTile',    name: '翡翠釉磚', icon: '🟩', rarity: '史詩', color: '#b978ff', source: '地下城中Boss／大Boss／高級寶箱' },
  { id: 'starRelic',   name: '星紋遺物', icon: '🌟', rarity: '傳說', color: '#f5be48', source: '地下城大Boss（必掉）／高級寶箱' }
];

const HOME_COLLECTIBLE_BY_ID = Object.fromEntries(HOMESTEAD_COLLECTIBLES.map(c => [c.id, c]));

const FURNITURE_CATALOG = [
  // 地毯掛飾（floor層，可走過，不會阻擋角色）
  { id: 'rug_cream',      name: '米白編織地毯', cat: '地毯', layer: 'floor', rarity: '普通', cost: { linenCloth: 2 }, desc: '溫暖柔和的手工編織地毯。' },
  { id: 'rug_crimson',    name: '緋紅紋章地毯', cat: '地毯', layer: 'floor', rarity: '精良', cost: { linenCloth: 3, copperGear: 1 }, desc: '織有冒險者公會金線紋章的紅毯。' },
  { id: 'rug_star',       name: '星夜觀星地毯', cat: '地毯', layer: 'floor', rarity: '傳說', cost: { linenCloth: 3, crystalLamp: 2, starRelic: 1 }, desc: '點綴微光星屑的深藍夢幻地毯。' },

  // 桌椅家具
  { id: 'chair_wood',     name: '原木餐椅',     cat: '桌椅', layer: 'solid', rarity: '普通', cost: { oakWood: 2 }, desc: '樸實耐用的橡木手工餐椅。' },
  { id: 'stool_velvet',   name: '天鵝絨圓凳',   cat: '桌椅', layer: 'solid', rarity: '精良', cost: { oakWood: 2, linenCloth: 2 }, desc: '坐起來軟綿綿的酒紅圓凳。' },
  { id: 'table_oak',      name: '橡木小圓桌',   cat: '桌椅', layer: 'solid', rarity: '普通', cost: { oakWood: 3 }, desc: '適合擺放茶杯與點心的小木桌。' },
  { id: 'table_dining',   name: '長型橡木餐桌', cat: '桌椅', layer: 'solid', tw: 2, th: 1, rarity: '精良', cost: { oakWood: 4, copperGear: 1 }, desc: '能招待夥伴一起吃料理的大長桌（佔 2×1 格，可旋轉為 1×2 格）。' },

  // 收納家具
  { id: 'bookshelf_small',name: '冒險書架',     cat: '收納', layer: 'solid', rarity: '普通', cost: { oakWood: 3, linenCloth: 1 }, desc: '擺滿圖鑑與自然筆記的木書架。' },
  { id: 'cabinet_herb',   name: '草藥收納櫃',   cat: '收納', layer: 'solid', rarity: '精良', cost: { oakWood: 3, copperGear: 2 }, desc: '整齊分類乾香草與香料瓶的小櫃。' },
  { id: 'chest_home',     name: '雕花儲物箱',   cat: '收納', layer: 'solid', rarity: '稀有', cost: { oakWood: 4, copperGear: 2, crystalLamp: 1 }, desc: '鑲有黃銅鎖扣的精緻寶箱式收納。' },

  // 植物花飾
  { id: 'plant_potted',   name: '盆栽小綠樹',   cat: '植物', layer: 'solid', rarity: '普通', cost: { oakWood: 1, linenCloth: 1 }, desc: '為室內增添生氣的療癒盆栽。' },
  { id: 'flower_vase',    name: '向日葵花瓶',   cat: '植物', layer: 'solid', rarity: '精良', cost: { linenCloth: 2, copperGear: 1 }, desc: '散發陽光氣息的陶瓷花瓶。' },
  { id: 'bonsai_sakura',  name: '櫻花小盆景',   cat: '植物', layer: 'solid', rarity: '史詩', cost: { oakWood: 2, jadeTile: 2, crystalLamp: 1 }, desc: '一年四季都會飄落粉櫻的奇花盆景。' },

  // 燈飾／特殊擺設
  { id: 'lamp_brass',     name: '黃銅立燈',     cat: '收藏', layer: 'solid', rarity: '稀有', cost: { copperGear: 2, crystalLamp: 1 }, desc: '散發柔和暖光的復古黃銅落地燈。' },
  { id: 'clock_gear',     name: '蒸氣擺鐘',     cat: '收藏', layer: 'solid', rarity: '稀有', cost: { oakWood: 2, copperGear: 3, crystalLamp: 1 }, desc: '齒輪滴答運轉的蒸氣龐克座鐘。' },
  { id: 'fireplace',      name: '溫馨壁爐',     cat: '收藏', layer: 'solid', rarity: '史詩', cost: { oakWood: 4, jadeTile: 2, copperGear: 2 }, desc: '噼啪燃燒的暖心紅磚小壁爐。' },
  { id: 'trophy_slime',   name: '黃金史萊姆雕像', cat: '收藏', layer: 'solid', rarity: '史詩', cost: { copperGear: 2, crystalLamp: 2, jadeTile: 2 }, desc: '冒險者榮譽象徵的可愛金雕像。' },
  { id: 'globe_star',     name: '星界水晶地球儀', cat: '收藏', layer: 'solid', rarity: '傳說', cost: { crystalLamp: 3, jadeTile: 2, starRelic: 2 }, desc: '緩緩旋轉並閃爍星光的秘寶儀器。' }
];

const FURNITURE_BY_ID = Object.fromEntries(FURNITURE_CATALOG.map(f => [f.id, f]));

function getFurnitureFootprint(id, dir = 0) {
  const meta = FURNITURE_BY_ID[id];
  const bw = (meta && meta.tw) ? meta.tw : 1;
  const bh = (meta && meta.th) ? meta.th : 1;
  const d = ((dir || 0) % 4 + 4) % 4;
  return (d % 2 === 1) ? { cw: bh, ch: bw } : { cw: bw, ch: bh };
}
function doesFurnOccupyCell(p, gx, gy) {
  const fp = getFurnitureFootprint(p.id, p.dir || 0);
  return gx >= p.gx && gx < p.gx + fp.cw && gy >= p.gy && gy < p.gy + fp.ch;
}
function canPlaceFurnitureAt(hs, id, gx, gy, dir = 0, ignoreUid = null) {
  const meta = FURNITURE_BY_ID[id];
  if (!meta) return { ok: false, reason: '找不到此家具' };
  const fp = getFurnitureFootprint(id, dir);
  if (gx < 0 || gy < 0 || gx + fp.cw > HOME_COLS || gy + fp.ch > HOME_ROWS) {
    return { ok: false, reason: `此家具佔 ${fp.cw}×${fp.ch} 格，超出房間邊界！` };
  }
  for (let dy = 0; dy < fp.ch; dy++) {
    for (let dx = 0; dx < fp.cw; dx++) {
      const cx = gx + dx, cy = gy + dy;
      if (isHomeCellReserved(cx, cy)) {
        return { ok: false, reason: '範圍涵蓋床鋪／灶台／門口保留區，無法擺放！' };
      }
      const clash = hs.placedFurniture.find(p => {
        if (ignoreUid && p.uid === ignoreUid) return false;
        const pm = FURNITURE_BY_ID[p.id];
        return pm && pm.layer === meta.layer && doesFurnOccupyCell(p, cx, cy);
      });
      if (clash) return { ok: false, reason: '此範圍已有其他家具阻擋！' };
    }
  }
  return { ok: true };
}

const HOME_FLOOR_THEMES = [
  { id: 'oak',    name: '暖橡木地板', base: '#b58450', alt: '#a47442', seam: '#734b28', cost: null },
  { id: 'tatami', name: '青竹榻榻米', base: '#a9b86c', alt: '#99a85d', seam: '#5d6b34', cost: { linenCloth: 3, oakWood: 2 } },
  { id: 'marble', name: '翡翠大理石', base: '#d9e3dd', alt: '#c4d4cb', seam: '#7fa18f', cost: { jadeTile: 2, copperGear: 2 } },
  { id: 'star',   name: '星界深藍磚', base: '#2c365e', alt: '#242c4d', seam: '#5869a6', cost: { crystalLamp: 2, starRelic: 1 } }
];

const HOME_WALL_THEMES = [
  { id: 'cream',  name: '奶油白木牆', top: '#e9dcc0', bot: '#d4be96', beam: '#7a5230', cost: null },
  { id: 'brick',  name: '暖紅紅磚牆', top: '#b86a52', bot: '#99523e', beam: '#593327', cost: { oakWood: 3, copperGear: 1 } },
  { id: 'forest', name: '森林苔綠牆', top: '#6d9472', bot: '#56785b', beam: '#3b4d37', cost: { linenCloth: 2, jadeTile: 1 } },
  { id: 'night',  name: '星空絨藍牆', top: '#32416e', bot: '#242e52', beam: '#736243', cost: { crystalLamp: 2, starRelic: 1 } }
];

/* ============================================================
   1B. 第二階段：農作物、食材與奇幻動物目錄（混合成長制）
   ============================================================ */
const PASTURE_MAX_ANIMALS = 6;

const INGREDIENTS_CATALOG = [
  { id: 'wheat',      name: '小麥',     icon: '🌾', cat: '農作物' },
  { id: 'sugarcane',  name: '甘蔗',     icon: '🎋', cat: '農作物' },
  { id: 'herb',       name: '香草葉',   icon: '🌿', cat: '農作物' },
  { id: 'firePepper', name: '火焰椒',   icon: '🌶️', cat: '農作物' },
  { id: 'frostBerry', name: '冰霜莓',   icon: '🫐', cat: '農作物' },
  { id: 'starWheat',  name: '星光麥',   icon: '✨', cat: '農作物' },
  { id: 'egg',        name: '雞蛋',     icon: '🥚', cat: '牧場' },
  { id: 'milk',       name: '柔綿牛奶', icon: '🥛', cat: '牧場' },
  { id: 'honey',      name: '蜜晶糖漿', icon: '🍯', cat: '牧場' },
  { id: 'truffle',    name: '魔力松露', icon: '🍄', cat: '牧場' },
  { id: 'starMilk',   name: '星塵乳',   icon: '🌟', cat: '牧場' }
];
const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS_CATALOG.map(i => [i.id, i]));

const CROPS_CATALOG = [
  { id: 'wheat',      name: '小麥',   icon: '🌾', seedPrice: 20,  growSec: 10800, yield: 2, color: '#f0c850', desc: '烘焙麵包／蛋糕的主食，也可餵食牧場動物（約 3 小時）。' },
  { id: 'sugarcane',  name: '甘蔗',   icon: '🎋', seedPrice: 30,  growSec: 11700, yield: 2, color: '#8ad468', desc: '甘甜多汁，甜點與蛋糕不可或缺（約 3 小時 15 分）。' },
  { id: 'herb',       name: '香草葉', icon: '🌿', seedPrice: 25,  growSec: 10800, yield: 2, color: '#58c98a', desc: '清香草本，適合製作淨化與解除異常料理（約 3 小時）。' },
  { id: 'firePepper', name: '火焰椒', icon: '🌶️', seedPrice: 60,  growSec: 12600, yield: 2, color: '#ff6b4a', desc: '蘊含火屬性能量的辛香料（約 3 小時 30 分）。' },
  { id: 'frostBerry', name: '冰霜莓', icon: '🫐', seedPrice: 60,  growSec: 12600, yield: 2, color: '#6ec4ff', desc: '冰涼甘美的水／冰屬性漿果（約 3 小時 30 分）。' },
  { id: 'starWheat',  name: '星光麥', icon: '✨', seedPrice: 120, growSec: 14400, yield: 2, color: '#ffe57a', desc: '散發微光的稀有麥穗，高階全能料理食材（約 4 小時）。' }
];
const CROP_BY_ID = Object.fromEntries(CROPS_CATALOG.map(c => [c.id, c]));

const ANIMAL_CATALOG = [
  { id: 'light_chicken', name: '羽光雞',       icon: '🐥', prodId: 'egg',      prodSec: 10800, goldCost: 180,  colCost: null,                 spriteFile: 'animal_chick.png', desc: '温馴可愛，穩定產出新鮮雞蛋（約 3 小時）。' },
  { id: 'cloud_sheep',   name: '雲朵羊',       icon: '🐑', prodId: 'milk',     prodSec: 11700, goldCost: 380,  colCost: null,                 spriteFile: 'animal_sheep.png', desc: '蓬鬆軟綿，產出香醇柔綿牛奶（約 3 小時 15 分）。' },
  { id: 'slime_bunny',   name: '蜜晶史萊姆兔', icon: '🐰', prodId: 'honey',    prodSec: 12600, goldCost: 680,  colCost: { linenCloth: 2 },    spriteFile: 'animal_slime_bunny.png', desc: '半透明果凍兔，會凝聚甜美的蜜晶糖漿（約 3 小時 30 分）。' },
  { id: 'crystal_pig',   name: '魔力結晶豬',   icon: '🐷', prodId: 'truffle',  prodSec: 13500, goldCost: 1100, colCost: { copperGear: 2 },    spriteFile: 'animal_crystal_pig.png', desc: '擅長嗅探地下魔力，產出珍貴魔力松露（約 3 小時 45 分）。' },
  { id: 'moon_deer',     name: '月牙靈鹿',     icon: '🦌', prodId: 'starMilk', prodSec: 14400, goldCost: 1800, colCost: { crystalLamp: 1 },   spriteFile: 'animal_moon_deer.png',   desc: '背負月光斑紋，產出傳說級星塵乳（約 4 小時）。' }
];
const ANIMAL_BY_ID = Object.fromEntries(ANIMAL_CATALOG.map(a => [a.id, a]));

/* ============================================================
   1C. 第三階段：廚房料理目錄（資料驅動，未來直接新增物件即可擴充）
   ============================================================ */
const RECIPES_CATALOG = [
  // === 戰鬥消耗品（7 道，可在戰鬥「道具」分頁使用） ===
  {
    id: 'bread_wheat', name: '麥香麵包', icon: '🍞', mode: 'battle', rarity: '普通',
    ingredients: { wheat: 2 },
    effectText: '回復 30% HP ＋ 3 回合再生 5% HP',
    effect: { hpPct: 0.30, regenTurns: 3, regenPct: 0.05 }
  },
  {
    id: 'omelet_fluffy', name: '滑嫩歐姆蛋', icon: '🍳', mode: 'battle', rarity: '普通',
    ingredients: { egg: 2, milk: 1 },
    effectText: '回復 35% HP ＋ 20% MP',
    effect: { hpPct: 0.35, mpPct: 0.20 }
  },
  {
    id: 'pancake_butter', name: '奶油鬆餅', icon: '🥞', mode: 'battle', rarity: '精良',
    ingredients: { wheat: 2, egg: 1, milk: 1 },
    effectText: '回復 40% HP ＋ 25% MP ＋ 防禦 +15%（2回合）',
    effect: { hpPct: 0.40, mpPct: 0.25, defTurns: 2 }
  },
  {
    id: 'cake_honey', name: '蜂蜜海綿蛋糕', icon: '🍰', mode: 'battle', rarity: '稀有',
    ingredients: { wheat: 2, egg: 1, sugarcane: 1, honey: 1 },
    effectText: '回復 50% HP ＋ 35% MP ＋ 爆擊率 +15%（3回合）',
    effect: { hpPct: 0.50, mpPct: 0.35, critTurns: 3 }
  },
  {
    id: 'tea_herb', name: '清香薄荷草茶', icon: '🍵', mode: 'battle', rarity: '精良',
    ingredients: { herb: 2, sugarcane: 1 },
    effectText: '解除所有異常狀態（毒／麻痺／混亂）＋ 回復 15% MP',
    effect: { cureAll: true, mpPct: 0.15 }
  },
  {
    id: 'shake_frost', name: '冰霜莓果奶昔', icon: '🥤', mode: 'battle', rarity: '稀有',
    ingredients: { frostBerry: 2, milk: 1, sugarcane: 1 },
    effectText: '回復 45% MP ＋ 2 回合免疫混亂與麻痺',
    effect: { mpPct: 0.45, immuneTurns: 2 }
  },
  {
    id: 'soup_truffle', name: '蜜香松露燉湯', icon: '🍲', mode: 'battle', rarity: '史詩',
    ingredients: { truffle: 2, milk: 1, herb: 1 },
    effectText: '回復 70% HP ＋ 50% MP ＋ 解除中毒',
    effect: { hpPct: 0.70, mpPct: 0.50, curePoison: true }
  },

  // === 地圖戰前餐 Buff（7 道，不可疊加，吃新的覆蓋舊的） ===
  {
    id: 'toast_herb', name: '香草烤吐司', icon: '🥪', mode: 'meal', rarity: '普通', battles: 3,
    ingredients: { wheat: 2, herb: 2 },
    effectText: '3 場戰鬥：免疫中毒狀態',
    mealBuff: { immunePoison: true }
  },
  {
    id: 'skewer_fire', name: '火焰辣醬烤串', icon: '🍢', mode: 'meal', rarity: '精良', battles: 3,
    ingredients: { firePepper: 2, egg: 1 },
    effectText: '3 場戰鬥：開場攻擊力 +15%',
    mealBuff: { atkPct: 15 }
  },
  {
    id: 'pie_frost', name: '冰莓果醬派', icon: '🥧', mode: 'meal', rarity: '精良', battles: 3,
    ingredients: { frostBerry: 2, wheat: 2, sugarcane: 1 },
    effectText: '3 場戰鬥：免疫麻痺／震懾 ＋ 防禦 +15%',
    mealBuff: { immuneParalyze: true, defPct: 15 }
  },
  {
    id: 'french_toast', name: '蜜晶法式吐司', icon: '🧈', mode: 'meal', rarity: '稀有', battles: 3,
    ingredients: { wheat: 1, egg: 1, honey: 2 },
    effectText: '3 場戰鬥：爆擊率 +12% ＋ 金幣 +15%',
    mealBuff: { critAdd: 0.12, goldPct: 15 }
  },
  {
    id: 'pasta_truffle', name: '松露奶油義大利麵', icon: '🍝', mode: 'meal', rarity: '稀有', battles: 4,
    ingredients: { wheat: 2, truffle: 2, milk: 1 },
    effectText: '4 場戰鬥：攻擊 +20%、防禦 +10%',
    mealBuff: { atkPct: 20, defPct: 10 }
  },
  {
    id: 'feast_star', name: '星光奶油大餐', icon: '🍽️', mode: 'meal', rarity: '傳說', battles: 5,
    ingredients: { starWheat: 2, starMilk: 1, egg: 1, truffle: 1 },
    effectText: '5 場戰鬥：攻/防 +15%、爆擊 +10%、免疫所有異常',
    mealBuff: { atkPct: 15, defPct: 15, critAdd: 0.10, immunePoison: true, immuneParalyze: true, immuneConfuse: true }
  },
  {
    id: 'sundae_star', name: '月露星塵聖代', icon: '🍨', mode: 'meal', rarity: '傳說', battles: 5,
    ingredients: { starMilk: 2, frostBerry: 1, honey: 1, sugarcane: 1 },
    effectText: '5 場戰鬥：經驗值 +25% ＋ 開場回復 20% MP',
    mealBuff: { expPct: 25, startMpPct: 0.20 }
  },

  // === 擴充戰鬥消耗品（#15～#21：原版強化與全新戰鬥機制） ===
  {
    id: 'bread_honey_herb', name: '蜜晶香草餐包', icon: '🥐', mode: 'battle', rarity: '精良',
    ingredients: { wheat: 2, herb: 1, honey: 1 },
    effectText: '回復 45% HP ＋ 3 回合再生 8% HP ＋ 解除中毒',
    effect: { hpPct: 0.45, regenTurns: 3, regenPct: 0.08, curePoison: true }
  },
  {
    id: 'omelet_truffle', name: '松露厚蛋捲', icon: '🥚', mode: 'battle', rarity: '稀有',
    ingredients: { egg: 2, milk: 1, truffle: 1 },
    effectText: '回復 55% HP ＋ 40% MP ＋ 3 回合回魔 6% MP',
    effect: { hpPct: 0.55, mpPct: 0.40, mpRegenTurns: 3 }
  },
  {
    id: 'soup_fire_cream', name: '火焰辣椒奶油濃湯', icon: '🌶️', mode: 'battle', rarity: '精良',
    ingredients: { firePepper: 2, milk: 1, egg: 1 },
    effectText: '回復 25% HP ＋ 攻擊 +25% & 吸血 15%（3回合）',
    effect: { hpPct: 0.25, atkTurns: 3, lifestealTurns: 3 }
  },
  {
    id: 'soda_frost_mint', name: '冰霜薄荷蘇打', icon: '🧊', mode: 'battle', rarity: '精良',
    ingredients: { frostBerry: 1, herb: 2, sugarcane: 1 },
    effectText: '回復 35% MP ＋ 解除混亂／麻痺 ＋ 3 回合免疫混亂',
    effect: { mpPct: 0.35, cureConfuse: true, cureParalyze: true, immConfuseTurns: 3 }
  },
  {
    id: 'pudding_honey', name: '焦糖蜜晶布丁', icon: '🍮', mode: 'battle', rarity: '稀有',
    ingredients: { egg: 2, milk: 1, sugarcane: 1, honey: 1 },
    effectText: '回復 40% HP ＋ 減傷護盾（2 回合受到傷害 -25%）',
    effect: { hpPct: 0.40, shieldTurns: 2, shieldPct: 0.25 }
  },
  {
    id: 'cake_star_layer', name: '星光蜂蜜千層蛋糕', icon: '🎂', mode: 'battle', rarity: '史詩',
    ingredients: { starWheat: 2, starMilk: 2, egg: 3, honey: 2, truffle: 1, sugarcane: 2 },
    effectText: '回復 65% HP ＋ 50% MP ＋ 下次攻擊必爆 ＋ 爆擊 +15%（3回合）',
    effect: { hpPct: 0.65, mpPct: 0.50, guaranteeCrit: true, critTurns: 3 }
  },
  {
    id: 'elixir_star_soup', name: '星塵靈泉聖湯', icon: '🥣', mode: 'battle', rarity: '傳說',
    ingredients: { starMilk: 1, truffle: 2, starWheat: 1, herb: 1 },
    effectText: '回 100% HP ＋ 80% MP ＋ 解全異常 ＋ 2 回合減傷 20% & 全異常免疫',
    effect: { hpPct: 1.0, mpPct: 0.80, cureAll: true, shieldTurns: 2, shieldPct: 0.20, immAllTurns: 2 }
  },

  // === 擴充地圖戰前餐 Buff（#22～#28：不可疊加，吃新的覆蓋舊的） ===
  {
    id: 'drink_mint_honey', name: '清爽薄荷蜂蜜飲', icon: '🍹', mode: 'meal', rarity: '精良', battles: 3,
    ingredients: { herb: 2, honey: 1, sugarcane: 1 },
    effectText: '3 場戰鬥：免疫混亂狀態 ＋ 開場回復 10% HP',
    mealBuff: { immuneConfuse: true, startHpPct: 0.10 }
  },
  {
    id: 'porridge_herb_milk', name: '香草牛奶燕麥粥', icon: '🍚', mode: 'meal', rarity: '普通', battles: 4,
    ingredients: { wheat: 2, milk: 1, herb: 1 },
    effectText: '4 場戰鬥：每回合自動再生 4% HP',
    mealBuff: { regenPct: 0.04 }
  },
  {
    id: 'sandwich_fire', name: '烈焰鬆餅三明治', icon: '🍔', mode: 'meal', rarity: '稀有', battles: 4,
    ingredients: { firePepper: 2, wheat: 2, egg: 1, honey: 1 },
    effectText: '4 場戰鬥：攻擊 +20% ＋ 弱點屬性傷害額外 +15%',
    mealBuff: { atkPct: 20, weakDmgPct: 15 }
  },
  {
    id: 'tart_frost_cheese', name: '冰莓乳酪塔', icon: '🧁', mode: 'meal', rarity: '稀有', battles: 4,
    ingredients: { frostBerry: 2, milk: 2, wheat: 1, sugarcane: 1 },
    effectText: '4 場戰鬥：免疫麻痺與混亂 ＋ 防禦 +20%',
    mealBuff: { immuneParalyze: true, immuneConfuse: true, defPct: 20 }
  },
  {
    id: 'quiche_truffle', name: '松露奶油鹹派', icon: '🥟', mode: 'meal', rarity: '史詩', battles: 4,
    ingredients: { truffle: 2, egg: 2, milk: 1, wheat: 1 },
    effectText: '4 場戰鬥：受到傷害 -12% ＋ 反彈 15% 傷害給敵人',
    mealBuff: { dmgReducePct: 12, thornsPct: 15 }
  },
  {
    id: 'toast_star_herb', name: '星辰香草烤麵包', icon: '🥖', mode: 'meal', rarity: '史詩', battles: 5,
    ingredients: { starWheat: 2, herb: 2, honey: 1 },
    effectText: '5 場戰鬥：弱點震懾機率 25%→40% ＋ 金幣 +20% ＋ 收集物額外掉落率 +15%',
    mealBuff: { weakStunBonus: 0.15, goldPct: 20, collectibleBonusPct: 15 }
  },
  {
    id: 'banquet_moon_star', name: '月光星塵皇家全餐', icon: '👑', mode: 'meal', rarity: '傳說', battles: 6,
    ingredients: { starWheat: 2, starMilk: 2, truffle: 1, honey: 1, frostBerry: 1, firePepper: 1 },
    effectText: '6 場戰鬥：攻/防 +20%、爆擊 +15%、經驗/金幣 +25%、全異常免疫 & 減傷 10%',
    mealBuff: { atkPct: 20, defPct: 20, critAdd: 0.15, expPct: 25, goldPct: 25, dmgReducePct: 10, immunePoison: true, immuneParalyze: true, immuneConfuse: true }
  }
];
const RECIPE_BY_ID = Object.fromEntries(RECIPES_CATALOG.map(r => [r.id, r]));

function renderFoodIcon(id, sizePx = 32, isSilhouette = false) {
  const r = RECIPE_BY_ID[id];
  const fallback = r ? r.icon : '🍽️';
  const src = `${HOME_SPRITE_BASE}/food_${id}.png`;
  const filt = isSilhouette ? 'filter:brightness(0) opacity(0.45);' : '';
  return `<img src="${src}" width="${sizePx}" height="${sizePx}" style="image-rendering:pixelated;object-fit:contain;vertical-align:middle;flex-shrink:0;${filt}" alt="${fallback}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${fallback}',style:'font-size:${Math.round(sizePx * 0.78)}px;line-height:1;display:inline-flex;align-items:center;justify-content:center;width:${sizePx}px;height:${sizePx}px;${filt}'}))">`;
}

/* ============================================================
   2. 存檔保護、收集物掉落與圖鑑統計
   ============================================================ */
function ensureHomesteadState() {
  if (!G) return null;
  if (!G.homestead || typeof G.homestead !== 'object') {
    G.homestead = {
      collectibles: { oakWood: 0, linenCloth: 0, copperGear: 0, crystalLamp: 0, jadeTile: 0, starRelic: 0 },
      furnitureCounts: { rug_cream: 1, plant_potted: 1, chair_wood: 1 },
      discoveredFurniture: ['rug_cream', 'plant_potted', 'chair_wood'],
      placedFurniture: [
        { uid: 'f_init_1', id: 'rug_cream', gx: 4, gy: 2 },
        { uid: 'f_init_2', id: 'plant_potted', gx: 2, gy: 0 },
        { uid: 'f_init_3', id: 'chair_wood', gx: 5, gy: 2 }
      ],
      floorTheme: 'oak',
      wallTheme: 'cream',
      unlockedThemes: ['oak', 'cream'],
      seeds: { wheat: 4, sugarcane: 2, herb: 2, firePepper: 0, frostBerry: 0, starWheat: 0 },
      ingredients: { wheat: 0, sugarcane: 0, herb: 0, firePepper: 0, frostBerry: 0, starWheat: 0, egg: 0, milk: 0, honey: 0, truffle: 0, starMilk: 0 },
      farmPlots: Array.from({ length: 15 }, () => ({ cropId: null, plantedAt: 0, watered: false, accelSec: 0 })),
      animals: [
        { uid: 'an_init_1', typeId: 'light_chicken', name: '羽光雞 #1', lastProdAt: Date.now(), accelSec: 0, fed: false, petted: false, mood: 60 }
      ]
    };
  }
  const hs = G.homestead;
  if (!hs.collectibles || typeof hs.collectibles !== 'object') hs.collectibles = {};
  HOMESTEAD_COLLECTIBLES.forEach(c => { if (typeof hs.collectibles[c.id] !== 'number') hs.collectibles[c.id] = 0; });
  if (!hs.furnitureCounts || typeof hs.furnitureCounts !== 'object') hs.furnitureCounts = {};
  if (!Array.isArray(hs.discoveredFurniture)) hs.discoveredFurniture = [];
  if (!Array.isArray(hs.placedFurniture)) hs.placedFurniture = [];
  if (!Array.isArray(hs.unlockedThemes)) hs.unlockedThemes = ['oak', 'cream'];
  if (!hs.floorTheme) hs.floorTheme = 'oak';
  if (!hs.wallTheme) hs.wallTheme = 'cream';
  if (!hs.seeds || typeof hs.seeds !== 'object') hs.seeds = { wheat: 4, sugarcane: 2, herb: 2, firePepper: 0, frostBerry: 0, starWheat: 0 };
  CROPS_CATALOG.forEach(c => { if (typeof hs.seeds[c.id] !== 'number') hs.seeds[c.id] = 0; });
  if (!hs.ingredients || typeof hs.ingredients !== 'object') hs.ingredients = {};
  INGREDIENTS_CATALOG.forEach(i => { if (typeof hs.ingredients[i.id] !== 'number') hs.ingredients[i.id] = 0; });
  if (!Array.isArray(hs.farmPlots) || hs.farmPlots.length !== 15) {
    hs.farmPlots = Array.from({ length: 15 }, (_, idx) => {
      const old = Array.isArray(hs.farmPlots) ? hs.farmPlots[idx] : null;
      return old && old.cropId ? old : { cropId: null, plantedAt: 0, watered: false, accelSec: 0 };
    });
  }
  if (!Array.isArray(hs.animals)) {
    hs.animals = [{ uid: 'an_init_1', typeId: 'light_chicken', name: '羽光雞 #1', lastProdAt: Date.now(), accelSec: 0, fed: false, petted: false, mood: 60 }];
  }
  if (!hs.foodCounts || typeof hs.foodCounts !== 'object') hs.foodCounts = {};
  if (!Array.isArray(hs.discoveredFoods)) hs.discoveredFoods = [];
  if (hs.activeMeal && (!hs.activeMeal.id || (hs.activeMeal.battlesLeft || 0) <= 0)) hs.activeMeal = null;
  return hs;
}

function getActiveMealBuff() {
  const hs = ensureHomesteadState();
  if (!hs || !hs.activeMeal || (hs.activeMeal.battlesLeft || 0) <= 0) return null;
  return hs.activeMeal;
}

function getActiveMealHudText() {
  const m = getActiveMealBuff();
  if (!m) return '';
  const r = RECIPE_BY_ID[m.id];
  const icon = r ? r.icon : (m.icon || '🍽️');
  return `${icon} ${m.name} (${m.battlesLeft}場)`;
}

function formatDurationSec(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function getCropProgress(plot) {
  if (!plot || !plot.cropId) return { state: 'empty', pct: 0, remSec: 0, ready: false };
  const crop = CROP_BY_ID[plot.cropId];
  if (!crop) return { state: 'empty', pct: 0, remSec: 0, ready: false };
  const baseElapsed = Math.max(0, (Date.now() - (plot.plantedAt || 0)) / 1000) + (plot.accelSec || 0);
  const rate = plot.watered ? 1.35 : 1.0;
  const effElapsed = baseElapsed * rate;
  const pct = Math.min(1, effElapsed / crop.growSec);
  const remSec = Math.max(0, (crop.growSec - effElapsed) / rate);
  return { state: pct >= 1 ? 'ready' : 'growing', pct, remSec, ready: pct >= 1, crop };
}

function getAnimalProgress(animal) {
  if (!animal || !animal.typeId) return { pct: 0, remSec: 0, ready: false };
  const sp = ANIMAL_BY_ID[animal.typeId];
  if (!sp) return { pct: 0, remSec: 0, ready: false };
  const baseElapsed = Math.max(0, (Date.now() - (animal.lastProdAt || 0)) / 1000) + (animal.accelSec || 0);
  const rate = animal.fed ? 1.5 : 1.0;
  const effElapsed = baseElapsed * rate;
  const pct = Math.min(1, effElapsed / sp.prodSec);
  const remSec = Math.max(0, (sp.prodSec - effElapsed) / rate);
  return { pct, remSec, ready: pct >= 1, species: sp };
}

function getFarmReadyCount() {
  const hs = ensureHomesteadState();
  if (!hs) return 0;
  return hs.farmPlots.filter(p => getCropProgress(p).ready).length;
}

function getPastureReadyCount() {
  const hs = ensureHomesteadState();
  if (!hs) return 0;
  return hs.animals.filter(a => getAnimalProgress(a).ready).length;
}

/** 混合成長制加速 API：戰鬥勝利或答題答對時推進所有作物與動物產出 */
function advanceHomesteadGrowth(seconds, silent = false) {
  const hs = ensureHomesteadState();
  if (!hs || !seconds || seconds <= 0) return { newlyReadyCrops: 0, newlyReadyAnimals: 0 };
  let newlyReadyCrops = 0;
  let newlyReadyAnimals = 0;
  hs.farmPlots.forEach(p => {
    if (!p || !p.cropId) return;
    const before = getCropProgress(p).ready;
    p.accelSec = (p.accelSec || 0) + seconds;
    const after = getCropProgress(p).ready;
    if (!before && after) newlyReadyCrops++;
  });
  hs.animals.forEach(a => {
    if (!a || !a.typeId) return;
    const before = getAnimalProgress(a).ready;
    a.accelSec = (a.accelSec || 0) + seconds;
    const after = getAnimalProgress(a).ready;
    if (!before && after) newlyReadyAnimals++;
  });
  if (!silent && (newlyReadyCrops > 0 || newlyReadyAnimals > 0) && typeof showToast === 'function') {
    const parts = [];
    if (newlyReadyCrops > 0) parts.push(`${newlyReadyCrops} 格作物可收成`);
    if (newlyReadyAnimals > 0) parts.push(`${newlyReadyAnimals} 隻牧場動物可採收`);
    showToast(`🌾 莊園成長加速！${parts.join('、')}！`);
  }
  return { newlyReadyCrops, newlyReadyAnimals };
}

function getPlacedCount(furnitureId) {
  const hs = ensureHomesteadState();
  if (!hs) return 0;
  return hs.placedFurniture.filter(p => p.id === furnitureId).length;
}

function getUnplacedCount(furnitureId) {
  const hs = ensureHomesteadState();
  if (!hs) return 0;
  const total = hs.furnitureCounts[furnitureId] || 0;
  return Math.max(0, total - getPlacedCount(furnitureId));
}

function grantHomesteadCollectible(id, amt = 1) {
  const hs = ensureHomesteadState();
  const meta = HOME_COLLECTIBLE_BY_ID[id];
  if (!hs || !meta || amt <= 0) return null;
  hs.collectibles[id] = (hs.collectibles[id] || 0) + amt;
  return { id, name: meta.name, icon: meta.icon, color: meta.color, amt };
}

/** 僅限地下城掉落的家園收集物抽選 */
function rollDungeonHomesteadDrop(sourceType) {
  const drops = [];
  if (sourceType === 'bigBoss') {
    drops.push(grantHomesteadCollectible('starRelic', 1));
    drops.push(grantHomesteadCollectible('jadeTile', Math.random() < 0.65 ? 2 : 1));
    drops.push(grantHomesteadCollectible('crystalLamp', 1));
  } else if (sourceType === 'midBoss') {
    drops.push(grantHomesteadCollectible('copperGear', 2));
    if (Math.random() < 0.70) drops.push(grantHomesteadCollectible('crystalLamp', 1));
    if (Math.random() < 0.45) drops.push(grantHomesteadCollectible('jadeTile', 1));
  } else if (sourceType === 'elite') {
    if (Math.random() < 0.75) drops.push(grantHomesteadCollectible('copperGear', 1));
    if (Math.random() < 0.45) drops.push(grantHomesteadCollectible('crystalLamp', 1));
    if (Math.random() < 0.25) drops.push(grantHomesteadCollectible('jadeTile', 1));
  } else if (sourceType === 'normalMob') {
    const r = Math.random();
    if (r < 0.34) drops.push(grantHomesteadCollectible('oakWood', 1));
    else if (r < 0.60) drops.push(grantHomesteadCollectible('linenCloth', 1));
    else if (r < 0.70) drops.push(grantHomesteadCollectible('copperGear', 1));
  } else if (sourceType === 'rareChest') {
    drops.push(grantHomesteadCollectible('crystalLamp', 1));
    if (Math.random() < 0.50) drops.push(grantHomesteadCollectible('starRelic', 1));
    drops.push(grantHomesteadCollectible('jadeTile', 1));
  } else if (sourceType === 'advChest') {
    drops.push(grantHomesteadCollectible('copperGear', Math.random() < 0.5 ? 2 : 1));
    if (Math.random() < 0.60) drops.push(grantHomesteadCollectible('crystalLamp', 1));
    if (Math.random() < 0.30) drops.push(grantHomesteadCollectible('jadeTile', 1));
    if (Math.random() < 0.12) drops.push(grantHomesteadCollectible('starRelic', 1));
  } else if (sourceType === 'normalChestUpgraded') {
    drops.push(grantHomesteadCollectible(Math.random() < 0.5 ? 'oakWood' : 'linenCloth', Math.random() < 0.4 ? 2 : 1));
    if (Math.random() < 0.30) drops.push(grantHomesteadCollectible('copperGear', 1));
  }
  return drops.filter(Boolean);
}

function canAffordCost(costObj) {
  if (!costObj) return true;
  const hs = ensureHomesteadState();
  if (!hs) return false;
  return Object.entries(costObj).every(([k, v]) => (hs.collectibles[k] || 0) >= v);
}

function payCost(costObj) {
  if (!costObj) return;
  const hs = ensureHomesteadState();
  Object.entries(costObj).forEach(([k, v]) => {
    hs.collectibles[k] = Math.max(0, (hs.collectibles[k] || 0) - v);
  });
}

function formatCostBadges(costObj) {
  if (!costObj) return '<span style="color:#8cf0b8;">免費</span>';
  const hs = ensureHomesteadState();
  return Object.entries(costObj).map(([k, v]) => {
    const m = HOME_COLLECTIBLE_BY_ID[k];
    if (!m) return '';
    const have = (hs && hs.collectibles[k]) || 0;
    const ok = have >= v;
    return `<span style="display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;font-size:11px;border:1px solid ${ok ? '#5db888' : '#a85050'};background:${ok ? 'rgba(40,95,65,0.45)' : 'rgba(95,35,35,0.45)'};color:${ok ? '#c8ffe0' : '#ffb8b8'};">${renderCollectibleIcon(k, 13)} ${m.name} ${have}/${v}</span>`;
  }).join(' ');
}

/* ============================================================
   3. 外部去背精靈快取與 Canvas 繪製器（自動 fallback 原生像素繪製）
   ============================================================ */
const HOME_SPRITE_BASE = './assets/homestead/sprites';
// 固定家具去背精靈開關（已替換為水平正交 2×1 床鋪）
const USE_HOME_BED_SPRITE = true;
const FURNITURE_4DIR_IDS = new Set(['chair_wood', 'bookshelf_small', 'cabinet_herb', 'chest_home', 'fireplace', 'clock_gear', 'trophy_slime']);
const FURNITURE_2DIR_IDS = new Set(['table_dining']);
const HOME_DIR_LABELS = ['↓ 朝下', '→ 朝右', '↑ 朝上', '← 朝左'];
const HOME_WALK_ZOOM = 1.32;
const _homeSpriteCache = new Map();

function getHomeSprite(file) {
  if (!file) return null;
  if (_homeSpriteCache.has(file)) return _homeSpriteCache.get(file);
  const rec = { img: new Image(), ready: false, failed: false };
  rec.img.onload = () => { rec.ready = true; };
  rec.img.onerror = () => { rec.failed = true; };
  rec.img.src = `${HOME_SPRITE_BASE}/${file}`;
  _homeSpriteCache.set(file, rec);
  return rec;
}

// 效能最佳化：延後至進入莊園或小屋時才預載精靈，避免首屏同時下載 100+ 張莊園圖片
let _hsExteriorPreloaded = false;
let _hsInteriorPreloaded = false;
function preloadHomesteadExteriorSprites() {
  if (_hsExteriorPreloaded) return;
  _hsExteriorPreloaded = true;
  ['homestead_bg.jpg', 'house_exterior.png', 'farm_bg.png', 'pasture_bg.png',
    'animal_chick.png', 'animal_sheep.png',
    'animal_slime_bunny.png', 'animal_crystal_pig.png', 'animal_moon_deer.png'
  ].forEach(getHomeSprite);
}
function preloadHomesteadInteriorSprites() {
  if (_hsInteriorPreloaded) return;
  _hsInteriorPreloaded = true;
  const list = ['home_kitchen_stove.png', ...FURNITURE_CATALOG.map(f => `${f.id}.png`)];
  FURNITURE_4DIR_IDS.forEach(id => { list.push(`${id}_up.png`, `${id}_left.png`, `${id}_right.png`); });
  FURNITURE_2DIR_IDS.forEach(id => { list.push(`${id}_v.png`); });
  list.forEach(getHomeSprite);
  if (USE_HOME_BED_SPRITE) getHomeSprite('home_bed.png');
}

function renderAnimalIcon(spMeta, sizePx = 28) {
  if (!spMeta) return '';
  const src = `${HOME_SPRITE_BASE}/${spMeta.spriteFile}`;
  return `<img src="${src}" width="${sizePx}" height="${sizePx}" style="image-rendering:pixelated;object-fit:contain;vertical-align:middle;flex-shrink:0;" alt="${spMeta.icon}" onerror="this.replaceWith(document.createTextNode('${spMeta.icon}'))">`;
}

function renderCollectibleIcon(id, sizePx = 14) {
  const m = HOME_COLLECTIBLE_BY_ID[id];
  const fallback = m ? m.icon : '';
  const src = `${HOME_SPRITE_BASE}/col_${id}.png`;
  return `<img src="${src}" width="${sizePx}" height="${sizePx}" style="image-rendering:pixelated;object-fit:contain;vertical-align:middle;flex-shrink:0;" alt="${fallback}" onerror="this.replaceWith(document.createTextNode('${fallback}'))">`;
}

function getFurnitureIconSrc(id) {
  const rec = getHomeSprite(`${id}.png`);
  if (rec && !rec.failed) return `${HOME_SPRITE_BASE}/${id}.png`;
  return getFurnitureIconDataUrl(id);
}

const _furnIconCache = {};

function _resolveFurnitureSpriteFile(id, dir = 0) {
  const d = ((dir || 0) % 4 + 4) % 4;
  if (FURNITURE_4DIR_IDS.has(id)) {
    if (d === 1) return `${id}_right.png`;
    if (d === 2) return `${id}_up.png`;
    if (d === 3) return `${id}_left.png`;
    return `${id}.png`;
  }
  if (FURNITURE_2DIR_IDS.has(id)) {
    return (d % 2 === 1) ? `${id}_v.png` : `${id}.png`;
  }
  return `${id}.png`;
}

function drawFurnitureSprite(c, id, x, y, w, h, tick = 0, dir = 0) {
  const rx = Math.round(x), ry = Math.round(y);
  const rw = Math.round(w), rh = Math.round(h);
  const d = ((dir || 0) % 4 + 4) % 4;
  const meta = FURNITURE_BY_ID[id];
  const primaryFile = _resolveFurnitureSpriteFile(id, d);
  let sp = getHomeSprite(primaryFile);
  if (!sp || !sp.ready || sp.img.naturalWidth <= 0) {
    sp = getHomeSprite(`${id}.png`);
  }
  if (sp && sp.ready && sp.img.naturalWidth > 0 && sp.img.naturalHeight > 0) {
    const iw = sp.img.naturalWidth, ih = sp.img.naturalHeight;
    const isFloor = meta && meta.layer === 'floor';
    c.save();
    c.imageSmoothingEnabled = false;
    if (isFloor) {
      const rotateRug = (d % 2 === 1);
      const maxW = rw - 2, maxH = rh - 2;
      const scale = rotateRug ? Math.min(maxW / ih, maxH / iw) : Math.min(maxW / iw, maxH / ih);
      const dw = Math.max(1, Math.round(iw * scale));
      const dh = Math.max(1, Math.round(ih * scale));
      if (rotateRug) {
        c.translate(rx + rw / 2, ry + rh / 2);
        c.rotate(Math.PI / 2);
        c.drawImage(sp.img, Math.round(-dw / 2), Math.round(-dh / 2), dw, dh);
      } else {
        const dx = rx + Math.round((rw - dw) / 2);
        const dy = ry + Math.round((rh - dh) / 2);
        c.drawImage(sp.img, dx, dy, dw, dh);
      }
    } else {
      // 實體家具允許略微向上突出（貼齊地面底線，視覺比例更自然）
      const maxW = rw - 2;
      const maxH = (id === 'clock_gear' || id === 'lamp_brass') ? rh + 12 : (id === 'chair_wood' || id === 'plant_potted' || id === 'flower_vase' || id === 'bonsai_sakura' || id === 'globe_star' || (id === 'table_dining' && d % 2 === 1)) ? rh + 6 : rh + 2;
      const scale = Math.min(maxW / iw, maxH / ih);
      const dw = Math.max(1, Math.round(iw * scale));
      const dh = Math.max(1, Math.round(ih * scale));
      const dx = rx + Math.round((rw - dw) / 2);
      const dy = ry + rh - 2 - dh;
      c.fillStyle = 'rgba(0,0,0,0.20)';
      c.beginPath(); c.ellipse(rx + rw / 2, ry + rh - 3, Math.max(6, dw * 0.42), 3.2, 0, 0, Math.PI * 2); c.fill();
      const flipH = (!FURNITURE_4DIR_IDS.has(id) && !FURNITURE_2DIR_IDS.has(id) && (d === 1 || d === 3));
      if (flipH) {
        c.save();
        c.translate(dx + dw, dy);
        c.scale(-1, 1);
        c.drawImage(sp.img, 0, 0, dw, dh);
        c.restore();
      } else {
        c.drawImage(sp.img, dx, dy, dw, dh);
      }
      // 保留輕量動態氛圍效果（壁爐背面不顯示正面火光）
      if (id === 'lamp_brass' && (tick % 50) < 35) {
        c.fillStyle = 'rgba(255, 232, 130, 0.16)';
        c.beginPath(); c.arc(dx + dw / 2, dy + dh * 0.24, 15, 0, Math.PI * 2); c.fill();
      } else if (id === 'fireplace' && d !== 2 && (tick % 16) < 8) {
        c.fillStyle = 'rgba(255, 175, 65, 0.18)';
        c.beginPath(); c.arc(dx + dw / 2, dy + dh * 0.72, 10, 0, Math.PI * 2); c.fill();
      } else if (id === 'bonsai_sakura') {
        const py = dy + dh * 0.35 + (tick % 18) * 0.9;
        c.fillStyle = '#ffd4e3';
        c.fillRect(Math.round(dx + dw * 0.68), Math.round(Math.min(ry + rh - 4, py)), 2, 2);
      }
    }
    c.restore();
    return;
  }

  const p = (ox, oy, pw, ph, col) => { c.fillStyle = col; c.fillRect(rx + ox, ry + oy, pw, ph); };
  c.save();

  switch (id) {
    case 'rug_cream':
      p(2, 6, rw - 4, rh - 10, '#6e5235');
      p(4, 8, rw - 8, rh - 14, '#efe4cb');
      p(6, 10, rw - 12, rh - 18, '#dfd0ae');
      p(10, 14, rw - 20, rh - 26, '#f6eedb');
      // 流蘇邊
      for (let fx = 6; fx < rw - 6; fx += 5) { p(fx, 4, 2, 2, '#f0e5cc'); p(fx, rh - 4, 2, 2, '#f0e5cc'); }
      break;

    case 'rug_crimson':
      p(2, 6, rw - 4, rh - 10, '#4a1820');
      p(4, 8, rw - 8, rh - 14, '#a62639');
      p(6, 10, rw - 12, rh - 18, '#e3b04b');
      p(8, 12, rw - 16, rh - 22, '#8c1d2e');
      p(Math.floor(rw / 2) - 4, Math.floor(rh / 2) - 3, 8, 6, '#f5d06e');
      for (let fx = 6; fx < rw - 6; fx += 5) { p(fx, 4, 2, 2, '#e3b04b'); p(fx, rh - 4, 2, 2, '#e3b04b'); }
      break;

    case 'rug_star':
      p(2, 6, rw - 4, rh - 10, '#141936');
      p(4, 8, rw - 8, rh - 14, '#2b3a78');
      p(6, 10, rw - 12, rh - 18, '#1e2859');
      p(8, 12, rw - 16, rh - 22, '#2d3f85');
      // 閃爍星點
      const tw = (tick % 40 < 20) ? '#fff6b0' : '#9ee5ff';
      p(11, 14, 2, 2, '#fff6b0'); p(rw - 14, 15, 2, 2, tw);
      p(Math.floor(rw / 2) - 2, Math.floor(rh / 2) - 2, 4, 4, '#ffe066');
      p(14, rh - 14, 2, 2, tw); p(rw - 12, rh - 13, 2, 2, '#fff6b0');
      break;

    case 'chair_wood':
      // 陰影
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(rx + 10, ry + rh - 5, rw - 20, 4);
      // 椅背
      p(12, 6, rw - 24, 12, '#6b4226');
      p(14, 8, rw - 28, 8, '#a87042');
      p(14, 8, rw - 28, 2, '#c9905c');
      // 椅座
      p(10, 18, rw - 20, 5, '#59341d');
      p(11, 17, rw - 22, 4, '#bd814d');
      // 椅腳
      p(12, 22, 3, 8, '#4d2b16'); p(rw - 15, 22, 3, 8, '#4d2b16');
      break;

    case 'stool_velvet':
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(rx + 11, ry + rh - 5, rw - 22, 4);
      p(12, 13, rw - 24, 9, '#5e1a2a');
      p(13, 12, rw - 26, 7, '#b5344f');
      p(15, 13, rw - 30, 3, '#e05875');
      p(14, 21, 3, 8, '#7a522b'); p(rw - 17, 21, 3, 8, '#7a522b');
      p(18, 22, rw - 36, 2, '#59391b');
      break;

    case 'table_oak':
      c.fillStyle = 'rgba(0,0,0,0.24)'; c.fillRect(rx + 6, ry + rh - 6, rw - 12, 5);
      // 桌腳
      p(12, 20, 4, 10, '#4d2d18'); p(rw - 16, 20, 4, 10, '#4d2d18');
      // 桌面
      p(6, 10, rw - 12, 12, '#59351c');
      p(8, 11, rw - 16, 9, '#a66e3d');
      p(8, 11, rw - 16, 3, '#cf945d');
      // 小茶杯
      p(Math.floor(rw / 2) - 3, 8, 6, 5, '#f2eee4');
      p(Math.floor(rw / 2) - 2, 9, 4, 2, '#5ea86b');
      break;

    case 'table_dining':
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(rx + 2, ry + rh - 5, rw - 4, 5);
      p(5, 18, 4, 12, '#472814'); p(rw - 9, 18, 4, 12, '#472814');
      p(2, 8, rw - 4, 13, '#4f2e18');
      p(4, 9, rw - 8, 10, '#b07746');
      p(4, 9, rw - 8, 3, '#d99e68');
      // 桌旗
      p(Math.floor(rw / 2) - 5, 9, 10, 10, '#c43b4b');
      p(Math.floor(rw / 2) - 4, 10, 8, 8, '#f0d078');
      p(Math.floor(rw / 2) - 3, 11, 6, 6, '#c43b4b');
      break;

    case 'bookshelf_small':
      c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(rx + 5, ry + rh - 4, rw - 10, 4);
      p(6, 1, rw - 12, rh - 5, '#472915');
      p(8, 3, rw - 16, rh - 9, '#85552f');
      // 上層書
      p(9, 5, rw - 18, 9, '#3a2212');
      p(10, 6, 4, 8, '#d94848'); p(14, 7, 3, 7, '#4a90d9'); p(18, 6, 4, 8, '#4bb56d'); p(23, 7, 4, 7, '#e8b83c'); p(27, 6, 3, 8, '#9b60d9');
      // 下層書
      p(9, 17, rw - 18, 9, '#3a2212');
      p(10, 18, 4, 8, '#e8b83c'); p(15, 19, 4, 7, '#5ea89e'); p(20, 18, 3, 8, '#c94a7a'); p(24, 18, 5, 8, '#d9d0bd');
      break;

    case 'cabinet_herb':
      c.fillStyle = 'rgba(0,0,0,0.24)'; c.fillRect(rx + 6, ry + rh - 4, rw - 12, 4);
      p(7, 4, rw - 14, rh - 8, '#452b18');
      p(9, 6, rw - 18, rh - 12, '#7d5b3b');
      // 小抽屜 × 4
      p(10, 8, 9, 8, '#a67b4d'); p(13, 11, 3, 2, '#f0c869');
      p(21, 8, 9, 8, '#a67b4d'); p(24, 11, 3, 2, '#f0c869');
      p(10, 18, 9, 8, '#946c43'); p(13, 21, 3, 2, '#f0c869');
      p(21, 18, 9, 8, '#946c43'); p(24, 21, 3, 2, '#f0c869');
      // 頂部藥瓶
      p(12, 1, 4, 4, '#5ce19e'); p(24, 1, 4, 4, '#7ac7ff');
      break;

    case 'chest_home':
      c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(rx + 6, ry + rh - 5, rw - 12, 5);
      p(7, 9, rw - 14, 19, '#3d2212');
      p(9, 11, rw - 18, 6, '#9c5a2c');
      p(9, 17, rw - 18, 9, '#7a431d');
      // 黃銅飾條與鎖扣
      p(11, 9, 3, 19, '#d9a441'); p(rw - 14, 9, 3, 19, '#d9a441');
      p(Math.floor(rw / 2) - 3, 15, 6, 5, '#ffe066');
      p(Math.floor(rw / 2) - 1, 17, 2, 2, '#3d2212');
      break;

    case 'plant_potted':
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(rx + 12, ry + rh - 5, rw - 24, 4);
      // 紅陶盆
      p(13, 19, rw - 26, 9, '#8c3d27');
      p(11, 17, rw - 22, 4, '#bf5a3b');
      p(14, 20, rw - 28, 3, '#cf6c4c');
      // 樹幹與葉叢
      p(Math.floor(rw / 2) - 2, 12, 4, 6, '#6e4726');
      p(12, 6, 16, 10, '#276e3b');
      p(14, 3, 12, 10, '#3da854');
      p(16, 4, 6, 4, '#6ee07e');
      break;

    case 'flower_vase':
      c.fillStyle = 'rgba(0,0,0,0.20)'; c.fillRect(rx + 13, ry + rh - 5, rw - 26, 4);
      // 白藍花瓶
      p(15, 16, 10, 12, '#4a6b8c');
      p(16, 17, 8, 9, '#e6f0f5');
      p(17, 18, 6, 4, '#7bb8de');
      // 花莖與向日葵
      p(19, 10, 2, 7, '#2f8a48');
      p(14, 3, 12, 10, '#ffd43b');
      p(17, 5, 6, 6, '#6b3e1b');
      p(18, 6, 2, 2, '#9c6230');
      break;

    case 'bonsai_sakura':
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(rx + 10, ry + rh - 5, rw - 20, 4);
      p(11, 20, 18, 8, '#384752');
      p(13, 21, 14, 3, '#587082');
      p(17, 13, 4, 8, '#5c3c24'); p(14, 14, 4, 3, '#5c3c24');
      p(9, 6, 22, 10, '#c4587e');
      p(12, 3, 16, 10, '#f294b4');
      p(15, 4, 8, 5, '#ffd4e3');
      // 飄落花瓣
      const py = 12 + (tick % 16);
      p(26, Math.min(26, py), 2, 2, '#ffd4e3');
      break;

    case 'lamp_brass':
      c.fillStyle = 'rgba(0,0,0,0.20)'; c.fillRect(rx + 14, ry + rh - 4, rw - 28, 4);
      // 底座與燈桿
      p(15, 25, 10, 4, '#9c6e24');
      p(19, 11, 2, 15, '#c99338');
      // 燈罩 + 暖光
      p(12, 3, 16, 9, '#9e621f');
      p(13, 4, 14, 7, '#ffe694');
      p(15, 5, 10, 4, '#fff8d4');
      if ((tick % 50) < 35) {
        c.fillStyle = 'rgba(255, 232, 130, 0.16)';
        c.beginPath(); c.arc(rx + 20, ry + 10, 16, 0, Math.PI * 2); c.fill();
      }
      break;

    case 'clock_gear':
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(rx + 10, ry + rh - 4, rw - 20, 4);
      p(12, 1, 16, rh - 5, '#472a17');
      p(14, 3, 12, rh - 9, '#8c5a32');
      // 鐘面
      p(15, 5, 10, 10, '#f5eedc');
      p(19, 7, 2, 4, '#24180e'); p(20, 10, 3, 1, '#24180e');
      // 擺錘
      const swing = Math.round(Math.sin(tick * 0.1) * 2);
      p(19 + swing, 17, 2, 7, '#e3b04b');
      p(18 + swing, 23, 4, 3, '#ffe066');
      break;

    case 'fireplace':
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(rx + 3, ry + rh - 4, rw - 6, 4);
      p(4, 3, rw - 8, rh - 7, '#6b3328');
      p(6, 5, rw - 12, rh - 11, '#9c4c3a');
      p(2, 1, rw - 4, 5, '#593327'); // 壁爐台
      p(12, 14, rw - 24, 15, '#1f1210'); // 爐口
      // 跳動火焰
      const fl = (tick % 16 < 8) ? 0 : 2;
      p(14, 21 - fl, 12, 7 + fl, '#ff5924');
      p(16, 22 - Math.floor(fl / 2), 8, 5, '#ffc43d');
      p(18, 24, 4, 3, '#fff7b2');
      break;

    case 'trophy_slime':
      c.fillStyle = 'rgba(0,0,0,0.24)'; c.fillRect(rx + 10, ry + rh - 5, rw - 20, 4);
      // 木座
      p(11, 22, 18, 6, '#59351c'); p(13, 24, 14, 2, '#f0c44d');
      // 黃金史萊姆
      p(14, 12, 12, 10, '#c98816');
      p(12, 15, 16, 7, '#f2bd2e');
      p(15, 10, 10, 9, '#ffdf6b');
      p(15, 16, 2, 2, '#3d240b'); p(23, 16, 2, 2, '#3d240b');
      p(17, 11, 3, 2, '#fff9cc');
      break;

    case 'globe_star':
      c.fillStyle = 'rgba(0,0,0,0.24)'; c.fillRect(rx + 11, ry + rh - 5, rw - 22, 4);
      p(14, 24, 12, 4, '#8c6626');
      p(18, 19, 4, 6, '#c99638');
      // 水晶球
      c.fillStyle = '#334d99'; c.beginPath(); c.arc(rx + 20, ry + 12, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#62a2ff'; c.beginPath(); c.arc(rx + 19, ry + 11, 8, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b8e4ff'; c.beginPath(); c.arc(rx + 17, ry + 8, 3, 0, Math.PI * 2); c.fill();
      // 旋轉星環
      const sx = Math.round(Math.cos(tick * 0.08) * 10);
      p(20 + sx, 11, 3, 3, '#fff08a');
      break;

    default:
      p(8, 8, rw - 16, rh - 16, '#c99338');
      break;
  }
  c.restore();
}

function getFurnitureIconDataUrl(id) {
  if (_furnIconCache[id]) return _furnIconCache[id];
  const cvs = document.createElement('canvas');
  cvs.width = 40; cvs.height = 34;
  const c = cvs.getContext('2d');
  c.imageSmoothingEnabled = false;
  drawFurnitureSprite(c, id, 0, 0, 40, 34, 0);
  const url = cvs.toDataURL('image/png');
  _furnIconCache[id] = url;
  return url;
}

/** 繪製主角的家外觀（優先使用去背精靈，載入失敗自動 fallback 原生像素小屋） */
function drawHomesteadHouseExterior(c, x, y, tick) {
  const rx = Math.round(x), ry = Math.round(y);
  const sp = getHomeSprite('house_exterior.png');
  if (sp && sp.ready && sp.img.naturalWidth > 0 && sp.img.naturalHeight > 0) {
    const iw = sp.img.naturalWidth, ih = sp.img.naturalHeight;
    const dw = 160;
    const dh = Math.round(dw * ih / iw);
    const dx = rx + 88 - Math.round(dw / 2);
    const dy = ry + 132 - dh;
    c.save();
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(20, 28, 16, 0.34)';
    c.beginPath(); c.ellipse(rx + 88, ry + 128, 84, 15, 0, 0, Math.PI * 2); c.fill();
    c.drawImage(sp.img, dx, dy, dw, dh);
    // 動態炊煙（從左側磚煙囪緩緩飄出）
    for (let i = 0; i < 3; i++) {
      const p = ((tick * 0.016 + i / 3) % 1);
      const sx = dx + dw * 0.28 + Math.sin(tick * 0.05 + i * 2) * 4 + p * 8;
      const sy = dy + dh * 0.14 - p * 22;
      c.fillStyle = `rgba(255, 252, 242, ${((1 - p) * 0.5).toFixed(2)})`;
      c.beginPath(); c.arc(sx, sy, 3 + p * 4, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return;
  }

  // 建築地面陰影
  c.fillStyle = 'rgba(20, 28, 16, 0.34)';
  c.beginPath(); c.ellipse(rx + 88, ry + 128, 88, 16, 0, 0, Math.PI * 2); c.fill();

  // 牆壁主體
  px(c, rx + 18, ry + 54, 140, 74, '#ede1c7');
  px(c, rx + 18, ry + 104, 140, 24, '#c4b494'); // 石基
  // 木樑邊框
  px(c, rx + 18, ry + 54, 7, 74, '#6b4226');
  px(c, rx + 151, ry + 54, 7, 74, '#6b4226');
  px(c, rx + 18, ry + 98, 140, 6, '#7a4d2c');
  // 煙囪 + 動態炊煙
  px(c, rx + 118, ry + 4, 22, 42, '#7d5748');
  px(c, rx + 114, ry + 2, 30, 6, '#593c31');
  for (let i = 0; i < 3; i++) {
    const p = ((tick * 0.018 + i / 3) % 1);
    const sx = rx + 128 + Math.sin(tick * 0.05 + i * 2) * 5 + p * 10;
    const sy = ry - 4 - p * 26;
    c.fillStyle = `rgba(255, 252, 242, ${((1 - p) * 0.55).toFixed(2)})`;
    c.beginPath(); c.arc(sx, sy, 4 + p * 5, 0, Math.PI * 2); c.fill();
  }
  // 瓦片斜屋頂
  c.fillStyle = '#8c3b2b';
  c.beginPath();
  c.moveTo(rx + 4, ry + 62);
  c.lineTo(rx + 88, ry + 10);
  c.lineTo(rx + 172, ry + 62);
  c.closePath(); c.fill();
  c.fillStyle = '#b54d38';
  c.beginPath();
  c.moveTo(rx + 14, ry + 58);
  c.lineTo(rx + 88, ry + 16);
  c.lineTo(rx + 162, ry + 58);
  c.closePath(); c.fill();
  // 屋頂橫紋亮面
  for (let ryOff = 24; ryOff <= 54; ryOff += 8) {
    const span = (ryOff - 10) * 1.48;
    px(c, rx + 88 - span, ry + ryOff, span * 2, 2, 'rgba(255, 210, 175, 0.25)');
  }
  // 木門
  px(c, rx + 72, ry + 84, 32, 44, '#543019');
  px(c, rx + 76, ry + 88, 24, 38, '#8c542b');
  px(c, rx + 78, ry + 90, 20, 14, '#a66838');
  px(c, rx + 94, ry + 107, 4, 4, '#ffd859'); // 門把
  // 門墊
  px(c, rx + 70, ry + 128, 36, 9, '#b88b4b');
  px(c, rx + 73, ry + 130, 30, 5, '#d4aa68');
  // 左右暖光窗戶 + 花窗台
  [rx + 32, rx + 114].forEach(wx => {
    px(c, wx, ry + 72, 28, 24, '#543019');
    px(c, wx + 3, ry + 75, 22, 18, '#ffe28a');
    px(c, wx + 13, ry + 75, 2, 18, '#6b4226');
    px(c, wx + 3, ry + 83, 22, 2, '#6b4226');
    px(c, wx - 2, ry + 95, 32, 6, '#7a4d2c');
    px(c, wx + 3, ry + 92, 6, 4, '#ff7b8a');
    px(c, wx + 12, ry + 91, 6, 5, '#ffe066');
    px(c, wx + 20, ry + 92, 5, 4, '#79d66b');
  });
  // 可愛信箱
  px(c, rx + 162, ry + 116, 4, 16, '#59371e');
  px(c, rx + 157, ry + 108, 14, 9, '#c94040');
  px(c, rx + 160, ry + 110, 8, 2, '#ff9aa8');
}

/** 繪製農田（支援真實種植狀態、澆水濕土、3 階段像素作物與成熟提示；保留 farm_bg.png） */
function drawHomesteadFarmArea(c, tick) {
  const fx = 342, fy = 38, fw = 236, fh = 114;
  const farmSp = getHomeSprite('farm_bg.png');
  const hasFarmSp = farmSp && farmSp.ready && farmSp.img.naturalWidth > 0 && farmSp.img.naturalHeight > 0;
  if (hasFarmSp) {
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(farmSp.img, fx - 2, fy - 2, fw + 4, fh + 4);
    c.restore();
  } else {
    c.fillStyle = '#5e7f3a';
    c.fillRect(fx, fy, fw, fh);
  }
  const hs = ensureHomesteadState();
  let plantedCnt = 0, readyCnt = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const idx = row * 5 + col;
      const plot = (hs && hs.farmPlots) ? hs.farmPlots[idx] : null;
      const prog = getCropProgress(plot);
      const tx = fx + 18 + col * 42;
      const ty = fy + 22 + row * 28;
      // 濕土（已澆水）顏色更深更潤澤
      const rimCol = (plot && plot.watered) ? '#3d2515' : '#6e492c';
      const soilCol = (plot && plot.watered) ? '#59361f' : '#855936';
      const furCol = (plot && plot.watered) ? '#2e1b0f' : '#5c3c22';
      px(c, tx, ty, 36, 22, rimCol);
      px(c, tx + 2, ty + 2, 32, 18, soilCol);
      for (let furrow = 5; furrow < 18; furrow += 5) px(c, tx + 3, ty + furrow, 30, 2, furCol);

      if (prog.state !== 'empty') {
        plantedCnt++;
        const sw = Math.sin(tick * 0.07 + idx) > 0 ? 1 : 0;
        if (prog.pct < 0.45) {
          // 階段 1：剛發芽嫩苗
          px(c, tx + 11, ty + 9, 4, 6, '#5cc24a');
          px(c, tx + 21, ty + 10, 4, 5, '#7be067');
        } else if (!prog.ready) {
          // 階段 2：茂密成長中
          px(c, tx + 7 + sw, ty + 4, 6, 12, '#3d9941');
          px(c, tx + 16, ty + 3, 6, 13, '#58c456');
          px(c, tx + 24 - sw, ty + 5, 6, 11, '#3d9941');
        } else {
          // 階段 3：成熟搖曳＋閃亮標記
          readyCnt++;
          const colMain = (prog.crop && prog.crop.color) || '#ffe066';
          px(c, tx + 6 + sw, ty + 4, 7, 13, '#3c8f38');
          px(c, tx + 15, ty + 2, 7, 15, '#4eb548');
          px(c, tx + 24 - sw, ty + 4, 7, 13, '#3c8f38');
          px(c, tx + 7 + sw, ty + 3, 6, 6, colMain);
          px(c, tx + 16, ty + 1, 6, 6, colMain);
          px(c, tx + 25 - sw, ty + 3, 6, 6, colMain);
          if ((tick % 24) < 14) {
            px(c, tx + 30, ty - 2, 4, 4, '#fff7a8');
          }
        }
      }
    }
  }
  if (!hasFarmSp) {
    c.strokeStyle = '#6b4226'; c.lineWidth = 4;
    c.strokeRect(fx, fy, fw, fh);
    for (let p = fx; p <= fx + fw; p += 26) {
      px(c, p - 2, fy - 4, 5, 10, '#8c5a32');
      px(c, p - 2, fy + fh - 6, 5, 10, '#8c5a32');
    }
  }
  // 動態告示牌
  px(c, fx + 32, fy - 18, 172, 18, 'rgba(30, 20, 12, 0.9)');
  c.strokeStyle = readyCnt > 0 ? '#7ef2c8' : '#e5b24c'; c.lineWidth = 1.2;
  c.strokeRect(fx + 32, fy - 18, 172, 18);
  c.font = 'bold 10.5px sans-serif'; c.textAlign = 'center';
  c.fillStyle = readyCnt > 0 ? '#a8ffd6' : '#ffe9a8';
  c.fillText(`🌾 農田 (${plantedCnt}/15${readyCnt > 0 ? `｜可收 ${readyCnt}!` : ''})`, fx + 118, fy - 5);
}

/** 繪製 3 款新增奇幻動物的可愛像素精靈（無 PNG 時自動啟用） */
function drawExtraFantasyAnimalSprite(c, typeId, x, y, tick, facingLeft) {
  const rx = Math.round(x), ry = Math.round(y);
  const bob = Math.abs(Math.sin(tick * 0.11)) * 1.6;
  c.save();
  c.fillStyle = 'rgba(20, 30, 15, 0.25)';
  c.beginPath(); c.ellipse(rx, ry + 11, 10, 3, 0, 0, Math.PI * 2); c.fill();
  c.translate(rx, Math.round(ry + 11 - bob));
  if (facingLeft) c.scale(-1, 1);

  if (typeId === 'slime_bunny') {
    // 蜜晶史萊姆兔（半透明琥珀果凍長耳兔）
    c.fillStyle = '#d98a1c'; c.fillRect(-7, -11, 14, 10);
    c.fillStyle = '#ffc94d'; c.fillRect(-6, -10, 12, 8);
    c.fillStyle = '#fff3b0'; c.fillRect(-4, -9, 5, 3);
    c.fillStyle = '#ffbe33'; c.fillRect(-5, -17, 3, 7); c.fillRect(2, -17, 3, 7);
    c.fillStyle = '#ffe58a'; c.fillRect(-4, -16, 1, 5); c.fillRect(3, -16, 1, 5);
    c.fillStyle = '#3d2208'; c.fillRect(-3, -6, 2, 2); c.fillRect(2, -6, 2, 2);
  } else if (typeId === 'crystal_pig') {
    // 魔力結晶豬（粉豬背上長出紫水晶）
    c.fillStyle = '#c46a87'; c.fillRect(-9, -11, 18, 10);
    c.fillStyle = '#f29ab6'; c.fillRect(-8, -10, 16, 8);
    c.fillStyle = '#ffccd9'; c.fillRect(6, -8, 5, 5); // 鼻
    c.fillStyle = '#8c3b55'; c.fillRect(8, -7, 1, 2); c.fillRect(10, -7, 1, 2);
    c.fillStyle = '#a35ee8'; c.fillRect(-5, -15, 5, 5); c.fillRect(0, -13, 4, 3);
    c.fillStyle = '#e0b8ff'; c.fillRect(-4, -14, 2, 3);
    c.fillStyle = '#381822'; c.fillRect(3, -8, 2, 2);
    c.fillStyle = '#8c3b55'; c.fillRect(-7, -1, 3, 3); c.fillRect(3, -1, 3, 3);
  } else if (typeId === 'moon_deer') {
    // 月牙靈鹿（淺藍銀身、金月鹿角）
    c.fillStyle = '#4e6fa8'; c.fillRect(-9, -12, 17, 9);
    c.fillStyle = '#8ab6f2'; c.fillRect(-8, -11, 15, 7);
    c.fillStyle = '#dcebff'; c.fillRect(-5, -10, 3, 2); c.fillRect(0, -9, 3, 2);
    c.fillStyle = '#8ab6f2'; c.fillRect(4, -20, 6, 10); // 頸與頭
    c.fillStyle = '#243554'; c.fillRect(7, -17, 2, 2);
    c.fillStyle = '#ffe066'; c.fillRect(5, -26, 2, 6); c.fillRect(8, -25, 2, 5); c.fillRect(6, -27, 4, 2); // 金色月牙角
    c.fillStyle = '#4e6fa8'; c.fillRect(-7, -3, 2, 5); c.fillRect(4, -3, 2, 5);
  }
  c.restore();
}

/** 繪製奇幻牧場（即時顯示玩家實際領養的所有奇幻動物與可採收標記；保留 pasture_bg.png） */
function drawHomesteadPastureArea(c, tick) {
  const px0 = 342, py0 = 216, pw = 236, ph = 114;
  const pastSp = getHomeSprite('pasture_bg.png');
  const hasPastSp = pastSp && pastSp.ready && pastSp.img.naturalWidth > 0 && pastSp.img.naturalHeight > 0;
  if (hasPastSp) {
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(pastSp.img, px0 - 2, py0 - 2, pw + 4, ph + 4);
    c.restore();
    const wx = Math.sin(tick * 0.08) * 3;
    px(c, px0 + 168 + wx, py0 + 76, 12, 2, 'rgba(255,255,255,0.65)');
  } else {
    px(c, px0, py0, pw, ph, '#5f9e48');
    for (let i = 0; i < 18; i++) {
      px(c, px0 + 14 + (i * 41) % (pw - 24), py0 + 16 + (i * 29) % (ph - 26), 4, 3, '#7cc75a');
    }
    c.fillStyle = '#3c8db8';
    c.beginPath(); c.ellipse(px0 + 178, py0 + 78, 34, 20, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5ebae3';
    c.beginPath(); c.ellipse(px0 + 178, py0 + 76, 26, 13, 0, 0, Math.PI * 2); c.fill();
    const wx = Math.sin(tick * 0.08) * 3;
    px(c, px0 + 168 + wx, py0 + 72, 12, 2, 'rgba(255,255,255,0.65)');
    px(c, px0 + 22, py0 + 78, 42, 14, '#5e391e');
    px(c, px0 + 25, py0 + 81, 36, 8, '#f0c659');
  }

  // 繪製玩家領養的每一隻奇幻動物
  const hs = ensureHomesteadState();
  const animals = (hs && Array.isArray(hs.animals)) ? hs.animals : [];
  let readyCnt = 0;
  animals.forEach((an, idx) => {
    const spMeta = ANIMAL_BY_ID[an.typeId];
    if (!spMeta) return;
    const prog = getAnimalProgress(an);
    if (prog.ready) readyCnt++;
    const baseCol = idx % 3;
    const baseRow = Math.floor(idx / 3);
    const speed = 0.018 + (idx % 3) * 0.004;
    const ax = px0 + 48 + baseCol * 52 + Math.sin(tick * speed + idx * 1.9) * 14;
    const ay = py0 + 38 + baseRow * 36 + Math.cos(tick * speed * 0.8 + idx * 1.3) * 7;
    const vx = Math.cos(tick * speed + idx * 1.9);

    const extSp = getHomeSprite(spMeta.spriteFile);
    if (extSp && extSp.ready && extSp.img.naturalWidth > 0) {
      const bob = Math.abs(Math.sin(tick * 0.12 + idx)) * 1.5;
      const isSheep = (an.typeId === 'cloud_sheep');
      const sizeMap = {
        light_chicken: { w: 16, h: 17, srx: 7.5 },
        cloud_sheep:   { w: 26, h: 22, srx: 11.5 },
        slime_bunny:   { w: 18, h: 20, srx: 8.5 },
        crystal_pig:   { w: 22, h: 19, srx: 10 },
        moon_deer:     { w: 21, h: 26, srx: 9 }
      };
      const sz = sizeMap[an.typeId] || { w: 20, h: 20, srx: 9 };
      c.save();
      c.imageSmoothingEnabled = false;
      c.fillStyle = 'rgba(20, 30, 15, 0.25)';
      c.beginPath(); c.ellipse(ax, ay + 11, sz.srx, 2.8, 0, 0, Math.PI * 2); c.fill();
      c.translate(Math.round(ax), Math.round(ay + 11 - bob));
      if (isSheep ? (vx > 0) : (vx < 0)) c.scale(-1, 1);
      c.drawImage(extSp.img, -sz.w / 2, -sz.h, sz.w, sz.h);
      c.restore();
    } else {
      drawExtraFantasyAnimalSprite(c, an.typeId, ax, ay, tick + idx * 9, vx < 0);
    }
    if (prog.ready) {
      const bobY = Math.round(Math.sin(tick * 0.16 + idx) * 2);
      const badgeTop = (an.typeId === 'moon_deer') ? (ay - 28 + bobY) : (ay - 22 + bobY);
      px(c, ax - 5, badgeTop, 10, 9, '#ffe066');
      c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#3d2208';
      c.fillText('!', ax, badgeTop + 8);
    } else if (an.petted) {
      const heartY = (an.typeId === 'moon_deer') ? (ay - 20) : (ay - 14);
      c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff7b9c';
      c.fillText('♥', ax, heartY);
    }
  });

  if (!hasPastSp) {
    c.strokeStyle = '#7a4f2c'; c.lineWidth = 4;
    c.strokeRect(px0, py0, pw, ph);
    for (let p = px0; p <= px0 + pw; p += 26) {
      px(c, p - 2, py0 - 4, 5, 10, '#9c683d');
      px(c, p - 2, py0 + ph - 6, 5, 10, '#9c683d');
    }
  }
  // 牧場告示牌改置於圍欄頂緣內側（避免壓在上方石板路上，主角與隨從絕不會踩到字幕）
  px(c, px0 + 28, py0 - 1, 180, 17, 'rgba(30, 20, 12, 0.92)');
  c.strokeStyle = readyCnt > 0 ? '#7ef2c8' : '#e5b24c'; c.lineWidth = 1.2;
  c.strokeRect(px0 + 28, py0 - 1, 180, 17);
  c.font = 'bold 10.5px sans-serif'; c.textAlign = 'center';
  c.fillStyle = readyCnt > 0 ? '#a8ffd6' : '#ffe9a8';
  c.fillText(`🐾 奇幻牧場 (${animals.length}/${PASTURE_MAX_ANIMALS}${readyCnt > 0 ? `｜可採 ${readyCnt}!` : ''})`, px0 + 118, py0 + 11);
}

/** 室內固定床鋪（免費回滿 HP/MP） */
function drawHomeBed(c, x, y) {
  if (USE_HOME_BED_SPRITE) {
    const sp = getHomeSprite('home_bed.png');
    if (sp && sp.ready && sp.img.naturalWidth > 0 && sp.img.naturalHeight > 0) {
      const dw = 76, dh = Math.round(dw * sp.img.naturalHeight / sp.img.naturalWidth);
      c.save(); c.imageSmoothingEnabled = false;
      c.drawImage(sp.img, Math.round(x), Math.round(y + 48 - dh), dw, dh);
      c.restore();
      return;
    }
  }
  px(c, x, y, 76, 48, '#543019');
  px(c, x + 3, y + 3, 70, 42, '#8c542b');
  // 枕頭
  px(c, x + 7, y + 7, 22, 16, '#f7f2e8');
  px(c, x + 9, y + 9, 18, 12, '#e8e0cf');
  // 棉被
  px(c, x + 28, y + 6, 42, 36, '#3876a8');
  px(c, x + 30, y + 8, 38, 32, '#579fd4');
  px(c, x + 28, y + 6, 8, 36, '#dcebf7'); // 被折邊
}

/** 室內固定廚房灶台（第三階段開放料理；優先使用正交去背精靈） */
function drawHomeKitchenStove(c, x, y, tick) {
  const sp = getHomeSprite('home_kitchen_stove.png');
  if (sp && sp.ready && sp.img.naturalWidth > 0 && sp.img.naturalHeight > 0) {
    const dw = 76, dh = Math.round(dw * sp.img.naturalHeight / sp.img.naturalWidth);
    const dx = Math.round(x), dy = Math.round(y + 36 - dh);
    c.save(); c.imageSmoothingEnabled = false;
    c.drawImage(sp.img, dx, dy, dw, dh);
    // 爐口微微暖光呼吸（對準左側火膛位置）
    if ((tick % 20) < 10) {
      c.fillStyle = 'rgba(255, 160, 50, 0.16)';
      c.beginPath(); c.arc(dx + dw * 0.32, dy + dh * 0.60, 11, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return;
  }
  px(c, x, y, 76, 36, '#4f4640');
  px(c, x + 2, y + 2, 72, 26, '#8f8479');
  // 爐口與小鍋子
  px(c, x + 12, y + 6, 22, 16, '#2b2420');
  const fl = (tick % 16 < 8) ? '#ff7b24' : '#ffcf40';
  px(c, x + 17, y + 10, 12, 8, fl);
  // 湯鍋
  px(c, x + 44, y + 5, 22, 18, '#3b4a5e');
  px(c, x + 46, y + 7, 18, 12, '#627999');
  const steamY = (tick * 0.4) % 10;
  px(c, x + 50, y + 2 - steamY, 3, 3, 'rgba(255,255,255,0.6)');
  px(c, x + 58, y - steamY, 3, 3, 'rgba(255,255,255,0.45)');
}

/* ============================================================
   4. 莊園外景 (homestead) & 室內 (home) 狀態、攝影機與互動
   ============================================================ */
const HS_W = 640, HS_H = 360;
const HOME_ROOM_X = 120, HOME_ROOM_Y = 104, HOME_CELL_W = 40, HOME_CELL_H = 34;
const HOME_COLS = 10, HOME_ROWS = 6;
// 固定功能格位（不可被家具覆蓋）：床鋪 (0,0)(1,0)、灶台 (8,0)(9,0)、大門地毯 (4,5)(5,5)
function isHomeCellReserved(gx, gy) {
  if (gy === 0 && (gx === 0 || gx === 1 || gx === 8 || gx === 9)) return true;
  if (gy === HOME_ROWS - 1 && (gx === 4 || gx === 5)) return true;
  return false;
}

let HS = null;
const hsKeys = {};
const hsJoy = { active: false, dx: 0, dy: 0, pointerId: null };

function getHsCamera(cvs, pxX, pxY, zoom = 1.0) {
  const z = Math.max(1.0, zoom || 1.0);
  const full = { visW: HS_W / z, visH: HS_H / z, camX: HS_W / 2, camY: HS_H / 2, offsetX: 0, offsetY: 0, zoom: z };
  if (!HS || !cvs) return full;
  const rect = cvs.getBoundingClientRect();
  if (!rect || rect.width < 1 || rect.height < 1) return full;
  const boxAspect = rect.width / rect.height;
  const canvasAspect = cvs.width / cvs.height;
  const isCover = (getComputedStyle(cvs).objectFit === 'cover');
  let visW = HS_W / z, visH = HS_H / z;
  if (isCover) {
    if (boxAspect < canvasAspect) visW = (HS_W / z) * (boxAspect / canvasAspect);
    else if (boxAspect > canvasAspect) visH = (HS_H / z) * (canvasAspect / boxAspect);
  }
  const halfW = visW / 2, halfH = visH / 2;
  const targetX = Math.max(halfW, Math.min(HS_W - halfW, pxX));
  const targetY = Math.max(halfH, Math.min(HS_H - halfH, pxY));
  if (typeof HS.camX !== 'number') HS.camX = targetX;
  if (typeof HS.camY !== 'number') HS.camY = targetY;
  const camX = Math.max(halfW, Math.min(HS_W - halfW, HS.camX));
  const camY = Math.max(halfH, Math.min(HS_H - halfH, HS.camY));
  return {
    visW, visH, camX, camY, targetX, targetY, zoom: z,
    offsetX: (HS_W / (2 * z)) - camX,
    offsetY: (HS_H / (2 * z)) - camY
  };
}

function enterHomestead(spawnOpts) {
  preloadHomesteadExteriorSprites();
  ensureHomesteadState();
  const sx = (spawnOpts && typeof spawnOpts.x === 'number') ? spawnOpts.x : 582;
  const sy = (spawnOpts && typeof spawnOpts.y === 'number') ? spawnOpts.y : 180;
  const sdir = (spawnOpts && spawnOpts.dir) ? spawnOpts.dir : 'left';
  HS = {
    player: { x: sx, y: sy, dir: sdir, frame: 0, moving: false, running: false },
    camX: sx, camY: sy,
    trail: [],
    target: null,
    nearObj: null,
    editMode: false,
    selectedFurnId: null,
    tick: 0
  };
  for (let i = 0; i < 40; i++) HS.trail.push({ x: sx, y: sy + i * 0.5, dir: sdir });
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  setMode('homestead');
  updateHomesteadHud();
}

function enterHome() {
  preloadHomesteadInteriorSprites();
  ensureHomesteadState();
  const sx = HOME_ROOM_X + 5 * HOME_CELL_W;
  const sy = HOME_ROOM_Y + 5 * HOME_CELL_H + 10;
  HS = {
    player: { x: sx, y: sy, dir: 'up', frame: 0, moving: false, running: false },
    camX: sx, camY: sy,
    trail: [],
    target: null,
    nearObj: null,
    editMode: false,
    selectedFurnId: null,
    selectedFurnDir: 0,
    hoverCell: null,
    tick: 0
  };
  for (let i = 0; i < 40; i++) HS.trail.push({ x: sx, y: sy + i * 0.5, dir: 'up' });
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  setMode('home');
  updateHomesteadHud();
}

function isHomesteadBlocked(x, y) {
  if (x < 18 || x > HS_W - 18 || y < 28 || y > HS_H - 18) return true;
  // 主角小屋牆基碰撞（對齊 homestead_bg.jpg 小屋座標 x=76, y=56）
  if (x > 82 && x < 244 && y > 110 && y < 184) return true;
  // 農田區圍欄碰撞（對齊 fy=38..152）
  if (x > 336 && x < 584 && y > 34 && y < 154) return true;
  // 牧場區圍欄碰撞
  if (x > 336 && x < 584 && y > 212 && y < 334) return true;
  return false;
}

function isHomeBlocked(x, y) {
  const minX = HOME_ROOM_X + 14;
  const maxX = HOME_ROOM_X + HOME_COLS * HOME_CELL_W - 14;
  const minY = HOME_ROOM_Y + 12;
  const maxY = HOME_ROOM_Y + HOME_ROWS * HOME_CELL_H - 8;
  if (x < minX || x > maxX || y < minY || y > maxY) return true;
  const gx = Math.floor((x - HOME_ROOM_X) / HOME_CELL_W);
  const gy = Math.floor((y - HOME_ROOM_Y) / HOME_CELL_H);
  // 灶台實體阻擋
  if (gy === 0 && (gx === 8 || gx === 9)) return true;
  // 已擺放的實體家具阻擋
  const hs = ensureHomesteadState();
  if (hs && !HS.editMode) {
    for (const p of hs.placedFurniture) {
      const meta = FURNITURE_BY_ID[p.id];
      if (!meta || meta.layer === 'floor') continue;
      if (doesFurnOccupyCell(p, gx, gy)) return true;
    }
  }
  return false;
}

function updateHomesteadActor(isInterior) {
  if (!HS) return;
  HS.tick++;
  const modalOpen = $('modalBackdrop') && $('modalBackdrop').classList.contains('open');
  if (modalOpen) { HS.player.moving = false; return; }

  let vx = 0, vy = 0;
  if (hsKeys['KeyW'] || hsKeys['ArrowUp'])    vy -= 1;
  if (hsKeys['KeyS'] || hsKeys['ArrowDown'])  vy += 1;
  if (hsKeys['KeyA'] || hsKeys['ArrowLeft'])  vx -= 1;
  if (hsKeys['KeyD'] || hsKeys['ArrowRight']) vx += 1;

  if (hsJoy.active && (Math.abs(hsJoy.dx) > 0.1 || Math.abs(hsJoy.dy) > 0.1)) {
    vx = hsJoy.dx; vy = hsJoy.dy; HS.target = null;
  } else if (vx !== 0 || vy !== 0) {
    HS.target = null;
  } else if (HS.target && !HS.editMode) {
    const dx = HS.target.x - HS.player.x;
    const dy = HS.target.y - HS.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) HS.target = null;
    else { vx = dx / d; vy = dy / d; }
  }

  const blockedFn = isInterior ? isHomeBlocked : isHomesteadBlocked;
  const mag = Math.hypot(vx, vy);
  if (mag > 0.05 && !HS.editMode) {
    const isRunningNow = hsJoy.active ? !!hsJoy.sprinting : !!HS.player.running;
    const dtScale = (typeof window !== 'undefined' && window.FRAME_DT_SCALE) ? window.FRAME_DT_SCALE : 1;
    const speed = (isRunningNow ? 3.2 : 2.0) * dtScale;
    const stepX = (vx / mag) * speed;
    const stepY = (vy / mag) * speed;
    HS.player.dir = Math.abs(stepX) > Math.abs(stepY) ? (stepX < 0 ? 'left' : 'right') : (stepY < 0 ? 'up' : 'down');
    let moved = false;
    if (!blockedFn(HS.player.x + stepX, HS.player.y)) { HS.player.x += stepX; moved = true; }
    if (!blockedFn(HS.player.x, HS.player.y + stepY)) { HS.player.y += stepY; moved = true; }
    if (!moved) HS.target = null;
    HS.player.moving = moved;
    if (moved && HS.tick % (isRunningNow ? 6 : 8) === 0) HS.player.frame = (HS.player.frame + 1) % 4;
    if (moved) {
      HS.trail.unshift({ x: HS.player.x, y: HS.player.y, dir: HS.player.dir });
      if (HS.trail.length > 50) HS.trail.pop();
    }
  } else {
    HS.player.moving = false; HS.player.frame = 0;
  }

  // 偵測附近互動物件
  if (!isInterior) {
    if (Math.hypot(HS.player.x - 164, HS.player.y - 194) < 42) HS.nearObj = 'door';
    else if (HS.player.x > 322 && HS.player.x < 596 && HS.player.y > 144 && HS.player.y < 186) HS.nearObj = 'farm';
    else if (HS.player.x > 322 && HS.player.x < 596 && HS.player.y >= 186 && HS.player.y < 236) HS.nearObj = 'pasture';
    else if (Math.hypot(HS.player.x - 614, HS.player.y - 180) < 40) HS.nearObj = 'toTown';
    else HS.nearObj = null;
  } else {
    if (HS.editMode) HS.nearObj = null;
    else if (HS.player.x < HOME_ROOM_X + 92 && HS.player.y < HOME_ROOM_Y + 62) HS.nearObj = 'bed';
    else if (HS.player.x > HOME_ROOM_X + 308 && HS.player.y < HOME_ROOM_Y + 62) HS.nearObj = 'kitchen';
    else if (Math.abs(HS.player.x - (HOME_ROOM_X + 5 * HOME_CELL_W)) < 48 && HS.player.y > HOME_ROOM_Y + 5 * HOME_CELL_H - 6) HS.nearObj = 'exitHome';
    else HS.nearObj = null;
  }

  const btnInt = $('btnHsInteract');
  if (btnInt) {
    const fReady = !isInterior ? getFarmReadyCount() : 0;
    const pReady = !isInterior ? getPastureReadyCount() : 0;
    const labelMap = {
      door: '🏠 進入家中 (E)',
      farm: fReady > 0 ? `🌾 收成農田 ${fReady}格 (E)` : '🌾 管理農田 (E)',
      pasture: pReady > 0 ? `🐾 採收牧場 ${pReady}隻 (E)` : '🐾 管理牧場 (E)',
      toTown: '▶ 返回城鎮 (E)',
      bed: '🛏️ 床上休息回滿 (E)',
      kitchen: '🍳 烹飪料理 (E)',
      exitHome: '🚪 走出家門 (E)'
    };
    if (HS.nearObj && labelMap[HS.nearObj]) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = labelMap[HS.nearObj];
    } else {
      btnInt.style.display = 'none';
    }
  }
}

function drawHomesteadGroundAndRoads(c) {
  // 1. 層次草地底色與自然像素草叢／野花點綴
  px(c, 0, 0, HS_W, HS_H, '#5f9446');
  // 柔和深淺草坪帶（營造日照起伏感）
  for (let gy = 0; gy < HS_H; gy += 36) {
    if ((gy / 36) % 2 === 0) px(c, 0, gy, HS_W, 18, 'rgba(130, 190, 92, 0.14)');
  }
  for (let gx = 10; gx < HS_W; gx += 28) {
    for (let gy = 8; gy < HS_H; gy += 24) {
      const h = ((gx * 73 + gy * 139) >>> 0) % 17;
      const ox = (h * 5) % 14;
      const oy = (h * 9) % 12;
      if (h < 5) {
        px(c, gx + ox, gy + oy, 3, 2, '#73ad55');
        px(c, gx + ox + 2, gy + oy + 1, 2, 2, '#84bf63');
      } else if (h < 9) {
        px(c, gx + ox, gy + oy, 4, 2, '#4d7e36');
        px(c, gx + ox + 1, gy + oy - 1, 2, 1, '#68a34c');
      } else if (h === 12) {
        // 小白花
        px(c, gx + ox, gy + oy, 2, 2, '#fffbe6');
        px(c, gx + ox + 1, gy + oy + 1, 1, 1, '#ffd95e');
      } else if (h === 15) {
        // 小黃花／藍花
        px(c, gx + ox, gy + oy, 2, 2, ((gx + gy) % 2 === 0) ? '#ffe066' : '#a8d8ff');
      }
    }
  }

  // 輔助：繪製單塊立體石板磚（深縫邊框＋本體＋左上亮邊＋右下暗面＋風化裂紋）
  const drawFlagstone = (x, y, w, h, seed) => {
    const shade = seed % 3;
    const base = shade === 0 ? '#d8c7a8' : shade === 1 ? '#cdb998' : '#e0d2b6';
    const hi   = shade === 0 ? '#eee2c9' : shade === 1 ? '#e3d3b6' : '#f2e8d4';
    const sh   = '#9c8664';
    // 磚縫底影
    px(c, x - 1, y - 1, w + 2, h + 2, '#7a6445');
    // 磚體
    px(c, x, y, w, h, base);
    // 左上受光切邊
    px(c, x, y, w - 1, 2, hi);
    px(c, x, y, 2, h - 1, hi);
    // 右下背光面
    px(c, x + 1, y + h - 2, w - 1, 2, sh);
    px(c, x + w - 2, y + 1, 2, h - 1, sh);
    // 偶發小裂紋／斑點
    if (seed % 5 === 0 && w >= 12) {
      px(c, x + Math.floor(w * 0.45), y + 2, 1, Math.min(4, h - 4), '#947e5d');
    }
    if (seed % 7 === 0) {
      px(c, x + 2, y + h - 3, 2, 2, '#5a8f43'); // 磚角小青苔
    }
  };

  // 2. 主幹道土路基底（連接家門、農田、牧場與東側城鎮出口）
  const rx0 = 128, ry0 = 180, rw = 512, rh = 34;
  // 草皮壓邊陰影
  px(c, rx0 - 2, ry0 - 3, rw + 2, 3, '#487633');
  px(c, rx0 - 2, ry0 + rh, rw + 2, 3, '#487633');
  px(c, rx0 - 3, ry0 - 1, 3, rh + 2, '#487633');
  // 暖褐土路邊緣與夯實土底
  px(c, rx0, ry0, rw, rh, '#8c704c');
  px(c, rx0 + 1, ry0 + 2, rw - 1, rh - 4, '#b89a6f');
  px(c, rx0 + 1, ry0 + 6, rw - 1, rh - 12, '#c5a97f');

  // 房屋門前小石板廣場（銜接小屋大門與主路）
  px(c, 134, 204, 68, 22, '#487633');
  px(c, 136, 202, 64, 22, '#8c704c');
  px(c, 138, 204, 60, 18, '#b89a6f');

  // 農田與牧場入口小岔路（南北兩側自然延伸）
  px(c, 440, 174, 42, 10, '#8c704c');
  px(c, 442, 176, 38, 8, '#b89a6f');
  px(c, 440, 210, 42, 10, '#8c704c');
  px(c, 442, 210, 38, 8, '#b89a6f');

  // 3. 路面不規則交錯邊石（軟化直邊）
  for (let ex = rx0 + 4; ex < HS_W - 6; ex += 14) {
    const jTop = ((ex * 19) % 5) === 0 ? 1 : 0;
    const jBot = ((ex * 31) % 5) === 0 ? 1 : 0;
    px(c, ex, ry0 - 1 - jTop, 8, 3, '#a69170');
    px(c, ex + 1, ry0 - 1 - jTop, 5, 1, '#d6c6aa');
    px(c, ex + 4, ry0 + rh - 2 + jBot, 8, 3, '#9a8463');
    px(c, ex + 5, ry0 + rh - 2 + jBot, 5, 1, '#cbb99a');
  }

  // 4. 兩排錯縫精細石板鋪面
  let sIdx = 1;
  for (let sx = 136; sx < 596; ) {
    const w1 = 15 + ((sIdx * 7) % 9);
    const yOff1 = (sIdx % 3) - 1;
    drawFlagstone(sx, ry0 + 5 + yOff1, w1, 10, sIdx * 3);
    sx += w1 + 4;
    sIdx++;
  }
  sIdx = 11;
  for (let sx = 144; sx < 596; ) {
    const w2 = 14 + ((sIdx * 11) % 10);
    const yOff2 = (sIdx % 3) - 1;
    drawFlagstone(sx, ry0 + 19 + yOff2, w2, 10, sIdx * 5);
    sx += w2 + 4;
    sIdx++;
  }
  // 門前廣場石板
  drawFlagstone(142, 206, 16, 11, 41);
  drawFlagstone(162, 206, 18, 11, 43);
  drawFlagstone(184, 206, 12, 11, 47);
  // 農田／牧場岔路踏石
  drawFlagstone(444, 176, 14, 7, 53);
  drawFlagstone(462, 176, 14, 7, 59);
  drawFlagstone(444, 211, 14, 7, 61);
  drawFlagstone(462, 211, 14, 7, 67);

  // 5. 碎石粒與草地轉角野花
  for (let px0 = 132; px0 < 598; px0 += 17) {
    const seed = ((px0 * 29) % 11);
    px(c, px0, ry0 + 3 + (seed % 4), 2, 2, '#e3d5bc');
    px(c, px0 + 6, ry0 + 28 - (seed % 5), 2, 2, '#8a7250');
    if (seed === 3) px(c, px0 + 3, ry0 + 16, 2, 1, '#f2e6cf');
  }
  // 路旁小叢草與點綴野花（不擋路線）
  [[214, 219], [268, 174], [312, 220], [520, 175], [526, 219], [238, 174]].forEach(([fx, fy], i) => {
    px(c, fx, fy, 4, 2, '#426e2d');
    px(c, fx + 1, fy - 1, 2, 2, '#78b856');
    px(c, fx + 2, fy - 2, 2, 2, i % 2 === 0 ? '#ffe066' : '#ffb3c6');
  });

  // 6. 往東返回城鎮地標（木框路牌石門檻）
  px(c, 596, 179, 42, 36, '#487633');
  px(c, 598, 181, 38, 32, '#8a6226');
  px(c, 600, 183, 34, 28, '#cf9c42');
  px(c, 600, 183, 34, 3, '#f0cc75');
  px(c, 600, 208, 34, 3, '#a67428');
  c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#24160b';
  c.fillText('▶', 617, 195);
  c.fillText('城鎮', 617, 206);
}

function renderHomestead() {
  if (!HS || typeof ctx === 'undefined') return;
  updateHomesteadActor(false);
  const cvs = ctx.canvas;
  const cam = getHsCamera(cvs, HS.player.x, HS.player.y);
  if (typeof cam.targetX === 'number') {
    HS.camX += (cam.targetX - HS.camX) * 0.18;
    HS.camY += (cam.targetY - HS.camY) * 0.18;
  }
  const rc = getHsCamera(cvs, HS.player.x, HS.player.y);

  ctx.save();
  ctx.scale(cvs.width / HS_W, cvs.height / HS_H);
  ctx.translate(rc.offsetX, rc.offsetY);
  ctx.imageSmoothingEnabled = false;

  // 優先使用新版蒸氣龐克莊園背景圖 homestead_bg.jpg（載入前自動退回手繪石板地）
  const bgSp = getHomeSprite('homestead_bg.jpg');
  const hasBgImg = !!(bgSp && bgSp.ready && bgSp.img.naturalWidth > 0);
  if (hasBgImg) {
    ctx.drawImage(bgSp.img, 0, 0, HS_W, HS_H);
    // 東側返回城鎮地標（置中於新石磚道路 y=149..211）
    px(ctx, 596, 162, 42, 36, '#487633');
    px(ctx, 598, 164, 38, 32, '#8a6226');
    px(ctx, 600, 166, 34, 28, '#cf9c42');
    px(ctx, 600, 166, 34, 3, '#f0cc75');
    px(ctx, 600, 191, 34, 3, '#a67428');
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#24160b';
    ctx.fillText('▶', 617, 178);
    ctx.fillText('城鎮', 617, 189);
  } else {
    drawHomesteadGroundAndRoads(ctx);
  }

  // 農田與牧場區域
  drawHomesteadFarmArea(ctx, HS.tick);
  drawHomesteadPastureArea(ctx, HS.tick);

  // Y 排序圖層：房屋、（備援背景時的大樹）、隨從、主角
  const drawList = [];
  drawList.push({ y: 184, fn: () => drawHomesteadHouseExterior(ctx, 76, 56, HS.tick) });
  if (!hasBgImg) {
    const trees = [
      { x: 32,  y: 54,  s: 1.22, b: 'forest' },
      { x: 84,  y: 48,  s: 1.18, b: 'plain'  },
      { x: 250, y: 50,  s: 1.20, b: 'plain'  },
      { x: 300, y: 58,  s: 1.28, b: 'forest' },
      { x: 608, y: 60,  s: 1.28, b: 'plain'  },
      { x: 32,  y: 274, s: 1.32, b: 'plain'  },
      { x: 76,  y: 324, s: 1.36, b: 'forest' },
      { x: 174, y: 334, s: 1.26, b: 'plain'  },
      { x: 274, y: 326, s: 1.34, b: 'forest' },
      { x: 608, y: 318, s: 1.32, b: 'forest' }
    ];
    trees.forEach(({ x: tx, y: ty, s, b }) => {
      drawList.push({
        y: ty + 6,
        fn: () => {
          if (typeof drawDetailedTreeOrProp === 'function') {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(s, s);
            drawDetailedTreeOrProp(ctx, 0, 0, b);
            ctx.restore();
          } else {
            cFillEllipse(ctx, tx, ty + 4, 22 * s, 8 * s, 'rgba(18,30,14,0.34)');
            px(ctx, tx - 6, ty - 12, 12, 18, '#5c3c24');
            px(ctx, tx - 22, ty - 38, 44, 30, '#276131');
            px(ctx, tx - 17, ty - 45, 34, 24, '#3a8742');
            px(ctx, tx - 10, ty - 42, 16, 10, '#62bd5b');
          }
        }
      });
    });
  }

  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = HS.trail[Math.min(HS.trail.length - 1, (idx + 1) * 14)] || HS.player;
    drawList.push({
      y: pt.y,
      fn: () => { if (typeof drawCompanionSprite === 'function') drawCompanionSprite(ctx, pt.x - 14, pt.y - 22, 0.9, cid, HS.tick + idx * 8, pt.dir); }
    });
  });
  drawList.push({
    y: HS.player.y,
    fn: () => {
      if (typeof drawHeroSprite === 'function') drawHeroSprite(ctx, HS.player.x - 15, HS.player.y - 28, 1, G.gender, G.classId, HS.player.frame, null, null, HS.player.dir, false);
      else px(ctx, HS.player.x - 8, HS.player.y - 16, 16, 16, '#ffe066');
    }
  });
  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(item => item.fn());

  // 置頂小屋招牌
  px(ctx, 116, 20, 96, 18, 'rgba(30, 20, 12, 0.9)');
  ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 1.2;
  ctx.strokeRect(116, 20, 96, 18);
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4cc';
  ctx.fillText('🏠 主角的小屋', 164, 33);

  if (HS.target) {
    ctx.strokeStyle = 'rgba(255,224,102,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(HS.target.x, HS.target.y, 6 + Math.sin(HS.tick * 0.25) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function cFillEllipse(c, cx, cy, rx, ry, col) {
  c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
}

function renderHome() {
  if (!HS || typeof ctx === 'undefined') return;
  updateHomesteadActor(true);
  const hs = ensureHomesteadState();
  const cvs = ctx.canvas;
  const homeZoom = HS.editMode ? 1.0 : HOME_WALK_ZOOM;
  const focusX = HS.editMode ? HS_W / 2 : HS.player.x;
  const focusY = HS.editMode ? HS_H / 2 : HS.player.y;
  const cam = getHsCamera(cvs, focusX, focusY, homeZoom);
  if (typeof cam.targetX === 'number') {
    HS.camX += (cam.targetX - HS.camX) * 0.18;
    HS.camY += (cam.targetY - HS.camY) * 0.18;
  }
  const rc = getHsCamera(cvs, focusX, focusY, homeZoom);

  const floorT = HOME_FLOOR_THEMES.find(t => t.id === hs.floorTheme) || HOME_FLOOR_THEMES[0];
  const wallT  = HOME_WALL_THEMES.find(t => t.id === hs.wallTheme) || HOME_WALL_THEMES[0];

  ctx.save();
  ctx.scale((cvs.width / HS_W) * rc.zoom, (cvs.height / HS_H) * rc.zoom);
  ctx.translate(rc.offsetX, rc.offsetY);
  ctx.imageSmoothingEnabled = false;

  // 溫馨深木背景框
  px(ctx, 0, 0, HS_W, HS_H, '#1b120e');

  // 房屋外牆框
  px(ctx, HOME_ROOM_X - 10, 42, HOME_COLS * HOME_CELL_W + 20, HOME_ROWS * HOME_CELL_H + 74, wallT.beam);
  // 室內牆壁
  px(ctx, HOME_ROOM_X, 50, HOME_COLS * HOME_CELL_W, 34, wallT.top);
  px(ctx, HOME_ROOM_X, 84, HOME_COLS * HOME_CELL_W, 20, wallT.bot);
  px(ctx, HOME_ROOM_X, 102, HOME_COLS * HOME_CELL_W, 3, wallT.beam);
  // 兩扇陽光窗戶
  [HOME_ROOM_X + 120, HOME_ROOM_X + 240].forEach(wx => {
    px(ctx, wx, 58, 40, 28, wallT.beam);
    px(ctx, wx + 3, 61, 34, 22, '#99daf2');
    px(ctx, wx + 19, 61, 2, 22, wallT.beam);
    px(ctx, wx + 3, 71, 34, 2, wallT.beam);
    px(ctx, wx + 6, 63, 8, 6, '#e3f7ff');
  });

  // 10×6 地板磁磚
  for (let gy = 0; gy < HOME_ROWS; gy++) {
    for (let gx = 0; gx < HOME_COLS; gx++) {
      const tx = HOME_ROOM_X + gx * HOME_CELL_W;
      const ty = HOME_ROOM_Y + gy * HOME_CELL_H;
      px(ctx, tx, ty, HOME_CELL_W, HOME_CELL_H, (gx + gy) % 2 === 0 ? floorT.base : floorT.alt);
      ctx.strokeStyle = floorT.seam; ctx.lineWidth = 0.8;
      ctx.strokeRect(tx, ty, HOME_CELL_W, HOME_CELL_H);
    }
  }

  // 出口門墊
  px(ctx, HOME_ROOM_X + 4 * HOME_CELL_W + 10, HOME_ROOM_Y + 5 * HOME_CELL_H + 14, 60, 16, '#8c5228');
  px(ctx, HOME_ROOM_X + 4 * HOME_CELL_W + 13, HOME_ROOM_Y + 5 * HOME_CELL_H + 16, 54, 12, '#c98e4b');
  ctx.font = 'bold 9.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#24160b';
  ctx.fillText('▼ 外出', HOME_ROOM_X + 5 * HOME_CELL_W, HOME_ROOM_Y + 5 * HOME_CELL_H + 26);

  // 固定功能區：床鋪 & 廚房灶台
  drawHomeBed(ctx, HOME_ROOM_X + 2, HOME_ROOM_Y - 12);
  drawHomeKitchenStove(ctx, HOME_ROOM_X + 8 * HOME_CELL_W + 2, HOME_ROOM_Y - 4, HS.tick);

  // 地毯層（先繪製，角色可以走在上面）
  hs.placedFurniture.forEach(p => {
    const meta = FURNITURE_BY_ID[p.id];
    if (!meta || meta.layer !== 'floor') return;
    const fp = getFurnitureFootprint(p.id, p.dir || 0);
    drawFurnitureSprite(ctx, p.id, HOME_ROOM_X + p.gx * HOME_CELL_W, HOME_ROOM_Y + p.gy * HOME_CELL_H, fp.cw * HOME_CELL_W, fp.ch * HOME_CELL_H, HS.tick, p.dir || 0);
  });

  // 佈置模式網格高亮
  if (HS.editMode) {
    for (let gy = 0; gy < HOME_ROWS; gy++) {
      for (let gx = 0; gx < HOME_COLS; gx++) {
        const tx = HOME_ROOM_X + gx * HOME_CELL_W;
        const ty = HOME_ROOM_Y + gy * HOME_CELL_H;
        const reserved = isHomeCellReserved(gx, gy);
        ctx.strokeStyle = reserved ? 'rgba(255,95,95,0.65)' : 'rgba(255,230,130,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + 1, ty + 1, HOME_CELL_W - 2, HOME_CELL_H - 2);
      }
    }
    if (HS.hoverCell && HS.selectedFurnId) {
      const hDir = HS.selectedFurnDir || 0;
      const fp = getFurnitureFootprint(HS.selectedFurnId, hDir);
      const chk = canPlaceFurnitureAt(hs, HS.selectedFurnId, HS.hoverCell.gx, HS.hoverCell.gy, hDir);
      const tx = HOME_ROOM_X + HS.hoverCell.gx * HOME_CELL_W;
      const ty = HOME_ROOM_Y + HS.hoverCell.gy * HOME_CELL_H;
      const pw = fp.cw * HOME_CELL_W, ph = fp.ch * HOME_CELL_H;
      ctx.save();
      ctx.fillStyle = chk.ok ? 'rgba(104, 242, 184, 0.22)' : 'rgba(255, 90, 90, 0.28)';
      ctx.fillRect(tx + 1, ty + 1, pw - 2, ph - 2);
      ctx.strokeStyle = chk.ok ? '#68f2b8' : '#ff6b6b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx + 1, ty + 1, pw - 2, ph - 2);
      ctx.globalAlpha = chk.ok ? 0.72 : 0.42;
      drawFurnitureSprite(ctx, HS.selectedFurnId, tx, ty, pw, ph, HS.tick, hDir);
      ctx.restore();
    }
  }

  // Y 排序實體家具、隨從、主角
  const drawList = [];
  hs.placedFurniture.forEach(p => {
    const meta = FURNITURE_BY_ID[p.id];
    if (!meta || meta.layer === 'floor') return;
    const fp = getFurnitureFootprint(p.id, p.dir || 0);
    const tx = HOME_ROOM_X + p.gx * HOME_CELL_W;
    const ty = HOME_ROOM_Y + p.gy * HOME_CELL_H;
    const pw = fp.cw * HOME_CELL_W, ph = fp.ch * HOME_CELL_H;
    drawList.push({ y: ty + ph - 4, fn: () => drawFurnitureSprite(ctx, p.id, tx, ty, pw, ph, HS.tick, p.dir || 0) });
  });
  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = HS.trail[Math.min(HS.trail.length - 1, (idx + 1) * 14)] || HS.player;
    drawList.push({
      y: pt.y,
      fn: () => { if (typeof drawCompanionSprite === 'function') drawCompanionSprite(ctx, pt.x - 14, pt.y - 22, 0.9, cid, HS.tick + idx * 8, pt.dir); }
    });
  });
  drawList.push({
    y: HS.player.y,
    fn: () => {
      if (typeof drawHeroSprite === 'function') drawHeroSprite(ctx, HS.player.x - 15, HS.player.y - 28, 1, G.gender, G.classId, HS.player.frame, null, null, HS.player.dir, false);
    }
  });
  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(item => item.fn());

  // 佈置模式提示
  if (HS.editMode) {
    const dirLbl = HOME_DIR_LABELS[((HS.selectedFurnDir || 0) % 4 + 4) % 4];
    px(ctx, HOME_ROOM_X + 35, 22, 330, 20, 'rgba(38,24,12,0.92)');
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 1.2;
    ctx.strokeRect(HOME_ROOM_X + 35, 22, 330, 20);
    ctx.font = 'bold 10.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff5cc';
    ctx.fillText(HS.selectedFurnId ? `點擊空格放置(${dirLbl})／點同家具原地旋轉／按 R 轉向` : '收回模式：點已放家具收回倉庫，或選下方家具擺放', HOME_ROOM_X + 200, 36);
  }
  ctx.restore();
}

function updateHomesteadHud() {
  const titleEl = $('hsTitleBadge');
  if (titleEl) titleEl.textContent = (MODE === 'home') ? '🏠 主角的小屋' : '🌾 艾瑟利亞莊園';
  const btnEdit = $('btnHomeEdit');
  if (btnEdit) {
    btnEdit.style.display = (MODE === 'home') ? 'inline-flex' : 'none';
    btnEdit.textContent = (HS && HS.editMode) ? '✅ 完成佈置' : '🛋️ 佈置家園';
    btnEdit.style.background = (HS && HS.editMode) ? '#2a6e54' : '#5c4318';
  }
  const btnFarm = $('btnHsFarm');
  if (btnFarm) {
    btnFarm.style.display = (MODE === 'homestead') ? 'inline-flex' : 'none';
    const r = getFarmReadyCount();
    btnFarm.textContent = r > 0 ? `🌾 農田 (${r})` : '🌾 農田';
  }
  const btnPast = $('btnHsPasture');
  if (btnPast) {
    btnPast.style.display = (MODE === 'homestead') ? 'inline-flex' : 'none';
    const r = getPastureReadyCount();
    btnPast.textContent = r > 0 ? `🐾 牧場 (${r})` : '🐾 牧場';
  }
  const btnCodex = $('btnHomeCodex');
  if (btnCodex) btnCodex.style.display = 'inline-flex';
  const btnRun = $('btnHsRun');
  if (btnRun && HS) {
    btnRun.classList.toggle('running', HS.player.running);
    btnRun.textContent = HS.player.running ? '🏃 奔跑中' : '🚶 走路';
  }
  const joyZone = $('hsJoystickZone');
  if (joyZone) joyZone.style.display = (MODE === 'home' && HS && HS.editMode) ? 'none' : 'flex';
  renderHomeEditTray();
}

function renderHomeEditTray() {
  const tray = $('homeEditTray');
  if (!tray) return;
  if (MODE !== 'home' || !HS || !HS.editMode) {
    tray.style.display = 'none';
    tray.innerHTML = '';
    return;
  }
  const hs = ensureHomesteadState();
  const owned = FURNITURE_CATALOG.filter(f => (hs.furnitureCounts[f.id] || 0) > 0);
  tray.style.display = 'flex';
  const floorBtns = HOME_FLOOR_THEMES.filter(t => !t.cost || hs.unlockedThemes.includes(t.id))
    .map(t => `<button type="button" class="dg-btn" style="padding:3px 7px;font-size:11px;${hs.floorTheme === t.id ? 'border-color:#ffe066;background:#5c4318;' : ''}" onclick="setHomeTheme('floor','${t.id}')">地:${t.name}</button>`).join('');
  const wallBtns = HOME_WALL_THEMES.filter(t => !t.cost || hs.unlockedThemes.includes(t.id))
    .map(t => `<button type="button" class="dg-btn" style="padding:3px 7px;font-size:11px;${hs.wallTheme === t.id ? 'border-color:#ffe066;background:#5c4318;' : ''}" onclick="setHomeTheme('wall','${t.id}')">牆:${t.name}</button>`).join('');

  const curDirIdx = ((HS.selectedFurnDir || 0) % 4 + 4) % 4;
  tray.innerHTML = `
    <div style="display:flex;gap:4px;overflow-x:auto;padding-bottom:4px;align-items:center;width:100%;">
      <button type="button" class="dg-btn" style="flex-shrink:0;padding:4px 8px;font-size:11px;${!HS.selectedFurnId ? 'border-color:#ff8f8f;background:#6b2626;' : ''}" onclick="selectHomeFurniture(null)">✋ 收回模式</button>
      <button type="button" class="dg-btn" style="flex-shrink:0;padding:4px 8px;font-size:11px;border-color:#7ef2c8;background:#1e4d40;color:#e6fff7;" onclick="rotateHomeFurnitureDir()" title="快捷鍵 R 旋轉家具朝向">🔄 旋轉(R)：${HOME_DIR_LABELS[curDirIdx]}</button>
      ${owned.map(f => {
        const left = getUnplacedCount(f.id);
        const sel = HS.selectedFurnId === f.id;
        return `<button type="button" class="dg-btn" style="flex-shrink:0;display:inline-flex;align-items:center;gap:4px;padding:3px 7px;font-size:11px;${sel ? 'border-color:#ffe066;background:#6e4e18;' : ''} ${left <= 0 && !sel ? 'opacity:0.55;' : ''}" onclick="selectHomeFurniture('${f.id}')">
          <img src="${getFurnitureIconSrc(f.id)}" width="22" height="19" style="image-rendering:pixelated;object-fit:contain;" alt="" onerror="this.onerror=null;this.src=getFurnitureIconDataUrl('${f.id}');">
          <span>${f.name} (${left})</span>
        </button>`;
      }).join('')}
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;width:100%;">${floorBtns}${wallBtns}</div>
  `;
}

function toggleHomeEditMode() {
  if (!HS || MODE !== 'home') return;
  HS.editMode = !HS.editMode;
  if (!HS.editMode) HS.selectedFurnId = null;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  updateHomesteadHud();
}

function selectHomeFurniture(id) {
  if (!HS) return;
  HS.selectedFurnId = id;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  renderHomeEditTray();
}

function rotateHomeFurnitureDir() {
  if (!HS) return;
  HS.selectedFurnDir = ((HS.selectedFurnDir || 0) + 1) % 4;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  renderHomeEditTray();
}

function setHomeTheme(kind, id) {
  const hs = ensureHomesteadState();
  if (!hs) return;
  if (kind === 'floor') hs.floorTheme = id;
  else hs.wallTheme = id;
  if (typeof persist === 'function') persist();
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  renderHomeEditTray();
}

function triggerHomesteadInteract() {
  if (!HS || !HS.nearObj) return;
  if (HS.nearObj === 'door') enterHome();
  else if (HS.nearObj === 'farm') openFarmModal();
  else if (HS.nearObj === 'pasture') openPastureModal();
  else if (HS.nearObj === 'toTown') {
    if (typeof enterTown === 'function') enterTown({ x: 38, y: 178, dir: 'right' });
  } else if (HS.nearObj === 'exitHome') {
    enterHomestead({ x: 166, y: 222, dir: 'down' });
  } else if (HS.nearObj === 'bed') {
    if (typeof maxHpForLv === 'function') G.hp = maxHpForLv(G.level);
    if (typeof maxMpForLv === 'function') G.mp = maxMpForLv(G.level);
    if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
    if (typeof persist === 'function') persist();
    if (typeof updateTopHud === 'function') updateTopHud();
    if (typeof showToast === 'function') showToast('🛏️ 在溫馨的小床上睡了一覺，HP 與 MP 完全恢復！');
  } else if (HS.nearObj === 'kitchen') {
    openKitchenModal('battle');
  }
}

/* ============================================================
   4C. 第三階段互動視窗：廚房料理、烹飪演出、戰前餐 ＆ 料理圖鑑
   ============================================================ */
function canCraftRecipe(recipe) {
  const hs = ensureHomesteadState();
  if (!hs || !recipe || !recipe.ingredients) return false;
  return Object.entries(recipe.ingredients).every(([k, v]) => (hs.ingredients[k] || 0) >= v);
}

function formatRecipeIngBadges(recipe) {
  const hs = ensureHomesteadState();
  return Object.entries(recipe.ingredients || {}).map(([k, v]) => {
    const m = INGREDIENT_BY_ID[k];
    if (!m) return '';
    const have = (hs && hs.ingredients[k]) || 0;
    const ok = have >= v;
    return `<span style="display:inline-flex;align-items:center;gap:2px;padding:1px 6px;border-radius:999px;font-size:10.5px;border:1px solid ${ok ? '#5db888' : '#a85050'};background:${ok ? 'rgba(40,95,65,0.45)' : 'rgba(95,35,35,0.45)'};color:${ok ? '#c8ffe0' : '#ffb8b8'};">${m.icon}${m.name} ${have}/${v}</span>`;
  }).join(' ');
}

function openKitchenModal(tab = 'battle') {
  stopHsModalRefresh();
  const hs = ensureHomesteadState();
  if (!hs) return;
  const discoveredCount = RECIPES_CATALOG.filter(r => hs.discoveredFoods.includes(r.id)).length;
  const activeMeal = getActiveMealBuff();
  const mealBanner = activeMeal
    ? `<div style="margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(110,78,24,0.42);border:1px solid #f5be48;font-size:11.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
        <span>🍽️ <strong>目前戰前餐：</strong>${activeMeal.icon} ${activeMeal.name}（剩餘 <strong>${activeMeal.battlesLeft}</strong> 場戰鬥）</span>
        <span style="color:#ffe49e;font-size:11px;">${(RECIPE_BY_ID[activeMeal.id] || {}).effectText || ''}</span>
      </div>`
    : `<div style="margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(28,18,12,0.55);border:1px solid #59442d;font-size:11px;color:#cbb18e;">🍽️ 目前沒有生效中的戰前餐（戰前餐不可疊加，食用新的會直接覆蓋）。</div>`;

  let listHtml = '';
  if (tab === 'codex') {
    listHtml = `<div style="margin-bottom:8px;font-size:12px;">📖 <strong>料理圖鑑進度：</strong><strong style="color:#ffe066;">${discoveredCount} / ${RECIPES_CATALOG.length}</strong>（未製作過會以剪影顯示，配方一開始皆可見！）</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:7px;max-height:290px;overflow-y:auto;">
        ${RECIPES_CATALOG.map(r => {
          const disc = hs.discoveredFoods.includes(r.id);
          const cnt = hs.foodCounts[r.id] || 0;
          return `<div style="background:rgba(28,18,12,0.75);border:1px solid ${disc ? '#c9933b' : '#3d2f24'};border-radius:8px;padding:7px;text-align:center;font-size:10.5px;">
            <div style="display:flex;justify-content:center;margin-bottom:3px;">${renderFoodIcon(r.id, 40, !disc)}</div>
            <div style="font-weight:700;color:${disc ? '#ffe49e' : '#a89c92'};">${r.name}</div>
            <div style="color:#9ad4c4;font-size:10px;">${r.mode === 'meal' ? '🍽️ 戰前餐' : '⚔️ 戰鬥'}｜${disc ? `持有×${cnt}` : '未製作'}</div>
            <div style="margin-top:3px;color:#cbb18e;font-size:9.5px;">${r.effectText}</div>
          </div>`;
        }).join('')}
      </div>`;
  } else {
    const filtered = RECIPES_CATALOG.filter(r => r.mode === tab);
    listHtml = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:8px;max-height:295px;overflow-y:auto;">
      ${filtered.map(r => {
        const disc = hs.discoveredFoods.includes(r.id);
        const cnt = hs.foodCounts[r.id] || 0;
        const ok = canCraftRecipe(r);
        return `<div style="background:rgba(28,18,12,0.78);border:1.5px solid ${disc ? '#8c6230' : '#4a3b30'};border-radius:8px;padding:8px;display:flex;gap:8px;align-items:flex-start;">
          <div style="background:rgba(255,255,255,0.05);border-radius:6px;padding:4px;flex-shrink:0;">${renderFoodIcon(r.id, 42, !disc)}</div>
          <div style="flex:1;min-width:0;font-size:11px;">
            <div style="display:flex;justify-content:space-between;gap:4px;">
              <strong style="color:${disc ? '#ffe49e' : '#d6cabd'};">${r.name}</strong>
              <span style="color:#9ad4c4;">持有 ${cnt}</span>
            </div>
            <div style="color:#b8f0cf;font-size:10.5px;margin:2px 0;">${r.effectText}</div>
            <div style="display:flex;flex-wrap:wrap;gap:3px;margin:4px 0;">${formatRecipeIngBadges(r)}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" class="dg-btn" style="padding:3px 9px;font-size:10.5px;${ok ? 'background:#6e4e18;border-color:#ffe066;color:#fff6d6;' : 'opacity:0.5;'}" ${ok ? '' : 'disabled'} onclick="cookRecipe('${r.id}','${tab}')">🍳 烹飪製作</button>
              ${(r.mode === 'meal' && cnt > 0) ? `<button type="button" class="dg-btn" style="padding:3px 8px;font-size:10.5px;background:#2a6e54;border-color:#7ef2c8;" onclick="eatMealBuff('${r.id}','kitchen')">🍽️ 享用</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  showModalHtml(`
    <div class="modal-header">
      <h2>🍳 莊園廚房料理</h2>
      <button class="close-btn" onclick="closeModal()">關閉</button>
    </div>
    ${mealBanner}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
      <button type="button" class="dg-btn" style="${tab === 'battle' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openKitchenModal('battle')">⚔️ 戰鬥消耗品</button>
      <button type="button" class="dg-btn" style="${tab === 'meal' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openKitchenModal('meal')">🍽️ 戰前餐 Buff</button>
      <button type="button" class="dg-btn" style="${tab === 'codex' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openKitchenModal('codex')">📖 料理圖鑑 (${discoveredCount}/${RECIPES_CATALOG.length})</button>
    </div>
    ${listHtml}
    <div style="margin-top:8px;font-size:11px;color:#cbb18e;"><strong>📦 食材庫存：</strong><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">${renderIngredientsBarHtml(hs)}</div></div>
  `);
}

const COOK_ANIM_STYLE = {
  // 翻炒／煎烤（平底鍋大火翻炒）
  omelet_fluffy: 'stir',
  omelet_truffle: 'stir',
  pancake_butter: 'stir',
  french_toast: 'stir',
  pasta_truffle: 'stir',
  skewer_fire: 'stir',
  sandwich_fire: 'stir',
  // 烤箱烘焙（磚窯木門烤箱）
  bread_wheat: 'bake',
  bread_honey_herb: 'bake',
  cake_honey: 'bake',
  cake_star_layer: 'bake',
  toast_herb: 'bake',
  toast_star_herb: 'bake',
  pie_frost: 'bake',
  tart_frost_cheese: 'bake',
  quiche_truffle: 'bake',
  feast_star: 'bake',
  banquet_moon_star: 'bake',
  // 湯鍋燉煮（冒泡陶鍋＋木勺攪拌）
  soup_truffle: 'simmer',
  soup_fire_cream: 'simmer',
  elixir_star_soup: 'simmer',
  porridge_herb_milk: 'simmer',
  pudding_honey: 'simmer',
  // 沖泡／冰鎮（茶壺注茶／冰鎮搖杯）
  tea_herb: 'tea',
  shake_frost: 'chill',
  soda_frost_mint: 'chill',
  drink_mint_honey: 'chill',
  sundae_star: 'chill'
};

function getRecipeCookStyle(recipeId) {
  return COOK_ANIM_STYLE[recipeId] || 'simmer';
}

function getCookPalette(recipe) {
  const ing = (recipe && recipe.ingredients) || {};
  const colors = [];
  if (ing.firePepper) colors.push('#ff5a36', '#ff9b42');
  if (ing.frostBerry) colors.push('#7ce0ff', '#a29bfe');
  if (ing.herb) colors.push('#68db7a', '#b6f59e');
  if (ing.truffle) colors.push('#8f5f3c', '#d4a679');
  if (ing.honey) colors.push('#ffcf3f', '#fff0a6');
  if (ing.starWheat || ing.starMilk) colors.push('#ffe875', '#a6d8ff');
  if (ing.egg) colors.push('#ffe066', '#fff7d6');
  if (ing.milk) colors.push('#fff8eb', '#e8dfd1');
  if (ing.wheat) colors.push('#e0ad58', '#f5d48a');
  if (ing.sugarcane) colors.push('#d4f2b8', '#f5fff0');
  if (colors.length < 3) colors.push('#ffd166', '#fff3cc', '#ff8c42');
  return colors;
}

function getCookPhaseText(style, p) {
  if (style === 'bake') {
    if (p < 0.24) return '放入磚窯烤箱中…';
    if (p < 0.78) return '金黃膨脹烘焙中！';
    return '叮！香噴噴出爐！';
  }
  if (style === 'stir') {
    if (p < 0.35) return '熱鍋下料、大火快炒…';
    if (p < 0.80) return '俐落翻鍋！香氣四溢！';
    return '完美起鍋！';
  }
  if (style === 'tea') {
    if (p < 0.35) return '溫壺注水、舒展香草…';
    if (p < 0.80) return '清香緩緩注杯中！';
    return '花草茶沖泡完成！';
  }
  if (style === 'chill') {
    if (p < 0.35) return '加入碎冰與果露…';
    if (p < 0.80) return '冰鎮搖勻、星光起泡！';
    return '清涼特調完成！';
  }
  if (p < 0.35) return '慢火加熱、拌入食材…';
  if (p < 0.80) return '咕嚕咕嚕熬煮入味！';
  return '濃郁佳餚完成！';
}

function drawCookSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.28, -r * 0.28);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.28, r * 0.28);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.28, r * 0.28);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.28, -r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCookScene(ctx, W, H, p, elapsed, style, palette, isGreat) {
  // 1. Cozy kitchen wall & wooden counter
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2b1b13');
  bg.addColorStop(0.75, '#42291c');
  bg.addColorStop(1, '#261710');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle tile backsplash
  ctx.fillStyle = 'rgba(255, 224, 178, 0.04)';
  for (let ty = 22; ty < 138; ty += 22) {
    const off = ((ty / 22) % 2) * 18;
    for (let tx = -18 + off; tx < W + 18; tx += 36) {
      ctx.fillRect(tx, ty, 33, 19);
    }
  }

  // Warm ambient glow behind appliance
  const glowR = 95 + Math.sin(elapsed * 8) * 8;
  const gCol = style === 'chill' ? 'rgba(110, 210, 255, 0.24)'
    : style === 'tea' ? 'rgba(115, 235, 165, 0.22)'
    : 'rgba(255, 170, 72, 0.28)';
  const rad = ctx.createRadialGradient(160, 108, 12, 160, 108, glowR);
  rad.addColorStop(0, gCol);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Wooden counter
  ctx.fillStyle = '#7a4f2d';
  ctx.fillRect(0, 146, W, 8);
  ctx.fillStyle = '#52331b';
  ctx.fillRect(0, 154, W, 36);
  ctx.fillStyle = 'rgba(255,230,180,0.16)';
  ctx.fillRect(0, 146, W, 2);

  // 2. Method-specific cooking animation
  if (style === 'stir') {
    // Brick stove base
    ctx.fillStyle = '#382a26';
    ctx.fillRect(102, 134, 116, 16);
    ctx.fillStyle = '#59423a';
    ctx.fillRect(108, 130, 104, 6);
    // Animated flames
    for (let i = 0; i < 5; i++) {
      const fx = 118 + i * 21;
      const fh = 12 + Math.sin(elapsed * 22 + i * 1.4) * 5 + Math.sin(p * Math.PI) * 5;
      ctx.fillStyle = '#ff5e1f';
      ctx.beginPath();
      ctx.moveTo(fx - 9, 132);
      ctx.quadraticCurveTo(fx, 132 - fh * 1.35, fx + 9, 132);
      ctx.fill();
      ctx.fillStyle = '#ffd95e';
      ctx.beginPath();
      ctx.moveTo(fx - 5, 132);
      ctx.quadraticCurveTo(fx, 132 - fh * 0.85, fx + 5, 132);
      ctx.fill();
    }

    // Frying pan toss rhythm
    const toss = (elapsed * 1.8) % 1;
    const tossLift = toss < 0.45 ? Math.sin((toss / 0.45) * Math.PI) : 0;
    const panX = 160 - tossLift * 5;
    const panY = 116 - tossLift * 14;
    const panRot = -tossLift * 0.24;

    ctx.save();
    ctx.translate(panX, panY);
    ctx.rotate(panRot);
    // Wooden handle
    ctx.fillStyle = '#754624';
    ctx.fillRect(-108, -6, 48, 9);
    ctx.fillStyle = '#a36b3d';
    ctx.fillRect(-106, -4, 42, 3);
    ctx.fillStyle = '#3b3536';
    ctx.fillRect(-62, -7, 16, 11);
    // Pan body
    ctx.fillStyle = '#262326';
    ctx.beginPath();
    ctx.moveTo(-50, -8);
    ctx.lineTo(54, -8);
    ctx.lineTo(44, 14);
    ctx.lineTo(-42, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c5559';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#474245';
    ctx.fillRect(-46, -10, 96, 4);
    ctx.restore();

    // Tossed ingredients on parabolic arcs
    for (let i = 0; i < 7; i++) {
      const cyc = (elapsed * 1.8 + i * 0.085) % 1;
      const u = Math.max(0, Math.min(1, (cyc - 0.08) / 0.72));
      const arc = Math.sin(u * Math.PI);
      const ix = 132 + i * 10 + Math.sin(elapsed * 4 + i * 1.9) * 14 * arc;
      const iy = 104 - arc * (46 + (i % 3) * 16);
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(elapsed * (3 + (i % 3)) + i);
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-4, -4, 4, 3);
      ctx.restore();
    }

    // Rising steam wisps
    for (let i = 0; i < 4; i++) {
      const sp = (elapsed * 0.9 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(255, 248, 232, ${(1 - sp) * 0.38})`;
      ctx.beginPath();
      ctx.arc(135 + i * 18 + Math.sin(elapsed * 3 + i) * 6, 90 - sp * 62, 6 + sp * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'bake') {
    // Chimney
    ctx.fillStyle = '#5c3c2e';
    ctx.fillRect(142, 6, 36, 34);
    ctx.fillStyle = '#40281f';
    ctx.fillRect(138, 12, 44, 6);

    // Aroma steam from chimney
    for (let i = 0; i < 3; i++) {
      const sp = (elapsed * 0.75 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 240, 210, ${(1 - sp) * 0.42})`;
      ctx.beginPath();
      ctx.arc(160 + Math.sin(elapsed * 3 + i) * 10, 10 - sp * 10, 7 + sp * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brick oven body
    ctx.fillStyle = '#6b4231';
    ctx.fillRect(88, 36, 144, 114);
    ctx.strokeStyle = '#3b2219';
    ctx.lineWidth = 3;
    ctx.strokeRect(88, 36, 144, 114);

    // Decorative bricks
    ctx.fillStyle = '#85533e';
    for (let by = 44; by < 142; by += 14) {
      const off = ((by / 14) % 2) * 10;
      for (let bx = 94 + off; bx < 224; bx += 22) {
        if (bx > 110 && bx < 200 && by > 58 && by < 134) continue;
        ctx.fillRect(bx, by, 18, 10);
      }
    }

    // Oven inner cavity
    const firePulse = 0.72 + Math.sin(elapsed * 10) * 0.22;
    ctx.fillStyle = '#24120c';
    ctx.beginPath();
    ctx.moveTo(114, 138);
    ctx.lineTo(114, 88);
    ctx.arc(160, 88, 46, Math.PI, 0, false);
    ctx.lineTo(206, 138);
    ctx.closePath();
    ctx.fill();

    // Inner glow
    const ig = ctx.createRadialGradient(160, 116, 8, 160, 110, 52);
    ig.addColorStop(0, `rgba(255, 200, 80, ${0.85 * firePulse})`);
    ig.addColorStop(0.6, `rgba(235, 95, 25, ${0.55 * firePulse})`);
    ig.addColorStop(1, 'rgba(30, 10, 6, 0)');
    ctx.fillStyle = ig;
    ctx.fillRect(114, 46, 92, 92);

    // Baking tray & puffing dough inside
    const slideIn = p < 0.22 ? (1 - p / 0.22) : 0;
    const puff = p < 0.22 ? 0 : Math.min(1, (p - 0.22) / 0.56);
    const trayX = 160 + slideIn * 78;
    const doughCol = p < 0.45 ? '#f5dfad' : (palette[0] || '#e39a3b');
    ctx.fillStyle = '#474245';
    ctx.fillRect(trayX - 28, 126, 56, 6);
    ctx.fillStyle = doughCol;
    ctx.beginPath();
    ctx.ellipse(trayX, 122 - puff * 6, 22 + puff * 5, 10 + puff * 10, 0, Math.PI, 0, false);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,245,205,0.45)';
    ctx.beginPath();
    ctx.ellipse(trayX - 5, 117 - puff * 6, 9 + puff * 2, 3 + puff * 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Oven door open/close factor (0 = wide open, 1 = closed)
    let doorClosed = 1;
    if (p < 0.24) doorClosed = Math.max(0, (p - 0.14) / 0.10);
    else if (p > 0.78) doorClosed = Math.max(0, 1 - (p - 0.78) / 0.12);

    if (doorClosed > 0.04) {
      ctx.save();
      ctx.translate(114, 92);
      ctx.scale(doorClosed, 1);
      ctx.fillStyle = '#332d2b';
      ctx.beginPath();
      ctx.moveTo(0, 46);
      ctx.lineTo(0, -4);
      ctx.arc(46, -4, 46, Math.PI, 0, false);
      ctx.lineTo(92, 46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#735a42';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Glowing glass window
      ctx.fillStyle = `rgba(255, 175, 55, ${0.72 * firePulse})`;
      ctx.beginPath();
      ctx.roundRect(22, 0, 48, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#5c4636';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Window bars
      ctx.beginPath();
      ctx.moveTo(46, 0); ctx.lineTo(46, 28);
      ctx.stroke();
      // Brass handle
      ctx.fillStyle = '#e0b34c';
      ctx.fillRect(78, 12, 8, 16);
      ctx.restore();
    }

    // Small brass timer dial on right side of oven
    ctx.fillStyle = '#2b1e16';
    ctx.beginPath(); ctx.arc(217, 62, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e5b856'; ctx.lineWidth = 2; ctx.stroke();
    const ang = -Math.PI / 2 + Math.min(1, p / 0.78) * Math.PI * 2;
    ctx.strokeStyle = '#fff0b3'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(217, 62); ctx.lineTo(217 + Math.cos(ang) * 7, 62 + Math.sin(ang) * 7); ctx.stroke();

    // Sunburst rays on "DING!"
    if (p > 0.78) {
      const rayA = Math.min(1, (p - 0.78) / 0.14);
      ctx.save();
      ctx.translate(160, 112);
      for (let i = 0; i < 8; i++) {
        const ra = (i / 8) * Math.PI * 2 + elapsed * 1.4;
        ctx.strokeStyle = `rgba(255, 232, 120, ${rayA * 0.55})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * 28, Math.sin(ra) * 22);
        ctx.lineTo(Math.cos(ra) * 62, Math.sin(ra) * 48);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (style === 'tea') {
    // Teacup on right
    const cupX = 200, cupY = 128;
    ctx.fillStyle = '#f2e8d5';
    ctx.beginPath();
    ctx.ellipse(cupX, cupY + 18, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath();
    ctx.moveTo(cupX - 18, cupY - 8);
    ctx.lineTo(cupX + 18, cupY - 8);
    ctx.quadraticCurveTo(cupX + 16, cupY + 16, cupX, cupY + 17);
    ctx.quadraticCurveTo(cupX - 16, cupY + 16, cupX - 18, cupY - 8);
    ctx.fill();
    ctx.strokeStyle = '#c9a97c'; ctx.lineWidth = 2; ctx.stroke();
    // Handle
    ctx.beginPath(); ctx.arc(cupX + 19, cupY + 3, 7, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    // Rising tea liquid inside cup
    const fillPct = Math.min(1, p * 1.25);
    ctx.fillStyle = palette[0] || '#58c97a';
    ctx.beginPath();
    ctx.ellipse(cupX, cupY - 7 + (1 - fillPct) * 8, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tilting teapot pouring stream
    const tilt = Math.min(0.68, Math.sin(Math.min(1, p) * Math.PI) * 0.85);
    ctx.save();
    ctx.translate(114, 72);
    ctx.rotate(tilt);
    ctx.fillStyle = '#3b8c6e';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8ef0c8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#3b8c6e';
    ctx.beginPath(); ctx.moveTo(22, -4); ctx.lineTo(40, -14); ctx.lineTo(38, -2); ctx.lineTo(24, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe285';
    ctx.beginPath(); ctx.arc(0, -21, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Pouring stream arc
    if (p > 0.10 && p < 0.86) {
      ctx.strokeStyle = palette[0] || '#7ef2a6';
      ctx.lineWidth = 4 + Math.sin(elapsed * 18) * 1;
      ctx.beginPath();
      ctx.moveTo(150, 84);
      ctx.quadraticCurveTo(188, 92, cupX - 1, cupY - 5);
      ctx.stroke();
    }

    // Fragrant steam & floating leaves
    for (let i = 0; i < 4; i++) {
      const sp = (elapsed * 0.8 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(220, 255, 228, ${(1 - sp) * 0.48})`;
      ctx.beginPath();
      ctx.arc(cupX - 10 + i * 7 + Math.sin(elapsed * 4 + i) * 5, cupY - 14 - sp * 46, 4 + sp * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'chill') {
    // Chilled shaker / sparkling goblet shaking vigorously
    const shake = p < 0.8 ? Math.sin(elapsed * 34) * 5 : 0;
    const bounce = p < 0.8 ? Math.abs(Math.sin(elapsed * 17)) * 8 : 0;
    const gx = 160 + shake;
    const gy = 104 - bounce;

    // Frosty aura
    ctx.strokeStyle = `rgba(140, 230, 255, ${0.4 + Math.sin(elapsed * 10) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(160, 102, 42 + Math.sin(elapsed * 9) * 5, 0, Math.PI * 2); ctx.stroke();

    // Tall crystal glass / shaker
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(shake * 0.025);
    ctx.fillStyle = palette[0] || '#6fd8ff';
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(22, -26);
    ctx.lineTo(17, 36);
    ctx.lineTo(-17, 36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e0f7ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ice cubes bobbing inside
    for (let i = 0; i < 3; i++) {
      const ix = -8 + i * 8 + Math.sin(elapsed * 12 + i) * 2;
      const iy = -10 + Math.cos(elapsed * 10 + i * 2) * 5;
      ctx.fillStyle = 'rgba(235, 252, 255, 0.85)';
      ctx.fillRect(ix - 5, iy - 5, 10, 10);
    }

    // Glass shine highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-15, -22, 4, 52);
    ctx.restore();

    // Fizz & frost sparkles orbiting
    for (let i = 0; i < 8; i++) {
      const a = elapsed * 2.8 + (i / 8) * Math.PI * 2;
      const r = 46 + Math.sin(elapsed * 5 + i) * 8;
      drawCookSparkle(ctx, 160 + Math.cos(a) * r, 100 + Math.sin(a) * r * 0.65, 5 + (i % 2) * 2, i % 2 === 0 ? '#d8f8ff' : (palette[1] || '#ffe066'));
    }
  } else {
    // 'simmer': Bubbling cast-iron soup pot + wooden ladle stirring
    // Coals / embers below
    for (let i = 0; i < 5; i++) {
      const fx = 122 + i * 19;
      const fh = 9 + Math.sin(elapsed * 18 + i * 1.7) * 4;
      ctx.fillStyle = '#ff6524';
      ctx.beginPath(); ctx.arc(fx, 144, fh, Math.PI, 0, false); ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(fx, 144, fh * 0.5, Math.PI, 0, false); ctx.fill();
    }

    // Stirring wooden ladle handle behind pot rim
    const ladleAngle = elapsed * 3.8;
    const lx = 160 + Math.cos(ladleAngle) * 26;
    const ly = 86 + Math.sin(ladleAngle) * 6;
    ctx.strokeStyle = '#a86b3a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, ly + 8);
    ctx.lineTo(lx + 18, ly - 38);
    ctx.stroke();

    // Pot body
    ctx.fillStyle = '#383034';
    ctx.beginPath();
    ctx.moveTo(106, 86);
    ctx.lineTo(214, 86);
    ctx.quadraticCurveTo(218, 140, 160, 142);
    ctx.quadraticCurveTo(102, 140, 106, 86);
    ctx.fill();
    ctx.strokeStyle = '#6e6068';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Side handles
    ctx.strokeStyle = '#5c5058'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(104, 102, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(216, 102, 8, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();

    // Simmering soup surface
    ctx.fillStyle = palette[0] || '#e8a24a';
    ctx.beginPath(); ctx.ellipse(160, 86, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(148, 84, 24, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Popping bubbles
    for (let i = 0; i < 6; i++) {
      const bp = (elapsed * 1.4 + i * 0.17) % 1;
      const bx = 126 + i * 14 + Math.sin(i * 2.1) * 5;
      const by = 86 - bp * 12;
      const br = 3 + Math.sin(bp * Math.PI) * 5;
      ctx.fillStyle = `rgba(255, 246, 214, ${(1 - bp) * 0.72})`;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }

    // Steam clouds
    for (let i = 0; i < 5; i++) {
      const sp = (elapsed * 0.75 + i * 0.2) % 1;
      ctx.fillStyle = `rgba(255, 245, 228, ${(1 - sp) * 0.42})`;
      ctx.beginPath();
      ctx.arc(128 + i * 16 + Math.sin(elapsed * 3 + i) * 7, 74 - sp * 54, 7 + sp * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Great success golden burst preview during final phase
  if (isGreat && p > 0.72) {
    const gp = (p - 0.72) / 0.28;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 102, ${(1 - gp) * 0.9})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(160, 102, 24 + gp * 92, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + elapsed * 3;
      drawCookSparkle(ctx, 160 + Math.cos(a) * (36 + gp * 55), 100 + Math.sin(a) * (28 + gp * 38), 8 + (1 - gp) * 4, '#ffe66d');
    }
    ctx.restore();
  }
}

function playCookingAnimation(recipe, isGreat, onDone) {
  stopHsModalRefresh();
  _cookAnimState.cancelled = false;
  const style = getRecipeCookStyle(recipe.id);
  const palette = getCookPalette(recipe);
  const titleMap = {
    stir: '🍳 大火翻炒中…',
    bake: '🔥 磚窯烤箱烘焙中…',
    simmer: '🍲 慢火熬煮中…',
    tea: '🍵 香氣沖泡中…',
    chill: '🧊 冰鎮特調中…'
  };
  const durationMs = 2000;
  let finished = false;
  const finish = () => {
    if (finished || _cookAnimState.cancelled) return;
    finished = true;
    if (_cookAnimState.raf) { cancelAnimationFrame(_cookAnimState.raf); _cookAnimState.raf = null; }
    if (_cookAnimState.timer) { clearTimeout(_cookAnimState.timer); _cookAnimState.timer = null; }
    onDone();
  };

  showModalHtml(`
    <div style="text-align:center;padding:14px 10px;">
      <div style="font-size:16px;font-weight:800;color:#ffe49e;margin-bottom:8px;">${titleMap[style] || titleMap.simmer}</div>
      <div style="display:flex;justify-content:center;margin-bottom:8px;">
        <canvas id="cookAnimCanvas" width="320" height="190" style="width:100%;max-width:340px;height:auto;aspect-ratio:320/190;border-radius:10px;border:2px solid #9c6d2c;box-shadow:0 6px 20px rgba(0,0,0,0.45);background:#24160e;"></canvas>
      </div>
      <div style="width:100%;max-width:340px;height:8px;margin:0 auto 6px;border-radius:999px;background:#1c120d;border:1px solid #825a28;overflow:hidden;">
        <div id="cookAnimBar" style="width:0%;height:100%;background:linear-gradient(90deg,#e5b24c,#ffe878);transition:width 0.06s linear;"></div>
      </div>
      <div id="cookAnimSub" style="font-size:12px;color:#cbb18e;margin-bottom:10px;">${getCookPhaseText(style, 0)}</div>
      <button type="button" class="dg-btn" id="btnSkipCookAnim" style="padding:4px 12px;font-size:11.5px;">⏭️ 跳過動畫</button>
    </div>
  `);

  const skipBtn = $('btnSkipCookAnim');
  if (skipBtn) skipBtn.onclick = finish;

  const cvs = $('cookAnimCanvas');
  const ctx = cvs ? cvs.getContext('2d') : null;
  const bar = $('cookAnimBar');
  const sub = $('cookAnimSub');
  const start = performance.now();
  let dingPlayed = false;

  const tick = (now) => {
    if (finished || _cookAnimState.cancelled) return;
    const elapsedMs = now - start;
    const p = Math.min(1, elapsedMs / durationMs);
    if (ctx) drawCookScene(ctx, cvs.width, cvs.height, p, elapsedMs / 1000, style, palette, isGreat);
    if (bar) bar.style.width = `${Math.round(p * 100)}%`;
    if (sub) sub.textContent = getCookPhaseText(style, p);
    if (!dingPlayed && p >= 0.78) {
      dingPlayed = true;
      if (typeof AudioSys !== 'undefined' && AudioSys.tone) {
        AudioSys.tone(style === 'bake' ? 1046 : 784, 0.14, 'triangle', 0.07);
        if (isGreat) AudioSys.tone(1318, 0.18, 'triangle', 0.08, 0.09);
      }
    }
    if (p < 1) {
      _cookAnimState.raf = requestAnimationFrame(tick);
    } else {
      _cookAnimState.timer = setTimeout(finish, 180);
    }
  };
  _cookAnimState.raf = requestAnimationFrame(tick);
}

function cookRecipe(recipeId, returnTab = 'battle') {
  const hs = ensureHomesteadState();
  const r = RECIPE_BY_ID[recipeId];
  if (!hs || !r) return;
  if (!canCraftRecipe(r)) {
    if (typeof showToast === 'function') showToast('食材不足，無法烹飪！');
    return;
  }
  Object.entries(r.ingredients).forEach(([k, v]) => {
    hs.ingredients[k] = Math.max(0, (hs.ingredients[k] || 0) - v);
  });
  const isGreat = Math.random() < 0.15;
  const gain = isGreat ? 2 : 1;
  const isFirst = !hs.discoveredFoods.includes(recipeId);
  if (isFirst) hs.discoveredFoods.push(recipeId);
  hs.foodCounts[recipeId] = (hs.foodCounts[recipeId] || 0) + gain;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof persist === 'function') persist();

  // 播放專屬料理動畫（翻炒 / 烤箱烘焙 / 燉煮 / 沖泡 / 冰鎮）→ 出爐回饋卡片
  playCookingAnimation(r, isGreat, () => {
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
    showModalHtml(`
      <div class="gacha-card-anim" style="text-align:center;padding:18px 12px;">
        <div style="font-size:13px;font-weight:700;color:${isGreat ? '#ffe066' : '#7ef2c8'};margin-bottom:8px;">
          ${isGreat ? '✨ 大成功！料理產出 ×2！ ✨' : '🎉 料理出爐！'}
          ${isFirst ? '<div style="color:#ffd4f0;font-size:12px;margin-top:3px;">📖 解鎖新料理圖鑑！</div>' : ''}
        </div>
        <div style="display:flex;justify-content:center;margin:10px 0;">
          <div style="padding:12px;border-radius:14px;background:rgba(255,224,102,${isGreat ? '0.2' : '0.12'});border:2px solid ${isGreat ? '#ffe066' : '#8c6230'};${isGreat ? 'box-shadow:0 0 24px rgba(255,224,102,0.45);' : ''}">
            ${renderFoodIcon(r.id, 64, false)}
          </div>
        </div>
        <div style="font-size:18px;font-weight:800;color:#fff4cc;">${r.name} ×${gain}</div>
        <div style="font-size:12px;color:#b8f0cf;margin:6px 0 14px;">${r.effectText}</div>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
          ${r.mode === 'meal' ? `<button type="button" class="btn btn-primary" onclick="eatMealBuff('${r.id}','kitchen')">🍽️ 立即享用</button>` : ''}
          <button type="button" class="btn" onclick="openKitchenModal('${returnTab}')">← 繼續烹飪</button>
        </div>
      </div>
    `);
  });
}

function eatMealBuff(recipeId, returnTo = 'bag') {
  const hs = ensureHomesteadState();
  const r = RECIPE_BY_ID[recipeId];
  if (!hs || !r || r.mode !== 'meal') return;
  if ((hs.foodCounts[recipeId] || 0) <= 0) {
    if (typeof showToast === 'function') showToast('庫存不足，請先至莊園廚房烹飪！');
    return;
  }
  const prev = getActiveMealBuff();
  hs.foodCounts[recipeId]--;
  hs.activeMeal = {
    id: r.id, name: r.name, icon: r.icon,
    battlesLeft: r.battles || 3,
    buff: { ...(r.mealBuff || {}) }
  };
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxHeal) AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  const replaceMsg = prev ? `（已覆蓋原本的「${prev.name}」）` : '';
  if (typeof showToast === 'function') showToast(`🍽️ 享用了「${r.name}」！效果維持 ${r.battles} 場戰鬥${replaceMsg}`);
  if (returnTo === 'kitchen') openKitchenModal('meal');
  else openMealBagModal();
}

function openMealBagModal() {
  const hs = ensureHomesteadState();
  if (!hs) return;
  const activeMeal = getActiveMealBuff();
  const inRift = !!(typeof DG !== 'undefined' && DG && DG.isRift);
  const mealItems = RECIPES_CATALOG.filter(r => r.mode === 'meal');
  const battleItems = RECIPES_CATALOG.filter(r => r.mode === 'battle' && (hs.foodCounts[r.id] || 0) > 0);
  showModalHtml(`
    <div class="modal-header">
      <h2>🍱 料理便當袋（戰前餐 Buff）</h2>
      <button class="close-btn" onclick="closeModal()">關閉</button>
    </div>
    ${inRift ? `<div style="margin-bottom:8px;padding:7px 10px;border-radius:8px;background:rgba(44,12,48,0.85);border:1px solid #ff6ce6;font-size:12px;color:#ffb8f6;font-weight:700;">👁️ 次元裂縫中禁止食用料理道具，僅可檢視進場前已生效的戰前餐增益。</div>` : ''}
    ${activeMeal
      ? `<div style="margin-bottom:8px;padding:7px 10px;border-radius:8px;background:rgba(110,78,24,0.45);border:1px solid #ffe066;font-size:12px;">
          🍽️ <strong>目前生效中：</strong>${activeMeal.icon} ${activeMeal.name}（剩餘 <strong>${activeMeal.battlesLeft}</strong> 場戰鬥）<br>
          <span style="color:#b8f0cf;font-size:11px;">${(RECIPE_BY_ID[activeMeal.id] || {}).effectText || ''}</span>
        </div>`
      : `<div style="margin-bottom:8px;font-size:11.5px;color:#cbb18e;">目前無戰前餐加成。出征前可先享用 1 道戰前餐（不可疊加，新的會覆蓋舊的）！</div>`}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px;max-height:240px;overflow-y:auto;">
      ${mealItems.map(r => {
        const cnt = hs.foodCounts[r.id] || 0;
        const disc = hs.discoveredFoods.includes(r.id);
        return `<div style="background:rgba(28,18,12,0.75);border:1px solid ${cnt > 0 ? '#c9933b' : '#4a3d33'};border-radius:8px;padding:7px;display:flex;gap:8px;align-items:center;font-size:11px;">
          ${renderFoodIcon(r.id, 34, !disc)}
          <div style="flex:1;min-width:0;">
            <strong style="color:${cnt > 0 ? '#ffe49e' : '#a89c92'};">${r.name}</strong> <span style="color:#9ad4c4;">×${cnt}</span>
            <div style="color:#b8f0cf;font-size:10px;">${r.effectText}</div>
            ${(cnt > 0 && !inRift) ? `<button type="button" class="dg-btn" style="margin-top:4px;padding:2px 8px;font-size:10px;background:#2a6e54;border-color:#7ef2c8;" onclick="eatMealBuff('${r.id}','bag')">🍽️ 享用</button>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
    ${battleItems.length ? `<div style="margin-top:10px;font-size:11px;color:#cbb18e;"><strong>⚔️ 持有戰鬥料理（於戰鬥中「道具」欄使用）：</strong><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">${battleItems.map(r => `<span style="padding:2px 7px;border-radius:999px;background:rgba(0,0,0,0.35);border:1px solid #8c6230;">${r.icon}${r.name} ×${hs.foodCounts[r.id]}</span>`).join('')}</div></div>` : ''}
  `);
}

/* ============================================================
   4B. 第二階段互動視窗：農田種植 ＆ 奇幻牧場飼養
   ============================================================ */
let _selectedSeedId = 'wheat';
let _hsModalTimer = null;

const _cookAnimState = { raf: null, timer: null, cancelled: false };

function stopHsModalRefresh() {
  if (_hsModalTimer) { clearInterval(_hsModalTimer); _hsModalTimer = null; }
  _cookAnimState.cancelled = true;
  if (_cookAnimState.raf) { cancelAnimationFrame(_cookAnimState.raf); _cookAnimState.raf = null; }
  if (_cookAnimState.timer) { clearTimeout(_cookAnimState.timer); _cookAnimState.timer = null; }
}

function renderIngredientsBarHtml(hs) {
  return INGREDIENTS_CATALOG.map(i => {
    const cnt = hs.ingredients[i.id] || 0;
    return `<span style="display:inline-flex;align-items:center;gap:2px;padding:1px 6px;border-radius:999px;background:rgba(0,0,0,0.32);border:1px solid ${cnt > 0 ? '#7ec48f' : '#4a3d33'};font-size:11px;color:${cnt > 0 ? '#d8ffe4' : '#96897d'};">${i.icon}${i.name}×${cnt}</span>`;
  }).join(' ');
}

function openFarmModal() {
  // 保留種子列水平捲動位置與視窗垂直捲動位置，避免購買種子或自動刷新時跳回最左邊／最上方
  const prevSeedBar = $('farmSeedScroll');
  const preserveScroll = !!prevSeedBar;
  const prevSeedScrollLeft = prevSeedBar ? prevSeedBar.scrollLeft : 0;
  const modalCard = $('modalCard');
  const prevModalScrollTop = (preserveScroll && modalCard) ? modalCard.scrollTop : 0;

  stopHsModalRefresh();
  const hs = ensureHomesteadState();
  if (!hs) return;
  if (!CROP_BY_ID[_selectedSeedId]) _selectedSeedId = 'wheat';

  const seedBtns = CROPS_CATALOG.map(c => {
    const cnt = hs.seeds[c.id] || 0;
    const sel = _selectedSeedId === c.id;
    return `<div style="display:flex;flex-direction:column;gap:3px;padding:5px 7px;border-radius:8px;border:1.5px solid ${sel ? '#ffe066' : '#6b4b24'};background:${sel ? 'rgba(110,78,24,0.65)' : 'rgba(28,18,12,0.72)'};min-width:112px;flex-shrink:0;">
      <button type="button" class="dg-btn" style="padding:2px 5px;font-size:11px;border:none;background:transparent;color:#fff4cc;justify-content:flex-start;" onclick="selectFarmSeed('${c.id}')">${c.icon} <strong>${c.name}</strong> (種子×${cnt})</button>
      <div style="font-size:10px;color:#cbb18e;">${formatDurationSec(c.growSec)}｜收成×${c.yield}</div>
      <button type="button" class="dg-btn" style="padding:2px 6px;font-size:10.5px;background:#4a3318;border-color:#c9933b;" onclick="buyFarmSeed('${c.id}',1)">買1粒 (${c.seedPrice}💰)</button>
    </div>`;
  }).join('');

  const plotsHtml = hs.farmPlots.map((p, idx) => {
    const prog = getCropProgress(p);
    if (prog.state === 'empty') {
      const selCrop = CROP_BY_ID[_selectedSeedId];
      const canPlant = (hs.seeds[_selectedSeedId] || 0) > 0;
      return `<button type="button" class="dg-btn" style="flex-direction:column;gap:3px;padding:8px 4px;min-height:74px;background:rgba(92,62,38,0.62);border-color:#785234;" onclick="plantFarmPlot(${idx})">
        <span style="font-size:16px;opacity:0.65;">➕</span>
        <span style="font-size:10.5px;color:#e6d4b8;">${canPlant ? `種 ${selCrop.name}` : '空地'}</span>
      </button>`;
    }
    const pctInt = Math.round(prog.pct * 100);
    if (prog.ready) {
      return `<button type="button" class="dg-btn" style="flex-direction:column;gap:3px;padding:6px 4px;min-height:74px;background:rgba(42,102,68,0.85);border-color:#7ef2c8;" onclick="harvestFarmPlot(${idx})">
        <span style="font-size:18px;">${prog.crop.icon}</span>
        <strong style="font-size:10.5px;color:#c8ffe0;">可收成！</strong>
        <span style="font-size:9.5px;color:#ffe9a8;">點擊收割</span>
      </button>`;
    }
    return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 4px;min-height:74px;border-radius:8px;background:rgba(${p.watered ? '54,36,24' : '92,62,38'},0.8);border:1.5px solid ${p.watered ? '#5fb8f5' : '#9c6e42'};font-size:10px;">
      <span style="font-size:16px;">${prog.crop.icon}</span>
      <span style="color:#fff4d2;font-weight:700;">${prog.crop.name}</span>
      <div style="width:85%;height:5px;border-radius:3px;background:#1c120d;overflow:hidden;"><div style="width:${pctInt}%;height:100%;background:${p.watered ? '#68d5ff' : '#e0b850'};"></div></div>
      <span style="color:#d6c5ae;">${formatDurationSec(prog.remSec)}</span>
      ${p.watered ? '<span style="color:#7ed8ff;font-size:9.5px;">💧已澆水(1.35×)</span>' : `<button type="button" class="dg-btn" style="padding:1px 6px;font-size:9.5px;background:#265a7a;border-color:#7ed8ff;" onclick="waterFarmPlot(${idx})">💧 澆水</button>`}
    </div>`;
  }).join('');

  showModalHtml(`
    <div class="modal-header">
      <h2>🌾 莊園農田（混合成長制）</h2>
      <button class="close-btn" onclick="stopHsModalRefresh();closeModal()">關閉</button>
    </div>
    <div style="font-size:11.5px;color:#d9cca8;margin-bottom:6px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
      <span>⏱️ 時間自動成長 ＋ 每場戰鬥勝利／答題答對皆會加速！</span>
      <span>金幣：<strong style="color:#ffe066;">💰 ${G.gold || 0}</strong></span>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">
      <button type="button" class="dg-btn" style="padding:4px 9px;font-size:11px;background:#265a7a;border-color:#7ed8ff;" onclick="waterAllFarmPlots()">💧 一鍵全澆水</button>
      <button type="button" class="dg-btn" style="padding:4px 9px;font-size:11px;background:#2a6e54;border-color:#7ef2c8;" onclick="harvestAllFarmPlots()">🌾 一鍵全收成</button>
      <button type="button" class="dg-btn" style="padding:4px 9px;font-size:11px;background:#5c4318;border-color:#ffd885;" onclick="openPastureModal()">🐾 切換牧場</button>
    </div>
    <div id="farmSeedScroll" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;">${seedBtns}</div>
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:8px;">${plotsHtml}</div>
    <div style="font-size:11px;color:#cbb18e;"><strong>📦 食材庫存：</strong><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">${renderIngredientsBarHtml(hs)}</div></div>
  `);
  if (preserveScroll) {
    const nextSeedBar = $('farmSeedScroll');
    if (nextSeedBar) nextSeedBar.scrollLeft = prevSeedScrollLeft;
    if (modalCard) modalCard.scrollTop = prevModalScrollTop;
  }
  _hsModalTimer = setInterval(() => {
    if ($('modalBackdrop') && $('modalBackdrop').classList.contains('open')) openFarmModal();
    else stopHsModalRefresh();
  }, 4000);
}

function selectFarmSeed(id) {
  _selectedSeedId = id;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  openFarmModal();
}

function buyFarmSeed(id, qty = 1) {
  const hs = ensureHomesteadState();
  const crop = CROP_BY_ID[id];
  if (!hs || !crop) return;
  const cost = crop.seedPrice * qty;
  if ((G.gold || 0) < cost) {
    if (typeof showToast === 'function') showToast(`💰 金幣不足！需要 ${cost} 金幣。`);
    return;
  }
  G.gold -= cost;
  hs.seeds[id] = (hs.seeds[id] || 0) + qty;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  openFarmModal();
}

function plantFarmPlot(idx) {
  const hs = ensureHomesteadState();
  const plot = hs && hs.farmPlots[idx];
  const crop = CROP_BY_ID[_selectedSeedId];
  if (!plot || plot.cropId || !crop) return;
  if ((hs.seeds[_selectedSeedId] || 0) <= 0) {
    if (typeof showToast === 'function') showToast(`種子不足！請先購買「${crop.name}」種子。`);
    return;
  }
  hs.seeds[_selectedSeedId]--;
  plot.cropId = _selectedSeedId;
  plot.plantedAt = Date.now();
  plot.watered = false;
  plot.accelSec = 0;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof persist === 'function') persist();
  updateHomesteadHud();
  openFarmModal();
}

function waterFarmPlot(idx) {
  const hs = ensureHomesteadState();
  const plot = hs && hs.farmPlots[idx];
  if (!plot || !plot.cropId || plot.watered) return;
  plot.watered = true;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  openFarmModal();
}

function waterAllFarmPlots() {
  const hs = ensureHomesteadState();
  let cnt = 0;
  hs.farmPlots.forEach(p => { if (p && p.cropId && !p.watered && !getCropProgress(p).ready) { p.watered = true; cnt++; } });
  if (cnt > 0) {
    if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
    if (typeof persist === 'function') persist();
    if (typeof showToast === 'function') showToast(`💧 已替 ${cnt} 格作物澆水！成長速度提升至 1.35×！`);
  }
  openFarmModal();
}

function harvestFarmPlot(idx) {
  const hs = ensureHomesteadState();
  const plot = hs && hs.farmPlots[idx];
  const prog = getCropProgress(plot);
  if (!plot || !prog.ready || !prog.crop) return;
  const bonus = (plot.watered && Math.random() < 0.4) ? 1 : 0;
  const total = prog.crop.yield + bonus;
  hs.ingredients[prog.crop.id] = (hs.ingredients[prog.crop.id] || 0) + total;
  plot.cropId = null; plot.plantedAt = 0; plot.watered = false; plot.accelSec = 0;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`🌾 收成 ${prog.crop.icon}${prog.crop.name} ×${total}${bonus ? '（澆水豐收+1！）' : ''}！`);
  updateHomesteadHud();
  openFarmModal();
}

function harvestAllFarmPlots() {
  const hs = ensureHomesteadState();
  const gained = {};
  let cnt = 0;
  hs.farmPlots.forEach(p => {
    const prog = getCropProgress(p);
    if (!prog.ready || !prog.crop) return;
    const total = prog.crop.yield + ((p.watered && Math.random() < 0.4) ? 1 : 0);
    hs.ingredients[prog.crop.id] = (hs.ingredients[prog.crop.id] || 0) + total;
    gained[prog.crop.id] = (gained[prog.crop.id] || 0) + total;
    p.cropId = null; p.plantedAt = 0; p.watered = false; p.accelSec = 0;
    cnt++;
  });
  if (cnt > 0) {
    const summary = Object.entries(gained).map(([k, v]) => `${INGREDIENT_BY_ID[k].icon}${INGREDIENT_BY_ID[k].name}×${v}`).join('、');
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
    if (typeof persist === 'function') persist();
    if (typeof showToast === 'function') showToast(`🌾 一次收成 ${cnt} 格：${summary}！`);
    updateHomesteadHud();
  }
  openFarmModal();
}

function openPastureModal() {
  // 保留外層視窗、動物列表與領養列表三處捲動位置，避免採收／餵食／撫摸／領養或自動刷新時跳回最上方
  const prevAnimals = $('pastureAnimalsScroll');
  const prevAdopt = $('pastureAdoptScroll');
  const preserveScroll = !!prevAnimals;
  const prevAnimalsTop = prevAnimals ? prevAnimals.scrollTop : 0;
  const prevAdoptTop = prevAdopt ? prevAdopt.scrollTop : 0;
  const modalCard = $('modalCard');
  const prevModalTop = (preserveScroll && modalCard) ? modalCard.scrollTop : 0;

  stopHsModalRefresh();
  const hs = ensureHomesteadState();
  if (!hs) return;

  const animalCards = hs.animals.map(an => {
    const sp = ANIMAL_BY_ID[an.typeId];
    if (!sp) return '';
    const prod = INGREDIENT_BY_ID[sp.prodId];
    const prog = getAnimalProgress(an);
    const pctInt = Math.round(prog.pct * 100);
    return `<div style="background:rgba(28,18,12,0.78);border:1.5px solid ${prog.ready ? '#7ef2c8' : '#6b4b24'};border-radius:8px;padding:8px;font-size:11px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <div style="display:flex;align-items:center;gap:6px;">
          ${renderAnimalIcon(sp, 28)}
          <strong style="color:#ffe49e;font-size:12px;">${an.name}</strong>
        </div>
        <span style="color:#ff9bb8;">親密 ${Math.min(100, an.mood || 60)}/100</span>
      </div>
      <div style="color:#cbb18e;margin:2px 0;">產出：${prod.icon}${prod.name}｜狀態：${an.fed ? '<span style="color:#8cf0b8;">已餵食(1.5×)</span>' : '待餵食'}</div>
      <div style="width:100%;height:6px;border-radius:3px;background:#1c120d;overflow:hidden;margin:4px 0;"><div style="width:${pctInt}%;height:100%;background:${prog.ready ? '#7ef2c8' : '#f0b848'};"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;">
        <span style="color:${prog.ready ? '#a8ffd6' : '#d6c5ae'};">${prog.ready ? '✨ 可採收！' : `剩餘 ${formatDurationSec(prog.remSec)}`}</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          ${an.fed ? '' : `<button type="button" class="dg-btn" style="padding:2px 6px;font-size:10px;background:#5c4318;" onclick="feedPastureAnimal('${an.uid}')">🌾 餵食</button>`}
          ${an.petted ? '' : `<button type="button" class="dg-btn" style="padding:2px 6px;font-size:10px;background:#7a3854;" onclick="petPastureAnimal('${an.uid}')">💗 撫摸</button>`}
          ${prog.ready ? `<button type="button" class="dg-btn" style="padding:2px 8px;font-size:10.5px;background:#2a6e54;border-color:#7ef2c8;" onclick="collectPastureAnimal('${an.uid}')">${prod.icon} 採收</button>` : ''}
          <button type="button" class="dg-btn" style="padding:2px 6px;font-size:10px;background:#592626;border-color:#c96e6e;color:#ffd6d6;" onclick="confirmSellPastureAnimal('${an.uid}')">💰 出售</button>
        </div>
      </div>
    </div>`;
  }).join('');

  const adoptCards = ANIMAL_CATALOG.map(sp => {
    const prod = INGREDIENT_BY_ID[sp.prodId];
    const full = hs.animals.length >= PASTURE_MAX_ANIMALS;
    const canGold = (G.gold || 0) >= sp.goldCost;
    const canCol = canAffordCost(sp.colCost);
    const ok = !full && canGold && canCol;
    return `<div style="background:rgba(24,18,14,0.72);border:1px solid #59442d;border-radius:8px;padding:7px;font-size:11px;">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px;">
        ${renderAnimalIcon(sp, 28)}
        <div>
          <strong style="color:#ffe49e;">${sp.name}</strong>
          <div style="color:#cbb18e;font-size:10px;">產出 ${prod.icon}${prod.name}（${formatDurationSec(sp.prodSec)}）</div>
        </div>
      </div>
      <div style="display:flex;gap:3px;flex-wrap:wrap;margin:3px 0;">
        <span style="padding:1px 6px;border-radius:999px;font-size:10.5px;border:1px solid ${canGold ? '#e5b24c' : '#a85050'};color:${canGold ? '#ffe9a8' : '#ffb8b8'};">💰 ${sp.goldCost}</span>
        ${sp.colCost ? formatCostBadges(sp.colCost) : ''}
      </div>
      <button type="button" class="dg-btn" style="padding:2px 8px;font-size:10.5px;${ok ? 'background:#2a6e54;border-color:#7ef2c8;' : 'opacity:0.55;'}" ${ok ? '' : 'disabled'} onclick="adoptPastureAnimal('${sp.id}')">${full ? '牧場已滿' : '領養'}</button>
    </div>`;
  }).join('');

  showModalHtml(`
    <div class="modal-header">
      <h2>🐾 奇幻牧場（${hs.animals.length}/${PASTURE_MAX_ANIMALS} 隻）</h2>
      <button class="close-btn" onclick="stopHsModalRefresh();closeModal()">關閉</button>
    </div>
    <div style="font-size:11.5px;color:#d9cca8;margin-bottom:6px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
      <span>餵食（優先扣小麥／香草，無則花 15💰）提速 1.5×；撫摸直接加速 +5 分鐘！</span>
      <span>金幣：<strong style="color:#ffe066;">💰 ${G.gold || 0}</strong></span>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">
      <button type="button" class="dg-btn" style="padding:4px 9px;font-size:11px;background:#2a6e54;border-color:#7ef2c8;" onclick="collectAllPastureAnimals()">✨ 一鍵全採收</button>
      <button type="button" class="dg-btn" style="padding:4px 9px;font-size:11px;background:#5c4318;border-color:#ffd885;" onclick="openFarmModal()">🌾 切換農田</button>
    </div>
    <div id="pastureAnimalsScroll" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:7px;max-height:190px;overflow-y:auto;margin-bottom:8px;">${animalCards || '<div style="color:#9e9285;font-size:12px;">尚未領養動物</div>'}</div>
    <h4 style="margin:6px 0 4px;color:#ffe08a;">🌟 領養新奇幻動物</h4>
    <div id="pastureAdoptScroll" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:6px;max-height:150px;overflow-y:auto;margin-bottom:8px;">${adoptCards}</div>
    <div style="font-size:11px;color:#cbb18e;"><strong>📦 食材庫存：</strong><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">${renderIngredientsBarHtml(hs)}</div></div>
  `);
  if (preserveScroll) {
    const nextAnimals = $('pastureAnimalsScroll');
    const nextAdopt = $('pastureAdoptScroll');
    if (nextAnimals) nextAnimals.scrollTop = prevAnimalsTop;
    if (nextAdopt) nextAdopt.scrollTop = prevAdoptTop;
    if (modalCard) modalCard.scrollTop = prevModalTop;
  }
  _hsModalTimer = setInterval(() => {
    if ($('modalBackdrop') && $('modalBackdrop').classList.contains('open')) openPastureModal();
    else stopHsModalRefresh();
  }, 4000);
}

function feedPastureAnimal(uid) {
  const hs = ensureHomesteadState();
  const an = hs && hs.animals.find(a => a.uid === uid);
  if (!an || an.fed) return;
  let usedText = '';
  if ((hs.ingredients.wheat || 0) > 0) { hs.ingredients.wheat--; usedText = '小麥×1'; }
  else if ((hs.ingredients.herb || 0) > 0) { hs.ingredients.herb--; usedText = '香草葉×1'; }
  else if ((G.gold || 0) >= 15) { G.gold -= 15; usedText = '飼料費 15💰'; }
  else {
    if (typeof showToast === 'function') showToast('沒有小麥／香草，且金幣不足 15💰 購買飼料！');
    return;
  }
  an.fed = true;
  an.mood = Math.min(100, (an.mood || 60) + 10);
  if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`🌾 已餵食「${an.name}」（消耗 ${usedText}），產出速度提升至 1.5×！`);
  openPastureModal();
}

function petPastureAnimal(uid) {
  const hs = ensureHomesteadState();
  const an = hs && hs.animals.find(a => a.uid === uid);
  if (!an || an.petted) return;
  an.petted = true;
  an.mood = Math.min(100, (an.mood || 60) + 12);
  an.accelSec = (an.accelSec || 0) + 300;
  if (typeof AudioSys !== 'undefined') AudioSys.sfxHeal();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`💗 撫摸了「${an.name}」！親密度上升，產出加速 +5 分鐘！`);
  openPastureModal();
}

function collectPastureAnimal(uid) {
  const hs = ensureHomesteadState();
  const an = hs && hs.animals.find(a => a.uid === uid);
  const prog = getAnimalProgress(an);
  if (!an || !prog.ready || !prog.species) return;
  const prod = INGREDIENT_BY_ID[prog.species.prodId];
  const bonus = ((an.mood || 0) >= 85 && Math.random() < 0.35) ? 1 : 0;
  const amt = 1 + bonus;
  hs.ingredients[prog.species.prodId] = (hs.ingredients[prog.species.prodId] || 0) + amt;
  an.lastProdAt = Date.now(); an.accelSec = 0; an.fed = false; an.petted = false;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`✨ 從「${an.name}」採收 ${prod.icon}${prod.name} ×${amt}${bonus ? '（高親密加產+1！）' : ''}！`);
  updateHomesteadHud();
  openPastureModal();
}

function collectAllPastureAnimals() {
  const hs = ensureHomesteadState();
  const gained = {};
  let cnt = 0;
  hs.animals.forEach(an => {
    const prog = getAnimalProgress(an);
    if (!prog.ready || !prog.species) return;
    const amt = 1 + (((an.mood || 0) >= 85 && Math.random() < 0.35) ? 1 : 0);
    hs.ingredients[prog.species.prodId] = (hs.ingredients[prog.species.prodId] || 0) + amt;
    gained[prog.species.prodId] = (gained[prog.species.prodId] || 0) + amt;
    an.lastProdAt = Date.now(); an.accelSec = 0; an.fed = false; an.petted = false;
    cnt++;
  });
  if (cnt > 0) {
    const summary = Object.entries(gained).map(([k, v]) => `${INGREDIENT_BY_ID[k].icon}${INGREDIENT_BY_ID[k].name}×${v}`).join('、');
    if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
    if (typeof persist === 'function') persist();
    if (typeof showToast === 'function') showToast(`✨ 一次採收 ${cnt} 隻：${summary}！`);
    updateHomesteadHud();
  }
  openPastureModal();
}

function adoptPastureAnimal(typeId) {
  const hs = ensureHomesteadState();
  const sp = ANIMAL_BY_ID[typeId];
  if (!hs || !sp) return;
  if (hs.animals.length >= PASTURE_MAX_ANIMALS) return;
  if ((G.gold || 0) < sp.goldCost || !canAffordCost(sp.colCost)) return;
  G.gold -= sp.goldCost;
  if (sp.colCost) payCost(sp.colCost);
  const sameCnt = hs.animals.filter(a => a.typeId === typeId).length + 1;
  hs.animals.push({
    uid: `an_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    typeId,
    name: `${sp.name} #${sameCnt}`,
    lastProdAt: Date.now(), accelSec: 0, fed: false, petted: false, mood: 60
  });
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxWin) AudioSys.sfxWin();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`🎉 成功領養「${sp.name}」！牠已經在牧場裡快樂散步囉！`);
  updateHomesteadHud();
  openPastureModal();
}

function getPastureAnimalSellPrice(typeId) {
  const sp = ANIMAL_BY_ID[typeId];
  return sp ? Math.max(10, Math.round((sp.goldCost || 100) * 0.5)) : 50;
}

function confirmSellPastureAnimal(uid) {
  stopHsModalRefresh();
  const hs = ensureHomesteadState();
  const an = hs && hs.animals.find(a => a.uid === uid);
  if (!an) return;
  const sp = ANIMAL_BY_ID[an.typeId];
  const price = getPastureAnimalSellPrice(an.typeId);
  const prog = getAnimalProgress(an);
  const warnReady = prog.ready ? `<div style="margin-top:6px;padding:5px 8px;border-radius:6px;background:rgba(120,80,20,0.35);border:1px solid #f5be48;color:#ffe699;font-size:11.5px;">⚠️ 此動物目前有尚未採收的產物，出售後將一併放棄。</div>` : '';
  showModalHtml(`
    <div class="modal-header">
      <h2>💰 確認出售牧場動物</h2>
      <button class="close-btn" onclick="openPastureModal()">返回</button>
    </div>
    <div style="display:flex;align-items:center;gap:12px;padding:10px;border-radius:8px;background:rgba(28,18,12,0.75);border:1px solid #6b4b24;margin-bottom:10px;">
      ${sp ? renderAnimalIcon(sp, 44) : ''}
      <div style="font-size:12.5px;line-height:1.5;">
        <div>確定要出售 <strong style="color:#ffe49e;">${an.name}</strong> 嗎？</div>
        <div style="color:#cbb18e;font-size:11.5px;">親密度：${Math.min(100, an.mood || 60)}/100｜可獲得：<strong style="color:#ffe066;">💰 ${price} 金幣</strong></div>
      </div>
    </div>
    <div style="font-size:11.5px;color:#d6baba;">※ 出售後無法復原（不含當初領養消耗的家園收集物）。</div>
    ${warnReady}
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
      <button type="button" class="dg-btn" onclick="openPastureModal()">取消</button>
      <button type="button" class="dg-btn" style="background:#7a2626;border-color:#ff8f8f;color:#fff;" onclick="sellPastureAnimal('${an.uid}')">💰 確認出售 (+${price})</button>
    </div>
  `);
}

function sellPastureAnimal(uid) {
  const hs = ensureHomesteadState();
  if (!hs) return;
  const idx = hs.animals.findIndex(a => a.uid === uid);
  if (idx < 0) return;
  const an = hs.animals[idx];
  const price = getPastureAnimalSellPrice(an.typeId);
  hs.animals.splice(idx, 1);
  G.gold = (G.gold || 0) + price;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof updateTopHud === 'function') updateTopHud();
  if (typeof showToast === 'function') showToast(`💰 已出售「${an.name}」，獲得 ${price} 金幣！`);
  updateHomesteadHud();
  openPastureModal();
}

/* ============================================================
   5. 公會「家園裝飾兌換 ＆ 收集圖鑑」彈窗
   ============================================================ */
function openHomesteadGuildModal(tab = 'furniture') {
  const hs = ensureHomesteadState();
  const discoveredCount = FURNITURE_CATALOG.filter(f => hs.discoveredFurniture.includes(f.id)).length;
  const colFoundCount = HOMESTEAD_COLLECTIBLES.filter(c => (hs.collectibles[c.id] || 0) > 0).length;

  const myColBar = HOMESTEAD_COLLECTIBLES.map(c =>
    `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,0.35);border:1px solid ${c.color};font-size:11px;color:${c.color};">${renderCollectibleIcon(c.id, 14)} ${c.name} ×<strong style="color:#fff;">${hs.collectibles[c.id] || 0}</strong></span>`
  ).join(' ');

  let bodyHtml = '';
  if (tab === 'furniture') {
    bodyHtml = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;max-height:320px;overflow-y:auto;">
      ${FURNITURE_CATALOG.map(f => {
        const owned = hs.furnitureCounts[f.id] || 0;
        const ok = canAffordCost(f.cost);
        return `<div style="background:rgba(28,18,12,0.72);border:1px solid #6b4b24;border-radius:8px;padding:8px;display:flex;gap:8px;align-items:center;">
          <img src="${getFurnitureIconSrc(f.id)}" width="44" height="37" style="image-rendering:pixelated;object-fit:contain;background:rgba(255,255,255,0.06);border-radius:6px;padding:2px;flex-shrink:0;" alt="" onerror="this.onerror=null;this.src=getFurnitureIconDataUrl('${f.id}');">
          <div style="flex:1;min-width:0;font-size:11px;">
            <div style="display:flex;justify-content:space-between;gap:4px;">
              <strong style="color:#ffe49e;">${f.name}</strong>
              <span style="color:#9ad4c4;">持有 ${owned}</span>
            </div>
            <div style="color:#cbb18e;margin:2px 0;">${f.cat}・${f.rarity}｜${f.desc}</div>
            <div style="display:flex;flex-wrap:wrap;gap:3px;margin:4px 0;">${formatCostBadges(f.cost)}</div>
            <button type="button" class="dg-btn" style="padding:3px 9px;font-size:11px;${ok ? 'background:#2a6e54;border-color:#7ef2c8;' : 'opacity:0.55;'}" ${ok ? '' : 'disabled'} onclick="exchangeHomesteadFurniture('${f.id}')">✨ 兌換 1 件</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  } else if (tab === 'themes') {
    const renderThemeGroup = (title, list, kind) => `
      <h4 style="margin:6px 0;color:#ffe08a;">${title}</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin-bottom:8px;">
        ${list.map(t => {
          const unlocked = !t.cost || hs.unlockedThemes.includes(t.id);
          const ok = canAffordCost(t.cost);
          const swatch = kind === 'floor' ? t.base : t.top;
          return `<div style="background:rgba(28,18,12,0.72);border:1px solid #6b4b24;border-radius:8px;padding:8px;display:flex;gap:8px;align-items:center;">
            <div style="width:36px;height:36px;border-radius:6px;background:${swatch};border:2px solid ${kind === 'floor' ? t.seam : t.beam};flex-shrink:0;"></div>
            <div style="flex:1;font-size:11px;">
              <strong style="color:#ffe49e;">${t.name}</strong>
              <div style="margin:4px 0;display:flex;flex-wrap:wrap;gap:3px;">${unlocked ? '<span style="color:#7ef2c8;">✅ 已解鎖（可在家中佈置切換）</span>' : formatCostBadges(t.cost)}</div>
              ${unlocked ? '' : `<button type="button" class="dg-btn" style="padding:3px 9px;font-size:11px;${ok ? 'background:#2a6e54;border-color:#7ef2c8;' : 'opacity:0.55;'}" ${ok ? '' : 'disabled'} onclick="exchangeHomesteadTheme('${kind}','${t.id}')">解鎖主題</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>`;
    bodyHtml = `<div style="max-height:320px;overflow-y:auto;">${renderThemeGroup('🪵 室內地板樣式', HOME_FLOOR_THEMES, 'floor')}${renderThemeGroup('🧱 室內牆紙樣式', HOME_WALL_THEMES, 'wall')}</div>`;
  } else {
    bodyHtml = `<div style="max-height:320px;overflow-y:auto;">
      <div style="margin-bottom:8px;padding:8px;border-radius:8px;background:rgba(40,65,95,0.35);border:1px solid #6fa6d9;font-size:12px;">
        📖 <strong>家飾收集進度：</strong><strong style="color:#ffe066;">${discoveredCount} / ${FURNITURE_CATALOG.length}</strong>（${Math.round(discoveredCount / FURNITURE_CATALOG.length * 100)}%）　｜　
        <strong>收集物種類：</strong><strong style="color:#7ef2c8;">${colFoundCount} / ${HOMESTEAD_COLLECTIBLES.length}</strong>
      </div>
      <h4 style="margin:6px 0;color:#ffe08a;">🎒 地下城家園收集物來源</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin-bottom:10px;">
        ${HOMESTEAD_COLLECTIBLES.map(c => {
          const cnt = hs.collectibles[c.id] || 0;
          return `<div style="background:rgba(28,18,12,0.72);border:1px solid ${cnt > 0 ? c.color : '#4d3b2c'};border-radius:7px;padding:6px;font-size:11px;opacity:${cnt > 0 ? 1 : 0.72};">
            <strong style="color:${c.color};display:inline-flex;align-items:center;gap:4px;">${renderCollectibleIcon(c.id, 16)} ${c.name}</strong> <span style="color:#fff;">×${cnt}</span>
            <div style="color:#cbb18e;margin-top:2px;">${c.rarity}｜${c.source}</div>
          </div>`;
        }).join('')}
      </div>
      <h4 style="margin:6px 0;color:#ffe08a;">🛋️ 家飾收藏圖鑑</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px;">
        ${FURNITURE_CATALOG.map(f => {
          const disc = hs.discoveredFurniture.includes(f.id);
          const cnt = hs.furnitureCounts[f.id] || 0;
          return `<div style="background:rgba(28,18,12,0.72);border:1px solid ${disc ? '#c9933b' : '#3d2f24'};border-radius:7px;padding:6px;text-align:center;font-size:11px;">
            <img src="${getFurnitureIconSrc(f.id)}" width="40" height="34" style="image-rendering:pixelated;object-fit:contain;${disc ? '' : 'filter:brightness(0) opacity(0.35);'}" alt="" onerror="this.onerror=null;this.src=getFurnitureIconDataUrl('${f.id}');">
            <div style="font-weight:700;color:${disc ? '#ffe49e' : '#8a7c70'};">${disc ? f.name : '？？？'}</div>
            <div style="color:#9ad4c4;font-size:10px;">${disc ? `擁有 ×${cnt}` : f.rarity}</div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  const backBtn = (MODE === 'town')
    ? `<button type="button" class="dg-btn" onclick="openGuildModal(TOWN_NPCS.find(n=>n.id==='npc_guild'))">← 返回公會</button>`
    : '';

  showModalHtml(`
    <div class="modal-header">
      <h2>🏡 家園裝飾兌換與收集圖鑑</h2>
      <div style="display:flex;gap:6px;">${backBtn}<button class="close-btn" onclick="closeModal()">關閉</button></div>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">${myColBar}</div>
    <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
      <button type="button" class="dg-btn" style="${tab === 'furniture' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openHomesteadGuildModal('furniture')">🛋️ 兌換家飾</button>
      <button type="button" class="dg-btn" style="${tab === 'themes' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openHomesteadGuildModal('themes')">🎨 地板／牆紙</button>
      <button type="button" class="dg-btn" style="${tab === 'codex' ? 'border-color:#ffe066;background:#6e4e18;' : ''}" onclick="openHomesteadGuildModal('codex')">📖 收集圖鑑 (${discoveredCount}/${FURNITURE_CATALOG.length})</button>
    </div>
    ${bodyHtml}
  `);
}

function openHomesteadCodexModal() {
  return openHomesteadGuildModal('codex');
}

function showModalHtml(html) {
  if (typeof openModal === 'function') openModal(html);
}

function exchangeHomesteadFurniture(id) {
  const f = FURNITURE_BY_ID[id];
  const hs = ensureHomesteadState();
  if (!f || !hs) return;
  if (!canAffordCost(f.cost)) {
    if (typeof showToast === 'function') showToast('收集物不足，請前往地下城蒐集！');
    return;
  }
  payCost(f.cost);
  hs.furnitureCounts[id] = (hs.furnitureCounts[id] || 0) + 1;
  if (!hs.discoveredFurniture.includes(id)) hs.discoveredFurniture.push(id);
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`✨ 成功兌換「${f.name}」！可回家進入佈置模式擺放。`);
  openHomesteadGuildModal('furniture');
}

function exchangeHomesteadTheme(kind, id) {
  const list = kind === 'floor' ? HOME_FLOOR_THEMES : HOME_WALL_THEMES;
  const t = list.find(x => x.id === id);
  const hs = ensureHomesteadState();
  if (!t || !hs) return;
  if (t.cost && !canAffordCost(t.cost)) {
    if (typeof showToast === 'function') showToast('收集物不足！');
    return;
  }
  if (t.cost) payCost(t.cost);
  if (!hs.unlockedThemes.includes(id)) hs.unlockedThemes.push(id);
  if (kind === 'floor') hs.floorTheme = id;
  else hs.wallTheme = id;
  if (typeof AudioSys !== 'undefined' && AudioSys.sfxChest) AudioSys.sfxChest();
  if (typeof persist === 'function') persist();
  if (typeof showToast === 'function') showToast(`🎨 已解鎖並套用「${t.name}」！`);
  openHomesteadGuildModal('themes');
}

/* ============================================================
   6. 控制綁定（鍵盤、虛擬類比搖桿、點擊移動／點擊網格自由佈置）
   ============================================================ */
(function bindHomesteadControls() {
  window.addEventListener('keydown', (e) => {
    if (MODE !== 'homestead' && MODE !== 'home') return;
    hsKeys[e.code] = true;
    const modalOpen = $('modalBackdrop') && $('modalBackdrop').classList.contains('open');
    if (modalOpen) return;
    if (e.code === 'KeyE' || e.code === 'Enter') triggerHomesteadInteract();
    else if (e.code === 'KeyR' && MODE === 'home' && HS && HS.editMode) { e.preventDefault(); rotateHomeFurnitureDir(); }
    else if (e.code === 'Space' && HS) { e.preventDefault(); HS.player.running = !HS.player.running; updateHomesteadHud(); }
  });
  window.addEventListener('keyup', (e) => { hsKeys[e.code] = false; });

  window.addEventListener('DOMContentLoaded', () => {
    const cvs = $('gameCanvas');
    if (cvs) {
      const toSceneCoords = (clientX, clientY) => {
        const rect = cvs.getBoundingClientRect();
        const nx = (clientX - rect.left) / Math.max(1, rect.width);
        const ny = (clientY - rect.top) / Math.max(1, rect.height);
        const fx = (MODE === 'home' && HS && HS.editMode) ? HS_W / 2 : (HS ? HS.player.x : HS_W / 2);
        const fy = (MODE === 'home' && HS && HS.editMode) ? HS_H / 2 : (HS ? HS.player.y : HS_H / 2);
        const fz = (MODE === 'home' && HS && !HS.editMode) ? HOME_WALK_ZOOM : 1.0;
        const cam = getHsCamera(cvs, fx, fy, fz);
        return { x: (cam.camX - cam.visW / 2) + nx * cam.visW, y: (cam.camY - cam.visH / 2) + ny * cam.visH };
      };

      cvs.addEventListener('pointermove', (e) => {
        if (MODE !== 'home' || !HS || !HS.editMode) return;
        const pt = toSceneCoords(e.clientX, e.clientY);
        const gx = Math.floor((pt.x - HOME_ROOM_X) / HOME_CELL_W);
        const gy = Math.floor((pt.y - HOME_ROOM_Y) / HOME_CELL_H);
        HS.hoverCell = (gx >= 0 && gx < HOME_COLS && gy >= 0 && gy < HOME_ROWS) ? { gx, gy } : null;
      });

      cvs.addEventListener('pointerdown', (e) => {
        if ((MODE !== 'homestead' && MODE !== 'home') || !HS) return;
        const pt = toSceneCoords(e.clientX, e.clientY);
        if (MODE === 'home' && HS.editMode) {
          const gx = Math.floor((pt.x - HOME_ROOM_X) / HOME_CELL_W);
          const gy = Math.floor((pt.y - HOME_ROOM_Y) / HOME_CELL_H);
          if (gx < 0 || gx >= HOME_COLS || gy < 0 || gy >= HOME_ROWS) return;
          if (isHomeCellReserved(gx, gy)) {
            if (typeof showToast === 'function') showToast('這裡是床鋪／灶台／門口保留區，不能擺放家具喔！');
            return;
          }
          const hs = ensureHomesteadState();
          // 若點擊位置已有家具：支援多格家具（例如 2×1 長餐桌點任一格都可選中）
          const selMeta = HS.selectedFurnId ? FURNITURE_BY_ID[HS.selectedFurnId] : null;
          const existingIdx = hs.placedFurniture.findIndex(p => {
            if (!doesFurnOccupyCell(p, gx, gy)) return false;
            const em = FURNITURE_BY_ID[p.id];
            if (!selMeta) return true; // 收回模式：優先收回任意
            return em && em.layer === selMeta.layer;
          });
          if (!HS.selectedFurnId) {
            if (existingIdx >= 0) {
              const removed = hs.placedFurniture.splice(existingIdx, 1)[0];
              if (typeof persist === 'function') persist();
              if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
              if (typeof showToast === 'function') showToast(`已收回「${(FURNITURE_BY_ID[removed.id] || {}).name || '家具'}」`);
              renderHomeEditTray();
            }
            return;
          }
          if (existingIdx >= 0) {
            const existing = hs.placedFurniture[existingIdx];
            if (existing.id === HS.selectedFurnId) {
              // 點擊已擺放的同款家具 → 原地旋轉 90°（多格家具自動檢查旋轉後空間）
              const nextDir = ((existing.dir || 0) + 1) % 4;
              const rotChk = canPlaceFurnitureAt(hs, existing.id, existing.gx, existing.gy, nextDir, existing.uid);
              if (!rotChk.ok) {
                if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
                if (typeof showToast === 'function') showToast(`無法旋轉：${rotChk.reason}`);
                return;
              }
              existing.dir = nextDir;
              HS.selectedFurnDir = existing.dir;
              if (typeof persist === 'function') persist();
              if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
              renderHomeEditTray();
              return;
            }
            hs.placedFurniture.splice(existingIdx, 1);
          }
          const placeChk = canPlaceFurnitureAt(hs, HS.selectedFurnId, gx, gy, HS.selectedFurnDir || 0);
          if (!placeChk.ok) {
            if (typeof AudioSys !== 'undefined') AudioSys.sfxWrong();
            if (typeof showToast === 'function') showToast(placeChk.reason);
            return;
          }
          if (getUnplacedCount(HS.selectedFurnId) <= 0) {
            if (typeof showToast === 'function') showToast('倉庫中已沒有多餘的這件家飾！可至公會兌換更多。');
            return;
          }
          hs.placedFurniture.push({ uid: `f_${Date.now()}_${Math.floor(Math.random() * 999)}`, id: HS.selectedFurnId, gx, gy, dir: HS.selectedFurnDir || 0 });
          if (typeof persist === 'function') persist();
          if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
          renderHomeEditTray();
          return;
        }
        HS.target = { x: Math.max(14, Math.min(HS_W - 14, pt.x)), y: Math.max(18, Math.min(HS_H - 14, pt.y)) };
      });
    }

    if ($('btnHsExit'))      $('btnHsExit').onclick = () => {
      if (MODE === 'home') enterHomestead({ x: 166, y: 222, dir: 'down' });
      else if (typeof enterTown === 'function') enterTown({ x: 38, y: 178, dir: 'right' });
    };
    if ($('btnHsInteract'))  $('btnHsInteract').onclick = () => triggerHomesteadInteract();
    if ($('btnHsRun'))       $('btnHsRun').onclick = () => { if (HS) { HS.player.running = !HS.player.running; updateHomesteadHud(); } };
    if ($('btnHomeEdit'))    $('btnHomeEdit').onclick = () => toggleHomeEditMode();
    if ($('btnHomeCodex'))   $('btnHomeCodex').onclick = () => openHomesteadCodexModal();
    if ($('btnHsFarm'))      $('btnHsFarm').onclick = () => openFarmModal();
    if ($('btnHsPasture'))   $('btnHsPasture').onclick = () => openPastureModal();

    // 莊園／室內虛擬類比搖桿
    const zone = $('hsJoystickZone');
    if (zone) {
      const base = zone.querySelector('.vjoy-base');
      const knob = zone.querySelector('.vjoy-knob');
      if (base && knob) {
        let activePointerId = null;
        let cachedCx = 0, cachedCy = 0, cachedMax = 30;
        let isSprinting = false;
        const resetStick = () => {
          activePointerId = null; isSprinting = false;
          base.classList.remove('dragging', 'sprinting');
          knob.style.transform = 'translate3d(0,0,0)';
          hsJoy.active = false; hsJoy.dx = 0; hsJoy.dy = 0; hsJoy.sprinting = false;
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
          knob.style.transform = `translate3d(${drawDx.toFixed(1)}px,${drawDy.toFixed(1)}px,0)`;
          const pullRatio = dist / cachedMax;
          if (pullRatio < 0.14 || dist < 0.001) {
            isSprinting = false; base.classList.remove('sprinting');
            hsJoy.active = false; hsJoy.dx = 0; hsJoy.dy = 0; hsJoy.sprinting = false;
          } else {
            if (!isSprinting && pullRatio >= 0.86) isSprinting = true;
            else if (isSprinting && pullRatio < 0.74) isSprinting = false;
            base.classList.toggle('sprinting', isSprinting);
            hsJoy.active = true; hsJoy.dx = dx / dist; hsJoy.dy = dy / dist; hsJoy.sprinting = isSprinting;
          }
        };
        base.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
        base.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
        base.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
        base.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          if (activePointerId !== null) return;
          activePointerId = e.pointerId; cacheGeom(); base.classList.add('dragging');
          try { base.setPointerCapture(e.pointerId); } catch {}
          updateStick(e.clientX, e.clientY);
        });
        base.addEventListener('pointermove', e => {
          if (activePointerId !== e.pointerId) return;
          e.preventDefault(); e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        });
        const endStick = e => {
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
