// === [模組 2] 16 分區高解析度串流大地圖 (GBA 紅藍寶石比例 × 嚴格置中對齊) ===
'use strict';

/* ============================================================
   1. 16 分區 (4×4) 高細節大世界規格與外掛貼圖路徑
   ============================================================ */
const WM_VIEW_W = 960;               // 遊戲主畫布原生寬度
const WM_VIEW_H = 540;               // 遊戲主畫布原生高度
const WM_TILE = 32;                  // 32×32 高細節瓦片（對齊 30×40 主角 ≈ 1×1.25 格，符合紅藍寶石比例）

const WM_SEC_COLS_TILES = 32;        // 單一分區寬：32 * 32 = 1024px（偶數格，中線嚴格在 16.0）
const WM_SEC_ROWS_TILES = 20;        // 單一分區高：20 * 32 = 640px（偶數格，中線嚴格在 10.0）
const WM_ROAD_COL_CENTER = 16;       // 縱向 2 格道路 (15, 16) 的精準中心線
const WM_ROAD_ROW_CENTER = 10;       // 橫向 2 格道路 (9, 10) 的精準中心線

const WM_SEC_W = WM_SEC_COLS_TILES * WM_TILE; // 1024px
const WM_SEC_H = WM_SEC_ROWS_TILES * WM_TILE; // 640px

const WM_GRID_X = 4;
const WM_GRID_Y = 4;
const WM_W = WM_GRID_X * WM_SEC_W;   // 總寬 4096px
const WM_H = WM_GRID_Y * WM_SEC_H;   // 總高 2560px

const WM_STREAM_LOAD_DIST = 680;     // 接近分區邊界 <= 680px 預載並顯示
const WM_STREAM_UNLOAD_DIST = 1100;  // 遠離超過 1100px 自動釋放離屏畫布快取

const WORLD_EXTERNAL_ASSETS = {
  baseDir: './assets/world_map/',
  sectors: {},
  landmarks: {
    town: 'town.png',
    dg1:  'dg1.png',
    dg2:  'dg2.png',
    dg3:  'dg3.png',
    dg4:  'dg4.png',
    dg5:  'dg5.png',
    dg6:  'dg6.png',
    dg7:  'dg7.png',
    dg8:  'dg8.png'
  },
  tiles: {
    ocean: null, water: null, beach: null, plain: null, forest: null,
    swamp: null, mountain: null, snow: null, volcano: null, desert: null,
    steam: null, ruins: null, void: null
  }
};

const _wmAssetCache = {};
function getWorldAsset(filename) {
  if (!filename) return null;
  if (_wmAssetCache[filename]) return _wmAssetCache[filename];
  const img = new Image();
  const rec = { img, ready: false, failed: false };
  img.onload = () => { rec.ready = true; };
  img.onerror = () => { rec.failed = true; };
  img.src = WORLD_EXTERNAL_ASSETS.baseDir + filename;
  _wmAssetCache[filename] = rec;
  return rec;
}

// 復用商店介面 shardIconHtml 產出 SVG 貼圖快取
const _wmShardImgCache = {};
function getShopShardImage(rarityKey = 'legend') {
  if (_wmShardImgCache[rarityKey]) return _wmShardImgCache[rarityKey];
  const rec = { img: new Image(), ready: false, failed: false };
  if (typeof shardIconHtml === 'function') {
    let svg = shardIconHtml(rarityKey, 24);
    if (!svg.includes('xmlns=')) {
      svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    }
    rec.img.onload = () => { rec.ready = true; };
    rec.img.onerror = () => { rec.failed = true; };
    rec.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  } else {
    rec.failed = true;
  }
  _wmShardImgCache[rarityKey] = rec;
  return rec;
}
['common', 'fine', 'rare', 'epic', 'legend'].forEach(getShopShardImage);

/* ============================================================
   2. 16 個固定分區定義（所有地標嚴格對齊道路正中線）
   ============================================================ */
function sectorCenterPos(gx, gy, offTileX = 0, offTileY = 0) {
  return {
    x: Math.round((gx * WM_SEC_COLS_TILES + WM_ROAD_COL_CENTER + offTileX) * WM_TILE),
    y: Math.round((gy * WM_SEC_ROWS_TILES + WM_ROAD_ROW_CENTER + offTileY) * WM_TILE)
  };
}

const WM_SECTORS_DEF = [
  // Row 0: 北方山脈高地帶
  { id: 'sec_0_0', gx: 0, gy: 0, biome: 'snow',     name: '霜雪山嶺',     dgId: 6,    dgPos: sectorCenterPos(0, 0, 0, -0.5) },
  { id: 'sec_1_0', gx: 1, gy: 0, biome: 'volcano',  name: '熔岩火山脊',   dgId: 7,    dgPos: sectorCenterPos(1, 0, 0, -0.5) },
  { id: 'sec_2_0', gx: 2, gy: 0, biome: 'mountain', name: '雙瀑高地峽谷', dgId: null, dgPos: null },
  { id: 'sec_3_0', gx: 3, gy: 0, biome: 'void',     name: '虛空終焉高台', dgId: 8,    dgPos: sectorCenterPos(3, 0, 0, -0.5) },

  // Row 1: 中北沼澤、古林、護城河主城與急流溪谷
  { id: 'sec_0_1', gx: 0, gy: 1, biome: 'swamp',    name: '迷霧沼澤林',   dgId: 2,    dgPos: sectorCenterPos(0, 1, 0, -0.5) },
  { id: 'sec_1_1', gx: 1, gy: 1, biome: 'forest',   name: '古林遺跡高地', dgId: null, dgPos: null },
  { id: 'sec_2_1', gx: 2, gy: 1, biome: 'town',     name: '艾瑟利亞城區', dgId: null, dgPos: null },
  { id: 'sec_3_1', gx: 3, gy: 1, biome: 'steam',    name: '急流蒸氣溪谷', dgId: 5,    dgPos: sectorCenterPos(3, 1, 0, -0.5) },

  // Row 2: 中南草原、翡翠平原、古神殿與黃沙峽谷
  { id: 'sec_0_2', gx: 0, gy: 2, biome: 'plain',    name: '微風草原村郊', dgId: 1,    dgPos: sectorCenterPos(0, 2, 0, -0.5) },
  { id: 'sec_1_2', gx: 1, gy: 2, biome: 'plain',    name: '翡翠平原湖畔', dgId: null, dgPos: null },
  { id: 'sec_2_2', gx: 2, gy: 2, biome: 'ruins',    name: '古代神殿遺跡', dgId: null, dgPos: null },
  { id: 'sec_3_2', gx: 3, gy: 2, biome: 'mountain', name: '黃沙遺跡峽谷', dgId: null, dgPos: null },

  // Row 3: 最南端海濱、灣岸、孤島大湖與熾熱沙漠
  { id: 'sec_0_3', gx: 0, gy: 3, biome: 'beach',    name: '陽光棕櫚海濱', dgId: 3,    dgPos: sectorCenterPos(0, 3, 0, -0.5) },
  { id: 'sec_1_3', gx: 1, gy: 3, biome: 'beach',    name: '碧藍灣岸小徑', dgId: null, dgPos: null },
  { id: 'sec_2_3', gx: 2, gy: 3, biome: 'bay',      name: '深海灣孤島',   dgId: null, dgPos: null },
  { id: 'sec_3_3', gx: 3, gy: 3, biome: 'desert',   name: '熾熱流沙沙漠', dgId: 4,    dgPos: sectorCenterPos(3, 3, 0, -0.5) }
];

// 艾瑟利亞城鎮嚴格對齊 sec_2_1 道路正中線（大門朝向下方廣場）
const WM_TOWN_POS = { ...sectorCenterPos(2, 1, 0, -0.6), name: '艾瑟利亞城鎮' };

function getWmDungeonPos(d) {
  const sec = WM_SECTORS_DEF.find(s => s.dgId === d.id);
  return (sec && sec.dgPos) ? sec.dgPos : { x: WM_TOWN_POS.x, y: WM_TOWN_POS.y + 96 };
}

// GBA 紅藍寶石高彩度自然色盤（柔和統一，無突兀色塊）
const WM_BIOME_PALETTES = {
  ocean:    { base: '#2474b5', dark: '#1b5a91', light: '#479de0', spec: '#a8e2ff', road: '#d9c398', cliff: '#7a5838' },
  water:    { base: '#3490d6', dark: '#2472b3', light: '#68b9f2', spec: '#d6f2ff', road: '#d9c398', cliff: '#7a5838' },
  beach:    { base: '#ebd896', dark: '#d6be76', light: '#f7eac0', spec: '#fff8de', road: '#d6b672', cliff: '#a67b46' },
  plain:    { base: '#78c996', dark: '#5cb07d', light: '#9ae0b2', spec: '#bdf2ce', road: '#dec99e', cliff: '#8f6342' },
  town:     { base: '#7ac78c', dark: '#5fa871', light: '#99dea8', spec: '#c2f2cc', road: '#dfd2b8', cliff: '#7a7582' },
  forest:   { base: '#57a872', dark: '#3e8a58', light: '#75c48e', spec: '#9de0b2', road: '#cfb482', cliff: '#755333' },
  swamp:    { base: '#4f8576', dark: '#39665a', light: '#6ba393', spec: '#8fc2b3', road: '#a89a7a', cliff: '#4a5746' },
  mountain: { base: '#c49664', dark: '#a67847', light: '#dba974', spec: '#f0c899', road: '#e6caa0', cliff: '#7d4d2a' },
  snow:     { base: '#dfeff7', dark: '#c2dce8', light: '#f2faff', spec: '#ffffff', road: '#b0cadb', cliff: '#6b879c' },
  volcano:  { base: '#5c3830', dark: '#452720', light: '#754940', spec: '#ff7b3b', road: '#8c5a48', cliff: '#331914' },
  steam:    { base: '#87725c', dark: '#6e5a46', light: '#a18b73', spec: '#e3b064', road: '#c4a67d', cliff: '#4d3b2c' },
  ruins:    { base: '#829e74', dark: '#67825a', light: '#9eb890', spec: '#c4d9b8', road: '#c9bfaa', cliff: '#635d52' },
  bay:      { base: '#73c48e', dark: '#56a672', light: '#93dea9', spec: '#baf2ca', road: '#dec592', cliff: '#7a5838' },
  desert:   { base: '#e8c674', dark: '#d1ac58', light: '#f5db98', spec: '#fff0c2', road: '#cfa255', cliff: '#9c6b32' },
  void:     { base: '#382752', dark: '#281b3d', light: '#4d376e', spec: '#c285ff', road: '#695287', cliff: '#1c112e' }
};

