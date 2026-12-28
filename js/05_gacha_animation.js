// === [模組 5] 抽卡動畫與轉蛋系統 (Gacha Cutscene & Companion/Weapon Pulls) — 原 script L10749-L11200 ===
function playGachaCutscene(opts, onComplete) {
  const overlay = $('gachaCutsceneOverlay');
  const cvs = $('gachaCutsceneCanvas');
  const cap = $('gachaCutsceneCaption');
  const skipBtn = $('btnSkipGacha');
  if (!overlay || !cvs) { if (onComplete) onComplete(); return; }

  const kind = opts.kind || 'companion'; // 'companion' | 'weapon'
  const tier = opts.tier || 0; // 0=普通, 1=精良, 2=稀有, 3=史詩, 4=傳說/超級稀有
  const isMulti = !!opts.isMulti;
  const tierColors = [
    { main: '#a8b8d4', glow: '#dce6f5', name: '普通共鳴' },
    { main: '#58d68d', glow: '#b8ffd6', name: '精良靈光' },
    { main: '#4cc3f7', glow: '#b8f0ff', name: '稀有星輝！' },
    { main: '#c77dff', glow: '#f0d4ff', name: '史詩紫雷爆發！！' },
    { main: '#ffe066', glow: '#ffffff', name: '🌟 傳說奇蹟・虹金降臨！！' },
    { main: '#ff7af6', glow: '#ffffff', name: '🌈 滿分奇蹟・究極 UR 降臨！！！' }
  ];
  const col = tierColors[Math.min(5, Math.max(0, tier))];
  const baseCol = tier >= 3 ? '#4cc3f7' : col.main; // Dramatic fake-out upgrade flash for Epic/Legend/SSR/UR!

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(320, window.innerWidth);
  const H = Math.max(480, window.innerHeight);
  cvs.width = Math.round(W * dpr);
  cvs.height = Math.round(H * dpr);
  const gCtx = cvs.getContext('2d');
  gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = W / 2, cy = H / 2;
  const particles = Array.from({ length: isMulti ? 72 : 48 }, (_, i) => {
    const a = (Math.PI * 2 * i) / (isMulti ? 72 : 48) + Math.random() * 0.4;
    return {
      ang: a,
      dist: 120 + Math.random() * Math.max(W, H) * 0.36,
      spd: 2.2 + Math.random() * 3.8,
      size: 2 + Math.random() * 3.5,
      hue: Math.floor(Math.random() * 360)
    };
  });

  overlay.classList.add('active');
  cap.textContent = kind === 'weapon' ? '⚒️ 星界鍛造爐聚能中…' : '✨ 星界召喚法陣展開中…';
  AudioSys.sfxGachaCharge(kind === 'weapon');

  const startTs = performance.now();
  const DURATION = 2250;
  let rafId = 0;
  let finished = false;
  let revealedSfx = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    overlay.classList.remove('active');
    if (onComplete) onComplete();
  };
  skipBtn.onclick = finish;

  const renderFrame = (now) => {
    if (finished) return;
    const elapsed = now - startTs;
    const t = Math.min(1, elapsed / DURATION);

    gCtx.clearRect(0, 0, W, H);
    // Deep cosmic backdrop
    const bgGrad = gCtx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.65);
    bgGrad.addColorStop(0, t > 0.55 ? '#2c1e4a' : '#18102e');
    bgGrad.addColorStop(1, '#07050f');
    gCtx.fillStyle = bgGrad;
    gCtx.fillRect(0, 0, W, H);

    // Phase color shifts at t=0.52 for dramatic rarity upgrade!
    const activeCol = t < 0.52 ? baseCol : col.main;
    const shake = (t > 0.45 && t < 0.82) ? (Math.random() - 0.5) * (4 + tier * 2.5) : 0;
    const ox = cx + shake, oy = cy + shake;

    if (t >= 0.52 && !revealedSfx) {
      revealedSfx = true;
      AudioSys.sfxGachaReveal(tier);
      cap.textContent = tier >= 2 ? `✨ ${col.name}` : (kind === 'weapon' ? '⚔️ 武器鍛造完成！' : '🌟 隨從回應召喚！');
    }

    // 1. Rotating Geometric Summoning Circle / Forging Anvil Rings
    const ringR = Math.min(W, H) * (0.18 + Math.sin(t * Math.PI) * 0.08);
    gCtx.save();
    gCtx.translate(ox, oy);
    gCtx.rotate(t * Math.PI * (kind === 'weapon' ? -3.2 : 2.6));
    gCtx.strokeStyle = activeCol;
    gCtx.lineWidth = 2.5;
    gCtx.globalAlpha = Math.min(1, t * 2.5) * (t > 0.85 ? (1 - t) / 0.15 : 1);
    gCtx.beginPath(); gCtx.arc(0, 0, ringR, 0, Math.PI * 2); gCtx.stroke();
    gCtx.beginPath(); gCtx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2); gCtx.stroke();
    // Inscribed star / hexagram
    const pts = kind === 'weapon' ? 4 : 6;
    gCtx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = (Math.PI * 2 * i) / pts;
      const px0 = Math.cos(a) * ringR * 0.92, py0 = Math.sin(a) * ringR * 0.92;
      if (i === 0) gCtx.moveTo(px0, py0); else gCtx.lineTo(px0, py0);
    }
    gCtx.stroke();
    gCtx.restore();

    // 2. Spiraling Inward Particles (Act 1-2) -> Explosive Starburst (Act 3)
    particles.forEach((pt) => {
      if (t < 0.72) {
        const pull = 1 - (t / 0.72);
        const r = Math.max(6, pt.dist * pull);
        const a = pt.ang + t * 4.5;
        const px0 = ox + Math.cos(a) * r;
        const py0 = oy + Math.sin(a) * r;
        gCtx.fillStyle = tier >= 4 && t > 0.52 ? `hsl(${(pt.hue + elapsed * 0.3) % 360}, 95%, 72%)` : activeCol;
        gCtx.fillRect(px0, py0, pt.size, pt.size);
      } else {
        const burst = (t - 0.72) / 0.28;
        const r = burst * Math.max(W, H) * 0.65 * (0.5 + pt.spd * 0.18);
        const px0 = ox + Math.cos(pt.ang) * r;
        const py0 = oy + Math.sin(pt.ang) * r;
        gCtx.fillStyle = tier >= 4 ? `hsl(${(pt.hue + elapsed * 0.5) % 360}, 95%, 74%)` : col.glow;
        gCtx.globalAlpha = Math.max(0, 1 - burst * 0.9);
        gCtx.fillRect(px0, py0, pt.size * 1.4, pt.size * 1.4);
        gCtx.globalAlpha = 1;
      }
    });

    // 3. Central Glowing Orb / Forged Silhouette & Vertical Light Pillar
    if (t > 0.52 && t < 0.92) {
      const beamProg = (t - 0.52) / 0.40;
      const beamW = (18 + tier * 16) * Math.sin(beamProg * Math.PI);
      const beamGrad = gCtx.createLinearGradient(ox - beamW, 0, ox + beamW, 0);
      beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
      beamGrad.addColorStop(0.5, activeCol);
      beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      gCtx.fillStyle = beamGrad;
      gCtx.fillRect(ox - beamW, 0, beamW * 2, H);
    }
    const coreR = 14 + Math.sin(t * Math.PI) * (24 + tier * 6);
    const orbGrad = gCtx.createRadialGradient(ox, oy, 2, ox, oy, coreR * 2.2);
    orbGrad.addColorStop(0, '#ffffff');
    orbGrad.addColorStop(0.45, activeCol);
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    gCtx.fillStyle = orbGrad;
    gCtx.beginPath(); gCtx.arc(ox, oy, coreR * 2.2, 0, Math.PI * 2); gCtx.fill();

    // 4. Fullscreen White-Gold Reveal Flash (t = 0.74..1.0)
    if (t > 0.74) {
      const flashA = Math.sin(((t - 0.74) / 0.26) * Math.PI);
      gCtx.fillStyle = tier >= 4 ? `rgba(255, 248, 200, ${flashA * 0.92})` : `rgba(255, 255, 255, ${flashA * 0.85})`;
      gCtx.fillRect(0, 0, W, H);
    }

    if (t >= 1) finish();
    else rafId = requestAnimationFrame(renderFrame);
  };
  rafId = requestAnimationFrame(renderFrame);
}

