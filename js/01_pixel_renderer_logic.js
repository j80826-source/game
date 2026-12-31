// === [模組 1] 像素繪圖器 (Pixel Art Sprite Renderer) — 原 script L2986-L5691 ===
/* ============================================================
   7. PIXEL ART SPRITE RENDERER (640x360 Crisp Procedural Pixels)
   ============================================================ */
function px(c, x, y, w, h, col) {
  c.fillStyle = col;
  const rw = w > 0 ? Math.max(1, Math.round(w)) : 0;
  const rh = h > 0 ? Math.max(1, Math.round(h)) : 0;
  c.fillRect(Math.round(x), Math.round(y), rw, rh);
}

// [圖檔資源已抽離至 01_pixel_assets_data.js] SHOPKEEPER_IMG (1,157,085 chars)

// =========================================================================
// GBA FIRERED/LEAFGREEN 64x64 16-COLOR + SEL-OUT PIXEL-ART ENGINE (v8.1)
// Native 64x64 Grid, Nearest-Neighbor Scaling, 3-Tone Shading & Sel-out!
// =========================================================================
const SPRITE_HD_W = 64;
const SPRITE_HD_H = 64;
const _hdSpriteCache = new Map();
const _selOutMemo = new Map();

function harmonizeGbaColor(hex) {
  if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  // Preserve near-white highlights and deep shadows; softly mute overly glaring neon colors!
  if (max - min > 120 && max > 210) {
    const avg = (r + g + b) / 3;
    r = Math.round(r * 0.78 + avg * 0.22);
    g = Math.round(g * 0.78 + avg * 0.22);
    b = Math.round(b * 0.78 + avg * 0.22);
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  return hex;
}

function selOutColor(hex, isBottomRight = false) {
  if (isBottomRight) return '#101018';
  const k = hex;
  if (_selOutMemo.has(k)) return _selOutMemo.get(k);
  let r = 24, g = 20, b = 36;
  if (hex && hex[0] === '#' && hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  let out;
  if (lum < 42) {
    out = '#101018';
  } else {
    const f = 0.34;
    const nr = Math.max(12, Math.round(r * f));
    const ng = Math.max(10, Math.round(g * f));
    const nb = Math.max(18, Math.round(b * f));
    out = '#' + [nr, ng, nb].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  _selOutMemo.set(k, out);
  return out;
}

function getCachedGba64(key, drawFn, flushBottom = false) {
  let cvs = _hdSpriteCache.get(key);
  if (cvs) {
    _hdSpriteCache.delete(key);
    _hdSpriteCache.set(key, cvs);
    return cvs;
  }
  const cells = new Array(64 * 64).fill(null);
  const p = (x, y, w, h, col) => {
    if (!col) return;
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.max(1, Math.round(w));
    const y1 = y0 + Math.max(1, Math.round(h));
    for (let yy = Math.max(0, y0); yy < Math.min(64, y1); yy++) {
      for (let xx = Math.max(0, x0); xx < Math.min(64, x1); xx++) {
        cells[yy * 64 + xx] = col;
      }
    }
  };
  const oval = (cx, cy, rx, ry, col) => {
    if (!col) return;
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(63, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(63, Math.ceil(cy + ry));
    for (let yy = y0; yy <= y1; yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        const nx = (xx - cx) / Math.max(0.5, rx);
        const ny = (yy - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.0) cells[yy * 64 + xx] = col;
      }
    }
  };
  const ditherOval = (cx, cy, rx, ry, colA, colB) => {
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(63, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(63, Math.ceil(cy + ry));
    for (let yy = y0; yy <= y1; yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        const nx = (xx - cx) / Math.max(0.5, rx);
        const ny = (yy - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.0) {
          cells[yy * 64 + xx] = ((xx + yy) % 2 === 0) ? colA : colB;
        }
      }
    }
  };
  const poly = (pts, col) => {
    if (!col || !pts || pts.length < 3) return;
    let minY = 63, maxY = 0;
    for (const pt of pts) {
      if (pt[1] < minY) minY = Math.floor(pt[1]);
      if (pt[1] > maxY) maxY = Math.ceil(pt[1]);
    }
    minY = Math.max(0, minY); maxY = Math.min(63, maxY);
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i += 2) {
        const x0 = Math.max(0, Math.round(xs[i]));
        const x1 = Math.min(63, Math.round(xs[i + 1]));
        for (let x = x0; x <= x1; x++) cells[y * 64 + x] = col;
      }
    }
  };
  const celPoly = (pts, baseCol, shdCol, hiCol) => {
    const shd = shdCol || selOutColor(baseCol, false);
    poly(pts, shd);
    poly(pts.map(([x, y]) => [x - 1, y - 1]), baseCol);
    if (hiCol) {
      let cx = 0, cy = 0;
      for (const pt of pts) { cx += pt[0]; cy += pt[1]; }
      cx /= pts.length; cy /= pts.length;
      poly(pts.map(([x, y]) => [Math.round(x * 0.55 + cx * 0.45 - 1.5), Math.round(y * 0.55 + cy * 0.45 - 1.5)]), hiCol);
    }
  };
  const teeth = (x0, y0, count, tw, th, dir = 1, col = '#ffffff') => {
    for (let i = 0; i < count; i++) {
      const tx = x0 + i * (tw + 2);
      // Taper cleanly from base (tw) down to a 1px razor-sharp point!
      for (let s = 0; s < th; s++) {
        const w = s === th - 1 ? 1 : Math.max(1, Math.ceil(tw * (1 - (s + 0.5) / th)));
        p(tx + Math.floor((tw - w) / 2), y0 + s * dir, w, 1, col);
      }
    }
  };
  const horn = (bx, by, dx, dy, baseR, col, hiCol) => {
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const cx = bx + dx * t + Math.sin(t * Math.PI) * (dx * 0.2);
      const cy = by + dy * t;
      const r = Math.max(0.8, baseR * (1 - t * 0.78));
      oval(cx, cy, r, r, col);
      if (hiCol && i < steps - 2) p(cx - r * 0.3, cy - r * 0.3, Math.max(1, r * 0.6), Math.max(1, r * 0.5), hiCol);
    }
  };

  drawFn({ p, oval, ditherOval, teeth, horn, poly, celPoly });

  // 1px Selective Outline (Sel-out) Pass
  const outline = new Array(64 * 64).fill(null);
  const maxY = flushBottom ? 63 : 64;
  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < 64; x++) {
      if (cells[y * 64 + x]) continue;
      if (flushBottom && y === 63) continue;
      let adj = null, isBR = false;
      if (x > 0 && cells[y * 64 + x - 1]) { adj = cells[y * 64 + x - 1]; isBR = true; }
      else if (y > 0 && cells[(y - 1) * 64 + x]) { adj = cells[(y - 1) * 64 + x]; isBR = true; }
      else if (x < 63 && cells[y * 64 + x + 1]) { adj = cells[y * 64 + x + 1]; }
      else if (y < 63 && cells[(y + 1) * 64 + x]) { adj = cells[(y + 1) * 64 + x]; }
      if (adj) outline[y * 64 + x] = selOutColor(adj, isBR && adj === '#181426');
    }
  }

  const rawCvs = document.createElement('canvas');
  rawCvs.width = 64;
  rawCvs.height = 64;
  const rg = rawCvs.getContext('2d');
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const col = cells[y * 64 + x] || outline[y * 64 + x];
      if (col) {
        rg.fillStyle = harmonizeGbaColor(col);
        rg.fillRect(x, y, 1, 1);
      }
    }
  }
  cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 256;
  const g = cvs.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(rawCvs, 0, 0, 64, 64, 0, 0, 256, 256);
  if (_hdSpriteCache.size >= 240) {
    const oldestKey = _hdSpriteCache.keys().next().value;
    _hdSpriteCache.delete(oldestKey);
  }
  _hdSpriteCache.set(key, cvs);
  return cvs;
}

// Reusable 64x64 3-Tone Wooden Shield (Oak Planks + Iron Rim + Central Boss)
function drawWoodenShield64(p, cx, cy, w = 18, h = 20) {
  const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
  // Iron rim (Highlight / Base / Shadow)
  p(x0, y0, w, h - 4, '#8b99ab'); p(x0, y0, Math.floor(w / 2), h - 4, '#cfdbe8');
  p(x0 + 1, y0 + h - 4, w - 2, 3, '#636e80'); p(x0 + 3, y0 + h - 1, w - 6, 1, '#4b5463');
  // Oak wood field (3-tone wood planks)
  p(x0 + 2, y0 + 2, w - 4, h - 7, '#9c5e2e');
  p(x0 + 2, y0 + 2, Math.floor((w - 4) / 2), h - 7, '#bd7942');
  p(x0 + 3, y0 + h - 6, w - 6, 2, '#73421d');
  // Vertical plank grooves
  p(x0 + Math.floor(w * 0.35), y0 + 2, 1, h - 7, '#633616');
  p(x0 + Math.floor(w * 0.65), y0 + 2, 1, h - 7, '#633616');
  // Central Metal Boss
  p(cx - 2, cy - 2, 4, 4, '#636e80');
  p(cx - 2, cy - 2, 3, 3, '#dfe8f2');
  p(cx - 1, cy - 1, 2, 2, '#f5cc4c');
}

// Oversized 64x64 GBA Overworld Weapon (extends cleanly beyond 32x32 hero box!)
function drawOverworldWeapon640(c, x, y, intMul, dir, stepDir, bobY, wep) {
  const wStyle = wep.style || 'sword';
  const elemCol = elemById(wep.element || 'water').color;
  const wepRarIdx = Math.max(0, RARITIES.findIndex(r => r.name === wep.rarity || r.id === wep.rarity));
  const wGold = wepRarIdx >= 3 ? '#ffe066' : wepRarIdx >= 1 ? '#e6bc4e' : '#cfd8e3';
  const wGoldShd = wepRarIdx >= 3 ? '#b58414' : '#8591a1';
  const isSide = (dir === 'left' || dir === 'right');

  const key = `owep64_${wStyle}_${wep.element||'water'}_${wepRarIdx}_${isSide?'side':'front'}`;
  const cvs = getCachedGba64(key, ({ p, oval }) => {
    if (!isSide) {
      if (wStyle === 'staff') {
        p(30, 12, 4, 48, '#7a4d24'); p(31, 12, 1, 48, '#b57b43');
        p(26, 5, 12, 10, wGoldShd); p(27, 6, 10, 8, wGold);
        oval(32, 10, 3, 3, elemCol); p(30, 8, 2, 2, '#ffffff');
      } else if (wStyle === 'axe') {
        p(30, 13, 3, 47, '#6e4526'); p(31, 13, 1, 47, '#a86f40');
        p(20, 7, 16, 15, '#92a1b3'); p(20, 7, 6, 15, '#eef5fc'); p(20, 9, 3, 11, elemCol);
        p(28, 6, 6, 5, wGold);
      } else if (wStyle === 'cannon') {
        p(24, 26, 16, 26, '#485463'); p(25, 26, 6, 26, '#7b8c9e');
        p(23, 23, 18, 5, wGold); p(29, 24, 6, 3, elemCol);
      } else if (wStyle === 'lance') {
        p(30, 18, 3, 43, wGoldShd); p(31, 18, 1, 43, wGold);
        p(27, 3, 9, 16, '#b8c7d9'); p(28, 4, 4, 14, '#ffffff'); p(30, 6, 3, 11, elemCol);
      } else {
        // 3-Tone Elemental Greatsword
        p(29, 5, 6, 40, '#9eb0c4'); p(29, 5, 3, 40, '#ffffff'); p(31, 8, 2, 35, elemCol);
        p(24, 45, 16, 4, wGoldShd); p(24, 45, 16, 2, wGold);
        p(30, 49, 4, 9, '#5c361c'); p(29, 58, 6, 3, wGold);
      }
    } else {
      if (wStyle === 'staff') {
        p(4, 30, 48, 4, '#7a4d24'); p(4, 31, 48, 1, '#b57b43');
        p(49, 26, 10, 12, wGoldShd); p(50, 27, 8, 10, wGold);
        oval(54, 32, 3, 3, elemCol); p(52, 30, 2, 2, '#ffffff');
      } else if (wStyle === 'axe') {
        p(4, 30, 47, 3, '#6e4526'); p(4, 31, 47, 1, '#a86f40');
        p(41, 20, 15, 16, '#92a1b3'); p(41, 20, 15, 6, '#eef5fc'); p(43, 20, 11, 3, elemCol);
      } else if (wStyle === 'cannon') {
        p(12, 24, 36, 16, '#485463'); p(12, 25, 36, 6, '#7b8c9e');
        p(46, 23, 5, 18, wGold); p(47, 29, 3, 6, elemCol);
      } else if (wStyle === 'lance') {
        p(3, 30, 43, 3, wGoldShd); p(3, 31, 43, 1, wGold);
        p(45, 27, 16, 9, '#b8c7d9'); p(46, 28, 14, 4, '#ffffff'); p(47, 30, 11, 3, elemCol);
      } else {
        p(17, 29, 41, 6, '#9eb0c4'); p(17, 29, 41, 3, '#ffffff'); p(20, 31, 36, 2, elemCol);
        p(15, 24, 4, 16, wGoldShd); p(15, 24, 2, 16, wGold);
        p(6, 30, 9, 4, '#5c361c'); p(3, 29, 3, 6, wGold);
      }
    }
  });

  const wSize = 28 * intMul;
  const armBob = Math.round(bobY * intMul * 0.4);
  const strideOff = (stepDir > 0 ? 2 : stepDir < 0 ? -2 : 0) * intMul;
  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  if (dir === 'down') {
    c.drawImage(cvs, 0, 0, 256, 256, x + 15 * intMul, y - 4 * intMul + armBob - strideOff, wSize, wSize);
  } else if (dir === 'right') {
    c.drawImage(cvs, 0, 0, 256, 256, x + 16 * intMul + strideOff, y + 6 * intMul + armBob, wSize, wSize);
  } else if (dir === 'left') {
    c.save();
    c.translate(x + 16 * intMul - strideOff, y + 6 * intMul + armBob);
    c.scale(-1, 1);
    c.drawImage(cvs, 0, 0, 256, 256, 0, 0, wSize, wSize);
    c.restore();
  }
  c.imageSmoothingEnabled = prevSmooth;
}

// =========================================================================
// 64x64 GBA SHOPKEEPER MILIA (3/4 Front 45° Full-Body Standing Sprite)
// =========================================================================

function drawShopkeeperSprite(c, x, y, scale = 1, tick = 0) {
  x = Math.round(x); y = Math.round(y);
  const intMul = Math.max(1, Math.round(scale));
  const drawW = 32 * intMul;
  const drawH = 34 * intMul;
  const blink = (tick % 170) > 164 ? 1 : 0;

  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath(); c.ellipse(x + drawW * 0.5, y + drawH * 0.94, drawW * 0.32, Math.max(2, drawH * 0.08), 0, 0, Math.PI * 2); c.fill();

  const cvs = getCachedGba64(`npc64_milia_${blink}`, ({ p, oval }) => {
    // 14-Color GBA Palette: Hair (3), Skin (3), Dress (3), Apron (2), Gold (2), Potion (2)
    oval(32, 24, 15, 16, '#8c4c18'); oval(30, 14, 11, 5, '#d99543'); // wavy hair + highlight
    p(15, 29, 6, 10, '#6e3a12'); p(43, 29, 6, 10, '#6e3a12');
    // Boots
    p(22, 54, 7, 7, '#63381c'); p(35, 54, 7, 7, '#63381c');
    p(23, 54, 4, 2, '#915832'); p(36, 54, 4, 2, '#915832');
    // Forest-Green Dress & Cream Apron (3-tone)
    p(19, 36, 26, 19, '#237547'); p(18, 44, 28, 11, '#1a5735'); p(20, 37, 10, 6, '#39a367');
    p(23, 37, 18, 17, '#f7f1de'); p(23, 49, 18, 5, '#dfd6be');
    p(19, 44, 26, 3, '#734424');
    // Arms & Glowing Mana Potion
    p(14, 37, 5, 10, '#f7f1de'); p(45, 37, 5, 10, '#f7f1de');
    p(14, 46, 5, 4, '#fce0be'); p(45, 46, 5, 4, '#fce0be');
    p(7, 37, 8, 12, '#38c9ff'); p(8, 39, 3, 7, '#b5f3ff'); p(9, 34, 4, 3, '#8c5628');
    // Head & Face (3/4 45-degree front!)
    oval(32, 24, 12, 11, '#fce0be'); p(22, 32, 20, 3, '#deb08a');
    p(20, 12, 24, 7, '#b8722a'); p(24, 12, 14, 3, '#d99543');
    if (blink) {
      p(24, 25, 5, 2, '#3b210e'); p(36, 25, 5, 2, '#3b210e');
    } else {
      p(25, 23, 4, 5, '#2b180b'); p(37, 23, 4, 5, '#2b180b');
      p(26, 25, 3, 3, '#e69924'); p(38, 25, 3, 3, '#e69924');
      p(25, 23, 2, 2, '#ffffff'); p(37, 23, 2, 2, '#ffffff');
    }
    p(21, 29, 4, 2, '#f799a4'); p(40, 29, 4, 2, '#f799a4');
    p(29, 31, 6, 2, '#d94c57');
    // Emerald Ribbon & Gold Bell
    p(40, 8, 9, 7, '#239e59'); p(42, 6, 5, 3, '#4ad684');
    p(42, 14, 5, 5, '#ffd84d'); p(43, 14, 2, 2, '#ffffff');
  });

  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(cvs, 0, 0, 256, 256, x, y, drawW, drawH);
  c.imageSmoothingEnabled = prevSmooth;
}

