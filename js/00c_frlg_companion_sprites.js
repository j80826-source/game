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
    if (rar === 'SSR' || rar === 'ssr') return 'ssr';
    if (rar === 'R' || rar === 'rare') return 'rare';
    return 'common';
  }

  function resolveCustomEntry(species, element) {
    if (!customManifestReady || !customByKey) return null;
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

  function getBattleInfo(cfg, pose) {
    const sp = (cfg && cfg.species) || 'slime';
    const el = (cfg && cfg.element) || 'fire';
    const rar = normalizeRarity(cfg && (cfg.rarityKey || cfg.rarity));

    if (CONFIG.mode === 'custom') {
      const hit = resolveCustomEntry(sp, el);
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

    if (CONFIG.mode === 'custom') {
      const hit = resolveCustomEntry(sp, el);
      if (!hit) return null;
      const file = hit.entry.move || hit.entry.hover || hit.entry.front || hit.entry.back;
      if (!file) return null;
      return { url: `${CONFIG.customBase}/${file}`, matchedKey: hit.key };
    }

    return {
      url: `${CONFIG.sheetPackBase}/overworld_16x16/walksheets_4x3/${rar}/frlg_${el}_${sp}_${rar}_walksheet.png`,
      matchedKey: `${sp}:${el}`
    };
  }

  // ⭐ 核心函式：移除 COMPANION_POOL 內所有沒有圖檔的隨從，並同步清理玩家存檔
  function pruneMissingFromPool() {
    if (!CONFIG.pruneMissingCompanions || CONFIG.mode !== 'custom' || !customManifestReady) return;
    const pool = typeof COMPANION_POOL !== 'undefined' ? COMPANION_POOL : window.COMPANION_POOL;
    if (!Array.isArray(pool)) return;

    const kept = [];
    removedCompanions = [];
    for (const c of pool) {
      const bi = getBattleInfo(c, 'back_45');
      if (bi && bi.url) {
        kept.push(c);
      } else {
        removedCompanions.push(`${c.name} (${c.species}:${c.element})`);
      }
    }

    pool.length = 0;
    kept.forEach((c, idx) => {
      c.index = idx + 1;
      c.code = '#' + String(idx + 1).padStart(2, '0');
      pool.push(c);
    });

    // 同步清理目前登入存檔中的無圖隨從 ID
    if (typeof G !== 'undefined' && G) {
      const validIds = new Set(pool.map(c => c.id));
      if (Array.isArray(G.companions)) G.companions = G.companions.filter(id => validIds.has(id));
      if (Array.isArray(G.activeCompanions)) G.activeCompanions = G.activeCompanions.filter(id => validIds.has(id));
      if (typeof saveAccountLocal === 'function') saveAccountLocal(G);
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
    const info = getOverworldInfo(comp);
    if (!info) return false;
    const rec = loadImage(info.url);
    if (!rec || !rec.ready || rec.failed) return false;

    const drawW = Math.round(32 * (scale || 1));
    const drawH = Math.round(32 * (scale || 1));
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
      const row = rowMap[dir] ?? 0;
      const col = Math.max(0, Math.min(2, frame));
      const cw = rec.img.width / 3;
      const ch = rec.img.height / 4;
      ctx.drawImage(rec.img, col * cw, row * ch, cw, ch, Math.round(x), Math.round(y), drawW, drawH);
    }
    ctx.restore();
    return true;
  }

  function preloadAll() {
    const pool = typeof COMPANION_POOL !== 'undefined' ? COMPANION_POOL : window.COMPANION_POOL;
    if (!Array.isArray(pool)) return 0;
    let count = 0;
    for (const c of pool) {
      const bi = getBattleInfo(c, 'back_45');
      const fi = getBattleInfo(c, 'front');
      const oi = getOverworldInfo(c);
      if (bi) { loadImage(bi.url); count++; }
      if (fi) { loadImage(fi.url); count++; }
      if (oi) { loadImage(oi.url); count++; }
    }
    return count;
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
        const info = getOverworldInfo(config || {});
        const rec = info ? loadImage(info.url) : null;
        if (rec && rec.ready && !rec.failed && canvas && canvas.getContext) {
          const ctx = canvas.getContext('2d');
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
          const row = rowMap[dir] ?? 0, col = Math.max(0, Math.min(2, frame));
          const cw = rec.img.width / 3, ch = rec.img.height / 4;
          ctx.drawImage(rec.img, col * cw, row * ch, cw, ch, 0, 0, canvas.width, canvas.height);
          return;
        }
        return origOw.call(this, canvas, config, dir, frame, options);
      };
    }
  }

  window.FRLGCompSprites = {
    config: CONFIG,
    drawBattleBack,
    drawOverworld,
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