function wmHash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function getSectorAtWorldPos(wx, wy) {
  const gx = Math.max(0, Math.min(WM_GRID_X - 1, Math.floor(wx / WM_SEC_W)));
  const gy = Math.max(0, Math.min(WM_GRID_Y - 1, Math.floor(wy / WM_SEC_H)));
  return WM_SECTORS_DEF[gy * WM_GRID_X + gx];
}

function distToSectorBounds(pxPos, pyPos, sec) {
  const x0 = sec.gx * WM_SEC_W, x1 = x0 + WM_SEC_W;
  const y0 = sec.gy * WM_SEC_H, y1 = y0 + WM_SEC_H;
  const dx = Math.max(x0 - pxPos, 0, pxPos - x1);
  const dy = Math.max(y0 - pyPos, 0, pyPos - y1);
  return Math.hypot(dx, dy);
}

/* ============================================================
   3. 瓦片地形分類、障礙物單一來源與四點腳底碰撞箱
   ============================================================ */
function getWorldTileInfo(tx, ty) {
  const totalCols = WM_GRID_X * WM_SEC_COLS_TILES;
  const totalRows = WM_GRID_Y * WM_SEC_ROWS_TILES;

  if (tx <= 1 || tx >= totalCols - 2 || ty <= 1 || ty >= totalRows - 2) {
    return { type: 'ocean', solid: true, biome: 'ocean' };
  }
  if (ty >= totalRows - 3 && tx < totalCols - WM_SEC_COLS_TILES) {
    return { type: 'ocean', solid: true, biome: 'ocean' };
  }

  const gx = Math.floor(tx / WM_SEC_COLS_TILES);
  const gy = Math.floor(ty / WM_SEC_ROWS_TILES);
  const rx = tx % WM_SEC_COLS_TILES;
  const ry = ty % WM_SEC_ROWS_TILES;
  const sec = WM_SECTORS_DEF[gy * WM_GRID_X + gx];
  const biome = sec ? sec.biome : 'plain';

  // 嚴格對稱的 2 格寬十字主幹道（rx: 15,16 中心=16.0；ry: 9,10 中心=10.0）
  const onHRoad = (ry === WM_ROAD_ROW_CENTER - 1 || ry === WM_ROAD_ROW_CENTER);
  const onVRoad = (rx === WM_ROAD_COL_CENTER - 1 || rx === WM_ROAD_COL_CENTER);

  const wx = (tx + 0.5) * WM_TILE;
  const wy = (ty + 0.5) * WM_TILE;
  const nearTown = Math.hypot(wx - WM_TOWN_POS.x, wy - WM_TOWN_POS.y) < 126;
  const nearDg = (sec && sec.dgPos && Math.hypot(wx - sec.dgPos.x, wy - sec.dgPos.y) < 104);

  let isWater = false;
  let isCliff = false;

  if (biome === 'town') {
    const inMoatOuter = (rx >= 6 && rx <= 25 && ry >= 3 && ry <= 16);
    const inMoatInner = (rx >= 8 && rx <= 23 && ry >= 5 && ry <= 14);
    if (inMoatOuter && !inMoatInner) isWater = true;
  } else if (biome === 'swamp') {
    if (((rx >= 4 && rx <= 11 && ry >= 3 && ry <= 7) || (rx >= 20 && rx <= 27 && ry >= 12 && ry <= 16) || (rx >= 4 && rx <= 11 && ry >= 12 && ry <= 16)) && !nearDg) {
      isWater = true;
    }
  } else if (biome === 'steam') {
    if (((rx >= 5 && rx <= 10) || (rx >= 21 && rx <= 26)) && ry >= 3 && ry <= 16 && !nearDg) {
      isWater = true;
    }
  } else if (biome === 'bay') {
    const distCenter = Math.hypot(rx - 15.5, ry - 9.5);
    if (distCenter > 4.6 && distCenter < 10.5) isWater = true;
  } else if (biome === 'plain' && gx === 1 && gy === 2) {
    if (rx >= 20 && rx <= 27 && ry >= 3 && ry <= 7) isWater = true;
  } else if (gy === 0) {
    if ((ry === 4 || ry === 15) && !nearDg) isCliff = true;
  } else if (biome === 'mountain' && gx === 3 && gy === 2) {
    if (ry === 5 || ry === 14) isCliff = true;
  }

  if (onHRoad || onVRoad) {
    if (isWater) return { type: 'bridge', solid: false, biome };
    if (isCliff) return { type: 'stair', solid: false, biome };
    return { type: 'road', solid: false, biome };
  }
  if (nearTown || nearDg) return { type: 'plaza', solid: false, biome };
  if (isWater) return { type: 'water', solid: true, biome };
  if (isCliff) return { type: 'cliff', solid: true, biome };

  return { type: 'ground', solid: false, biome };
}

// 單一來源：判斷該瓦片是否長有大樹／仙人掌／熔岩柱／晶石等實體障礙物
function hasWorldPropAtTile(tx, ty, infoOverride = null) {
  const totalCols = WM_GRID_X * WM_SEC_COLS_TILES;
  const totalRows = WM_GRID_Y * WM_SEC_ROWS_TILES;
  if (tx < 0 || tx >= totalCols || ty < 0 || ty >= totalRows) return false;

  const rx = tx % WM_SEC_COLS_TILES;
  const ry = ty % WM_SEC_ROWS_TILES;
  if (rx < 2 || rx >= WM_SEC_COLS_TILES - 2 || ry < 2 || ry >= WM_SEC_ROWS_TILES - 2) return false;

  const info = infoOverride || getWorldTileInfo(tx, ty);
  if (info.type !== 'ground') return false;
  if (wmHash(tx * 2.3, ty * 4.1) < 0.88) return false;

  const gx = Math.floor(tx / WM_SEC_COLS_TILES);
  const gy = Math.floor(ty / WM_SEC_ROWS_TILES);
  const sec = WM_SECTORS_DEF[gy * WM_GRID_X + gx];
  if (!sec) return false;

  const wx = (tx + 0.5) * WM_TILE;
  const wy = (ty + 0.5) * WM_TILE;
  if (sec.dgPos && Math.hypot(wx - sec.dgPos.x, wy - sec.dgPos.y) < 116) return false;
  if (sec.biome === 'town' && Math.hypot(wx - WM_TOWN_POS.x, wy - WM_TOWN_POS.y) < 146) return false;

  return true;
}

// 判斷該瓦片是否為不可穿越的城鎮外牆
function isWorldTownWallTile(tx, ty, infoOverride = null) {
  const info = infoOverride || getWorldTileInfo(tx, ty);
  if (info.biome !== 'town' || info.type === 'road' || info.type === 'bridge') return false;
  const rx = tx % WM_SEC_COLS_TILES;
  const ry = ty % WM_SEC_ROWS_TILES;
  const onTopWall = (ry === 5 && rx >= 8 && rx <= 23);
  const onSideWall = ((rx === 8 || rx === 23) && ry >= 5 && ry <= 14);
  return onTopWall || onSideWall;
}

function isWorldTileSolid(tx, ty) {
  const totalCols = WM_GRID_X * WM_SEC_COLS_TILES;
  const totalRows = WM_GRID_Y * WM_SEC_ROWS_TILES;
  if (tx < 0 || tx >= totalCols || ty < 0 || ty >= totalRows) return true;
  const info = getWorldTileInfo(tx, ty);
  if (info.solid) return true;
  if (isWorldTownWallTile(tx, ty, info)) return true;
  if (hasWorldPropAtTile(tx, ty, info)) return true;
  return false;
}

// 腳底四點包圍盒碰撞：確保主角與怪物都不能跨越樹、障礙物、城牆、懸崖與水域
function isWorldBlocked(nx, ny, radius = 9) {
  if (nx < 48 || nx > WM_W - 48 || ny < 48 || ny > WM_H - 48) return true;
  const pts = [
    [nx - radius, ny - radius],
    [nx + radius, ny - radius],
    [nx - radius, ny + radius],
    [nx + radius, ny + radius]
  ];
  for (const [pxPos, pyPos] of pts) {
    if (isWorldTileSolid(Math.floor(pxPos / WM_TILE), Math.floor(pyPos / WM_TILE))) {
      return true;
    }
  }
  return false;
}

/* ============================================================
   4. GBA 紅藍寶石風格水體、高細節瓦片與景物繪製工具
   ============================================================ */
function isTileWaterLike(tx, ty) {
  const totalCols = WM_GRID_X * WM_SEC_COLS_TILES;
  const totalRows = WM_GRID_Y * WM_SEC_ROWS_TILES;
  if (tx < 0 || tx >= totalCols || ty < 0 || ty >= totalRows) return true;
  const t = getWorldTileInfo(tx, ty).type;
  return t === 'ocean' || t === 'water' || t === 'bridge';
}