function showWeaponGachaResultModal(results, onBack, skipCutscene = false) {
  if (!skipCutscene) {
    const bestIdx = Math.max(...results.map(w => Math.max(0, RARITIES.findIndex(r => r.name === w.rarity))));
    playGachaCutscene({ kind: 'weapon', tier: bestIdx, isMulti: results.length > 1 }, () => {
      showWeaponGachaResultModal(results, onBack, true);
    });
    return;
  }
  const effLabel = id => (WEAPON_EFFECTS.find(e => e.id === id) || WEAPON_EFFECTS[0]).label;
  openModal(`
    <div class="modal-header">
      <h2>⚒️ 武器碎片鍛造抽卡結果！</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    <div class="grid-2" style="max-height:290px;overflow-y:auto;margin-bottom:10px;">
      ${results.map(w => {
        const rar = rarityByName(w.rarity);
        const isSsr = (w.rarity === '傳說' || w.rarity === '史詩' || w._highTier);
        return `<div class="card-item ${isSsr ? 'gacha-card-ssr' : 'gacha-card-anim'}" style="animation-delay:${results.indexOf(w) * 75}ms;display:flex;gap:8px;align-items:flex-start;border-color:${w._highTier ? '#ffd859' : rar.color};background:${w._highTier ? '#30244a' : '#221c38'};">
          ${equipIconHtml(w, 'weapon', 40)}
          <div style="flex:1;min-width:0;">
            ${w._highTier ? '<div style="font-size:10px;font-weight:800;color:#ffe066;margin-bottom:2px;">✨ 越級鍛造奇蹟！高階武器</div>' : ''}
            <div style="font-weight:700;color:${rar.color}">${w.name} <span class="badge">${w.rarity}｜Lv.${w.level}</span></div>
            <div style="font-size:11px;color:var(--muted);margin:3px 0;">攻+${w.atk}｜${elemById(w.element).icon}${elemById(w.element).name}｜${effLabel(w.effect)}</div>
            <button class="dg-btn eq-gacha-wep" data-id="${w.id}">立即裝備</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;">
      <button class="btn btn-primary" id="btnWepGachaOk">收進背包並返回</button>
    </div>
  `);
  $('mClose').onclick = $('btnWepGachaOk').onclick = () => { if (onBack) onBack(); else closeModal(); };
  document.querySelectorAll('.eq-gacha-wep').forEach(b => b.onclick = () => {
    const eqW = G.weapons.find(x => x.id === b.dataset.id);
    const reason = getWeaponEquipBlockReason(eqW);
    if (reason) return showToast(`🔒 無法裝備（${reason}），已暫存於背包！`);
    G.equippedWeaponId = b.dataset.id;
    AudioSys.sfxClick(); persist();
    showToast(`⚔️ 已裝備「${eqW ? eqW.name : '新武器'}」！`);
    if (onBack) onBack(); else closeModal();
  });
}

/* Pure-RNG Companion Gacha (SSR 2% / R 20% / N 78%; UR = 10/10 Full-Score Exclusive Guarantee!) */
function sgTierColor(r) {
  return r === 'UR' ? '#ff7af6' : r === 'SSR' ? '#fde047' : r === 'R' ? '#60a5fa' : '#cbd5e1';
}
function rollOneUrCompanion() {
  const urPool = COMPANION_POOL.filter(c => c.rarity === 'UR');
  if (!urPool.length) return rollOneCompanion(true, 'SSR');
  const ownedSet = new Set((G && Array.isArray(G.companions)) ? G.companions : []);
  const unowned = urPool.filter(c => !ownedSet.has(c.id));
  const pickFrom = unowned.length > 0 ? unowned : urPool;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}
function rollOneCompanion(allowSsr = true, forcedRarity = null) {
  if (forcedRarity === 'UR') return rollOneUrCompanion();
  let tier = (forcedRarity && forcedRarity !== 'UR') ? forcedRarity : null;
  if (!tier) {
    const r = Math.random();
    if (!allowSsr) {
      tier = r < 0.22 ? 'R' : 'N';
    } else {
      tier = r < 0.02 ? 'SSR' : r < 0.22 ? 'R' : 'N';
    }
  }
  const pool = COMPANION_POOL.filter(c => c.rarity === tier);
  return pool[Math.floor(Math.random() * pool.length)] || COMPANION_POOL.find(c => c.rarity !== 'UR') || COMPANION_POOL[0];
}

function rollTenCompanionsWithPity(opts = {}) {
  const guaranteeUr = !!(opts && opts.guaranteeUr);
  G.gacha = G.gacha || {};
  const prevCount = Number(G.gacha.tenPullCycleCount || 0);
  let cycleSsr = Number(G.gacha.tenPullCycleSsr || 0);
  const currentStep = prevCount + 1; // 1..5

  const pulls = [];
  for (let i = 0; i < 10; i++) {
    const allowSsr = cycleSsr < 2;
    const c = rollOneCompanion(allowSsr);
    if (c.rarity === 'SSR') cycleSsr++;
    pulls.push(c);
  }

  let pityTriggered = false;
  if (currentStep >= 5 && cycleSsr === 0) {
    const replaceIdx = Math.floor(Math.random() * 10);
    pulls[replaceIdx] = rollOneCompanion(true, 'SSR');
    cycleSsr = 1;
    pityTriggered = true;
  }

  let urGuaranteed = false;
  // 先確保一般抽卡槽絕無任何 UR 混入
  for (let i = 0; i < pulls.length; i++) {
    if (pulls[i] && pulls[i].rarity === 'UR') pulls[i] = rollOneCompanion(false);
  }
  if (guaranteeUr) {
    // 嚴格確保每次 10 題全對「必定且只會出現 1 隻 UR 隨從」（優先替換 N / R 卡槽，不蓋掉 SSR）
    const nonHighIdxs = pulls.map((c, i) => (c.rarity !== 'SSR' && c.rarity !== 'UR') ? i : -1).filter(i => i >= 0);
    const urSlot = nonHighIdxs.length > 0
      ? nonHighIdxs[Math.floor(Math.random() * nonHighIdxs.length)]
      : Math.floor(Math.random() * pulls.length);
    pulls[urSlot] = rollOneUrCompanion();
    // 二次防呆校驗：保證整組 10 抽內 UR 數量嚴格等於 1
    let seenUr = 0;
    for (let i = 0; i < pulls.length; i++) {
      if (pulls[i] && pulls[i].rarity === 'UR') {
        seenUr++;
        if (seenUr > 1) pulls[i] = rollOneCompanion(false);
      }
    }
    if (seenUr === 0 && pulls.length > 0) pulls[0] = rollOneUrCompanion();
    urGuaranteed = true;
  }

  if (currentStep >= 5) {
    G.gacha.tenPullCycleCount = 0;
    G.gacha.tenPullCycleSsr = 0;
  } else {
    G.gacha.tenPullCycleCount = currentStep;
    G.gacha.tenPullCycleSsr = Math.min(2, cycleSsr);
  }
  persist();
  return { pulls, pityTriggered, urGuaranteed, stepAfter: currentStep };
}

function applyCompanionPulls(results) {
  results.forEach(c => {
    if (!G.companions.includes(c.id)) {
      G.companions.push(c.id);
      c._isNew = true;
    } else {
      c._isNew = false;
      const rarId = (c.rarity === 'UR' || c.rarity === 'SSR') ? 'legend' : c.rarity === 'R' ? 'rare' : 'common';
      const add = c.rarity === 'UR' ? 10 : c.rarity === 'SSR' ? 6 : c.rarity === 'R' ? 3 : 2;
      G.shardsByRarity[rarId] = (G.shardsByRarity[rarId] || 0) + add;
      c._dupNote = `轉化為${rarityByName(rarId).name}碎片+${add}`;
    }
  });
  persist();
}

function startSgModalSpriteAnim(selector) {
  if (window._sgModalAnimTimer) {
    clearInterval(window._sgModalAnimTimer);
    window._sgModalAnimTimer = null;
  }
  let tick = 0;
  const drawAll = () => {
    document.querySelectorAll(selector).forEach(cv => {
      const comp = getCompObj(cv.dataset.cid);
      if (!comp) return;
      window.NDSCompanionEngine.renderBattle(
        cv,
        { species: comp.species, element: comp.element, rarity: comp.rarityKey, spriteKey: comp.spriteKey, isUr: comp.rarity === 'UR' },
        tick,
        { pose: 'front' }
      );
    });
  };
  drawAll();
  window._sgModalAnimTimer = setInterval(() => {
    tick += 12;
    drawAll();
  }, 240);
}

function showGachaResultModal(results, title, skipCutscene = false) {
  if (!skipCutscene) {
    const bestTier = Math.max(...results.map(c => c.rarity === 'UR' ? 5 : c.rarity === 'SSR' ? 4 : c.rarity === 'R' ? 2 : 0));
    playGachaCutscene({ kind: 'companion', tier: bestTier, isMulti: results.length > 1 }, () => {
      showGachaResultModal(results, title, true);
    });
    return;
  }
  AudioSys.sfxWin();
  const isSingle = results.length === 1;
  const bodyHtml = isSingle ? (() => {
    const c = results[0];
    const col = sgTierColor(c.rarity);
    return `
      <div style="background:radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(13,10,22,0.85) 80%);border:1px solid ${col};border-radius:12px;padding:14px;text-align:center;margin-bottom:10px;">
        <div style="font-size:16px;font-weight:800;color:${col};">${c.rarity === 'UR' ? '🌈 ' : ''}${c.code} ${c.name} <span class="badge">${c.rarity}</span></div>
        <div style="display:flex;justify-content:center;margin:10px 0;">
          <div style="background:rgba(15,12,26,0.6);border:1px solid #392e57;border-radius:12px;padding:10px;">
            <canvas class="gacha-comp-cvs" data-cid="${c.id}" width="64" height="64" style="width:96px;height:96px;image-rendering:pixelated;image-rendering:crisp-edges;"></canvas>
          </div>
        </div>
        <div style="font-size:11px;color:#8be8cb;margin-bottom:4px;">${c.desc} ・ ${getCompanionRoleSkillText(c.role, c)}</div>
        <div style="font-size:11px;color:${c._isNew ? '#7ef2c8' : 'var(--muted)'};font-weight:700;">
          ${c._isNew ? '✨ NEW 新夥伴加入圖鑑！' : c._dupNote}
        </div>
      </div>
    `;
  })() : `
    <div class="grid-2" style="max-height:300px;overflow-y:auto;margin-bottom:10px;">
      ${results.map((c, idx) => {
        const col = sgTierColor(c.rarity);
        const cardCls = c.rarity === 'UR' ? 'gacha-card-ur' : c.rarity === 'SSR' ? 'gacha-card-ssr' : 'gacha-card-anim';
        return `
          <div class="card-item ${c.rarity!=='N'?'selected':''} ${cardCls}" style="animation-delay:${idx * 55}ms;border-color:${col};display:flex;align-items:center;gap:8px;">
            <canvas class="gacha-comp-cvs" data-cid="${c.id}" width="64" height="64" style="width:52px;height:52px;image-rendering:pixelated;image-rendering:crisp-edges;background:#151126;border-radius:6px;flex-shrink:0;"></canvas>
            <div style="min-width:0;">
              <div style="font-weight:800;color:${col};font-size:12px;">
                ${c.rarity === 'UR' ? '🌈 ' : c.rarity === 'SSR' ? '🌟' : ''}${c.code} ${c.name} <span class="badge">${c.rarity}</span>
              </div>
              <div style="font-size:10px;color:#a5b4fc;">${c.role}・ATK+${c.atk}</div>
              <div style="font-size:10px;color:var(--muted);margin-top:2px;">
                ${c._isNew ? '<strong style="color:#7ef2c8;">NEW 新夥伴！</strong>' : c._dupNote}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  openModal(`
    <div class="modal-header">
      <h2>${title}</h2>
      <button class="close-btn" id="mClose">✕</button>
    </div>
    ${bodyHtml}
    <div style="display:flex;justify-content:flex-end;gap:8px;">
      <button class="btn" id="btnGoComp">🐾 前往隨從編隊</button>
      <button class="btn btn-primary" id="btnBackShop">返回商店</button>
    </div>
  `);
  startSgModalSpriteAnim('.gacha-comp-cvs');
  $('mClose').onclick = $('btnBackShop').onclick = () => { if (typeof openGuildGachaModal === 'function') openGuildGachaModal(); else closeModal(); };
  $('btnGoComp').onclick = () => openCompModal();
}

function launchTenPullQuiz(semKey) {
  if (window._teacherModeUnlocked) {
    const { pulls, pityTriggered } = rollTenCompanionsWithPity();
    applyCompanionPulls(pulls);
    showGachaResultModal(pulls, `🛠️ 教師測試模式（免答題）— 隨從十連抽結果！${pityTriggered ? ' 🌟 觸發五連保底 SSR！' : ''}`);
    return;
  }
  const pool = (typeof pickUniqueQuestions === 'function')
    ? pickUniqueQuestions(semKey, 10, false)
    : Array.from({ length: 10 }, () => pickUniqueQuestion(semKey, false));
  let idx = 0, score = 0, wrongCount = 0;
  const renderNext = () => {
    const q = pool[idx];
    openModal(`
      <div class="modal-header">
        <h2>🧠 十連抽測驗 (${idx + 1} / 10)｜對 ${score} 題・錯 ${wrongCount} 題（8題達標・10題全對保底UR！）</h2>
        <button class="close-btn" id="mAbort">放棄</button>
      </div>
      <div style="font-size:14px;font-weight:700;margin-bottom:10px;line-height:1.5;">${q.q}</div>
      <div id="tqOpts"></div>
      <div id="tqRes" style="display:none;margin-top:8px;" class="card-item"></div>
    `);
    $('mAbort').onclick = () => { if (typeof openGuildGachaModal === 'function') openGuildGachaModal(); else closeModal(); };
    q.opts.forEach((opt, oi) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'quiz-opt-btn';
      b.textContent = `${['A','B','C','D'][oi]}. ${opt}`;
      b.onclick = () => {
        G.stats.quizTotal++;
        const ok = oi === q.ans;
        if (ok) { score++; G.stats.quizCorrect++; if (typeof advanceHomesteadGrowth === 'function') advanceHomesteadGrowth(90, false); AudioSys.sfxWin(); }
        else { wrongCount++; AudioSys.sfxWrong(); }
        $('tqOpts').querySelectorAll('button').forEach((bb, j) => {
          bb.disabled = true;
          if (j === q.ans) bb.classList.add('correct');
          else if (j === oi && !ok) bb.classList.add('wrong');
        });
        $('tqRes').style.display = 'block';

        // Strict guard: 3+ wrong answers makes 8/10 impossible -> immediately block & require full retry!
        if (wrongCount >= 3) {
          $('tqRes').innerHTML = `
            <div style="color:#ff8a93;font-weight:700;">❌ 已答錯 ${wrongCount} 題，無法達成「答對 8 題」門檻！必須重新答題才能進行十連抽。</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px;">解析：${q.exp}</div>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="tqRetry">🔄 重新挑戰 10 題</button>
              <button class="btn" id="tqBack">返回商店</button>
            </div>
          `;
          $('tqRetry').onclick = () => launchTenPullQuiz(semKey);
          $('tqBack').onclick = () => { if (typeof openGuildGachaModal === 'function') openGuildGachaModal(); else closeModal(); };
          return;
        }

        const isLast = (idx === 9);
        const passed = (score >= 8);
        if (isLast && !passed) {
          $('tqRes').innerHTML = `
            <div style="color:#ff8a93;font-weight:700;">❌ 測驗結束：僅答對 ${score} / 10 題（未達 8 題門檻），無法進入抽卡！</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px;">解析：${q.exp}</div>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="tqRetry">🔄 重新挑戰 10 題</button>
              <button class="btn" id="tqBack">返回商店</button>
            </div>
          `;
          $('tqRetry').onclick = () => launchTenPullQuiz(semKey);
          $('tqBack').onclick = () => { if (typeof openGuildGachaModal === 'function') openGuildGachaModal(); else closeModal(); };
          return;
        }

        const isFullScore = (isLast && score === 10);
        $('tqRes').innerHTML = `
          <div>${ok ? '✅ 正確！' : '❌ 答錯！（尚可容錯 ' + (2 - wrongCount) + ' 題）'} ${q.exp}</div>
          <button class="btn btn-primary" style="margin-top:8px;${isFullScore ? 'background:linear-gradient(135deg,#b833a8,#d99b26);border-color:#ffe066;' : ''}" id="tqNext">${!isLast ? '下一題' : (isFullScore ? '🌈 10/10 滿分全對！立即召喚保底 UR 十連抽！' : `🎉 答對 ${score}/10 題達標！立即進行十連抽！`)}</button>
        `;
        $('tqNext').onclick = () => {
          idx++;
          if (idx < 10) renderNext();
          else if (score >= 8) {
            const fullUr = (score === 10);
            const { pulls, pityTriggered, urGuaranteed } = rollTenCompanionsWithPity({ guaranteeUr: fullUr });
            applyCompanionPulls(pulls);
            showGachaResultModal(
              pulls,
              `🎉 測驗達標（答對 ${score}/10）— 隨從十連抽結果！${urGuaranteed ? ' 🌈 10題全對保底限定 UR！' : ''}${pityTriggered ? ' 🌟 觸發五連保底 SSR！' : ''}`
            );
          } else {
            showToast('❌ 未答對 8 題，無法進行十連抽，請重新答題！');
            launchTenPullQuiz(semKey);
          }
        };
      };
      $('tqOpts').appendChild(b);
    });
  };
  renderNext();
}

/* Companions Modal */