// =========================================================================
// NDS GEN-4 PAPER-DOLL DUAL ENGINE (64x64 Battle Back + 16x16 4-Dir Overworld)
// =========================================================================
const DEFAULT_BASE_SCHEMA = {
  id: "protagonist_back_base_01",
  name: "冒險者主角（背面素體）",
  name_en: "Adventurer Protagonist (Back Base)",
  view: "back_3_4",
  archetype: "Modular RPG Hero",
  sprite: {
    width: 64, height: 64,
    pivot: { x: 31, y: 59 },
    filter_mode: "nearest",
    palette_hex: ["#19386B", "#2B8AE2", "#4A141A", "#C98A2E", "#FFBF5E", "#F7E9C6"]
  },
  equipment_sockets: {
    off_hand:   { anchor: { x: 18, y: 40 }, z_order: 1 },
    body_armor: { anchor: { x: 29, y: 34 }, z_order: 2 },
    headgear:   { anchor: { x: 29, y: 18 }, z_order: 3 },
    back_cloak: { anchor: { x: 29, y: 29 }, z_order: 4 },
    main_hand:  { anchor: { x: 42, y: 33 }, z_order: 5 },
    class_aura: { anchor: { x: 31, y: 34 }, z_order: -1 }
  }
};

const DEFAULT_ANCHORS = {
  class_aura: { x: 31, y: 34 },
  off_hand:   { x: 18, y: 40 },
  body_armor: { x: 29, y: 34 },
  headgear:   { x: 29, y: 18 },
  back_cloak: { x: 29, y: 29 },
  main_hand:  { x: 42, y: 33 }
};

const ELEMENT_PALETTES = {
  classic: { id: 'classic', label: '經典', outline: '#19386B', dark: '#1E63B3', primary: '#2B8AE2', accent: '#5EB3F6', highlight: '#F7E9C6' },
  fire:    { id: 'fire',    label: '火',   outline: '#4A141A', dark: '#B02514', primary: '#D9381E', accent: '#FF7A14', highlight: '#FFBF5E' },
  water:   { id: 'water',   label: '水',   outline: '#19386B', dark: '#1D5AA8', primary: '#2B8AE2', accent: '#8CE8FF', highlight: '#F7E9C6' },
  grass:   { id: 'grass',   label: '草',   outline: '#1A4A2E', dark: '#2C7531', primary: '#47A844', accent: '#B8E85A', highlight: '#F7E9C6' },
  light:   { id: 'light',   label: '光',   outline: '#8A521E', dark: '#C98A2E', primary: '#FFE169', accent: '#FFF3B0', highlight: '#FFFBF0' },
  dark:    { id: 'dark',    label: '暗',   outline: '#211433', dark: '#3A1E57', primary: '#5E3385', accent: '#C252E1', highlight: '#F3D4FF' }
};

class NDSBackSpriteGenerator {
  constructor() {
    this.width = 64;
    this.height = 64;
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = 64;
    this.offscreen.height = 64;
    this.octx = this.offscreen.getContext('2d');
    this.octx.imageSmoothingEnabled = false;
  }

  createLayer() {
    return Array.from({ length: 64 }, () => new Array(64).fill(null));
  }

  px(buf, x, y, color) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix >= 0 && ix < 64 && iy >= 0 && iy < 64) buf[iy][ix] = color;
  }

  rect(buf, x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++)
        this.px(buf, x + dx, y + dy, color);
  }

  line(buf, x0, y0, x1, y1, color, thickness = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    while (true) {
      this.rect(buf, x0, y0, thickness, thickness, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  applyOutline(buf, outlineColor) {
    const copy = buf.map(row => row.slice());
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        if (copy[y][x] === null) {
          for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < 64 && ny >= 0 && ny < 64 && copy[ny][nx] !== null) {
              buf[y][x] = typeof outlineColor === 'function' ? outlineColor(copy[ny][nx], x, y) : outlineColor;
              break;
            }
          }
        }
      }
    }
  }

  drawBufferToCtx(ctx, buf, dx = 0, dy = 0) {
    for (let y = 0; y < 64; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= 64) continue;
      for (let x = 0; x < 64; x++) {
        const tx = x + dx;
        if (tx < 0 || tx >= 64) continue;
        const c = buf[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(tx, ty, 1, 1);
        }
      }
    }
  }

  resolvePalette(config, schema) {
    const base = { ...(ELEMENT_PALETTES[config.element] || ELEMENT_PALETTES.classic) };
    if (config.useSchemaPalette && schema && schema.sprite && Array.isArray(schema.sprite.palette_hex) && schema.sprite.palette_hex.length >= 6) {
      const hex = schema.sprite.palette_hex;
      base.outline = hex[0];
      base.primary = hex[1];
      base.accent = hex[4];
      base.highlight = hex[5];
    }
    return base;
  }

  buildLayerBuffer(slotKey, config, pal, frameTick = 0) {
    const isFemale = config.gender === 'female';
    const eq = config.equipped || {};
    const val = eq[slotKey];
    if (slotKey === 'base_body') return this.drawBaseBody(isFemale, config.hairStyle || (isFemale ? 'ponytail' : 'spiky'), pal);
    if (!val || val === 'none') return null;
    if (slotKey === 'class_aura') return this.drawAura(val, pal, frameTick);
    if (slotKey === 'off_hand') return this.drawOffHand(val, pal);
    if (slotKey === 'body_armor') return this.drawBodyArmor(val, isFemale, pal);
    if (slotKey === 'headgear') return this.drawHeadgear(val, pal);
    if (slotKey === 'back_cloak') return this.drawBackCloak(val, pal, frameTick);
    if (slotKey === 'main_hand') return this.drawMainHand(val, pal);
    return null;
  }

  bake64Canvas(config, bobY = 0, frameTick = 0, schema = DEFAULT_BASE_SCHEMA) {
    const sockets = schema.equipment_sockets || DEFAULT_BASE_SCHEMA.equipment_sockets;
    const pal = this.resolvePalette(config, schema);
    const renderQueue = [{ key: 'base_body', z: 0, dx: 0, dy: bobY }];
    Object.keys(DEFAULT_ANCHORS).forEach(key => {
      const s = sockets[key] || { anchor: DEFAULT_ANCHORS[key], z_order: 0 };
      const def = DEFAULT_ANCHORS[key];
      const dx = (s.anchor ? s.anchor.x : def.x) - def.x;
      const dy = (s.anchor ? s.anchor.y : def.y) - def.y + (key === 'class_aura' ? 0 : bobY);
      renderQueue.push({ key, z: typeof s.z_order === 'number' ? s.z_order : 0, dx, dy });
    });
    renderQueue.sort((a, b) => a.z - b.z);

    const out = document.createElement('canvas');
    out.width = 64; out.height = 64;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    for (const item of renderQueue) {
      const buf = this.buildLayerBuffer(item.key, config, pal, frameTick);
      if (buf) this.drawBufferToCtx(octx, buf, item.dx, item.dy);
    }
    return out;
  }

  drawBaseBody(isFemale, hairStyle, pal) {
    const master = this.createLayer();
    const blitLocal = (src) => {
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 64; x++)
          if (src[y][x] !== null) master[y][x] = src[y][x];
    };

    const legs = this.createLayer();
    const pants = '#19386B', pantsDark = '#10244A', pantsHi = '#264E8A';
    if (isFemale) {
      this.rect(legs, 22, 42, 5, 8, pants); this.rect(legs, 23, 42, 2, 7, pantsHi); this.rect(legs, 21, 46, 5, 4, pantsDark);
      this.rect(legs, 31, 42, 5, 9, pants); this.rect(legs, 32, 42, 2, 8, pantsHi); this.rect(legs, 32, 47, 5, 4, pantsDark);
    } else {
      this.rect(legs, 21, 42, 6, 8, pants); this.rect(legs, 22, 42, 2, 7, pantsHi); this.rect(legs, 20, 46, 6, 4, pantsDark);
      this.rect(legs, 30, 42, 7, 9, pants); this.rect(legs, 31, 42, 2, 8, pantsHi); this.rect(legs, 32, 47, 5, 4, pantsDark);
    }
    this.applyOutline(legs, '#10244A');
    blitLocal(legs);

    const boots = this.createLayer();
    const bLit = '#E5A63E', bMid = '#C98A2E', bDark = '#8A521E', bSole = '#6E1F26';
    this.rect(boots, 19, 50, 6, 2, bSole); this.rect(boots, 19, 52, 5, 5, bMid); this.rect(boots, 19, 52, 2, 4, bLit);
    this.rect(boots, 17, 55, 7, 3, bMid); this.rect(boots, 17, 57, 7, 2, bSole); this.rect(boots, 22, 53, 2, 4, bDark);
    this.rect(boots, 32, 51, 6, 2, bSole); this.rect(boots, 33, 53, 5, 5, bMid); this.rect(boots, 33, 53, 2, 4, bLit);
    this.rect(boots, 33, 56, 7, 3, bMid); this.rect(boots, 33, 58, 7, 2, bSole); this.rect(boots, 36, 54, 2, 4, bDark);
    this.applyOutline(boots, '#4A141A');
    blitLocal(boots);

    const arms = this.createLayer();
    const sHi = '#F7E9C6', sMid = '#E6A377', sDark = '#B86B52';
    this.rect(arms, 18, 32, 4, 7, sMid); this.rect(arms, 18, 32, 2, 6, sHi); this.rect(arms, 21, 33, 1, 5, sDark);
    this.rect(arms, 17, 38, 4, 4, sMid); this.rect(arms, 17, 38, 2, 2, sHi); this.rect(arms, 19, 40, 2, 2, sDark);
    this.rect(arms, 35, 33, 6, 3, sMid); this.rect(arms, 36, 33, 4, 1, sHi); this.rect(arms, 36, 35, 5, 1, sDark);
    this.rect(arms, 40, 30, 5, 5, sMid); this.rect(arms, 41, 30, 3, 3, sHi); this.rect(arms, 43, 33, 2, 2, sDark);
    this.applyOutline(arms, '#6B292E');
    blitLocal(arms);

    const headSkin = this.createLayer();
    this.rect(headSkin, 26, 25, 5, 3, sMid); this.rect(headSkin, 26, 25, 3, 2, sHi);
    this.rect(headSkin, 31, 19, 4, 6, sMid); this.rect(headSkin, 32, 20, 3, 4, sHi);
    this.px(headSkin, 31, 24, sDark);
    this.px(headSkin, 32, 21, '#19386B');
    this.applyOutline(headSkin, '#6B292E');
    blitLocal(headSkin);

    const hair = this.createLayer();
    const hBase = '#6E1F26', hDark = '#4A141A', hMid = '#8C2B30', hGold = '#FFBF5E';
    this.rect(hair, 23, 14, 11, 10, hBase);
    this.rect(hair, 24, 13, 9, 4, hMid);
    this.rect(hair, 24, 21, 8, 4, hDark);

    if (hairStyle === 'spiky') {
      this.rect(hair, 29, 11, 3, 3, hBase);
      this.rect(hair, 33, 14, 4, 3, hBase); this.px(hair, 36, 15, hDark);
      this.rect(hair, 21, 16, 3, 4, hBase); this.px(hair, 20, 18, hDark);
      this.rect(hair, 23, 22, 6, 3, hDark);
    } else if (hairStyle === 'ponytail') {
      this.rect(hair, 19, 15, 4, 5, hMid);
      this.rect(hair, 17, 18, 4, 7, hBase);
      this.rect(hair, 16, 22, 3, 5, hDark);
      this.rect(hair, 22, 16, 2, 2, pal.accent);
    } else if (hairStyle === 'long') {
      this.rect(hair, 21, 16, 13, 12, hBase);
      this.rect(hair, 22, 24, 11, 6, hDark);
      this.rect(hair, 20, 22, 3, 8, hBase);
    } else if (hairStyle === 'twintails') {
      this.rect(hair, 18, 17, 4, 9, hBase); this.rect(hair, 17, 23, 3, 5, hDark);
      this.rect(hair, 34, 17, 3, 8, hBase);
      this.px(hair, 22, 17, pal.accent); this.px(hair, 33, 17, pal.accent);
    } else if (hairStyle === 'bob') {
      this.rect(hair, 22, 15, 12, 10, hBase);
      this.rect(hair, 23, 22, 10, 4, hDark);
    }

    this.px(hair, 24, 17, hGold); this.px(hair, 26, 18, hGold);
    this.px(hair, 28, 18, hGold); this.px(hair, 30, 17, hGold); this.px(hair, 32, 15, hGold);
    this.applyOutline(hair, (_, ox, oy) => (ox < 27 || oy > 22) ? '#19386B' : '#4A141A');
    blitLocal(hair);
    return master;
  }

  drawBodyArmor(type, isFemale, pal) {
    const b = this.createLayer();
    const x = isFemale ? 24 : 23, w = isFemale ? 11 : 12;
    const belt = '#6B1F25', beltDark = '#4A141A', pouch = '#C98A2E', pouchHi = '#FFBF5E';
    const cuffHi = '#F7E9C6', cuffGold = '#E6B655';
    const steel = '#94A3B8', steelHi = '#E2E8F0', steelDark = '#475569';

    const drawSleeves = (c1 = pal.primary, c2 = pal.dark) => {
      this.rect(b, x - 3, 28, 4, 4, c1); this.rect(b, x - 4, 31, 4, 1, cuffHi); this.rect(b, x - 4, 32, 4, 1, cuffGold);
      this.rect(b, x + w - 1, 28, 4, 4, c2); this.rect(b, x + w, 31, 4, 1, cuffHi); this.rect(b, x + w, 32, 4, 1, cuffGold);
    };
    const drawBeltPouch = () => {
      this.rect(b, x, 36, w, 3, belt); this.rect(b, x, 38, w, 1, beltDark);
      this.rect(b, x + w - 4, 36, 4, 4, pouch); this.rect(b, x + w - 3, 36, 2, 2, pouchHi);
    };

    switch (type) {
      case 'classic_tunic':
      case 'flared_tunic':
        this.rect(b, x, 27, w, 14, pal.primary);
        this.rect(b, x + 1, 28, 4, 11, pal.accent);
        this.rect(b, x + w - 4, 28, 4, 12, pal.dark);
        this.rect(b, x + 2, 27, w - 4, 1, cuffHi);
        drawSleeves();
        this.rect(b, x - 1, 39, w + 2, 3, pal.primary);
        this.rect(b, x + w - 3, 39, 4, 3, pal.dark);
        if (type === 'flared_tunic') {
          this.rect(b, x - 2, 41, w + 4, 3, pal.primary);
          this.rect(b, x - 2, 43, w + 4, 1, pal.highlight);
        }
        drawBeltPouch();
        break;
      case 'leather_vest':
        this.rect(b, x, 27, w, 14, '#7A4627');
        this.rect(b, x + 1, 28, 4, 11, '#A6653A');
        this.rect(b, x + w - 4, 28, 4, 12, '#4E2A16');
        drawSleeves('#2C7531', '#1A4A2E');
        this.rect(b, x - 1, 39, w + 2, 3, '#4E2A16');
        drawBeltPouch();
        break;
      case 'arcane_robe':
      case 'mage_dress':
        this.rect(b, x - 1, 27, w + 2, 21, pal.primary);
        this.rect(b, x, 28, 4, 18, pal.accent);
        this.rect(b, x + w - 3, 28, 4, 19, pal.dark);
        this.rect(b, x - 1, 27, w + 2, 3, pal.highlight);
        this.rect(b, x - 2, 45, w + 4, 3, cuffGold);
        drawSleeves();
        if (type === 'mage_dress') {
          this.rect(b, x - 2, 41, w + 4, 5, pal.primary);
          this.px(b, x + 3, 42, pal.highlight); this.px(b, x + 8, 43, pal.highlight);
        }
        break;
      case 'plate_cuirass':
      case 'valkyrie_plate':
        this.rect(b, x - 1, 27, w + 2, 13, steel);
        this.rect(b, x, 28, 4, 10, steelHi);
        this.rect(b, x + w - 4, 28, 4, 11, steelDark);
        this.rect(b, x - 4, 27, 5, 5, pal.primary);
        this.rect(b, x - 3, 27, 2, 2, pal.highlight);
        this.rect(b, x + w - 1, 27, 5, 5, pal.dark);
        if (type === 'valkyrie_plate') {
          this.rect(b, x - 2, 40, w + 4, 5, pal.primary);
          this.rect(b, x + 3, 40, 4, 5, cuffGold);
        } else {
          this.rect(b, x - 1, 39, w + 2, 3, steelDark);
        }
        break;
      case 'stealth_vest':
      case 'agile_garb':
        this.rect(b, x, 27, w, 14, '#2A1D3D');
        this.rect(b, x + 1, 28, 4, 11, pal.primary);
        this.rect(b, x + w - 3, 28, 3, 12, '#1A1128');
        this.line(b, x, 28, x + w - 1, 37, '#6B1F25', 2);
        if (type === 'agile_garb') this.rect(b, x - 1, 39, w + 2, 4, pal.dark);
        else drawSleeves();
        break;
      case 'holy_vestment':
      case 'cleric_robe':
        this.rect(b, x - 1, 27, w + 2, 21, '#FFFBF0');
        this.rect(b, x + w - 3, 28, 4, 19, '#E6D8B8');
        this.rect(b, x + Math.floor(w / 2) - 1, 28, 3, 19, cuffGold);
        this.rect(b, x - 1, 46, w + 2, 2, cuffGold);
        drawSleeves('#FFFBF0', '#E6D8B8');
        break;
      case 'bombardier_coat':
      case 'artillery_coat':
        const h = type === 'bombardier_coat' ? 18 : 14;
        this.rect(b, x - 1, 27, w + 2, h, '#6E3B26');
        this.rect(b, x, 28, 4, h - 2, '#9E5A38');
        this.rect(b, x + w - 3, 28, 4, h - 2, '#4A2416');
        this.rect(b, x - 1, 27, w + 2, 3, pal.primary);
        this.rect(b, x - 1, 36, w + 2, 3, '#334155');
        this.px(b, x + 2, 37, cuffGold); this.px(b, x + 6, 37, cuffGold); this.px(b, x + 9, 37, cuffGold);
        break;
    }
    this.applyOutline(b, pal.outline);
    return b;
  }

  drawHeadgear(type, pal) {
    const b = this.createLayer();
    const steel = '#94A3B8', steelHi = '#E2E8F0', gold = '#E6B655';
    switch (type) {
      case 'forest_hood':
        this.rect(b, 22, 12, 14, 12, '#2C7531');
        this.rect(b, 23, 13, 6, 8, '#47A844');
        this.rect(b, 21, 19, 14, 5, '#1A4A2E');
        this.rect(b, 20, 14, 3, 4, '#2C7531');
        break;
      case 'wizard_hat':
        this.rect(b, 19, 14, 19, 3, pal.primary);
        this.rect(b, 23, 10, 11, 5, pal.primary);
        this.rect(b, 25, 6, 7, 5, pal.dark);
        this.rect(b, 27, 4, 4, 3, pal.primary);
        this.rect(b, 23, 13, 11, 2, gold);
        break;
      case 'witch_hat':
        this.rect(b, 16, 14, 24, 3, pal.dark);
        this.rect(b, 22, 10, 12, 5, pal.primary);
        this.rect(b, 24, 6, 7, 5, pal.primary);
        this.rect(b, 22, 4, 5, 3, pal.accent);
        this.rect(b, 22, 13, 12, 2, gold);
        break;
      case 'crested_helm':
        this.rect(b, 22, 12, 13, 11, steel);
        this.rect(b, 23, 13, 5, 8, steelHi);
        this.rect(b, 27, 10, 3, 12, pal.primary);
        break;
      case 'winged_circlet':
        this.rect(b, 23, 13, 12, 5, steelHi);
        this.rect(b, 24, 15, 10, 2, gold);
        this.line(b, 23, 15, 17, 10, '#FFFBF0', 2);
        this.line(b, 34, 15, 40, 10, '#FFFBF0', 2);
        break;
      case 'shadow_hood':
        this.rect(b, 22, 12, 14, 12, '#211433');
        this.rect(b, 23, 13, 6, 8, pal.primary);
        break;
      case 'cowl_ribbon':
        this.rect(b, 22, 12, 13, 9, '#211433');
        this.rect(b, 23, 15, 11, 2, pal.accent);
        this.line(b, 22, 16, 15, 22, pal.accent, 2);
        break;
      case 'holy_miter':
        this.rect(b, 23, 11, 12, 7, '#FFFBF0');
        this.rect(b, 25, 7, 8, 5, '#FFFBF0');
        this.rect(b, 28, 8, 2, 9, gold);
        this.rect(b, 26, 11, 6, 2, gold);
        break;
      case 'sacred_veil':
        this.rect(b, 24, 12, 11, 2, gold);
        this.rect(b, 22, 14, 12, 12, '#FFFBF0');
        this.rect(b, 23, 15, 4, 10, '#F7E9C6');
        break;
      case 'brass_goggles':
        this.rect(b, 23, 14, 12, 3, gold);
        this.rect(b, 25, 14, 3, 3, '#8CE8FF');
        this.rect(b, 30, 14, 3, 3, '#8CE8FF');
        break;
      case 'tricorne_goggles':
        this.rect(b, 19, 12, 19, 4, '#4A2416');
        this.rect(b, 23, 10, 11, 4, '#6E3B26');
        this.rect(b, 24, 14, 10, 3, gold);
        this.rect(b, 26, 14, 3, 2, '#8CE8FF');
        this.rect(b, 30, 14, 3, 2, '#8CE8FF');
        break;
    }
    this.applyOutline(b, type === 'forest_hood' ? '#1A4A2E' : pal.outline);
    return b;
  }

  drawBackCloak(type, pal, frameTick) {
    const b = this.createLayer();
    const sway = frameTick > 0 ? (Math.floor(frameTick / 25) % 2) : 0;
    const gold = '#E6B655';
    switch (type) {
      case 'quiver':
        this.line(b, 24, 27, 33, 38, '#6B1F25', 2);
        this.line(b, 26, 26, 33, 37, '#8C5230', 4);
        this.line(b, 26, 26, 31, 34, '#C98A2E', 2);
        this.px(b, 23, 23, '#FFFBF0'); this.px(b, 24, 24, '#FFFBF0');
        this.px(b, 26, 22, '#B8E85A'); this.px(b, 27, 23, '#B8E85A');
        this.px(b, 28, 24, '#FFFBF0');
        break;
      case 'traveler_scarf':
        this.rect(b, 23, 26, 12, 3, pal.accent);
        this.line(b, 23, 28, 17 - sway, 36, pal.accent, 3);
        break;
      case 'crimson_cape':
        this.rect(b, 20, 27, 16, 21, '#B02514');
        this.rect(b, 21, 28, 6, 18, '#D9381E');
        this.rect(b, 20, 46, 16, 2, gold);
        break;
      case 'knight_mantle':
        this.rect(b, 21, 27, 10, 17, pal.primary);
        this.rect(b, 22, 28, 4, 14, pal.accent);
        this.rect(b, 21, 42, 10, 2, gold);
        break;
      case 'shadow_scarf':
        this.rect(b, 23, 26, 12, 3, pal.primary);
        this.line(b, 23, 28, 14 - sway, 39, pal.dark, 3);
        this.line(b, 26, 29, 19 - sway, 43, pal.accent, 2);
        break;
      case 'knife_pouch':
        this.rect(b, 24, 36, 11, 3, '#4A141A');
        this.line(b, 24, 38, 17 - sway, 48, pal.accent, 2);
        this.line(b, 33, 38, 39 + sway, 47, pal.primary, 2);
        this.rect(b, 27, 36, 4, 4, '#94A3B8');
        break;
      case 'holy_stole':
        this.rect(b, 24, 27, 3, 18, gold);
        this.rect(b, 31, 27, 3, 18, gold);
        this.rect(b, 24, 27, 10, 3, '#FFFBF0');
        break;
      case 'shoulder_capelet':
        this.rect(b, 21, 27, 16, 8, '#FFFBF0');
        this.rect(b, 21, 33, 16, 2, gold);
        break;
      case 'ammo_pack':
      case 'cartridge_pack':
        this.rect(b, 22, 27, 13, 11, '#475569');
        this.rect(b, 23, 28, 5, 8, '#94A3B8');
        this.rect(b, 24, 24, 3, 4, gold);
        this.rect(b, 30, 24, 3, 4, gold);
        this.rect(b, 26, 31, 5, 3, pal.accent);
        break;
    }
    this.applyOutline(b, pal.outline);
    return b;
  }

  drawMainHand(type, pal) {
    const b = this.createLayer();
    const steel = '#CBD5E1', wood = '#8C5230', gold = '#E6B655';
    switch (type) {
      case 'longbow':
        this.line(b, 43, 15, 48, 24, wood, 2);
        this.line(b, 48, 24, 47, 36, wood, 2);
        this.line(b, 47, 36, 41, 45, wood, 2);
        this.line(b, 43, 16, 41, 44, '#F7E9C6', 1);
        this.rect(b, 46, 29, 3, 4, '#C98A2E');
        break;
      case 'crystal_staff':
        this.line(b, 42, 46, 46, 15, wood, 2);
        this.rect(b, 44, 11, 5, 6, pal.accent);
        this.rect(b, 45, 12, 2, 3, '#FFFBF0');
        break;
      case 'starlight_wand':
        this.line(b, 42, 46, 46, 16, pal.dark, 2);
        this.rect(b, 44, 11, 5, 5, gold);
        this.px(b, 46, 13, pal.accent);
        break;
      case 'broadsword':
        this.line(b, 42, 33, 53, 12, steel, 4);
        this.line(b, 43, 32, 52, 13, '#F8FAFC', 1);
        this.rect(b, 39, 31, 7, 3, gold);
        break;
      case 'longsword':
        this.line(b, 42, 33, 53, 13, '#F8FAFC', 2);
        this.rect(b, 40, 31, 6, 2, gold);
        break;
      case 'curved_dagger':
      case 'reverse_dagger_r':
        this.line(b, 42, 33, 49, 24, steel, 2);
        this.line(b, 49, 24, 47, 20, pal.accent, 2);
        break;
      case 'winged_mace':
        this.line(b, 42, 42, 46, 18, gold, 2);
        this.rect(b, 43, 13, 7, 7, gold);
        this.rect(b, 45, 15, 3, 3, '#FFFBF0');
        break;
      case 'prayer_staff':
        this.line(b, 42, 46, 46, 16, '#FFFBF0', 2);
        this.rect(b, 43, 12, 7, 5, gold);
        this.rect(b, 45, 11, 3, 3, '#FFFBF0');
        break;
      case 'shoulder_cannon':
        this.rect(b, 34, 20, 18, 7, '#475569');
        this.rect(b, 35, 21, 15, 2, '#94A3B8');
        this.rect(b, 50, 19, 4, 9, '#334155');
        this.rect(b, 38, 22, 4, 3, pal.accent);
        break;
      case 'rune_cannon':
        this.rect(b, 38, 24, 15, 6, '#64748B');
        this.rect(b, 39, 25, 11, 2, '#E2E8F0');
        this.rect(b, 51, 23, 3, 8, gold);
        this.rect(b, 42, 26, 5, 2, pal.accent);
        break;
    }
    this.applyOutline(b, '#1E293B');
    return b;
  }

  drawOffHand(type, pal) {
    const b = this.createLayer();
    const steel = '#94A3B8', gold = '#E6B655';
    switch (type) {
      case 'spellbook':
      case 'glowing_tome':
        this.rect(b, 11, 34, 7, 8, pal.dark);
        this.rect(b, 12, 35, 5, 6, '#FFFBF0');
        this.rect(b, 14, 37, 2, 2, pal.accent);
        break;
      case 'kite_shield':
      case 'heater_shield':
        this.rect(b, 11, 33, 9, 12, steel);
        this.rect(b, 12, 34, 7, 9, pal.primary);
        this.rect(b, 14, 36, 3, 5, gold);
        break;
      case 'curved_dagger_l':
      case 'reverse_dagger_l':
        this.line(b, 17, 39, 10, 47, '#CBD5E1', 2);
        this.rect(b, 16, 38, 3, 2, pal.accent);
        break;
      case 'sacred_scripture':
        this.rect(b, 11, 35, 7, 8, gold);
        this.rect(b, 12, 36, 5, 6, '#FFFBF0');
        break;
      case 'holy_censer':
        this.line(b, 16, 39, 14, 44, gold, 1);
        this.rect(b, 12, 44, 5, 5, gold);
        this.px(b, 14, 43, '#FFFBF0');
        break;
      case 'ammo_fuse':
      case 'energy_canister':
        this.rect(b, 12, 36, 7, 7, '#475569');
        this.rect(b, 13, 37, 5, 2, gold);
        this.rect(b, 13, 40, 5, 2, pal.accent);
        break;
    }
    this.applyOutline(b, '#1E293B');
    return b;
  }

  drawAura(type, pal, frameTick) {
    const b = this.createLayer();
    const t = Math.floor(frameTick / 12);
    const pts = [[13, 24], [48, 22], [11, 42], [50, 44], [22, 11], [40, 13], [16, 52], [46, 50]];
    pts.forEach(([px, py], i) => {
      const dy = ((t + i * 3) % 6) - 3;
      const color = i % 2 === 0 ? pal.accent : pal.highlight;
      if (type === 'holy_motes' && i % 2 === 0) {
        this.px(b, px, py + dy, color); this.px(b, px - 1, py + dy, color);
        this.px(b, px + 1, py + dy, color); this.px(b, px, py + dy - 1, color); this.px(b, px, py + dy + 1, color);
      } else {
        this.rect(b, px, py + dy, (i % 3 === 0 ? 2 : 1), (i % 3 === 0 ? 2 : 1), color);
      }
    });
    return b;
  }
}