// 參照寶可夢紅藍寶石豐緣海域：多層次波紋、深水區、岸邊淺灘浪花與海礁石
function drawHoennWaterTile(c, sx, sy, tx, ty, info, sec) {
  const isSwamp = (sec.biome === 'swamp' && info.type === 'water');
  const isOcean = (info.type === 'ocean');

  const nW = isTileWaterLike(tx, ty - 1);
  const sW = isTileWaterLike(tx, ty + 1);
  const wW = isTileWaterLike(tx - 1, ty);
  const eW = isTileWaterLike(tx + 1, ty);
  const allSurrounded = nW && sW && wW && eW;

  // 遠離岸邊的深水區聚落（參考圖中的深藍水域）
  const deepNoise = Math.sin(tx * 0.34 + 0.5) * Math.cos(ty * 0.34 - 0.3) + (wmHash(tx, ty) - 0.5) * 0.25;
  const isDeep = allSurrounded && (isOcean ? deepNoise > 0.15 : deepNoise > 0.38);

  const pal = isSwamp
    ? { base: '#2a6b63', deep: '#1b4a44', waveHi: '#4fa394', waveLo: '#1f544d', shallow: '#5fb5a4', foam: '#c8f5e8' }
    : { base: '#2c76bd', deep: '#194b87', waveHi: '#4a98db', waveLo: '#205b99', shallow: '#5fb8e8', foam: '#e6f8ff' };

  // 1. 底色（一般水域或深水區）
  c.fillStyle = isDeep ? pal.deep : pal.base;
  c.fillRect(sx, sy, WM_TILE, WM_TILE);

  // 2. GBA 風格細密交錯水平波紋（每 4px 一層）
  for (let row = 2; row < WM_TILE; row += 4) {
    const stagger = ((row / 4 + tx + ty) % 2 === 0) ? 2 : 10;
    c.fillStyle = isDeep ? '#235fa3' : pal.waveHi;
    c.fillRect(sx + stagger, sy + row, 10, 2);
    c.fillRect(sx + ((stagger + 16) % 24), sy + row, 7, 2);

    c.fillStyle = isDeep ? '#133a6b' : pal.waveLo;
    c.fillRect(sx + stagger + 2, sy + row + 2, 8, 1);
  }

  // 3. 急流瀑布白水條紋（北方高地與蒸氣溪谷）
  if ((sec.biome === 'mountain' || sec.biome === 'steam') && info.type === 'water') {
    c.fillStyle = 'rgba(225, 248, 255, 0.52)';
    c.fillRect(sx + 6, sy, 3, WM_TILE);
    c.fillRect(sx + 18, sy, 4, WM_TILE);
    c.fillStyle = 'rgba(255, 255, 255, 0.72)';
    c.fillRect(sx + 7, sy + ((ty * 7) % 16), 2, 10);
  }

  // 4. 岸邊淺灘漸層與白色像素碎浪（與陸地交界處自動生成）
  if (!nW) {
    // 島嶼南岸陰影 + 淺灘 + 碎浪
    c.fillStyle = 'rgba(12, 32, 64, 0.34)'; c.fillRect(sx, sy, WM_TILE, 3);
    c.fillStyle = pal.shallow; c.fillRect(sx, sy + 3, WM_TILE, 4);
    c.fillStyle = pal.foam;
    c.fillRect(sx + 2, sy + 3, 10, 2); c.fillRect(sx + 16, sy + 4, 12, 2);
  }
  if (!sW) {
    c.fillStyle = pal.shallow; c.fillRect(sx, sy + WM_TILE - 6, WM_TILE, 6);
    c.fillStyle = pal.foam;
    c.fillRect(sx + 4, sy + WM_TILE - 4, 10, 2); c.fillRect(sx + 18, sy + WM_TILE - 3, 10, 2);
  }
  if (!wW) {
    c.fillStyle = pal.shallow; c.fillRect(sx, sy, 6, WM_TILE);
    c.fillStyle = pal.foam;
    c.fillRect(sx + 2, sy + 4, 2, 10); c.fillRect(sx + 3, sy + 18, 2, 10);
  }
  if (!eW) {
    c.fillStyle = pal.shallow; c.fillRect(sx + WM_TILE - 6, sy, 6, WM_TILE);
    c.fillStyle = pal.foam;
    c.fillRect(sx + WM_TILE - 4, sy + 3, 2, 11); c.fillRect(sx + WM_TILE - 5, sy + 18, 2, 10);
  }

  // 5. 海中點綴灰藍暗礁石（帶底部白浪圈，重現紅藍寶石航道感）
  const hRock = wmHash(tx * 5.7, ty * 3.1);
  if (allSurrounded && hRock > 0.90) {
    const rx = sx + 8, ry = sy + 9;
    // 底部碎浪圈
    c.fillStyle = pal.foam;
    c.fillRect(rx - 2, ry + 11, 20, 3);
    c.fillRect(rx, ry + 13, 16, 2);
    // 暗礁像素本體
    c.fillStyle = '#24303d'; c.fillRect(rx + 1, ry + 2, 14, 10); c.fillRect(rx + 3, ry, 10, 12);
    c.fillStyle = '#5c6d7d'; c.fillRect(rx + 2, ry + 3, 12, 8); c.fillRect(rx + 4, ry + 1, 8, 9);
    c.fillStyle = '#96a9ba'; c.fillRect(rx + 4, ry + 2, 6, 4);
    c.fillStyle = '#d3e1ed'; c.fillRect(rx + 5, ry + 2, 3, 2);
  }
}

function drawDetailedGroundTile(c, sx, sy, biome, h, tx, ty) {
  const pal = WM_BIOME_PALETTES[biome] || WM_BIOME_PALETTES.plain;
  const extTile = getWorldAsset(WORLD_EXTERNAL_ASSETS.tiles[biome]);
  if (extTile && extTile.ready && !extTile.failed) {
    c.drawImage(extTile.img, sx, sy, WM_TILE, WM_TILE);
    return;
  }

  c.fillStyle = pal.base;
  c.fillRect(sx, sy, WM_TILE, WM_TILE);

  c.fillStyle = pal.light;
  c.fillRect(sx + 4, sy + 6, 4, 2);
  c.fillRect(sx + 20, sy + 18, 4, 2);
  c.fillStyle = pal.dark;
  c.fillRect(sx + 6, sy + 8, 2, 2);
  c.fillRect(sx + 22, sy + 20, 2, 2);

  if (biome === 'plain' || biome === 'town' || biome === 'forest' || biome === 'bay') {
    const cluster = Math.sin(tx * 0.55) * Math.cos(ty * 0.55);
    if (cluster > 0.32 && biome !== 'town') {
      const gx = sx + 3, gy = sy + 4;
      c.fillStyle = '#255c39';
      c.fillRect(gx + 2, gy + 16, 22, 6);
      c.fillStyle = '#2f7a4a';
      c.fillRect(gx, gy + 8, 6, 12);
      c.fillRect(gx + 8, gy + 4, 8, 16);
      c.fillRect(gx + 18, gy + 8, 6, 12);
      c.fillStyle = '#49a867';
      c.fillRect(gx + 2, gy + 6, 4, 8);
      c.fillRect(gx + 10, gy + 2, 4, 10);
      c.fillRect(gx + 18, gy + 6, 4, 8);
      c.fillStyle = '#8be0a2';
      c.fillRect(gx + 10, gy + 2, 2, 4);
    } else if (h > 0.84) {
      c.fillStyle = h > 0.92 ? '#ff6b8b' : '#ffe066';
      c.fillRect(sx + 10, sy + 12, 6, 6);
      c.fillStyle = '#ffffff';
      c.fillRect(sx + 12, sy + 14, 2, 2);
    }
  } else if (biome === 'volcano' && h > 0.78) {
    c.fillStyle = '#2b1410'; c.fillRect(sx + 4, sy + 12, 20, 6);
    c.fillStyle = '#ff6e3b'; c.fillRect(sx + 6, sy + 13, 16, 4);
    c.fillStyle = '#ffd166'; c.fillRect(sx + 10, sy + 14, 8, 2);
  } else if (biome === 'snow' && h > 0.65) {
    c.fillStyle = '#ffffff'; c.fillRect(sx + 6, sy + 8, 8, 3);
    c.fillStyle = '#a8cce0'; c.fillRect(sx + 8, sy + 11, 6, 2);
  } else if (biome === 'desert' && h > 0.6) {
    c.fillStyle = pal.dark; c.fillRect(sx + 4, sy + 14, 16, 2);
    c.fillStyle = pal.light; c.fillRect(sx + 6, sy + 12, 12, 2);
  } else if (biome === 'steam' && h > 0.72) {
    c.fillStyle = '#5c4b3b'; c.fillRect(sx + 2, sy + 2, 28, 28);
    c.fillStyle = '#8f7860'; c.fillRect(sx + 4, sy + 4, 24, 24);
    c.fillStyle = '#d9b273';
    c.fillRect(sx + 6, sy + 6, 2, 2); c.fillRect(sx + 24, sy + 6, 2, 2);
    c.fillRect(sx + 6, sy + 24, 2, 2); c.fillRect(sx + 24, sy + 24, 2, 2);
  } else if (biome === 'ruins' && h > 0.72) {
    c.fillStyle = '#a8b09c'; c.fillRect(sx + 3, sy + 3, 26, 26);
    c.fillStyle = '#7c8570'; c.fillRect(sx + 5, sy + 5, 22, 22);
    c.fillStyle = '#52594a'; c.fillRect(sx + 12, sy + 5, 2, 14);
  } else if (biome === 'void' && h > 0.8) {
    c.fillStyle = '#7e42d4'; c.fillRect(sx + 12, sy + 12, 6, 6);
    c.fillStyle = '#e5ccff'; c.fillRect(sx + 14, sy + 14, 2, 2);
  }
}

