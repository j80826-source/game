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

// GBA 薩爾達縮小帽風格：高彩度鮮明草地、暖金土路與高對比深色岩壁
const WM_BIOME_PALETTES = {
  ocean:    { base: '#1e6eb8', dark: '#15508c', light: '#479de0', spec: '#b3e8ff', road: '#d9b870', cliff: '#7a5233' },
  water:    { base: '#2c8ae0', dark: '#1e6bb5', light: '#68b9f2', spec: '#dcf4ff', road: '#d9b870', cliff: '#7a5233' },
  beach:    { base: '#f0dc92', dark: '#d6be6b', light: '#faf0c5', spec: '#fffbe3', road: '#d4a657', cliff: '#9c6c38' },
  plain:    { base: '#8cd64f', dark: '#6eb83b', light: '#b3ed6d', spec: '#d7ff99', road: '#e3bf59', cliff: '#96613a' },
  town:     { base: '#82cf59', dark: '#65b041', light: '#a9e878', spec: '#d1ffad', road: '#e0cfa2', cliff: '#7d7785' },
  forest:   { base: '#4ea84f', dark: '#35853b', light: '#73c768', spec: '#a6e88e', road: '#cca65e', cliff: '#6b492c' },
  swamp:    { base: '#477f62', dark: '#305e47', light: '#64a380', spec: '#8fd1ab', road: '#a69265', cliff: '#404d3c' },
  mountain: { base: '#c99357', dark: '#a66f38', light: '#e3ad6d', spec: '#f7cf97', road: '#e3bd7d', cliff: '#7d4423' },
  snow:     { base: '#dceef8', dark: '#b8d7e8', light: '#f4fbff', spec: '#ffffff', road: '#a8c6db', cliff: '#5b7894' },
  volcano:  { base: '#573129', dark: '#3d1f19', light: '#734237', spec: '#ff803b', road: '#8a533f', cliff: '#2b130f' },
  steam:    { base: '#8c7256', dark: '#6b533b', light: '#ad9070', spec: '#f0bc68', road: '#c9a36f', cliff: '#473322' },
  ruins:    { base: '#86a868', dark: '#688a4c', light: '#a6c785', spec: '#d0e8b0', road: '#ccc09f', cliff: '#5e584c' },
  bay:      { base: '#76cc68', dark: '#57ab4b', light: '#9ae386', spec: '#c9f7b5', road: '#debd6d', cliff: '#7a5233' },
  desert:   { base: '#edc664', dark: '#cfa446', light: '#fae08f', spec: '#fff4c4', road: '#c9943e', cliff: '#96612a' },
  void:     { base: '#34224f', dark: '#241638', light: '#4d3373', spec: '#cc91ff', road: '#664d8a', cliff: '#190e2b' }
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

  // 深水區與柔和波浪色彩（參考寶可夢黑白自由樂園島：鮮亮湛藍＋柔順斜波＋層次白浪）
  const deepNoise = Math.sin(tx * 0.32 + 0.5) * Math.cos(ty * 0.32 - 0.3) + (wmHash(tx, ty) - 0.5) * 0.18;
  const isDeep = allSurrounded && (isOcean ? deepNoise > 0.18 : deepNoise > 0.42);

  const pal = isSwamp
    ? {
        base: '#28756a', deep: '#1b574f', swell: '#338c7e',
        ribbon: 'rgba(130, 214, 196, 0.32)', glint: 'rgba(210, 250, 240, 0.45)',
        shallow: '#5db8a6', shallowGlow: 'rgba(130, 224, 206, 0.48)',
        foamMid: '#c4f2e6', foam: '#eefcf8'
      }
    : {
        base: '#1f74c7', deep: '#165aa3', swell: '#2d86db',
        ribbon: 'rgba(128, 208, 255, 0.36)', glint: 'rgba(218, 246, 255, 0.52)',
        shallow: '#4eb0eb', shallowGlow: 'rgba(145, 224, 255, 0.54)',
        foamMid: '#bfeaff', foam: '#f4fbff'
      };

  // 1. 乾淨鮮亮的湛藍底色
  c.fillStyle = isDeep ? pal.deep : pal.base;
  c.fillRect(sx, sy, WM_TILE, WM_TILE);

  // 2. 柔順連續的斜向水波紋（跨瓦片無縫流動，取代雜亂的橫條磚紋）
  const phase = (tx * 1.15 + ty * 0.85);
  const swellWave = Math.sin(phase);
  if (swellWave > 0.12) {
    c.fillStyle = pal.swell;
    c.beginPath();
    c.ellipse(sx + 16, sy + 14, 15, 7, -0.45, 0, Math.PI * 2);
    c.fill();
  }
  // 細長柔和的斜向波浪高光絲帶
  c.strokeStyle = pal.ribbon;
  c.lineWidth = 2;
  c.lineCap = 'round';
  const rOffX = ((tx * 7 + ty * 13) % 10) - 5;
  const rOffY = ((tx * 11 + ty * 5) % 8) - 4;
  c.beginPath();
  c.moveTo(sx + 4 + rOffX, sy + 11 + rOffY);
  c.quadraticCurveTo(sx + 12 + rOffX, sy + 6 + rOffY, sx + 22 + rOffX, sy + 5 + rOffY);
  c.stroke();

  if (wmHash(tx * 2.3, ty * 1.7) > 0.35) {
    c.strokeStyle = pal.glint;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sx + 10, sy + 24);
    c.quadraticCurveTo(sx + 17, sy + 20, sx + 26, sy + 20);
    c.stroke();
  }

  // 3. 急流瀑布白水條紋（北方高地與蒸氣溪谷）
  if ((sec.biome === 'mountain' || sec.biome === 'steam') && info.type === 'water') {
    c.fillStyle = 'rgba(215, 245, 255, 0.45)';
    c.fillRect(sx + 6, sy, 4, WM_TILE);
    c.fillRect(sx + 19, sy, 4, WM_TILE);
    c.fillStyle = 'rgba(255, 255, 255, 0.68)';
    c.fillRect(sx + 7, sy + ((ty * 7) % 16), 2, 10);
  }

  // 4. 岸邊柔和淺灘漸層與圓弧層次白浪（參考附圖蓬鬆海浪邊緣）
  const drawFoamBand = (x1, y1, x2, y2, nx, ny) => {
    // 亮天藍淺水過渡帶（嚴格朝水域內側延伸）
    c.fillStyle = pal.shallowGlow;
    if (y1 === y2) {
      c.fillRect(sx, ny > 0 ? y1 : y1 - 12, WM_TILE, 12);
    } else {
      c.fillRect(nx > 0 ? x1 : x1 - 12, sy, 12, WM_TILE);
    }
    // 較濃淺灘內帶
    c.fillStyle = pal.shallow;
    if (y1 === y2) {
      const top = ny > 0 ? y1 : y1 - 8;
      c.fillRect(0 + sx, top, WM_TILE, 8);
    } else {
      const left = nx > 0 ? x1 : x1 - 8;
      c.fillRect(left, sy, 8, WM_TILE);
    }
    // 外層淡藍白浪花泡
    c.fillStyle = pal.foamMid;
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const fx = x1 + (x2 - x1) * t;
      const fy = y1 + (y2 - y1) * t;
      const rad = 5 + ((tx + ty + i) % 2) * 1.5;
      c.beginPath();
      c.arc(fx + nx * 4, fy + ny * 4, rad, 0, Math.PI * 2);
      c.fill();
    }
    // 最靠岸亮白浪緣
    c.fillStyle = pal.foam;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const fx = x1 + (x2 - x1) * t;
      const fy = y1 + (y2 - y1) * t;
      const rad = 3.5 + ((tx * 3 + ty + i) % 2) * 1.2;
      c.beginPath();
      c.arc(fx + nx * 2, fy + ny * 2, rad, 0, Math.PI * 2);
      c.fill();
    }
  };

  if (!nW) {
    drawFoamBand(sx, sy + 1, sx + WM_TILE, sy + 1, 0, 1);
    c.fillStyle = 'rgba(10, 34, 68, 0.24)'; c.fillRect(sx, sy, WM_TILE, 2);
  }
  if (!sW) {
    drawFoamBand(sx, sy + WM_TILE - 1, sx + WM_TILE, sy + WM_TILE - 1, 0, -1);
  }
  if (!wW) {
    drawFoamBand(sx + 1, sy, sx + 1, sy + WM_TILE, 1, 0);
  }
  if (!eW) {
    drawFoamBand(sx + WM_TILE - 1, sy, sx + WM_TILE - 1, sy + WM_TILE, -1, 0);
  }

  // 5. 海中點綴灰藍暗礁石（圓潤浪花圈）
  const hRock = wmHash(tx * 5.7, ty * 3.1);
  if (allSurrounded && hRock > 0.90) {
    const rx = sx + 8, ry = sy + 9;
    c.fillStyle = pal.foamMid;
    c.beginPath(); c.ellipse(rx + 8, ry + 11, 12, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = pal.foam;
    c.beginPath(); c.ellipse(rx + 8, ry + 11, 10, 2.5, 0, 0, Math.PI * 2); c.fill();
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

  // 細微地面起伏與像素草葉紋理（減少單色平塗感）
  c.fillStyle = pal.light;
  c.fillRect(sx + 3 + Math.floor(h * 4), sy + 5, 3, 2);
  c.fillRect(sx + 19, sy + 18 + Math.floor((1 - h) * 4), 4, 2);
  c.fillStyle = pal.dark;
  c.fillRect(sx + 4 + Math.floor(h * 4), sy + 7, 2, 2);
  c.fillRect(sx + 21, sy + 20 + Math.floor((1 - h) * 4), 2, 2);

  if (biome === 'plain' || biome === 'town' || biome === 'forest' || biome === 'bay') {
    if (h > 0.60 && biome !== 'town') {
      // 縮小帽風格小白花／藍花花海（移除不可燃的靜態裝飾灌木，確保地圖上所有草叢都能被燒掉）
      const fx = sx + 4 + Math.floor(h * 10);
      const fy = sy + 6 + Math.floor((1 - h) * 14);
      // 淺綠草梗
      c.fillStyle = pal.dark;
      c.fillRect(fx, fy + 4, 2, 4);
      c.fillRect(fx + 5, fy + 2, 2, 5);
      c.fillRect(fx + 9, fy + 5, 2, 3);
      // 花瓣與花蕊
      if (h > 0.80) {
        c.fillStyle = h > 0.90 ? '#fffbe6' : '#dff5ff';
        c.fillRect(fx - 1, fy + 1, 5, 5);
        c.fillRect(fx + 8, fy + 2, 4, 4);
        c.fillStyle = h > 0.90 ? '#ffd84d' : '#5cb8ff';
        c.fillRect(fx + 1, fy + 3, 2, 2);
        c.fillRect(fx + 9, fy + 3, 2, 2);
      } else {
        c.fillStyle = pal.spec;
        c.fillRect(fx + 1, fy + 2, 2, 2);
        c.fillRect(fx + 6, fy, 2, 2);
      }
    } else {
      // 輕微雙葉草紋理
      c.fillStyle = pal.dark;
      c.fillRect(sx + 10, sy + 16, 2, 4);
      c.fillRect(sx + 12, sy + 14, 2, 6);
      c.fillStyle = pal.light;
      c.fillRect(sx + 12, sy + 14, 2, 2);
    }
  } else if (biome === 'volcano') {
    c.fillStyle = '#29120e';
    c.fillRect(sx + 4, sy + 14, 18, 4);
    if (h > 0.72) {
      c.fillStyle = '#c42e1b'; c.fillRect(sx + 5, sy + 13, 16, 5);
      c.fillStyle = '#ff6e3b'; c.fillRect(sx + 7, sy + 14, 12, 3);
      c.fillStyle = '#ffe066'; c.fillRect(sx + 10, sy + 14, 6, 2);
    } else {
      c.fillStyle = '#40211b'; c.fillRect(sx + 18, sy + 6, 8, 5);
      c.fillStyle = '#6b3d33'; c.fillRect(sx + 18, sy + 6, 6, 2);
    }
  } else if (biome === 'snow') {
    if (h > 0.55) {
      c.fillStyle = '#9cc0d6'; c.fillRect(sx + 6, sy + 12, 16, 4);
      c.fillStyle = '#e8f7ff'; c.fillRect(sx + 5, sy + 10, 15, 3);
      c.fillStyle = '#ffffff'; c.fillRect(sx + 6, sy + 9, 10, 2);
    }
    if (h > 0.85) {
      c.fillStyle = '#ffffff';
      c.fillRect(sx + 22, sy + 6, 2, 6);
      c.fillRect(sx + 20, sy + 8, 6, 2);
    }
  } else if (biome === 'desert') {
    if (h > 0.45) {
      c.fillStyle = pal.dark; c.fillRect(sx + 3, sy + 15, 22, 3);
      c.fillStyle = pal.light; c.fillRect(sx + 5, sy + 12, 18, 3);
      c.fillStyle = pal.spec; c.fillRect(sx + 7, sy + 12, 10, 1);
    }
    if (h > 0.86) {
      c.fillStyle = '#9c6f33'; c.fillRect(sx + 20, sy + 22, 4, 3);
      c.fillStyle = '#d9ad66'; c.fillRect(sx + 20, sy + 21, 3, 2);
    }
  } else if (biome === 'steam') {
    // 低彩度無黑邊蒸氣金屬地板，柔和融入背景
    c.fillStyle = h > 0.65 ? '#8f8478' : '#857a6f';
    c.fillRect(sx, sy, WM_TILE, WM_TILE);
    // 淡柔接縫與微弱高光
    c.fillStyle = '#9c9286'; c.fillRect(sx + 1, sy + 1, WM_TILE - 2, 1); c.fillRect(sx + 1, sy + 1, 1, WM_TILE - 2);
    c.fillStyle = '#756b61'; c.fillRect(sx, sy + WM_TILE - 1, WM_TILE, 1); c.fillRect(sx + WM_TILE - 1, sy, 1, WM_TILE);
    // 柔和低對比四角鉚釘
    const rivets = [[5, 5], [25, 5], [5, 25], [25, 25]];
    for (const [rx, ry] of rivets) {
      c.fillStyle = '#b5a898'; c.fillRect(sx + rx, sy + ry, 2, 2);
    }
  } else if (biome === 'ruins') {
    if (h > 0.50) {
      // 低彩度無黑邊風化石磚，避免干擾前景角色與柱體辨識
      c.fillStyle = '#8b9484'; c.fillRect(sx + 2, sy + 2, 28, 28);
      c.fillStyle = '#9aa392'; c.fillRect(sx + 2, sy + 2, 28, 2); c.fillRect(sx + 2, sy + 2, 2, 28);
      c.fillStyle = '#7d8776'; c.fillRect(sx + 3, sy + 28, 27, 2); c.fillRect(sx + 28, sy + 3, 2, 27);
      // 淡色細裂縫與柔綠苔蘚
      c.fillStyle = '#727a6b'; c.fillRect(sx + 13, sy + 6, 1, 10); c.fillRect(sx + 14, sy + 14, 4, 1);
      c.fillStyle = '#6f8f66'; c.fillRect(sx + 3, sy + 22, 5, 4);
      c.fillStyle = '#80a175'; c.fillRect(sx + 4, sy + 22, 3, 2);
    }
  } else if (biome === 'void') {
    if (h > 0.72) {
      c.fillStyle = '#1b0d30'; c.fillRect(sx + 10, sy + 10, 12, 12);
      c.fillStyle = '#8a42f5'; c.fillRect(sx + 12, sy + 12, 8, 8);
      c.fillStyle = '#dcb5ff'; c.fillRect(sx + 14, sy + 14, 4, 4);
      c.fillStyle = '#ffffff'; c.fillRect(sx + 15, sy + 15, 2, 2);
    }
  }
}

function drawDetailedTreeOrProp(c, lx, ly, biome) {
  const x = Math.round(lx), y = Math.round(ly);

  // 統一向右下投射的柔和地面接觸陰影
  c.fillStyle = 'rgba(20, 14, 36, 0.34)';
  c.beginPath(); c.ellipse(x + 2, y + 6, 17, 7, 0, 0, Math.PI * 2); c.fill();

  if (biome === 'snow') {
    // 雪松：深色描邊＋多層針葉＋厚實立體積雪帽與藍灰背光
    c.fillStyle = '#241812'; c.fillRect(x - 5, y - 5, 10, 12);
    c.fillStyle = '#5c3b23'; c.fillRect(x - 4, y - 4, 8, 10);
    c.fillStyle = '#855836'; c.fillRect(x - 3, y - 4, 3, 9);
    // 底層樹冠
    c.fillStyle = '#182436';
    c.fillRect(x - 19, y - 16, 38, 16);
    c.fillRect(x - 15, y - 30, 30, 16);
    c.fillRect(x - 11, y - 42, 22, 14);
    c.fillRect(x - 6, y - 48, 12, 8);
    // 深松綠內層
    c.fillStyle = '#1f524a';
    c.fillRect(x - 17, y - 14, 34, 12);
    c.fillRect(x - 13, y - 28, 26, 13);
    c.fillRect(x - 9, y - 40, 18, 11);
    // 亮松綠受光
    c.fillStyle = '#387d71';
    c.fillRect(x - 15, y - 14, 18, 8);
    c.fillRect(x - 11, y - 28, 14, 9);
    c.fillRect(x - 7, y - 40, 10, 7);
    // 積雪陰影與亮白雪頂
    c.fillStyle = '#a8cce0';
    c.fillRect(x - 16, y - 15, 32, 6);
    c.fillRect(x - 12, y - 29, 24, 6);
    c.fillRect(x - 8, y - 41, 16, 6);
    c.fillStyle = '#f2faff';
    c.fillRect(x - 15, y - 17, 30, 5);
    c.fillRect(x - 11, y - 31, 22, 5);
    c.fillRect(x - 7, y - 42, 14, 5);
    c.fillRect(x - 4, y - 46, 8, 4);
  } else if (biome === 'desert') {
    // 立體仙人掌：深描邊、縱向稜紋高光、雙彎臂與小花苞
    c.fillStyle = '#182b17';
    c.fillRect(x - 7, y - 33, 14, 39);
    c.fillRect(x - 16, y - 23, 10, 7); c.fillRect(x - 16, y - 32, 7, 13);
    c.fillRect(x + 6, y - 18, 10, 7); c.fillRect(x + 9, y - 27, 7, 13);
    c.fillStyle = '#286930';
    c.fillRect(x - 5, y - 31, 10, 35);
    c.fillRect(x - 14, y - 21, 9, 4); c.fillRect(x - 14, y - 30, 4, 10);
    c.fillRect(x + 5, y - 16, 9, 4); c.fillRect(x + 10, y - 25, 4, 10);
    c.fillStyle = '#48a84a';
    c.fillRect(x - 4, y - 30, 5, 32);
    c.fillRect(x - 13, y - 29, 2, 9);
    c.fillRect(x + 11, y - 24, 2, 8);
    c.fillStyle = '#8be06e';
    c.fillRect(x - 3, y - 29, 2, 26);
    // 頂部沙漠小粉花
    c.fillStyle = '#ff6b93'; c.fillRect(x - 2, y - 36, 5, 4);
    c.fillStyle = '#ffe680'; c.fillRect(x, y - 35, 2, 2);
  } else if (biome === 'volcano') {
    // 火山熔岩玄武岩柱：硬朗切面光影＋發光岩漿裂隙
    c.fillStyle = '#170a08';
    c.fillRect(x - 13, y - 25, 26, 30);
    c.fillRect(x - 9, y - 33, 18, 10);
    c.fillStyle = '#381e1a';
    c.fillRect(x - 11, y - 23, 22, 26);
    c.fillRect(x - 7, y - 31, 14, 9);
    // 左上受光切面
    c.fillStyle = '#5c332b';
    c.fillRect(x - 10, y - 22, 9, 22);
    c.fillRect(x - 6, y - 30, 6, 8);
    // 熔岩裂隙
    c.fillStyle = '#ff5722';
    c.fillRect(x - 4, y - 21, 7, 15);
    c.fillRect(x - 8, y - 12, 16, 4);
    c.fillStyle = '#ffd54f';
    c.fillRect(x - 2, y - 18, 3, 9);
    c.fillRect(x - 5, y - 11, 10, 2);
    c.fillStyle = '#ffffff';
    c.fillRect(x - 1, y - 16, 2, 3);
  } else if (biome === 'void') {
    // 虛空奧術水晶：多面體切面高光與浮動碎晶
    c.fillStyle = '#170929';
    c.fillRect(x - 9, y - 36, 18, 40);
    c.fillRect(x - 6, y - 42, 12, 8);
    c.fillStyle = '#5e24bf';
    c.fillRect(x - 7, y - 34, 14, 36);
    c.fillStyle = '#8b46ff';
    c.fillRect(x - 7, y - 34, 8, 34);
    c.fillRect(x - 4, y - 40, 8, 8);
    c.fillStyle = '#d3a8ff';
    c.fillRect(x - 6, y - 33, 4, 24);
    c.fillRect(x - 3, y - 39, 3, 6);
    c.fillStyle = '#ffffff';
    c.fillRect(x - 5, y - 32, 2, 10);
    // 周邊懸浮微晶
    c.fillStyle = '#cc91ff';
    c.fillRect(x + 11, y - 26, 3, 5);
    c.fillRect(x - 14, y - 18, 3, 4);
  } else if (biome === 'beach') {
    // 海濱椰子樹：環紋彎曲樹幹＋放射狀受光棕櫚葉＋椰子
    c.fillStyle = '#331d0c';
    c.fillRect(x - 5, y - 26, 10, 32);
    c.fillStyle = '#825229';
    c.fillRect(x - 3, y - 24, 6, 28);
    c.fillStyle = '#b87b44';
    for (let k = -22; k < 2; k += 6) c.fillRect(x - 3, y + k, 4, 3);
    // 棕櫚葉暗邊與亮綠葉片
    c.fillStyle = '#142e1b';
    c.fillRect(x - 23, y - 35, 46, 11);
    c.fillRect(x - 17, y - 42, 34, 9);
    c.fillStyle = '#247330';
    c.fillRect(x - 21, y - 33, 42, 8);
    c.fillRect(x - 15, y - 40, 30, 6);
    c.fillStyle = '#47b849';
    c.fillRect(x - 19, y - 34, 38, 4);
    c.fillRect(x - 13, y - 40, 26, 4);
    c.fillStyle = '#96f06e';
    c.fillRect(x - 11, y - 40, 18, 2);
    // 椰子果實
    c.fillStyle = '#5c3416'; c.fillRect(x - 5, y - 26, 5, 5); c.fillRect(x + 1, y - 25, 5, 5);
    c.fillStyle = '#8c552b'; c.fillRect(x - 4, y - 25, 2, 2); c.fillRect(x + 2, y - 24, 2, 2);
  } else if (biome === 'steam') {
    // 蒸氣黃銅機械柱：深棕描邊、斜角頂蓋、齒輪凸緣與發光琥珀儀表
    c.fillStyle = '#26180f';
    c.fillRect(x - 13, y - 29, 26, 34);
    c.fillRect(x - 15, y - 33, 30, 7);
    c.fillRect(x - 15, y - 1, 30, 6);
    // 底座與柱身銅色
    c.fillStyle = '#6e4926';
    c.fillRect(x - 11, y - 27, 22, 30);
    c.fillStyle = '#a8763e';
    c.fillRect(x - 10, y - 26, 12, 28);
    c.fillStyle = '#d9a459';
    c.fillRect(x - 9, y - 25, 5, 26);
    // 頂蓋高光
    c.fillStyle = '#e8c174';
    c.fillRect(x - 13, y - 31, 26, 3);
    // 中央發光壓力儀表
    c.fillStyle = '#24170f'; c.fillRect(x - 6, y - 20, 12, 12);
    c.fillStyle = '#ff9d2e'; c.fillRect(x - 4, y - 18, 8, 8);
    c.fillStyle = '#fff0a3'; c.fillRect(x - 3, y - 17, 4, 4);
    // 黃銅橫帶與鉚釘
    c.fillStyle = '#52341b'; c.fillRect(x - 11, y - 6, 22, 2);
    c.fillStyle = '#ffe299'; c.fillRect(x - 9, y - 3, 2, 2); c.fillRect(x + 7, y - 3, 2, 2);
  } else if (biome === 'ruins' || biome === 'mountain') {
    // 遺跡／山岳凹槽石柱（縮小帽高對比立體光影、柱頭斜角、裂紋與苔蘚）
    c.fillStyle = '#231e24';
    // 柱頭、柱身、柱基外框
    c.fillRect(x - 13, y - 34, 26, 8);
    c.fillRect(x - 10, y - 27, 20, 27);
    c.fillRect(x - 13, y - 2, 26, 7);
    // 柱體底灰
    c.fillStyle = '#736d68';
    c.fillRect(x - 11, y - 32, 22, 5);
    c.fillRect(x - 8, y - 26, 16, 25);
    c.fillRect(x - 11, y - 1, 22, 4);
    // 凹槽縱向明暗（模擬希臘石柱立體圓柱感）
    c.fillStyle = '#9e978e';
    c.fillRect(x - 8, y - 26, 11, 25);
    c.fillStyle = '#d4cdc3';
    c.fillRect(x - 7, y - 26, 4, 25);
    c.fillRect(x - 10, y - 32, 16, 2);
    c.fillStyle = '#4d4843';
    c.fillRect(x - 2, y - 25, 2, 23);
    c.fillRect(x + 4, y - 25, 2, 23);
    // 石塊水平接縫與風化裂紋
    c.fillStyle = '#3b3633';
    c.fillRect(x - 8, y - 16, 16, 2);
    c.fillRect(x - 6, y - 14, 3, 2);
    // 柱頂亮邊高光
    c.fillStyle = '#f0ebe1';
    c.fillRect(x - 11, y - 32, 14, 2);
    c.fillRect(x - 10, y - 1, 10, 2);
    // 柱基與邊角青苔
    c.fillStyle = '#367532';
    c.fillRect(x - 10, y - 4, 7, 5);
    c.fillRect(x + 5, y - 32, 5, 4);
    c.fillStyle = '#6ec248';
    c.fillRect(x - 9, y - 4, 5, 2);
    c.fillRect(x + 6, y - 32, 3, 2);
  } else {
    // 薩爾達縮小帽標誌性圓潤大樹（深靛藍外框、紋理樹幹、4層葉簇球面光影）
    const isDark = (biome === 'swamp' || biome === 'forest');
    const outline = '#1b1430';
    const deep = isDark ? '#144028' : '#1b592c';
    const mid  = isDark ? '#246e3c' : '#329636';
    const hi   = isDark ? '#469e4f' : '#64cc3e';
    const top  = isDark ? '#82d672' : '#abfa66';

    // 樹幹（深描邊＋根部暗影＋垂直樹皮亮紋）
    c.fillStyle = outline;
    c.fillRect(x - 7, y - 10, 14, 17);
    c.fillStyle = '#4f2f16';
    c.fillRect(x - 5, y - 9, 10, 14);
    c.fillStyle = '#784a24';
    c.fillRect(x - 4, y - 9, 5, 13);
    c.fillStyle = '#a66d38';
    c.fillRect(x - 3, y - 8, 2, 10);

    // 外層深靛藍圓潤樹冠輪廓
    c.fillStyle = outline;
    c.fillRect(x - 21, y - 36, 42, 26);
    c.fillRect(x - 17, y - 44, 34, 39);
    c.fillRect(x - 11, y - 47, 22, 43);

    // 層 1：背光深綠底部弧影
    c.fillStyle = deep;
    c.fillRect(x - 19, y - 34, 38, 22);
    c.fillRect(x - 15, y - 42, 30, 35);
    c.fillRect(x - 10, y - 45, 20, 39);

    // 層 2：主體森林綠（微向左上方偏移以呈現立體球面）
    c.fillStyle = mid;
    c.fillRect(x - 18, y - 35, 34, 18);
    c.fillRect(x - 14, y - 42, 26, 29);
    c.fillRect(x - 9,  y - 44, 18, 32);

    // 層 3：受光亮翠綠葉簇（分群繪製營造蓬鬆樹葉感）
    c.fillStyle = hi;
    c.fillRect(x - 15, y - 37, 22, 12);
    c.fillRect(x - 11, y - 42, 18, 16);
    c.fillRect(x + 2,  y - 31, 11, 8);
    c.fillRect(x - 14, y - 24, 10, 6);

    // 層 4：左上頂點鮮明高光＋葉尖光斑
    c.fillStyle = top;
    c.fillRect(x - 11, y - 40, 12, 6);
    c.fillRect(x - 7,  y - 42, 8, 4);
    c.fillRect(x - 14, y - 33, 5, 3);
    c.fillRect(x + 3,  y - 30, 4, 2);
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
        c.fillStyle = 'rgba(15,24,48,0.40)'; c.fillRect(sx, sy + WM_TILE - 1, WM_TILE, 4);
        c.fillStyle = '#3b210e'; c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = '#8c5628'; c.fillRect(sx + 1, sy + 2, WM_TILE - 2, WM_TILE - 4);
        for (let k = 3; k < WM_TILE - 3; k += 7) {
          c.fillStyle = '#bf8549'; c.fillRect(sx + 2, sy + k, WM_TILE - 4, 4);
          c.fillStyle = '#dbab72'; c.fillRect(sx + 3, sy + k, WM_TILE - 6, 1);
          c.fillStyle = '#4a2912'; c.fillRect(sx + 4, sy + k + 1, 2, 2); c.fillRect(sx + WM_TILE - 6, sy + k + 1, 2, 2);
        }
        c.fillStyle = '#4a2811';
        c.fillRect(sx, sy, WM_TILE, 4);
        c.fillRect(sx, sy + WM_TILE - 4, WM_TILE, 4);
        c.fillStyle = '#a86b36';
        c.fillRect(sx, sy + 1, WM_TILE, 2);
        c.fillRect(sx, sy + WM_TILE - 3, WM_TILE, 2);
      } else if (info.type === 'cliff') {
        // 縮小帽風格岩壁：上方受光草／石帽沿＋垂直岩層紋理＋深色底接觸陰影
        c.fillStyle = pal.base; c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = '#241812'; c.fillRect(sx, sy + 2, WM_TILE, WM_TILE - 3);
        c.fillStyle = pal.cliff; c.fillRect(sx, sy + 5, WM_TILE, WM_TILE - 8);
        // 垂直岩塊切面與高光
        c.fillStyle = 'rgba(255,220,175,0.28)';
        c.fillRect(sx + 2, sy + 6, 8, WM_TILE - 12);
        c.fillRect(sx + 16, sy + 6, 10, WM_TILE - 13);
        c.fillStyle = 'rgba(24,12,8,0.34)';
        c.fillRect(sx + 12, sy + 6, 3, WM_TILE - 10);
        c.fillRect(sx + 27, sy + 6, 3, WM_TILE - 10);
        // 上緣鋸齒亮邊與草帽陰影
        c.fillStyle = '#d9ac7c'; c.fillRect(sx, sy + 3, WM_TILE, 4);
        c.fillStyle = pal.light; c.fillRect(sx, sy, WM_TILE, 3);
        c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(sx, sy + WM_TILE - 4, WM_TILE, 4);
      } else if (info.type === 'stair') {
        c.fillStyle = '#2b2016'; c.fillRect(sx, sy, WM_TILE, WM_TILE);
        for (let k = 1; k < WM_TILE - 1; k += 8) {
          c.fillStyle = '#ebe0c3'; c.fillRect(sx + 3, sy + k, WM_TILE - 6, 4);
          c.fillStyle = '#fff9e6'; c.fillRect(sx + 4, sy + k, WM_TILE - 8, 1);
          c.fillStyle = '#735a3c'; c.fillRect(sx + 3, sy + k + 4, WM_TILE - 6, 3);
        }
        // 兩側石階護邊
        c.fillStyle = '#a89f8d'; c.fillRect(sx, sy, 3, WM_TILE); c.fillRect(sx + WM_TILE - 3, sy, 3, WM_TILE);
      } else if (info.type === 'road' || info.type === 'plaza') {
        // 暖金土路＋自動草地柔邊＋細小鵝卵石點綴
        c.fillStyle = pal.road;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        const nT = getWorldTileInfo(tx, ty - 1).type;
        const sT = getWorldTileInfo(tx, ty + 1).type;
        const wT = getWorldTileInfo(tx - 1, ty).type;
        const eT = getWorldTileInfo(tx + 1, ty).type;
        const isPath = t => t === 'road' || t === 'plaza' || t === 'bridge' || t === 'stair';
        c.fillStyle = 'rgba(90, 60, 20, 0.28)';
        if (!isPath(nT)) c.fillRect(sx, sy, WM_TILE, 3);
        if (!isPath(sT)) c.fillRect(sx, sy + WM_TILE - 3, WM_TILE, 3);
        if (!isPath(wT)) c.fillRect(sx, sy, 3, WM_TILE);
        if (!isPath(eT)) c.fillRect(sx + WM_TILE - 3, sy, 3, WM_TILE);
        c.fillStyle = pal.base;
        if (!isPath(nT) && !isPath(wT)) c.fillRect(sx, sy, 4, 4);
        if (!isPath(nT) && !isPath(eT)) c.fillRect(sx + WM_TILE - 4, sy, 4, 4);
        if (!isPath(sT) && !isPath(wT)) c.fillRect(sx, sy + WM_TILE - 4, 4, 4);
        if (!isPath(sT) && !isPath(eT)) c.fillRect(sx + WM_TILE - 4, sy + WM_TILE - 4, 4, 4);
        // 路面明亮沙點與細石
        c.fillStyle = 'rgba(255,248,215,0.38)';
        if (h > 0.45) c.fillRect(sx + 6, sy + 7, 5, 3);
        if (h > 0.72) c.fillRect(sx + 19, sy + 13, 4, 2);
        c.fillStyle = 'rgba(110,72,24,0.22)';
        if (h < 0.50) c.fillRect(sx + 17, sy + 20, 4, 3);
        if (h < 0.28) c.fillRect(sx + 8, sy + 19, 3, 2);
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
        c.fillStyle = 'rgba(20,14,36,0.34)'; c.fillRect(sx, sy + WM_TILE - 3, WM_TILE, 5);
        c.fillStyle = '#2d2836'; c.fillRect(sx, sy + 2, WM_TILE, WM_TILE - 4);
        c.fillStyle = '#dbd6cb'; c.fillRect(sx + 1, sy + 4, WM_TILE - 2, WM_TILE - 8);
        c.fillStyle = '#f5f1e6'; c.fillRect(sx + 1, sy + 4, WM_TILE - 2, 5);
        // 磚塊縫與城垛凹凸
        c.fillStyle = '#8d8794';
        c.fillRect(sx + 1, sy + WM_TILE - 7, WM_TILE - 2, 4);
        c.fillRect(sx + 15, sy + 10, 2, 8);
        c.fillRect(sx + 1, sy + 16, WM_TILE - 2, 2);
        c.fillStyle = '#f5f1e6';
        c.fillRect(sx + 2, sy + 1, 8, 4);
        c.fillRect(sx + 18, sy + 1, 8, 4);
      }
    }
  }

  // 3. 大樹、石柱與障礙物已改至專屬 Y 排序圖層即時繪製（renderWorldMap），
  //    確保主角、隨從與怪物經過障礙物後方時可正確被遮蔽。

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
  const lvOffset = Math.floor(Math.random() * 5) - 2;
  const lv = Math.max(1, Math.min(100, playerLv + lvOffset));
  // 大地圖有 5% 機率將原本怪物替換為菁英魔物
  const isElite = Math.random() < 0.05;

  return {
    id: `wm_mob_${sec.id}_${slotIdx}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    secId: sec.id,
    dgId,
    x: mx, y: my,
    homeX: mx, homeY: my,
    dir: Math.random() * Math.PI * 2,
    lvOffset,
    lv,
    isElite,
    kind,
    dpId,
    element: (cfg && cfg.element) || 'grass',
    tint: isElite ? '#ff4d6d' : (dg.accentCol || '#58b860'),
    pal: null,
    name: (cfg && cfg.name) || `${dg.theme}魔物`,
    moveTimer: 50 + Math.floor(Math.random() * 70)
  };
}

function getBiomeFallbackDungeonId(biome) {
  const m = { snow: 6, volcano: 7, mountain: 7, void: 8, swamp: 2, forest: 2, town: 1, steam: 5, plain: 1, ruins: 5, beach: 3, bay: 3, desert: 4 };
  return m[biome] || 1;
}

function ensureWorldChestDailyReset() {
  if (!G || typeof todayStr !== 'function') return;
  const today = todayStr();
  if (G.worldChestDate !== today || !Array.isArray(G.worldOpenedChests)) {
    G.worldChestDate = today;
    G.worldOpenedChests = [];
  }
}

function refreshWorldBushes() {
  if (!WM || !WM.sectorRuntime) return;
  ensureWorldChestDailyReset();
  const openedSet = new Set((G && Array.isArray(G.worldOpenedChests)) ? G.worldOpenedChests : []);
  Object.values(WM.sectorRuntime).forEach(rt => {
    if (!rt || !Array.isArray(rt.collectibles)) return;
    rt.collectibles.forEach(c => {
      if (c.type === 'bush') c.collected = false;
      else if (c.type === 'chest') c.collected = openedSet.has(c.id);
    });
  });
}

function populateSectorEntities(sec) {
  ensureWorldChestDailyReset();
  const openedChests = new Set((G && Array.isArray(G.worldOpenedChests)) ? G.worldOpenedChests : []);
  const dgId = sec.dgId || getBiomeFallbackDungeonId(sec.biome);
  const dg = DUNGEONS.find(d => d.id === dgId) || DUNGEONS[0];

  const mobCount = (sec.biome === 'town') ? 0 : (sec.dgId ? 3 : 2);
  const monsters = [];
  for (let i = 0; i < mobCount; i++) {
    monsters.push(buildWorldMobForDungeon(dg, i, sec));
  }

  const collectibles = [];
  const types = ['shard', 'chest', 'pot', 'shard', 'pot', 'bush', 'bush', 'bush', 'bush', 'bush', 'bush', 'crate', 'flower'];
  const raritiesByBiome = {
    plain: 'common', beach: 'common', town: 'common',
    forest: 'fine', swamp: 'fine', bay: 'fine',
    desert: 'rare', mountain: 'rare', ruins: 'rare',
    steam: 'epic', snow: 'epic',
    volcano: 'legend', void: 'legend'
  };
  const rarKey = raritiesByBiome[sec.biome] || 'fine';

  const isCollectibleClear = (x, y, strict = true) => {
    if (isWorldBlocked(x, y, strict ? 14 : 12)) return false;
    const tx = Math.floor(x / WM_TILE);
    const ty = Math.floor(y / WM_TILE);
    if (isWorldTileSolid(tx, ty)) return false;
    // 避免被上下左右的大樹樹冠、石柱、城牆、岩壁或水域遮擋或卡住
    if (strict) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (isWorldTileSolid(tx + dx, ty + dy)) return false;
      }
      // 額外檢查斜下與正下方，避免樹冠從下方蓋住寶箱／碎片
      if (hasWorldPropAtTile(tx - 1, ty + 1) || hasWorldPropAtTile(tx + 1, ty + 1)) return false;
    } else {
      // 備援模式：至少確保自身與正下方無障礙物遮擋
      if (hasWorldPropAtTile(tx, ty + 1)) return false;
    }
    if (Math.hypot(x - WM_TOWN_POS.x, y - WM_TOWN_POS.y) < 140) return false;
    if (sec.dgPos && Math.hypot(x - sec.dgPos.x, y - sec.dgPos.y) < 92) return false;
    for (const ex of collectibles) {
      if (Math.hypot(x - ex.x, y - ex.y) < WM_TILE * 1.5) return false;
    }
    return true;
  };

  for (let i = 0; i < types.length; i++) {
    let placed = null;
    for (let pass = 0; pass < 2 && !placed; pass++) {
      const strict = (pass === 0);
      for (let attempt = 0; attempt < 60; attempt++) {
        const rx = 3 + Math.floor(wmHash(sec.gx * 19 + i * 7 + attempt * 3 + pass * 101, sec.gy * 23 + 3 + attempt) * (WM_SEC_COLS_TILES - 6));
        const ry = 3 + Math.floor(wmHash(sec.gy * 17 + 5 + attempt, sec.gx * 29 + i * 11 + attempt * 5 + pass * 73) * (WM_SEC_ROWS_TILES - 6));
        const x = sec.gx * WM_SEC_W + (rx + 0.5) * WM_TILE;
        const y = sec.gy * WM_SEC_H + (ry + 0.5) * WM_TILE;
        if (!isCollectibleClear(x, y, strict)) continue;
        placed = { x, y };
        break;
      }
    }
    if (!placed) continue;
    const colId = `${sec.id}_col_${i}`;
    collectibles.push({
      id: colId,
      type: types[i],
      rarityKey: rarKey,
      rare: (rarKey === 'legend' || rarKey === 'epic'),
      advanced: (rarKey === 'rare'),
      x: placed.x,
      y: placed.y,
      collected: (types[i] === 'chest') ? openedChests.has(colId) : false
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
  if (window._riftCutsceneActive) return;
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
    const isRunningNow = INPUT.joyActive ? !!INPUT.joySprint : !!WM.player.running;
    const dtScale = (typeof window !== 'undefined' && window.FRAME_DT_SCALE) ? window.FRAME_DT_SCALE : 1;
    const speed = (isRunningNow ? 4.4 : 2.7) * dtScale;
    const sx = (vx / mag) * speed;
    const sy = (vy / mag) * speed;
    WM.player.dir = Math.abs(sx) > Math.abs(sy) ? (sx < 0 ? 'left' : 'right') : (sy < 0 ? 'up' : 'down');

    let moved = false;
    if (!isWorldBlocked(WM.player.x + sx, WM.player.y)) { WM.player.x += sx; moved = true; }
    if (!isWorldBlocked(WM.player.x, WM.player.y + sy)) { WM.player.y += sy; moved = true; }
    if (!moved) WM.target = null;

    WM.player.moving = moved;
    if (moved && animTick % (isRunningNow ? 6 : 8) === 0) WM.player.frame = (WM.player.frame + 1) % 4;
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
      const distToPlayer = Math.hypot(WM.player.x - m.x, WM.player.y - m.y);
      const distFromHome = Math.hypot(m.x - m.homeX, m.y - m.homeY);
      const canAggro = (WM.encounterCooldown <= 0) && distToPlayer < 155 && distFromHome < 280;

      if (canAggro) {
        // 偵測到玩家進入警戒範圍，主動高速追擊（仍低於玩家步行速度 2.7，可閃避或逃離）
        m.chasing = true;
        const ang = Math.atan2(WM.player.y - m.y, WM.player.x - m.x);
        m.dir = ang;
        const chaseSpd = 1.95;
        const sx = Math.cos(ang) * chaseSpd;
        const sy = Math.sin(ang) * chaseSpd;
        if (!isWorldBlocked(m.x + sx, m.y, 11)) m.x += sx;
        if (!isWorldBlocked(m.x, m.y + sy, 11)) m.y += sy;
      } else {
        m.chasing = false;
        m.moveTimer--;
        if (m.moveTimer <= 0) {
          // 若離出生點太遠則優先往家方向遊蕩
          m.dir = distFromHome > 110
            ? Math.atan2(m.homeY - m.y, m.homeX - m.x)
            : Math.random() * Math.PI * 2;
          m.moveTimer = 50 + Math.floor(Math.random() * 80);
        }
        const nx = m.x + Math.cos(m.dir) * 0.65;
        const ny = m.y + Math.sin(m.dir) * 0.65;
        if ((distFromHome > 110 || Math.hypot(nx - m.homeX, ny - m.homeY) < 120) && !isWorldBlocked(nx, ny, 11)) {
          m.x = nx; m.y = ny;
        } else {
          // 撞到樹、水體或障礙物時立刻反向轉向，避免貼牆抖動
          m.dir += Math.PI * (0.7 + Math.random() * 0.6);
          m.moveTimer = 30;
        }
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
  if (!WM.nearbyInteract && typeof isRiftUnlocked === 'function' && isRiftUnlocked()) {
    const rp = getWmRiftPos();
    if (Math.hypot(WM.player.x - rp.x, WM.player.y - rp.y) < 62) {
      WM.nearbyInteract = { type: 'rift', label: '👁️ 凝視次元裂縫 (E)' };
    }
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
          const labelMap = {
            shard:  '💎 拾取結晶碎片 (E)',
            chest:  '📦 開啟寶箱 (E)',
            pot:    '🏺 打破陶罐 (E)',
            bush:   '🔥 焚燒草叢 (E)',
            crate:  '🪓 砸開木箱 (E)',
            flower: '🌿 採集魔力花 (E)'
          };
          WM.nearbyInteract = { type: 'collect', target: c, label: labelMap[c.type] || '✨ 互動 (E)' };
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
  } else if (it.type === 'rift') {
    AudioSys.sfxClick();
    openRiftEntryModal();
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
      ensureWorldChestDailyReset();
      if (!G.worldOpenedChests.includes(col.id)) G.worldOpenedChests.push(col.id);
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
    } else if (col.type === 'bush') {
      // 焚燒草叢：噴出橘紅火焰與煙灰粒子
      AudioSys.sfxHit();
      const fireCols = ['#ff4d1a', '#ff9021', '#ffe066', '#4a4340'];
      for (let k = 0; k < 16; k++) {
        const ang = (Math.PI * 2 * k) / 16 + Math.random() * 0.3;
        const isSmoke = k % 4 === 0;
        WM.potParticles.push({
          x: col.x + (Math.random() - 0.5) * 8,
          y: col.y + (Math.random() - 0.5) * 6,
          vx: Math.cos(ang) * (isSmoke ? 0.6 : 1.1 + Math.random() * 0.9),
          vy: isSmoke ? (-1.8 - Math.random() * 1.2) : (-2.0 - Math.random() * 1.6),
          sz: isSmoke ? 4 : 3,
          col: fireCols[k % fireCols.length],
          life: 22 + Math.floor(Math.random() * 14)
        });
      }
      const roll = Math.random();
      // 金幣掉落歸零、碎片掉落率 30%，其餘 70% 無掉落
      if (roll < 0.30) {
        G.shards.armor = (G.shards.armor || 0) + 1;
        showToast('🔥 燒掉草叢後發現了 裝備碎片 ×1！');
      }
    } else if (col.type === 'crate') {
      // 砸開木箱：噴出木屑粒子
      AudioSys.sfxHit();
      const woodCols = ['#6e411f', '#9c6234', '#c98a4b', '#f2c94c'];
      for (let k = 0; k < 12; k++) {
        const ang = (Math.PI * 2 * k) / 12 + Math.random() * 0.4;
        WM.potParticles.push({
          x: col.x, y: col.y,
          vx: Math.cos(ang) * (1.4 + Math.random() * 1.5),
          vy: Math.sin(ang) * (1.1 + Math.random() * 1.2) - 1.6,
          sz: 3, col: woodCols[k % woodCols.length], life: 20 + Math.floor(Math.random() * 10)
        });
      }
      const roll = Math.random();
      if (roll < 0.45) {
        const gAdd = Math.max(100, Math.min(300, Math.round(100 + G.level * 2)));
        G.gold += gAdd;
        showToast(`🪓 砸開木箱！獲得 💰${gAdd} 金幣！`);
      } else if (roll < 0.78) {
        G.items.mpPot = (G.items.mpPot || 0) + 1;
        showToast('🪓 砸開木箱！獲得 魔力藥水 ×1！');
      } else {
        G.shards.weapon = (G.shards.weapon || 0) + 1;
        showToast('🪓 砸開木箱！獲得 武器碎片 ×1！');
      }
    } else if (col.type === 'flower') {
      // 採集魔力花：回復 20% HP & MP，噴出柔光粒子
      if (AudioSys.sfxHeal) AudioSys.sfxHeal(); else AudioSys.sfxChest();
      const glowCols = ['#7ef2c8', '#a8f0ff', '#fff8bd', '#52c48c'];
      for (let k = 0; k < 12; k++) {
        const ang = (Math.PI * 2 * k) / 12;
        WM.potParticles.push({
          x: col.x, y: col.y,
          vx: Math.cos(ang) * 0.9,
          vy: -1.4 - Math.random() * 1.1,
          sz: 3, col: glowCols[k % glowCols.length], life: 22 + Math.floor(Math.random() * 10)
        });
      }
      const mHp = maxHpForLv(G.level), mMp = maxMpForLv(G.level);
      const hAdd = Math.max(1, Math.round(mHp * 0.2));
      const mAdd = Math.max(1, Math.round(mMp * 0.2));
      G.hp = Math.min(mHp, G.hp + hAdd);
      G.mp = Math.min(mMp, G.mp + mAdd);
      if (typeof updateTopHud === 'function') updateTopHud();
      showToast(`🌿 採集魔力花！回復 ${hAdd} HP 與 ${mAdd} MP！`);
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
      // 總獲得機率下修為 50%（20% 金幣、15% 裝備碎片、15% 魔力藥水、50% 空罐）
      if (roll < 0.20) {
        const potGold = Math.max(5, Math.min(120, Math.round(5 + G.level * 1.15)));
        G.gold += potGold;
        showToast(`🏺 打破路邊陶罐，撿到 ${potGold} 金幣！`);
      } else if (roll < 0.35) {
        G.shards.armor += 1;
        showToast('🏺 打破路邊陶罐，獲得 裝備碎片 ×1！');
      } else if (roll < 0.50) {
        G.items.mpPot = (G.items.mpPot || 0) + 1;
        showToast('🏺 打破路邊陶罐，獲得 魔力藥水 ×1！');
      }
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

function syncWorldMobLevel(mob) {
  if (!mob) return 1;
  const playerLv = Math.max(1, (G && G.level) || 1);
  if (typeof mob.lvOffset !== 'number' || isNaN(mob.lvOffset)) {
    mob.lvOffset = Math.max(-2, Math.min(2, (mob.lv || playerLv) - playerLv));
  }
  mob.lv = Math.max(1, Math.min(100, playerLv + mob.lvOffset));
  return mob.lv;
}

function startWorldBattle(mob, sec) {
  syncWorldMobLevel(mob);
  AudioSys.sfxEncounter();
  if ($('btnWmInteract')) $('btnWmInteract').style.display = 'none';
  if (typeof ctx !== 'undefined' && ctx && ctx.setTransform) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  showToast(mob.isElite ? `🔥 遭遇【菁英】Lv.${mob.lv} ${mob.name}！` : `⚠️ 遭遇 Lv.${mob.lv} ${mob.name}！`);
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
    isElite: !!mob.isElite,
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

  const extKey = WORLD_EXTERNAL_ASSETS.landmarks && WORLD_EXTERNAL_ASSETS.landmarks['dg' + dg.id];
  const ext = extKey ? getWorldAsset(extKey) : null;
  if (ext && ext.ready && !ext.failed) {
    c.drawImage(ext.img, x - 44, y - 64, 88, 88);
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

  // 1b. 即時動態晃動水波紋與岸邊呼吸白浪（僅掃描可視畫面瓦片，效能極佳）
  const minVisTx = Math.max(0, Math.floor(WM.camX / WM_TILE));
  const maxVisTx = Math.min(WM_GRID_X * WM_SEC_COLS_TILES - 1, Math.floor((WM.camX + WM_VIEW_W) / WM_TILE));
  const minVisTy = Math.max(0, Math.floor(WM.camY / WM_TILE));
  const maxVisTy = Math.min(WM_GRID_Y * WM_SEC_ROWS_TILES - 1, Math.floor((WM.camY + WM_VIEW_H) / WM_TILE));
  const tWave = animTick * 0.048;

  ctx.save();
  ctx.lineCap = 'round';
  for (let wty = minVisTy; wty <= maxVisTy; wty++) {
    for (let wtx = minVisTx; wtx <= maxVisTx; wtx++) {
      const wInfo = getWorldTileInfo(wtx, wty);
      if (wInfo.type !== 'ocean' && wInfo.type !== 'water') continue;

      const wx = wtx * WM_TILE + ox;
      const wy = wty * WM_TILE + oy;
      const phase = tWave + wtx * 0.85 + wty * 0.65;
      const swayX = Math.sin(phase) * 3.5;
      const swayY = Math.cos(phase * 0.8) * 1.6;
      const shimmer = 0.22 + 0.22 * (0.5 + 0.5 * Math.sin(phase * 1.35));

      // 斜向晃動波光絲帶
      ctx.strokeStyle = `rgba(210, 244, 255, ${shimmer.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + 5 + swayX, wy + 13 + swayY);
      ctx.quadraticCurveTo(wx + 13 + swayX, wy + 8 + swayY, wx + 22 + swayX, wy + 9 + swayY);
      ctx.stroke();

      // 次要細微閃光水波（錯開相位更自然）
      if (((wtx + wty) & 1) === 0) {
        const s2 = Math.sin(phase + 2.1);
        if (s2 > 0.15) {
          ctx.fillStyle = `rgba(240, 252, 255, ${(s2 * 0.48).toFixed(2)})`;
          ctx.fillRect(Math.round(wx + 14 - swayX * 0.8), Math.round(wy + 23 + swayY * 0.6), 7, 2);
        }
      }

      // 岸邊浪花輕微漲退晃動特效
      const tide = 1.5 + Math.sin(tWave * 1.15 + wtx * 0.7 + wty * 0.5) * 1.8;
      ctx.fillStyle = 'rgba(244, 252, 255, 0.55)';
      if (!isTileWaterLike(wtx, wty - 1)) {
        ctx.fillRect(wx + 2, wy + 2 + tide, 11, 2);
        ctx.fillRect(wx + 18, wy + 3 + tide, 10, 2);
      }
      if (!isTileWaterLike(wtx, wty + 1)) {
        ctx.fillRect(wx + 4, wy + WM_TILE - 5 - tide, 10, 2);
        ctx.fillRect(wx + 19, wy + WM_TILE - 4 - tide, 9, 2);
      }
      if (!isTileWaterLike(wtx - 1, wty)) {
        ctx.fillRect(wx + 2 + tide, wy + 4, 2, 10);
        ctx.fillRect(wx + 3 + tide, wy + 18, 2, 9);
      }
      if (!isTileWaterLike(wtx + 1, wty)) {
        ctx.fillRect(wx + WM_TILE - 4 - tide, wy + 5, 2, 9);
        ctx.fillRect(wx + WM_TILE - 5 - tide, wy + 19, 2, 9);
      }
    }
  }
  ctx.restore();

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

  // 3b. 破關後終局入口：北方正中央「次元裂縫」（手繪蠟筆巨眼，虹膜會隨時追蹤並往下凝視主角）
  if (typeof isRiftUnlocked === 'function' && isRiftUnlocked()) {
    const rp = getWmRiftPos();
    const rsx = rp.x + ox, rsy = rp.y + oy;
    if (rsx > -140 && rsx < WM_VIEW_W + 140 && rsy > -160 && rsy < WM_VIEW_H + 160) {
      drawWorldRiftEyeGate(ctx, rsx, rsy, animTick, WM.player.x + ox, WM.player.y + oy);
    }
  }

  // 4. 專屬 Y 軸深度排序圖層（障礙物：樹／柱子／岩石 + 收集物 + 怪物 + 隨從 + 主角）
  //    確保任何角色經過樹、柱子或障礙物後方時會正確被遮住，走在前方時正常顯示
  const worldYSortLayer = [];

  // 4a. 可視範圍內的大樹、石柱與生態障礙物（多掃下方 2 格避免高樹冠突然彈出）
  const pMinTx = Math.max(0, minVisTx - 1);
  const pMaxTx = Math.min(WM_GRID_X * WM_SEC_COLS_TILES - 1, maxVisTx + 1);
  const pMinTy = Math.max(0, minVisTy - 1);
  const pMaxTy = Math.min(WM_GRID_Y * WM_SEC_ROWS_TILES - 1, maxVisTy + 2);
  for (let pty = pMinTy; pty <= pMaxTy; pty++) {
    for (let ptx = pMinTx; ptx <= pMaxTx; ptx++) {
      if (!hasWorldPropAtTile(ptx, pty)) continue;
      const propWorldX = (ptx + 0.5) * WM_TILE;
      const propWorldY = (pty + 0.5) * WM_TILE;
      const propSec = getSectorAtWorldPos(propWorldX, propWorldY);
      const propBiome = propSec ? propSec.biome : 'plain';
      worldYSortLayer.push({
        y: propWorldY + 6,
        fn: () => drawDetailedTreeOrProp(ctx, propWorldX + ox, propWorldY + oy, propBiome)
      });
    }
  }

  // 4b. 啟用分區內的可蒐集要素與地下城同款魔物
  for (const sec of WM.activeSectors) {
    const rt = WM.sectorRuntime[sec.id];
    if (!rt) continue;

    for (const col of rt.collectibles) {
      const sx = col.x + ox, sy = col.y + oy;
      if (sx < -32 || sx > WM_VIEW_W + 32 || sy < -32 || sy > WM_VIEW_H + 32) continue;
      worldYSortLayer.push({
        y: col.y + 4,
        fn: () => {
          if (col.type === 'chest') {
        const isNear = !!(WM.nearbyInteract && WM.nearbyInteract.target === col);
        const chScale = col.collected ? 1.0 : 1.35;
        // drawChestSprite 內部尺寸：u = scale*0.5，箱體中心在 (x + 8*scale, y + 8.75*scale)
        const chDrawX = Math.round(sx - 8 * chScale);
        const chDrawY = Math.round(sy - 8.75 * chScale);
        if (!col.collected) {
          const pulse = 0.5 + 0.5 * Math.sin(animTick * 0.1 + col.x * 0.05);
          // 金色地面光暈嚴格對齊寶箱中心 (sx, sy + 1)
          ctx.fillStyle = `rgba(255, 220, 96, ${(isNear ? 0.46 : 0.22 + pulse * 0.16).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(sx, sy + 1, isNear ? 20 : 16 + pulse * 2, isNear ? 13 : 10 + pulse, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (typeof drawChestSprite === 'function') {
          drawChestSprite(ctx, chDrawX, chDrawY, chScale, col.collected, col.rare, col.advanced);
        } else if (!col.collected) {
          ctx.fillStyle = '#1b1430'; ctx.fillRect(sx - 11, sy - 9, 22, 18);
          px(ctx, sx - 9, sy - 7, 18, 14, '#b86823');
          px(ctx, sx - 9, sy - 1, 18, 3, '#ffe066');
        }
        if (!col.collected) {
          // 右上角閃爍星芒對齊寶箱右上緣
          const sp = (animTick + Math.floor(col.x)) % 42;
          if (sp < 18) {
            const len = sp < 9 ? 4 : 3;
            const gx = Math.round(sx + 8);
            const gy = Math.round(sy - 7);
            ctx.fillStyle = '#fff9d6';
            ctx.fillRect(gx, gy - len, 2, len * 2 + 2);
            ctx.fillRect(gx - len, gy, len * 2 + 2, 2);
          }
          if (isNear) {
            ctx.strokeStyle = '#ffe066';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, 19, 0, Math.PI * 2); ctx.stroke();
          }
        }
      } else if (col.type === 'pot') {
        const isNear = !!(WM.nearbyInteract && WM.nearbyInteract.target === col);
        if (!col.collected) {
          const pulse = 0.5 + 0.5 * Math.sin(animTick * 0.09 + col.y * 0.07);
          // 柔和暖色底光與清晰投影，讓陶罐在草地／黃土路上都一目了然
          ctx.fillStyle = `rgba(255, 228, 160, ${(isNear ? 0.44 : 0.16 + pulse * 0.12).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(sx, sy + 2, isNear ? 16 : 13, isNear ? 10 : 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(18, 12, 30, 0.42)';
          ctx.beginPath(); ctx.ellipse(sx, sy + 8, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        ctx.translate(sx, sy);
        if (!col.collected) ctx.scale(1.25, 1.25);
        if (typeof drawPotSprite === 'function') {
          drawPotSprite(ctx, 0, 0, col.collected);
        } else if (!col.collected) {
          ctx.fillStyle = '#1b1430'; ctx.fillRect(-7, -8, 14, 15);
          px(ctx, -5, -6, 10, 11, '#c96a42');
          px(ctx, -3, -5, 3, 5, '#f0a67d');
        }
        ctx.restore();
        if (!col.collected) {
          // 左上高光亮點＋靠近金圈
          ctx.fillStyle = '#fff3d6';
          ctx.fillRect(sx - 4, sy - 6, 2, 2);
          if (isNear) {
            ctx.strokeStyle = '#ffe066';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); ctx.stroke();
          }
        }
      } else if (col.type === 'bush' && !col.collected) {
        const isNear = !!(WM.nearbyInteract && WM.nearbyInteract.target === col);
        // 立體可燃草叢（深描邊＋3階鮮綠葉簇＋靠近金圈）；焚燒／破壞後連同影子一併完全消失
        ctx.fillStyle = 'rgba(18, 12, 30, 0.36)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 8, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b1430';
        ctx.fillRect(sx - 11, sy - 7, 22, 16);
        ctx.fillRect(sx - 8, sy - 11, 16, 20);
        ctx.fillStyle = '#1d6b2c';
        ctx.fillRect(sx - 9, sy - 5, 18, 12);
        ctx.fillRect(sx - 6, sy - 9, 12, 16);
        ctx.fillStyle = '#40b336';
        ctx.fillRect(sx - 8, sy - 6, 15, 9);
        ctx.fillRect(sx - 5, sy - 9, 10, 11);
        ctx.fillStyle = '#92f054';
        ctx.fillRect(sx - 5, sy - 8, 6, 5);
        ctx.fillRect(sx + 2, sy - 4, 4, 3);
        if (isNear) {
          ctx.strokeStyle = '#ff9d2e';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy - 1, 17, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (col.type === 'crate' && !col.collected) {
        const isNear = !!(WM.nearbyInteract && WM.nearbyInteract.target === col);
        ctx.fillStyle = 'rgba(18, 12, 30, 0.40)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 9, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#24140a';
        ctx.fillRect(sx - 10, sy - 10, 20, 19);
        ctx.fillStyle = '#9c6234';
        ctx.fillRect(sx - 8, sy - 8, 16, 15);
        ctx.fillStyle = '#c98b4e';
        ctx.fillRect(sx - 8, sy - 8, 16, 5);
        // 木箱十字加固橫條
        ctx.fillStyle = '#6e411f';
        ctx.fillRect(sx - 8, sy - 1, 16, 2);
        ctx.fillRect(sx - 1, sy - 8, 2, 15);
        ctx.fillStyle = '#ffe08a';
        ctx.fillRect(sx - 7, sy - 7, 2, 2); ctx.fillRect(sx + 5, sy - 7, 2, 2);
        if (isNear) {
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy - 1, 16, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (col.type === 'flower' && !col.collected) {
        const isNear = !!(WM.nearbyInteract && WM.nearbyInteract.target === col);
        const bob = Math.sin(animTick * 0.1 + col.x) * 1.5;
        ctx.fillStyle = 'rgba(126, 242, 200, 0.28)';
        ctx.beginPath(); ctx.arc(sx, sy + bob, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#287a46';
        ctx.fillRect(sx - 5, sy + 1, 10, 5);
        ctx.fillRect(sx - 1, sy - 4 + bob, 2, 7);
        ctx.fillStyle = '#8ef0ff';
        ctx.fillRect(sx - 5, sy - 7 + bob, 10, 6);
        ctx.fillRect(sx - 3, sy - 9 + bob, 6, 10);
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(sx - 2, sy - 5 + bob, 4, 4);
        if (isNear) {
          ctx.strokeStyle = '#7ef2c8';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy - 1, 15, 0, Math.PI * 2); ctx.stroke();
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
      });
    }

    for (const m of rt.monsters) {
      syncWorldMobLevel(m);
      const sx = m.x + ox, sy = m.y + oy;
      if (sx < -40 || sx > WM_VIEW_W + 40 || sy < -40 || sy > WM_VIEW_H + 40) continue;
      worldYSortLayer.push({
        y: m.y + 6,
        fn: () => {
          const bob = Math.sin(animTick * 0.12 + m.homeX) * 2;
          if (m.isElite && typeof drawEliteAura === 'function') {
            drawEliteAura(ctx, sx, sy + 1 + bob, 20, 12, animTick);
          }
          if (typeof drawEnemySprite === 'function') {
            drawEnemySprite(ctx, sx - 16, sy - 22 + bob, 1.35, m.kind, m.tint, false, null, m.dgId, m.dpId);
          } else {
            px(ctx, sx - 7, sy - 10 + bob, 14, 14, elemById(m.element).color);
          }

          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          const lblW = m.isElite ? 58 : 40;
          ctx.fillStyle = m.isElite ? 'rgba(64,12,26,0.92)' : 'rgba(15,10,24,0.82)';
          ctx.fillRect(sx - lblW / 2, sy - 33 + bob, lblW, 12);
          if (m.isElite) {
            ctx.strokeStyle = '#ff9d2e'; ctx.lineWidth = 1;
            ctx.strokeRect(sx - lblW / 2, sy - 33 + bob, lblW, 12);
          }
          ctx.fillStyle = m.chasing ? '#ff7b85' : (m.isElite ? '#ffdf6b' : '#ffe08a');
          ctx.fillText(m.isElite ? `★菁英 Lv.${m.lv}` : `Lv.${m.lv}`, sx, sy - 24 + bob);

          // 追擊中顯示紅色驚嘆號警戒提示
          if (m.chasing) {
            ctx.fillStyle = '#ff3848';
            ctx.beginPath(); ctx.arc(sx, sy - 42 + bob, 7, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('!', sx, sy - 38 + bob);
          }
        }
      });
    }
  }

  // 4c. 跟隨隨從與主角加入同一個 Y 軸深度排序圖層
  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = WM.trail[Math.min(WM.trail.length - 1, (idx + 1) * 14)] || WM.player;
    worldYSortLayer.push({
      y: pt.y + 6,
      fn: () => drawCompanionSprite(ctx, pt.x + ox - 14, pt.y + oy - 22, 0.9, cid, animTick + idx * 8, pt.dir)
    });
  });
  worldYSortLayer.push({
    y: WM.player.y + 6,
    fn: () => drawHeroSprite(ctx, WM.player.x + ox - 15, WM.player.y + oy - 28, 1, G.gender, G.classId, WM.player.frame, null, null, WM.player.dir)
  });

  // 依腳底 Y 座標由遠到近繪製所有障礙物與角色
  worldYSortLayer.sort((a, b) => a.y - b.y);
  for (let i = 0; i < worldYSortLayer.length; i++) {
    worldYSortLayer[i].fn();
  }

  // 5. 陶罐破碎粒子
  for (const pt of WM.potParticles) {
    px(ctx, pt.x + ox, pt.y + oy, pt.sz, pt.sz, pt.col);
  }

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

  // 7b. 北方邊界黑紅蠟筆巨大裂縫（進入第 7 座地下城後出現，直到通關第 8 座地下城為止）
  if (isNorthRiftActive()) {
    drawWorldNorthCrayonRift(ctx, ox, oy, animTick);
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
   10B. 北方邊界黑紅蠟筆巨大裂縫特效（進入第 7 關～攻略完第 8 關前）
   ============================================================ */
const WM_RIFT_H = 260;
let _wmNorthRiftCanvas = null;

function isNorthRiftActive() {
  if (!G) return false;
  const cleared = Array.isArray(G.clearedDungeons) ? G.clearedDungeons : [];
  if (cleared.includes(8)) return false;
  const st = (G.story && typeof G.story === 'object') ? G.story : null;
  return !!(st && (st.enteredD7 || cleared.includes(7)));
}

function _riftRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 取得某 X 座標的鋸齒裂縫深度（靠東北側「虛空終焉神殿」上方最深、最寬）
function _northRiftDepthAt(x) {
  const peak = Math.exp(-Math.pow((x - 3320) / 860, 2));
  const midWave = Math.sin(x * 0.0085) * 18 + Math.sin(x * 0.023 + 1.2) * 14 + Math.cos(x * 0.055) * 9;
  const jag = Math.sin(x * 0.17) * 7 + Math.cos(x * 0.31 + 0.7) * 5;
  return Math.max(38, Math.min(188, 62 + peak * 92 + midWave + jag));
}

// 繪製粗糙斷續蠟筆筆觸
function _strokeCrayonLine(c, x1, y1, x2, y2, color, width, alpha, rng) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.floor(dist / 5));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.globalAlpha = alpha;
  c.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const jx = (rng() - 0.5) * 3.2;
    const jy = (rng() - 0.5) * 3.2;
    const px0 = x1 + (x2 - x1) * t + jx;
    const py0 = y1 + (y2 - y1) * t + jy;
    if (i === 0 || rng() < 0.14) c.moveTo(px0, py0); // 蠟筆斷墨跳針感
    else c.lineTo(px0, py0);
  }
  c.stroke();
}

function getWorldNorthRiftCanvas() {
  if (_wmNorthRiftCanvas) return _wmNorthRiftCanvas;
  const cvs = document.createElement('canvas');
  cvs.width = WM_W;
  cvs.height = WM_RIFT_H;
  const c = cvs.getContext('2d');
  const rng = _riftRand(7082026);

  // 1. 寬鬆外圈血紅蠟筆暈塗（粗斜排線營造厚重手繪摩擦感）
  const redSwatches = ['#7a0c12', '#9e141c', '#52070b', '#c4212b', '#380408'];
  for (let x = 0; x < WM_W; x += 6) {
    const d = _northRiftDepthAt(x);
    const outerD = d + 18 + rng() * 28;
    const col = redSwatches[Math.floor(rng() * redSwatches.length)];
    _strokeCrayonLine(
      c,
      x + (rng() - 0.5) * 14, -4,
      x - 16 + rng() * 34, outerD,
      col, 3.2 + rng() * 4.5, 0.28 + rng() * 0.32, rng
    );
  }

  // 2. 裂縫黑核底影（不規則鋸齒撕裂剪影）
  c.globalAlpha = 0.86;
  c.fillStyle = '#0f0507';
  c.beginPath();
  c.moveTo(0, 0);
  for (let x = 0; x <= WM_W; x += 14) {
    c.lineTo(x, _northRiftDepthAt(x) * 0.82 + (rng() - 0.5) * 14);
  }
  c.lineTo(WM_W, 0);
  c.closePath();
  c.fill();

  // 3. 交叉疊塗炭黑與深紅蠟筆筆觸（重現黑紅蠟筆反覆塗抹的壓迫感）
  for (let x = 0; x < WM_W; x += 5) {
    const d = _northRiftDepthAt(x);
    // 方向 A：右上到左下炭黑刮線
    _strokeCrayonLine(
      c,
      x + rng() * 12, -2 + rng() * 16,
      x - 18 - rng() * 18, d * (0.65 + rng() * 0.42),
      rng() < 0.72 ? '#0b0305' : '#2b060a',
      2.4 + rng() * 3.8, 0.52 + rng() * 0.36, rng
    );
    // 方向 B：邊緣焦紅描邊刻畫撕裂邊界
    if (rng() < 0.68) {
      const yEdge = d * (0.72 + rng() * 0.30);
      _strokeCrayonLine(
        c,
        x - 10, yEdge - 14 + rng() * 10,
        x + 16 + rng() * 14, yEdge + 12 + rng() * 12,
        rng() < 0.5 ? '#c81d25' : '#800f15',
        1.8 + rng() * 2.8, 0.45 + rng() * 0.40, rng
      );
    }
  }

  // 4. 向下撕開的鋸齒狀黑紅分枝裂紋（越靠東方神殿越密集）
  const branchCount = 26;
  for (let i = 0; i < branchCount; i++) {
    const bx = 120 + (i / branchCount) * (WM_W - 240) + (rng() - 0.5) * 90;
    const isEast = bx > 2400;
    let cx = bx;
    let cy = _northRiftDepthAt(bx) * 0.68;
    const segs = isEast ? 7 : 5;
    for (let s = 0; s < segs; s++) {
      const nx = cx + (rng() - 0.48) * 34;
      const ny = cy + 12 + rng() * (isEast ? 22 : 16);
      if (ny > WM_RIFT_H - 6) break;
      _strokeCrayonLine(c, cx, cy, nx, ny, '#b81922', 4.2 - s * 0.45, 0.62, rng);
      _strokeCrayonLine(c, cx + 1, cy, nx + 1, ny, '#090204', 2.2 - s * 0.22, 0.85, rng);
      cx = nx; cy = ny;
    }
  }

  // 5. 蠟筆紙紋顆粒刮擦（destination-out 隨機留白微點，重現真實蠟筆吃色不全的粗糙質感）
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 6500; i++) {
    const gx = rng() * WM_W;
    const dMax = _northRiftDepthAt(gx) + 46;
    const gy = rng() * Math.min(WM_RIFT_H, dMax);
    const sz = 1 + rng() * 2.4;
    c.globalAlpha = 0.22 + rng() * 0.52;
    c.fillStyle = '#000';
    c.fillRect(gx, gy, sz, sz * (0.6 + rng() * 0.9));
  }
  // 橫向紙纖維細刮痕
  for (let i = 0; i < 420; i++) {
    const gx = rng() * WM_W;
    const gy = rng() * 190;
    c.globalAlpha = 0.16 + rng() * 0.28;
    c.fillRect(gx, gy, 8 + rng() * 24, 1);
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;

  _wmNorthRiftCanvas = cvs;
  return cvs;
}

function drawWorldNorthCrayonRift(c, ox, oy, tick) {
  c.save();

  // A. 遠距北方壓迫紅霧（即使玩家稍微往南走，也能隱約感到北方傳來黑紅暈染）
  const distFactor = Math.max(0.22, Math.min(1, 1 - (WM.camY / 1100)));
  const pulse = 0.85 + Math.sin(tick * 0.045) * 0.15;
  const haze = c.createLinearGradient(0, 0, 0, 128);
  haze.addColorStop(0, `rgba(110, 10, 16, ${(0.36 * distFactor * pulse).toFixed(2)})`);
  haze.addColorStop(0.55, `rgba(42, 4, 8, ${(0.16 * distFactor * pulse).toFixed(2)})`);
  haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = haze;
  c.fillRect(0, 0, WM_VIEW_W, 128);

  // B. 繪製預先烘焙的巨型黑紅蠟筆裂縫（只繪製畫面可視區段，維持 60 FPS）
  if (oy > -WM_RIFT_H - 20) {
    const riftCvs = getWorldNorthRiftCanvas();
    const srcX = Math.max(0, Math.floor(WM.camX));
    const srcW = Math.min(WM_VIEW_W + 4, WM_W - srcX);
    if (srcW > 0) {
      c.drawImage(riftCvs, srcX, 0, srcW, WM_RIFT_H, srcX + ox, oy, srcW, WM_RIFT_H);
    }

    // C. 手繪逐格沸騰效果（Line Boil：約 6 FPS 抖動幾筆活體黑紅蠟筆刮線）
    const boilFrame = Math.floor(tick / 10);
    const brng = _riftRand(9100 + boilFrame * 131 + Math.floor(srcX / 64));
    for (let i = 0; i < 18; i++) {
      const wx = srcX + brng() * srcW;
      const d = _northRiftDepthAt(wx);
      const sx = wx + ox;
      const sy = oy + d * (0.45 + brng() * 0.55);
      _strokeCrayonLine(
        c,
        sx - 10 + brng() * 6, sy - 10 + brng() * 6,
        sx + 12 + brng() * 12, sy + 14 + brng() * 14,
        brng() < 0.55 ? '#e0242e' : '#0b0204',
        1.6 + brng() * 2.4,
        0.55 + brng() * 0.30,
        brng
      );
    }

    // D. 緩慢飄落的黑紅蠟筆灰屑粒子
    for (let i = 0; i < 20; i++) {
      const seedX = (i * 211 + Math.floor(tick * 0.35 + i * 17)) % Math.max(1, WM_VIEW_W);
      const driftY = ((tick * (0.35 + (i % 4) * 0.14) + i * 43) % 190) + oy;
      if (driftY < -6 || driftY > WM_VIEW_H) continue;
      c.globalAlpha = 0.55 + 0.35 * Math.sin(tick * 0.08 + i);
      c.fillStyle = i % 3 === 0 ? '#e62c36' : (i % 3 === 1 ? '#170609' : '#8c1018');
      const sz = 2 + (i % 3);
      c.fillRect(Math.round(seedX), Math.round(driftY), sz, sz + 1);
    }
  }

  c.restore();
}

/* ============================================================
   11. 精簡版快速移動選單（僅保留城鎮與探索中的地下城）
   ============================================================ */
function getWmRiftPos() {
  return sectorCenterPos(2, 0);
}

const _riftEyeAssets = (() => {
  const mk = (src) => { const im = new Image(); im.src = src; return im; };
  return {
    full:   mk('assets/rift/rift_eye_gate.png'),
    sclera: mk('assets/rift/rift_eye_sclera.png'),
    iris:   mk('assets/rift/rift_eye_iris.png')
  };
})();

function drawWorldRiftEyeGate(c, sx, sy, tick, playerSx, playerSy) {
  // 固定不動、無晃動縮放；截去下半 20% 讓巨眼像直接嵌在地面中
  const gw = 60, gh = 130;
  const visibleH = Math.round(gh * 0.80); // 保留上方 80%，截去下方 20%
  const groundY = sy + 12;
  const topY = groundY - visibleH;
  const cx = sx;
  const eyeMidY = topY + gh * 0.5;

  c.save();
  // 地面暗紫裂隙陰影（貼合嵌入處）
  const grd = c.createRadialGradient(sx, groundY, 4, sx, groundY, 44);
  grd.addColorStop(0, 'rgba(10, 4, 18, 0.92)');
  grd.addColorStop(0.55, 'rgba(148, 36, 175, 0.34)');
  grd.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = grd;
  c.beginPath();
  c.ellipse(sx, groundY, 44, 15, 0, 0, Math.PI * 2);
  c.fill();

  // 計算虹膜凝視方向（優先往下盯著主角，但仍完整保留在可見 80% 範圍內）
  const dpx = (playerSx - cx), dpy = (playerSy - eyeMidY);
  const pd = Math.hypot(dpx, dpy) || 1;
  const lookX = Math.max(-6, Math.min(6, (dpx / pd) * 5.5));
  const lookY = Math.max(-6, Math.min(12, (dpy / pd) * 10 + 3));

  // 裁切至地面線 groundY 以上（嚴格截去下半 20%）
  c.save();
  c.beginPath();
  c.rect(cx - gw, topY - 4, gw * 2, visibleH + 4);
  c.clip();

  const scleraOk = _riftEyeAssets.sclera.complete && _riftEyeAssets.sclera.naturalWidth > 0;
  const irisOk = _riftEyeAssets.iris.complete && _riftEyeAssets.iris.naturalWidth > 0;
  if (scleraOk && irisOk) {
    c.drawImage(_riftEyeAssets.sclera, cx - gw / 2, topY, gw, gh);
    c.drawImage(_riftEyeAssets.iris, cx - gw / 2 + lookX, topY + lookY, gw, gh);
  } else if (_riftEyeAssets.full.complete && _riftEyeAssets.full.naturalWidth > 0) {
    c.drawImage(_riftEyeAssets.full, cx - gw / 2, topY, gw, gh);
  } else {
    c.fillStyle = '#fff';
    c.strokeStyle = '#000';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(cx, eyeMidY, 24, 52, 0, 0, Math.PI * 2);
    c.fill(); c.stroke();
  }
  c.restore();

  // 地面嵌入縫線（讓底座有確實插進土地的厚重感）
  c.strokeStyle = '#12081c';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx - 26, groundY + 1);
  c.quadraticCurveTo(cx, groundY + 5, cx + 26, groundY + 1);
  c.stroke();

  // 名稱與剩餘次數標籤
  const rem = (typeof getRiftDailyRemaining === 'function') ? getRiftDailyRemaining() : 2;
  c.font = 'bold 11.5px sans-serif';
  c.textAlign = 'center';
  c.fillStyle = 'rgba(14,8,22,0.92)';
  c.fillRect(sx - 78, topY - 22, 156, 18);
  c.strokeStyle = '#ff6ce6';
  c.lineWidth = 1;
  c.strokeRect(sx - 78, topY - 22, 156, 18);
  c.fillStyle = rem > 0 ? '#ffb8f6' : '#9c8fa8';
  c.fillText(`👁️ 次元裂縫（今日 ${rem}/${RIFT_DAILY_LIMIT}）`, sx, topY - 9);
  c.restore();
}

function playRiftEntryCutscene(onDone) {
  window._riftCutsceneActive = true;
  const stage = document.getElementById('stage') || document.body;
  const old = document.getElementById('riftCutsceneCvs');
  if (old) old.remove();
  const cvs = document.createElement('canvas');
  cvs.id = 'riftCutsceneCvs';
  cvs.width = 960;
  cvs.height = 540;
  cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:8800;pointer-events:auto;';
  stage.appendChild(cvs);
  const cc = cvs.getContext('2d');

  if (typeof AudioSys !== 'undefined') {
    if (typeof AudioSys.playHeartbeat === 'function') AudioSys.playHeartbeat(0.7);
    if (typeof AudioSys.playTvStatic === 'function') AudioSys.playTvStatic(0.28, 0.55);
  }

  // 預先生成混亂蠟筆背景筆觸，讓整個過場充滿手繪撕裂感
  const crayonPalette = ['#1d3f73', '#159a92', '#f7b924', '#f26222', '#e8e2d5', '#b81d46'];
  const scribbles = [];
  for (let i = 0; i < 65; i++) {
    scribbles.push({
      x: Math.random() * 960,
      y: Math.random() * 540,
      len: 30 + Math.random() * 95,
      ang: (Math.random() - 0.5) * Math.PI,
      col: crayonPalette[i % crayonPalette.length],
      w: 3 + Math.random() * 6
    });
  }

  const startTs = performance.now();
  const TOTAL_MS = 1950;
  let heartbeat2 = false;

  const step = (now) => {
    const t = Math.min(1, (now - startTs) / TOTAL_MS);
    cc.clearRect(0, 0, 960, 540);

    // 1. 背景漸暗＋混亂蠟筆筆觸浮現
    const bgAlpha = Math.min(0.96, t * 2.2);
    cc.fillStyle = `rgba(10, 6, 16, ${bgAlpha.toFixed(3)})`;
    cc.fillRect(0, 0, 960, 540);

    const scribbleAlpha = Math.min(0.55, Math.max(0, (t - 0.08) * 0.9));
    if (scribbleAlpha > 0) {
      cc.save();
      cc.globalAlpha = scribbleAlpha;
      cc.lineCap = 'round';
      for (const s of scribbles) {
        const jx = (Math.random() - 0.5) * 3;
        const jy = (Math.random() - 0.5) * 3;
        cc.strokeStyle = s.col;
        cc.lineWidth = s.w;
        cc.beginPath();
        cc.moveTo(s.x + jx, s.y + jy);
        cc.lineTo(s.x + Math.cos(s.ang) * s.len + jx, s.y + Math.sin(s.ang) * s.len + jy);
        cc.stroke();
      }
      cc.restore();
    }

    // 2. 巨眼在畫面上半部張開，虹膜緩慢往下轉動「直視下方主角」
    const eyeCx = 480;
    const eyeCy = 188;
    const openScaleX = t < 0.22 ? (t / 0.22) : (t > 0.88 ? Math.max(0.05, 1 - (t - 0.88) / 0.12) : 1);
    const eyeW = 148 * openScaleX;
    const eyeH = 310;

    // 0.22 -> 0.52 期間虹膜從正中央緩慢往下移至凝視主角！
    const lookDownT = Math.max(0, Math.min(1, (t - 0.20) / 0.30));
    const easeLook = 1 - Math.pow(1 - lookDownT, 3);
    const irisOffsetY = easeLook * 44; // 明顯往下望！

    if (t > 0.45 && !heartbeat2) {
      heartbeat2 = true;
      if (typeof AudioSys !== 'undefined' && typeof AudioSys.playHeartbeat === 'function') AudioSys.playHeartbeat(0.85);
    }

    // 視線凝視光束（從眼睛往下照向主角）
    if (lookDownT > 0.35 && t < 0.90) {
      const beamAlpha = Math.min(0.45, (lookDownT - 0.35) * 0.7) * (t > 0.80 ? (0.90 - t) * 10 : 1);
      const beam = cc.createLinearGradient(eyeCx, eyeCy + 40, eyeCx, 490);
      beam.addColorStop(0, `rgba(255, 110, 230, ${(beamAlpha * 1.1).toFixed(3)})`);
      beam.addColorStop(0.55, `rgba(247, 185, 36, ${(beamAlpha * 0.65).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(20, 10, 34, 0)');
      cc.fillStyle = beam;
      cc.beginPath();
      cc.moveTo(eyeCx - 26, eyeCy + 45);
      cc.lineTo(eyeCx + 26, eyeCy + 45);
      cc.lineTo(eyeCx + 150, 520);
      cc.lineTo(eyeCx - 150, 520);
      cc.closePath();
      cc.fill();
    }

    // 繪製巨眼（眼白 + 往下凝視的虹膜）
    cc.save();
    const scleraOk = _riftEyeAssets.sclera.complete && _riftEyeAssets.sclera.naturalWidth > 0;
    const irisOk = _riftEyeAssets.iris.complete && _riftEyeAssets.iris.naturalWidth > 0;
    if (scleraOk && irisOk) {
      cc.drawImage(_riftEyeAssets.sclera, eyeCx - eyeW / 2, eyeCy - eyeH / 2, eyeW, eyeH);
      // 裁切在眼眶範圍內繪製往下看的虹膜
      cc.beginPath();
      cc.ellipse(eyeCx, eyeCy, Math.max(4, eyeW * 0.42), eyeH * 0.44, 0, 0, Math.PI * 2);
      cc.clip();
      cc.drawImage(_riftEyeAssets.iris, eyeCx - eyeW / 2, eyeCy - eyeH / 2 + irisOffsetY, eyeW, eyeH);
    } else if (_riftEyeAssets.full.complete && _riftEyeAssets.full.naturalWidth > 0) {
      cc.drawImage(_riftEyeAssets.full, eyeCx - eyeW / 2, eyeCy - eyeH / 2, eyeW, eyeH);
    }
    cc.restore();

    // 3. 主角站在畫面下方 → 0.52 起被巨眼視線吸入瞳孔深處！
    const pullT = Math.max(0, Math.min(1, (t - 0.52) / 0.38));
    const easePull = pullT * pullT;
    const heroX = 480 + Math.sin(pullT * Math.PI * 6) * (1 - pullT) * 10;
    const heroY = 445 - easePull * (445 - (eyeCy + irisOffsetY + 12));
    const heroScale = Math.max(0.06, 1.85 * (1 - easePull * 0.92));

    if (pullT < 0.98) {
      cc.save();
      cc.translate(heroX, heroY);
      cc.scale(heroScale, heroScale);
      cc.globalAlpha = Math.max(0, 1 - easePull * 0.85);
      if (typeof drawHeroOverworldSprite === 'function') {
        drawHeroOverworldSprite(cc, 0, 0, 'up', Math.floor(now / 110) % 4, true);
      } else {
        cc.fillStyle = '#ffe066';
        cc.beginPath();
        cc.arc(0, 0, 12, 0, Math.PI * 2);
        cc.fill();
      }
      cc.restore();
    }

    // 底部氛圍字幕
    cc.save();
    cc.font = 'bold 20px "Noto Serif TC", "Microsoft JhengHei", serif';
    cc.textAlign = 'center';
    cc.fillStyle = 'rgba(255, 224, 245, 0.92)';
    cc.shadowColor = '#000';
    cc.shadowBlur = 10;
    const caption = t < 0.48 ? '那隻眼睛……緩緩往下望向了你。' : '混亂的裂縫將你吞沒其中……';
    cc.fillText(caption, 480, 508);
    cc.restore();

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      window._riftCutsceneActive = false;
      cvs.remove();
      if (typeof onDone === 'function') onDone();
    }
  };
  requestAnimationFrame(step);
}

function openRiftEntryModal() {
  if (typeof isRiftUnlocked !== 'function' || !isRiftUnlocked()) {
    return showToast('🔒 需先通關 #8 虛空終焉神殿才能開啟次元裂縫！');
  }
  const rem = (typeof getRiftDailyRemaining === 'function') ? getRiftDailyRemaining() : 0;
  const calLv = Math.max(1, ((G && G.level) || 1) - 5);
  openModal(`
    <div class="modal-header" style="border-bottom-color:rgba(255,108,230,0.45);">
      <h2 style="color:#ffb8f6;">👁️ 終局挑戰：次元裂縫</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="card-item selected" style="border-color:#ff6ce6;background:rgba(26,12,34,0.88);font-size:12.5px;line-height:1.7;margin-bottom:10px;">
      <div style="color:#ffe4fb;font-weight:800;margin-bottom:4px;">北方裂隙深處浮現出一隻以混亂蠟筆繪成的巨眼，正靜靜地凝視著你……</div>
      <div>・<strong>迷宮規模</strong>：共 <strong>3 層</strong>（混亂蠟筆異空間・極暗狹窄視野・無小地圖）</div>
      <div>・<strong>敵人配置</strong>：全數為 <strong>Lv.${calLv} 殺手怪物</strong>（低主角 5 等，無法穿牆，可靠走位周旋）</div>
      <div>・<strong>極限規則</strong>：<span style="color:#ff94a8;font-weight:700;">禁止使用任何道具・無法逃離戰鬥・每場限復活 1 次・無中途存檔</span></div>
      <div>・<strong>深處報酬</strong>：擊敗 3F 終極守門者開啟寶箱，必得超越傳說的 <strong style="color:#ff8cf0;">🌌 裂縫（神話）</strong> 武器／防具／飾品！</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
      <div style="font-size:12.5px;color:${rem > 0 ? '#a7f3d0' : '#ff94a8'};font-weight:700;">
        今日剩餘挑戰次數：${rem} / ${RIFT_DAILY_LIMIT}（午夜自動重置）
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn" id="btnRiftCancel">暫時退後</button>
        <button class="btn btn-primary" id="btnRiftEnter" ${rem <= 0 ? 'disabled style="opacity:0.5;"' : 'style="background:#7a1f6e;border-color:#ff8cf0;color:#fff;"'}>👁️ 踏入次元裂縫</button>
      </div>
    </div>
  `);
  $('mClose').onclick = closeModal;
  if ($('btnRiftCancel')) $('btnRiftCancel').onclick = () => { AudioSys.sfxClick(); closeModal(); };
  if ($('btnRiftEnter') && rem > 0) {
    $('btnRiftEnter').onclick = () => {
      if (!consumeRiftDailyAttempt()) return showToast('今日次元裂縫挑戰次數已用盡！');
      AudioSys.sfxClick();
      closeModal();
      playRiftEntryCutscene(() => {
        if (typeof enterRiftDungeon === 'function') enterRiftDungeon();
      });
    };
  }
}

function openQuickTravelModal() {
  const rawSavedRun = G && G.savedDungeonRun ? G.savedDungeonRun : null;
  const savedRun = (rawSavedRun && !rawSavedRun.bossDefeated) ? rawSavedRun : null;
  const activeRunId = savedRun ? Number(savedRun.dungeonId) : null;
  const activeDg = activeRunId ? DUNGEONS.find(d => Number(d.id) === activeRunId) : null;
  const riftReady = (typeof isRiftUnlocked === 'function') && isRiftUnlocked();
  const riftRem = riftReady && (typeof getRiftDailyRemaining === 'function') ? getRiftDailyRemaining() : 0;

  openModal(`
    <div class="modal-header">
      <h2>🧭 大世界快速移動</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      <button class="btn btn-green" id="qtTown" style="text-align:left;padding:12px;">
        🏘️ <strong>艾瑟利亞城鎮</strong>（藥店・打鐵舖・公會・遊樂場）
      </button>
      ${riftReady ? `
        <button class="btn btn-primary" id="qtRift" style="text-align:left;padding:12px;border:2px solid #ff6ce6;background:#3a1444;color:#ffe6fb;">
          👁️ <strong>次元裂縫（北方正中・終局高難度）</strong>（今日剩餘 ${riftRem}/${RIFT_DAILY_LIMIT} 次）
        </button>
      ` : ''}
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

  if ($('qtRift')) {
    $('qtRift').onclick = () => {
      AudioSys.sfxClick();
      closeModal();
      const rp = getWmRiftPos();
      if (WM) {
        WM.player.x = rp.x;
        WM.player.y = rp.y + 52;
        WM.target = null;
        updateActiveSectors();
        updateWorldCamera(true);
      }
      setMode('world');
      openRiftEntryModal();
    };
  }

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
   13. 手機觸控即時綁定（exitTownToWorld 已統一由 02b_town_system.js 維護）
   ============================================================ */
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
});