class NDSOverworld16Generator {
  constructor() {
    this.width = 16;
    this.height = 16;
  }

  createBuf() {
    return Array.from({ length: 16 }, () => new Array(16).fill(null));
  }

  px(buf, x, y, c) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix >= 0 && ix < 16 && iy >= 0 && iy < 16) buf[iy][ix] = c;
  }

  rect(buf, x, y, w, h, c) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++)
        this.px(buf, x + dx, y + dy, c);
  }

  applySelOut(buf, outlineFn) {
    const copy = buf.map(r => r.slice());
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (copy[y][x] === null) {
          for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && copy[ny][nx] !== null) {
              buf[y][x] = typeof outlineFn === 'function' ? outlineFn(copy[ny][nx], x, y) : outlineFn;
              break;
            }
          }
        }
      }
    }
  }

  buildFrame(config, direction = 'down', frame = 1, schema = DEFAULT_BASE_SCHEMA) {
    const pal = heroBackGen.resolvePalette(config, schema);
    const eq = config.equipped || {};
    const isFemale = config.gender === 'female';
    const hairStyle = config.hairStyle || (isFemale ? 'ponytail' : 'spiky');
    const buf = this.createBuf();

    const sHi = '#F7E9C6', sMid = '#E6A377', sDark = '#B86B52';
    const hBase = '#6E1F26', hDark = '#4A141A', hMid = '#8C2B30', hGold = '#FFBF5E';
    const pants = '#19386B', boot = '#C98A2E', bootDark = '#6E1F26';
    const steel = '#94A3B8', steelHi = '#E2E8F0', gold = '#E6B655';
    const stepBob = (frame === 0 || frame === 2) ? -1 : 0;

    let bodyMain = pal.primary, bodyDark = pal.dark, bodyHi = pal.accent;
    if (eq.body_armor === 'plate_cuirass' || eq.body_armor === 'valkyrie_plate') {
      bodyMain = steel; bodyHi = steelHi; bodyDark = '#475569';
    } else if (eq.body_armor === 'holy_vestment' || eq.body_armor === 'cleric_robe') {
      bodyMain = '#FFFBF0'; bodyHi = '#FFFBF0'; bodyDark = '#E6D8B8';
    } else if (eq.body_armor === 'leather_vest' || eq.body_armor === 'bombardier_coat' || eq.body_armor === 'artillery_coat') {
      bodyMain = '#7A4627'; bodyHi = '#A6653A'; bodyDark = '#4E2A16';
    } else if (eq.body_armor === 'stealth_vest' || eq.body_armor === 'agile_garb') {
      bodyMain = '#2A1D3D'; bodyHi = pal.primary; bodyDark = '#1A1128';
    }
    const isRobe = ['arcane_robe', 'mage_dress', 'holy_vestment', 'cleric_robe'].includes(eq.body_armor);

    if (direction === 'down' || direction === 'up') {
      const lY = frame === 0 ? 12 : 13;
      const rY = frame === 2 ? 12 : 13;
      this.rect(buf, 5, lY, 2, 2, boot); this.px(buf, 5, lY + 1, bootDark);
      this.rect(buf, 9, rY, 2, 2, boot); this.px(buf, 10, rY + 1, bootDark);
      if (!isRobe) {
        this.px(buf, 5, 12, pants); this.px(buf, 6, 12, pants);
        this.px(buf, 9, 12, pants); this.px(buf, 10, 12, pants);
      }
    } else {
      if (frame === 1) {
        this.rect(buf, 7, 13, 2, 2, boot);
        if (!isRobe) this.rect(buf, 7, 12, 2, 1, pants);
      } else {
        const frontX = frame === 0 ? 5 : 9;
        const backX = frame === 0 ? 9 : 5;
        this.rect(buf, frontX, 13, 2, 2, boot);
        this.rect(buf, backX, 13, 2, 2, bootDark);
      }
    }

    const ty = 8 + stepBob;
    if (direction === 'down' || direction === 'up') {
      this.rect(buf, 5, ty, 6, isRobe ? 5 : 4, bodyMain);
      this.rect(buf, 5, ty, 2, isRobe ? 4 : 3, bodyHi);
      this.rect(buf, 9, ty, 2, isRobe ? 5 : 4, bodyDark);
      this.rect(buf, 5, ty + 3, 6, 1, '#4A141A');
      this.px(buf, direction === 'down' ? 7 : 9, ty + 3, gold);
      const lArmY = frame === 2 ? ty : ty + 1;
      const rArmY = frame === 0 ? ty : ty + 1;
      this.rect(buf, 4, lArmY, 1, 3, sMid); this.px(buf, 4, lArmY, bodyMain);
      this.rect(buf, 11, rArmY, 1, 3, sDark); this.px(buf, 11, rArmY, bodyDark);
    } else {
      const isLeft = direction === 'left';
      this.rect(buf, 6, ty, 4, isRobe ? 5 : 4, bodyMain);
      this.rect(buf, isLeft ? 6 : 6, ty, 2, 3, bodyHi);
      this.rect(buf, 9, ty, 1, 4, bodyDark);
      this.rect(buf, 6, ty + 3, 4, 1, '#4A141A');
      const armX = frame === 0 ? 6 : (frame === 2 ? 9 : 7);
      this.rect(buf, armX, ty + 1, 2, 2, sMid);
      this.px(buf, armX, ty + 1, bodyHi);
    }

    const hy = 2 + stepBob;
    if (direction === 'down') {
      this.rect(buf, 5, hy + 2, 6, 4, sMid);
      this.rect(buf, 5, hy + 2, 4, 3, sHi);
      this.px(buf, 6, hy + 4, '#19386B'); this.px(buf, 9, hy + 4, '#19386B');
      this.rect(buf, 4, hy, 8, 3, hBase);
      this.rect(buf, 5, hy, 6, 1, hMid);
      this.px(buf, 6, hy + 1, hGold); this.px(buf, 8, hy + 1, hGold);
      this.px(buf, 4, hy + 3, hDark); this.px(buf, 11, hy + 3, hDark);
      if (isFemale && (hairStyle === 'long' || hairStyle === 'twintails')) {
        this.rect(buf, 4, hy + 4, 1, 3, hBase);
        this.rect(buf, 11, hy + 4, 1, 3, hDark);
      }
    } else if (direction === 'up') {
      this.rect(buf, 4, hy, 8, 6, hBase);
      this.rect(buf, 5, hy, 6, 2, hMid);
      this.rect(buf, 5, hy + 4, 6, 2, hDark);
      this.px(buf, 6, hy + 2, hGold); this.px(buf, 8, hy + 2, hGold); this.px(buf, 9, hy + 1, hGold);
      if (isFemale && hairStyle === 'ponytail') {
        this.rect(buf, 7, hy + 3, 2, 4, hDark);
        this.px(buf, 7, hy + 3, pal.accent);
      } else if (isFemale && hairStyle === 'twintails') {
        this.rect(buf, 3, hy + 3, 2, 4, hBase);
        this.rect(buf, 11, hy + 3, 2, 4, hDark);
      }
    } else {
      const isLeft = direction === 'left';
      this.rect(buf, 5, hy + 2, 6, 4, sMid);
      this.rect(buf, 5, hy + 2, 3, 3, sHi);
      this.px(buf, isLeft ? 6 : 9, hy + 4, '#19386B');
      this.rect(buf, 4, hy, 8, 3, hBase);
      this.rect(buf, isLeft ? 8 : 4, hy + 2, 4, 4, hBase);
      this.px(buf, 6, hy + 1, hGold); this.px(buf, 8, hy + 1, hGold);
      if (isFemale && (hairStyle === 'ponytail' || hairStyle === 'long')) {
        this.rect(buf, isLeft ? 11 : 3, hy + 3, 2, 4, hDark);
      }
    }

    if (eq.headgear && eq.headgear !== 'none') {
      if (eq.headgear === 'wizard_hat' || eq.headgear === 'witch_hat') {
        this.rect(buf, 3, hy + 1, 10, 1, pal.primary);
        this.rect(buf, 5, hy - 1, 6, 2, pal.primary);
        this.rect(buf, 6, hy - 2, 3, 1, pal.dark);
        this.rect(buf, 5, hy, 6, 1, gold);
      } else if (eq.headgear === 'crested_helm' || eq.headgear === 'winged_circlet') {
        this.rect(buf, 4, hy, 8, 3, steel);
        this.rect(buf, 5, hy, 3, 2, steelHi);
        this.rect(buf, 7, hy - 1, 2, 3, pal.primary);
      } else if (eq.headgear === 'forest_hood' || eq.headgear === 'shadow_hood' || eq.headgear === 'cowl_ribbon') {
        const hoodC = eq.headgear === 'forest_hood' ? '#2C7531' : '#211433';
        this.rect(buf, 4, hy, 8, 3, hoodC);
        if (direction === 'up') this.rect(buf, 4, hy, 8, 6, hoodC);
      } else if (eq.headgear === 'holy_miter' || eq.headgear === 'sacred_veil') {
        this.rect(buf, 5, hy - 1, 6, 3, '#FFFBF0');
        this.px(buf, 7, hy, gold); this.px(buf, 8, hy, gold);
      } else if (eq.headgear === 'brass_goggles' || eq.headgear === 'tricorne_goggles') {
        this.rect(buf, 4, hy + 1, 8, 1, gold);
        this.px(buf, 6, hy + 1, '#8CE8FF'); this.px(buf, 9, hy + 1, '#8CE8FF');
      }
    }

    if (eq.back_cloak && eq.back_cloak !== 'none') {
      const cloakC = eq.back_cloak === 'crimson_cape' ? '#D9381E' : (eq.back_cloak === 'quiver' ? '#8C5230' : pal.primary);
      if (direction === 'up') {
        if (eq.back_cloak === 'quiver') {
          this.rect(buf, 6, ty, 3, 4, '#8C5230');
          this.px(buf, 6, ty - 1, '#FFFBF0'); this.px(buf, 8, ty - 1, '#B8E85A');
        } else {
          this.rect(buf, 4, ty, 8, 5, cloakC);
          this.rect(buf, 4, ty + 4, 8, 1, gold);
        }
      } else if (direction === 'left' || direction === 'right') {
        const bx = direction === 'left' ? 10 : 4;
        this.rect(buf, bx, ty, 2, 4, cloakC);
      }
    }

    if (eq.main_hand && eq.main_hand !== 'none') {
      const wx = direction === 'left' ? 3 : (direction === 'right' ? 12 : (direction === 'down' ? 3 : 12));
      if (eq.main_hand === 'broadsword' || eq.main_hand === 'longsword') {
        this.rect(buf, wx, ty - 3, 1, 5, steelHi);
        this.px(buf, wx, ty + 2, gold);
      } else if (eq.main_hand === 'crystal_staff' || eq.main_hand === 'starlight_wand' || eq.main_hand === 'prayer_staff') {
        this.rect(buf, wx, ty - 2, 1, 6, '#8C5230');
        this.rect(buf, wx, ty - 3, 2, 2, pal.accent);
      } else if (eq.main_hand === 'longbow') {
        this.rect(buf, wx, ty - 2, 1, 6, '#8C5230');
        this.px(buf, wx + (direction === 'left' ? 1 : -1), ty, '#F7E9C6');
      } else if (eq.main_hand === 'shoulder_cannon' || eq.main_hand === 'rune_cannon') {
        this.rect(buf, wx - 1, ty - 1, 3, 2, '#475569');
        this.px(buf, wx, ty - 1, pal.accent);
      } else {
        this.rect(buf, wx, ty, 1, 3, steelHi);
      }
    }

    if (eq.off_hand && eq.off_hand !== 'none' && direction !== 'right') {
      const ox = direction === 'down' ? 11 : (direction === 'up' ? 3 : 5);
      if (eq.off_hand === 'kite_shield' || eq.off_hand === 'heater_shield') {
        this.rect(buf, ox, ty + 1, 2, 3, steel);
        this.px(buf, ox, ty + 2, pal.primary);
      } else if (eq.off_hand === 'spellbook' || eq.off_hand === 'glowing_tome' || eq.off_hand === 'sacred_scripture') {
        this.rect(buf, ox, ty + 1, 2, 2, pal.accent);
      }
    }

    this.applySelOut(buf, (neighborCol) => {
      if (neighborCol === sHi || neighborCol === sMid || neighborCol === boot) return '#4A141A';
      return pal.outline;
    });

    if (eq.class_aura && eq.class_aura !== 'none') {
      const ay = (frame % 2 === 0) ? 2 : 3;
      if (!buf[ay][1]) buf[ay][1] = pal.accent;
      if (!buf[ay + 3][14]) buf[ay + 3][14] = pal.highlight;
    }

    return buf;
  }

  bake16Canvas(config, direction = 'down', frame = 1, schema = DEFAULT_BASE_SCHEMA) {
    const buf = this.buildFrame(config, direction, frame, schema);
    const out = document.createElement('canvas');
    out.width = 16; out.height = 16;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (buf[y][x]) {
          octx.fillStyle = buf[y][x];
          octx.fillRect(x, y, 1, 1);
        }
      }
    }
    return out;
  }
}