function drawDetailedTreeOrProp(c, lx, ly, biome) {
  const x = Math.round(lx), y = Math.round(ly);
  c.fillStyle = 'rgba(0,0,0,0.28)';
  c.beginPath(); c.ellipse(x, y + 6, 16, 6, 0, 0, Math.PI * 2); c.fill();

  if (biome === 'snow') {
    c.fillStyle = '#4a311f'; c.fillRect(x - 4, y - 4, 8, 10);
    c.fillStyle = '#1f4540'; c.fillRect(x - 16, y - 16, 32, 14);
    c.fillStyle = '#2f6960'; c.fillRect(x - 14, y - 28, 28, 14);
    c.fillStyle = '#468a7f'; c.fillRect(x - 10, y - 38, 20, 12);
    c.fillStyle = '#edf7ff';
    c.fillRect(x - 12, y - 28, 24, 5);
    c.fillRect(x - 8, y - 40, 16, 6);
    c.fillRect(x - 4, y - 44, 8, 4);
  } else if (biome === 'desert') {
    c.fillStyle = '#204d23'; c.fillRect(x - 6, y - 30, 12, 34);
    c.fillStyle = '#3b823f'; c.fillRect(x - 4, y - 28, 8, 30);
    c.fillStyle = '#62b366'; c.fillRect(x - 2, y - 26, 3, 24);
    c.fillStyle = '#3b823f'; c.fillRect(x - 14, y - 22, 8, 5); c.fillRect(x - 14, y - 30, 5, 10);
    c.fillStyle = '#3b823f'; c.fillRect(x + 6, y - 16, 8, 5); c.fillRect(x + 9, y - 24, 5, 10);
  } else if (biome === 'volcano') {
    c.fillStyle = '#1c0f0d'; c.fillRect(x - 12, y - 22, 24, 26);
    c.fillStyle = '#3d221d'; c.fillRect(x - 10, y - 20, 20, 22);
    c.fillStyle = '#ff6e3b'; c.fillRect(x - 4, y - 16, 8, 8);
    c.fillStyle = '#ffe066'; c.fillRect(x - 2, y - 14, 4, 4);
  } else if (biome === 'void') {
    c.fillStyle = '#1f0d36'; c.fillRect(x - 8, y - 34, 16, 36);
    c.fillStyle = '#7e3ff2'; c.fillRect(x - 6, y - 32, 12, 32);
    c.fillStyle = '#d1a3ff'; c.fillRect(x - 4, y - 30, 5, 18);
    c.fillStyle = '#ffffff'; c.fillRect(x - 2, y - 28, 2, 8);
  } else if (biome === 'beach') {
    c.fillStyle = '#6e4520'; c.fillRect(x - 4, y - 24, 8, 28);
    c.fillStyle = '#9c6836'; c.fillRect(x - 2, y - 22, 4, 24);
    c.fillStyle = '#246e31'; c.fillRect(x - 20, y - 34, 40, 10);
    c.fillStyle = '#3ca34c'; c.fillRect(x - 16, y - 38, 32, 8);
    c.fillStyle = '#74d67c'; c.fillRect(x - 10, y - 40, 20, 4);
  } else if (biome === 'steam') {
    c.fillStyle = '#3d291a'; c.fillRect(x - 12, y - 24, 24, 28);
    c.fillStyle = '#9c6c38'; c.fillRect(x - 10, y - 22, 20, 24);
    c.fillStyle = '#f0c473'; c.fillRect(x - 6, y - 18, 12, 10);
    c.fillStyle = '#5c3a1e'; c.fillRect(x - 3, y - 15, 6, 4);
  } else if (biome === 'ruins' || biome === 'mountain') {
    c.fillStyle = '#47433d'; c.fillRect(x - 10, y - 28, 20, 32);
    c.fillStyle = '#a39d93'; c.fillRect(x - 8, y - 26, 16, 28);
    c.fillStyle = '#d4cec4'; c.fillRect(x - 6, y - 24, 6, 22);
  } else {
    const deep = (biome === 'swamp' || biome === 'forest') ? '#153b22' : '#1b4f26';
    const mid  = (biome === 'swamp' || biome === 'forest') ? '#266338' : '#32823c';
    const hi   = (biome === 'swamp' || biome === 'forest') ? '#449458' : '#5cb856';
    const top  = (biome === 'swamp' || biome === 'forest') ? '#74c485' : '#96e37d';
    c.fillStyle = '#4f3018'; c.fillRect(x - 5, y - 8, 10, 14);
    c.fillStyle = '#734926'; c.fillRect(x - 3, y - 8, 4, 12);
    c.fillStyle = deep; c.fillRect(x - 20, y - 34, 40, 28); c.fillRect(x - 16, y - 42, 32, 38);
    c.fillStyle = mid;  c.fillRect(x - 18, y - 34, 36, 24); c.fillRect(x - 14, y - 40, 28, 32);
    c.fillStyle = hi;   c.fillRect(x - 14, y - 36, 28, 16); c.fillRect(x - 10, y - 40, 20, 18);
    c.fillStyle = top;  c.fillRect(x - 10, y - 38, 14, 8);  c.fillRect(x - 6,  y - 40, 10, 4);
  }
}

/* ============================================================
   5. 離屏分區烘焙（1024×640 高解析度分區快取）
   ============================================================ */
function bakeSectorCanvas(sec) {
  const cvs = document.createElement('canvas');
  cvs.width = WM_SEC_W;
  cvs.height = WM_SEC_H;
  const c = cvs.getContext('2d');
  c.imageSmoothingEnabled = false;

  const extSec = getWorldAsset(WORLD_EXTERNAL_ASSETS.sectors[sec.id]);
  if (extSec && extSec.ready && !extSec.failed) {
    c.drawImage(extSec.img, 0, 0, WM_SEC_W, WM_SEC_H);
    return cvs;
  }

  const baseTx = sec.gx * WM_SEC_COLS_TILES;
  const baseTy = sec.gy * WM_SEC_ROWS_TILES;
  const pal = WM_BIOME_PALETTES[sec.biome] || WM_BIOME_PALETTES.plain;

  // 1. 繪製 32×20 高細節瓦片（含紅藍寶石風格水體）
  for (let ry = 0; ry < WM_SEC_ROWS_TILES; ry++) {
    for (let rx = 0; rx < WM_SEC_COLS_TILES; rx++) {
      const tx = baseTx + rx;
      const ty = baseTy + ry;
      const info = getWorldTileInfo(tx, ty);
      const sx = rx * WM_TILE;
      const sy = ry * WM_TILE;
      const h = wmHash(tx, ty);

      if (info.type === 'ocean' || info.type === 'water') {
        drawHoennWaterTile(c, sx, sy, tx, ty, info, sec);
      } else if (info.type === 'bridge') {
        drawHoennWaterTile(c, sx, sy, tx, ty, { type: 'water', biome: sec.biome }, sec);
        c.fillStyle = '#8c5a2b'; c.fillRect(sx + 1, sy + 1, WM_TILE - 2, WM_TILE - 2);
        c.fillStyle = '#ba8149';
        for (let k = 3; k < WM_TILE - 3; k += 7) c.fillRect(sx + 2, sy + k, WM_TILE - 4, 4);
        c.fillStyle = '#4a2b13';
        c.fillRect(sx, sy, WM_TILE, 3);
        c.fillRect(sx, sy + WM_TILE - 3, WM_TILE, 3);
      } else if (info.type === 'cliff') {
        c.fillStyle = pal.base; c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(sx, sy + WM_TILE - 5, WM_TILE, 5);
        c.fillStyle = pal.cliff; c.fillRect(sx, sy + 4, WM_TILE, WM_TILE - 8);
        c.fillStyle = '#cfa078'; c.fillRect(sx, sy + 4, WM_TILE, 5);
        c.fillStyle = '#5c361d'; c.fillRect(sx + 8, sy + 12, 3, 10); c.fillRect(sx + 22, sy + 10, 3, 12);
      } else if (info.type === 'stair') {
        c.fillStyle = pal.cliff; c.fillRect(sx, sy, WM_TILE, WM_TILE);
        for (let k = 2; k < WM_TILE; k += 8) {
          c.fillStyle = '#e8d5b3'; c.fillRect(sx + 3, sy + k, WM_TILE - 6, 4);
          c.fillStyle = '#735a3c'; c.fillRect(sx + 3, sy + k + 4, WM_TILE - 6, 3);
        }
      } else if (info.type === 'road' || info.type === 'plaza') {
        c.fillStyle = pal.road;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = 'rgba(255,255,255,0.22)';
        if (h > 0.5) c.fillRect(sx + 6, sy + 6, 6, 4);
        c.fillStyle = 'rgba(90,65,35,0.16)';
        if (h < 0.45) c.fillRect(sx + 18, sy + 18, 6, 4);
      } else {
        drawDetailedGroundTile(c, sx, sy, sec.biome, h, tx, ty);
      }
    }
  }

  // 2. 城鎮護城牆（與 isWorldTownWallTile 碰撞完全一致，道路處自動留出城門開口）
  if (sec.biome === 'town') {
    for (let ry = 5; ry <= 14; ry++) {
      for (let rx = 8; rx <= 23; rx++) {
        const tx = baseTx + rx, ty = baseTy + ry;
        if (!isWorldTownWallTile(tx, ty)) continue;
        const sx = rx * WM_TILE, sy = ry * WM_TILE;
        c.fillStyle = '#dcd7cc'; c.fillRect(sx, sy + 4, WM_TILE, WM_TILE - 8);
        c.fillStyle = '#f0ece1'; c.fillRect(sx, sy + 4, WM_TILE, 5);
        c.fillStyle = '#857f8c'; c.fillRect(sx, sy + WM_TILE - 6, WM_TILE, 4);
      }
    }
  }

  // 3. 分區實體大樹與障礙物（使用 hasWorldPropAtTile，視覺與碰撞 100% 同步）
  for (let ry = 2; ry < WM_SEC_ROWS_TILES - 2; ry++) {
    for (let rx = 2; rx < WM_SEC_COLS_TILES - 2; rx++) {
      const tx = baseTx + rx, ty = baseTy + ry;
      if (!hasWorldPropAtTile(tx, ty)) continue;
      drawDetailedTreeOrProp(c, (rx + 0.5) * WM_TILE, (ry + 0.5) * WM_TILE, sec.biome);
    }
  }

  return cvs;
}

/* ============================================================
   6. 地下城同款魔物與可蒐集要素生成
   ============================================================ */
