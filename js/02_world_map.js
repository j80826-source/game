// === [模組 2] 16 分區串流探索大地圖 (Zelda-Style 4x4 Island — Dungeon Resolution) ===
'use strict';

/* ============================================================
   1. 16 分區 (4×4) 大世界規格與外掛貼圖路徑規劃
   ============================================================ */
const WM_VIEW_W = 960;               // 比照地下城原生畫布寬度
const WM_VIEW_H = 540;               // 比照地下城原生畫布高度
const WM_TILE = 24;                  // 精細瓦片尺寸（與地下城人物/怪物比例一致）

const WM_SEC_COLS_TILES = 40;        // 單一分區寬：40 * 24 = 960px
const WM_SEC_ROWS_TILES = 24;        // 單一分區高：24 * 24 = 576px
const WM_SEC_W = WM_SEC_COLS_TILES * WM_TILE;
const WM_SEC_H = WM_SEC_ROWS_TILES * WM_TILE;

const WM_GRID_X = 4;                 // 水平 4 區
const WM_GRID_Y = 4;                 // 垂直 4 區（共 16 個分區）
const WM_W = WM_GRID_X * WM_SEC_W;   // 總寬 3840px
const WM_H = WM_GRID_Y * WM_SEC_H;   // 總高 2304px

const WM_STREAM_LOAD_DIST = 640  // 主角距離分區邊界 <= 360px 才烘焙載入並顯示
const WM_STREAM_UNLOAD_DIST = 820;   // 主角遠離超過 820px 自動釋放離屏畫布快取