const heroBackGen = new NDSBackSpriteGenerator();
const heroOw16Gen = new NDSOverworld16Generator();
const _heroOw16Cache = new Map();
const _heroBt64Cache = new Map();

function buildHeroPaperDollConfig(gender, classId, wep, arm) {
  const isFem = gender === 'female';
  const aStyle = (arm && arm.style) || 'leather';
  const wStyle = (wep && wep.style) || 'sword';
  const armRarIdx = Math.max(0, RARITIES.findIndex(r => r.name === (arm && arm.rarity) || r.id === (arm && arm.rarity)));
  const wepRarIdx = Math.max(0, RARITIES.findIndex(r => r.name === (wep && wep.rarity) || r.id === (wep && wep.rarity)));

  const elemMap = { fire: 'fire', water: 'water', grass: 'grass', light: 'light', dark: 'dark' };
  const element = (wep && elemMap[wep.element]) || (classId === 'warrior' ? 'fire' : classId === 'mage' ? 'water' : classId === 'cleric' ? 'light' : classId === 'rogue' ? 'dark' : 'classic');

  const hairStyle = isFem
    ? ((classId === 'rogue' || classId === 'gunner') ? 'twintails' : (classId === 'mage' || classId === 'cleric') ? 'long' : 'ponytail')
    : 'spiky';

  let body_armor = isFem ? 'flared_tunic' : 'classic_tunic';
  if (aStyle === 'plate') body_armor = isFem ? 'valkyrie_plate' : 'plate_cuirass';
  else if (aStyle === 'cloth') body_armor = isFem ? 'mage_dress' : 'arcane_robe';
  else if (aStyle === 'chain') body_armor = isFem ? 'agile_garb' : 'stealth_vest';
  else if (aStyle === 'steam') body_armor = isFem ? 'artillery_coat' : 'bombardier_coat';
  else if (aStyle === 'astral') body_armor = isFem ? 'cleric_robe' : 'holy_vestment';
  else if (aStyle === 'leather' && classId !== 'explorer') body_armor = 'leather_vest';

  const headgearMap = {
    explorer: isFem ? 'none' : 'forest_hood',
    warrior:  isFem ? 'winged_circlet' : 'crested_helm',
    mage:     isFem ? 'witch_hat' : 'wizard_hat',
    rogue:    isFem ? 'cowl_ribbon' : 'shadow_hood',
    cleric:   isFem ? 'sacred_veil' : 'holy_miter',
    gunner:   isFem ? 'tricorne_goggles' : 'brass_goggles'
  };
  const backMap = {
    explorer: isFem ? 'traveler_scarf' : 'quiver',
    warrior:  isFem ? 'knight_mantle' : 'crimson_cape',
    mage:     'none',
    rogue:    isFem ? 'knife_pouch' : 'shadow_scarf',
    cleric:   isFem ? 'shoulder_capelet' : 'holy_stole',
    gunner:   isFem ? 'cartridge_pack' : 'ammo_pack'
  };
  const mainHandMap = {
    sword:  wepRarIdx >= 2 ? 'broadsword' : 'longsword',
    staff:  classId === 'cleric' ? 'prayer_staff' : (isFem ? 'starlight_wand' : 'crystal_staff'),
    axe:    'broadsword',
    cannon: isFem ? 'rune_cannon' : 'shoulder_cannon',
    lance:  'longsword',
    dagger: isFem ? 'reverse_dagger_r' : 'curved_dagger'
  };
  const offHandMap = {
    explorer: 'kite_shield',
    warrior:  isFem ? 'heater_shield' : 'kite_shield',
    mage:     isFem ? 'glowing_tome' : 'spellbook',
    rogue:    isFem ? 'reverse_dagger_l' : 'curved_dagger_l',
    cleric:   isFem ? 'holy_censer' : 'sacred_scripture',
    gunner:   isFem ? 'energy_canister' : 'ammo_fuse'
  };
  const auraMap = {
    explorer: 'element_motes',
    warrior:  'ember_sparks',
    mage:     'mana_sparkles',
    rogue:    isFem ? 'neon_shadow' : 'dark_wisps',
    cleric:   isFem ? 'golden_stars' : 'holy_motes',
    gunner:   'ember_sparks'
  };

  return {
    gender: isFem ? 'female' : 'male',
    element,
    hairStyle,
    useSchemaPalette: false,
    equipped: {
      headgear:   headgearMap[classId] || 'none',
      body_armor,
      back_cloak: backMap[classId] || 'none',
      main_hand:  mainHandMap[wStyle] || 'longsword',
      off_hand:   offHandMap[classId] || 'none',
      class_aura: (armRarIdx >= 2 || wepRarIdx >= 2) ? (auraMap[classId] || 'element_motes') : 'none'
    }
  };
}

// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_OW_BASE_URI (31,786 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_BACK_MALE_URI (1,832 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_BACK_FEMALE_URI (1,938 chars)

// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_CLASS_OW_URIS (193,944 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_CLASS_BACK_MALE_URIS (161,371 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_CLASS_BACK_FEMALE_URIS (108,829 chars)

// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_WEAPON_URIS (19,768 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_ARMOR_URIS (32,612 chars)
const FRLG_ARMOR_META = {"Adventurer_Common_ScoutVest": {"slot": "armor", "femaleDy": 0}, "Adventurer_Rare_RangerMantle": {"slot": "armor", "femaleDy": 0}, "Adventurer_SSR_RelicHunterArmor": {"slot": "armor", "femaleDy": 0}, "Cleric_Common_NoviceRobe": {"slot": "armor", "femaleDy": 0}, "Cleric_Rare_HolyVestment": {"slot": "armor", "femaleDy": 0}, "Cleric_SSR_SeraphArchbishopRobe": {"slot": "armor", "femaleDy": 0}, "Gunner_Rare_BrassBandolierCoat": {"slot": "armor", "femaleDy": 0}, "Gunner_SSR_RoyalSteamArmor": {"slot": "armor", "femaleDy": 0}, "Mage_Common_ApprenticeRobe": {"slot": "armor", "femaleDy": 0}, "Mage_Rare_ArcanePurpleRobe": {"slot": "armor", "femaleDy": 0}, "Mage_SSR_AstralArchmageRobe": {"slot": "armor", "femaleDy": 0}, "Rogue_Common_ShadowGarb": {"slot": "armor", "femaleDy": 0}, "Rogue_Rare_ChainShinobi": {"slot": "armor", "femaleDy": 0}, "Rogue_SSR_OniCrimsonGarb": {"slot": "armor", "femaleDy": 0}, "Universal_Rare_GaleCloak": {"slot": "cloak", "femaleDy": 1}, "Universal_SSR_MorningstarMantle": {"slot": "cloak", "femaleDy": 1}, "Warrior_Common_IronChainmail": {"slot": "armor", "femaleDy": 0}, "Warrior_Rare_SteelKnightPlate": {"slot": "armor", "femaleDy": 0}, "Warrior_SSR_DragonlordArmor": {"slot": "armor", "femaleDy": 0}, "Cal_Armor_GodslayerPlate": {"slot": "armor", "femaleDy": 0}, "Cal_Armor_ElderWardRobe": {"slot": "armor", "femaleDy": 0}};
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_HEAD_MASK_URIS (2,163 chars)
// [圖檔資源已抽離至 01_pixel_assets_data.js] FRLG_HAND_MASK_URIS (751 chars)
const _frlgImgs = { ow: null, bm: null, bf: null, owByClass: {}, bmByClass: {}, bfByClass: {}, weapons: {}, armors: {}, headMasks: {}, handMasks: {} };
(function initFrlgClassSprites() {
  if (typeof Image === 'undefined') return;
  const loadImg = (uri) => {
    const img = new Image();
    img.onload = () => { if (typeof updateHud === 'function') try { updateHud(); } catch (e) {} };
    img.src = uri;
    return img;
  };
  _frlgImgs.ow = loadImg(FRLG_OW_BASE_URI);
  _frlgImgs.bm = loadImg(FRLG_BACK_MALE_URI);
  _frlgImgs.bf = loadImg(FRLG_BACK_FEMALE_URI);
  Object.entries(FRLG_CLASS_OW_URIS).forEach(([k, u]) => { _frlgImgs.owByClass[k] = loadImg(u); });
  Object.entries(FRLG_CLASS_BACK_MALE_URIS).forEach(([k, u]) => { _frlgImgs.bmByClass[k] = loadImg(u); });
  Object.entries(FRLG_CLASS_BACK_FEMALE_URIS).forEach(([k, u]) => { _frlgImgs.bfByClass[k] = loadImg(u); });
  Object.entries(FRLG_WEAPON_URIS).forEach(([k, u]) => { _frlgImgs.weapons[k] = loadImg(u); });
  Object.entries(FRLG_ARMOR_URIS).forEach(([k, u]) => { _frlgImgs.armors[k] = loadImg(u); });
  Object.entries(FRLG_HEAD_MASK_URIS).forEach(([k, u]) => { _frlgImgs.headMasks[k] = loadImg(u); });
  Object.entries(FRLG_HAND_MASK_URIS).forEach(([k, u]) => { _frlgImgs.handMasks[k] = loadImg(u); });
})();

// FRLG Class-Matched Overworld Renderer (equipment overlays temporarily removed)
// 高解析度 FRLG 主角 4 方向精靈表（1024×256，與隨從相同解析度：down / up / left / right）
const _heroHdOwImgs = {
  male: new Image(),
  female: new Image()
};
_heroHdOwImgs.male.src = './assets/frlg_hero/hero_male_overworld_4dir.png';
_heroHdOwImgs.female.src = './assets/frlg_hero/hero_female_overworld_4dir.png';