function buildWorldMobForDungeon(dg, slotIdx, sec) {
  const families = ['slime', 'lizard', 'robot'];
  const kind = families[slotIdx % 3];
  const dgId = dg.id;
  let dpId = null;
  let cfg = null;

  if (kind === 'slime') {
    dpId = (typeof DP_SLIME_DG_MAP !== 'undefined' && DP_SLIME_DG_MAP[dgId]) || 'slime_grass_hd';
    cfg = (typeof DP_SLIME_ROSTER !== 'undefined' && DP_SLIME_ROSTER[dpId]) || null;
  } else if (kind === 'lizard') {
    dpId = (typeof DP_LIZARDMAN_DG_MAP !== 'undefined' && DP_LIZARDMAN_DG_MAP[dgId]) || 'lizardman_grass_hd';
    cfg = (typeof DP_LIZARDMAN_ROSTER !== 'undefined' && DP_LIZARDMAN_ROSTER[dpId]) || null;
  } else {
    dpId = (typeof DP_ROBOT_DG_MAP !== 'undefined' && DP_ROBOT_DG_MAP[dgId]) || 'robot_grass_hd';
    cfg = (typeof DP_ROBOT_ROSTER !== 'undefined' && DP_ROBOT_ROSTER[dpId]) || null;
  }

  const center = sec.dgPos || sectorCenterPos(sec.gx, sec.gy);
  const ang = (Math.PI * 2 * slotIdx) / 3 + 0.4 + wmHash(dgId * 7, slotIdx * 13) * 0.5;
  const dist = 96 + (slotIdx % 2) * 42;
  let mx = center.x + Math.cos(ang) * dist;
  let my = center.y + Math.sin(ang) * dist;
  if (isWorldBlocked(mx, my)) { mx = center.x; my = center.y + 68; }

  const playerLv = Math.max(1, (G && G.level) || 1);
  const lv = Math.max(1, Math.min(100, playerLv + Math.floor(Math.random() * 5) - 2));

  return {
    id: `wm_mob_${sec.id}_${slotIdx}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    secId: sec.id,
    dgId,
    x: mx, y: my,
    homeX: mx, homeY: my,
    dir: Math.random() * Math.PI * 2,
    lv,
    kind,
    dpId,
    element: (cfg && cfg.element) || 'grass',
    tint: dg.accentCol || '#58b860',
    pal: null,
    name: (cfg && cfg.name) || `${dg.theme}魔物`,
    moveTimer: 50 + Math.floor(Math.random() * 70)
  };
}

function getBiomeFallbackDungeonId(biome) {
  const m = { snow: 6, volcano: 7, mountain: 7, void: 8, swamp: 2, forest: 2, town: 1, steam: 5, plain: 1, ruins: 5, beach: 3, bay: 3, desert: 4 };
  return m[biome] || 1;
}

function populateSectorEntities(sec) {
  const dgId = sec.dgId || getBiomeFallbackDungeonId(sec.biome);
  const dg = DUNGEONS.find(d => d.id === dgId) || DUNGEONS[0];

  const mobCount = (sec.biome === 'town') ? 0 : (sec.dgId ? 3 : 2);
  const monsters = [];
  for (let i = 0; i < mobCount; i++) {
    monsters.push(buildWorldMobForDungeon(dg, i, sec));
  }

  const collectibles = [];
  const types = ['shard', 'chest', 'pot', 'shard', 'pot'];
  const raritiesByBiome = {
    plain: 'common', beach: 'common', town: 'common',
    forest: 'fine', swamp: 'fine', bay: 'fine',
    desert: 'rare', mountain: 'rare', ruins: 'rare',
    steam: 'epic', snow: 'epic',
    volcano: 'legend', void: 'legend'
  };
  const rarKey = raritiesByBiome[sec.biome] || 'fine';

  for (let i = 0; i < 5; i++) {
    let placed = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      const rx = 4 + Math.floor(wmHash(sec.gx * 19 + i * 7 + attempt * 3, sec.gy * 23 + 3) * (WM_SEC_COLS_TILES - 8));
      const ry = 4 + Math.floor(wmHash(sec.gy * 17 + 5, sec.gx * 29 + i * 11 + attempt * 5) * (WM_SEC_ROWS_TILES - 8));
      const x = sec.gx * WM_SEC_W + (rx + 0.5) * WM_TILE;
      const y = sec.gy * WM_SEC_H + (ry + 0.5) * WM_TILE;
      if (isWorldBlocked(x, y)) continue;
      if (Math.hypot(x - WM_TOWN_POS.x, y - WM_TOWN_POS.y) < 140) continue;
      if (sec.dgPos && Math.hypot(x - sec.dgPos.x, y - sec.dgPos.y) < 92) continue;
      placed = { x, y };
      break;
    }
    if (!placed) continue;
    collectibles.push({
      id: `${sec.id}_col_${i}`,
      type: types[i],
      rarityKey: rarKey,
      rare: (rarKey === 'legend' || rarKey === 'epic'),
      advanced: (rarKey === 'rare'),
      x: placed.x,
      y: placed.y,
      collected: false
    });
  }
  return { monsters, collectibles };
}

/* ============================================================
   7. 大世界執行期狀態 (WM) 與分區串流管理器
   ============================================================ */
let WM = null;

function initWorldMapState() {
  const useSaved = (G && G.worldPos && G.worldPos.v === 4 && !isWorldBlocked(G.worldPos.x, G.worldPos.y));
  const startX = useSaved ? G.worldPos.x : WM_TOWN_POS.x;
  const startY = useSaved ? G.worldPos.y : WM_TOWN_POS.y + 72;

  WM = {
    player: { x: startX, y: startY, dir: 'down', frame: 0, moving: false, running: false },
    trail: Array.from({ length: 42 }, () => ({ x: startX, y: startY, dir: 'down' })),
    camX: 0,
    camY: 0,
    target: null,
    nearbyInteract: null,
    sectorRuntime: {},
    sectorCache: new Map(),
    activeSectors: [],
    potParticles: [],
    weatherParticles: Array.from({ length: 56 }, () => ({
      x: Math.random() * WM_VIEW_W,
      y: Math.random() * WM_VIEW_H,
      speed: 0.7 + Math.random() * 1.2,
      size: 2 + Math.floor(Math.random() * 2)
    })),
    encounterCooldown: 0
  };

  updateActiveSectors();
  updateWorldCamera(true);
}

function updateActiveSectors() {
  if (!WM) return;
  const pxPos = WM.player.x;
  const pyPos = WM.player.y;
  const actives = [];

  for (const sec of WM_SECTORS_DEF) {
    const dist = distToSectorBounds(pxPos, pyPos, sec);
    if (dist <= WM_STREAM_LOAD_DIST) {
      actives.push(sec);
      if (!WM.sectorRuntime[sec.id]) {
        WM.sectorRuntime[sec.id] = populateSectorEntities(sec);
      }
      if (!WM.sectorCache.has(sec.id)) {
        WM.sectorCache.set(sec.id, bakeSectorCanvas(sec));
      }
    } else if (dist > WM_STREAM_UNLOAD_DIST) {
      if (WM.sectorCache.has(sec.id)) {
        WM.sectorCache.delete(sec.id);
      }
    }
  }
  WM.activeSectors = actives;
}

function updateWorldCamera(instant = false) {
  if (!WM) return;
  const tx = Math.max(0, Math.min(WM_W - WM_VIEW_W, WM.player.x - WM_VIEW_W / 2));
  const ty = Math.max(0, Math.min(WM_H - WM_VIEW_H, WM.player.y - WM_VIEW_H / 2));
  if (instant) {
    WM.camX = tx;
    WM.camY = ty;
  } else {
    WM.camX += (tx - WM.camX) * 0.14;
    WM.camY += (ty - WM.camY) * 0.14;
  }
}

/* ============================================================
   8. 更新邏輯（移動、互動、遇敵與觸控按鈕防重繪）
   ============================================================ */
function updateWorldMap() {
  if (!WM) initWorldMapState();
  if ($('modalBackdrop') && $('modalBackdrop').classList.contains('open')) return;

  if (WM.encounterCooldown > 0) WM.encounterCooldown--;

  if (WM.potParticles.length) {
    for (const pt of WM.potParticles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.14;
      pt.life--;
    }
    WM.potParticles = WM.potParticles.filter(pt => pt.life > 0);
  }

  let vx = INPUT.dx || 0;
  let vy = INPUT.dy || 0;
  if (INPUT.keys['ArrowUp'] || INPUT.keys['KeyW']) vy -= 1;
  if (INPUT.keys['ArrowDown'] || INPUT.keys['KeyS']) vy += 1;
  if (INPUT.keys['ArrowLeft'] || INPUT.keys['KeyA']) vx -= 1;
  if (INPUT.keys['ArrowRight'] || INPUT.keys['KeyD']) vx += 1;

  if (vx !== 0 || vy !== 0) {
    WM.target = null;
  } else if (WM.target) {
    const dx = WM.target.x - WM.player.x;
    const dy = WM.target.y - WM.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) WM.target = null;
    else { vx = dx / dist; vy = dy / dist; }
  }

  const mag = Math.hypot(vx, vy);
  if (mag > 0.05) {
    const speed = WM.player.running ? 4.4 : 2.7;
    const sx = (vx / Math.max(1, mag)) * speed;
    const sy = (vy / Math.max(1, mag)) * speed;
    WM.player.dir = Math.abs(sx) > Math.abs(sy) ? (sx < 0 ? 'left' : 'right') : (sy < 0 ? 'up' : 'down');

    let moved = false;
    if (!isWorldBlocked(WM.player.x + sx, WM.player.y)) { WM.player.x += sx; moved = true; }
    if (!isWorldBlocked(WM.player.x, WM.player.y + sy)) { WM.player.y += sy; moved = true; }
    if (!moved) WM.target = null;

    WM.player.moving = moved;
    if (moved && animTick % 8 === 0) WM.player.frame = (WM.player.frame + 1) % 4;
    if (moved) {
      WM.trail.unshift({ x: WM.player.x, y: WM.player.y, dir: WM.player.dir });
      if (WM.trail.length > 50) WM.trail.pop();
      if (G) { G.worldPos = { x: Math.round(WM.player.x), y: Math.round(WM.player.y), v: 4 }; }
    }
  } else {
    WM.player.moving = false;
    WM.player.frame = 0;
  }

  if (animTick % 10 === 0) updateActiveSectors();
  updateWorldCamera();

  for (const sec of WM.activeSectors) {
    const rt = WM.sectorRuntime[sec.id];
    if (!rt) continue;
    for (const m of rt.monsters) {
      m.moveTimer--;
      if (m.moveTimer <= 0) {
        m.dir = Math.random() * Math.PI * 2;
        m.moveTimer = 50 + Math.floor(Math.random() * 80);
      }
      const nx = m.x + Math.cos(m.dir) * 0.55;
      const ny = m.y + Math.sin(m.dir) * 0.55;
      if (Math.hypot(nx - m.homeX, ny - m.homeY) < 110 && !isWorldBlocked(nx, ny, 11)) {
        m.x = nx; m.y = ny;
      } else {
        // 撞到樹、水體或障礙物時立刻反向轉向，避免貼牆抖動
        m.dir += Math.PI * (0.7 + Math.random() * 0.6);
        m.moveTimer = 30;
      }
      if (WM.encounterCooldown <= 0 && Math.hypot(WM.player.x - m.x, WM.player.y - m.y) < 26) {
        WM.encounterCooldown = 90;
        startWorldBattle(m, sec);
        return;
      }
    }
  }

  WM.nearbyInteract = null;
  if (Math.hypot(WM.player.x - WM_TOWN_POS.x, WM.player.y - WM_TOWN_POS.y) < 62) {
    WM.nearbyInteract = { type: 'town', label: '🏘️ 進入艾瑟利亞城鎮 (E)' };
  }
  if (!WM.nearbyInteract) {
    for (const dg of DUNGEONS) {
      const dp = getWmDungeonPos(dg);
      if (Math.hypot(WM.player.x - dp.x, WM.player.y - dp.y) < 52) {
        WM.nearbyInteract = { type: 'dungeon', target: dg, label: `⚔️ ${dg.name} (E)` };
        break;
      }
    }
  }
  if (!WM.nearbyInteract) {
    for (const sec of WM.activeSectors) {
      const rt = WM.sectorRuntime[sec.id];
      if (!rt) continue;
      for (const c of rt.collectibles) {
        if (c.collected) continue;
        if (Math.hypot(WM.player.x - c.x, WM.player.y - c.y) < 36) {
          const icon = c.type === 'shard' ? '💎 拾取結晶碎片 (E)' : c.type === 'chest' ? '📦 開啟寶箱 (E)' : '🏺 打破陶罐 (E)';
          WM.nearbyInteract = { type: 'collect', target: c, label: icon };
          break;
        }
      }
      if (WM.nearbyInteract) break;
    }
  }

  // 有變更才更新 DOM，避免手機觸控 click 事件被中斷
  const btnInt = $('btnWmInteract');
  if (btnInt) {
    if (WM.nearbyInteract) {
      if (btnInt.style.display !== 'inline-flex') btnInt.style.display = 'inline-flex';
      if (btnInt.textContent !== WM.nearbyInteract.label) btnInt.textContent = WM.nearbyInteract.label;
    } else {
      if (btnInt.style.display !== 'none') btnInt.style.display = 'none';
    }
  }

  const curSec = getSectorAtWorldPos(WM.player.x, WM.player.y);
  const biomeEl = $('wmBiomeBadge');
  if (biomeEl && curSec) {
    const txt = `🌍 ${curSec.name}（${WM.activeSectors.length}/16 區）`;
    if (biomeEl.textContent !== txt) biomeEl.textContent = txt;
  }
}

function triggerWorldInteract() {
  if (!WM || !WM.nearbyInteract || ($('modalBackdrop') && $('modalBackdrop').classList.contains('open'))) return;
  const it = WM.nearbyInteract;
  if (it.type === 'town') {
    AudioSys.sfxClick();
    if (typeof enterTown === 'function') enterTown();
    else setMode('town');
  } else if (it.type === 'dungeon') {
    AudioSys.sfxClick();
    openDungeonEntryModal(it.target);
  } else if (it.type === 'collect') {
    const col = it.target;
    if (col.collected) return;
    col.collected = true;

    if (col.type === 'shard') {
      AudioSys.sfxChest();
      const amt = 1 + (Math.random() < 0.25 ? 1 : 0);
      G.shards.weapon += amt;
      if (G.shardsByRarity && col.rarityKey) {
        G.shardsByRarity[col.rarityKey] = (G.shardsByRarity[col.rarityKey] || 0) + 1;
      }
      const rName = (typeof rarityByName === 'function') ? rarityByName(col.rarityKey).name : '結晶';
      showToast(`💎 拾獲「武器碎片 ×${amt}」與「${rName}碎片 ×1」！`);
    } else if (col.type === 'chest') {
      AudioSys.sfxChest();
      const goldAdd = 45 + G.level * 8 + Math.floor(Math.random() * 40);
      G.gold += goldAdd;
      if (Math.random() < 0.5) {
        G.shards.weapon += 1;
        showToast(`📦 打開野外寶箱！獲得 💰${goldAdd} 金幣與 武器碎片 ×1`);
      } else {
        G.items.hpPot = (G.items.hpPot || 0) + 1;
        showToast(`📦 打開野外寶箱！獲得 💰${goldAdd} 金幣與 回復藥水 ×1`);
      }
    } else {
      AudioSys.sfxHit();
      const cols = ['#b8623d', '#e68e63', '#7d3c22', '#f2c94c'];
      for (let k = 0; k < 10; k++) {
        const ang = (Math.PI * 2 * k) / 10 + Math.random() * 0.4;
        WM.potParticles.push({
          x: col.x, y: col.y,
          vx: Math.cos(ang) * (1.2 + Math.random() * 1.5),
          vy: Math.sin(ang) * (1.2 + Math.random() * 1.3) - 1.4,
          sz: 3, col: cols[k % cols.length], life: 18 + Math.floor(Math.random() * 10)
        });
      }
      const roll = Math.random();
      if (roll < 0.4) { G.gold += 20 + G.level * 2; showToast(`🏺 打破路邊陶罐，撿到 ${20 + G.level * 2} 金幣！`); }
      else if (roll < 0.75) { G.shards.armor += 1; showToast('🏺 打破路邊陶罐，獲得 裝備碎片 ×1！'); }
      else { G.items.mpPot = (G.items.mpPot || 0) + 1; showToast('🏺 打破路邊陶罐，獲得 魔力藥水 ×1！'); }
    }
    persist();
  }
}

function toggleWorldRun() {
  if (!WM) return;
  WM.player.running = !WM.player.running;
  const btn = $('btnWmRun');
  if (btn) {
    btn.classList.toggle('running', WM.player.running);
    btn.textContent = WM.player.running ? '🏃 奔跑中' : '🚶 走路';
  }
}

function startWorldBattle(mob, sec) {
  AudioSys.sfxEncounter();
  if ($('btnWmInteract')) $('btnWmInteract').style.display = 'none';
  if (typeof ctx !== 'undefined' && ctx && ctx.setTransform) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  showToast(`⚠️ 遭遇 Lv.${mob.lv} ${mob.name}！`);
  if (typeof startBattle !== 'function') return;

  const matchedDg = DUNGEONS.find(d => d.id === mob.dgId) || DUNGEONS[0];
  const fakeEntity = {
    id: mob.id,
    name: mob.name,
    dpId: mob.dpId,
    kind: mob.kind,
    pal: null,
    dgId: matchedDg.id,
    tint: mob.tint || matchedDg.accentCol || '#58b860',
    element: mob.element,
    lv: mob.lv,
    isMidBoss: false,
    isBigBoss: false,
    isWorldMob: true,
    x: mob.x,
    y: mob.y
  };

  const rt = WM.sectorRuntime[sec.id];
  if (rt) {
    rt.monsters = rt.monsters.filter(x => x.id !== mob.id);
    const maxCount = sec.dgId ? 3 : 2;
    setTimeout(() => {
      if (WM && WM.sectorRuntime[sec.id] && WM.sectorRuntime[sec.id].monsters.length < maxCount) {
        WM.sectorRuntime[sec.id].monsters.push(
          buildWorldMobForDungeon(matchedDg, Math.floor(Math.random() * 3), sec)
        );
      }
    }, 25000);
  }

  const virtualFloor = Math.max(1, Math.min(matchedDg.floors || 8, (mob.lv || G.level) - matchedDg.minLv + 1));
  DG = {
    dungeon: matchedDg,
    floor: virtualFloor,
    player: { x: WM ? WM.player.x : WM_TOWN_POS.x, y: WM ? WM.player.y : WM_TOWN_POS.y },
    spawn:  { x: WM ? WM.player.x : WM_TOWN_POS.x, y: WM ? WM.player.y : WM_TOWN_POS.y },
    entities: [],
    enemies: [],
    chests: [],
    pots: [],
    usedQuestions: new Set(),
    _isWorldBattle: true
  };

  if (!window._wmSetModePatched && typeof setMode === 'function') {
    window._wmSetModePatched = true;
    const origSetMode = setMode;
    window.setMode = function (m) {
      if ((m === 'dungeon' || m === 'world') && DG && DG._isWorldBattle) {
        DG = null;
        if (WM) WM.encounterCooldown = 90;
        return origSetMode('world');
      }
      return origSetMode(m);
    };
  }

  if (typeof beginBattleTransition === 'function') {
    beginBattleTransition(fakeEntity);
  } else {
    startBattle(fakeEntity);
  }
}

/* ============================================================
   9. 地標繪製（嚴格以 x 為中心置中，大門精準對齊道路中線）
   ============================================================ */
function drawWorldTownLandmark(c, cx, cy, tick) {
  const x = Math.round(cx), y = Math.round(cy);

  const ext = WORLD_EXTERNAL_ASSETS.landmarks && getWorldAsset(WORLD_EXTERNAL_ASSETS.landmarks.town);
  if (ext && ext.ready && !ext.failed) {
    c.fillStyle = 'rgba(0,0,0,0.30)';
    c.beginPath(); c.ellipse(x, y + 18, 56, 14, 0, 0, Math.PI * 2); c.fill();
    c.drawImage(ext.img, x - 64, y - 92, 128, 128);
    return;
  }

  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath(); c.ellipse(x, y + 14, 44, 11, 0, 0, Math.PI * 2); c.fill();
  px(c, x - 38, y - 22, 76, 36, '#1c1410');
  px(c, x - 20, y - 40, 40, 20, '#1c1410');
  px(c, x - 36, y - 20, 72, 32, '#d4c6ae');
  px(c, x - 36, y + 4,  72, 8,  '#b5a489');
  for (let i = -34; i <= 26; i += 12) px(c, x + i, y - 24, 6, 4, '#e6dac5');
  px(c, x - 38, y - 28, 16, 8, '#3b649c');
  px(c, x + 22, y - 28, 16, 8, '#3b649c');
  px(c, x - 18, y - 34, 36, 16, '#b83b64');
  px(c, x - 12, y - 40, 24, 6,  '#d95782');
  const flagWave = (Math.floor(tick / 14) % 2 === 0) ? 0 : 1;
  px(c, x - 1, y - 54, 2, 11, '#4a3219');
  px(c, x + 1, y - 53 + flagWave, 9, 5, '#ffd859');
  px(c, x - 10, y - 6, 20, 18, '#4a2c16');
  px(c, x - 8,  y - 4, 16, 16, '#6e4220');
}

function drawWorldDungeonLandmark(c, cx, cy, dg, locked, cleared, isActiveRun, tick) {
  const x = Math.round(cx), y = Math.round(cy);
  const pulse = 1 + Math.sin(tick * 0.1) * 0.12;

  c.fillStyle = locked
    ? 'rgba(30,28,45,0.45)'
    : isActiveRun
      ? 'rgba(255,216,89,0.52)'
      : cleared
        ? 'rgba(86,194,165,0.48)'
        : 'rgba(255,75,85,0.42)';
  c.beginPath(); c.ellipse(x, y + 14, Math.round(34 * pulse), Math.round(12 * pulse), 0, 0, Math.PI * 2); c.fill();

  const extKey = WORLD_EXTERNAL_ASSETS.landmarks && WORLD_EXTERNAL_ASSETS.landmarks['dg' + dg.id];
  const ext = extKey ? getWorldAsset(extKey) : null;
  if (ext && ext.ready && !ext.failed) {
    if (locked) c.filter = 'grayscale(85%) brightness(0.75)';
    c.drawImage(ext.img, x - 44, y - 64, 88, 88);
    if (locked) c.filter = 'none';
    return;
  }

  const out = '#18121f';
  const doorCol = locked ? '#1f1b2b' : '#0b0712';
  px(c, x - 22, y - 18, 44, 30, out);
  px(c, x - 20, y - 16, 40, 26, dg.wallFace || '#5c5868');
  px(c, x - 10, y - 4,  20, 14, doorCol);
}

/* ============================================================
   10. 大世界渲染
   ============================================================ */
function renderWorldMap() {
  if (!WM) initWorldMapState();
  updateWorldMap();

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0e1624';
  ctx.fillRect(0, 0, WM_VIEW_W, WM_VIEW_H);

  const ox = -Math.round(WM.camX);
  const oy = -Math.round(WM.camY);

  // 1. 啟用分區快取
  for (const sec of WM.activeSectors) {
    const cached = WM.sectorCache.get(sec.id);
    if (!cached) continue;
    const sx = sec.gx * WM_SEC_W + ox;
    const sy = sec.gy * WM_SEC_H + oy;
    if (sx + WM_SEC_W < 0 || sx > WM_VIEW_W || sy + WM_SEC_H < 0 || sy > WM_VIEW_H) continue;
    ctx.drawImage(cached, sx, sy);
  }

  // 2. 艾瑟利亞城鎮地標（嚴格置中於道路中線）
  const tx = WM_TOWN_POS.x + ox, ty = WM_TOWN_POS.y + oy;
  if (tx > -140 && tx < WM_VIEW_W + 140 && ty > -140 && ty < WM_VIEW_H + 140) {
    drawWorldTownLandmark(ctx, tx, ty, animTick);
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,14,10,0.88)';
    ctx.fillRect(tx - 56, ty - 106, 112, 18);
    ctx.fillStyle = '#ffe08a';
    ctx.fillText('🏘️ 艾瑟利亞城鎮', tx, ty - 93);
  }

  // 3. 8 座地下城主題地標（嚴格置中於道路中線）
  for (const dg of DUNGEONS) {
    const dp = getWmDungeonPos(dg);
    const sx = dp.x + ox, sy = dp.y + oy;
    if (sx < -100 || sx > WM_VIEW_W + 100 || sy < -100 || sy > WM_VIEW_H + 100) continue;

    const locked = G.level < dg.minLv;
    const cleared = G.clearedDungeons.includes(dg.id);
    const isActiveRun = (G.savedDungeonRun && Number(G.savedDungeonRun.dungeonId) === Number(dg.id));

    drawWorldDungeonLandmark(ctx, sx, sy, dg, locked, cleared, isActiveRun, animTick);

    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15,10,24,0.88)';
    ctx.fillRect(sx - 62, sy - 76, 124, 16);
    ctx.fillStyle = locked ? '#b8b2cc' : (isActiveRun ? '#ffe066' : (cleared ? '#7ef2c8' : '#ffd2d7'));
    ctx.fillText(`${isActiveRun ? '📍' : ''}${dg.id}.${dg.name} Lv.${dg.minLv}`, sx, sy - 64);
  }

  // 4. 啟用分區內的可蒐集要素與地下城同款魔物
  for (const sec of WM.activeSectors) {
    const rt = WM.sectorRuntime[sec.id];
    if (!rt) continue;

    for (const col of rt.collectibles) {
      const sx = col.x + ox, sy = col.y + oy;
      if (sx < -32 || sx > WM_VIEW_W + 32 || sy < -32 || sy > WM_VIEW_H + 32) continue;

      if (col.type === 'chest') {
        if (typeof drawChestSprite === 'function') {
          drawChestSprite(ctx, sx - 16, sy - 16, 1.0, col.collected, col.rare, col.advanced);
        } else if (!col.collected) {
          px(ctx, sx - 8, sy - 7, 16, 13, '#8c5323');
        }
      } else if (col.type === 'pot') {
        if (typeof drawPotSprite === 'function') {
          drawPotSprite(ctx, sx, sy, col.collected);
        } else if (!col.collected) {
          px(ctx, sx - 5, sy - 6, 10, 11, '#b8623d');
        }
      } else if (col.type === 'shard' && !col.collected) {
        const bob = Math.round(Math.sin(animTick * 0.14 + col.x) * 2);
        const rarColor = (typeof rarityByName === 'function') ? rarityByName(col.rarityKey).color : '#f7c948';
        ctx.fillStyle = 'rgba(20, 16, 28, 0.35)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 8, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rarColor + '44';
        ctx.beginPath(); ctx.arc(sx, sy + bob, 11, 0, Math.PI * 2); ctx.fill();

        const shardRec = getShopShardImage(col.rarityKey);
        if (shardRec && shardRec.ready && !shardRec.failed) {
          ctx.drawImage(shardRec.img, sx - 11, sy - 11 + bob, 22, 22);
        } else {
          px(ctx, sx - 4, sy - 5 + bob, 8, 10, rarColor);
        }
      }
    }

    for (const m of rt.monsters) {
      const sx = m.x + ox, sy = m.y + oy;
      if (sx < -40 || sx > WM_VIEW_W + 40 || sy < -40 || sy > WM_VIEW_H + 40) continue;
      const bob = Math.sin(animTick * 0.12 + m.homeX) * 2;

      if (typeof drawEnemySprite === 'function') {
        drawEnemySprite(ctx, sx - 16, sy - 22 + bob, 1.35, m.kind, m.tint, false, null, m.dgId, m.dpId);
      } else {
        px(ctx, sx - 7, sy - 10 + bob, 14, 14, elemById(m.element).color);
      }

      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,10,24,0.82)';
      ctx.fillRect(sx - 20, sy - 33 + bob, 40, 12);
      ctx.fillStyle = '#ffe08a';
      ctx.fillText(`Lv.${m.lv}`, sx, sy - 24 + bob);
    }
  }

  // 5. 陶罐破碎粒子
  for (const pt of WM.potParticles) {
    px(ctx, pt.x + ox, pt.y + oy, pt.sz, pt.sz, pt.col);
  }

  // 6. 跟隨隨從與主角
  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = WM.trail[Math.min(WM.trail.length - 1, (idx + 1) * 14)] || WM.player;
    drawCompanionSprite(ctx, pt.x + ox - 14, pt.y + oy - 22, 0.9, cid, animTick + idx * 8, pt.dir);
  });
  drawHeroSprite(ctx, WM.player.x + ox - 15, WM.player.y + oy - 28, 1, G.gender, G.classId, WM.player.frame, null, null, WM.player.dir);

  // 7. 氣候粒子
  const curSec = getSectorAtWorldPos(WM.player.x, WM.player.y);
  const curBiome = curSec ? curSec.biome : 'plain';
  if (curBiome === 'snow' || curBiome === 'volcano' || curBiome === 'void') {
    for (const wp of WM.weatherParticles) {
      wp.y += (curBiome === 'volcano' ? -wp.speed : wp.speed);
      wp.x += Math.sin(animTick * 0.03 + wp.y * 0.05) * 0.45;
      if (wp.y > WM_VIEW_H) wp.y = 0;
      if (wp.y < 0) wp.y = WM_VIEW_H;
      if (wp.x > WM_VIEW_W) wp.x = 0;
      if (wp.x < 0) wp.x = WM_VIEW_W;
      const col = curBiome === 'snow' ? 'rgba(255,255,255,0.78)' : (curBiome === 'volcano' ? 'rgba(255,140,40,0.82)' : 'rgba(200,130,255,0.65)');
      px(ctx, wp.x, wp.y, wp.size, wp.size, col);
    }
  }

  // 8. 點擊移動目標圈
  if (WM.target) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(WM.target.x + ox, WM.target.y + oy, 7 + Math.sin(animTick * 0.25) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/* ============================================================
   11. 精簡版快速移動選單（僅保留城鎮與探索中的地下城）
   ============================================================ */
function openQuickTravelModal() {
  const savedRun = G && G.savedDungeonRun ? G.savedDungeonRun : null;
  const activeRunId = savedRun ? Number(savedRun.dungeonId) : null;
  const activeDg = activeRunId ? DUNGEONS.find(d => Number(d.id) === activeRunId) : null;

  openModal(`
    <div class="modal-header">
      <h2>🧭 大世界快速移動</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      <button class="btn btn-green" id="qtTown" style="text-align:left;padding:12px;">
        🏘️ <strong>艾瑟利亞城鎮</strong>（藥店・打鐵舖・公會・遊樂場）
      </button>
      ${activeDg ? `
        <button class="btn btn-primary" id="qtActiveDg" style="text-align:left;padding:12px;border:2px solid #ffe066;">
          📍 <strong>立即傳送至探索中：#${activeDg.id} ${activeDg.name}</strong>（直接接續第 ${savedRun.floor} 層）
        </button>
      ` : `
        <div class="card-item" style="font-size:12px;color:var(--muted);text-align:center;padding:10px;">
          目前沒有正在攻略中的地下城，請先在大地圖探索並進入任一地下城。
        </div>
      `}
    </div>
  `);

  $('mClose').onclick = closeModal;

  $('qtTown').onclick = () => {
    AudioSys.sfxClick();
    closeModal();
    if (WM) {
      WM.player.x = WM_TOWN_POS.x;
      WM.player.y = WM_TOWN_POS.y + 72;
      WM.target = null;
      updateActiveSectors();
      updateWorldCamera(true);
    }
    if (typeof enterTown === 'function') enterTown();
    else setMode('town');
  };

  if ($('qtActiveDg') && activeDg && savedRun) {
    $('qtActiveDg').onclick = () => {
      if (G.level < activeDg.minLv) {
        AudioSys.sfxWrong();
        return showToast(`🔒 等級不足（需要 Lv.${activeDg.minLv}）！`);
      }
      AudioSys.sfxClick();
      closeModal();

      const dp = getWmDungeonPos(activeDg);
      if (WM) {
        WM.player.x = dp.x;
        WM.player.y = dp.y + 52;
        WM.target = null;
        updateActiveSectors();
        updateWorldCamera(true);
      }

      if (typeof DG !== 'undefined' && DG && DG._isWorldBattle) DG = null;
      if (typeof resumeDungeonRun === 'function') {
        resumeDungeonRun(activeDg, savedRun);
        showToast(`🧭 已快速傳送回「${activeDg.name}」第 ${savedRun.floor} 層！`);
      } else {
        openDungeonEntryModal(activeDg);
      }
    };
  }
}

function populateMapLabels() { const l = $('mapLabelsLayer'); if (l) l.innerHTML = ''; }
function populateDungeonChips() { populateMapLabels(); }

/* ============================================================
   12. 畫布點擊移動、地下城尋路與入口彈窗
   ============================================================ */
function findDungeonPath(sx, sy, gx, gy) {
  if (gx < 0 || gx >= MW || gy < 0 || gy >= MH || DG.grid[gy][gx] !== 0) {
    let best = null, bestD = 999;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx, ny = gy + dy;
        if (nx >= 0 && nx < MW && ny >= 0 && ny < MH && DG.grid[ny][nx] === 0) {
          const dd = Math.hypot(dx, dy);
          if (dd < bestD) { bestD = dd; best = { x: nx, y: ny }; }
        }
      }
    }
    if (!best) return [];
    gx = best.x; gy = best.y;
  }
  const q = [[sx, sy]];
  const prev = new Map();
  const key = (a, b) => a + ',' + b;
  prev.set(key(sx, sy), null);
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  let found = false;
  while (q.length) {
    const [cx, cy] = q.shift();
    if (cx === gx && cy === gy) { found = true; break; }
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      const k = key(nx, ny);
      if (nx >= 0 && nx < MW && ny >= 0 && ny < MH && DG.grid[ny][nx] === 0 && !prev.has(k)) {
        prev.set(k, [cx, cy]);
        q.push([nx, ny]);
      }
    }
  }
  if (!found) return [];
  const res = [];
  let cur = [gx, gy];
  while (cur) {
    res.push({ x: (cur[0] + 0.5) * TILE, y: (cur[1] + 0.5) * TILE });
    cur = prev.get(key(cur[0], cur[1]));
  }
  res.reverse();
  if (res.length > 1) res.shift();
  return res;
}

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const aspect = 16 / 9;
  const rAspect = rect.width / Math.max(1, rect.height);
  let cx, cy;
  if (Math.abs(rAspect - aspect) > 0.05) {
    if (rAspect < aspect) {
      const drawnW = rect.height * aspect;
      const offX = (drawnW - rect.width) / 2;
      cx = ((e.clientX - rect.left) + offX) * (640 / drawnW);
      cy = (e.clientY - rect.top) * (360 / rect.height);
    } else {
      const drawnH = rect.width / aspect;
      const offY = (drawnH - rect.height) / 2;
      cx = (e.clientX - rect.left) * (640 / rect.width);
      cy = ((e.clientY - rect.top) + offY) * (360 / drawnH);
    }
  } else {
    cx = (e.clientX - rect.left) * (640 / rect.width);
    cy = (e.clientY - rect.top) * (360 / rect.height);
  }
  if (MODE === 'battle' && BT && !$('modalBackdrop').classList.contains('open')) {
    const spots = [
      { idx: 0, x: 455, y: 185, alive: BT.enemy.hp > 0 },
      { idx: 1, x: 372, y: 168, alive: !!(BT.reinforcements && BT.reinforcements[0] && BT.reinforcements[0].hp > 0) },
      { idx: 2, x: 526, y: 172, alive: !!(BT.reinforcements && BT.reinforcements[1] && BT.reinforcements[1].hp > 0) }
    ];
    let bestHit = null, bestDist = 48;
    for (const sp of spots) {
      if (!sp.alive) continue;
      const d = Math.hypot(cx - sp.x, cy - sp.y);
      if (d < bestDist) { bestDist = d; bestHit = sp.idx; }
    }
    if (bestHit !== null) setBattleTarget(bestHit);
    return;
  }
  if (MODE === 'world' && WM && !$('modalBackdrop').classList.contains('open')) {
    const wx = cx * 1.5 + WM.camX;
    const wy = cy * 1.5 + WM.camY;
    if (!isWorldBlocked(wx, wy)) {
      WM.target = { x: wx, y: wy };
      AudioSys.sfxClick();
    }
    return;
  }
  if (MODE === 'dungeon' && DG && !$('modalBackdrop').classList.contains('open')) {
    const z = getDungeonZoom();
    const wx = (cx * 1.5) / z + DG.camX;
    const wy = (cy * 1.5) / z + DG.camY;
    const stx = Math.floor(DG.player.x / TILE), sty = Math.floor(DG.player.y / TILE);
    const gtx = Math.floor(wx / TILE), gty = Math.floor(wy / TILE);
    DG.path = [];
    DG.targetMarker = null;
    if (stx === gtx && sty === gty && canWalk(wx, wy)) {
      DG.path = [{ x: wx, y: wy }];
      DG.targetMarker = { x: wx, y: wy };
      AudioSys.sfxClick();
      return;
    }
    const path = findDungeonPath(stx, sty, gtx, gty);
    if (path.length > 0) {
      if (canWalk(wx, wy) && Math.hypot(wx - path[path.length - 1].x, wy - path[path.length - 1].y) < TILE) {
        path[path.length - 1] = { x: wx, y: wy };
      }
      if (path.length > 1 && Math.hypot(path[1].x - DG.player.x, path[1].y - DG.player.y) < TILE * 1.15) {
        path.shift();
      }
      DG.path = path;
      DG.targetMarker = { x: path[path.length - 1].x, y: path[path.length - 1].y };
      AudioSys.sfxClick();
    }
  }
});

function openDungeonEntryModal(d) {
  const locked = G.level < d.minLv;
  const cleared = G.clearedDungeons.includes(d.id);
  const savedRun = (G.savedDungeonRun && Number(G.savedDungeonRun.dungeonId) === Number(d.id)) ? G.savedDungeonRun : null;
  openModal(`
    <div class="modal-header">
      <h2>🔴 #${d.id} ${d.name}（${d.theme}）</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="grid-2" style="margin-bottom:10px;">
      <div class="card-item"><strong>建議 / 最低等級：</strong>Lv.${d.minLv} ${locked ? '<span style="color:#ff7b86">(等級不足)</span>' : '<span style="color:#7ef2c8">(可挑戰)</span>'}</div>
      <div class="card-item"><strong>地下城樓層：</strong>共 ${d.floors} 層（第 ${d.floors} 層為終點寶箱房）</div>
      <div class="card-item"><strong>中繼守護：</strong>${d.midBoss || '無'}</div>
      <div class="card-item"><strong>最終守護：</strong>${d.bigBoss || '無'}</div>
    </div>
    ${savedRun ? `<div class="card-item" style="margin-bottom:10px;border-color:var(--accent);background:#2a2548;"><strong>💾 探索中斷存檔：</strong>上次停留在 <strong>第 ${savedRun.floor} 層 / 共 ${d.floors} 層</strong>，可直接免費接續冒險！</div>` : ''}
    <div class="card-item" style="margin-bottom:12px;">
      <strong>🎁 探索機制說明：</strong>每層有 3~5 個寶箱，開啟時可回答自然科題目升級獎品！探索途中隨時可按「暫存並返回大地圖」，下次可從相同樓層接續。
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <div style="font-size:13px;">剩餘冒險體力：<strong style="color:var(--accent)">⚡ ${G.stamina} / ${G.maxStamina}</strong> ${cleared ? '｜✅ 已通關' : ''}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${G.stamina <= 0 ? '<button class="btn btn-primary" id="btnNeedStamina">📚 答題補充體力 (+1)</button>' : ''}
        ${savedRun ? `<button class="btn btn-gold" id="btnResumeDg" ${locked ? 'disabled' : ''}>▶️ 接續第 ${savedRun.floor} 層</button>` : ''}
        <button class="btn btn-green" id="btnEnterDg" ${(locked || G.stamina <= 0) ? 'disabled' : ''}>${savedRun ? '🔄 消耗 1 體力重頭開始' : '⚔️ 消耗 1 體力進入'}</button>
      </div>
    </div>
  `);
  $('mClose').onclick = closeModal;
  if ($('btnNeedStamina')) $('btnNeedStamina').onclick = () => openStaminaQuizModal();
  if ($('btnResumeDg')) $('btnResumeDg').onclick = () => {
    if (G.level < d.minLv) return;
    closeModal();
    resumeDungeonRun(d, savedRun);
  };
  $('btnEnterDg').onclick = () => {
    if (G.level < d.minLv || G.stamina <= 0) return;
    G.stamina--;
    G.hp = maxHpForLv(G.level);
    G.mp = maxMpForLv(G.level);
    clearSavedDungeonRun(true);
    persist();
    closeModal();
    enterDungeon(d);
  };
}

/* ============================================================
   13. 安全出城與手機觸控即時綁定
   ============================================================ */
function exitTownToWorld() {
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof closeTownModal === 'function') closeTownModal();
  if (typeof closeModal === 'function') closeModal();
  if (typeof DG !== 'undefined' && DG && DG._isWorldBattle) DG = null;
  if (typeof BT !== 'undefined') BT = null;

  if (!WM) initWorldMapState();
  WM.player.x = WM_TOWN_POS.x;
  WM.player.y = WM_TOWN_POS.y + 72;
  WM.player.dir = 'down';
  WM.player.moving = false;
  WM.target = null;
  WM.nearbyInteract = null;
  WM.encounterCooldown = 90;

  if (G) G.worldPos = { x: Math.round(WM.player.x), y: Math.round(WM.player.y), v: 4 };
  updateActiveSectors();
  updateWorldCamera(true);
  if (typeof setMode === 'function') setMode('world');
}

window.addEventListener('DOMContentLoaded', () => {
  const btnInt = $('btnWmInteract');
  if (btnInt) {
    let lastTap = 0;
    const fireInteract = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      const now = Date.now();
      if (now - lastTap < 260) return;
      lastTap = now;
      triggerWorldInteract();
    };
    btnInt.addEventListener('pointerdown', fireInteract);
    btnInt.onclick = fireInteract;
  }

  const btnQt = $('btnQuickTravel');
  if (btnQt) {
    btnQt.onclick = (e) => {
      if (e) e.stopPropagation();
      AudioSys.sfxClick();
      openQuickTravelModal();
    };
  }

  const btnExit = $('btnExitTown');
  if (btnExit) {
    btnExit.onclick = (e) => {
      if (e) e.stopPropagation();
      exitTownToWorld();
    };
  }
});