// === [模組 0C] FRLG 隨從精靈圖外掛載入器 v4（自動移除無圖檔隨從版） ===
// 功能：
// 1. 載入 manifest 後，自動移除 COMPANION_POOL 中沒有對應圖檔的隨從資料
// 2. 同步清理玩家存檔 G.companions 與 G.activeCompanions 內無圖檔的隨從 ID
// 3. 自動接管 window.drawCompanionBattleBackSprite 與 window.drawCompanionSprite（免改 01 檔）
// 4. 同時覆寫 NDSCompanionEngine.renderBattle / renderOverworld，抽卡與圖鑑頁一併生效
(function () {
  'use strict';

  const CONFIG = {
    mode: 'custom', // 'sheet_pack' | 'custom'（放 assets/companions 用 'sheet_pack'；放 assets/companions_frlg 用 'custom'）
    sheetPackBase: './assets/companions',
    customBase: './assets/companions_frlg',
    customManifest: './assets/companions_frlg/frlg_custom_manifest.json',
    overworld4DirSubdir: 'overworld_4dir', // 僅供地圖跟隨使用的 4 向圖子資料夾（不納入圖鑑/戰鬥）
    enableBattleOverride: true,
    enableOverworldOverride: true,
    enableAutoHook: true,
    pruneMissingCompanions: true, // ⭐ true = 自動移除所有沒有圖檔的隨從
    debugLog: false
  };

  // 非標準色對應表（只保留「真正有專屬圖檔」的對應，不做跨色借用）
  const COLOR_ALIASES = {
    'cat:light':    ['cat:gold'],
    'dog:light':    ['dog:orange'],
    'fairy:water':  ['fairy:cyan'],
    'spirit:water': ['spirit:cyan']
  };

  // =========================================================================
  // 【隨從跟隨 4 向圖擴充插槽】
  // 僅用於地圖上移動跟隨（正/背/左/右 4×1 橫向精靈圖），不影響圖鑑與戰鬥。
  // 後續新增其他隨從時，只需在此補上 'species:element': '檔名.png' 即可。
  // =========================================================================
  const OVERWORLD_4DIR_MAP = {
    // 第一批：史萊姆系列（紫、紅、綠）
    'slime:dark':  '01_slime_purple_frlg_overworld_4dir.png',
    'slime:fire':  '01_slime_red_frlg_overworld_4dir.png',
    'slime:grass': '01_slime_green_frlg_overworld_4dir.png',
    'slime:water': '01_slime_blue_frlg_overworld_4dir.png',
    'slime:light': '01_slime_yellow_frlg_overworld_4dir.png',
    // 第二批：魔像系列
    'golem:fire':  '02_golem_red_frlg_overworld_4dir.png',
    'golem:water': '02_golem_blue_frlg_overworld_4dir.png',
    'golem:grass': '02_golem_green_frlg_overworld_4dir.png',
    'golem:light': '02_golem_yellow_frlg_overworld_4dir.png',
    'golem:dark':  '02_golem_purple_frlg_overworld_4dir.png',
    // 第三批：妖精系列
    'fairy:dark':   '03_fairy_purple_frlg_overworld_4dir.png',
    'fairy:water':  '03_fairy_cyan_frlg_overworld_4dir.png',
    'fairy:fire':   '03_fairy_red_frlg_overworld_4dir.png',
    'fairy:grass':  '03_fairy_green_frlg_overworld_4dir.png',
    'fairy:light':  '03_fairy_yellow_frlg_overworld_4dir.png',
    // 第四批：蜥蜴系列
    'lizard:water': '04_lizard_blue_frlg_overworld_4dir.png',
    'lizard:fire':  '04_lizard_red_frlg_overworld_4dir.png',
    'lizard:grass': '04_lizard_green_frlg_overworld_4dir.png',
    'lizard:light': '04_lizard_yellow_frlg_overworld_4dir.png',
    'lizard:dark':  '04_lizard_purple_frlg_overworld_4dir.png',
    // 第五批：貓咪系列
    'cat:dark':  '05_cat_purple_frlg_overworld_4dir.png',
    'cat:water': '05_cat_blue_frlg_overworld_4dir.png',
    'cat:fire':  '05_cat_red_frlg_overworld_4dir.png',
    'cat:grass': '05_cat_green_frlg_overworld_4dir.png',
    'cat:light': '05_cat_gold_frlg_overworld_4dir.png',
    // 第六批：狗狗系列
    'dog:light': '06_dog_orange_frlg_overworld_4dir.png',
    'dog:fire':  '06_dog_red_frlg_overworld_4dir.png',
    'dog:water': '06_dog_blue_frlg_overworld_4dir.png',
    'dog:grass': '06_dog_green_frlg_overworld_4dir.png',
    'dog:dark':  '06_dog_purple_frlg_overworld_4dir.png',
    // 第七批：蛇系列
    'snake:water': '07_snake_blue_frlg_overworld_4dir.png',
    'snake:grass': '07_snake_green_frlg_overworld_4dir.png',
    'snake:fire':  '07_snake_red_frlg_overworld_4dir.png',
    'snake:light': '07_snake_yellow_frlg_overworld_4dir.png',
    'snake:dark':  '07_snake_purple_frlg_overworld_4dir.png',
    // 第八批：惡魔系列
    'demon:dark':   '08_demon_purple_frlg_overworld_4dir.png',
    'demon:water':  '08_demon_blue_frlg_overworld_4dir.png',
    'demon:fire':   '08_demon_red_frlg_overworld_4dir.png',
    'demon:grass':  '08_demon_green_frlg_overworld_4dir.png',
    'demon:light':  '08_demon_yellow_frlg_overworld_4dir.png',
    // 第九批：元素精靈系列
    'spirit:water': '09_elemental_cyan_frlg_overworld_4dir.png',

    // 第十批：十連滿分限定 UR 隨從 4 向地圖跟隨圖
    'ur_01_fire_phoenix':    'ur_01_fire_phoenix_overworld_4dir.png',
    'ur_02_fire_dragon':     'ur_02_fire_dragon_overworld_4dir.png',
    'ur_03_water_leviathan': 'ur_03_water_leviathan_overworld_4dir.png',
    'ur_04_water_whale':     'ur_04_water_whale_overworld_4dir.png',
    'ur_05_grass_deer':      'ur_05_grass_deer_overworld_4dir.png',
    'ur_06_grass_treant':    'ur_06_grass_treant_overworld_4dir.png',
    'ur_07_light_seraph':    'ur_07_light_seraph_overworld_4dir.png',
    'ur_08_light_griffin':   'ur_08_light_griffin_overworld_4dir.png',
    'ur_09_dark_observer':   'ur_09_dark_observer_overworld_4dir.png',
    'ur_10_dark_reaper':     'ur_10_dark_reaper_overworld_4dir.png',
    //'spirit:fire':  '09_elemental_red_frlg_overworld_4dir.png',
    //'spirit:grass': '09_elemental_green_frlg_overworld_4dir.png',
    //'spirit:light': '09_elemental_yellow_frlg_overworld_4dir.png',
    //'spirit:dark':  '09_elemental_purple_frlg_overworld_4dir.png',

    // --- 預留插入區：其他種族隨從 ---
    // 'golem:fire':   '02_golem_red_frlg_overworld_4dir.png',
    // 'fairy:water':  '03_fairy_cyan_frlg_overworld_4dir.png',
    // 'lizard:fire':  '04_lizard_red_frlg_overworld_4dir.png',
    // 'cat:light':    '05_cat_gold_frlg_overworld_4dir.png',
    // 'dog:light':    '06_dog_orange_frlg_overworld_4dir.png',
    // 'snake:grass':  '07_snake_green_frlg_overworld_4dir.png',
    // 'demon:dark':   '08_demon_purple_frlg_overworld_4dir.png',
    // 'spirit:water': '09_elemental_cyan_frlg_overworld_4dir.png',
  };

  const DIR_TO_4DIR_COL = {
    down: 0,
    up: 1,
    left: 2,
    right: 3
  };

  const imgCache = new Map();
  let customByKey = null;
  let customManifestReady = false;
  let removedCompanions = [];
  let hooksInstalled = { battle: false, overworld: false };

  function loadImage(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    const rec = { img: new Image(), ready: false, failed: false, src };
    rec.img.onload = () => { rec.ready = true; };
    rec.img.onerror = () => { rec.failed = true; };
    rec.img.src = src;
    imgCache.set(src, rec);
    return rec;
  }

  function resolveCompObj(compOrId) {
    if (!compOrId) return null;
    if (typeof compOrId === 'object') return compOrId;
    const pool = typeof COMPANION_POOL !== 'undefined' ? COMPANION_POOL : window.COMPANION_POOL;
    if (Array.isArray(pool)) return pool.find(c => c.id === compOrId) || null;
    return null;
  }

  function normalizeRarity(rar) {
    if (rar === 'UR' || rar === 'ur') return 'ur';
    if (rar === 'SSR' || rar === 'ssr') return 'ssr';
    if (rar === 'R' || rar === 'rare') return 'rare';
    return 'common';
  }

  function resolveCustomEntry(species, element, spriteKey, isUr) {
    if (!customManifestReady || !customByKey) return null;
    if (spriteKey && customByKey[spriteKey]) {
      return { key: spriteKey, entry: customByKey[spriteKey] };
    }
    // UR 專屬隨從尚未放入自訂 PNG 前，絕不借用一般種族圖檔，改退回 UR 專屬光環程序像素
    if (isUr) return null;
    const primaryKey = `${species}:${element}`;
    if (customByKey[primaryKey]) {
      return { key: primaryKey, entry: customByKey[primaryKey] };
    }
    const aliases = COLOR_ALIASES[primaryKey] || [];
    for (const ak of aliases) {
      if (customByKey[ak]) {
        return { key: ak, entry: customByKey[ak] };
      }
    }
    return null;
  }

  function resolveOverworld4DirKey(species, element, spriteKey, isUr) {
    if (spriteKey) {
      const sk = String(spriteKey).toLowerCase();
      if (OVERWORLD_4DIR_MAP[sk]) return sk;
    }
    if (isUr) return null;
    const sp = (species || '').toLowerCase();
    const el = (element || '').toLowerCase();
    const primary = `${sp}:${el}`;
    if (OVERWORLD_4DIR_MAP[primary]) return primary;
    const aliases = COLOR_ALIASES[primary] || [];
    for (const ak of aliases) {
      if (OVERWORLD_4DIR_MAP[ak]) return ak;
    }
    return null;
  }

  function getOverworld4DirInfo(cfg) {
    if (!cfg || CONFIG.mode !== 'custom') return null;
    const isUr = !!(cfg.isUr || cfg.rarity === 'UR' || cfg.rarityKey === 'ur');
    const key = resolveOverworld4DirKey(cfg.species, cfg.element, cfg.spriteKey, isUr);
    if (!key) return null;
    const file = OVERWORLD_4DIR_MAP[key];
    if (!file) return null;
    const subdir = CONFIG.overworld4DirSubdir ? `${CONFIG.overworld4DirSubdir}/` : '';
    return {
      url: `${CONFIG.customBase}/${subdir}${file}`,
      matchedKey: key,
      cols: 4
    };
  }

  function getBattleInfo(cfg, pose) {
    const sp = (cfg && cfg.species) || 'slime';
    const el = (cfg && cfg.element) || 'fire';
    const rar = normalizeRarity(cfg && (cfg.rarityKey || cfg.rarity));
    const isUr = !!(cfg && (cfg.isUr || cfg.rarity === 'UR' || cfg.rarityKey === 'ur' || rar === 'ur'));

    if (CONFIG.mode === 'custom') {
      const hit = resolveCustomEntry(sp, el, cfg && cfg.spriteKey, isUr);
      if (!hit) return null;
      const want = pose === 'front' ? 'front' : 'back';
      const file = hit.entry[want] || hit.entry.front || hit.entry.back;
      if (!file) return null;
      return { url: `${CONFIG.customBase}/${file}`, matchedKey: hit.key };
    }

    const packPose = pose === 'front' ? 'front' : 'back_45';
    return {
      url: `${CONFIG.sheetPackBase}/battle_64x64/${packPose}/${rar}/frlg_${el}_${sp}_${rar}_${packPose}.png`,
      matchedKey: `${sp}:${el}`
    };
  }

  function getOverworldInfo(cfg) {
    const sp = (cfg && cfg.species) || 'slime';
    const el = (cfg && cfg.element) || 'fire';
    const rar = normalizeRarity(cfg && (cfg.rarityKey || cfg.rarity));
    const isUr = !!(cfg && (cfg.isUr || cfg.rarity === 'UR' || cfg.rarityKey === 'ur' || rar === 'ur'));

    if (CONFIG.mode === 'custom') {
      const hit = resolveCustomEntry(sp, el, cfg && cfg.spriteKey, isUr);
      if (!hit) return null;
      // 優先使用單張正面圖，避免地圖讀到多格 walk 圖表造成破圖
      const file = hit.entry.front || hit.entry.back;
      if (!file) return null;
      return { url: `${CONFIG.customBase}/${file}`, matchedKey: hit.key };
    }

    return {
      url: `${CONFIG.sheetPackBase}/overworld_16x16/walksheets_4x3/${rar}/frlg_${el}_${sp}_${rar}_walksheet.png`,
      matchedKey: `${sp}:${el}`
    };
  }

  // ⭐ 核心函式：移除 COMPANION_POOL 內所有沒有圖檔的隨從（保留 UR 限定隨從），並同步清理玩家存檔
  function pruneMissingFromPool() {
    if (!CONFIG.pruneMissingCompanions || CONFIG.mode !== 'custom' || !customManifestReady) return;
    const pool = typeof COMPANION_POOL !== 'undefined' ? COMPANION_POOL : window.COMPANION_POOL;
    if (!Array.isArray(pool)) return;

    const kept = [];
    removedCompanions = [];
    for (const c of pool) {
      if (c && (c.isUr || c.rarity === 'UR' || c.rarityKey === 'ur')) {
        kept.push(c);
        continue;
      }
      const bi = getBattleInfo(c, 'back_45');
      if (bi && bi.url) {
        kept.push(c);
      } else {
        removedCompanions.push(`${c.name} (${c.species}:${c.element})`);
      }
    }

    pool.length = 0;
    let normalSeq = 0;
    kept.forEach((c, idx) => {
      c.index = idx + 1;
      if (!(c.isUr || c.rarity === 'UR')) {
        normalSeq++;
        c.code = '#' + String(normalSeq).padStart(2, '0');
      }
      pool.push(c);
    });

    // 同步清理目前登入存檔中的無圖隨從 ID
    if (typeof G !== 'undefined' && G) {
      const validIds = new Set(pool.map(c => c.id));
      if (Array.isArray(G.companions)) G.companions = G.companions.filter(id => validIds.has(id));
      if (Array.isArray(G.activeCompanions)) G.activeCompanions = G.activeCompanions.filter(id => validIds.has(id));
      if (typeof saveAccountLocal === 'function' && !G._isGuestPlaceholder) saveAccountLocal(G);
    }

    console.log(`🧹 [FRLGCompSprites] 已移除 ${removedCompanions.length} 隻無圖檔隨從（保留 ${pool.length} 隻）：`, removedCompanions);
  }

  function drawBattleBack(ctx, x, y, scale, compOrId, tick = 0) {
    const comp = resolveCompObj(compOrId);
    if (!ctx || !comp) return false;
    const info = getBattleInfo(comp, 'back_45');
    if (!info) return false;
    const rec = loadImage(info.url);
    if (!rec || !rec.ready || rec.failed) return false;

    const sc = scale || 1;
    const boxW = Math.round(64 * sc);
    const boxH = Math.round(64 * sc);
    const fit = Math.min(boxW / rec.img.width, boxH / rec.img.height);
    const dw = Math.round(rec.img.width * fit);
    const dh = Math.round(rec.img.height * fit);
    const bobY = tick > 0 ? (Math.floor(tick / 20) % 2 === 0 ? 0 : -1) : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(rec.img, Math.round(x + (boxW - dw) / 2), Math.round(y + (boxH - dh) + bobY * sc), dw, dh);
    ctx.restore();
    return true;
  }

  function drawOverworld(ctx, x, y, scale, compOrId, dir = 'down', frame = 1) {
    const comp = resolveCompObj(compOrId);
    if (!ctx || !comp) return false;

    const drawW = Math.round(32 * (scale || 1));
    const drawH = Math.round(32 * (scale || 1));
    const d = (dir === 'up' || dir === 'left' || dir === 'right') ? dir : 'down';

    // 與主角 drawHeroSprite 完全相同的腳底影子（在貼圖繪製前畫於底層，避免被接管函式跳過）
    // 史萊姆 4 向貼圖底部有約 19% 透明留白，影子需上移貼合史萊姆底部，避免看起來浮空
    const drawShadow = () => {
      const intMul = Math.max(1, Math.round(scale || 1));
      const slimeLift = (comp.species === 'slime') ? Math.round(drawH * 0.16) : 0;
      const footY = Math.round(y) + drawH - 2 * intMul - slimeLift;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(
        Math.round(x + drawW * 0.5),
        Math.round(footY),
        Math.round(drawW * 0.34),
        Math.max(2, Math.round(drawH * 0.08)),
        0, 0, Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    };

    // 1. 優先使用專屬 4 向地圖跟隨圖（僅限地圖移動，不影響圖鑑與戰鬥）
    const dirInfo = getOverworld4DirInfo(comp);
    if (dirInfo) {
      const dirRec = loadImage(dirInfo.url);
      if (dirRec && dirRec.ready && !dirRec.failed) {
        const cols = dirInfo.cols || 4;
        const col = DIR_TO_4DIR_COL[d] ?? 0;
        const cellW = dirRec.img.width / cols;
        const cellH = dirRec.img.height;
        const bobY = (frame !== 1) ? -Math.max(1, Math.round(scale || 1)) : 0;
        const fit = Math.min(drawW / cellW, drawH / cellH);
        const dw = Math.round(cellW * fit);
        const dh = Math.round(cellH * fit);
        drawShadow();
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          dirRec.img,
          col * cellW, 0, cellW, cellH,
          Math.round(x + (drawW - dw) / 2),
          Math.round(y + (drawH - dh) + bobY),
          dw, dh
        );
        ctx.restore();
        return true;
      }
    }

    // 2. 尚未配置 4 向圖的隨從，退回原本的單張 front/back 或 walksheet 流程
    const info = getOverworldInfo(comp);
    if (!info) return false;
    const rec = loadImage(info.url);
    if (!rec || !rec.ready || rec.failed) return false;

    drawShadow();
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (CONFIG.mode === 'custom') {
      const frames = Math.max(1, Math.round(rec.img.width / Math.max(1, rec.img.height)));
      const fIdx = ((frame % frames) + frames) % frames;
      const fw = rec.img.width / frames;
      const bobY = (frames === 1 && frame !== 1) ? -Math.max(1, Math.round(scale || 1)) : 0;
      const fit = Math.min(drawW / fw, drawH / rec.img.height);
      const dw = Math.round(fw * fit);
      const dh = Math.round(rec.img.height * fit);
      ctx.drawImage(rec.img, fIdx * fw, 0, fw, rec.img.height, Math.round(x + (drawW - dw) / 2), Math.round(y + (drawH - dh) + bobY), dw, dh);
    } else {
      const rowMap = { down: 0, left: 1, right: 2, up: 3 };
      const row = rowMap[d] ?? 0;
      const col = Math.max(0, Math.min(2, frame));
      const cw = rec.img.width / 3;
      const ch = rec.img.height / 4;
      ctx.drawImage(rec.img, col * cw, row * ch, cw, ch, Math.round(x), Math.round(y), drawW, drawH);
    }
    ctx.restore();
    return true;
  }

  function preloadActiveCompanions() {
    const pool = typeof COMPANION_POOL !== 'undefined' ? COMPANION_POOL : window.COMPANION_POOL;
    const activeIds = (typeof G !== 'undefined' && G && Array.isArray(G.activeCompanions)) ? G.activeCompanions : [];
    if (!Array.isArray(pool) || activeIds.length === 0) return 0;
    let count = 0;
    for (const id of activeIds) {
      const c = pool.find(x => x.id === id);
      if (!c) continue;
      const di = getOverworld4DirInfo(c);
      const oi = getOverworldInfo(c);
      if (di) { loadImage(di.url); count++; }
      else if (oi) { loadImage(oi.url); count++; }
    }
    return count;
  }

  function preloadAll() {
    // 效能最佳化：不再於啟動時一次下載全部 40+ 隻隨從大圖，改為僅預載目前出戰隨從，其餘隨需載入
    return preloadActiveCompanions();
  }

  async function loadCustomManifest() {
    if (CONFIG.mode !== 'custom') return;
    if (typeof fetch !== 'function' || location.protocol === 'file:') return;
    try {
      const res = await fetch(CONFIG.customManifest, { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.byKey && typeof data.byKey === 'object') {
        customByKey = data.byKey;
        customManifestReady = true;
        console.log(`✅ [FRLGCompSprites] 已載入自訂隨從清單：${data.totalFiles || 0} 張圖片`);
        pruneMissingFromPool();
        preloadAll();
      }
    } catch (err) {
      console.warn('[FRLGCompSprites] 自訂 manifest 載入失敗：', err);
    }
  }

  function installGlobalDrawHooks() {
    if (!CONFIG.enableAutoHook) return;
    if (typeof window.drawCompanionBattleBackSprite === 'function' && !window.drawCompanionBattleBackSprite._frlgWrapped) {
      const orig = window.drawCompanionBattleBackSprite;
      const wrapped = function (c, x, y, scale, compOrId, tick = 0) {
        if (drawBattleBack(c, x, y, scale, compOrId, tick)) return;
        return orig.call(this, c, x, y, scale, compOrId, tick);
      };
      wrapped._frlgWrapped = true;
      window.drawCompanionBattleBackSprite = wrapped;
      hooksInstalled.battle = true;
    }
    if (typeof window.drawCompanionSprite === 'function' && !window.drawCompanionSprite._frlgWrapped) {
      const orig = window.drawCompanionSprite;
      const wrapped = function (c, x, y, scale, compOrId, tick = 0, dir = 'down') {
        const comp = resolveCompObj(compOrId);
        if (comp && drawOverworld(c, Math.round(x), Math.round(y), scale, comp, dir, ([1, 0, 1, 2])[Math.floor(tick / 12) % 4])) return;
        return orig.call(this, c, x, y, scale, compOrId, tick, dir);
      };
      wrapped._frlgWrapped = true;
      window.drawCompanionSprite = wrapped;
      hooksInstalled.overworld = true;
    }
  }

  function installEngineOverrides() {
    const eng = window.NDSCompanionEngine;
    if (!eng) return;
    const origBattle = eng.renderBattle;
    const origOw = eng.renderOverworld;
    if (CONFIG.enableBattleOverride && typeof origBattle === 'function') {
      eng.renderBattle = function (canvas, config, frameTick = 0, options = {}) {
        const info = getBattleInfo(config || {}, (options && options.pose) || 'back_45');
        const rec = info ? loadImage(info.url) : null;
        if (rec && rec.ready && !rec.failed && canvas && canvas.getContext) {
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const fit = Math.min(canvas.width / rec.img.width, canvas.height / rec.img.height);
          const dw = Math.round(rec.img.width * fit), dh = Math.round(rec.img.height * fit);
          const bobY = frameTick > 0 ? (Math.floor(frameTick / 20) % 2 === 0 ? 0 : -1) : 0;
          ctx.drawImage(rec.img, Math.round((canvas.width - dw) / 2), Math.round(canvas.height - dh + bobY * (canvas.height / 64)), dw, dh);
          return;
        }
        return origBattle.call(this, canvas, config, frameTick, options);
      };
    }
    if (CONFIG.enableOverworldOverride && typeof origOw === 'function') {
      eng.renderOverworld = function (canvas, config, dir = 'down', frame = 1, options = {}) {
        const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
        const d = (dir === 'up' || dir === 'left' || dir === 'right') ? dir : 'down';

        // 圖鑑／預覽若傳入 options.use4Dir === true 才走 4 向圖；一般維持原本 front/back
        const dirInfo = (options && options.use4Dir) ? getOverworld4DirInfo(config || {}) : null;
        if (dirInfo && ctx) {
          const dirRec = loadImage(dirInfo.url);
          if (dirRec && dirRec.ready && !dirRec.failed) {
            const cols = dirInfo.cols || 4;
            const col = DIR_TO_4DIR_COL[d] ?? 0;
            const cellW = dirRec.img.width / cols;
            const cellH = dirRec.img.height;
            ctx.imageSmoothingEnabled = false;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const fit = Math.min(canvas.width / cellW, canvas.height / cellH);
            const dw = Math.round(cellW * fit), dh = Math.round(cellH * fit);
            ctx.drawImage(dirRec.img, col * cellW, 0, cellW, cellH, Math.round((canvas.width - dw) / 2), Math.round(canvas.height - dh), dw, dh);
            return;
          }
        }

        const info = getOverworldInfo(config || {});
        const rec = info ? loadImage(info.url) : null;
        if (rec && rec.ready && !rec.failed && ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (CONFIG.mode === 'custom') {
            const frames = Math.max(1, Math.round(rec.img.width / Math.max(1, rec.img.height)));
            const fIdx = ((frame % frames) + frames) % frames;
            const fw = rec.img.width / frames;
            const fit = Math.min(canvas.width / fw, canvas.height / rec.img.height);
            const dw = Math.round(fw * fit), dh = Math.round(rec.img.height * fit);
            ctx.drawImage(rec.img, fIdx * fw, 0, fw, rec.img.height, Math.round((canvas.width - dw) / 2), Math.round(canvas.height - dh), dw, dh);
            return;
          }
          const rowMap = { down: 0, left: 1, right: 2, up: 3 };
          const row = rowMap[d] ?? 0, col = Math.max(0, Math.min(2, frame));
          const cw = rec.img.width / 3, ch = rec.img.height / 4;
          ctx.drawImage(rec.img, col * cw, row * ch, cw, ch, 0, 0, canvas.width, canvas.height);
          return;
        }
        return origOw.call(this, canvas, config, d, frame, options);
      };
    }
  }

  window.FRLGCompSprites = {
    config: CONFIG,
    overworld4DirMap: OVERWORLD_4DIR_MAP,
    registerOverworld4Dir(key, fileName) {
      if (!key || !fileName) return;
      OVERWORLD_4DIR_MAP[String(key).toLowerCase()] = fileName;
    },
    drawBattleBack,
    drawOverworld,
    preloadActiveCompanions,
    pruneMissingFromPool,
    getRemovedList: () => [...removedCompanions],
    getStats: () => {
      let ready = 0, failed = 0, loading = 0;
      imgCache.forEach(v => { if (v.ready) ready++; else if (v.failed) failed++; else loading++; });
      return { version: 'v4', mode: CONFIG.mode, manifestReady: customManifestReady, removedCount: removedCompanions.length, total: imgCache.size, ready, loading, failed };
    }
  };

  installEngineOverrides();
  installGlobalDrawHooks();
  let retries = 0;
  const hookTimer = setInterval(() => {
    installGlobalDrawHooks();
    if (++retries >= 30 || (hooksInstalled.battle && hooksInstalled.overworld)) clearInterval(hookTimer);
  }, 100);

  if (CONFIG.mode === 'custom') loadCustomManifest();
})();