function drawHeroSprite(c, x, y, scale, gender, classId, frame = 0, weaponOverride = null, armorOverride = null, dir = 'down', bustOnly = false) {
  x = Math.round(x); y = Math.round(y);
  const wf = ((frame % 4) + 4) % 4;
  const intMul = Math.max(1, Math.round(scale));
  const drawW = 30 * intMul;
  const drawH = 40 * intMul;
  const isPreviewAtOrigin = (!bustOnly && x === 0 && y === 0);
  const dx = x + (bustOnly ? 0 : intMul);
  const dy = bustOnly ? y : (isPreviewAtOrigin ? y + 4 * intMul : y - 6 * intMul);
  const bobY = (!bustOnly && wf % 2 === 1) ? -intMul : 0;

  if (!bustOnly) {
    const footY = dy + drawH - 2 * intMul;
    c.fillStyle = 'rgba(0,0,0,0.34)';
    c.beginPath();
    c.ellipse(Math.round(dx + drawW * 0.5), Math.round(footY), Math.round(drawW * 0.34), Math.max(2, Math.round(drawH * 0.08)), 0, 0, Math.PI * 2);
    c.fill();
  }

  const col = dir === 'up' ? 1 : dir === 'left' ? 2 : dir === 'right' ? 3 : 0;
  const hdImg = (gender === 'female') ? _heroHdOwImgs.female : _heroHdOwImgs.male;
  if (hdImg && hdImg.complete && hdImg.naturalWidth >= 1024) {
    const cellW = hdImg.naturalWidth / 4;
    const cellH = hdImg.naturalHeight;
    const sx = col * cellW;
    const prevSmooth = c.imageSmoothingEnabled;
    // 與柴犬／魔像隨從一致：關閉平滑模糊，保留銳利硬邊像素！
    c.imageSmoothingEnabled = false;
    if (bustOnly) {
      // 頭像模式：裁切臉部上半部並置中放大，讓眼睛清晰對稱
      c.drawImage(hdImg, sx + cellW * 0.14, cellH * 0.06, cellW * 0.72, cellH * 0.62, x, y, 32 * intMul, 32 * intMul);
    } else {
      // 視覺高度與城鎮 NPC（36～40px）精準對齊（約 36px 實高）
      const targetH = Math.round(drawH * 1.02);
      const targetW = targetH;
      const hx = Math.round(dx + (drawW - targetW) / 2);
      const hy = Math.round(dy + drawH - targetH + bobY + intMul);
      c.drawImage(hdImg, sx, 0, cellW, cellH, hx, hy, targetW, targetH);
    }
    c.imageSmoothingEnabled = prevSmooth;
    return;
  }

  const cid = classId || (typeof G !== 'undefined' && G ? G.classId : 'explorer');
  const img = _frlgImgs.owByClass[cid] || _frlgImgs.ow;
  if (!img || !img.complete || !img.naturalWidth) return;

  const row = (gender === 'female') ? 1 : 0;
  const sx = col * 30;
  const sy = row * 40;

  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  if (bustOnly) {
    c.drawImage(img, sx + 2, sy + 1, 26, 26, x, y, 32 * intMul, 32 * intMul);
  } else {
    c.drawImage(img, sx, sy, 30, 40, dx, dy + bobY, drawW, drawH);
  }
  c.imageSmoothingEnabled = prevSmooth;
}


// FRLG Class-Matched Battle-Back Renderer (equipment overlays temporarily removed)
function pickFrlgWeaponKey(wep) {
  if (!wep || wep.unequipped || wep.style === 'none') return null;
  if (wep.spriteKey && typeof FRLG_WEAPON_URIS !== 'undefined' && FRLG_WEAPON_URIS[wep.spriteKey]) {
    return wep.spriteKey;
  }
  const st = wep.style || 'sword';
  const rar = wep.rarity || '普通';
  const el = wep.element || '';
  const nm = wep.name || '';
  if (/弑神裁決/.test(nm)) return 'Cal_Sword_Godslayer';
  if (/深淵噬魂/.test(nm)) return 'Cal_Daggers_AbyssFang';
  if (/古神破印/.test(nm)) return 'Cal_Staff_ElderSeal';
  if (/虛空終焉/.test(nm)) return 'Cal_Gun_VoidTerminus';
  if (st === 'staff') {
    if (rar === '傳說' || /星界|銀河/.test(nm)) return 'SSR_01_Staff_AstralGalaxy';
    if (rar === '史詩' || el === 'fire' || /紅寶石|天界/.test(nm)) return 'W02_Staff_CelestialRuby';
    if (rar === '稀有' || el === 'water' || /潮汐|珍珠/.test(nm)) return 'Rare_01_Staff_TidePearl';
    return 'Common_01_Staff_ForestWood';
  }
  if (st === 'cannon') {
    if (rar === '傳說' || el === 'dark' || /虛空|龍焰|量子/.test(nm)) return 'SSR_03_Gun_VoidDragon';
    if (rar === '稀有' || rar === '史詩' || (wep.reqLv || wep.level || 1) >= 20 || /左輪|秘銀|電漿/.test(nm)) {
      return 'W06_Gun_MithrilRevolver';
    }
    return 'W05_Gun_BrassFlintlock';
  }
  if (st === 'dagger') {
    if (rar === '傳說' || /熾天使|聖光/.test(nm)) return 'SSR_04_Daggers_SeraphRune_PixelFix';
    if (rar === '史詩' || /翡翠/.test(nm)) return 'W08_Daggers_EmeraldFang';
    if (rar === '稀有' && (el === 'grass' || /劇毒|毒牙/.test(nm))) return 'Rare_04_Daggers_VenomFang';
    if (rar === '精良' || rar === '稀有' || el === 'dark') return 'W07_Daggers_ShadowSteel';
    return 'Common_04_Daggers_IronTwin';
  }
  if (rar === '傳說') {
    if (/日輪|炎刀/.test(nm)) return 'SSR_05_Katana_SolarFlame';
    if (/紅蓮|太刀/.test(nm)) return 'W10_Katana_CrimsonGuren';
    return 'SSR_02_Sword_MagmaDragon';
  }
  if (rar === '史詩') {
    if (el === 'light' || /白銀|打刀|太刀/.test(nm)) return 'W09_Katana_SilverUchigatana';
    return 'W10_Katana_CrimsonGuren';
  }
  if (rar === '稀有') {
    if (el === 'light' || /雷紫|太刀/.test(nm)) return 'Rare_05_Katana_ThunderViolet';
    return 'Rare_02_Sword_FrostRune';
  }
  if (rar === '精良') {
    if (el === 'fire' || /武士刀|精鋼/.test(nm)) return 'Common_05_Katana_SteelBlade';
    return 'W04_Sword_MithrilRune';
  }
  return 'Common_02_Sword_IronBroad';
}

// === FRLG 64x64 PAPERDOLL AUDIT & SAFE COMPOSITOR START ===
const CANVAS_SIZE = 64;