// 未來可外掛替換 16 分區底圖或各生態瓦片（留 null 則使用純程式 16-bit 繪製）
const WORLD_EXTERNAL_ASSETS = {
  baseDir: './assets/world_map/',
  sectors: {}, // 例如 { sec_2_1: 'sector_town.jpg' }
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

// 直接復用商店介面 shardIconHtml(rarityKey, size) 產出 SVG 貼圖快取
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

// 預載 5 種稀有度商店碎片 SVG 圖案
['common', 'fine', 'rare', 'epic', 'legend'].forEach(getShopShardImage);

/* ============================================================
   2. 16 個固定分區定義（對應經典島嶼北山、中城沼澤、南岸沙漠）
   ============================================================ */
const WM_SECTORS_DEF = [
  // Row 0: 北方山脈高地帶（懸崖、階梯、瀑布）
  { id: 'sec_0_0', gx: 0, gy: 0, biome: 'snow',     name: '霜雪山嶺',     dgId: 6,    dgPos: { x: 480,  y: 250 } },
  { id: 'sec_1_0', gx: 1, gy: 0, biome: 'volcano',  name: '熔岩火山脊',   dgId: 7,    dgPos: { x: 1440, y: 240 } },
  { id: 'sec_2_0', gx: 2, gy: 0, biome: 'mountain', name: '雙瀑高地峽谷', dgId: null, dgPos: null },
  { id: 'sec_3_0', gx: 3, gy: 0, biome: 'void',     name: '虛空終焉高台', dgId: 8,    dgPos: { x: 3360, y: 260 } },

  // Row 1: 中北沼澤、古林、護城河主城與急流溪谷
  { id: 'sec_0_1', gx: 0, gy: 1, biome: 'swamp',    name: '迷霧沼澤林',   dgId: 2,    dgPos: { x: 460,  y: 860 } },
  { id: 'sec_1_1', gx: 1, gy: 1, biome: 'forest',   name: '古林遺跡高地', dgId: null, dgPos: null },
  { id: 'sec_2_1', gx: 2, gy: 1, biome: 'town',     name: '艾瑟利亞城區', dgId: null, dgPos: null },
  { id: 'sec_3_1', gx: 3, gy: 1, biome: 'steam',    name: '急流蒸氣溪谷', dgId: 5,    dgPos: { x: 3360, y: 860 } },

  // Row 2: 中南草原、翡翠平原、古神殿與黃沙峽谷
  { id: 'sec_0_2', gx: 0, gy: 2, biome: 'plain',    name: '微風草原村郊', dgId: 1,    dgPos: { x: 480,  y: 1440 } },
  { id: 'sec_1_2', gx: 1, gy: 2, biome: 'plain',    name: '翡翠平原湖畔', dgId: null, dgPos: null },
  { id: 'sec_2_2', gx: 2, gy: 2, biome: 'ruins',    name: '古代神殿遺跡', dgId: null, dgPos: null },
  { id: 'sec_3_2', gx: 3, gy: 2, biome: 'mountain', name: '黃沙遺跡峽谷', dgId: null, dgPos: null },

  // Row 3: 最南端海濱、灣岸、孤島大湖與熾熱沙漠
  { id: 'sec_0_3', gx: 0, gy: 3, biome: 'beach',    name: '陽光棕櫚海濱', dgId: 3,    dgPos: { x: 480,  y: 2010 } },
  { id: 'sec_1_3', gx: 1, gy: 3, biome: 'beach',    name: '碧藍灣岸小徑', dgId: null, dgPos: null },
  { id: 'sec_2_3', gx: 2, gy: 3, biome: 'bay',      name: '深海灣孤島',   dgId: null, dgPos: null },
  { id: 'sec_3_3', gx: 3, gy: 3, biome: 'desert',   name: '熾熱流沙沙漠', dgId: 4,    dgPos: { x: 3360, y: 2010 } }
];

// 艾瑟利亞城鎮位於中央護城河城堡區 (sec_2_1)
const WM_TOWN_POS = { x: 2400, y: 850, name: '艾瑟利亞城鎮' };

function getWmDungeonPos(d) {
  const sec = WM_SECTORS_DEF.find(s => s.dgId === d.id);
  return (sec && sec.dgPos) ? sec.dgPos : { x: WM_TOWN_POS.x, y: WM_TOWN_POS.y + 80 };
}

const WM_BIOME_PALETTES = {
  ocean:    { base: '#1a5a96', dark: '#134678', light: '#2872b5', road: '#b8945c', cliff: '#7a5838' },
  water:    { base: '#2b7ec7', dark: '#2063a1', light: '#489ce3', road: '#b8945c', cliff: '#7a5838' },
  beach:    { base: '#e8d489', dark: '#d6be6d', light: '#f5e6ab', road: '#c9a760', cliff: '#a67b46' },
  plain:    { base: '#5ea649', dark: '#4d8f3b', light: '#74bd5c', road: '#c7a46b', cliff: '#8c6239' },
  town:     { base: '#62a84d', dark: '#4f8f3d', light: '#78bf60', road: '#c9b89b', cliff: '#7a7582' },
  forest:   { base: '#3d7d3a', dark: '#2e632b', light: '#4f944b', road: '#b5925b', cliff: '#755333' },
  swamp:    { base: '#3d6b5e', dark: '#2c5247', light: '#4e8274', road: '#8c7d5e', cliff: '#4a5746' },
  mountain: { base: '#b88856', dark: '#9c6e3f', light: '#cfa06d', road: '#d9b98b', cliff: '#6e4522' },
  snow:     { base: '#d9eaf2', dark: '#bfd7e3', light: '#eef7fc', road: '#9bb5c7', cliff: '#6b8496' },
  volcano:  { base: '#59332b', dark: '#42221c', light: '#704238', road: '#7a4b3a', cliff: '#2e1612' },
  steam:    { base: '#7d6954', dark: '#665442', light: '#947e67', road: '#b59469', cliff: '#4d3b2c' },
  ruins:    { base: '#769167', dark: '#5e7850', light: '#8ea87e', road: '#b8ad95', cliff: '#635d52' },
  bay:      { base: '#59a152', dark: '#468540', light: '#70ba68', road: '#c7a971', cliff: '#7a5838' },
  desert:   { base: '#e3c06b', dark: '#cfa851', light: '#f2d588', road: '#c29244', cliff: '#9c6b32' },
  void:     { base: '#302145', dark: '#221733', light: '#412e5c', road: '#5c4678', cliff: '#180f26' }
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
   3. 瓦片地形分類（確保 16 分區互通道路、木橋、階梯與水域）
   ============================================================ */
function getWorldTileInfo(tx, ty) {
  const totalCols = WM_GRID_X * WM_SEC_COLS_TILES;
  const totalRows = WM_GRID_Y * WM_SEC_ROWS_TILES;

  // 四周海洋邊界（南岸海濱保留寬海浪帶）
  if (tx <= 1 || tx >= totalCols - 2 || ty <= 1 || ty >= totalRows - 2) {
    return { type: 'ocean', solid: true, biome: 'ocean' };
  }
  if (ty >= totalRows - 4 && tx < totalCols - 40) {
    return { type: 'ocean', solid: true, biome: 'ocean' };
  }

  const gx = Math.floor(tx / WM_SEC_COLS_TILES);
  const gy = Math.floor(ty / WM_SEC_ROWS_TILES);
  const rx = tx % WM_SEC_COLS_TILES;
  const ry = ty % WM_SEC_ROWS_TILES;
  const sec = WM_SECTORS_DEF[gy * WM_GRID_X + gx];
  const biome = sec ? sec.biome : 'plain';

  // 1. 貫穿 16 分區的主幹道十字走廊（保證所有分區 100% 暢通無阻）
  const onHRoad = (ry >= 11 && ry <= 13);
  const onVRoad = (rx >= 19 && rx <= 21);

  // 2. 城鎮、地下城入口周圍安全平地
  const wx = (tx + 0.5) * WM_TILE;
  const wy = (ty + 0.5) * WM_TILE;
  const nearTown = Math.hypot(wx - WM_TOWN_POS.x, wy - WM_TOWN_POS.y) < 105;
  const nearDg = (sec && sec.dgPos && Math.hypot(wx - sec.dgPos.x, wy - sec.dgPos.y) < 92);

  // 3. 特色水域與懸崖（參考圖中的護城河、沼澤池、急流、大湖灣、北山崖壁）
  let isWater = false;
  let isCliff = false;

  if (biome === 'town') {
    // 護城河環繞艾瑟利亞城鎮
    const inMoatOuter = (rx >= 8 && rx <= 32 && ry >= 4 && ry <= 19);
    const inMoatInner = (rx >= 11 && rx <= 29 && ry >= 7 && ry <= 16);
    if (inMoatOuter && !inMoatInner) isWater = true;
  } else if (biome === 'swamp') {
    // 沼澤水域（類似 Goponga Swamp）
    if (((rx >= 5 && rx <= 14 && ry >= 4 && ry <= 9) || (rx >= 25 && rx <= 35 && ry >= 15 && ry <= 20) || (rx >= 6 && rx <= 15 && ry >= 15 && ry <= 19)) && !nearDg) {
      isWater = true;
    }
  } else if (biome === 'steam') {
    // 急流瀑布河道（類似東方 Rapids Ride）
    if (((rx >= 6 && rx <= 13) || (rx >= 27 && rx <= 34)) && ry >= 3 && ry <= 20 && !nearDg) {
      isWater = true;
    }
  } else if (biome === 'bay') {
    // 南方大湖灣與孤島（類似 Martha's Bay）
    const distCenter = Math.hypot(rx - 20, ry - 12);
    if (distCenter > 5.5 && distCenter < 13.5) isWater = true;
  } else if (biome === 'plain' && gx === 1 && gy === 2) {
    // 翡翠平原湖畔水池
    if (rx >= 26 && rx <= 35 && ry >= 4 && ry <= 9) isWater = true;
  } else if (gy === 0) {
    // 北方山脈橫向懸崖帶（參考圖 01-02 列）
    if ((ry === 5 || ry === 18) && !nearDg) isCliff = true;
  } else if (biome === 'mountain' && gx === 3 && gy === 2) {
    if (ry === 6 || ry === 17) isCliff = true;
  }

  // 主幹道遇到水域自動架設「木橋」，遇到懸崖自動鋪設「石階梯」
  if (onHRoad || onVRoad) {
    if (isWater) return { type: 'bridge', solid: false, biome };
    if (isCliff) return { type: 'stair', solid: false, biome };
    return { type: 'road', solid: false, biome };
  }
  if (nearTown || nearDg) return { type: 'ground', solid: false, biome };
  if (isWater) return { type: 'water', solid: true, biome };
  if (isCliff) return { type: 'cliff', solid: true, biome };

  return { type: 'ground', solid: false, biome };
}

function isWorldBlocked(nx, ny) {
  if (nx < 36 || nx > WM_W - 36 || ny < 36 || ny > WM_H - 36) return true;
  const tx = Math.floor(nx / WM_TILE);
  const ty = Math.floor(ny / WM_TILE);
  return getWorldTileInfo(tx, ty).solid;
}

/* ============================================================
   4. 離屏分區烘焙（Zelda 16-bit 風格：木橋、瀑布、懸崖、棕櫚、城牆）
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

  // 1. 繪製 40×24 精細瓦片
  for (let ry = 0; ry < WM_SEC_ROWS_TILES; ry++) {
    for (let rx = 0; rx < WM_SEC_COLS_TILES; rx++) {
      const tx = baseTx + rx;
      const ty = baseTy + ry;
      const info = getWorldTileInfo(tx, ty);
      const sx = rx * WM_TILE;
      const sy = ry * WM_TILE;
      const h = wmHash(tx, ty);

      if (info.type === 'ocean' || info.type === 'water') {
        const wp = info.type === 'ocean' ? WM_BIOME_PALETTES.ocean : WM_BIOME_PALETTES.water;
        c.fillStyle = (sec.biome === 'swamp' && info.type === 'water') ? '#2c6b66' : wp.base;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        // 波紋與岸邊亮邊
        if (h > 0.45) {
          c.fillStyle = (sec.biome === 'swamp') ? '#56a38c' : wp.light;
          c.fillRect(sx + 4, sy + 7, 10, 2);
          c.fillRect(sx + 10, sy + 16, 8, 2);
        }
        // 瀑布紋理（北方高地與急流溪谷）
        if ((sec.biome === 'mountain' || sec.biome === 'steam') && info.type === 'water') {
          c.fillStyle = 'rgba(220,248,255,0.45)';
          c.fillRect(sx + 6, sy, 3, WM_TILE);
          c.fillRect(sx + 15, sy, 3, WM_TILE);
        }
      } else if (info.type === 'bridge') {
        c.fillStyle = WM_BIOME_PALETTES.water.dark;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        // 木板橋面與欄杆
        c.fillStyle = '#8c5a2b';
        c.fillRect(sx + 1, sy + 1, WM_TILE - 2, WM_TILE - 2);
        c.fillStyle = '#b57b43';
        for (let k = 2; k < WM_TILE - 2; k += 6) c.fillRect(sx + 2, sy + k, WM_TILE - 4, 4);
        c.fillStyle = '#4a2b13';
        c.fillRect(sx, sy, WM_TILE, 2);
        c.fillRect(sx, sy + WM_TILE - 2, WM_TILE, 2);
      } else if (info.type === 'cliff') {
        // 立體山崖峭壁（參考圖 01-02 列）
        c.fillStyle = pal.cliff;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = pal.light;
        c.fillRect(sx, sy, WM_TILE, 5);
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.fillRect(sx, sy + WM_TILE - 4, WM_TILE, 4);
        c.fillRect(sx + 6, sy + 8, 2, 10);
        c.fillRect(sx + 16, sy + 6, 2, 12);
      } else if (info.type === 'stair') {
        // 登山石階梯
        c.fillStyle = pal.cliff;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        for (let k = 2; k < WM_TILE; k += 6) {
          c.fillStyle = '#e0cca8'; c.fillRect(sx + 2, sy + k, WM_TILE - 4, 3);
          c.fillStyle = '#735a3c'; c.fillRect(sx + 2, sy + k + 3, WM_TILE - 4, 2);
        }
      } else if (info.type === 'road') {
        // 復古砂石/石板道路
        c.fillStyle = pal.road;
        c.fillRect(sx, sy, WM_TILE, WM_TILE);
        c.fillStyle = 'rgba(0,0,0,0.12)';
        if (h > 0.5) c.fillRect(sx + 4, sy + 6, 5, 4);
        if (h < 0.4) c.fillRect(sx + 14, sy + 14, 6, 4);
      } else {
        // 一般地表（若無外掛貼圖則用精細像素草皮/沙紋/熔岩裂紋）
        const extTile = getWorldAsset(WORLD_EXTERNAL_ASSETS.tiles[sec.biome]);
        if (extTile && extTile.ready && !extTile.failed) {
          c.drawImage(extTile.img, sx, sy, WM_TILE, WM_TILE);
        } else {
          c.fillStyle = h > 0.68 ? pal.light : (h < 0.28 ? pal.dark : pal.base);
          c.fillRect(sx, sy, WM_TILE, WM_TILE);
          if (h > 0.45 && h < 0.72) {
            c.fillStyle = pal.dark;
            c.fillRect(sx + 4, sy + 6, 3, 2);
            c.fillRect(sx + 15, sy + 16, 4, 2);
          }
          if (sec.biome === 'volcano' && h > 0.84) {
            c.fillStyle = '#ff6e3b'; c.fillRect(sx + 5, sy + 9, 12, 3);
            c.fillStyle = '#ffd166'; c.fillRect(sx + 7, sy + 10, 6, 1);
          } else if (sec.biome === 'snow' && h > 0.75) {
            c.fillStyle = '#ffffff'; c.fillRect(sx + 6, sy + 6, 4, 2);
          } else if ((sec.biome === 'plain' || sec.biome === 'town') && h > 0.88) {
            c.fillStyle = (h > 0.94) ? '#ff82a9' : '#ffe066';
            c.fillRect(sx + 9, sy + 9, 3, 3);
          } else if (sec.biome === 'ruins' && h > 0.76) {
            c.fillStyle = '#9ea693'; c.fillRect(sx + 3, sy + 3, 18, 18);
            c.fillStyle = '#757d6c'; c.fillRect(sx + 5, sy + 5, 14, 14);
          }
        }
      }
    }
  }

  // 2. 城鎮護城牆（sec_2_1 專屬，呼應參考圖中央 Kanalet Castle 視覺）
  if (sec.biome === 'town') {
    c.fillStyle = '#d4d0c8';
    c.fillRect(11 * WM_TILE, 7 * WM_TILE, 19 * WM_TILE, 10);
    c.fillRect(11 * WM_TILE, 7 * WM_TILE, 10, 10 * WM_TILE);
    c.fillRect(30 * WM_TILE - 10, 7 * WM_TILE, 10, 10 * WM_TILE);
    c.fillStyle = '#7a7582';
    c.fillRect(11 * WM_TILE, 7 * WM_TILE + 10, 19 * WM_TILE, 4);
  }

  // 3. 分區自然裝飾（樹木、棕櫚、仙人掌、石碑、熔岩柱、虛空晶石）
  const dgLocalX = sec.dgPos ? (sec.dgPos.x - sec.gx * WM_SEC_W) : -999;
  const dgLocalY = sec.dgPos ? (sec.dgPos.y - sec.gy * WM_SEC_H) : -999;

  for (let ry = 2; ry < WM_SEC_ROWS_TILES - 2; ry++) {
    for (let rx = 2; rx < WM_SEC_COLS_TILES - 2; rx++) {
      const tx = baseTx + rx, ty = baseTy + ry;
      const info = getWorldTileInfo(tx, ty);
      if (info.type !== 'ground') continue;
      if (wmHash(tx * 2.3, ty * 4.1) < 0.87) continue;

      const lx = (rx + 0.5) * WM_TILE;
      const ly = (ry + 0.5) * WM_TILE;
      if (Math.hypot(lx - dgLocalX, ly - dgLocalY) < 92) continue;
      if (sec.biome === 'town' && Math.hypot((sec.gx * WM_SEC_W + lx) - WM_TOWN_POS.x, (sec.gy * WM_SEC_H + ly) - WM_TOWN_POS.y) < 120) continue;

      if (sec.biome === 'snow') {
        c.fillStyle = '#386b63'; c.fillRect(lx - 7, ly - 14, 14, 12);
        c.fillStyle = '#f2f9ff'; c.fillRect(lx - 5, ly - 17, 10, 5);
      } else if (sec.biome === 'desert') {
        c.fillStyle = '#407a3a'; c.fillRect(lx - 3, ly - 15, 6, 15);
        c.fillStyle = '#407a3a'; c.fillRect(lx - 7, ly - 11, 4, 3);
      } else if (sec.biome === 'volcano') {
        c.fillStyle = '#261714'; c.fillRect(lx - 6, ly - 11, 12, 11);
        c.fillStyle = '#ff6e3b'; c.fillRect(lx - 2, ly - 8, 4, 4);
      } else if (sec.biome === 'void') {
        c.fillStyle = '#7e3ff2'; c.fillRect(lx - 4, ly - 16, 8, 16);
        c.fillStyle = '#e5ccff'; c.fillRect(lx - 2, ly - 14, 3, 6);
      } else if (sec.biome === 'steam') {
        c.fillStyle = '#9c6c38'; c.fillRect(lx - 6, ly - 10, 12, 10);
        c.fillStyle = '#e8c07d'; c.fillRect(lx - 3, ly - 7, 6, 4);
      } else if (sec.biome === 'beach') {
        // 陽光海濱棕櫚樹（呼應參考圖左下 Toronbo Shores）
        c.fillStyle = '#8c5c2e'; c.fillRect(lx - 2, ly - 12, 4, 12);
        c.fillStyle = '#359442'; c.fillRect(lx - 10, ly - 17, 20, 6);
        c.fillStyle = '#52b85f'; c.fillRect(lx - 7, ly - 19, 14, 3);
      } else if (sec.biome === 'ruins' || sec.biome === 'mountain') {
        // 古代石柱 / 墓碑
        c.fillStyle = '#5c5852'; c.fillRect(lx - 5, ly - 14, 10, 14);
        c.fillStyle = '#b5afa4'; c.fillRect(lx - 4, ly - 13, 8, 11);
      } else {
        // 經典 Zelda 圓蓬像素樹
        c.fillStyle = '#633d20'; c.fillRect(lx - 2, ly - 5, 4, 8);
        c.fillStyle = (sec.biome === 'swamp' || sec.biome === 'forest') ? '#1c4f24' : '#2e702a';
        c.fillRect(lx - 8, ly - 16, 16, 12);
        c.fillStyle = (sec.biome === 'swamp' || sec.biome === 'forest') ? '#2f7339' : '#4da647';
        c.fillRect(lx - 6, ly - 18, 12, 5);
      }
    }
  }

  return cvs;
}

/* ============================================================
   5. 地下城同款魔物與可蒐集要素生成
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

  const center = sec.dgPos || {
    x: sec.gx * WM_SEC_W + WM_SEC_W * 0.5,
    y: sec.gy * WM_SEC_H + WM_SEC_H * 0.5
  };
  const ang = (Math.PI * 2 * slotIdx) / 3 + 0.4 + wmHash(dgId * 7, slotIdx * 13) * 0.5;
  const dist = 76 + (slotIdx % 2) * 34;
  let mx = center.x + Math.cos(ang) * dist;
  let my = center.y + Math.sin(ang) * dist;
  if (isWorldBlocked(mx, my)) { mx = center.x; my = center.y + 44; }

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
    kind,                                     // 'slime' | 'lizard' | 'robot'
    dpId,                                     // 精準對應 DP HD 貼圖 ID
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

  // 主城區安全不生怪；有地下城的分區生 3 隻，其餘野外分區生 2 隻巡邏怪
  const mobCount = (sec.biome === 'town') ? 0 : (sec.dgId ? 3 : 2);
  const monsters = [];
  for (let i = 0; i < mobCount; i++) {
    monsters.push(buildWorldMobForDungeon(dg, i, sec));
  }

  // 每個分區配置 5 個可蒐集要素（商店碎片、地下城寶箱、地下城陶罐）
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
      if (Math.hypot(x - WM_TOWN_POS.x, y - WM_TOWN_POS.y) < 115) continue;
      if (sec.dgPos && Math.hypot(x - sec.dgPos.x, y - sec.dgPos.y) < 70) continue;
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
   6. 大世界執行期狀態 (WM) 與分區串流管理器
   ============================================================ */
let WM = null;

function initWorldMapState() {
  const useSaved = (G && G.worldPos && G.worldPos.v === 3 && !isWorldBlocked(G.worldPos.x, G.worldPos.y));
  const startX = useSaved ? G.worldPos.x : WM_TOWN_POS.x;
  const startY = useSaved ? G.worldPos.y : WM_TOWN_POS.y + 52;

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
   7. 更新邏輯（移動、僅運算啟用分區、破碎粒子與互動）
   ============================================================ */
function updateWorldMap() {
  if (!WM) initWorldMapState();
  if ($('modalBackdrop') && $('modalBackdrop').classList.contains('open')) return;

  if (WM.encounterCooldown > 0) WM.encounterCooldown--;

  // 更新陶罐破碎粒子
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
    const speed = WM.player.running ? 4.2 : 2.6;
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
      if (G) { G.worldPos = { x: Math.round(WM.player.x), y: Math.round(WM.player.y), v: 3 }; }
    }
  } else {
    WM.player.moving = false;
    WM.player.frame = 0;
  }

  if (animTick % 10 === 0) updateActiveSectors();
  updateWorldCamera();

  // 僅運算目前啟用分區內的怪物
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
      if (Math.hypot(nx - m.homeX, ny - m.homeY) < 95 && !isWorldBlocked(nx, ny)) {
        m.x = nx; m.y = ny;
      }
      if (WM.encounterCooldown <= 0 && Math.hypot(WM.player.x - m.x, WM.player.y - m.y) < 24) {
        WM.encounterCooldown = 90;
        startWorldBattle(m, sec);
        return;
      }
    }
  }

  // 偵測靠近的城鎮、地下城與可蒐集要素
  WM.nearbyInteract = null;
  if (Math.hypot(WM.player.x - WM_TOWN_POS.x, WM.player.y - WM_TOWN_POS.y) < 52) {
    WM.nearbyInteract = { type: 'town', label: '🏘️ 進入艾瑟利亞城鎮 (E)' };
  }
  if (!WM.nearbyInteract) {
    for (const sec of WM.activeSectors) {
      if (!sec.dgId || !sec.dgPos) continue;
      const dg = DUNGEONS.find(d => d.id === sec.dgId);
      if (dg && Math.hypot(WM.player.x - sec.dgPos.x, WM.player.y - sec.dgPos.y) < 42) {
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
        if (Math.hypot(WM.player.x - c.x, WM.player.y - c.y) < 32) {
          const icon = c.type === 'shard' ? '💎 拾取結晶碎片 (E)' : c.type === 'chest' ? '📦 開啟寶箱 (E)' : '🏺 打破陶罐 (E)';
          WM.nearbyInteract = { type: 'collect', target: c, label: icon };
          break;
        }
      }
      if (WM.nearbyInteract) break;
    }
  }

  const btnInt = $('btnWmInteract');
  if (btnInt) {
    if (WM.nearbyInteract) {
      btnInt.style.display = 'inline-flex';
      btnInt.textContent = WM.nearbyInteract.label;
    } else {
      btnInt.style.display = 'none';
    }
  }

  const curSec = getSectorAtWorldPos(WM.player.x, WM.player.y);
  const biomeEl = $('wmBiomeBadge');
  if (biomeEl && curSec) {
    biomeEl.textContent = `🌍 ${curSec.name}（${WM.activeSectors.length}/16 區）`;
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
      // 打破陶罐：噴出與地下城相同的陶罐碎片粒子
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
   8. 大世界渲染（1:1 原生解析度 + 地下城寶箱/陶罐 + 商店碎片）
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

  // 1. 僅繪製接近主角的啟用分區快取畫布
  for (const sec of WM.activeSectors) {
    const cached = WM.sectorCache.get(sec.id);
    if (!cached) continue;
    const sx = sec.gx * WM_SEC_W + ox;
    const sy = sec.gy * WM_SEC_H + oy;
    if (sx + WM_SEC_W < 0 || sx > WM_VIEW_W || sy + WM_SEC_H < 0 || sy > WM_VIEW_H) continue;
    ctx.drawImage(cached, sx, sy);
  }

  // 2. 繪製艾瑟利亞城鎮入口（中央護城河城堡風格）
  const tx = WM_TOWN_POS.x + ox, ty = WM_TOWN_POS.y + oy;
  if (tx > -120 && tx < WM_VIEW_W + 120 && ty > -120 && ty < WM_VIEW_H + 120) {
    px(ctx, tx - 36, ty - 28, 72, 42, '#cfc2ad');
    px(ctx, tx - 40, ty - 42, 80, 16, '#b83b64'); // 參考圖中央城堡粉紅屋頂
    px(ctx, tx - 12, ty - 8, 24, 22, '#5c3a21');
    px(ctx, tx - 30, ty - 16, 12, 12, '#88d4f2');
    px(ctx, tx + 18, ty - 16, 12, 12, '#88d4f2');
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,14,10,0.88)';
    ctx.fillRect(tx - 52, ty - 62, 104, 17);
    ctx.fillStyle = '#ffe08a';
    ctx.fillText('🏘️ 艾瑟利亞城鎮', tx, ty - 49);
  }

  // 3. 繪製啟用分區內的地下城入口、可蒐集要素與魔物
  const pulse = 1 + Math.sin(animTick * 0.1) * 0.14;
  for (const sec of WM.activeSectors) {
    if (sec.dgId && sec.dgPos) {
      const dg = DUNGEONS.find(d => d.id === sec.dgId);
      if (dg) {
        const sx = sec.dgPos.x + ox, sy = sec.dgPos.y + oy;
        if (sx > -70 && sx < WM_VIEW_W + 70 && sy > -70 && sy < WM_VIEW_H + 70) {
          const locked = G.level < dg.minLv;
          const cleared = G.clearedDungeons.includes(dg.id);
          const isActiveRun = (G.savedDungeonRun && G.savedDungeonRun.dungeonId === dg.id);

          ctx.fillStyle = locked ? 'rgba(30,28,45,0.55)' : (isActiveRun ? 'rgba(255,216,89,0.55)' : (cleared ? 'rgba(86,194,165,0.55)' : 'rgba(255,60,75,0.5)'));
          ctx.beginPath(); ctx.arc(sx, sy, 16 * pulse, 0, Math.PI * 2); ctx.fill();
          px(ctx, sx - 13, sy - 15, 26, 22, '#2b2436');
          px(ctx, sx - 8, sy - 9, 16, 15, '#0c0814');

          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(15,10,24,0.88)';
          ctx.fillRect(sx - 56, sy - 34, 112, 15);
          ctx.fillStyle = locked ? '#b8b2cc' : (isActiveRun ? '#ffe066' : (cleared ? '#7ef2c8' : '#ffd2d7'));
          ctx.fillText(`${isActiveRun ? '📍' : ''}${dg.id}.${dg.name} Lv.${dg.minLv}`, sx, sy - 23);
        }
      }
    }

    const rt = WM.sectorRuntime[sec.id];
    if (!rt) continue;

    // 可蒐集要素：地下城寶箱貼圖 / 地下城陶罐貼圖 / 商店結晶碎片圖案
    for (const col of rt.collectibles) {
      const sx = col.x + ox, sy = col.y + oy;
      if (sx < -32 || sx > WM_VIEW_W + 32 || sy < -32 || sy > WM_VIEW_H + 32) continue;

      if (col.type === 'chest') {
        if (typeof drawChestSprite === 'function') {
          drawChestSprite(ctx, sx - 16, sy - 16, 1.0, col.collected, col.rare, col.advanced);
        } else if (!col.collected) {
          px(ctx, sx - 8, sy - 7, 16, 13, '#8c5323');
          px(ctx, sx - 8, sy - 7, 16, 4, '#f2b749');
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
          px(ctx, sx - 2, sy - 3 + bob, 3, 4, '#ffffff');
        }
      }
    }

    // 地下城同款魔物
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

  // 4. 繪製陶罐破碎飛散粒子
  for (const pt of WM.potParticles) {
    px(ctx, pt.x + ox, pt.y + oy, pt.sz, pt.sz, pt.col);
  }

  // 5. 繪製跟隨隨從與主角
  const activeComps = (G && Array.isArray(G.activeCompanions)) ? G.activeCompanions.slice(0, 2) : [];
  activeComps.forEach((cid, idx) => {
    const pt = WM.trail[Math.min(WM.trail.length - 1, (idx + 1) * 14)] || WM.player;
    drawCompanionSprite(ctx, pt.x + ox - 14, pt.y + oy - 22, 0.9, cid, animTick + idx * 8, pt.dir);
  });
  drawHeroSprite(ctx, WM.player.x + ox - 15, WM.player.y + oy - 28, 1, G.gender, G.classId, WM.player.frame, null, null, WM.player.dir);

  // 6. 當前氣候粒子（雪山飄雪 / 火山火星 / 虛空微光）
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

  // 7. 點擊移動目標圈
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
   9. 快速移動選單（城鎮、正在攻略的地下城、所有已解鎖地下城）
   ============================================================ */
function openQuickTravelModal() {
  const activeRunId = (G.savedDungeonRun && G.savedDungeonRun.dungeonId) || null;
  const activeDg = activeRunId ? DUNGEONS.find(d => d.id === activeRunId) : null;

  openModal(`
    <div class="modal-header">
      <h2>🧭 大世界快速移動</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;">
      <button class="btn btn-green" id="qtTown" style="text-align:left;padding:10px 12px;">
        🏘️ <strong>艾瑟利亞城鎮</strong>（中央護城河城區・藥店・打鐵舖・公會）
      </button>
      ${activeDg ? `
        <button class="btn btn-primary" id="qtActiveDg" style="text-align:left;padding:10px 12px;border:2px solid #ffe066;">
          📍 <strong>正在攻略：#${activeDg.id} ${activeDg.name}</strong>（第 ${G.savedDungeonRun.floor} 層）
        </button>
      ` : ''}
      <div style="font-size:12px;color:var(--muted);margin-top:4px;font-weight:700;">— 傳送至各區地下城入口 —</div>
      <div class="grid-2">
        ${DUNGEONS.map(d => {
          const locked = G.level < d.minLv;
          const cleared = G.clearedDungeons.includes(d.id);
          return `<button class="dg-btn qt-dg-btn" data-id="${d.id}" ${locked ? 'disabled' : ''} style="text-align:left;padding:8px;opacity:${locked ? 0.5 : 1};">
            ${locked ? '🔒' : cleared ? '✅' : '⚔️'} <strong>${d.id}.${d.name}</strong><br>
            <span style="font-size:10px;opacity:0.85;">${d.theme}｜Lv.${d.minLv}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
  `);

  $('mClose').onclick = closeModal;
  $('qtTown').onclick = () => {
    closeModal();
    if (WM) {
      WM.player.x = WM_TOWN_POS.x;
      WM.player.y = WM_TOWN_POS.y + 46;
      WM.target = null;
      updateActiveSectors();
      updateWorldCamera(true);
    }
    if (typeof enterTown === 'function') enterTown();
    else setMode('town');
  };
  if ($('qtActiveDg') && activeDg) {
    $('qtActiveDg').onclick = () => {
      closeModal();
      openDungeonEntryModal(activeDg);
    };
  }
  document.querySelectorAll('.qt-dg-btn').forEach(btn => {
    btn.onclick = () => {
      const dg = DUNGEONS.find(x => x.id === Number(btn.dataset.id));
      if (!dg) return;
      closeModal();
      const dp = getWmDungeonPos(dg);
      if (WM) {
        WM.player.x = dp.x;
        WM.player.y = dp.y + 38;
        WM.target = null;
        updateActiveSectors();
        updateWorldCamera(true);
      }
      openDungeonEntryModal(dg);
    };
  });
}

function populateMapLabels() { const l = $('mapLabelsLayer'); if (l) l.innerHTML = ''; }
function populateDungeonChips() { populateMapLabels(); }

/* ============================================================
   10. 畫布點擊移動與地下城尋路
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
  const savedRun = (G.savedDungeonRun && G.savedDungeonRun.dungeonId === d.id) ? G.savedDungeonRun : null;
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
   11. 安全出城與返回大地圖銜接（修復城鎮無法出城問題）
   ============================================================ */
function exitTownToWorld() {
  if (typeof AudioSys !== 'undefined') AudioSys.sfxClick();
  if (typeof closeTownModal === 'function') closeTownModal();
  if (typeof closeModal === 'function') closeModal();

  // 清除可能殘留的虛擬戰鬥狀態
  if (typeof DG !== 'undefined' && DG && DG._isWorldBattle) DG = null;
  if (typeof BT !== 'undefined') BT = null;

  // 確保 WM 已初始化，並將主角放在城鎮門外安全道路上（避開 52px 的進城觸發圈）
  if (!WM) initWorldMapState();
  WM.player.x = WM_TOWN_POS.x;
  WM.player.y = WM_TOWN_POS.y + 68;
  WM.player.dir = 'down';
  WM.player.moving = false;
  WM.target = null;
  WM.nearbyInteract = null;
  WM.encounterCooldown = 90;

  if (G) G.worldPos = { x: Math.round(WM.player.x), y: Math.round(WM.player.y), v: 3 };
  updateActiveSectors();
  updateWorldCamera(true);

  if (typeof setMode === 'function') setMode('world');
}

// 確保無論是透過 btnExitTown 還是 triggerTownInteract 出城，都會正確重置位置
window.addEventListener('DOMContentLoaded', () => {
  const btnExit = $('btnExitTown');
  if (btnExit) {
    btnExit.onclick = (e) => {
      if (e) e.stopPropagation();
      exitTownToWorld();
    };
  }
});