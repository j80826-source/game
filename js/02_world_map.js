// === [模組 2] 世界地圖 (World Map Rendering & Interaction) — 原 script L5692-L5963 ===
/* ============================================================
   8. WORLD MAP RENDERING & INTERACTION (HD-2D Atlas Style)
   ============================================================ */
function renderWorldMap() {
  ctx.clearRect(0, 0, 960, 540);
  ctx.save();
  ctx.scale(1.5, 1.5);

  // Subtle adventure route dotted lines
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  DUNGEONS.forEach((d, i) => {
    if (i === 0) ctx.moveTo(d.x, d.y);
    else ctx.lineTo(d.x, d.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // 20 Red Dots for Dungeons with HD-2D pin styling
  const pulse = 1 + Math.sin(animTick * 0.1) * 0.22;
  DUNGEONS.forEach(d => {
    const locked = G.level < d.minLv;
    const cleared = G.clearedDungeons.includes(d.id);
    // Soft glow ring
    ctx.fillStyle = locked ? 'rgba(30,28,45,0.55)' : (cleared ? 'rgba(86,194,165,0.55)' : 'rgba(255,60,75,0.52)');
    ctx.beginPath();
    ctx.arc(d.x, d.y, 7.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Dark crisp border
    ctx.fillStyle = '#1a1224';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Red dot core
    ctx.fillStyle = locked ? '#6e6a82' : (cleared ? '#39c298' : '#ff3347');
    ctx.beginPath();
    ctx.arc(d.x, d.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Glossy specular dot
    px(ctx, d.x - 1.5, d.y - 2, 2, 2, '#fff');
  });

  // Keyboard-selected dungeon target reticle on World Map
  if (typeof window._kbDungeonIdx === 'number' && DUNGEONS[window._kbDungeonIdx]) {
    const sd = DUNGEONS[window._kbDungeonIdx];
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sd.x, sd.y, 11 + Math.sin(animTick * 0.16) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Animated hero sprite standing near highest unlocked dungeon
  const unlocked = DUNGEONS.filter(d => G.level >= d.minLv);
  const curD = unlocked[unlocked.length - 1] || DUNGEONS[0];
  drawHeroSprite(ctx, curD.x - 16, curD.y - 30, 1, G.gender, G.classId, 0, null, null, 'down');
  ctx.restore();
}

function populateMapLabels() {
  const layer = $('mapLabelsLayer');
  if (!layer) return;
  layer.innerHTML = '';
  // Display crisp native-font labels for key regional landmarks (plus every unlocked next dungeon)
  const keyIds = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
  const unlocked = DUNGEONS.filter(d => G.level >= d.minLv);
  if (unlocked.length) keyIds.add(unlocked[unlocked.length - 1].id);
  DUNGEONS.forEach(d => {
    if (!keyIds.has(d.id)) return;
    const locked = G.level < d.minLv;
    const cleared = G.clearedDungeons.includes(d.id);
    const el = document.createElement('div');
    el.className = 'map-pin-label' + (locked ? ' locked' : '') + (cleared ? ' cleared' : '');
    el.style.left = (d.x / 640 * 100).toFixed(2) + '%';
    el.style.top = (d.y / 360 * 100).toFixed(2) + '%';
    el.textContent = `${d.id}.${d.name}`;
    el.addEventListener('click', () => { AudioSys.sfxClick(); openDungeonEntryModal(d); });
    layer.appendChild(el);
  });
}

function populateDungeonChips() {
  populateMapLabels();
  const bar = $('dungeonChipBar');
  bar.innerHTML = '';
  DUNGEONS.forEach(d => {
    const locked = G.level < d.minLv;
    const cleared = G.clearedDungeons.includes(d.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dungeon-chip' + (locked ? ' locked' : '') + (cleared ? ' cleared' : '');
    btn.innerHTML = `<span>${locked ? '🔒' : cleared ? '✅' : '🔴'}</span><span>${d.id}.${d.name}</span><span style="font-size:10px;opacity:0.8">Lv.${d.minLv}</span>`;
    btn.addEventListener('click', () => openDungeonEntryModal(d));
    bar.appendChild(btn);
  });
}

function findDungeonPath(sx, sy, gx, gy) {
  // Snap goal to nearest walkable tile within 2 tiles if player tapped a wall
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
    // object-fit: cover mapping (handles portrait mobile zoomed viewport cleanly!)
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
  if (MODE === 'world') {
    for (const d of DUNGEONS) {
      const dist = Math.hypot(cx - d.x, cy - d.y);
      if (dist <= 14) {
        AudioSys.sfxClick();
        openDungeonEntryModal(d);
        return;
      }
    }
    return;
  }
  if (MODE === 'dungeon' && DG && !$('modalBackdrop').classList.contains('open')) {
    const z = getDungeonZoom();
    const wx = (cx * 1.5) / z + DG.camX;
    const wy = (cy * 1.5) / z + DG.camY;
    // Tapping anywhere in the dungeon walks there; interactions trigger exclusively via the Interact Button (E)!
    const stx = Math.floor(DG.player.x / TILE), sty = Math.floor(DG.player.y / TILE);
    const gtx = Math.floor(wx / TILE), gty = Math.floor(wy / TILE);
    // Immediately overwrite any previous movement command!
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
      // Replace final tile center with exact tapped point if walkable for crisp responsiveness
      if (canWalk(wx, wy) && Math.hypot(wx - path[path.length - 1].x, wy - path[path.length - 1].y) < TILE) {
        path[path.length - 1] = { x: wx, y: wy };
      }
      // Prune redundant first step if player is already closer to second waypoint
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