const CLASS_ANCHOR_PROFILES = {
  adventurer: { label: '冒險者', fistBox: { x1: 37, y1: 48, x2: 44, y2: 55 }, grip: { x: 40, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'bare' },
  explorer:   { label: '探險家', fistBox: { x1: 37, y1: 48, x2: 44, y2: 55 }, grip: { x: 40, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'bare' },
  mage:       { label: '法師',   fistBox: { x1: 37, y1: 48, x2: 44, y2: 55 }, grip: { x: 40, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'bare' },
  warrior:    { label: '戰士',   fistBox: { x1: 37, y1: 48, x2: 45, y2: 55 }, grip: { x: 41, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'gauntlet' },
  rogue:      { label: '盜賊',   fistBox: { x1: 37, y1: 48, x2: 44, y2: 55 }, grip: { x: 40, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'bare' },
  cleric:     { label: '牧師',   fistBox: { x1: 37, y1: 48, x2: 44, y2: 55 }, grip: { x: 40, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'bare' },
  gunner:     { label: '砲師',   fistBox: { x1: 37, y1: 48, x2: 45, y2: 55 }, grip: { x: 41, y: 51 }, offHand: { x: 5, y: 48 }, handType: 'glove' },
};

const TORSO_EXCLUSION_ZONE = { x1: 10, y1: 36, x2: 33, y2: 63 };
const WRIST_EXCLUSION_ZONE = { x1: 31, y1: 52, x2: 36, y2: 57 };

function normalizeTo64(imgSource, alphaThreshold = 140, shiftY = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  if (shiftY > 0) {
    ctx.drawImage(imgSource, 0, 0, CANVAS_SIZE, CANVAS_SIZE - shiftY, 0, shiftY, CANVAS_SIZE, CANVAS_SIZE - shiftY);
  } else {
    ctx.drawImage(imgSource, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }

  const rawData = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  let semiTransparentCount = 0;
  let totalVisible = 0;

  for (let i = 0; i < rawData.data.length; i += 4) {
    const a = rawData.data[i + 3];
    if (a > 0 && a < 255) semiTransparentCount++;
    if (a >= alphaThreshold) {
      rawData.data[i + 3] = 255;
      totalVisible++;
    } else {
      rawData.data[i] = 0;
      rawData.data[i + 1] = 0;
      rawData.data[i + 2] = 0;
      rawData.data[i + 3] = 0;
    }
  }

  ctx.putImageData(rawData, 0, 0);
  return { canvas, imageData: rawData, semiTransparentCount, totalVisible };
}

function isOpaque64(imageData, x, y) {
  if (x < 0 || x >= CANVAS_SIZE || y < 0 || y >= CANVAS_SIZE) return false;
  return imageData.data[(y * CANVAS_SIZE + x) * 4 + 3] >= 128;
}

function detectActualFistBox(charData, fallbackBox) {
  let minX = 64, minY = 64, maxX = -1, maxY = -1, count = 0;
  const sx1 = Math.max(35, fallbackBox.x1 - 2);
  const sx2 = Math.min(63, fallbackBox.x2 + 3);
  const sy1 = Math.max(44, fallbackBox.y1 - 2);
  const sy2 = Math.min(63, fallbackBox.y2 + 2);

  for (let y = sy1; y <= sy2; y++) {
    for (let x = sx1; x <= sx2; x++) {
      if (isOpaque64(charData, x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }
  }

  if (count < 12) return { ...fallbackBox, detected: false };
  return {
    x1: minX,
    y1: minY,
    x2: maxX,
    y2: maxY,
    centerX: Math.round((minX + maxX) / 2),
    centerY: Math.round((minY + maxY) / 2),
    detected: true,
  };
}

function auditWeaponFit(charImg, weaponImg, classKey = 'adventurer', options = {}) {
  const { isDualWield = false, maxDriftPx = 2 } = options;
  const profile = CLASS_ANCHOR_PROFILES[classKey] || CLASS_ANCHOR_PROFILES.adventurer;

  const charNorm = normalizeTo64(charImg);
  const weapNorm = normalizeTo64(weaponImg);
  const fist = detectActualFistBox(charNorm.imageData, profile.fistBox);
  const targetGrip = { x: fist.centerX ?? profile.grip.x, y: fist.centerY ?? profile.grip.y };

  const issues = [];
  let suggestedRightOffset = { dx: 0, dy: 0 };
  let suggestedLeftShiftX = 0;

  const semiRatio = weapNorm.totalVisible > 0
    ? weapNorm.semiTransparentCount / weapNorm.totalVisible
    : 0;
  if (semiRatio > 0.15) {
    issues.push({
      code: 'SEMI_TRANSPARENT_HALO',
      severity: 'WARN',
      message: `偵測到 ${weapNorm.semiTransparentCount} 格半透明像素（佔比 ${(semiRatio * 100).toFixed(1)}%），渲染前須套用 Alpha 硬二值化以避免發光灰邊破圖。`,
    });
  }

  let rightPixels = 0;
  let gripZoneSumX = 0, gripZoneSumY = 0, gripZoneCount = 0;
  let overlapFistCount = 0;
  let emergesAboveFist = 0;
  let wristIntrusionCount = 0;

  for (let y = 0; y < CANVAS_SIZE; y++) {
    for (let x = 32; x < CANVAS_SIZE; x++) {
      if (!isOpaque64(weapNorm.imageData, x, y)) continue;
      rightPixels++;

      if (y >= fist.y1 - 2 && y <= fist.y2 + 2) {
        gripZoneSumX += x;
        gripZoneSumY += y;
        gripZoneCount++;
      }

      if (x >= fist.x1 && x <= fist.x2 && y >= fist.y1 && y <= fist.y2 && isOpaque64(charNorm.imageData, x, y)) {
        overlapFistCount++;
      }

      if (y < fist.y1 && x >= fist.x1 - 4) {
        emergesAboveFist++;
      }

      if (
        x >= WRIST_EXCLUSION_ZONE.x1 && x <= WRIST_EXCLUSION_ZONE.x2 &&
        y >= WRIST_EXCLUSION_ZONE.y1 && y <= WRIST_EXCLUSION_ZONE.y2 &&
        isOpaque64(charNorm.imageData, x, y)
      ) {
        wristIntrusionCount++;
      }
    }
  }

  if (rightPixels === 0) {
    issues.push({ code: 'EMPTY_RIGHT_WEAPON', severity: 'ERROR', message: '右半畫布未偵測到主武器像素。' });
  } else if (gripZoneCount === 0) {
    issues.push({ code: 'FLOATING_WEAPON', severity: 'ERROR', message: '主武器高度完全未進入拳頭握持帶，會嚴重浮空脫手。' });
  } else {
    const actualGripX = Math.round(gripZoneSumX / gripZoneCount);
    const actualGripY = Math.round(gripZoneSumY / gripZoneCount);
    const dx = targetGrip.x - actualGripX;
    const dy = targetGrip.y - actualGripY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxDriftPx) {
      suggestedRightOffset = { dx, dy };
      issues.push({
        code: 'GRIP_OFFSET_DRIFT',
        severity: 'WARN',
        message: `主武器握柄中心 (${actualGripX}, ${actualGripY}) 偏離角色拳頭定錨點 (${targetGrip.x}, ${targetGrip.y}) 約 ${dist.toFixed(1)} px，建議平移 (dx=${dx}, dy=${dy})。`,
      });
    }

    if (overlapFistCount === 0) {
      issues.push({
        code: 'DISCONNECTED_GRIP',
        severity: 'ERROR',
        message: '主武器與角色拳頭無接觸像素（浮空破圖），需套用 suggestedRightOffset 吸附。',
      });
    }

    if (emergesAboveFist < 4) {
      issues.push({
        code: 'NO_TOP_EMERGENCE',
        severity: 'WARN',
        message: '拳頭上方幾乎無武器伸出像素，請確認武器朝向是否異常或倒插。',
      });
    }

    if (wristIntrusionCount > 4) {
      issues.push({
        code: 'WRIST_PIERCE_RISK',
        severity: 'WARN',
        message: `武器像素侵入角色手腕區（${wristIntrusionCount} px），建議向右微調 1~2 px 並強制啟用手背遮罩層。`,
      });
    }
  }

  const requiresHandMask = overlapFistCount > 0;

  let leftPixels = 0;
  let leftSumX = 0, leftTorsoClipCount = 0;

  for (let y = 0; y < CANVAS_SIZE; y++) {
    for (let x = 0; x < 32; x++) {
      if (!isOpaque64(weapNorm.imageData, x, y)) continue;
      leftPixels++;
      leftSumX += x;

      if (
        x >= TORSO_EXCLUSION_ZONE.x1 && x <= TORSO_EXCLUSION_ZONE.x2 &&
        y >= TORSO_EXCLUSION_ZONE.y1 && y <= TORSO_EXCLUSION_ZONE.y2 &&
        isOpaque64(charNorm.imageData, x, y)
      ) {
        leftTorsoClipCount++;
      }
    }
  }

  if ((isDualWield || leftPixels > 10) && leftTorsoClipCount > 3) {
    const leftCenterX = Math.round(leftSumX / Math.max(1, leftPixels));
    suggestedLeftShiftX = profile.offHand.x - leftCenterX;
    issues.push({
      code: 'OFFHAND_TORSO_CLIPPING',
      severity: 'ERROR',
      message: `副手武器與角色軀幹／左肩重疊 ${leftTorsoClipCount} px（穿模破圖），建議左半畫布平移 shiftX=${suggestedLeftShiftX} px，並繪製於角色後方。`,
    });
  }

  const passed = !issues.some((item) => item.severity === 'ERROR');
  return {
    passed,
    classKey,
    detectedFistBox: fist,
    targetGrip,
    requiresHandMask,
    suggestedRightOffset,
    suggestedLeftShiftX,
    issues,
  };
}

function mergeCanvases64(baseCanvas, topCanvas) {
  const c = document.createElement('canvas');
  c.width = CANVAS_SIZE;
  c.height = CANVAS_SIZE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseCanvas, 0, 0);
  ctx.drawImage(topCanvas, 0, 0);
  return c;
}

function renderSafePaperDoll(targetCtx, {
  charImg,
  armorImg = null,
  armorSlot = 'armor',
  armorRuntimeDy = 0,
  headMaskImg = null,
  handMaskImg = null,
  weaponImg = null,
  classKey = 'adventurer',
  autoFix = true,
  scale = 4,
}) {
  const charNorm = normalizeTo64(charImg);
  const armorNorm = armorImg ? normalizeTo64(armorImg, 140, armorRuntimeDy) : null;
  const headNorm = headMaskImg ? normalizeTo64(headMaskImg) : null;
  const handNorm = handMaskImg ? normalizeTo64(handMaskImg) : null;
  const weapNorm = weaponImg ? normalizeTo64(weaponImg) : null;

  const profile = CLASS_ANCHOR_PROFILES[classKey] || CLASS_ANCHOR_PROFILES.adventurer;
  const fist = detectActualFistBox(charNorm.imageData, profile.fistBox);

  let rightOffset = { dx: 0, dy: 0 };
  let leftShiftX = 0;

  if (weapNorm && autoFix) {
    const report = auditWeaponFit(charNorm.canvas, weapNorm.canvas, classKey);
    rightOffset = report.suggestedRightOffset;
    leftShiftX = report.suggestedLeftShiftX;
  }

  // Schema v2.0 7-Layer Render Order:
  // 1_offhand_weapon_x_lt_32 -> 2_character_base -> 3_armor_calibrated -> 4_cloak_calibrated
  // -> 5_head_hair_occlusion_mask -> 6_mainhand_weapon_x_ge_32 -> 7_hand_occlusion_mask
  const buf = document.createElement('canvas');
  buf.width = CANVAS_SIZE;
  buf.height = CANVAS_SIZE;
  const bctx = buf.getContext('2d');
  bctx.imageSmoothingEnabled = false;

  // Layer 1: Off-hand weapon (x: 0..31) behind character
  if (weapNorm) {
    bctx.drawImage(weapNorm.canvas, 0, 0, 32, CANVAS_SIZE, leftShiftX, 0, 32, CANVAS_SIZE);
  }

  // Layer 2: Character base
  bctx.drawImage(charNorm.canvas, 0, 0);

  // Layer 3 & 4: Calibrated Armor / Cloak
  if (armorNorm) {
    bctx.drawImage(armorNorm.canvas, 0, 0);
  }

  // Layer 5: Head & Hair Occlusion Mask (prevents armor/cloak/collar from covering head/hair)
  if (headNorm) {
    bctx.drawImage(headNorm.canvas, 0, 0);
  }

  // Layer 6: Main-hand weapon (x: 32..63)
  if (weapNorm) {
    bctx.drawImage(
      weapNorm.canvas,
      32, 0, 32, CANVAS_SIZE,
      32 + rightOffset.dx, rightOffset.dy, 32, CANVAS_SIZE
    );
  }

  // Layer 7: Hand Occlusion Mask (fistBox over weapon handle)
  if (handNorm) {
    bctx.drawImage(handNorm.canvas, 0, 0);
  } else {
    const handSource = armorNorm ? mergeCanvases64(charNorm.canvas, armorNorm.canvas) : charNorm.canvas;
    const fw = fist.x2 - fist.x1 + 1;
    const fh = fist.y2 - fist.y1 + 1;
    bctx.drawImage(handSource, fist.x1, fist.y1, fw, fh, fist.x1, fist.y1, fw, fh);
  }

  if (targetCtx) {
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.clearRect(0, 0, CANVAS_SIZE * scale, CANVAS_SIZE * scale);
    targetCtx.drawImage(buf, 0, 0, CANVAS_SIZE * scale, CANVAS_SIZE * scale);
  }

  return buf;
}

function runBatchAssetQA(characterList, weaponList) {
  const results = [];
  for (const ch of characterList) {
    for (const wp of weaponList) {
      const report = auditWeaponFit(ch.img, wp.img, ch.classKey, {
        isDualWield: wp.category === 'daggers',
      });
      if (!report.passed || report.issues.length > 0) {
        results.push({ character: ch.name, weapon: wp.name, ...report });
      }
    }
  }
  if (typeof console !== 'undefined' && console.table) {
    console.table(
      results.map((r) => ({
        角色: r.character,
        武器: r.weapon,
        通過: r.passed ? 'OK' : 'FAIL',
        建議主手位移: `${r.suggestedRightOffset.dx}, ${r.suggestedRightOffset.dy}`,
        建議副手平移X: r.suggestedLeftShiftX,
        問題摘要: r.issues.map((i) => i.code).join(', '),
      }))
    );
  }
  return results;
}

const _paperDollCache = new Map();
if (typeof window !== 'undefined') {
  window.auditWeaponFit = auditWeaponFit;
  window.renderSafePaperDoll = renderSafePaperDoll;
  window.runBatchAssetQA = runBatchAssetQA;
}
// === FRLG 64x64 PAPERDOLL AUDIT & SAFE COMPOSITOR END ===

function pickFrlgArmorKey(arm, classId = 'explorer') {
  if (arm && arm.spriteKey && FRLG_ARMOR_URIS[arm.spriteKey]) return arm.spriteKey;
  if (arm) {
    const nm = arm.name || '';
    if (nm.includes('斥候')) return 'Adventurer_Common_ScoutVest';
    if (nm.includes('神官')) return 'Cleric_Common_NoviceRobe';
    if (nm.includes('魔導') && !nm.includes('星界')) return 'Mage_Common_ApprenticeRobe';
    if (nm.includes('夜行')) return 'Rogue_Common_ShadowGarb';
    if (nm.includes('鎖子甲')) return 'Warrior_Common_IronChainmail';
    if (nm.includes('疾風')) return 'Universal_Rare_GaleCloak';
    if (nm.includes('遊俠')) return 'Adventurer_Rare_RangerMantle';
    if (nm.includes('紫晶')) return 'Mage_Rare_ArcanePurpleRobe';
    if (nm.includes('祝禱')) return 'Cleric_Rare_HolyVestment';
    if (nm.includes('鎖甲忍')) return 'Rogue_Rare_ChainShinobi';
    if (nm.includes('彈袋')) return 'Gunner_Rare_BrassBandolierCoat';
    if (nm.includes('騎士板甲')) return 'Warrior_Rare_SteelKnightPlate';
    if (nm.includes('晨星')) return 'Universal_SSR_MorningstarMantle';
    if (nm.includes('星界大魔導')) return 'Mage_SSR_AstralArchmageRobe';
    if (nm.includes('鬼神')) return 'Rogue_SSR_OniCrimsonGarb';
    if (nm.includes('皇家蒸氣')) return 'Gunner_SSR_RoyalSteamArmor';
    if (nm.includes('遺跡獵人')) return 'Adventurer_SSR_RelicHunterArmor';
    if (nm.includes('熾天使')) return 'Cleric_SSR_SeraphArchbishopRobe';
    if (nm.includes('龍王')) return 'Warrior_SSR_DragonlordArmor';
    if (nm.includes('暗夜弑神') || nm.includes('弑神戰甲')) return 'Cal_Armor_GodslayerPlate';
    if (nm.includes('破印清明') || nm.includes('清明星袍')) return 'Cal_Armor_ElderWardRobe';
    const rar = arm.rarity || '普通';
    const tier = (rar === '傳說' || rar === '史詩') ? 'SSR' : (rar === '稀有' ? 'Rare' : 'Common');
    const st = arm.style || 'leather';
    const byStyle = {
      leather: { Common:'Adventurer_Common_ScoutVest', Rare:'Adventurer_Rare_RangerMantle', SSR:'Rogue_SSR_OniCrimsonGarb' },
      chain:   { Common:'Warrior_Common_IronChainmail', Rare:'Rogue_Rare_ChainShinobi', SSR:'Warrior_SSR_DragonlordArmor' },
      cloth:   { Common:'Mage_Common_ApprenticeRobe', Rare:'Mage_Rare_ArcanePurpleRobe', SSR:'Mage_SSR_AstralArchmageRobe' },
      plate:   { Common:'Warrior_Common_IronChainmail', Rare:'Warrior_Rare_SteelKnightPlate', SSR:'Warrior_SSR_DragonlordArmor' },
      steam:   { Common:'Adventurer_Common_ScoutVest', Rare:'Gunner_Rare_BrassBandolierCoat', SSR:'Gunner_SSR_RoyalSteamArmor' },
      astral:  { Common:'Cleric_Common_NoviceRobe', Rare:'Universal_Rare_GaleCloak', SSR:'Universal_SSR_MorningstarMantle' },
    };
    if (byStyle[st] && byStyle[st][tier]) return byStyle[st][tier];
  }
  const classDefault = {
    warrior: 'Warrior_Common_IronChainmail',
    mage: 'Mage_Common_ApprenticeRobe',
    cleric: 'Cleric_Common_NoviceRobe',
    rogue: 'Rogue_Common_ShadowGarb',
    gunner: 'Gunner_Rare_BrassBandolierCoat',
    explorer: 'Adventurer_Common_ScoutVest',
  };
  return classDefault[classId] || 'Adventurer_Common_ScoutVest';
}

function drawHeroBattleBackSprite(c, x, y, scale = 2, gender = 'male', classId = 'explorer', frame = 0, weaponOverride = null, armorOverride = null) {
  x = Math.round(x); y = Math.round(y);
  const gKey = (gender === 'female') ? 'female' : 'male';
  const cid = classId || (typeof G !== 'undefined' && G ? G.classId : 'explorer');
  const baseImg = (gKey === 'female') ? _frlgImgs.bf : _frlgImgs.bm;
  if (!baseImg || !baseImg.complete || !baseImg.naturalWidth) return;

  const activeArm = armorOverride || (typeof getArmor === 'function' && typeof G !== 'undefined' && G ? getArmor() : null);
  const armKey = pickFrlgArmorKey(activeArm, cid);
  const armImgRaw = armKey ? _frlgImgs.armors[armKey] : null;
  const armImg = (armImgRaw && armImgRaw.complete && armImgRaw.naturalWidth) ? armImgRaw : null;
  const armMeta = (armKey && FRLG_ARMOR_META[armKey]) ? FRLG_ARMOR_META[armKey] : { slot: 'armor', femaleDy: 0 };
  const armorRuntimeDy = (gKey === 'female') ? (armMeta.femaleDy || 0) : 0;

  const headRaw = _frlgImgs.headMasks[gKey];
  const headMaskImg = (headRaw && headRaw.complete && headRaw.naturalWidth) ? headRaw : null;
  const handRaw = _frlgImgs.handMasks[gKey];
  const handMaskImg = (handRaw && handRaw.complete && handRaw.naturalWidth) ? handRaw : null;

  const activeWep = weaponOverride || (typeof getWeapon === 'function' && typeof G !== 'undefined' && G ? getWeapon() : null);
  const wepKey = pickFrlgWeaponKey(activeWep);
  const wepImgRaw = wepKey ? _frlgImgs.weapons[wepKey] : null;
  const wepImg = (wepImgRaw && wepImgRaw.complete && wepImgRaw.naturalWidth) ? wepImgRaw : null;

  const cacheKey = `${gKey}|${cid}|${armImg ? armKey : 'none'}|${wepImg ? wepKey : 'none'}`;
  let dollBuf = _paperDollCache.get(cacheKey);
  if (!dollBuf) {
    dollBuf = renderSafePaperDoll(null, {
      charImg: baseImg,
      armorImg: armImg,
      armorSlot: armMeta.slot,
      armorRuntimeDy,
      headMaskImg,
      handMaskImg,
      weaponImg: wepImg,
      classKey: cid === 'explorer' ? 'adventurer' : cid,
      autoFix: true,
    });
    _paperDollCache.set(cacheKey, dollBuf);
  }

  const drawSize = Math.round(70 * scale);
  const bobY = frame > 0 ? -4 : Math.round(Math.sin(animTick * 0.08) * 1.5);
  const dx = x - Math.round(4 * scale);
  const dy = y - Math.round(6 * scale) + bobY;
  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(dollBuf, 0, 0, CANVAS_SIZE, CANVAS_SIZE, dx, dy, drawSize, drawSize);
  c.imageSmoothingEnabled = prevSmooth;
}

// =========================================================================
// 64x64 GBA 3/4 FRONT 45° ENEMIES (<=16 Colors, 3-Tone + Sel-out!)
// =========================================================================
// === 64x64 NDS/DP Pixel-Art Dungeon Enemies (5 Archetypes x 8 Dungeons) ===
function getNdsEnemy64(kind = 'slime', tint = '#58b860', palObj = null, dgId = 1) {
  const pal = palObj || { p1: tint || '#58b860', p2: '#9ce888', p3: '#2a6b34', acc: '#ffe066' };
  const key = `nds_enemy_${kind}_${dgId||1}_${pal.p1}_${pal.acc}`;
  return getCachedGba64(key, ({ p, oval, poly, celPoly, teeth, horn }) => {
    const celOval = (cx, cy, rx, ry, b, sh, hi) => {
      if (sh) oval(cx, cy, rx, ry, sh);
      oval(cx - rx * 0.12, cy - ry * 0.12, rx * 0.88, ry * 0.88, b);
      if (hi) oval(cx - rx * 0.28, cy - ry * 0.28, Math.max(1.2, rx * 0.42), Math.max(1.2, ry * 0.36), hi);
    };
    const eye = (x, y, irisCol = '#181426') => {
      p(x, y, 4, 4, '#f5f0e6');
      p(x + 1, y + 1, 2, 3, irisCol);
      p(x, y, 1, 1, '#f5f0e6');
    };
    const m = pal.p1, hi = pal.p2, sh = pal.p3, acc = pal.acc;

    if (kind === 'slime') {
      // Bouncy 3/4 DP Slime with biome crest
      celOval(32, 42, 20, 14, m, sh, hi);
      celOval(24, 34, 6, 4, hi, null, '#f5f0e6');
      // Biome top crest
      if (dgId === 1 || dgId === 2) {
        celPoly([[30,28],[34,18],[42,22],[34,29]], acc, sh, hi);
      } else if (dgId === 3) {
        celPoly([[30,28],[32,16],[38,24]], acc, sh, hi);
      } else if (dgId === 5) {
        celOval(32, 24, 5, 5, acc, '#5c4228', '#fff0a6');
      } else {
        celPoly([[28,28],[32,16],[36,28]], acc, sh, hi);
      }
      eye(22, 39, '#181426');
      eye(36, 39, '#181426');
      p(29, 46, 6, 2, sh);
    } else if (kind === 'goblin') {
      // 3/4 Goblin Grunt with pointed ears, loincloth & club
      // Back arm + wooden club
      celPoly([[44,34],[54,20],[58,23],[47,38]], '#8c5a32', '#4f2e16', '#bf844e');
      // Legs
      celPoly([[22,45],[28,45],[27,57],[21,57]], m, sh, null);
      celPoly([[35,45],[41,45],[42,57],[36,57]], m, sh, null);
      // Torso & tunic
      celOval(31, 39, 10, 10, m, sh, hi);
      celPoly([[22,38],[40,38],[42,49],[20,49]], acc, '#4f2e16', null);
      // Left arm
      celPoly([[16,35],[23,34],[22,44],[15,43]], m, sh, hi);
      // Pointed ears
      celPoly([[10,20],[21,21],[20,27]], m, sh, hi);
      celPoly([[52,19],[41,21],[42,27]], m, sh, hi);
      // Head
      celOval(31, 24, 11, 10, m, sh, hi);
      eye(24, 22, '#28161c');
      eye(34, 22, '#28161c');
      p(26, 29, 10, 3, '#3b1c22');
      p(27, 29, 2, 2, '#f5f0e6'); p(33, 29, 2, 2, '#f5f0e6');
    } else if (kind === 'goblin_leader') {
      // Larger Goblin Commander with horned helmet/crown, pauldrons, cape & battleaxe
      // Cape behind
      celPoly([[14,28],[48,28],[52,54],[10,54]], '#6e1b2c', '#3d0c18', '#a82c44');
      // Heavy Battleaxe on right
      p(50, 14, 3, 40, '#5c3a24');
      celPoly([[44,12],[58,10],[60,24],[45,22]], '#aeb9c9', '#526278', '#edf4fc');
      // Legs & boots
      celPoly([[20,46],[28,46],[27,58],[19,58]], '#4d3a2c', '#2b1e16', null);
      celPoly([[35,46],[43,46],[44,58],[36,58]], '#4d3a2c', '#2b1e16', null);
      // Broad armored torso & shoulder pauldrons
      celOval(31, 38, 13, 11, m, sh, hi);
      celOval(17, 32, 6, 5, acc, '#6e4c18', '#fff099');
      celOval(45, 32, 6, 5, acc, '#6e4c18', '#fff099');
      // Pointed ears
      celPoly([[8,19],[20,20],[19,27]], m, sh, hi);
      celPoly([[54,19],[42,20],[43,27]], m, sh, hi);
      // Head + Crown/Helm
      celOval(31, 22, 11, 10, m, sh, hi);
      celPoly([[20,17],[23,9],[28,14],[32,7],[36,14],[41,9],[43,17]], acc, '#7a5214', '#fff099');
      eye(24, 21, '#991b2c');
      eye(34, 21, '#991b2c');
      p(25, 28, 12, 3, '#3b1c22');
      teeth(26, 28, 3, 2, 3, 1, '#f5f0e6');
    } else if (kind === 'robot') {
      // 3/4 Mecha Automaton with antenna, visor & glowing chest core
      // Antenna
      p(31, 7, 3, 8, sh);
      celOval(32, 6, 4, 4, acc, sh, '#f5f0e6');
      // Legs
      celPoly([[20,44],[28,44],[28,57],[19,57]], m, sh, hi);
      celPoly([[36,44],[44,44],[45,57],[36,57]], m, sh, hi);
      p(20, 52, 8, 5, acc); p(36, 52, 8, 5, acc);
      // Arms
      celPoly([[11,28],[19,28],[18,44],[10,44]], m, sh, hi);
      celPoly([[45,28],[53,28],[54,44],[46,44]], m, sh, hi);
      // Boxy Chassis
      celPoly([[18,26],[46,26],[44,45],[20,45]], m, sh, hi);
      // Glowing Core
      celOval(32, 35, 6, 6, acc, sh, '#f5f0e6');
      // Head & Visor
      celPoly([[21,14],[43,14],[44,26],[20,26]], m, sh, hi);
      p(23, 18, 18, 4, '#181426');
      p(25, 19, 14, 2, acc);
    } else {
      // 'lizard': Agile 3/4 Lizardman Hunter with dorsal crests, tail & spear!
      // Spear held vertically on left
      p(12, 8, 3, 48, '#7a4d28');
      celPoly([[9,12],[13,2],[17,12]], acc, '#8c5a18', '#f5f0e6');
      // Tail curving right
      celPoly([[38,44],[54,38],[58,28],[52,44],[38,50]], m, sh, hi);
      // Dorsal spikes along back/head
      celPoly([[38,14],[46,12],[40,20]], acc, sh, null);
      celPoly([[40,22],[49,21],[42,28]], acc, sh, null);
      celPoly([[42,30],[50,30],[43,36]], acc, sh, null);
      // Legs
      celPoly([[22,45],[29,45],[27,57],[20,57]], m, sh, null);
      celPoly([[35,45],[42,45],[43,57],[36,57]], m, sh, null);
      // Torso & pale belly
      celOval(32, 38, 11, 11, m, sh, hi);
      celOval(30, 39, 6, 8, hi, null, '#f5f0e6');
      // Arms
      celPoly([[13,33],[23,32],[22,40],[13,40]], m, sh, hi);
      celPoly([[40,33],[48,37],[46,43],[38,40]], m, sh, hi);
      // Reptilian snout head (3/4 left)
      celOval(32, 22, 11, 9, m, sh, hi);
      celOval(23, 24, 7, 5, m, sh, hi);
      // Fierce slit eye
      p(24, 19, 4, 4, '#f5f0e6'); p(25, 20, 2, 3, '#c91c38');
      p(33, 19, 4, 4, '#f5f0e6'); p(34, 20, 2, 3, '#c91c38');
      p(18, 26, 7, 2, '#3b1c22');
      p(19, 26, 2, 2, '#f5f0e6');
    }
  });
}

function drawEnemySprite(ctx, x, y, scale = 1.4, kind = 'slime', tint = '#58b860', isAlert = false, palObj = null, dgId = 1, dpId = null) {
  const s = Math.round(24 * scale);
  ctx.save();
  ctx.fillStyle = isAlert ? 'rgba(255,48,72,0.34)' : 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x + s * 0.5), Math.round(y + s * 0.90), Math.round(s * 0.36), Math.round(s * 0.13), 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'slime') {
    const slimeId = (dpId && DP_SLIME_ROSTER[dpId]) ? dpId : (DP_SLIME_DG_MAP[Number(dgId) || 1] || 'slime_grass_hd');
    if (drawDpCreatureSprite(ctx, slimeId, x + s * 0.5, y + s * 0.90, s / 58, false)) {
      ctx.restore();
      return;
    }
  }
  if (kind === 'lizard') {
    const lizId = DP_LIZARDMAN_DG_MAP[Number(dgId) || 1] || 'lizardman_grass_hd';
    if (drawDpLizardmanSprite(ctx, lizId, x + s * 0.5, y + s * 0.90, s / 58, false)) {
      ctx.restore();
      return;
    }
  }
  if (kind === 'robot') {
    const robId = DP_ROBOT_DG_MAP[Number(dgId) || 1] || 'robot_grass_hd';
    if (drawDpRobotSprite(ctx, robId, x + s * 0.5, y + s * 0.90, s / 58, false)) {
      ctx.restore();
      return;
    }
  }
  const cvs = getNdsEnemy64(kind, tint, palObj, dgId);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cvs, 0, 0, 256, 256, Math.round(x), Math.round(y), s, s);
  ctx.restore();
}

function drawBossSprite(ctx, x, y, scale = 0.9, name = '', isBigBoss = false, tick = 0, accentCol = '#ffe066', dpId = null) {
  const footX = x + 32 * scale;
  const footY = y + 58 * scale;
  ctx.save();
  ctx.fillStyle = isBigBoss ? 'rgba(255, 196, 64, 0.32)' : 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(Math.round(footX), Math.round(footY), Math.round(22 * scale), Math.round(7 * scale), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawDpBossAnySprite(ctx, dpId || name, footX, footY, scale, false);
}

const DP_SLIME_ROSTER = {
  slime_fire_hd:     { id: "slime_fire_hd",     name: "熾焰史萊姆", element: "fire",  hp: 54, atk: 47, def: 42, spd: 50, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_01_fire_hd.png" },
  slime_water_hd:    { id: "slime_water_hd",    name: "水冠史萊姆", element: "water", hp: 58, atk: 44, def: 48, spd: 48, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_02_water_hd.png" },
  slime_grass_hd:    { id: "slime_grass_hd",    name: "花芽史萊姆", element: "grass", hp: 60, atk: 42, def: 50, spd: 46, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_03_grass_hd.png" },
  slime_light_hd:    { id: "slime_light_hd",    name: "聖光史萊姆", element: "light", hp: 56, atk: 48, def: 46, spd: 54, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_04_light_hd.png" },
  slime_dark_hd:     { id: "slime_dark_hd",     name: "暗影史萊姆", element: "dark",  hp: 52, atk: 54, def: 42, spd: 58, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_05_dark_hd.png" },
  slime_electric_hd: { id: "slime_electric_hd", name: "雷電史萊姆", element: "light", hp: 50, atk: 52, def: 40, spd: 64, pivot: { x: 32, y: 58 }, src: "01_史萊姆家族_Slimes_HD/slime_06_electric_hd.png" }
};

// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_SLIME_DATA_URI (72,916 chars)
const _dpSpriteCache = {};
const DP_SLIME_DG_MAP = { 1:'slime_grass_hd', 2:'slime_grass_hd', 3:'slime_water_hd', 4:'slime_light_hd', 5:'slime_electric_hd', 6:'slime_water_hd', 7:'slime_fire_hd', 8:'slime_dark_hd' };

function getDpSpriteImage(id) {
  if (_dpSpriteCache[id]) return _dpSpriteCache[id];
  const cfg = DP_SLIME_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = DP_SLIME_DATA_URI[id] || cfg.src;
  _dpSpriteCache[id] = img;
  return img;
}

function drawDpCreatureSprite(ctx, id, footX, footY, scale = 1.5, flipX = false) {
  const img = getDpSpriteImage(id);
  const cfg = DP_SLIME_ROSTER[id];
  if (!img || !img.complete || img.naturalWidth === 0) return false;

  const w = 64 * scale;
  const h = 64 * scale;
  const px = (cfg.pivot ? cfg.pivot.x : 32) * scale;
  const py = (cfg.pivot ? cfg.pivot.y : 58) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-px), Math.round(-py), Math.round(w), Math.round(h));
  ctx.restore();
  return true;
}

const DP_LIZARDMAN_ROSTER = {
  lizardman_fire_hd:     { id: "lizardman_fire_hd",     name: "熔岩蜥蜴人", element: "fire",  hp: 78, atk: 84, def: 66, spd: 74, pivot: { x: 32, y: 58 }, src: "02_蜥蜴人家族_Lizardmen_HD/lizardman_01_fire_hd.png" },
  lizardman_water_hd:    { id: "lizardman_water_hd",    name: "深海蜥蜴人", element: "water", hp: 82, atk: 78, def: 72, spd: 76, pivot: { x: 32, y: 58 }, src: "02_蜥蜴人家族_Lizardmen_HD/lizardman_02_water_hd.png" },
  lizardman_grass_hd:    { id: "lizardman_grass_hd",    name: "叢林蜥蜴人", element: "grass", hp: 85, atk: 76, def: 74, spd: 72, pivot: { x: 32, y: 58 }, src: "02_蜥蜴人家族_Lizardmen_HD/lizardman_03_grass_hd.png" },
  lizardman_electric_hd: { id: "lizardman_electric_hd", name: "雷霆蜥蜴人", element: "light", hp: 74, atk: 86, def: 62, spd: 88, pivot: { x: 32, y: 58 }, src: "02_蜥蜴人家族_Lizardmen_HD/lizardman_04_electric_hd.png" },
  lizardman_dark_hd:     { id: "lizardman_dark_hd",     name: "暗影蜥蜴人", element: "dark",  hp: 80, atk: 90, def: 68, spd: 82, pivot: { x: 32, y: 58 }, src: "02_蜥蜴人家族_Lizardmen_HD/lizardman_05_dark_hd.png" }
};

// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_LIZARDMAN_DATA_URI (70,340 chars)
const _dpLizardSpriteCache = {};
const DP_LIZARDMAN_DG_MAP = { 1:'lizardman_grass_hd', 2:'lizardman_grass_hd', 3:'lizardman_water_hd', 4:'lizardman_fire_hd', 5:'lizardman_electric_hd', 6:'lizardman_water_hd', 7:'lizardman_fire_hd', 8:'lizardman_dark_hd' };

function getDpLizardmanImage(id) {
  if (_dpLizardSpriteCache[id]) return _dpLizardSpriteCache[id];
  const cfg = DP_LIZARDMAN_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = DP_LIZARDMAN_DATA_URI[id] || cfg.src;
  _dpLizardSpriteCache[id] = img;
  return img;
}

function drawDpLizardmanSprite(ctx, id, footX, footY, scale = 1.5, flipX = false) {
  const img = getDpLizardmanImage(id);
  const cfg = DP_LIZARDMAN_ROSTER[id];
  if (!img || !img.complete || img.naturalWidth === 0) return false;

  const w = 64 * scale;
  const h = 64 * scale;
  const px = (cfg.pivot ? cfg.pivot.x : 32) * scale;
  const py = (cfg.pivot ? cfg.pivot.y : 58) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-px), Math.round(-py), Math.round(w), Math.round(h));
  ctx.restore();
  return true;
}

const DP_ROBOT_ROSTER = {
  robot_fire_hd:     { id: "robot_fire_hd",     name: "熔爐機兵", element: "fire",  hp: 88, atk: 82, def: 92, spd: 54, pivot: { x: 32, y: 58 }, src: "03_機器人家族_Robots_HD/robot_01_fire_hd.png" },
  robot_water_hd:    { id: "robot_water_hd",    name: "深潛機兵", element: "water", hp: 92, atk: 76, def: 96, spd: 52, pivot: { x: 32, y: 58 }, src: "03_機器人家族_Robots_HD/robot_02_water_hd.png" },
  robot_grass_hd:    { id: "robot_grass_hd",    name: "森靈機兵", element: "grass", hp: 96, atk: 74, def: 94, spd: 50, pivot: { x: 32, y: 58 }, src: "03_機器人家族_Robots_HD/robot_03_grass_hd.png" },
  robot_electric_hd: { id: "robot_electric_hd", name: "雷核機兵", element: "light", hp: 84, atk: 88, def: 86, spd: 68, pivot: { x: 32, y: 58 }, src: "03_機器人家族_Robots_HD/robot_04_electric_hd.png" },
  robot_dark_hd:     { id: "robot_dark_hd",     name: "虛空機兵", element: "dark",  hp: 90, atk: 92, def: 90, spd: 62, pivot: { x: 32, y: 58 }, src: "03_機器人家族_Robots_HD/robot_05_dark_hd.png" }
};

// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_ROBOT_DATA_URI (73,492 chars)
const _dpRobotSpriteCache = {};
const DP_ROBOT_DG_MAP = { 1:'robot_grass_hd', 2:'robot_grass_hd', 3:'robot_water_hd', 4:'robot_fire_hd', 5:'robot_electric_hd', 6:'robot_water_hd', 7:'robot_fire_hd', 8:'robot_dark_hd' };

function getDpRobotImage(id) {
  if (_dpRobotSpriteCache[id]) return _dpRobotSpriteCache[id];
  const cfg = DP_ROBOT_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = DP_ROBOT_DATA_URI[id] || cfg.src;
  _dpRobotSpriteCache[id] = img;
  return img;
}

function drawDpRobotSprite(ctx, id, footX, footY, scale = 1.5, flipX = false) {
  const img = getDpRobotImage(id);
  const cfg = DP_ROBOT_ROSTER[id];
  if (!img || !img.complete || img.naturalWidth === 0) return false;

  const w = 64 * scale;
  const h = 64 * scale;
  const px = (cfg.pivot ? cfg.pivot.x : 32) * scale;
  const py = (cfg.pivot ? cfg.pivot.y : 58) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-px), Math.round(-py), Math.round(w), Math.round(h));
  ctx.restore();
  return true;
}

const DP_BOSS_PART1_ROSTER = {
  boss_01_glacial_dragon_hd:  { id: "boss_01_glacial_dragon_hd",  name: "冰晶海龍",     element: "water", hp: 260, atk: 118, def: 108, spd: 96,  isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_01_glacial_dragon_hd.png" },
  boss_02_crimson_phoenix_hd: { id: "boss_02_crimson_phoenix_hd", name: "緋紅不死鳥",   element: "fire",  hp: 240, atk: 128, def: 94,  spd: 116, isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_02_crimson_phoenix_hd.png" },
  boss_03_lich_king_hd:       { id: "boss_03_lich_king_hd",       name: "骸骨巫妖王",   element: "dark",  hp: 250, atk: 132, def: 98,  spd: 102, isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_03_lich_king_hd.png" },
  boss_04_obsidian_golem_hd:  { id: "boss_04_obsidian_golem_hd",  name: "遠古黑曜魔像", element: "grass", hp: 310, atk: 114, def: 136, spd: 64,  isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_04_obsidian_golem_hd.png" },
  boss_05_thunder_griffin_hd: { id: "boss_05_thunder_griffin_hd", name: "雷霆獅鷲獸",   element: "light", hp: 245, atk: 124, def: 96,  spd: 122, isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_05_thunder_griffin_hd.png" }
};

// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_BOSS_DATA_URI (74,906 chars)
const _dpBossSpriteCache = {};

function getDpBossImage(id) {
  if (_dpBossSpriteCache[id]) return _dpBossSpriteCache[id];
  const cfg = DP_BOSS_PART1_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = DP_BOSS_DATA_URI[id] || cfg.src;
  _dpBossSpriteCache[id] = img;
  return img;
}

function drawDpBossSprite(ctx, id, footX, footY, scale = 2.0, flipX = false) {
  const img = getDpBossImage(id);
  const cfg = DP_BOSS_PART1_ROSTER[id];
  if (!img || !img.complete || img.naturalWidth === 0) return false;

  const w = 64 * scale;
  const h = 64 * scale;
  const px = (cfg.pivot ? cfg.pivot.x : 32) * scale;
  const py = (cfg.pivot ? cfg.pivot.y : 58) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-px), Math.round(-py), Math.round(w), Math.round(h));
  ctx.restore();
  return true;
}

const DP_BOSS_PART2_ROSTER = {
  boss_06_venom_hydra_hd:          { id: "boss_06_venom_hydra_hd",          name: "劇毒九頭蛇",   element: "dark",  hp: 295, atk: 122, def: 106, spd: 88,  isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_06_venom_hydra_hd.png" },
  boss_07_astral_unicorn_hd:       { id: "boss_07_astral_unicorn_hd",       name: "星界獨角獸",   element: "light", hp: 255, atk: 126, def: 100, spd: 130, isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_07_astral_unicorn_hd.png" },
  boss_08_omega_mecha_titan_hd:    { id: "boss_08_omega_mecha_titan_hd",    name: "終結機械巨神", element: "fire",  hp: 320, atk: 134, def: 128, spd: 72,  isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_08_omega_mecha_titan_hd.png" },
  boss_09_blighted_treant_king_hd: { id: "boss_09_blighted_treant_king_hd", name: "腐朽樹靈古王", element: "grass", hp: 305, atk: 116, def: 124, spd: 70,  isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_09_blighted_treant_king_hd.png" },
  boss_10_abyssal_leviathan_hd:    { id: "boss_10_abyssal_leviathan_hd",    name: "深海利維坦",   element: "water", hp: 290, atk: 128, def: 112, spd: 104, isBoss: true, pivot: { x: 32, y: 58 }, src: "04_大Boss家族_Bosses_HD/boss_10_abyssal_leviathan_hd.png" }
};

const DP_BOSS_ALL_ROSTER = Object.assign({}, DP_BOSS_PART1_ROSTER, DP_BOSS_PART2_ROSTER);
// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_BOSS_PART2_DATA_URI (75,120 chars)
const _dpBossPart2SpriteCache = {};

function getDpBossPart2Image(id) {
  if (_dpBossPart2SpriteCache[id]) return _dpBossPart2SpriteCache[id];
  const cfg = DP_BOSS_PART2_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = DP_BOSS_PART2_DATA_URI[id] || cfg.src;
  _dpBossPart2SpriteCache[id] = img;
  return img;
}

function drawDpBossPart2Sprite(ctx, id, footX, footY, scale = 2.0, flipX = false) {
  const img = getDpBossPart2Image(id);
  const cfg = DP_BOSS_PART2_ROSTER[id];
  if (!img || !img.complete || img.naturalWidth === 0) return false;

  const w = 64 * scale;
  const h = 64 * scale;
  const px = (cfg.pivot ? cfg.pivot.x : 32) * scale;
  const py = (cfg.pivot ? cfg.pivot.y : 58) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-px), Math.round(-py), Math.round(w), Math.round(h));
  ctx.restore();
  return true;
}

function drawDpBossAnySprite(ctx, idOrName, footX, footY, scale = 2.0, flipX = false) {
  let id = idOrName;
  if (typeof DP_CALAMITY_ROSTER !== 'undefined' && DP_CALAMITY_ROSTER[id]) {
    return drawDpCalamitySprite(ctx, id, footX, footY, scale, flipX);
  }
  if (!DP_BOSS_ALL_ROSTER[id]) {
    const found = Object.values(DP_BOSS_ALL_ROSTER).find(b => b.name === idOrName);
    if (found) id = found.id;
  }
  if (DP_BOSS_PART1_ROSTER[id]) return drawDpBossSprite(ctx, id, footX, footY, scale, flipX);
  if (DP_BOSS_PART2_ROSTER[id]) return drawDpBossPart2Sprite(ctx, id, footX, footY, scale, flipX);
  return false;
}

/* ============================================================
   災厄種（isCalamity）15 隻精靈名冊與渲染器（3 族系 × 5 屬性）
   ============================================================ */
const CALAMITY_DUNGEON_ELEM_MAP = { 1:'grass', 2:'grass', 3:'water', 4:'fire', 5:'light', 6:'water', 7:'fire', 8:'dark' };

const DP_CALAMITY_ROSTER = {
  angel_water_hd:   { id:'angel_water_hd',   family:'angel',   element:'water', name:'潮汐聖使',     hp:320, atk:155, def:120, aura:'#4cb5f5', src:'./assets/creatures/angels/angel_water_hd.png' },
  angel_fire_hd:    { id:'angel_fire_hd',    family:'angel',   element:'fire',  name:'熾羽聖使',     hp:310, atk:168, def:112, aura:'#ff5e3a', src:'./assets/creatures/angels/angel_fire_hd.png' },
  angel_grass_hd:   { id:'angel_grass_hd',   family:'angel',   element:'grass', name:'森靈聖使',     hp:330, atk:148, def:128, aura:'#58c973', src:'./assets/creatures/angels/angel_grass_hd.png' },
  angel_light_hd:   { id:'angel_light_hd',   family:'angel',   element:'light', name:'輝雷聖使',     hp:315, atk:165, def:118, aura:'#ffd859', src:'./assets/creatures/angels/angel_light_hd.png' },
  angel_dark_hd:    { id:'angel_dark_hd',    family:'angel',   element:'dark',  name:'墮羽聖使',     hp:325, atk:170, def:122, aura:'#b06ef3', src:'./assets/creatures/angels/angel_dark_hd.png' },

  mawworm_water_hd: { id:'mawworm_water_hd', family:'mawworm', element:'water', name:'深海吞噬蟲',   hp:360, atk:158, def:115, aura:'#38bdf8', src:'./assets/creatures/mawworms/mawworm_water_hd.png' },
  mawworm_fire_hd:  { id:'mawworm_fire_hd',  family:'mawworm', element:'fire',  name:'熔核巨口蟲',   hp:345, atk:174, def:110, aura:'#f97316', src:'./assets/creatures/mawworms/mawworm_fire_hd.png' },
  mawworm_grass_hd: { id:'mawworm_grass_hd', family:'mawworm', element:'grass', name:'腐孢寄宿蟲',   hp:355, atk:150, def:125, aura:'#84cc16', src:'./assets/creatures/mawworms/mawworm_grass_hd.png' },
  mawworm_light_hd: { id:'mawworm_light_hd', family:'mawworm', element:'light', name:'雷顎電蠕蟲',   hp:340, atk:168, def:112, aura:'#fde047', src:'./assets/creatures/mawworms/mawworm_light_hd.png' },
  mawworm_dark_hd:  { id:'mawworm_dark_hd',  family:'mawworm', element:'dark',  name:'虛空百口蟲',   hp:365, atk:172, def:120, aura:'#a855f7', src:'./assets/creatures/mawworms/mawworm_dark_hd.png' },

  elder_water_hd:   { id:'elder_water_hd',   family:'elder',   element:'water', name:'溺影使者',     hp:310, atk:160, def:118, aura:'#38bdf8', src:'./assets/creatures/elders/elder_water_hd.png' },
  elder_fire_hd:    { id:'elder_fire_hd',    family:'elder',   element:'fire',  name:'餘燼使者',     hp:305, atk:172, def:110, aura:'#fb7185', src:'./assets/creatures/elders/elder_fire_hd.png' },
  elder_grass_hd:   { id:'elder_grass_hd',   family:'elder',   element:'grass', name:'苔蝕使者',     hp:320, atk:154, def:124, aura:'#4ade80', src:'./assets/creatures/elders/elder_grass_hd.png' },
  elder_light_hd:   { id:'elder_light_hd',   family:'elder',   element:'light', name:'瘋鳴使者',     hp:312, atk:166, def:116, aura:'#facc15', src:'./assets/creatures/elders/elder_light_hd.png' },
  elder_dark_hd:    { id:'elder_dark_hd',    family:'elder',   element:'dark',  name:'黃印古神使',   hp:330, atk:176, def:124, aura:'#eabf36', src:'./assets/creatures/elders/elder_dark_hd.png' }
};

const _dpCalamitySpriteCache = {};
function getDpCalamityImage(id) {
  if (_dpCalamitySpriteCache[id]) return _dpCalamitySpriteCache[id];
  const cfg = DP_CALAMITY_ROSTER[id];
  if (!cfg) return null;
  const img = new Image();
  img.src = (typeof DP_CALAMITY_DATA_URI !== 'undefined' && DP_CALAMITY_DATA_URI[id]) ? DP_CALAMITY_DATA_URI[id] : cfg.src;
  _dpCalamitySpriteCache[id] = img;
  return img;
}

function drawDpCalamitySprite(ctx, id, footX, footY, scale = 1.0, flipX = false) {
  const img = getDpCalamityImage(id);
  const cfg = DP_CALAMITY_ROSTER[id];
  if (!img || !cfg || !img.complete || img.naturalWidth === 0) return false;
  // 災厄精靈原檔為 128×128，視覺基準換算回與 64×64 Boss 一致的比例後再由呼叫端放大
  const size = Math.round(64 * scale);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(footX), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-size / 2), Math.round(-size + 4 * scale), size, size);
  ctx.restore();
  return true;
}

function drawCalamityAura(ctx, cx, cy, rx, ry, tick = 0, col = '#b06ef3') {
  ctx.save();
  const pulse = 0.72 + Math.sin(tick * 0.10) * 0.24;
  ctx.translate(Math.round(cx), Math.round(cy));
  // 暗紫底暈
  ctx.fillStyle = `rgba(38, 8, 42, ${(0.52 * pulse).toFixed(2)})`;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.15, ry * 1.2, 0, 0, Math.PI * 2); ctx.fill();
  // 外環血金/屬性魔法陣
  ctx.strokeStyle = col;
  ctx.globalAlpha = 0.78 * pulse;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  // 旋轉內符文點
  const rot = tick * 0.04;
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    const px0 = Math.cos(a) * rx * 0.82;
    const py0 = Math.sin(a) * ry * 0.82;
    ctx.fillStyle = (i % 2 === 0) ? '#ff4d6d' : col;
    ctx.fillRect(Math.round(px0 - 1.5), Math.round(py0 - 1.5), 3, 3);
  }
  ctx.restore();
}

// [圖檔資源已抽離至 01_pixel_assets_data.js] DP_BATTLE_SPRITES_B64 (21,910 chars)
const _dpBattleImgCache = {};
const DP_DG_ELEM_MAP = { 1:'grass', 2:'grass', 3:'water', 4:'fire', 5:'electric', 6:'water', 7:'fire', 8:'dark' };

function getDpBattleSpriteKey(kind, dgId) {
  const id = Number(dgId) || 1;
  const elem = DP_DG_ELEM_MAP[id] || 'grass';
  if (kind === 'slime') return 'slime_' + elem;
  if (kind === 'robot') return 'robot_' + elem;
  if (kind === 'lizard') return 'lizard_' + elem;
  return 'slime_' + elem;
}

function getDpBattleImg(kind, dgId) {
  const key = getDpBattleSpriteKey(kind, dgId);
  if (_dpBattleImgCache[key]) return _dpBattleImgCache[key];
  const src = DP_BATTLE_SPRITES_B64[key];
  if (!src) return null;
  const img = new Image();
  img.src = src;
  _dpBattleImgCache[key] = img;
  return img;
}

function drawEnemyBattleSprite(ctx, x, y, scale = 3.3, kind = 'slime', tint = '#58b860', palObj = null, dgId = 1, dpId = null) {
  const size = Math.round(64 * 2.0);
  const dx = x - 415, dy = y - 148;
  const pxCenter = 458 + dx;
  const pyPivot = 224 + dy;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 28, 0.42)';
  ctx.beginPath(); ctx.ellipse(Math.round(pxCenter), Math.round(pyPivot + 2), 38, 10, 0, 0, Math.PI * 2); ctx.fill();
  // 精靈底部含透明留白，故將繪製基準往下移 13px，讓所有怪物腳底穩穩貼合地面與陰影
  const spriteFootY = pyPivot + 13;
  if (kind === 'slime') {
    const slimeId = (dpId && DP_SLIME_ROSTER[dpId]) ? dpId : (DP_SLIME_DG_MAP[Number(dgId) || 1] || 'slime_grass_hd');
    if (drawDpCreatureSprite(ctx, slimeId, pxCenter, spriteFootY, 2.0, false)) {
      ctx.restore();
      return;
    }
  }
  if (kind === 'lizard') {
    const lizId = DP_LIZARDMAN_DG_MAP[Number(dgId) || 1] || 'lizardman_grass_hd';
    if (drawDpLizardmanSprite(ctx, lizId, pxCenter, spriteFootY, 2.0, false)) {
      ctx.restore();
      return;
    }
  }
  if (kind === 'robot') {
    const robId = DP_ROBOT_DG_MAP[Number(dgId) || 1] || 'robot_grass_hd';
    if (drawDpRobotSprite(ctx, robId, pxCenter, spriteFootY, 2.0, false)) {
      ctx.restore();
      return;
    }
  }
  const bx = Math.round(pxCenter - size * 0.5);
  const by = Math.round(spriteFootY - size * (58 / 64));
  const img = getDpBattleImg(kind, dgId);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, bx, by, size, size);
  } else {
    const cvs = getNdsEnemy64(kind, tint, palObj, dgId);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cvs, 0, 0, 256, 256, bx, by, size, size);
  }
  ctx.restore();
}

function drawBossBattleSprite(ctx, x, y, scale = 2.0, name = '', isBigBoss = false, tick = 0, accentCol = '#ffe066', dpId = null) {
  const footX = x + 32 * scale;
  const footY = y + 58 * scale;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 28, 0.48)';
  ctx.beginPath();
  ctx.ellipse(Math.round(footX), Math.round(footY + 2), 44, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawDpBossAnySprite(ctx, dpId || name, footX, footY + 10, scale, false);
}
const _compOw16Cache = new Map();
const _compBt64Cache = new Map();

function getCompObj(compOrId) {
  if (!compOrId) return null;
  if (typeof compOrId === 'object') return compOrId;
  return COMPANION_POOL.find(c => c.id === compOrId) || null;
}

function drawCompanionSprite(c, x, y, scale, compOrId, tick = 0, dir = 'down') {
  const comp = getCompObj(compOrId);
  if (!comp) return;
  x = Math.round(x); y = Math.round(y);
  const drawW = Math.round(32 * scale);
  const drawH = Math.round(32 * scale);
  const cycle = [1, 0, 1, 2];
  const owFrame = cycle[Math.floor(tick / 12) % 4];
  const d = (dir === 'up' || dir === 'left' || dir === 'right') ? dir : 'down';

  // 與主角 drawHeroSprite 完全相同的腳底影子（所有隨從與所有貼圖模式統一繪製）
  const intMul = Math.max(1, Math.round(scale));
  const footY = y + drawH - 2 * intMul;
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath();
  c.ellipse(
    Math.round(x + drawW * 0.5),
    Math.round(footY),
    Math.round(drawW * 0.34),
    Math.max(2, Math.round(drawH * 0.08)),
    0, 0, Math.PI * 2
  );
  c.fill();

  // 優先直接繪製 FRLG PNG（繞過 _compOw16Cache 舊圖鎖死）
  if (window.FRLGCompSprites && typeof window.FRLGCompSprites.drawOverworld === 'function') {
    if (window.FRLGCompSprites.drawOverworld(c, x, y, scale, comp, d, owFrame)) return;
  }

  const key = `${comp.id}_${d}_${owFrame}`;
  if (!_compOw16Cache.has(key)) {
    const off = document.createElement('canvas');
    off.width = 16; off.height = 16;
    window.NDSCompanionEngine.renderOverworld(off, { species: comp.species, element: comp.element, rarity: comp.rarityKey }, d, owFrame);
    _compOw16Cache.set(key, off);
  }
  const cvs = _compOw16Cache.get(key);

  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(cvs, 0, 0, 16, 16, x, y, drawW, drawH);
  c.imageSmoothingEnabled = prevSmooth;
}

function drawCompanionBattleBackSprite(c, x, y, scale, compOrId, tick = 0) {
  const comp = getCompObj(compOrId);
  if (!comp) return;
  x = Math.round(x); y = Math.round(y);
  const drawW = Math.round(64 * scale);
  const drawH = Math.round(64 * scale);

  // 優先直接繪製 FRLG PNG（繞過 createBattleCanvas 與 _compBt64Cache）
  if (window.FRLGCompSprites && typeof window.FRLGCompSprites.drawBattleBack === 'function') {
    if (window.FRLGCompSprites.drawBattleBack(c, x, y, scale, comp, tick)) return;
  }

  const phase = Math.floor(tick / 12) % 6;
  const key = `${comp.id}_back45_${phase}`;
  if (!_compBt64Cache.has(key)) {
    const off = window.NDSCompanionEngine.createBattleCanvas(
      { species: comp.species, element: comp.element, rarity: comp.rarityKey, spriteKey: comp.spriteKey, isUr: comp.rarity === 'UR' },
      { pose: 'back_45', frameTick: phase * 12 }
    );
    _compBt64Cache.set(key, off);
  }
  const cvs = _compBt64Cache.get(key);

  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(cvs, 0, 0, 64, 64, x, y, drawW, drawH);
  c.imageSmoothingEnabled = prevSmooth;
}

function drawChestSprite(c, x, y, scale, opened = false, rare = false, advanced = false) {
  // Lush Zelda: The Minish Cap-style Ornate 3D-Beveled Treasure Chest (Normal / Advanced Sapphire / Boss Crimson)
  x = Math.round(x); y = Math.round(y);
  const u = scale * 0.5;
  const woodDark = rare ? '#7a1929' : advanced ? '#1b356e' : '#5e3619';
  const woodMid  = rare ? '#a82338' : advanced ? '#2953a8' : '#8c5327';
  const woodHi   = rare ? '#d63e54' : advanced ? '#487ee0' : '#b8743b';
  const metal    = (rare || advanced) ? '#ffd859' : '#d4a64a';
  const metalHi  = (rare || advanced) ? '#fff7bd' : '#fae08c';
  const outline  = '#1a1118';

  // Soft radiant aura behind Rare Boss or Advanced Quiz Chest
  if ((rare || advanced) && !opened) {
    const glow = 0.24 + Math.sin(animTick * 0.12) * 0.1;
    c.fillStyle = `rgba(255, 224, 102, ${glow})`;
    c.beginPath();
    c.arc(x + 16*u, y + 16*u, 15*u, 0, Math.PI * 2);
    c.fill();
  }

  // Ground drop shadow
  px(c, x + 3*u, y + 26*u, 26*u, 4*u, 'rgba(0,0,0,0.42)');

  // Outer crisp pixel outline
  px(c, x + 3*u, y + (opened ? 3 : 7)*u, 26*u, (opened ? 25 : 21)*u, outline);

  if (opened) {
    // Raised open domed lid
    px(c, x + 4*u, y + 4*u, 24*u, 7*u, metal);
    px(c, x + 6*u, y + 5*u, 20*u, 5*u, woodDark);
    px(c, x + 5*u, y + 4*u, 22*u, 1.5*u, metalHi);
    // Dark hollow chest interior
    px(c, x + 5*u, y + 11*u, 22*u, 5*u, '#17101f');
    px(c, x + 6*u, y + 12*u, 20*u, 2*u, '#2d223b');
  } else {
    // Closed beveled domed lid with sunlit top specular highlight
    px(c, x + 4*u, y + 8*u, 24*u, 8*u, woodMid);
    px(c, x + 6*u, y + 8*u, 20*u, 3*u, woodHi);
    px(c, x + 8*u, y + 8.5*u, 16*u, 1.5*u, 'rgba(255,255,255,0.32)');
    // Vertical gilded iron bands on lid
    px(c, x + 4*u, y + 8*u, 3.5*u, 8*u, metal);
    px(c, x + 24.5*u, y + 8*u, 3.5*u, 8*u, metal);
    px(c, x + 4.5*u, y + 8.5*u, 1.5*u, 6*u, metalHi);
    px(c, x + 25*u, y + 8.5*u, 1.5*u, 6*u, metalHi);
    // Lid rim seam
    px(c, x + 4*u, y + 15*u, 24*u, 2*u, metal);
  }

  // Lower chest body with horizontal plank shading & corner brackets
  px(c, x + 4*u, y + 17*u, 24*u, 10*u, woodMid);
  px(c, x + 4*u, y + 22*u, 24*u, 5*u, woodDark);
  px(c, x + 4*u, y + 17*u, 3.5*u, 10*u, metal);
  px(c, x + 24.5*u, y + 17*u, 3.5*u, 10*u, metal);
  px(c, x + 4*u, y + 25*u, 24*u, 2*u, metal);
  // Corner rivets
  px(c, x + 5*u, y + 19*u, 1.5*u, 1.5*u, metalHi);
  px(c, x + 25.5*u, y + 19*u, 1.5*u, 1.5*u, metalHi);

  // Ornate central lock plate + gem/keyhole
  px(c, x + 13*u, y + 14*u, 6*u, 7*u, metal);
  px(c, x + 13.5*u, y + 14.5*u, 5*u, 2*u, metalHi);
  px(c, x + 15*u, y + 16.5*u, 2*u, 3*u, rare ? '#4ce0f5' : '#261a14');

  // Animated sparkle glint on closed chests
  if (!opened && (animTick % 54) < 12) {
    px(c, x + 22*u, y + 6*u, 3*u, 1.2*u, '#ffffff');
    px(c, x + 23*u, y + 5*u, 1.2*u, 3.2*u, '#ffffff');
  }
}

function drawPotSprite(c, cx, cy, broken = false) {
  const x = Math.round(cx - 10);
  const y = Math.round(cy - 11);
  if (broken) {
    // Shattered terracotta pot shards on dungeon floor
    px(c, x + 3, y + 14, 6, 4, '#26150f');
    px(c, x + 4, y + 15, 4, 2, '#b85d38');
    px(c, x + 11, y + 16, 6, 4, '#26150f');
    px(c, x + 12, y + 17, 4, 2, '#853d22');
    px(c, x + 7, y + 11, 5, 4, '#26150f');
    px(c, x + 8, y + 12, 3, 2, '#e08758');
    return;
  }
  // Ground shadow
  px(c, x + 4, y + 18, 12, 3, 'rgba(0,0,0,0.38)');
  // Dark crisp outline
  px(c, x + 4, y + 4, 12, 15, '#26150f');
  px(c, x + 3, y + 7, 14, 9, '#26150f');
  // Rim collar & dark opening
  px(c, x + 5, y + 3, 10, 3, '#26150f');
  px(c, x + 6, y + 4, 8, 2, '#e08758');
  px(c, x + 7, y + 4, 6, 1, '#3b1c12');
  // Terracotta body with 3D shading
  px(c, x + 4, y + 7, 12, 9, '#b85d38');
  px(c, x + 5, y + 6, 10, 11, '#b85d38');
  px(c, x + 11, y + 7, 5, 9, '#853d22');
  px(c, x + 6, y + 15, 8, 2, '#853d22');
  // Sunlit left highlight & rim band
  px(c, x + 5, y + 8, 3, 6, '#e08758');
  px(c, x + 6, y + 9, 1, 3, '#f2ad7e');
  px(c, x + 5, y + 6, 10, 1, '#f2ad7e');
}